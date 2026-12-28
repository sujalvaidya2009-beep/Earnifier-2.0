# Translation Human Review Checklist

All interface text lives in:
- `frontend/src/locales/en/common.json` (source language — English)
- `frontend/src/locales/hi/common.json` (Hindi — **needs human review**)
- `frontend/src/locales/mr/common.json` (Marathi — **needs human review**)

## Items Flagged for Native Speaker Review

### Hindi (`hi/common.json`)
- [ ] `brand.tagline`: `"AI बेचे, आप कमाएं।"` — verify natural marketing tone for Indian farmers.
- [ ] `home.heroTitle` / `home.heroSubtitle` — check clarity and farmer-friendly phrasing.
- [ ] `aiTools.tools.*` — confirm technical ML terms (e.g., *Random Forest Classifier*, *कन्फ्यूजन मैट्रिक्स*) are clear or should be simplified.
- [ ] `auth.*`, `profile.*`, `protected.*` — verify form labels, validation errors, and Supabase email confirmation wording.

### Marathi (`mr/common.json`)
- [ ] `brand.tagline`: `"AI विकेल, तुम्ही कमवा."` — verify natural marketing tone.
- [ ] `home.heroTitle` / `home.heroSubtitle` — check rural readability and tone.
- [ ] `aiTools.tools.*` — confirm technical ML terms (e.g., *प्रीसिजन*, *रिकॉल*, *कन्फ्यूजन मॅट्रिक्स*) read naturally in Marathi.
- [ ] `auth.*`, `profile.*`, `protected.*` — verify form labels, validation errors, and role wording (*पुरवठादार*, *खरेदीदार*, *अॅडमिन*).
- [ ] `pages.*` (Crop, Disease, Price, Fertilizer, Dashboard, Input/Produce Marketplace, Suppliers, Market Insights, Weather, Assistant, Admin) — review full page copy in both `hi/common.json` and `mr/common.json` with a native speaker.
- [ ] `nav.howItWorks` & `pages.howItWorks.*` — review the new How It Works page copy in `hi/common.json` and `mr/common.json`.

> **Rule:** When adding new strings in future phases, add them to `en`, `hi`, and `mr` together and log new `hi`/`mr` keys here until reviewed.
