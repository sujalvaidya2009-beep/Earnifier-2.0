"""Phase 3 — Plant Disease Detection training script (MobileNetV2 transfer learning).

Run ONLY after PlantVillage (and optional PlantDoc field-test set) are approved
and downloaded into:
  backend/datasets/plantvillage/{train,val,test}/<class_name>/...
  backend/datasets/plantdoc_test/<class_name>/...   (optional real-field eval)

Note: TensorFlow 2.22+ is required on Python 3.14. Install separately on a
machine with sufficient RAM/GPU before running training.
"""

from __future__ import annotations

import json
from pathlib import Path

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 10

ROOT = Path(__file__).resolve().parents[2]
PV_DIR = ROOT / "datasets" / "plantvillage"
FIELD_DIR = ROOT / "datasets" / "plantdoc_test"
OUT_DIR = Path(__file__).resolve().parent


def main() -> None:
    if not (PV_DIR / "train").exists():
        raise FileNotFoundError(
            f"PlantVillage training directory not found at {PV_DIR / 'train'}. "
            "Approve and download the dataset before running training."
        )

    import numpy as np
    import tensorflow as tf
    from sklearn.metrics import classification_report, confusion_matrix

    train_ds = tf.keras.utils.image_dataset_from_directory(
        PV_DIR / "train", image_size=IMG_SIZE, batch_size=BATCH_SIZE, seed=42
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        PV_DIR / "val", image_size=IMG_SIZE, batch_size=BATCH_SIZE, seed=42
    )
    test_ds = tf.keras.utils.image_dataset_from_directory(
        PV_DIR / "test", image_size=IMG_SIZE, batch_size=BATCH_SIZE, shuffle=False
    )

    class_names = list(train_ds.class_names)
    num_classes = len(class_names)

    base = tf.keras.applications.MobileNetV2(
        input_shape=(*IMG_SIZE, 3), include_top=False, weights="imagenet"
    )
    base.trainable = False

    inputs = tf.keras.Input(shape=(*IMG_SIZE, 3))
    x = tf.keras.layers.RandomFlip("horizontal")(inputs)
    x = tf.keras.layers.RandomRotation(0.08)(x)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.25)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    history = model.fit(train_ds, validation_data=val_ds, epochs=EPOCHS)
    model.save(OUT_DIR / "mobilenetv2_disease.keras")
    (OUT_DIR / "classes.json").write_text(json.dumps(class_names, indent=2), encoding="utf-8")

    def eval_dataset(ds, title: str) -> str:
        y_true, y_pred = [], []
        for batch_x, batch_y in ds:
            probs = model.predict(batch_x, verbose=0)
            y_true.extend(batch_y.numpy().tolist())
            y_pred.extend(np.argmax(probs, axis=1).tolist())
        report = classification_report(y_true, y_pred, target_names=class_names, zero_division=0)
        cm = confusion_matrix(y_true, y_pred)
        return f"## {title}\n```text\n{report}\n```\nConfusion matrix:\n```text\n{cm}\n```\n"

    sections = [
        "# Disease Detection Model Report",
        f"- Classes ({num_classes}): `{class_names}`",
        f"- Final val_accuracy: `{history.history['val_accuracy'][-1]:.4f}`",
        eval_dataset(test_ds, "Held-out PlantVillage Test Set"),
    ]

    if FIELD_DIR.exists():
        field_ds = tf.keras.utils.image_dataset_from_directory(
            FIELD_DIR, image_size=IMG_SIZE, batch_size=BATCH_SIZE, shuffle=False
        )
        sections.append(eval_dataset(field_ds, "Real Field Photos (PlantDoc Test Set)"))
    else:
        sections.append("## Real Field Photos\nNot yet evaluated — PlantDoc test directory missing.\n")

    (OUT_DIR / "report.md").write_text("\n\n".join(sections), encoding="utf-8")


if __name__ == "__main__":
    main()
