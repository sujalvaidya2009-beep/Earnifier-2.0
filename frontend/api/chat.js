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
    'Be honest, practical, avoid guaranteeing yields or exact chemical dosages, and suggest a soil test ' +
    'or local Krishi Vigyan Kendra / agriculture expert when appropriate.'

  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 500,
      }),
    })

    if (!resp.ok) {
      return res.status(502).json({ detail: 'AI assistant provider request failed.' })
    }

    const data = await resp.json()
    const reply = data?.choices?.[0]?.message?.content?.trim() || ''
    if (!reply) {
      return res.status(502).json({ detail: 'Empty reply from AI assistant provider.' })
    }

    return res.status(200).json({
      reply,
      language,
      provider_configured: true,
      created_at: now,
    })
  } catch {
    return res.status(502).json({ detail: 'AI assistant provider request failed.' })
  }
}
