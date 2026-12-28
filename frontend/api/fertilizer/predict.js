function detectLanguage(req) {
  const header = String(req.headers?.['accept-language'] || '').toLowerCase()
  if (header.startsWith('hi') || header.includes(',hi')) return 'hi'
  if (header.startsWith('mr') || header.includes(',mr')) return 'mr'
  return 'en'
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed.' })
  }

  const lang = detectLanguage(req)

  const categories = {
    en: 'Model pending dataset approval',
    hi: 'मॉडल डेटासेट स्वीकृति की प्रतीक्षा में',
    mr: 'मॉडेल डेटासेट मंजुरीच्या प्रतीक्षेत',
  }

  const reasons = {
    en: 'No approved public fertilizer dataset is loaded yet, so no fertilizer recommendation or dosage was generated.',
    hi: 'अभी कोई स्वीकृत सार्वजनिक उर्वरक डेटासेट लोड नहीं है, इसलिए कोई उर्वरक सुझाव या खुराक नहीं दी गई है।',
    mr: 'अद्याप कोणताही मंजूर सार्वजनिक खत डेटासेट लोड नाही, त्यामुळे कोणताही खताचा सल्ला किंवा प्रमाण दिलेले नाही.',
  }

  const disclaimers = {
    en: 'Always confirm fertilizer decisions with an official soil test and a local agriculture expert or KVK. Never apply unverified dosages.',
    hi: 'उर्वरक निर्णय हमेशा आधिकारिक मिट्टी परीक्षण और स्थानीय कृषि विशेषज्ञ या KVK से सत्यापित करें। बिना जांच के कोई खुराक न डालें।',
    mr: 'खताचे निर्णय नेहमी अधिकृत माती परीक्षण आणि स्थानिक कृषी तज्ज्ञ किंवा KVK कडून तपासून घ्या. अपुष्ट प्रमाण वापरू नका.',
  }

  return res.status(200).json({
    recommended_category: categories[lang],
    model_version: 'pending',
    reason: reasons[lang],
    disclaimer: disclaimers[lang],
  })
}
