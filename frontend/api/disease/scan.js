export const config = {
  api: {
    bodyParser: false,
  },
}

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

  const messages = {
    en: 'The leaf disease detection CNN model is not deployed yet. It requires approved PlantVillage and PlantDoc datasets plus TensorFlow hosting. No diagnosis was generated.',
    hi: 'पत्ती रोग पहचान CNN मॉडल अभी तैनात नहीं है। इसके लिए स्वीकृत PlantVillage और PlantDoc डेटासेट तथा TensorFlow होस्टिंग की आवश्यकता है। कोई निदान नहीं बनाया गया है।',
    mr: 'पानांवरील रोग ओळखणारे CNN मॉडेल अद्याप तैनात नाही. त्यासाठी मंजूर PlantVillage आणि PlantDoc डेटासेट तसेच TensorFlow होस्टिंग आवश्यक आहे. कोणताही अंदाज तयार केला गेला नाही.',
  }

  const warnings = {
    en: 'Note: Once active, automated image quality checks (blur, non-leaf, low confidence) can still fail. Always confirm with a local agriculture officer or KVK.',
    hi: 'नोट: सक्रिय होने के बाद भी स्वचालित छवि जांच (धुंधली, गैर-पत्ती, कम विश्वास) विफल हो सकती है। हमेशा स्थानीय कृषि अधिकारी या KVK से पुष्टि करें।',
    mr: 'टीप: सुरू झाल्यानंतरही स्वयंचलित प्रतिमा तपासणी (धूसर, पान नसलेले, कमी विश्वास) अयशस्वी होऊ शकते. नेहमी स्थानिक कृषी अधिकारी किंवा KVK शी खात्री करा.',
  }

  return res.status(200).json({
    status: 'model_pending',
    predicted_label: null,
    confidence: null,
    sharpness_score: 0,
    plant_color_ratio: 0,
    message: messages[lang],
    rejection_warning: warnings[lang],
    saved: false,
  })
}
