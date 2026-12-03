#!/usr/bin/env python3
"""
Refines joined_discs_1796315687064.jpg into exact 1024x1024 joined_discs.jpg & joined_discs.png:
1. Seamlessly heals the unwanted 4th rim hole at ~4:30 (781, 688), leaving EXACTLY the 3 canonical holes (12:00, 2:30, 7:30).
2. Runs Apple Vision neural matting + precision 24-spoke-gap cleaning (removes warm haze inside the 24 inter-spoke gaps
   while preserving 100% of upper dark-bronze spokes, lower engraved golden-brass step, central boss, and the 3 glowing golden openings).
3. Scales cleanly to ~71% centered frame fill (matching all other satchel relics) and exports BOTH:
   - scratch/stage_assets/objects/joined_discs.jpg  (JPEG q90, pure #000000 black)
   - scratch/stage_assets/objects_png/joined_discs.png  (RGBA PNG-24, defringed)
4. Generates 4-background QA sheet (white, #2a0810 crimson, #0b1524 night blue, #808080 mid-grey) and _proof_tower_i.png.
"""

import math
import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw

WORK_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, WORK_DIR)
from matte_objects import defringe_rgba, composite_over

BRAIN_SRC = "/Users/carlespujol/.gemini/antigravity/brain/bc5b4f96-880c-4a38-90d3-a9a82c2809c3/joined_discs_1796315687064.jpg"
HEALED_TMP = os.path.join(WORK_DIR, "joined_discs_healed.png")
MASK_TMP = os.path.join(WORK_DIR, "vision_masks", "joined_discs_mask.png")
JPG_OUT = os.path.abspath(os.path.join(WORK_DIR, "..", "objects", "joined_discs.jpg"))
PNG_OUT = os.path.abspath(os.path.join(WORK_DIR, "..", "objects_png", "joined_discs.png"))
PROOF_OUT = os.path.abspath(os.path.join(WORK_DIR, "..", "objects_png", "_proof_tower_i.png"))
QA_4BG_OUT = os.path.join(WORK_DIR, "_proof_joined_discs_4bg.png")


def heal_fourth_hole(rgb_u8: np.ndarray) -> np.ndarray:
    """Replaces the unwanted 4th rim hole at ~(781, 688) with a rotated seamless patch of adjacent bronze rim."""
    # Exact disc center & hole position
    cx, cy = 500.0, 512.0
    hx, hy = 777.0, 688.0  # center of hole + dark bronze bevel ring around it

    # Rotate the entire image clockwise by +18 degrees around disc center to grab pristine adjacent rim texture
    # from ~5:10 along the exact same bronze rim curvature!
    M = cv2.getRotationMatrix2D((cx, cy), -18.0, 1.0)
    donor = cv2.warpAffine(rgb_u8, M, (1024, 1024), flags=cv2.INTER_LANCZOS4)

    # Mask covering the 4th hole and its recessed beveled rim (radius 30 px around (777, 688))
    mask = np.zeros((1024, 1024), dtype=np.uint8)
    cv2.circle(mask, (int(hx), int(hy)), 30, 255, -1)

    # Seamless Poisson clone in BGR space
    src_bgr = cv2.cvtColor(donor, cv2.COLOR_RGB2BGR)
    dst_bgr = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2BGR)
    healed_bgr = cv2.seamlessClone(src_bgr, dst_bgr, mask, (int(hx), int(hy)), cv2.NORMAL_CLONE)
    return cv2.cvtColor(healed_bgr, cv2.COLOR_BGR2RGB)


def main():
    im0 = Image.open(BRAIN_SRC).convert("RGB")
    rgb0 = np.array(im0, dtype=np.uint8)

    # 1. Heal the 4th rim hole cleanly!
    healed = heal_fourth_hole(rgb0)
    Image.fromarray(healed).save(HEALED_TMP)

    # 2. Run Apple Vision neural matting on the healed disc!
    subprocess.run([os.path.join(WORK_DIR, "vision_matte"), HEALED_TMP, MASK_TMP], check=True)
    vis = np.array(Image.open(MASK_TMP).convert("L"), dtype=np.float32) / 255.0

    # Save a quick diagnostic of Vision mask so we can inspect how Vision handled the 24 hazy gaps!
    rgb_f = healed.astype(np.float32)
    max_c = np.max(rgb_f, axis=2)

    # 3. Cleanly remove the ragged orange haze tendrils inside the 24 inter-spoke gaps!
    # Notice: in the healed source, the 24 bronze spokes have crisp metallic bronze/verdigris color & sharp local edges,
    # whereas the unwanted fog blobs inside the top (11:30/12:30) and bottom (5:30/6:30) gaps are smooth dark-orange haze
    # with very low blue channel (B < 32) and high R/B ratio, sitting strictly inside the inter-spoke gap window!
    vis_bin = (vis >= 0.45).astype(np.uint8)
    ys_v, xs_v = np.nonzero(vis >= 0.45)
    cx_e = 0.5 * (xs_v.min() + xs_v.max())  # ~500
    cy_e = 0.5 * (ys_v.min() + ys_v.max())  # ~510
    rx_o = 0.5 * (xs_v.max() - xs_v.min())  # ~366
    ry_o = 0.5 * (ys_v.max() - ys_v.min())  # ~382
    print(f"Vision bbox: x=[{xs_v.min()}..{xs_v.max()}] ({xs_v.max()-xs_v.min()+1}px), y=[{ys_v.min()}..{ys_v.max()}] ({ys_v.max()-ys_v.min()+1}px)")

    # Elliptical normalized radius from exact hub center (center boss is shifted slightly left due to 3/4 tilt)
    yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
    # Hub center is at ~(498, 508); outer-rim inner edge ellipse has semi-axes ~(280, 294)
    # Keep r_inner_rim < 0.94 so the ENTIRE golden-brass lower inner rim lip stays 100% smooth & unbroken!
    r_hub = np.hypot((xx - 498.0) / 104.0, (yy - 508.0) / 108.0)
    r_inner_rim = np.hypot((xx - 504.0) / 280.0, (yy - 510.0) / 294.0)
    in_spoke_window = (r_hub > 1.03) & (r_inner_rim < 0.94)

    # Exact physical ratio measured from pixels:
    # Real bronze/verdigris spokes: R/(B+1) ~ 1.4..2.0, B ~ 35..100
    # Orange fog drips inside gaps: R/(B+1) ~ 4.0..70.0, B ~ 0..22!
    R, G, B = rgb_f[:, :, 0], rgb_f[:, :, 1], rgb_f[:, :, 2]
    is_fog = in_spoke_window & (R > 2.10 * B + 14.0) & (B < 35.0)
    is_fog |= in_spoke_window & (B < 12.0) & (R < 26.0)
    is_fog_u8 = cv2.morphologyEx(is_fog.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    fog_soft = cv2.GaussianBlur(is_fog_u8.astype(np.float32), (5, 5), 1.0)

    # Clean Vision probability by suppressing ONLY the orange fog inside the spoke window (NO opening on spokes!)
    vis_clean = np.clip(vis * (1.0 - fog_soft), 0.0, 1.0)
    vis_bin_c = (vis_clean >= 0.45).astype(np.uint8)

    # Keep only the main connected metal body (eliminates any floating fog islands inside spoke gaps!)
    n_cc, lab_cc, stats_cc, _ = cv2.connectedComponentsWithStats(vis_bin_c, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats_cc[1:, cv2.CC_STAT_AREA]))
    main_mask = (lab_cc == main_lbl).astype(np.uint8)
    vis_clean = np.where(cv2.dilate(main_mask, np.ones((7, 7), np.uint8)) > 0, vis_clean, 0.0)

    # Protect strictly opaque core (eroded 2 px) + central hub + the 3 glowing golden rim holes!
    core = cv2.erode(main_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    core |= (r_hub <= 0.96)
    for (hx, hy) in [(510.5, 169.1), (786.3, 344.8), (230.8, 681.4)]:
        core |= ((xx - hx) ** 2 + (yy - hy) ** 2) <= (24.0 ** 2)

    dil = cv2.dilate(main_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
    band = dil & ~core
    lum_a = np.clip((max_c - 6.0) / 22.0, 0.0, 1.0)
    a = np.zeros_like(vis_clean)
    a[core] = 1.0
    a[band] = np.clip(vis_clean[band] * np.minimum(1.0, lum_a[band] * 1.35 + 0.15), 0.0, 1.0)
    a[vis_clean < 0.25] = np.where(core[vis_clean < 0.25], 1.0, 0.0)
    a = cv2.GaussianBlur(a, (3, 3), 0.5)
    a[core] = 1.0

    # Defringe outer & spoke edges cleanly
    rgba_full = defringe_rgba(rgb_f, a, solid_thresh=0.93, unpremult_blend=0.30)

    # 4. Scale centered to ~71% of 1024x1024 frame (diameter ~728 px, matching all other satchel objects!)
    ys_a, xs_a = np.nonzero(rgba_full[:, :, 3] > 20)
    cur_d = max(xs_a.max() - xs_a.min() + 1, ys_a.max() - ys_a.min() + 1)
    cx_a = 0.5 * (xs_a.min() + xs_a.max())
    cy_a = 0.5 * (ys_a.min() + ys_a.max())
    target_d = 730.0  # 71.3% of 1024 px!
    scale = target_d / float(cur_d)
    im_rgba = Image.fromarray(rgba_full)
    nw, nh = int(round(1024 * scale)), int(round(1024 * scale))
    im_scaled = im_rgba.resize((nw, nh), Image.Resampling.LANCZOS)
    final_rgba_im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    px = int(round(512 - cx_a * scale))
    py = int(round(512 - cy_a * scale))
    final_rgba_im.paste(im_scaled, (px, py))
    final_rgba = np.array(final_rgba_im, dtype=np.uint8)

    # Save transparent PNG-24!
    final_rgba_im.save(PNG_OUT, "PNG", optimize=True)
    # Save pure #000000 black JPEG q90 from the exact same centered & cleaned object!
    jpg_arr = composite_over(final_rgba, (0, 0, 0))
    Image.fromarray(jpg_arr).save(JPG_OUT, "JPEG", quality=90, subsampling=0, optimize=True)

    trans_pct = 100.0 * float(np.mean(final_rgba[:, :, 3] == 0))
    print(f"Saved {JPG_OUT} (1024x1024, diameter={int(target_d)}px = {100*target_d/1024:.1f}%)")
    print(f"Saved {PNG_OUT} (1024x1024 RGBA, transparent={trans_pct:.1f}%)")

    # 5. Build 4-background QA proof sheet (white, crimson #2a0810, night blue #0b1524, mid-grey #808080)
    bgs = [
        ("White #ffffff", (255, 255, 255)),
        ("Crimson #2a0810", (0x2a, 0x08, 0x10)),
        ("Night Blue #0b1524", (0x0b, 0x15, 0x24)),
        ("Mid-Grey #808080", (128, 128, 128)),
    ]
    qa = Image.new("RGB", (4 * 420, 456), (25, 25, 25))
    dr = ImageDraw.Draw(qa)
    for i, (lbl, bg) in enumerate(bgs):
        comp = Image.fromarray(composite_over(final_rgba, bg)).resize((420, 420), Image.Resampling.LANCZOS)
        qa.paste(comp, (i * 420, 36))
        dr.text((i * 420 + 12, 10), lbl, fill=(230, 225, 215))
    qa.save(QA_4BG_OUT, "PNG")
    print(f"Saved 4-bg QA sheet: {QA_4BG_OUT}")

    # 6. Build _proof_tower_i.png over #0b1524 night blue
    nb = (0x0b, 0x15, 0x24)
    tile, pad, hdr = 380, 20, 44
    proof = Image.new("RGB", (3 * tile + 4 * pad, hdr + tile + 38 + 2 * pad), nb)
    dp = ImageDraw.Draw(proof)
    dp.text((pad, 12), "Tower I Satchel PNGs over Night Blue (#0b1524)", fill=(220, 226, 238))
    slots = [
        ("astrolabe.png", None, "Blocked: HTTP 503 UNAVAILABLE\n(gemini-3.1-flash-image)"),
        ("ash_mask.png", None, "Blocked: HTTP 503 UNAVAILABLE\n(gemini-3.1-flash-image)"),
        ("joined_discs.png", final_rgba, None),
    ]
    for i, (lbl, arr_rgba, note) in enumerate(slots):
        x = pad + i * (tile + pad)
        y = hdr + pad
        if arr_rgba is not None:
            comp = Image.fromarray(composite_over(arr_rgba, nb)).resize((tile, tile), Image.Resampling.LANCZOS)
            proof.paste(comp, (x, y))
        else:
            dp.rectangle([x + 12, y + 12, x + tile - 12, y + tile - 12], outline=(65, 82, 112), width=2)
            dp.text((x + 36, y + tile // 2 - 20), note, fill=(150, 165, 190))
        dp.text((x + 8, y + tile + 8), lbl, fill=(220, 226, 238))
    proof.save(PROOF_OUT, "PNG", optimize=True)
    print(f"Saved proof sheet: {PROOF_OUT}")


if __name__ == "__main__":
    main()
