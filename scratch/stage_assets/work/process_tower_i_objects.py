#!/usr/bin/env python3
"""
Builds and verifies the Tower I museum object pairs (1024x1024 JPEG q90 + RGBA PNG-24):
- astrolabe  (from astrolabe_v2_1796316875132.jpg)
- joined_discs (from healed joined_discs_1796315687064.jpg)
Checks both over White (#ffffff), Crimson (#2a0810), Night Blue (#0b1524), and Mid-Grey (#808080),
and saves scratch/stage_assets/objects_png/_proof_tower_i.png over #0b1524.
"""

import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw

WORK_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, WORK_DIR)
from matte_objects import defringe_rgba, composite_over
from process_joined_discs import heal_fourth_hole

BRAIN = "/Users/carlespujol/.gemini/antigravity/brain/bc5b4f96-880c-4a38-90d3-a9a82c2809c3"
ASTRO_SRC = os.path.join(BRAIN, "astrolabe_v2_1796316875132.jpg")
DISCS_SRC = os.path.join(BRAIN, "joined_discs_1796315687064.jpg")

OBJ_DIR = os.path.abspath(os.path.join(WORK_DIR, "..", "objects"))
PNG_DIR = os.path.abspath(os.path.join(WORK_DIR, "..", "objects_png"))
MASK_DIR = os.path.join(WORK_DIR, "vision_masks")
os.makedirs(OBJ_DIR, exist_ok=True)
os.makedirs(PNG_DIR, exist_ok=True)
os.makedirs(MASK_DIR, exist_ok=True)


def center_and_scale_rgba(rgba: np.ndarray, target_span: float = 750.0) -> np.ndarray:
    """Centers and scales an RGBA cutout cleanly inside 1024x1024 so max(w, h) == target_span."""
    ys, xs = np.nonzero(rgba[:, :, 3] > 20)
    cur_span = max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
    cx = 0.5 * (xs.min() + xs.max())
    cy = 0.5 * (ys.min() + ys.max())
    scale = target_span / float(cur_span)
    im = Image.fromarray(rgba)
    nw, nh = int(round(1024 * scale)), int(round(1024 * scale))
    im_s = im.resize((nw, nh), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    out.paste(im_s, (int(round(512 - cx * scale)), int(round(512 - cy * scale))))
    return np.array(out, dtype=np.uint8)


def process_astrolabe():
    # 1. Run Apple Vision neural matting directly on full-res astrolabe_v2!
    mask_p = os.path.join(MASK_DIR, "astrolabe_mask.png")
    subprocess.run([os.path.join(WORK_DIR, "vision_matte"), ASTRO_SRC, mask_p], check=True)

    rgb = np.array(Image.open(ASTRO_SRC).convert("RGB"), dtype=np.float32)
    vis = np.array(Image.open(mask_p).convert("L"), dtype=np.float32) / 255.0
    max_c = np.max(rgb, axis=2)

    # 2. Union Vision mask with connected non-black instrument body so thin linen plumb thread
    #    (running vertically through center x~500..520) and thin dark brass rings are 100% preserved!
    fg_cc = (max_c >= 11.0).astype(np.uint8)
    fg_cc = cv2.morphologyEx(fg_cc, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n_cc, lab_cc, stats_cc, _ = cv2.connectedComponentsWithStats(fg_cc, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats_cc[1:, cv2.CC_STAT_AREA]))
    main_fg = (lab_cc == main_lbl).astype(np.float32)

    # Combine Vision neural mask with connected foreground, THEN ensure all true pure-black interior
    # openings between the 3 nested rings and inside the top suspension ring are 100% transparent!
    vis_comb = np.maximum(vis, main_fg)
    # Any pixel inside Vision mask that is truly pure studio black (max_c < 8) AND belongs to an open space
    # between rings (not a tiny 1-2 px dark crevice on the brass) becomes cleanly transparent!
    dark_open = (max_c < 9.0)
    # Remove tiny dark specks (< 35 px area) inside solid brass so only true open ring/vane spaces open
    nd, ld, sd, _ = cv2.connectedComponentsWithStats(dark_open.astype(np.uint8), connectivity=4)
    open_spaces = np.zeros_like(dark_open)
    for i in range(1, nd):
        if sd[i, cv2.CC_STAT_AREA] >= 35:
            open_spaces |= (ld == i)
    vis_open = np.where(open_spaces, 0.0, vis_comb)

    vis_bin = (vis_open >= 0.45).astype(np.uint8)
    # Keep core erosion tiny (1 px) so the thin vertical linen plumb line stays completely solid!
    core = cv2.erode(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))) > 0
    dil = cv2.dilate(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
    band = dil & ~core

    lum_a = np.clip((max_c - 6.0) / 22.0, 0.0, 1.0)
    a = np.zeros_like(vis)
    a[core] = 1.0
    a[band] = np.clip(np.minimum(np.maximum(vis_open[band] * 1.15, lum_a[band] * 0.90), lum_a[band] * 1.15), 0.0, 1.0)
    a = cv2.GaussianBlur(a, (3, 3), 0.45)
    a[core] = 1.0
    a[max_c <= 4.5] = np.where(core[max_c <= 4.5], 1.0, 0.0)

    rgba_full = defringe_rgba(rgb, a, solid_thresh=0.92, unpremult_blend=0.30)
    # Scale tall astrolabe cleanly to ~78% vertical height (so circular body ~62% and total height w/ ring+plumb ~78%!)
    rgba_final = center_and_scale_rgba(rgba_full, target_span=790.0)

    png_out = os.path.join(PNG_DIR, "astrolabe.png")
    jpg_out = os.path.join(OBJ_DIR, "astrolabe.jpg")
    Image.fromarray(rgba_final).save(png_out, "PNG", optimize=True)
    Image.fromarray(composite_over(rgba_final, (0, 0, 0))).save(jpg_out, "JPEG", quality=90, subsampling=0, optimize=True)
    tp = 100.0 * float(np.mean(rgba_final[:, :, 3] == 0))
    print(f"Saved {jpg_out} & {png_out} (transparent={tp:.1f}%)")
    return rgba_final


def process_joined_discs():
    rgb0 = np.array(Image.open(DISCS_SRC).convert("RGB"), dtype=np.uint8)
    healed = heal_fourth_hole(rgb0)
    healed_p = os.path.join(WORK_DIR, "joined_discs_healed.png")
    mask_p = os.path.join(MASK_DIR, "joined_discs_mask.png")
    Image.fromarray(healed).save(healed_p)
    subprocess.run([os.path.join(WORK_DIR, "vision_matte"), healed_p, mask_p], check=True)

    rgb_f = healed.astype(np.float32)
    vis = np.array(Image.open(mask_p).convert("L"), dtype=np.float32) / 255.0
    max_c = np.max(rgb_f, axis=2)

    yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
    r_hub = np.hypot((xx - 498.0) / 104.0, (yy - 508.0) / 108.0)
    r_inner_rim = np.hypot((xx - 504.0) / 280.0, (yy - 510.0) / 294.0)
    in_spoke_window = (r_hub > 1.03) & (r_inner_rim < 0.94)

    # Exact sweet-spot R/B fog removal that keeps ALL 24 bronze spokes 100% solid with zero nicks!
    R, G, B = rgb_f[:, :, 0], rgb_f[:, :, 1], rgb_f[:, :, 2]
    is_fog = in_spoke_window & (R > 2.45 * B + 14.0) & (B < 26.0)
    is_fog |= in_spoke_window & (B < 10.0) & (R < 22.0)
    is_fog_u8 = cv2.morphologyEx(is_fog.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    fog_soft = cv2.GaussianBlur(is_fog_u8.astype(np.float32), (3, 3), 0.8)

    vis_clean = np.clip(vis * (1.0 - fog_soft), 0.0, 1.0)
    vis_bin_c = (vis_clean >= 0.45).astype(np.uint8)
    n_cc, lab_cc, stats_cc, _ = cv2.connectedComponentsWithStats(vis_bin_c, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats_cc[1:, cv2.CC_STAT_AREA]))
    main_mask = (lab_cc == main_lbl).astype(np.uint8)
    vis_clean = np.where(cv2.dilate(main_mask, np.ones((7, 7), np.uint8)) > 0, vis_clean, 0.0)

    core = cv2.erode(main_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    core |= (r_hub <= 0.96)
    # Keep the 3 glowing golden rim holes (12:00, 2:30, 7:30) 100% opaque glowing golden light!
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

    rgba_full = defringe_rgba(rgb_f, a, solid_thresh=0.93, unpremult_blend=0.30)
    rgba_final = center_and_scale_rgba(rgba_full, target_span=730.0)

    png_out = os.path.join(PNG_DIR, "joined_discs.png")
    jpg_out = os.path.join(OBJ_DIR, "joined_discs.jpg")
    Image.fromarray(rgba_final).save(png_out, "PNG", optimize=True)
    Image.fromarray(composite_over(rgba_final, (0, 0, 0))).save(jpg_out, "JPEG", quality=90, subsampling=0, optimize=True)
    tp = 100.0 * float(np.mean(rgba_final[:, :, 3] == 0))
    print(f"Saved {jpg_out} & {png_out} (transparent={tp:.1f}%)")
    return rgba_final


def main():
    astro_rgba = process_astrolabe()
    discs_rgba = process_joined_discs()

    # 4-background QA proof sheet for BOTH completed objects (white, crimson #2a0810, night blue #0b1524, mid-grey #808080)
    bgs = [
        ("White #ffffff", (255, 255, 255)),
        ("Crimson #2a0810", (0x2a, 0x08, 0x10)),
        ("Night Blue #0b1524", (0x0b, 0x15, 0x24)),
        ("Mid-Grey #808080", (128, 128, 128)),
    ]
    qa = Image.new("RGB", (4 * 380, 2 * 380 + 40), (25, 25, 25))
    dr = ImageDraw.Draw(qa)
    for ci, (lbl, bg) in enumerate(bgs):
        dr.text((ci * 380 + 12, 10), lbl, fill=(230, 225, 215))
        for ri, arr_rgba in enumerate([astro_rgba, discs_rgba]):
            comp = Image.fromarray(composite_over(arr_rgba, bg)).resize((380, 380), Image.Resampling.LANCZOS)
            qa.paste(comp, (ci * 380, 40 + ri * 380))
    qa_path = os.path.join(WORK_DIR, "_proof_tower_i_4bg.png")
    qa.save(qa_path, "PNG")
    print(f"Saved 4-bg QA sheet: {qa_path}")

    # Required proof sheet over #0b1524 night blue: scratch/stage_assets/objects_png/_proof_tower_i.png
    nb = (0x0b, 0x15, 0x24)
    tile, pad, hdr = 380, 20, 44
    proof = Image.new("RGB", (3 * tile + 4 * pad, hdr + tile + 38 + 2 * pad), nb)
    dp = ImageDraw.Draw(proof)
    dp.text((pad, 12), "Tower I Satchel PNGs over Night Blue (#0b1524)", fill=(220, 226, 238))
    slots = [
        ("astrolabe.png", astro_rgba, None),
        ("ash_mask.png", None, "Blocked: HTTP 429 Quota\n(gemini-3.1-flash-image)"),
        ("joined_discs.png", discs_rgba, None),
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
    proof_out = os.path.join(PNG_DIR, "_proof_tower_i.png")
    proof.save(proof_out, "PNG", optimize=True)
    print(f"Saved proof sheet: {proof_out}")


if __name__ == "__main__":
    main()
