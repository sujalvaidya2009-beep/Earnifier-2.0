async function callProvider(url, apiKey, payload) {
  return fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed.' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ detail: 'Invalid JSON body.' })
    }
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : ''
  const rawLang = typeof body?.language === 'string' ? body.language.toLowerCase() : 'en'
  const language = ['en', 'hi', 'mr'].includes(rawLang) ? rawLang : 'en'

  if (!message || message.length > 2000) {
    return res.status(422).json({ detail: 'Message must be between 1 and 2000 characters.' })
  }

  const apiKey = (process.env.AI_API_KEY || '').trim()
  const baseUrl = (
    process.env.AI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai'
  ).replace(/\/+$/, '')
  const model = (process.env.AI_MODEL || 'gemini-3.5-flash-lite').trim()
  const now = new Date().toISOString()

  if (!apiKey) {
    const fallback = {
      en: 'The AI Assistant API key is not configured on Vercel yet (add AI_API_KEY in Vercel Settings -> Environment Variables and redeploy).',
      hi: 'Vercel पर AI Assistant API कुंजी अभी कॉन्फ़िगर नहीं है (Vercel Settings -> Environment Variables में AI_API_KEY जोड़ें और फिर से Deploy करें)।',
      mr: 'Vercel वर AI Assistant API की अद्याप कॉन्फिगर केलेली नाही (Vercel Settings -> Environment Variables मध्ये AI_API_KEY जोडा आणि पुन्हा Deploy करा).',
    }
    return res.status(200).json({
      reply: fallback[language],
      language,
      provider_configured: false,
      created_at: now,
    })
  }

  const langName = { en: 'English', hi: 'Hindi', mr: 'Marathi' }[language]
  const systemPrompt =
    `You are Earnifier 2.0's helpful Indian smart agriculture assistant. Reply strictly in ${langName}. ` +
    'Keep answers clear, concise, and practical. Avoid guaranteeing yields or exact chemical dosages, ' +
    'and suggest a soil test or local Krishi Vigyan Kendra when appropriate.'

  const payload = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
    ],
    max_tokens: 900,
  }
  const url = `${baseUrl}/chat/completions`

  try {
    let resp = await callProvider(url, apiKey, payload)

    // Retry once on transient rate limit / busy responses
    if (resp.status === 429 || resp.status === 503 || resp.status === 500) {
      await new Promise((resolve) => setTimeout(resolve, 800))
      resp = await callProvider(url, apiKey, payload)
    }

    if (!resp.ok) {
      const errorMap = {
        429: {
          en: 'AI service is busy (rate limit reached). Please wait 10 seconds and try again.',
          hi: 'AI सेवा अभी व्यस्त है (रेट लिमिट)। कृपया 10 सेकंड बाद फिर से प्रयास करें।',
          mr: 'AI सेवा सध्या व्यस्त आहे (रेट लिमिट). कृपया 10 सेकंदांनी पुन्हा प्रयत्न करा.',
        },
        401: {
          en: 'AI API key appears invalid or expired. Please check AI_API_KEY in Vercel settings.',
          hi: 'AI API कुंजी अमान्य या समाप्त हो गई है। कृपया Vercel सेटिंग में AI_API_KEY जाँचें।',
          mr: 'AI API की अवैध किंवा कालबाह्य झाली आहे. कृपया Vercel सेटिंगमध्ये AI_API_KEY तपासा.',
        },
        403: {
          en: 'AI API key does not have access to this model. Please check AI_API_KEY in Vercel settings.',
          hi: 'इस AI API कुंजी को मॉडल की अनुमति नहीं है। कृपया Vercel सेटिंग जाँचें।',
          mr: 'या AI API की ला या मॉडेलची परवानगी नाही. कृपया Vercel सेटिंग तपासा.',
        },
      }
      const msgBundle = errorMap[resp.status] || {
        en: `AI service is temporarily unavailable (HTTP ${resp.status}). Please try again in a moment.`,
        hi: `AI सेवा अस्थायी रूप से उपलब्ध नहीं है (HTTP ${resp.status})। कृपया थोड़ी देर में फिर प्रयास करें।`,
        mr: `AI सेवा तात्पुरती उपलब्ध नाही (HTTP ${resp.status}). कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.`,
      }
      return res.status(resp.status === 429 ? 429 : 502).json({ detail: msgBundle[language] })
    }

    const data = await resp.json()
    const reply = data?.choices?.[0]?.message?.content?.trim() || ''
    if (!reply) {
      return res.status(502).json({
        detail: 'The AI assistant returned an empty reply. Please try rephrasing your question.',
      })
    }

    return res.status(200).json({
      reply,
      language,
      provider_configured: true,
      created_at: now,
    })
  } catch {
    return res.status(502).json({
      detail: 'Network error reaching the AI service. Please try again in a moment.',
    })
  }
}
