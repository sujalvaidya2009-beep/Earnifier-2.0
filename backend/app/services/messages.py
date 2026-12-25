"""Localized (EN/HI/MR) user-facing API status and error messages."""

from __future__ import annotations

from fastapi import Request

SUPPORTED = ("en", "hi", "mr")


def get_lang(request: Request | None = None, explicit: str | None = None) -> str:
    if explicit and explicit.lower() in SUPPORTED:
        return explicit.lower()
    if request is not None:
        header = (request.headers.get("accept-language") or "").lower()
        for code in SUPPORTED:
            if header.startswith(code) or f",{code}" in header or f" {code}" in header:
                return code
    return "en"


MESSAGES: dict[str, dict[str, str]] = {
    "crop_model_pending": {
        "en": (
            "Crop recommendation model is not trained yet. Place the approved "
            "Crop_recommendation.csv in backend/datasets/ and run "
            "backend/ml/crop/train_crop_model.py."
        ),
        "hi": (
            "फसल सुझाव मॉडल अभी प्रशिक्षित नहीं है। स्वीकृत Crop_recommendation.csv को "
            "backend/datasets/ में रखें और backend/ml/crop/train_crop_model.py चलाएं।"
        ),
        "mr": (
            "पीक शिफारस मॉडेल अद्याप प्रशिक्षित नाही. मंजूर Crop_recommendation.csv "
            "backend/datasets/ मध्ये ठेवा आणि backend/ml/crop/train_crop_model.py चालवा."
        ),
    },
    "crop_disclaimer": {
        "en": (
            "Model scores are relative rankings based on the approved dataset — NOT a guarantee of yield "
            "or profit. Confirm with a soil test and local agriculture expert."
        ),
        "hi": (
            "मॉडल स्कोर केवल सापेक्ष रैंकिंग हैं — यह उपज या लाभ की गारंटी नहीं है। "
            "मिट्टी परीक्षण और स्थानीय कृषि विशेषज्ञ से पुष्टि करें।"
        ),
        "mr": (
            "मॉडेल स्कोर फक्त सापेक्ष क्रमवारी आहेत — ही उत्पादन किंवा नफ्याची हमी नाही. "
            "माती परीक्षण आणि स्थानिक कृषी तज्ज्ञांचा सल्ला घ्या."
        ),
    },
    "disease_model_pending": {
        "en": (
            "Image passed quality and leaf-color checks, but MobileNetV2 weights are not "
            "trained yet. Approve and place PlantVillage (and optional PlantDoc test set) "
            "in backend/datasets/ and run backend/ml/disease/train_disease_model.py."
        ),
        "hi": (
            "फोटो ने गुणवत्ता और पत्ता-रंग जाँच पास कर ली है, लेकिन MobileNetV2 वेट्स अभी प्रशिक्षित नहीं हैं। "
            "PlantVillage डेटासेट backend/datasets/ में रखें और train_disease_model.py चलाएं।"
        ),
        "mr": (
            "फोटोने गुणवत्ता आणि पान-रंग तपासणी उत्तीर्ण केली आहे, पण MobileNetV2 वेट्स अद्याप प्रशिक्षित नाहीत. "
            "PlantVillage डेटासेट backend/datasets/ मध्ये ठेवा आणि train_disease_model.py चालवा."
        ),
    },
    "disease_rejection_warning": {
        "en": "Automatic blur and non-leaf rejection checks reduce bad uploads, but can still fail.",
        "hi": "स्वचालित धुंधलापन और गैर-पत्ती जाँच गलत फोटो कम करती है, लेकिन कभी-कभी विफल हो सकती है।",
        "mr": "स्वयंचलित धूसरपणा आणि गैर-पान तपासणी अयोग्य फोटो कमी करते, पण कधीकधी चुकू शकते.",
    },
    "price_date_range": {
        "en": "Forecast date must be between 1 and 30 days ahead.",
        "hi": "पूर्वानुमान तिथि 1 से 30 दिन आगे के बीच होनी चाहिए।",
        "mr": "अंदाज तारीख 1 ते 30 दिवस पुढे असावी.",
    },
    "price_model_pending": {
        "en": (
            "Price model is not trained yet (requires approved Agmarknet CSV from data.gov.in). "
            "Showing only your provided last-known-price baseline — not a forecast."
        ),
        "hi": (
            "मूल्य मॉडल अभी प्रशिक्षित नहीं है (data.gov.in से स्वीकृत Agmarknet CSV आवश्यक है)। "
            "केवल आपका अंतिम ज्ञात मूल्य आधार दिखाया जा रहा है — यह पूर्वानुमान नहीं है।"
        ),
        "mr": (
            "किंमत मॉडेल अद्याप प्रशिक्षित नाही (data.gov.in वरील मंजूर Agmarknet CSV आवश्यक आहे). "
            "फक्त तुमचा शेवटचा ज्ञात आधारभूत भाव दाखवला आहे — हा अंदाज नाही."
        ),
    },
    "fertilizer_model_pending": {
        "en": (
            "Fertilizer model is not trained yet. Approve a documented public dataset, "
            "save it as backend/datasets/fertilizer_dataset.csv, and run "
            "backend/ml/fertilizer/train_fertilizer_model.py."
        ),
        "hi": (
            "उर्वरक मॉडल अभी प्रशिक्षित नहीं है। स्वीकृत डेटासेट backend/datasets/fertilizer_dataset.csv "
            "में सहेजें और backend/ml/fertilizer/train_fertilizer_model.py चलाएं।"
        ),
        "mr": (
            "खत मॉडेल अद्याप प्रशिक्षित नाही. मंजूर डेटासेट backend/datasets/fertilizer_dataset.csv "
            "मध्ये जतन करा आणि backend/ml/fertilizer/train_fertilizer_model.py चालवा."
        ),
    },
    "market_not_ready": {
        "en": (
            "No live mandi price dataset is loaded yet. Provide an approved Agmarknet CSV or "
            "data.gov.in API key to display real price history and market comparisons."
        ),
        "hi": (
            "अभी कोई लाइव मंडी मूल्य डेटासेट लोड नहीं है। असली मूल्य इतिहास और तुलना देखने के लिए "
            "स्वीकृत Agmarknet CSV या data.gov.in API कुंजी जोड़ें।"
        ),
        "mr": (
            "अद्याप कोणताही थेट मंडी भाव डेटासेट लोड नाही. खरा भाव इतिहास आणि तुलना पाहण्यासाठी "
            "मंजूर Agmarknet CSV किंवा data.gov.in API की जोडा."
        ),
    },
    "weather_unreachable": {
        "en": "Weather service (Open-Meteo) is temporarily unreachable.",
        "hi": "मौसम सेवा (Open-Meteo) अस्थायी रूप से उपलब्ध नहीं है।",
        "mr": "हवामान सेवा (Open-Meteo) तात्पुरती उपलब्ध नाही.",
    },
}


def msg(key: str, lang: str = "en") -> str:
    bundle = MESSAGES.get(key)
    if not bundle:
        return key
    return bundle.get(lang, bundle["en"])
