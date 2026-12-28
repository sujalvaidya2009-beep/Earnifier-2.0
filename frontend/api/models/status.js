export default function handler(_req, res) {
  return res.status(200).json({
    crop: {
      ready: true,
      model_type: 'Random Forest Classifier (80 trees, pure NumPy)',
      dataset_needed: 'Trained on Kaggle Crop_recommendation.csv (Apache 2.0)',
    },
    disease: {
      ready: false,
      model_type: 'CNN Transfer Learning (MobileNetV2)',
      dataset_needed: 'backend/datasets/plantvillage/ (+ optional plantdoc_test/)',
    },
    price: {
      ready: false,
      model_type: 'Random Forest Regression',
      dataset_needed: 'backend/datasets/agmarknet_prices.csv (data.gov.in)',
    },
    fertilizer: {
      ready: false,
      model_type: 'Decision Tree Classifier',
      dataset_needed: 'backend/datasets/fertilizer_dataset.csv (approved public dataset)',
    },
  })
}
