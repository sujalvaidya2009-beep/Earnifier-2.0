# Crop Recommendation Model Report

- **Model:** Random Forest Classifier (`n_trees=80`, `max_depth=14`, `max_features=3`, pure NumPy CART)
- **Dataset:** `Crop_recommendation.csv` (Kaggle: `atharvaingle/crop-recommendation-dataset`, Apache 2.0)
- **Size:** `2200` rows, `7` features, `22` crops (100–100 rows per crop)
- **Fixed Feature Order:** `['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall']`
- **Split:** Stratified 80/20 (`train=1760`, `test=440`, seed=42, zero leakage)

## Held-Out Test Metrics (NOT training accuracy)
- **Accuracy:** 1.0000 (100.00%)
- **Macro Precision:** 1.0000
- **Macro Recall:** 1.0000
- **Macro F1:** 1.0000

## Per-Class Metrics (Held-Out Test Set)
| Crop | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| apple | 1.000 | 1.000 | 1.000 | 20 |
| banana | 1.000 | 1.000 | 1.000 | 20 |
| blackgram | 1.000 | 1.000 | 1.000 | 20 |
| chickpea | 1.000 | 1.000 | 1.000 | 20 |
| coconut | 1.000 | 1.000 | 1.000 | 20 |
| coffee | 1.000 | 1.000 | 1.000 | 20 |
| cotton | 1.000 | 1.000 | 1.000 | 20 |
| grapes | 1.000 | 1.000 | 1.000 | 20 |
| jute | 1.000 | 1.000 | 1.000 | 20 |
| kidneybeans | 1.000 | 1.000 | 1.000 | 20 |
| lentil | 1.000 | 1.000 | 1.000 | 20 |
| maize | 1.000 | 1.000 | 1.000 | 20 |
| mango | 1.000 | 1.000 | 1.000 | 20 |
| mothbeans | 1.000 | 1.000 | 1.000 | 20 |
| mungbean | 1.000 | 1.000 | 1.000 | 20 |
| muskmelon | 1.000 | 1.000 | 1.000 | 20 |
| orange | 1.000 | 1.000 | 1.000 | 20 |
| papaya | 1.000 | 1.000 | 1.000 | 20 |
| pigeonpeas | 1.000 | 1.000 | 1.000 | 20 |
| pomegranate | 1.000 | 1.000 | 1.000 | 20 |
| rice | 1.000 | 1.000 | 1.000 | 20 |
| watermelon | 1.000 | 1.000 | 1.000 | 20 |

## Confusion Matrix (row=true, col=pred, alphabetical labels)
Labels: `['apple', 'banana', 'blackgram', 'chickpea', 'coconut', 'coffee', 'cotton', 'grapes', 'jute', 'kidneybeans', 'lentil', 'maize', 'mango', 'mothbeans', 'mungbean', 'muskmelon', 'orange', 'papaya', 'pigeonpeas', 'pomegranate', 'rice', 'watermelon']`
```text
[[20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20  0]
 [ 0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0 20]]
```

## Limitations
- The dataset is compiled/augmented from regional averages rather than synchronized field trials, so held-out accuracy looks higher than real-world field accuracy.
- Artificially balanced (100 rows per crop).
- Missing soil texture, organic carbon, salinity/EC, micronutrients (Zn, Fe, B), irrigation access, and crop variety.
- Model scores are **relative ranking scores, NOT guarantees of crop yield or profit**. Always confirm with a soil test and local Krishi Vigyan Kendra expert.