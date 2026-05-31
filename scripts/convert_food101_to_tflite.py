#!/usr/bin/env python3
"""
Converts paolinox/mobilenet-finetuned-food101 from HuggingFace to TFLite.

Install dependencies first:
    pip install torch torchvision transformers onnx onnxruntime onnx2tf tensorflow
    (or with conda: conda install pytorch torchvision -c pytorch)

Run:
    python scripts/convert_food101_to_tflite.py

Output files (in project root):
    food101_mobilenetv2.tflite   — the TFLite model to push to device
    food101_labels.json          — 101 label strings (index → food name)
"""

import json
import os
import sys

MODEL_ID = "paolinox/mobilenet-finetuned-food101"
ONNX_FILE = "food101_temp.onnx"
TFLITE_FILE = "food101_mobilenetv2.tflite"
LABELS_FILE = "food101_labels.json"

# ── Step 1: Load model ────────────────────────────────────────────────────────
print(f"\n[1/4] Loading model: {MODEL_ID}")
try:
    from transformers import AutoImageProcessor, AutoModelForImageClassification
    import torch
except ImportError:
    print("ERROR: Missing packages. Run:\n  pip install torch transformers")
    sys.exit(1)

processor = AutoImageProcessor.from_pretrained(MODEL_ID)
model = AutoModelForImageClassification.from_pretrained(MODEL_ID)
model.eval()

num_labels = model.config.num_labels
id2label = model.config.id2label
labels = [id2label[i] for i in range(num_labels)]

print(f"      Labels: {num_labels} classes")
print(f"      First 5: {labels[:5]}")
print(f"      Normalization mean: {processor.image_mean}")
print(f"      Normalization std:  {processor.image_std}")

# Save labels
with open(LABELS_FILE, "w") as f:
    json.dump(labels, f, indent=2)
print(f"      Saved labels → {LABELS_FILE}")

# ── Step 2: Export to ONNX ────────────────────────────────────────────────────
print(f"\n[2/4] Exporting to ONNX ({ONNX_FILE})...")
dummy_input = torch.randn(1, 3, 224, 224)

torch.onnx.export(
    model,
    dummy_input,
    ONNX_FILE,
    export_params=True,
    opset_version=17,
    do_constant_folding=True,
    input_names=["pixel_values"],
    output_names=["logits"],
    dynamic_axes={
        "pixel_values": {0: "batch_size"},
        "logits": {0: "batch_size"},
    },
)
print(f"      ONNX export done ({os.path.getsize(ONNX_FILE)/1024/1024:.1f} MB)")

# ── Step 3: ONNX → TFLite via onnx2tf ────────────────────────────────────────
print(f"\n[3/4] Converting ONNX → TFLite...")
try:
    import onnx2tf
except ImportError:
    print("ERROR: Missing onnx2tf. Run:\n  pip install onnx2tf tensorflow")
    sys.exit(1)

onnx2tf.convert(
    input_onnx_file_path=ONNX_FILE,
    output_folder_path="food101_tf_saved_model",
    non_verbose=True,
)

import tensorflow as tf
converter = tf.lite.TFLiteConverter.from_saved_model("food101_tf_saved_model")
converter.optimizations = [tf.lite.Optimize.DEFAULT]
tflite_bytes = converter.convert()

with open(TFLITE_FILE, "wb") as f:
    f.write(tflite_bytes)

size_mb = len(tflite_bytes) / 1024 / 1024
print(f"      TFLite saved → {TFLITE_FILE} ({size_mb:.1f} MB)")

# ── Step 4: Print normalization values for app code ──────────────────────────
print(f"\n[4/4] Done! Copy these normalization values into food-model-manager.ts:")
print(f"\n  const NORM_MEAN = {processor.image_mean}")
print(f"  const NORM_STD  = {processor.image_std}")
print()
print("── Next steps ──────────────────────────────────────────────────────────")
print("1. Push model to device:")
print(f"   adb push {TFLITE_FILE} /data/local/tmp/food_model_v1.tflite")
print(f"   adb shell chmod 644 /data/local/tmp/food_model_v1.tflite")
print(f"   adb shell run-as com.anonymous.broco cp /data/local/tmp/food_model_v1.tflite /data/user/0/com.anonymous.broco/files/food_model_v1.tflite")
print()
print("2. Push labels to device:")
print(f"   adb push {LABELS_FILE} /data/local/tmp/food101_labels.json")
print(f"   adb shell chmod 644 /data/local/tmp/food101_labels.json")
print(f"   adb shell run-as com.anonymous.broco cp /data/local/tmp/food101_labels.json /data/user/0/com.anonymous.broco/files/food101_labels.json")
print()
print("3. Rebuild the app: npx expo run:android -- --device")
print("────────────────────────────────────────────────────────────────────────")

# Cleanup temp files
os.remove(ONNX_FILE)
import shutil
shutil.rmtree("food101_tf_saved_model", ignore_errors=True)
print("\nTemp files cleaned up.")
