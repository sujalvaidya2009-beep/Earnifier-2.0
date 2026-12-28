export default function handler(req, res) {
  const header = String(req.headers?.['accept-language'] || '').toLowerCase()
  let lang = 'en'
  if (header.startsWith('hi') || header.includes(',hi')) lang = 'hi'
  else if (header.startsWith('mr') || header.includes(',mr')) lang = 'mr'

  const messages = {
    en: 'No live mandi price dataset is loaded yet. Provide an approved Agmarknet CSV or data.gov.in API key to display real price history and market comparisons.',
    hi: 'अभी कोई लाइव मंडी मूल्य डेटासेट लोड नहीं है। असली मूल्य इतिहास और तुलना देखने के लिए स्वीकृत Agmarknet CSV या data.gov.in API कुंजी जोड़ें।',
    mr: 'अद्याप कोणताही थेट मंडी भाव डेटासेट लोड नाही. खरा भाव इतिहास आणि तुलना पाहण्यासाठी मंजूर Agmarknet CSV किंवा data.gov.in API की जोडा.',
  }

  return res.status(200).json({
    source: 'Agmarknet via data.gov.in',
    data_ready: false,
    last_updated: null,
    series: [],
    message: messages[lang],
  })
}
