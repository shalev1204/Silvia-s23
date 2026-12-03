#!/usr/bin/env python3
"""
High-precision studio alpha matting & edge color decontamination for Tower III satchel objects.
Combines Apple Vision neural foreground mattes (VNGenerateForegroundInstanceMaskRequest) with
physical black-screen optical edge refinement, interior hole preservation, semi-transparent glass
matting (servant_spectacles), and true foreground RGB decontamination (zero black halo on white,
mid-grey, and #2a0810 crimson).
"""

import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

WORK_DIR = os.path.dirname(os.path.abspath(__file__))
MASK_DIR = os.path.join(WORK_DIR, "vision_masks")
OUT_DIR = os.path.abspath(os.path.join(WORK_DIR, "..", "objects_png"))
os.makedirs(OUT_DIR, exist_ok=True)


def load_rgb_and_vision(src_path: str, name: str, size: int = 1024):
    im = Image.open(src_path).convert("RGB")
    vm = Image.open(os.path.join(MASK_DIR, f"{name}_mask.png")).convert("L")
    if im.size != (size, size):
        im = im.resize((size, size), Image.Resampling.LANCZOS)
    if vm.size != (size, size):
        vm = vm.resize((size, size), Image.Resampling.LANCZOS)
    rgb = np.array(im, dtype=np.float32)
    vis = np.array(vm, dtype=np.float32) / 255.0
    return rgb, vis


def extrapolate_fg_colors(rgb: np.ndarray, solid_mask: np.ndarray, iters: int = 10) -> np.ndarray:
    """Propagates strictly-opaque interior foreground RGB outward into boundary pixels (true defringe)."""
    fg = rgb.copy()
    known = solid_mask.astype(np.float32)
    kernel = np.array([[0.07, 0.18, 0.07],
                       [0.18, 0.00, 0.18],
                       [0.07, 0.18, 0.07]], dtype=np.float32)
    for _ in range(iters):
        w_sum = cv2.filter2D(known, cv2.CV_32F, kernel, borderType=cv2.BORDER_REPLICATE)
        need = (known < 0.5) & (w_sum > 1e-4)
        if not np.any(need):
            break
        for c in range(3):
            c_sum = cv2.filter2D(fg[:, :, c] * known, cv2.CV_32F, kernel, borderType=cv2.BORDER_REPLICATE)
            fg[:, :, c] = np.where(need, c_sum / np.maximum(w_sum, 1e-4), fg[:, :, c])
        known = np.where(need, 1.0, known)
    return fg


def defringe_rgba(rgb: np.ndarray, alpha: np.ndarray, solid_thresh: float = 0.94,
                  unpremult_blend: float = 0.35) -> np.ndarray:
    """Removes dark background contamination from all partial-alpha edge pixels."""
    a = np.clip(alpha, 0.0, 1.0).astype(np.float32)
    # Erode solid mask by 1 px so edge-contaminated pixels don't pollute extrapolated foreground color
    solid_u8 = (a >= solid_thresh).astype(np.uint8)
    solid_eroded = cv2.erode(solid_u8, np.ones((3, 3), np.uint8), iterations=1) > 0
    if not np.any(solid_eroded):
        solid_eroded = solid_u8 > 0
    fg_ext = extrapolate_fg_colors(rgb, solid_eroded, iters=12)

    # For partial-alpha edge pixels, blend un-premultiplied RGB with extrapolated clean interior RGB
    a_safe = np.maximum(a, 0.25)[:, :, None]
    unprem = np.clip(rgb / a_safe, 0.0, 255.0)
    # Weight strongly toward extrapolated interior color as alpha drops toward 0 (kills black halo completely!)
    w_orig = np.clip((a - 0.35) / 0.60, 0.0, 1.0)[:, :, None]
    edge_rgb = w_orig * (unpremult_blend * unprem + (1.0 - unpremult_blend) * fg_ext) + (1.0 - w_orig) * fg_ext

    out_rgb = np.where((a >= solid_thresh)[:, :, None], rgb, edge_rgb)
    out_rgb = np.where((a <= 0.004)[:, :, None], 0.0, out_rgb)
    rgba = np.dstack([np.clip(out_rgb, 0, 255), np.clip(a * 255.0, 0, 255)]).astype(np.uint8)
    return rgba


def connected_bg_from_border(dark_mask: np.ndarray) -> np.ndarray:
    """Returns True for dark pixels connected to any outer border of the frame."""
    h, w = dark_mask.shape
    num, labels = cv2.connectedComponents(dark_mask.astype(np.uint8), connectivity=4)
    border_labels = set(labels[0, :].tolist() + labels[-1, :].tolist() + labels[:, 0].tolist() + labels[:, -1].tolist())
    border_labels.discard(0)
    return np.isin(labels, list(border_labels))


def refine_edge_with_black_screen(rgb: np.ndarray, vis: np.ndarray,
                                  bg_lo: float = 7.0, bg_hi: float = 24.0,
                                  band_px: int = 9, erode_core: int = 3) -> np.ndarray:
    """
    Uses Vision neural mask to protect dark interior shadows (core stays alpha=1.0),
    and refines ONLY the outer transition band against the pure #000000 studio backdrop.
    """
    max_c = np.max(rgb, axis=2)
    vis_bin = (vis >= 0.45).astype(np.uint8)
    core = cv2.erode(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * erode_core + 1, 2 * erode_core + 1))) > 0
    dil = cv2.dilate(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * band_px + 1, 2 * band_px + 1))) > 0

    # Black-screen physical opacity ramp in the transition zone
    lum_alpha = np.clip((max_c - bg_lo) / max(bg_hi - bg_lo, 1.0), 0.0, 1.0)
    # Smoothly combine Vision probability and black-screen luminance in the edge band
    band = dil & ~core
    a = np.zeros_like(vis)
    a[core] = 1.0
    # Inside band: kill any truly black pixel that Vision softly padded, and gently recover faint edge tips
    a[band] = np.clip(np.minimum(np.maximum(vis[band] * 1.15, lum_alpha[band] * 0.92), lum_alpha[band] * 1.12), 0.0, 1.0)
    # Softly remove stray 1-px noise specks outside dilated Vision hull
    a = cv2.GaussianBlur(a, (3, 3), 0.55)
    a[core] = 1.0
    a[max_c <= bg_lo * 0.65] = np.where(core[max_c <= bg_lo * 0.65], 1.0, 0.0)
    return a


def process_lutenist_key():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/lutenist_key.jpg", "lutenist_key")
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=6.0, bg_hi=22.0, band_px=7, erode_core=3)
    return defringe_rgba(rgb, a)


def process_brass_plumb_bob():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/brass_plumb_bob.jpg", "brass_plumb_bob")
    max_c = np.max(rgb, axis=2)
    # Protect plumb bob body (eroded) + keep full braided linen line from y=0..220 cleanly!
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=6.0, bg_hi=24.0, band_px=8, erode_core=3)
    # Make sure the braided linen rope at top (x=475..555, y=0..230) keeps EVERY fine fiber crisp
    rope_zone = np.zeros_like(vis, dtype=bool)
    rope_zone[0:235, 475:555] = True
    rope_a = np.clip((max_c - 8.0) / 28.0, 0.0, 1.0)
    a = np.where(rope_zone, np.maximum(a, rope_a * (vis > 0.15)), a)
    # Cleanly open the small brass suspension eyelet hole (around x=480..545, y=180..240)
    eye_zone = np.zeros_like(vis, dtype=bool)
    eye_zone[180:245, 480:545] = True
    eye_hole = eye_zone & (max_c < 18.0) & (vis < 0.55)
    a = np.where(eye_hole, np.clip((max_c - 6.0) / 14.0, 0.0, 1.0), a)
    return defringe_rgba(rgb, a)


def process_twin_disc():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/twin_disc.jpg", "twin_disc")
    max_c = np.max(rgb, axis=2)
    # Vision already cut all 24 spoke gaps cleanly! Now also detect & cut ONLY the 3 small round rim holes,
    # strictly inside the outer bronze rim band (radius 305..385 from center) so dark inner hub shadows stay 100% solid!
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=6.0, bg_hi=22.0, band_px=5, erode_core=2)
    # Protect central bronze boss & spoke root collar (radius <= 116 around center 500, 508) as strictly opaque
    yy, xx = np.mgrid[0:1024, 0:1024]
    # Compute exact disc center from Vision mask bounding box
    ys_v, xs_v = np.nonzero(vis >= 0.5)
    cx_d, cy_d = 0.5 * (xs_v.min() + xs_v.max()), 0.5 * (ys_v.min() + ys_v.max())
    r_d = np.hypot(xx - cx_d, yy - cy_d)
    hub_solid = r_d <= 114.0
    a[hub_solid] = 1.0
    # Only search for the 3 small drilled holes in the outer bronze rim annulus (r in [295, 385])
    rim_band = (r_d >= 295.0) & (r_d <= 385.0)
    dark_in = (max_c < 14.0) & (a > 0.2) & rim_band
    n, lab, stats, _ = cv2.connectedComponentsWithStats(dark_in.astype(np.uint8), connectivity=4)
    hole_mask = np.zeros_like(dark_in)
    for i in range(1, n):
        area = stats[i, cv2.CC_STAT_AREA]
        if 150 <= area <= 4000:
            hole_mask |= (lab == i)
    hole_zone = cv2.dilate(hole_mask.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
    hole_a = np.clip((max_c - 8.0) / 22.0, 0.0, 1.0)
    a = np.where(hole_zone, np.minimum(a, hole_a), a)
    return defringe_rgba(rgb, a)


def process_feather_twin():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/feather_twin.jpg", "feather_twin")
    max_c = np.max(rgb, axis=2)
    # Feather has delicate wispy gold & purple barbs + thin dark notches between barbs.
    # Protect only the deep interior rachis/vane core (eroded by 8 px), and let the outer barb zone
    # use clean physical black-screen matting so EVERY barb hair stays crisp with zero black between barbs!
    vis_bin = (vis >= 0.5).astype(np.uint8)
    core = cv2.erode(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) > 0
    # Even inside the feather, narrow black splits between barbs have max_c < 9; open them cleanly!
    dark_splits = (max_c < 11.0) & (~connected_bg_from_border(max_c < 11.0))
    # Dilate Vision hull by 18 px to capture every delicate gold/purple wispy barb tip
    hull = cv2.dilate(vis_bin, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37))) > 0
    barb_a = np.clip((max_c - 6.0) / 24.0, 0.0, 1.0)
    a = np.zeros_like(vis)
    a[hull] = barb_a[hull]
    # Keep solid interior feather vanes opaque (unless it's a pure-black split between barbs)
    a = np.where(core & (max_c >= 12.0), np.maximum(a, 1.0), a)
    # Smooth micro-aliasing slightly
    a = cv2.GaussianBlur(a, (3, 3), 0.45)
    a = np.where(core & (max_c >= 16.0), 1.0, a)
    a[max_c <= 4.5] = 0.0
    return defringe_rgba(rgb, a, solid_thresh=0.92, unpremult_blend=0.45)


def process_aurelia_iron_pin():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/aurelia_iron_pin.jpg", "aurelia_iron_pin")
    # Dark forged iron pin has very dark shadows INSIDE the shaft; Apple Vision nailed BOTH the shaft and ring hole!
    # Keep a slightly tighter core erosion (2 px) and gentle bg_lo=4.5 so dark iron rim never gets eaten!
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=4.5, bg_hi=16.0, band_px=5, erode_core=2)
    return defringe_rgba(rgb, a, solid_thresh=0.92, unpremult_blend=0.25)


def process_meridian_dial_front():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/meridian_dial_front.jpg", "meridian_dial_front")
    # Also ensure every ray tip (even thin bright tips) is included cleanly
    max_c = np.max(rgb, axis=2)
    fg_cc = (max_c >= 12.0).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg_cc, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    main_fg = (lab == main_lbl).astype(np.float32)
    vis_comb = np.maximum(vis, main_fg)
    a = refine_edge_with_black_screen(rgb, vis_comb, bg_lo=6.5, bg_hi=22.0, band_px=6, erode_core=2)
    return defringe_rgba(rgb, a)


def process_meridian_dial_back():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/meridian_dial_back.jpg", "meridian_dial_back")
    # Vision dropped 5 shadowed rays on meridian_dial_back! Restore ALL 24 rays via connected component
    # of non-black studio foreground attached to the dial body, while keeping center dial 100% opaque!
    max_c = np.max(rgb, axis=2)
    fg_cc = (max_c >= 10.0).astype(np.uint8)
    # Close tiny 1-px shadow pinches along thin ray roots
    fg_cc = cv2.morphologyEx(fg_cc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg_cc, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    main_fg = (lab == main_lbl).astype(np.float32)
    # Fill any tiny dark shadow speck strictly inside the central circular dial plate
    vis_comb = np.maximum(vis, main_fg)
    # Protect central compass face (circle r=190 around 512, 512) as strictly solid
    yy, xx = np.mgrid[0:1024, 0:1024]
    center_disc = ((xx - 512) ** 2 + (yy - 512) ** 2) <= (195 ** 2)
    vis_comb[center_disc] = 1.0
    a = refine_edge_with_black_screen(rgb, vis_comb, bg_lo=5.5, bg_hi=19.0, band_px=6, erode_core=2)
    a[center_disc] = 1.0
    return defringe_rgba(rgb, a)


def process_servant_spectacles():
    rgb, vis = load_rgb_and_vision("scratch/stage_assets/objects/servant_spectacles.jpg", "servant_spectacles")
    max_c = np.max(rgb, axis=2)
    luma = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]

    # Step 1: Clean outer mask of the full spectacles (wire frames, curled ear-arms, bridge, lenses)
    # Ensure thin dark curled ear-arms are 100% preserved by unioning Vision with connected non-black foreground
    fg_cc = (max_c >= 10.0).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg_cc, connectivity=8)
    main_lbl = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    vis_comb = np.maximum(vis, (lab == main_lbl).astype(np.float32))
    a_outer = refine_edge_with_black_screen(rgb, vis_comb, bg_lo=5.5, bg_hi=20.0, band_px=6, erode_core=2)

    # Step 2: Precisely fit clean ellipses strictly INSIDE the two round metal wire rims!
    vis_solid = (vis >= 0.5).astype(np.uint8)
    lens_blobs = cv2.morphologyEx(vis_solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (65, 65)))
    contours, _ = cv2.findContours(lens_blobs, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    lens_inner = np.zeros_like(vis_solid)
    for cnt in sorted(contours, key=cv2.contourArea, reverse=True)[:2]:
        if len(cnt) >= 5 and cv2.contourArea(cnt) > 8000:
            (ecx, ecy), (ew, eh), eang = cv2.fitEllipse(cnt)
            # Shrink semi-axes inward by 22 px total (11 px radius) so the entire 360-deg metal wire rim + hinges stay 100% opaque!
            cv2.ellipse(lens_inner, ((ecx, ecy), (max(10.0, ew - 24.0), max(10.0, eh - 24.0)), eang), 1, -1)
    lens_w = cv2.GaussianBlur(lens_inner.astype(np.float32), (7, 7), 1.8)

    # Step 3: Physically realistic semi-transparent antique glass inside the two lenses!
    # Base glass veil: ~0.18 opacity so background (crimson, white, grey) clearly shows through;
    # dusty specks & subtle reflections raise opacity smoothly up to 0.65;
    # bright white diagonal crack (luma > 130) reaches 0.96-1.0 opacity!
    glass_signal = np.clip((luma - 18.0) / 170.0, 0.0, 1.0)
    crack_boost = np.clip((luma - 110.0) / 110.0, 0.0, 1.0) ** 0.7
    glass_alpha = np.clip(0.16 + 0.58 * (glass_signal ** 0.85) + 0.45 * crack_boost, 0.16, 1.0)

    # Lift dark-black-contaminated glass interior pixels to authentic pale warm-grey antique glass & bright white crack!
    # Under dark studio black, observed pixel C = glass_alpha * F_glass -> recover F_glass!
    f_glass = np.clip(rgb / np.maximum(glass_alpha[:, :, None], 0.28), 0.0, 255.0)
    # Subtle warm dusty-glass tint floor so dark lens areas look like translucent glass, NOT dark grey smudge on white!
    glass_tint = np.array([208.0, 200.0, 186.0], dtype=np.float32)[None, None, :]
    f_glass = np.clip(0.55 * f_glass + 0.45 * glass_tint, 0.0, 255.0)
    # Keep bright white crack crisp pure silver-white
    f_glass = np.where((luma > 140)[:, :, None], np.clip(rgb * 1.12, 0, 255), f_glass)

    # Combine opaque wire frames/arms with semi-transparent glass interiors
    a_final = a_outer * (1.0 - lens_w) + (a_outer * glass_alpha) * lens_w
    # First defringe the outer metal wire frames cleanly
    rgba_frame = defringe_rgba(rgb, a_outer, solid_thresh=0.92, unpremult_blend=0.30).astype(np.float32)
    out_rgb = rgba_frame[:, :, :3] * (1.0 - lens_w[:, :, None]) + f_glass * lens_w[:, :, None]
    out_rgb = np.where((a_final <= 0.004)[:, :, None], 0.0, out_rgb)
    rgba = np.dstack([np.clip(out_rgb, 0, 255), np.clip(a_final * 255.0, 0, 255)]).astype(np.uint8)
    return rgba


def process_chart_case():
    rgb, vis = load_rgb_and_vision("scratch/tower_assets/objects/chart_case.jpg", "chart_case")
    # Protect dark scorched black side of the tin cylinder (it's strictly inside Vision's mask!)
    # Use small core erosion (2 px) so scorched patina near edge stays completely opaque!
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=4.5, bg_hi=17.0, band_px=5, erode_core=2)
    return defringe_rgba(rgb, a, solid_thresh=0.92, unpremult_blend=0.25)


def process_servant_key():
    rgb, vis = load_rgb_and_vision("web/assets/items/item_servant_key.webp", "servant_key", size=1024)
    max_c = np.max(rgb, axis=2)
    a = refine_edge_with_black_screen(rgb, vis, bg_lo=7.0, bg_hi=24.0, band_px=6, erode_core=2)
    # Ensure EVERY interior lattice square & bow opening (pure black pixels max_c < 14) is 100% opened!
    dark_openings = (max_c < 14.0)
    open_zone = cv2.dilate(dark_openings.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    open_a = np.clip((max_c - 7.0) / 20.0, 0.0, 1.0)
    a = np.where(open_zone, np.minimum(a, open_a), a)
    return defringe_rgba(rgb, a)


OBJECTS = [
    ("lutenist_key",        process_lutenist_key),
    ("brass_plumb_bob",     process_brass_plumb_bob),
    ("twin_disc",           process_twin_disc),
    ("feather_twin",        process_feather_twin),
    ("aurelia_iron_pin",    process_aurelia_iron_pin),
    ("meridian_dial_front", process_meridian_dial_front),
    ("meridian_dial_back",  process_meridian_dial_back),
    ("servant_spectacles",  process_servant_spectacles),
    ("chart_case",          process_chart_case),
    ("servant_key",         process_servant_key),
]


def composite_over(rgba: np.ndarray, bg_rgb: tuple) -> np.ndarray:
    a = rgba[:, :, 3:4].astype(np.float32) / 255.0
    bg = np.array(bg_rgb, dtype=np.float32)[None, None, :]
    out = rgba[:, :, :3].astype(np.float32) * a + bg * (1.0 - a)
    return np.clip(out, 0, 255).astype(np.uint8)


def build_proof_sheet(rendered: dict, bg_rgb: tuple, out_path: str, title: str):
    cols, rows = 5, 2
    tile = 320
    pad = 16
    hdr = 44
    W = cols * tile + (cols + 1) * pad
    H = hdr + rows * (tile + 26) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), bg_rgb)
    draw = ImageDraw.Draw(sheet)
    txt_col = (235, 220, 200) if sum(bg_rgb) < 380 else (40, 35, 35)
    draw.text((pad, 12), title, fill=txt_col)
    for idx, (name, rgba) in enumerate(rendered.items()):
        r, c = divmod(idx, cols)
        x = pad + c * (tile + pad)
        y = hdr + pad + r * (tile + 26 + pad)
        comp = composite_over(rgba, bg_rgb)
        im_t = Image.fromarray(comp).resize((tile, tile), Image.Resampling.LANCZOS)
        sheet.paste(im_t, (x, y))
        draw.text((x + 6, y + tile + 4), f"{name}.png", fill=txt_col)
    sheet.save(out_path, "PNG", optimize=True)
    print(f"Saved proof sheet: {out_path}")


def main():
    rendered = {}
    for name, fn in OBJECTS:
        rgba = fn()
        out_path = os.path.join(OUT_DIR, f"{name}.png")
        Image.fromarray(rgba).save(out_path, "PNG", optimize=True)
        rendered[name] = rgba
        trans_pct = 100.0 * float(np.mean(rgba[:, :, 3] == 0))
        semi_pct = 100.0 * float(np.mean((rgba[:, :, 3] > 0) & (rgba[:, :, 3] < 250)))
        print(f"  ✓ {name:20s}  1024x1024 RGBA  transparent={trans_pct:5.1f}%  semi={semi_pct:4.1f}%")

    # Save required crimson proof sheet + white & mid-grey QA proof sheets
    build_proof_sheet(rendered, (0x2a, 0x08, 0x10), os.path.join(OUT_DIR, "_proof_crimson.png"),
                      "Tower III Satchel PNGs over #2a0810 (note: vow_chart source was empty placeholder)")
    build_proof_sheet(rendered, (255, 255, 255), os.path.join(WORK_DIR, "_proof_white.png"),
                      "QA Proof over White (#ffffff)")
    build_proof_sheet(rendered, (128, 128, 128), os.path.join(WORK_DIR, "_proof_grey.png"),
                      "QA Proof over Mid-Grey (#808080)")


if __name__ == "__main__":
    main()
