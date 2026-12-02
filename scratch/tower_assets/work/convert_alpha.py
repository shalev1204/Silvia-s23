#!/usr/bin/env python3
"""Convert pure monochrome graphite-on-white plates into transparent graphite-ink RGBA PNGs
for journal/page27/assets/ and journal/page28/assets/."""
import os
import cv2
import numpy as np

BRAIN = "/Users/carlespujol/.gemini/antigravity/brain/bc5b4f96-880c-4a38-90d3-a9a82c2809c3"
ROOT = "/Users/carlespujol/Documents/Silvia's23"
GRAPHITE_BGR = (46, 42, 38)  # exact GRAPHITE_COLOR used in build_stage_path.py

JOBS = [
    ("davinci_southern_bridge_1796070081771.jpg", "journal/page27/assets/davinci_southern_bridge_alpha.png", 242, 0.92, 236),
    ("davinci_chart_case_1796070089881.jpg",      "journal/page27/assets/davinci_chart_case_alpha.png",      242, 0.90, 238),
    ("davinci_astrolabe_pedestal_v2_1796070039158.jpg", "journal/page28/assets/davinci_astrolabe_pedestal_alpha.png", 242, 0.90, 240),
    ("davinci_fourth_door_gorge_1796070015208.jpg", "journal/page28/assets/davinci_fourth_door_gorge_alpha.png", 242, 0.92, 238),
]

for src_name, dst_rel, white_cut, gamma, max_a in JOBS:
    src = os.path.join(BRAIN, src_name)
    dst = os.path.join(ROOT, dst_rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    bgr = cv2.imread(src, cv2.IMREAD_COLOR)
    assert bgr is not None, f"Missing {src}"
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    # Clean white knockout -> pure graphite ink alpha
    raw_a = np.clip((white_cut - gray) / float(white_cut - 24), 0.0, 1.0)
    raw_a = np.where(gray >= white_cut, 0.0, raw_a ** gamma)
    alpha = np.clip(raw_a * max_a, 0, 255).astype(np.uint8)
    # Tight crop to ink bbox with 4px pad
    ys, xs = np.where(alpha > 10)
    pad = 4
    y0, y1 = max(0, int(ys.min()) - pad), min(alpha.shape[0], int(ys.max()) + pad + 1)
    x0, x1 = max(0, int(xs.min()) - pad), min(alpha.shape[1], int(xs.max()) + pad + 1)
    a_crop = alpha[y0:y1, x0:x1]
    rgba = np.zeros((a_crop.shape[0], a_crop.shape[1], 4), dtype=np.uint8)
    rgba[:, :, 0] = GRAPHITE_BGR[0]
    rgba[:, :, 1] = GRAPHITE_BGR[1]
    rgba[:, :, 2] = GRAPHITE_BGR[2]
    rgba[:, :, 3] = a_crop
    cv2.imwrite(dst, rgba)
    print(f"OK  {dst_rel:60s} {rgba.shape[1]}x{rgba.shape[0]}")
