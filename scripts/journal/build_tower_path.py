#!/usr/bin/env python3
"""
The Tower Path · journal sheets 27 and 28 (Tower I & The Vault of the Grand Eclipse)
=====================================================================================
Four A5 faces rendered in the exact Renaissance notebook pipeline of Sheets 19 to 26:
- Sheet 27 · Cara A · The Cold Dome (game face with exact observatory floor plan & QR seal 27A)
- Sheet 27 · Cara B · The Bridge (Aurelia's notebook, spring 1971)
- Sheet 28 · Cara A · The Burnt Chart (light table with 6 exact star studs + The Alignment)
- Sheet 28 · Cara B · The Fourth Door (final page of the journal + The Book of Seekers)

Margins: Front faces (27A, 28A) have no pixels at X < 165; back faces (27B, 28B) none at X > 1583;
75 px clear band at the foot of every face (Y >= 2405).

Run alone:  python3 scripts/journal/build_tower_path.py
"""

import json
import math
import os
import sys

import cv2
import numpy as np
import pypdf

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from scripts.journal.geometry import CANVAS_WIDTH_PX, CANVAS_HEIGHT_PX
from scripts.journal.build_desert_games import (
    render_pencil_text,
    blit_rgba,
    draw_sketchy_line,
    GRAPHITE_COLOR,
    FONT_PATH,
)
from scripts.journal.build_desert_odyssey_expanded import _hatch_polygon
from scripts.journal.build_page06_07 import wrap_text_to_width, create_handdrawn_divider
from scripts.journal.build_entire_journal import create_pencil_emblem

FRONT_X0, BACK_X0, TEXT_W = 220, 198, 1330
FOOT = 75
BODY, BODY_LH = 35, 48

TOWER_DATA_PATH = os.path.join(PROJECT_ROOT, "scratch", "verifications", "tower_build", "tower_data.json")
TOWER_SHEETS_JSON = os.path.join(PROJECT_ROOT, "journal", "tower_sheets.json")
BUNDLE_PDF = os.path.join(PROJECT_ROOT, "journal", "impresion", "03_TOWER_PATH_HOJAS_27_28_A5.pdf")

# Shared geometry constants exported to journal/tower_sheets.json
DOME_CX, DOME_CY, DOME_K = 895, 1082, 52.0
SEAL_27A_CX, SEAL_27A_CY, SEAL_27A_R = 885, 2205, 174

TABLE_CX, TABLE_CY, TABLE_R = 805, 770, 324.0


# -------------------------------------------------------------------------
# Drawing kit (matching build_stage_path.py)
# -------------------------------------------------------------------------

def _canvas():
    return np.zeros((CANVAS_HEIGHT_PX, CANVAS_WIDTH_PX, 4), dtype=np.uint8)


def _text(canvas, text, x, y, size, seed, gc=GRAPHITE_COLOR, anchor="left"):
    img, _ = render_pencil_text(text, FONT_PATH, font_size=size, gc=gc, seed=seed)
    w = img.shape[1]
    x0 = x if anchor == "left" else (x - w // 2 if anchor == "center" else x - w)
    blit_rgba(canvas, img, int(round(x0)), int(round(y)))
    return w


def _wrap(text, size, max_w):
    return wrap_text_to_width(text, FONT_PATH, size, max_w)


def _paragraph(canvas, text, x, y, max_w, size=BODY, lh=BODY_LH, seed=0, gc=GRAPHITE_COLOR):
    for k, ln in enumerate(_wrap(text, size, max_w)):
        _text(canvas, ln, x, y, size, seed + k * 3, gc)
        y += lh
    return y


def _divider(canvas, x, y, w, seed, gc=GRAPHITE_COLOR):
    blit_rgba(canvas, create_handdrawn_divider(width=w, gc=gc, seed=seed), int(x), int(y))


def _pline(canvas, pts, gc=GRAPHITE_COLOR, alpha=195, seed=1, passes=2, closed=False, thick=1, wob=0.55):
    if len(pts) < 2:
        return
    rng = np.random.default_rng(seed)
    base = np.array(pts, dtype=np.float32)
    for p in range(passes):
        q = base + rng.normal(0, wob + 0.22 * p, base.shape)
        a = int(alpha * rng.uniform(0.82, 1.0))
        cv2.polylines(canvas, [np.round(q).astype(np.int32)], closed, (*gc, a), thick, cv2.LINE_AA)


def _circle_pts(cx, cy, r, a0=0.0, a1=2.0 * math.pi, n=96):
    return [(cx + r * math.cos(t), cy + r * math.sin(t)) for t in np.linspace(a0, a1, n)]


def _clear_foot(canvas):
    canvas[CANVAS_HEIGHT_PX - FOOT:, :, 3] = 0
    return canvas


def _load_tower_data():
    with open(TOWER_DATA_PATH, encoding="utf-8") as fh:
        return json.load(fh)


def _place_asset(canvas, rel_path, x, y, target_w):
    p = os.path.join(PROJECT_ROOT, rel_path)
    img = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if img is None:
        raise FileNotFoundError(f"Missing plate asset: {p}")
    ih, iw = img.shape[:2]
    target_h = int(round(ih * (target_w / float(iw))))
    scaled = cv2.resize(img, (int(target_w), target_h), interpolation=cv2.INTER_AREA if target_w < iw else cv2.INTER_LANCZOS4)
    blit_rgba(canvas, scaled, int(round(x)), int(round(y)))
    return int(target_w), target_h


def _draw_rotated_label_on_rim(canvas, text, cx, cy, r, angle_rad, size=22, gc=GRAPHITE_COLOR, seed=100):
    """Engraves a small-cap label tangentially along a circular brass rim (keeps baseline upright)."""
    from PIL import Image, ImageDraw, ImageFont
    scale = 3
    font = ImageFont.truetype(FONT_PATH, int(size * scale))
    dummy = Image.new("RGBA", (10, 10))
    d0 = ImageDraw.Draw(dummy)
    bbox = d0.textbbox((0, 0), text, font=font)
    tw = max(4, bbox[2] - bbox[0])
    th = max(4, bbox[3] - bbox[1])
    pad = 16 * scale
    im = Image.new("RGBA", (tw + pad * 2, th + pad * 2), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    draw.text((pad - bbox[0], pad - bbox[1]), text, font=font, fill=(255, 255, 255, 255))
    # Rotate tangentially so text reads cleanly around the rim (bottom months read left-to-right upright!)
    deg_ccw = -math.degrees(angle_rad) - 90.0
    # Normalize to (-180, 180]; flip bottom hemisphere labels so they are never upside-down
    while deg_ccw <= -180.0:
        deg_ccw += 360.0
    while deg_ccw > 180.0:
        deg_ccw -= 360.0
    if deg_ccw > 90.0 or deg_ccw < -90.0:
        deg_ccw += 180.0
    rot = im.rotate(deg_ccw, resample=Image.BICUBIC, expand=True)
    rw, rh = rot.size
    out_w, out_h = max(1, rw // scale), max(1, rh // scale)
    alpha = np.array(rot.resize((out_w, out_h), Image.LANCZOS))[:, :, 3].astype(np.float32)
    rng = np.random.default_rng(seed)
    grain = rng.normal(0, 10, alpha.shape)
    alpha = np.where(alpha > 18, np.clip(alpha * 0.90 + grain, 28, 240), 0).astype(np.uint8)
    patch = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    patch[:, :, 0], patch[:, :, 1], patch[:, :, 2], patch[:, :, 3] = gc[0], gc[1], gc[2], alpha
    px = int(round(cx + r * math.cos(angle_rad) - out_w / 2.0))
    py = int(round(cy + r * math.sin(angle_rad) - out_h / 2.0))
    # Direct alpha composite (engraved plate detail on brass rim, not body prose)
    th_c, tw_c = canvas.shape[:2]
    x1, y1 = max(0, px), max(0, py)
    x2, y2 = min(tw_c, px + out_w), min(th_c, py + out_h)
    if x2 > x1 and y2 > y1:
        sx1, sy1 = x1 - px, y1 - py
        sx2, sy2 = sx1 + (x2 - x1), sy1 + (y2 - y1)
        sa = patch[sy1:sy2, sx1:sx2, 3:4].astype(np.float32) / 255.0
        ta = canvas[y1:y2, x1:x2, 3:4].astype(np.float32) / 255.0
        oa = sa + ta * (1.0 - sa)
        safe = np.maximum(oa, 1e-5)
        canvas[y1:y2, x1:x2, :3] = np.clip(
            (patch[sy1:sy2, sx1:sx2, :3] * sa + canvas[y1:y2, x1:x2, :3] * ta * (1.0 - sa)) / safe, 0, 255
        ).astype(np.uint8)
        canvas[y1:y2, x1:x2, 3] = np.clip(oa[:, :, 0] * 255.0, 0, 255).astype(np.uint8)


# -------------------------------------------------------------------------
# FACE 27A · THE COLD DOME (exact observatory floor plan + seal 27A)
# -------------------------------------------------------------------------

def _draw_compass_rose(canvas, cx, cy, r=66, gc=GRAPHITE_COLOR, seed=27100):
    """Engraved Renaissance 8-point mariner/astronomer compass rose (north straight up)."""
    # Outer graduated degree bezel around the compass rose
    _pline(canvas, _circle_pts(cx, cy, r + 5, n=72), gc, alpha=130, seed=seed + 2, thick=1, wob=0.2)
    _pline(canvas, _circle_pts(cx, cy, r, n=64), gc, alpha=220, seed=seed, thick=2, wob=0.3)
    _pline(canvas, _circle_pts(cx, cy, r - 6, n=64), gc, alpha=155, seed=seed + 1, thick=1, wob=0.25)
    for k in range(36):
        a = k * (2 * math.pi / 36.0)
        r0 = r - 7 if k % 3 == 0 else r - 3.5
        cv2.line(canvas, (int(cx + r0 * math.cos(a)), int(cy + r0 * math.sin(a))),
                 (int(cx + r * math.cos(a)), int(cy + r * math.sin(a))), (*gc, 175), 1, cv2.LINE_AA)
    # Four intercardinal slim facets
    for deg in (45, 135, 225, 315):
        a = math.radians(deg - 90)
        tip = (cx + (r * 0.62) * math.cos(a), cy + (r * 0.62) * math.sin(a))
        wl = (cx + (r * 0.14) * math.cos(a - math.pi / 2), cy + (r * 0.14) * math.sin(a - math.pi / 2))
        wr = (cx + (r * 0.14) * math.cos(a + math.pi / 2), cy + (r * 0.14) * math.sin(a + math.pi / 2))
        cv2.fillPoly(canvas, [np.round([tip, wl, (cx, cy)]).astype(np.int32)], (*gc, 180), cv2.LINE_AA)
        _pline(canvas, [tip, wr, (cx, cy), wl, tip], gc, alpha=190, seed=seed + deg, passes=1, wob=0.2)
    # Four cardinal bold faceted points (North longest with fleur-de-lis spear!)
    for idx, deg in enumerate((0, 90, 180, 270)):
        a = math.radians(deg - 90)
        l_pt = r * (0.94 if idx == 0 else 0.78)
        tip = (cx + l_pt * math.cos(a), cy + l_pt * math.sin(a))
        wl = (cx + (r * 0.19) * math.cos(a - math.pi / 2), cy + (r * 0.19) * math.sin(a - math.pi / 2))
        wr = (cx + (r * 0.19) * math.cos(a + math.pi / 2), cy + (r * 0.19) * math.sin(a + math.pi / 2))
        cv2.fillPoly(canvas, [np.round([tip, wl, (cx, cy)]).astype(np.int32)], (*gc, 225), cv2.LINE_AA)
        _pline(canvas, [tip, wr, (cx, cy), wl, tip], gc, alpha=225, seed=seed + 50 + idx, passes=1, wob=0.2)
    cv2.circle(canvas, (int(cx), int(cy)), 5, (*gc, 235), -1, cv2.LINE_AA)
    # Tiny delicate engraved North arrow finial above N tip (no text collision)
    _pline(canvas, [(cx - 10, cy - r - 12), (cx, cy - r - 24), (cx + 10, cy - r - 12)], gc, alpha=225, seed=seed + 90, thick=2, wob=0.2)


def _draw_telescope_pier(canvas, cx, cy, r, gc=GRAPHITE_COLOR, seed=27200):
    """Engraved top-down round stone observatory pier filling EXACT radius r, with brass equatorial mount foot."""
    outer = _circle_pts(cx, cy, r, n=96)
    cv2.fillPoly(canvas, [np.round(outer).astype(np.int32)], (0, 0, 0, 0))
    # Cut stone ashlar ring courses & subtle chiaroscuro shadow on bottom-right side
    _hatch_polygon(canvas, outer, step=7, angle=45, gc=gc, alpha=65, seed=seed)
    shadow_arc = [(cx, cy)] + _circle_pts(cx, cy, r, a0=-0.15, a1=2.25, n=40)
    _hatch_polygon(canvas, shadow_arc, step=5, angle=-45, gc=gc, alpha=85, seed=seed + 1)
    # Concentric dressed-stone masonry ring joints
    r_mid = r * 0.72
    r_core = r * 0.44
    _pline(canvas, outer, gc, alpha=240, seed=seed + 2, thick=2, closed=True, wob=0.35)
    _pline(canvas, _circle_pts(cx, cy, r - 6, n=80), gc, alpha=170, seed=seed + 3, thick=1, closed=True, wob=0.25)
    _pline(canvas, _circle_pts(cx, cy, r_mid, n=72), gc, alpha=210, seed=seed + 4, thick=2, closed=True, wob=0.3)
    # Radial ashlar stone block joints
    for k in range(16):
        a = k * (2 * math.pi / 16.0)
        p0 = (cx + r_mid * math.cos(a), cy + r_mid * math.sin(a))
        p1 = (cx + r * math.cos(a), cy + r * math.sin(a))
        _pline(canvas, [p0, p1], gc, alpha=185, seed=seed + 10 + k, passes=1, wob=0.25)
    # Brass telescope mount base plate bolted to pier top (octagonal flange + polar cradle + brass rivets)
    flange = [(cx + r_core * 1.15 * math.cos(a), cy + r_core * 1.15 * math.sin(a)) for a in np.linspace(math.pi / 8, 2 * math.pi + math.pi / 8, 9)]
    cv2.fillPoly(canvas, [np.round(flange).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, flange, step=4, angle=30, gc=gc, alpha=110, seed=seed + 30)
    _pline(canvas, flange, gc, alpha=240, seed=seed + 31, thick=2, closed=True, wob=0.25)
    # Equatorial yoke & brass telescope cradle tube pointing slightly north-south
    yoke = [(cx - 16, cy - r_core * 0.95), (cx + 16, cy - r_core * 0.95), (cx + 22, cy + r_core * 0.85), (cx - 22, cy + r_core * 0.85)]
    cv2.fillPoly(canvas, [np.round(yoke).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, yoke, step=3, angle=80, gc=gc, alpha=145, seed=seed + 32)
    _pline(canvas, yoke, gc, alpha=245, seed=seed + 33, thick=2, closed=True, wob=0.25)
    # Central brass trunnion axis & 8 mounting bolt rivets
    cv2.circle(canvas, (int(cx), int(cy)), 12, (*gc, 235), 2, cv2.LINE_AA)
    cv2.circle(canvas, (int(cx), int(cy)), 5, (*gc, 235), -1, cv2.LINE_AA)
    for k in range(8):
        a = k * (math.pi / 4.0)
        bx, by = int(round(cx + r_core * 0.92 * math.cos(a))), int(round(cy + r_core * 0.92 * math.sin(a)))
        cv2.circle(canvas, (bx, by), 4, (*gc, 230), 1, cv2.LINE_AA)
        cv2.line(canvas, (bx - 2, by - 2), (bx + 2, by + 2), (*gc, 210), 1, cv2.LINE_AA)


def _draw_iron_brazier(canvas, cx, cy, r, gc=GRAPHITE_COLOR, seed=27300):
    """Engraved top-down iron brazier filling EXACT circle radius r, with tripod legs, coals, and subtle smoke curl."""
    outer = _circle_pts(cx, cy, r, n=64)
    cv2.fillPoly(canvas, [np.round(outer).astype(np.int32)], (0, 0, 0, 0))
    # Three forged iron tripod feet reaching cleanly to the exact radius r
    for k in range(3):
        a = math.radians(k * 120 + 30)
        p_in = (cx + r * 0.68 * math.cos(a), cy + r * 0.68 * math.sin(a))
        p_out = (cx + r * 0.98 * math.cos(a), cy + r * 0.98 * math.sin(a))
        _pline(canvas, [p_in, p_out], gc, alpha=235, seed=seed + k, thick=3, wob=0.25)
    # Heavy wrought-iron rim & dark glowing coal bed
    _hatch_polygon(canvas, outer, step=4, angle=45, gc=gc, alpha=130, seed=seed + 5)
    _hatch_polygon(canvas, _circle_pts(cx, cy, r * 0.76, n=48), step=3, angle=-45, gc=gc, alpha=165, seed=seed + 6)
    _pline(canvas, outer, gc, alpha=240, seed=seed + 7, thick=2, closed=True, wob=0.3)
    _pline(canvas, _circle_pts(cx, cy, r * 0.80, n=56), gc, alpha=225, seed=seed + 8, thick=2, closed=True, wob=0.25)
    # Riveted iron bowl strap bars & charcoal chunks
    for k in range(8):
        a = k * (math.pi / 4.0)
        cv2.circle(canvas, (int(cx + r * 0.90 * math.cos(a)), int(cy + r * 0.90 * math.sin(a))), 2, (*gc, 235), -1, cv2.LINE_AA)
    # Thin organic wisp of smoke curling lightly inside the brazier perimeter (so obstacle circle stays exact!)
    smoke1 = [(cx - 6 + 10 * math.sin(t * 2.2), cy + 12 - 28 * t) for t in np.linspace(0, 1, 18)]
    smoke2 = [(cx + 8 + 7 * math.cos(t * 2.5), cy + 6 - 24 * t) for t in np.linspace(0, 1, 16)]
    _pline(canvas, smoke1, gc, alpha=140, seed=seed + 20, passes=1, thick=1, wob=0.45)
    _pline(canvas, smoke2, gc, alpha=120, seed=seed + 21, passes=1, thick=1, wob=0.45)


def _draw_fallen_ladder(canvas, cx, cy, r, gc=GRAPHITE_COLOR, seed=27400):
    """Engraved top-down fallen wooden ladder broken in a tangled heap filling EXACT circle radius r."""
    outer = _circle_pts(cx, cy, r, n=64)
    cv2.fillPoly(canvas, [np.round(outer).astype(np.int32)], (0, 0, 0, 0))
    # Subtle circular shadow/dust boundary showing exact obstacle footprint
    _hatch_polygon(canvas, outer, step=6, angle=35, gc=gc, alpha=68, seed=seed)
    _pline(canvas, outer, gc, alpha=170, seed=seed + 1, passes=1, thick=1, closed=True, wob=0.45)
    # Two broken ladder sections lying across each other inside the circle of radius r
    for sec_i, (ang_deg, ox, oy, half_l, sep) in enumerate([(-28, -3, -4, r * 0.88, 12), (42, 4, 6, r * 0.80, 11)]):
        rad = math.radians(ang_deg)
        ux, uy = math.cos(rad), math.sin(rad)
        nx, ny = -uy, ux
        # Twin wooden rails
        for sgn in (-1, 1):
            p1 = (cx + ox - half_l * ux + sgn * sep * nx, cy + oy - half_l * uy + sgn * sep * ny)
            p2 = (cx + ox + half_l * ux + sgn * sep * nx, cy + oy + half_l * uy + sgn * sep * ny)
            _pline(canvas, [p1, p2], gc, alpha=240, seed=seed + 10 + sec_i * 5 + sgn, thick=3, wob=0.3)
        # Wooden rungs between the rails
        for rk in range(-3, 4):
            d = rk * (half_l * 0.25)
            p1 = (cx + ox + d * ux - sep * nx, cy + oy + d * uy - sep * ny)
            p2 = (cx + ox + d * ux + sep * nx, cy + oy + d * uy + sep * ny)
            _pline(canvas, [p1, p2], gc, alpha=220, seed=seed + 30 + sec_i * 10 + rk, thick=2, wob=0.25)


def _draw_mirror_stand(canvas, cx, cy, k, cracked=False, gc=GRAPHITE_COLOR, seed=27500):
    """Engraved brass mirror on a tripod stand (~0.9*k wide); Mirror III has visibly cracked star glass."""
    rad = 0.45 * k  # diameter = 0.90 * k
    # Three turned brass tripod legs splaying from center hub
    for leg_i in range(3):
        a = math.radians(leg_i * 120 + 90)
        p_foot = (cx + rad * 1.05 * math.cos(a), cy + rad * 1.05 * math.sin(a))
        _pline(canvas, [(cx, cy), p_foot], gc, alpha=225, seed=seed + leg_i, thick=2, wob=0.2)
        cv2.circle(canvas, (int(round(p_foot[0])), int(round(p_foot[1]))), 3, (*gc, 235), -1, cv2.LINE_AA)
    # Beveled circular/oval brass mirror casing resting atop tripod
    rim_out = _circle_pts(cx, cy, rad * 0.78, n=48)
    rim_in = _circle_pts(cx, cy, rad * 0.62, n=48)
    cv2.fillPoly(canvas, [np.round(rim_out).astype(np.int32)], (0, 0, 0, 0))
    _pline(canvas, rim_out, gc, alpha=245, seed=seed + 10, thick=2, closed=True, wob=0.25)
    _pline(canvas, rim_in, gc, alpha=220, seed=seed + 11, thick=1, closed=True, wob=0.2)
    # Brass rim bevel hatching
    _hatch_polygon(canvas, rim_out, step=5, angle=45, gc=gc, alpha=50, seed=seed + 12)
    cv2.fillPoly(canvas, [np.round(rim_in).astype(np.int32)], (0, 0, 0, 0))
    if cracked:
        # Mirror III: dramatic unmistakable STAR OF CRACKS radiating across the broken glass!
        icx, icy = cx + 2, cy - 2
        cv2.circle(canvas, (int(icx), int(icy)), 3, (*gc, 245), -1, cv2.LINE_AA)
        for ang_d in (18, 72, 128, 185, 242, 298, 344):
            ar = math.radians(ang_d)
            mid = (icx + rad * 0.30 * math.cos(ar + 0.12), icy + rad * 0.30 * math.sin(ar + 0.12))
            end = (cx + rad * 0.64 * math.cos(ar), cy + rad * 0.64 * math.sin(ar))
            _pline(canvas, [(icx, icy), mid, end], gc, alpha=245, seed=seed + 30 + ang_d, passes=2, thick=2, wob=0.2)
        # Secondary splinter fracture arcs
        _pline(canvas, _circle_pts(icx, icy, rad * 0.32, a0=0.4, a1=2.1, n=12), gc, alpha=200, seed=seed + 45, passes=1, wob=0.2)
    else:
        # Intact polished mirror sheen lines
        _pline(canvas, [(cx - rad * 0.35, cy - rad * 0.18), (cx + rad * 0.15, cy - rad * 0.42)], gc, alpha=155, seed=seed + 20, passes=1, wob=0.15)
        _pline(canvas, [(cx - rad * 0.28, cy + rad * 0.15), (cx + rad * 0.34, cy - rad * 0.22)], gc, alpha=140, seed=seed + 21, passes=1, wob=0.15)
        cv2.circle(canvas, (int(round(cx)), int(round(cy))), 2, (*gc, 220), -1, cv2.LINE_AA)


def _draw_chart_shelf_and_tube(canvas, sx, sy, vx, vy, k, gc=GRAPHITE_COLOR, seed=27600):
    """Engraved stone alcove at the chart shelf + short brass burning-glass tube (1.2*k long)
    pointing EXACTLY along the straight line from shelf to Mirror V."""
    # Wall normal pointing radially outward from dome center
    rad_out = math.atan2(sy - DOME_CY, sx - DOME_CX)
    ux_w, uy_w = math.cos(rad_out), math.sin(rad_out)
    tx_w, ty_w = -uy_w, ux_w
    # Recessed stone alcove box set into the wall behind (sx, sy)
    al_w, al_d = 34.0, 26.0
    alcove = [
        (sx - al_w * tx_w, sy - al_w * ty_w),
        (sx + al_w * tx_w, sy + al_w * ty_w),
        (sx + al_w * tx_w + al_d * ux_w, sy + al_w * ty_w + al_d * uy_w),
        (sx - al_w * tx_w + al_d * ux_w, sy - al_w * ty_w + al_d * uy_w),
    ]
    cv2.fillPoly(canvas, [np.round(alcove).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, alcove, step=4, angle=45, gc=gc, alpha=110, seed=seed)
    _pline(canvas, alcove, gc, alpha=240, seed=seed + 1, thick=2, closed=True, wob=0.25)
    # Three tiny rolled chart tubes tucked neatly on the shelf inside the alcove
    for r_off in (-16, 0, 16):
        rx = sx + r_off * tx_w + 13 * ux_w
        ry = sy + r_off * ty_w + 13 * uy_w
        cv2.circle(canvas, (int(round(rx)), int(round(ry))), 5, (*gc, 230), 1, cv2.LINE_AA)

    # Exact unit vector from shelf (sx, sy) toward Mirror V (vx, vy)!
    dx, dy = vx - sx, vy - sy
    dist = math.hypot(dx, dy)
    ux, uy = dx / dist, dy / dist
    nx, ny = -uy, ux
    tube_len = 1.2 * k  # exact 1.2 paces long!
    hw = 9.0
    p_base_l = (sx + hw * nx, sy + hw * ny)
    p_base_r = (sx - hw * nx, sy - hw * ny)
    p_tip_l = (sx + tube_len * ux + (hw + 2.5) * nx, sy + tube_len * uy + (hw + 2.5) * ny)
    p_tip_r = (sx + tube_len * ux - (hw + 2.5) * nx, sy + tube_len * uy - (hw + 2.5) * ny)
    tube = [p_base_l, p_tip_l, p_tip_r, p_base_r]
    cv2.fillPoly(canvas, [np.round(tube).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, tube, step=4, angle=math.degrees(math.atan2(uy, ux)) + 90, gc=gc, alpha=115, seed=seed + 10)
    _pline(canvas, tube, gc, alpha=245, seed=seed + 11, thick=2, closed=True, wob=0.2)
    # Turned brass rings along the burning-glass tube + curved glass lens face at front end
    for frac in (0.28, 0.72, 0.96):
        cx_r = sx + tube_len * frac * ux
        cy_r = sy + tube_len * frac * uy
        _pline(canvas, [(cx_r + (hw + 3) * nx, cy_r + (hw + 3) * ny), (cx_r - (hw + 3) * nx, cy_r - (hw + 3) * ny)],
               gc, alpha=240, seed=seed + 20 + int(frac * 10), thick=2, wob=0.15)


def _draw_brass_stud(canvas, x, y, r=11, gc=GRAPHITE_COLOR, seed=28200):
    """Engraved round brass rivet head (~22 px across) with screw slot and tiny cast shadow."""
    # Soft directional cast shadow down-right
    sh = _circle_pts(x + 3.5, y + 4.0, r + 1, n=28)
    _hatch_polygon(canvas, sh, step=3, angle=45, gc=gc, alpha=95, seed=seed)
    # Clear rivet cap & draw beveled brass head
    cap = _circle_pts(x, y, r, n=32)
    cv2.fillPoly(canvas, [np.round(cap).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, [(x, y)] + _circle_pts(x, y, r, a0=-0.2, a1=2.1, n=16), step=3, angle=45, gc=gc, alpha=90, seed=seed + 1)
    _pline(canvas, cap, gc, alpha=245, seed=seed + 2, thick=2, closed=True, wob=0.2)
    _pline(canvas, _circle_pts(x, y, r - 3, n=24), gc, alpha=165, seed=seed + 3, thick=1, closed=True, wob=0.15)
    # Diagonal milled screw slot across rivet head
    ang = math.radians(-32 + (seed % 5) * 14)
    dx, dy = (r - 2) * math.cos(ang), (r - 2) * math.sin(ang)
    nx, ny = -math.sin(ang) * 1.4, math.cos(ang) * 1.4
    _pline(canvas, [(x - dx + nx, y - dy + ny), (x + dx + nx, y + dy + ny)], gc, alpha=245, seed=seed + 4, thick=2, wob=0.1)
    _pline(canvas, [(x - dx - nx, y - dy - ny), (x + dx - nx, y + dy - ny)], gc, alpha=180, seed=seed + 5, thick=1, wob=0.1)


def _draw_small_order_disc(canvas, cx, cy, r=15, gc=GRAPHITE_COLOR):
    """Crisp engraved half-light, half-shadow disc (◐) of the Order with outer astrolabe hairline."""
    cv2.circle(canvas, (int(cx), int(cy)), int(r + 3), (*gc, 125), 1, cv2.LINE_AA)
    cv2.circle(canvas, (int(cx), int(cy)), int(r), (*gc, 240), 2, cv2.LINE_AA)
    cv2.line(canvas, (int(cx), int(cy - r)), (int(cx), int(cy + r)), (*gc, 240), 2, cv2.LINE_AA)
    # Left half shaded dark (classic ◐ symbol)
    angles = np.linspace(math.pi / 2.0, 1.5 * math.pi, 24)
    pts = [(int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))) for t in angles]
    cv2.fillPoly(canvas, [np.array(pts, np.int32)], (*gc, 235), cv2.LINE_AA)


def _draw_open_book_and_quill(canvas, bx0, by0, gc=GRAPHITE_COLOR, seed=28800):
    """Engraved Renaissance open codex lying on a carved wooden lectern, with brass-cornered
    leather boards, wide ruled right-hand page (empty 3rd signature line >= 700 px long and
    >= 90 px clear above it), plus a faceted bronze inkpot and goose quill beside it."""
    sp_x = bx0 + 210
    lp_x0 = bx0 + 36
    rp_x1 = bx0 + 1072
    pt_y0 = by0 + 22
    pt_y1 = by0 + 500

    # 1. Carved wooden lectern backboard, chamfered frame molding & projecting bottom book-rest ledge
    lec_pts = [
        (bx0 + 10, pt_y0 - 14),
        (rp_x1 + 26, pt_y0 - 14),
        (rp_x1 + 36, pt_y1 + 36),
        (bx0, pt_y1 + 36),
    ]
    _hatch_polygon(canvas, lec_pts, step=6, angle=45, gc=gc, alpha=52, seed=seed)
    _hatch_polygon(canvas, lec_pts, step=14, angle=4, gc=gc, alpha=28, seed=seed + 1)
    _pline(canvas, lec_pts, gc, alpha=235, seed=seed + 2, thick=2, closed=True, wob=0.35)
    # Inner chamfered lectern molding line
    _pline(canvas, [(bx0 + 18, pt_y0 - 6), (rp_x1 + 18, pt_y0 - 6), (rp_x1 + 26, pt_y1 + 20), (bx0 + 10, pt_y1 + 20)],
           gc, alpha=110, seed=seed + 4, passes=1, thick=1, closed=True, wob=0.25)
    # Bottom wooden book-rest lip molding with beveled shadow
    lip_pts = [(bx0 - 6, pt_y1 + 22), (rp_x1 + 42, pt_y1 + 22), (rp_x1 + 42, pt_y1 + 44), (bx0 - 6, pt_y1 + 44)]
    cv2.fillPoly(canvas, [np.round(lip_pts).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, lip_pts, step=4, angle=0, gc=gc, alpha=95, seed=seed + 5)
    _pline(canvas, lip_pts, gc, alpha=240, seed=seed + 6, thick=2, closed=True, wob=0.3)

    # 2. Heavy leather book cover boards peeking around the page block + brass corner bosses
    cov_pts = [(lp_x0 - 14, pt_y0 - 4), (rp_x1 + 14, pt_y0 - 4), (rp_x1 + 18, pt_y1 + 20), (lp_x0 - 18, pt_y1 + 20)]
    cv2.fillPoly(canvas, [np.round(cov_pts).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, cov_pts, step=4, angle=-45, gc=gc, alpha=115, seed=seed + 7)
    _pline(canvas, cov_pts, gc, alpha=240, seed=seed + 8, thick=2, closed=True, wob=0.3)
    # Brass corner protectors on the four cover corners
    for cx_b, cy_b, sx_b, sy_b in [
        (lp_x0 - 14, pt_y0 - 4, 1, 1), (rp_x1 + 14, pt_y0 - 4, -1, 1),
        (lp_x0 - 18, pt_y1 + 20, 1, -1), (rp_x1 + 18, pt_y1 + 20, -1, -1),
    ]:
        corner_tri = [(cx_b, cy_b), (cx_b + sx_b * 28, cy_b), (cx_b, cy_b + sy_b * 28)]
        _hatch_polygon(canvas, corner_tri, step=3, angle=35, gc=gc, alpha=170, seed=seed + 9)
        _pline(canvas, corner_tri, gc, alpha=230, seed=seed + 10, thick=1, closed=True, wob=0.2)

    # 3. Left foreshortened page block (stacked edges + curved top + Order seal vignette)
    l_top = [(lp_x0 + (sp_x - lp_x0) * u, pt_y0 + 10 * math.sin(math.pi * u) + 6 * u) for u in np.linspace(0, 1, 18)]
    l_bot = [(sp_x - (sp_x - lp_x0) * u, pt_y1 + 6 * (1 - u) + 10 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 18)]
    l_page = l_top + l_bot
    cv2.fillPoly(canvas, [np.round(l_page).astype(np.int32)], (0, 0, 0, 0))
    # Graduated gutter shadow near spine on left page
    l_sh = [(sp_x - 44, pt_y0 + 10), (sp_x, pt_y0 + 14), (sp_x, pt_y1 + 8), (sp_x - 44, pt_y1 + 10)]
    _hatch_polygon(canvas, l_sh, step=4, angle=82, gc=gc, alpha=82, seed=seed + 11)
    _pline(canvas, l_page, gc, alpha=235, seed=seed + 12, thick=2, closed=True, wob=0.3)
    # Small engraved Order frontispiece emblem + faint archival script lines on left page (zero real text)
    l_cx = (lp_x0 + sp_x) // 2 - 6
    _pline(canvas, _circle_pts(l_cx, pt_y0 + 82, 24, n=36), gc, alpha=110, seed=seed + 13, passes=1, thick=1, wob=0.25)
    _pline(canvas, _circle_pts(l_cx, pt_y0 + 82, 16, n=32), gc, alpha=85, seed=seed + 14, passes=1, thick=1, wob=0.25)
    _pline(canvas, [(l_cx, pt_y0 + 58), (l_cx, pt_y0 + 106)], gc, alpha=95, seed=seed + 15, passes=1, wob=0.2)
    for ly in range(pt_y0 + 145, pt_y1 - 45, 32):
        _pline(canvas, [(lp_x0 + 24, ly), (sp_x - 30, ly + 4)], gc, alpha=68, seed=seed + ly, passes=1, wob=0.45)
    # Stacked page thickness leaves along bottom & outer edge of left page
    for dy_s in (5, 10, 15):
        _pline(canvas, [(p[0] - dy_s * 0.45, p[1] + dy_s) for p in l_bot], gc, alpha=145, seed=seed + 20 + dy_s, passes=1, wob=0.25)

    # 4. Right-hand open page (wide & clean for the Book of Seekers entries + signature line!)
    r_top = [(sp_x + (rp_x1 - sp_x) * u, pt_y0 + 12 * (1 - u) ** 2 - 4 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 24)]
    r_bot = [(rp_x1 - (rp_x1 - sp_x) * u, pt_y1 + 10 * (u ** 2)) for u in np.linspace(0, 1, 24)]
    r_page = r_top + r_bot
    cv2.fillPoly(canvas, [np.round(r_page).astype(np.int32)], (0, 0, 0, 0))
    # Soft spine shadow on extreme left edge of right page only (strictly x < sp_x + 28, far from text!)
    r_sh = [(sp_x, pt_y0 + 12), (sp_x + 28, pt_y0 + 10), (sp_x + 28, pt_y1 + 8), (sp_x, pt_y1 + 10)]
    _hatch_polygon(canvas, r_sh, step=4, angle=85, gc=gc, alpha=75, seed=seed + 30)
    _pline(canvas, r_page, gc, alpha=240, seed=seed + 31, thick=2, closed=True, wob=0.3)
    for dy_s in (5, 10, 15):
        _pline(canvas, [(p[0] + dy_s * 0.45, p[1] + dy_s) for p in r_bot], gc, alpha=145, seed=seed + 35 + dy_s, passes=1, wob=0.25)
    # Raised spine leather bands at top and bottom of crease
    _pline(canvas, [(sp_x, pt_y0 + 12), (sp_x, pt_y1 + 12)], gc, alpha=230, seed=seed + 39, thick=2, wob=0.2)
    for y_band in (pt_y0 + 5, pt_y1 + 15):
        _pline(canvas, [(sp_x - 10, y_band), (sp_x + 10, y_band)], gc, alpha=220, seed=seed + 40, thick=3, wob=0.2)

    # 5. Three wide ruled lines on the right-hand page (exact coordinates preserved!)
    rx0 = sp_x + 56      # x = 501
    rx1 = rp_x1 - 36     # x = 1232 (total ruled line width = 731 px!)
    y_r1 = pt_y0 + 126
    y_r2 = pt_y0 + 240
    y_r3 = pt_y0 + 420   # 180 px below Line 2 -> > 120 px clear empty space above signature line!

    # Delicate corner-filigree brackets framing the right page margin (well outside text!)
    _pline(canvas, [(rx1 - 24, pt_y0 + 28), (rx1 + 12, pt_y0 + 28), (rx1 + 12, pt_y0 + 64)], gc, alpha=95, seed=seed + 42, passes=1, wob=0.2)
    _pline(canvas, [(rx1 - 24, pt_y1 - 26), (rx1 + 12, pt_y1 - 26), (rx1 + 12, pt_y1 - 62)], gc, alpha=95, seed=seed + 43, passes=1, wob=0.2)

    for idx_l, yr in enumerate((y_r1, y_r2)):
        cv2.line(canvas, (int(rx0), int(yr)), (int(rx1), int(yr)), (*gc, 145), 1, cv2.LINE_AA)
    disc_cx = rx0 + 16
    disc_cy = y_r3 - 18
    _draw_small_order_disc(canvas, disc_cx, disc_cy, r=14, gc=gc)
    sig_x0 = disc_cx + 28
    sig_x1 = rp_x1 - 24
    cv2.line(canvas, (int(sig_x0), int(y_r3)), (int(sig_x1), int(y_r3)), (*gc, 175), 2, cv2.LINE_AA)

    # 6. Faceted bronze Renaissance inkpot & natural feathered goose quill (X <= 1565 < 1583)
    ix = rp_x1 + 150
    iy = pt_y1 + 22
    _pline(canvas, [(ix - 46, iy), (ix + 46, iy), (ix + 40, iy - 12), (ix - 40, iy - 12)], gc, alpha=230, seed=seed + 50, closed=True, thick=2, wob=0.25)
    body = [(ix - 38, iy - 12), (ix - 46, iy - 44), (ix - 26, iy - 70), (ix + 26, iy - 70), (ix + 46, iy - 44), (ix + 38, iy - 12)]
    cv2.fillPoly(canvas, [np.round(body).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, [(ix + 2, iy - 70), (ix + 26, iy - 70), (ix + 46, iy - 44), (ix + 38, iy - 12), (ix + 2, iy - 12)], step=4, angle=58, gc=gc, alpha=105, seed=seed + 51)
    _hatch_polygon(canvas, [(ix - 14, iy - 70), (ix + 14, iy - 70), (ix + 20, iy - 12), (ix - 20, iy - 12)], step=5, angle=90, gc=gc, alpha=45, seed=seed + 52)
    _pline(canvas, body, gc, alpha=235, seed=seed + 53, closed=True, thick=2, wob=0.25)
    # Turned inkpot collar molding & glossy dark ink well
    _pline(canvas, [(ix - 26, iy - 70), (ix - 30, iy - 84), (ix + 30, iy - 84), (ix + 26, iy - 70)], gc, alpha=230, seed=seed + 54, closed=True, thick=2, wob=0.2)
    res_ell = [(ix + 25 * math.cos(u), iy - 84 + 7.5 * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 28)]
    _hatch_polygon(canvas, res_ell, step=2, angle=45, gc=gc, alpha=225, seed=seed + 55)
    _pline(canvas, res_ell, gc, alpha=240, seed=seed + 56, closed=True, thick=2, wob=0.2)

    # Organic goose quill with double-stroked rachis & feathered barbs
    q_pts = [(ix + 4 + 78 * u + 12 * math.sin(math.pi * u), iy - 86 - 282 * u) for u in np.linspace(0, 1, 34)]
    _pline(canvas, q_pts, gc, alpha=240, seed=seed + 60, thick=2, wob=0.2)
    v_left, v_right = [], []
    for i in range(9, 34):
        v = (i - 9) / 24.0
        px, py = q_pts[i]
        notch = 0.78 if i in (19, 25) else 1.0  # natural feather notch splits
        wl = 32 * notch * (math.sin(math.pi * v) ** 0.68) * (1 - 0.14 * v)
        wr = 23 * (math.sin(math.pi * v) ** 0.78) * (1 - 0.18 * v)
        v_left.append((px - wl, py - wl * 0.28))
        v_right.append((px + wr, py + wr * 0.28))
        if i % 2 == 0:
            _pline(canvas, [(px, py), v_left[-1]], gc, alpha=110, seed=seed + 70 + i, passes=1, wob=0.2)
            _pline(canvas, [(px, py), v_right[-1]], gc, alpha=95, seed=seed + 110 + i, passes=1, wob=0.2)
    _pline(canvas, v_left, gc, alpha=210, seed=seed + 61, thick=1, wob=0.35)
    _pline(canvas, v_right, gc, alpha=200, seed=seed + 62, thick=1, wob=0.35)
    _hatch_polygon(canvas, q_pts[9:] + v_left[::-1], step=5, angle=48, gc=gc, alpha=60, seed=seed + 63)
    _hatch_polygon(canvas, q_pts[9:] + v_right[::-1], step=5, angle=-28, gc=gc, alpha=55, seed=seed + 64)

    return (rx0, y_r1, y_r2, y_r3, sig_x1 - sig_x0, pt_y1 + 44)


# =========================================================================
# V2 · fewer words, more image: the paper is the key to the web rooms (14-12-2026)
# Outputs go to scratch/verifications/tower_sheets/v2 only. Nothing here writes under journal/.
# =========================================================================

OUT_DIR = os.path.join(PROJECT_ROOT, "scratch", "verifications", "tower_sheets", "v2")
V2_DOME_CX, V2_DOME_CY, V2_DOME_K = 885, 1052, 58.0


def _tw(text, size):
    from PIL import ImageFont
    return int(ImageFont.truetype(FONT_PATH, size).getlength(text))


def _engraved_star(canvas, x, y, r, gc, alpha=235, points=8):
    pts = []
    for i in range(points * 2):
        a = i * math.pi / points - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.38
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    cv2.fillPoly(canvas, [np.round(pts).astype(np.int32)], (*gc, alpha), cv2.LINE_AA)
    cv2.circle(canvas, (int(x), int(y)), int(r * 1.45), (*gc, 120), 1, cv2.LINE_AA)


def _dotted(canvas, p0, p1, gc, gap=14, alpha=200, seed=1):
    x0, y0 = p0
    x1, y1 = p1
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / gap))
    for i in range(n + 1):
        t = i / n
        cv2.circle(canvas, (int(x0 + (x1 - x0) * t), int(y0 + (y1 - y0) * t)), 2, (*gc, alpha), -1, cv2.LINE_AA)


def _rough_scrap(canvas, cx, cy, rx, ry, ang_deg, gc, seed):
    """A charred scrap of vellum (clears what is under it): the tile of one burnt piece."""
    rng = np.random.default_rng(seed)
    rad = math.radians(ang_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    rot = lambda px, py: (cx + px * ca - py * sa, cy + px * sa + py * ca)
    n_v = 34
    pts, inner = [], []
    for i in range(n_v):
        t = 2 * math.pi * i / n_v
        w = 1.0 + 0.07 * math.sin(3 * t + seed) + 0.05 * math.cos(5 * t - seed) + rng.uniform(-0.045, 0.045)
        pts.append(rot(rx * w * math.cos(t), ry * w * math.sin(t)))
        inner.append(rot(rx * 0.86 * w * math.cos(t), ry * 0.86 * w * math.sin(t)))
    cv2.fillPoly(canvas, [np.round(pts).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, pts, step=4, angle=ang_deg + 45, gc=gc, alpha=135, seed=seed + 1)
    cv2.fillPoly(canvas, [np.round(inner).astype(np.int32)], (0, 0, 0, 0))
    _pline(canvas, pts, gc, alpha=245, seed=seed + 2, thick=2, closed=True, wob=0.5)
    _pline(canvas, inner, gc, alpha=120, seed=seed + 3, passes=1, thick=1, closed=True, wob=0.5)


# ---- the star-pictures of the web (S30 FIGS and LINES, in chart units) ----
FIGS = {
    "bear": [[-0.0073, 0.0009], [0.0269, 0.021], [0.0712, 0.0355], [0.1199, 0.0233], [0.1583, -0.0064], [0.181, 0.0164], [0.1343, 0.0473]],
    "lyre": [[0.2994, 0.4156], [0.2915, 0.4353], [0.3041, 0.4778], [0.2889, 0.495], [0.2765, 0.4533]],
    "cross": [[0.0363, 0.4457], [0.0817, 0.4906], [0.2356, 0.5739], [0.0337, 0.5593], [0.1443, 0.4248]],
    "eagle": [[0.2414, 0.7746], [0.2511, 0.7532], [0.2328, 0.8028]],
    "kite": [[0.695, -0.1362], [0.628, -0.0412], [0.5656, 0.0383], [0.4961, 0.0042], [0.5131, -0.0628], [0.5918, -0.073]],
    "bull": [[-0.6714, -0.2987], [-0.6991, -0.2538], [-0.6777, -0.2565], [-0.6559, -0.2671], [-0.6448, -0.1355]],
    "plough": [[0.1452, -0.2423], [0.1705, -0.2898], [0.2497, -0.2636], [0.2483, -0.2169], [0.2902, -0.1779], [0.3203, -0.1427], [0.3867, -0.1265]],
    "cass": [[-0.2267, 0.2092], [-0.2745, 0.1913], [-0.2514, 0.15], [-0.2728, 0.1189], [-0.2526, 0.0743]],
}
LINES = {"bear": [[0, 1, 2, 3], [3, 4, 5, 6, 3]], "lyre": [[0, 1], [1, 2, 3, 4, 1]], "cross": [[0, 1, 2], [3, 1, 4]], "eagle": [[1, 0, 2]],
         "kite": [[0, 1, 2, 3, 4, 5, 0]], "bull": [[0, 1, 2, 3]], "plough": [[0, 1, 2, 3, 0], [3, 4, 5, 6]], "cass": [[0, 1, 2, 3, 4]]}
# the eight pieces, in the web's order (S30 PIECES): figure, name on the stud, tile name
PIECES = [("bear", "Polaris"), ("lyre", "Vega"), ("cross", "Deneb"), ("eagle", "Altair"),
          ("kite", "Arcturus"), ("bull", "Aldebaran"), ("plough", None), ("cass", None)]


def _star_picture(canvas, fig, cx, cy, box_w, box_h, rot_deg, gc, seed, hole=True):
    """The neighbours of a star as the room draws them: runs of small stars joined by a thin line,
    the great star pierced by its pin-hole. Turned like a loose piece (never upright)."""
    pts = np.array(FIGS[fig], dtype=np.float64)
    pts -= (pts.min(0) + pts.max(0)) / 2.0
    a = math.radians(rot_deg)
    R = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]])
    pts = pts @ R.T
    w = pts[:, 0].max() - pts[:, 0].min()
    h = pts[:, 1].max() - pts[:, 1].min()
    s = min(box_w / max(w, 1e-6), box_h / max(h, 1e-6))
    P = [(cx + p[0] * s, cy + p[1] * s) for p in pts]
    for k, run in enumerate(LINES[fig]):
        _pline(canvas, [P[i] for i in run], gc, alpha=170, seed=seed + k, passes=1, thick=1, wob=0.25)
    for i, (x, y) in enumerate(P):
        great = hole and i == 0
        if great:
            cv2.circle(canvas, (int(x), int(y)), 17, (*gc, 110), 1, cv2.LINE_AA)
            _engraved_star(canvas, x, y, 13, gc, alpha=225)
            cv2.circle(canvas, (int(x), int(y)), 5, (0, 0, 0, 0), -1, cv2.LINE_AA)   # the pin-hole, burnt through
            cv2.circle(canvas, (int(x), int(y)), 5, (*gc, 245), 1, cv2.LINE_AA)
        else:
            r = 8
            cv2.line(canvas, (int(x - r), int(y)), (int(x + r), int(y)), (*gc, 225), 1, cv2.LINE_AA)
            cv2.line(canvas, (int(x), int(y - r)), (int(x), int(y + r)), (*gc, 225), 1, cv2.LINE_AA)
            cv2.circle(canvas, (int(x), int(y)), 3, (*gc, 240), -1, cv2.LINE_AA)


# =========================================================================
# 27A · THE COLD DOME
# =========================================================================

def _numeral_tag(canvas, x, y, text, gc, seed):
    """A small engraved brass tag with the numeral of a stand (the same I-VII as in the room)."""
    w, h = 74, 56
    box = [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]
    cv2.fillPoly(canvas, [np.round(box).astype(np.int32)], (0, 0, 0, 0))
    _pline(canvas, box, gc, alpha=240, seed=seed, thick=2, closed=True, wob=0.3)
    inner = [(x - w / 2 + 6, y - h / 2 + 6), (x + w / 2 - 6, y - h / 2 + 6), (x + w / 2 - 6, y + h / 2 - 6), (x - w / 2 + 6, y + h / 2 - 6)]
    _pline(canvas, inner, gc, alpha=150, seed=seed + 1, thick=1, closed=True, wob=0.2)
    _text(canvas, text, x, y - 25, 34, seed + 2, gc, anchor="center")


def _legend_icon(canvas, kind, x, y, gc, seed):
    if kind == "smoke":
        _draw_iron_brazier(canvas, x, y, 36, gc=gc, seed=seed)
    elif kind == "stone":
        _draw_telescope_pier(canvas, x, y, 38, gc=gc, seed=seed)
    elif kind == "iron":
        _draw_fallen_ladder(canvas, x, y, 36, gc=gc, seed=seed)
    elif kind == "glass":
        _draw_mirror_stand(canvas, x, y, 100, cracked=True, gc=gc, seed=seed)


def render_game_27a_cold_dome(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    from scripts.journal import sheet_seal
    data = _load_tower_data()["dome"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W
    cx, cy, k = V2_DOME_CX, V2_DOME_CY, V2_DOME_K

    _text(c, "The Cold Dome", X0, 62, 64, 27001, gc)
    _divider(c, X0, 142, W, 27003, gc)
    hermes = "Hermes: My dome is dark and every mirror faces the wall. One thread of Polaris is enough, if we can carry it to the shelf."
    _paragraph(c, hermes, X0, 174, W, size=35, lh=45, seed=27010, gc=gc)

    r_in = 10.0 * k
    r_out = r_in + 32.0
    to_px = lambda e, n: (cx + e * k, cy - n * k)

    _text(c, "Polaris", cx, 298, 30, 27040, gc, anchor="center")
    _engraved_star(c, cx, 398, 17, gc)
    _draw_compass_rose(c, 303, 520, r=56, gc=gc, seed=27100)

    gap_half = 0.07
    a_start = -math.pi / 2.0 + gap_half
    a_end = 1.5 * math.pi - gap_half
    arc_out = _circle_pts(cx, cy, r_out, a0=a_start, a1=a_end, n=200)
    arc_in = _circle_pts(cx, cy, r_in, a0=a_start, a1=a_end, n=200)
    wall_poly = arc_out + list(reversed(arc_in))
    _hatch_polygon(c, wall_poly, step=6, angle=45, gc=gc, alpha=95, seed=27050)
    _hatch_polygon(c, wall_poly, step=10, angle=-45, gc=gc, alpha=60, seed=27051)
    _pline(c, _circle_pts(cx, cy, r_out + 5, a0=a_start, a1=a_end, n=200), gc, alpha=130, seed=27049, passes=1, thick=1, wob=0.25)
    _pline(c, arc_out, gc, alpha=245, seed=27052, thick=2, wob=0.35)
    _pline(c, arc_in, gc, alpha=245, seed=27053, thick=2, wob=0.35)
    for b_deg in range(0, 360, 30):
        if b_deg in (0, 30, 150, 180, 210, 330):
            continue
        b_rad = math.radians(b_deg - 90)
        ux_b, uy_b = math.cos(b_rad), math.sin(b_rad)
        nx_b, ny_b = -uy_b, ux_b
        pil = [(cx + (r_out + 1) * ux_b - 9 * nx_b, cy + (r_out + 1) * uy_b - 9 * ny_b),
               (cx + (r_out + 10) * ux_b - 7 * nx_b, cy + (r_out + 10) * uy_b - 7 * ny_b),
               (cx + (r_out + 10) * ux_b + 7 * nx_b, cy + (r_out + 10) * uy_b + 7 * ny_b),
               (cx + (r_out + 1) * ux_b + 9 * nx_b, cy + (r_out + 1) * uy_b + 9 * ny_b)]
        _hatch_polygon(c, pil, step=3, angle=b_deg + 45, gc=gc, alpha=110, seed=27075 + b_deg)
        _pline(c, pil, gc, alpha=220, seed=27076 + b_deg, thick=1, closed=True, wob=0.2)
    for seg_i in range(52):
        ang = a_start + (a_end - a_start) * (seg_i / 51.0)
        p0 = (cx + r_in * math.cos(ang), cy + r_in * math.sin(ang))
        p1 = (cx + r_out * math.cos(ang), cy + r_out * math.sin(ang))
        _pline(c, [p0, p1], gc, alpha=190, seed=27060 + seg_i, passes=1, thick=2 if seg_i in (0, 51) else 1, wob=0.2)
    for sgn in (-1, 1):
        ang_j = -math.pi / 2.0 + sgn * gap_half
        p0 = (cx + (r_in - 6) * math.cos(ang_j), cy + (r_in - 6) * math.sin(ang_j))
        p1 = (cx + (r_out + 6) * math.cos(ang_j), cy + (r_out + 6) * math.sin(ang_j))
        _pline(c, [p0, p1], gc, alpha=245, seed=27095 + sgn, thick=3, wob=0.2)
    for r_pav, al_p in ((r_in - 12, 78), (r_in * 0.72, 46), (r_in * 0.44, 46)):
        full = r_pav <= r_in - 20
        _pline(c, _circle_pts(cx, cy, r_pav, a0=0.0 if full else a_start, a1=2 * math.pi if full else a_end, n=140),
               gc, alpha=al_p, seed=27099 + int(r_pav), passes=1, thick=1, wob=0.25)
    for rib_i in range(12):
        r_ang = math.radians(rib_i * 30 - 90)
        _pline(c, [(cx + (2.35 * k) * math.cos(r_ang), cy + (2.35 * k) * math.sin(r_ang)),
                   (cx + (r_in - 14) * math.cos(r_ang), cy + (r_in - 14) * math.sin(r_ang))],
               gc, alpha=38, seed=27120 + rib_i, passes=1, thick=1, wob=0.25)

    blocks_px = {}
    for bname, (be, bn, br) in data["blocks"].items():
        bx, by = to_px(be, bn)
        rad_px = br * k
        blocks_px[bname] = [round(bx, 1), round(by, 1), round(rad_px, 1)]
        if bname == "pier":
            _draw_telescope_pier(c, bx, by, rad_px, gc=gc, seed=27200)
        elif bname.startswith("brazier"):
            _draw_iron_brazier(c, bx, by, rad_px, gc=gc, seed=27300 + len(blocks_px))
        else:
            _draw_fallen_ladder(c, bx, by, rad_px, gc=gc, seed=27400)

    mirrors_px = {}
    label_offsets = {"I": (86, 0), "II": (0, 84), "III": (0, -82), "IV": (0, -84), "V": (86, 0), "VI": (-86, 0), "VII": (86, 0)}
    cracked_set = set(data.get("cracked", ["III"]))
    for m_id, (me, mn) in data["mirrors"].items():
        mx, my = to_px(me, mn)
        mirrors_px[m_id] = [round(mx, 1), round(my, 1)]
        _draw_mirror_stand(c, mx, my, k * 1.2, cracked=(m_id in cracked_set), gc=gc, seed=27500 + len(mirrors_px) * 19)
        odx, ody = label_offsets[m_id]
        _numeral_tag(c, mx + odx, my + ody, m_id, gc, 27580 + len(mirrors_px))

    se, sn = data["shelf"]
    sx, sy = to_px(se, sn)
    vx, vy = mirrors_px["V"]
    _draw_chart_shelf_and_tube(c, sx, sy, vx, vy, k, gc=gc, seed=27600)
    _text(c, "The chart shelf", 1592, 1500, 30, 27650, gc, anchor="right")
    _text(c, "and burning-glass", 1592, 1538, 30, 27651, gc, anchor="right")

    # the thread of Polaris: from the star, through the slit, to Mirror I (rule I, drawn instead of written)
    _dotted(c, (cx, 428), (cx, mirrors_px["I"][1] - 40), gc)

    # the legend: light stops at smoke, stone, iron; and dies in broken glass
    ly = 1770
    _text(c, "Light stops at", X0, ly - 22, 30, 27701, gc)
    for kind, label, ix in (("smoke", "smoke", 640), ("stone", "stone", 850), ("iron", "iron", 1060), ("glass", "broken glass", 1300)):
        _legend_icon(c, kind, ix, ly, gc, 27710 + ix % 17)
        _text(c, label, ix, ly + 84, 30, 27720 + ix % 13, gc, anchor="center")

    _text(c, "Aurelia: A mirror gives back twice what you turn it. Turn gently.", X0, 1925, 35, 27780, gc)

    _divider(c, X0, 1992, W, 27800, gc)
    sheet_seal.draw_seal(c, SEAL_27A_CX, SEAL_27A_CY, SEAL_27A_R, "27A", gc=gc, seed=27900)

    if record is not None:
        record["27A"] = {"cx": cx, "cy": cy, "k": k, "mirrors": mirrors_px, "blocks": blocks_px,
                         "shelf": [round(sx, 1), round(sy, 1)], "seal": {"cx": SEAL_27A_CX, "cy": SEAL_27A_CY, "r": SEAL_27A_R}}
    return _clear_foot(c)


# =========================================================================
# 27B · THE BRIDGE (Aurelia IV)
# =========================================================================

def _draw_door_sketch(canvas, cx, top, w, h, gc, seed=27700):
    """A door in the rock under the first arch: stone arch, six rings, no keyhole."""
    x0, x1 = cx - w // 2, cx + w // 2
    rng = np.random.default_rng(seed)
    base = [(x0 - 70, top + h + 8), (x0 - 82, top + h * 0.55), (x0 - 66, top + 70), (x0 - 24, top - 22), (cx, top - 46), (x1 + 28, top - 30),
            (x1 + 74, top + 36), (x1 + 86, top + h * 0.6), (x1 + 72, top + h + 8)]
    rock = [(px + rng.uniform(-9, 9), py + rng.uniform(-9, 9)) for px, py in base]
    _hatch_polygon(canvas, rock, step=7, angle=62, gc=gc, alpha=48, seed=seed)
    mask = np.zeros(canvas.shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.round(rock).astype(np.int32)], 255)
    for _ in range(520):   # loose pencil strokes: the rock, drawn by hand
        px = rng.uniform(x0 - 90, x1 + 90)
        py = rng.uniform(top - 50, top + h + 8)
        if not (0 <= int(py) < mask.shape[0] and 0 <= int(px) < mask.shape[1]) or mask[int(py), int(px)] == 0:
            continue
        if x0 + 6 < px < x1 - 6 and py > top + w / 2.0 - (w / 2.0) * math.sqrt(max(0.0, 1 - ((px - cx) / (w / 2.0 + 1)) ** 2)) - 6:
            continue
        ang = math.radians(rng.uniform(-80, -40) if rng.random() < 0.7 else rng.uniform(20, 50))
        ln = rng.uniform(14, 34)
        cv2.line(canvas, (int(px), int(py)), (int(px + ln * math.cos(ang)), int(py + ln * math.sin(ang))), (*gc, int(rng.uniform(70, 150))), 1, cv2.LINE_AA)
    _pline(canvas, rock, gc, alpha=200, seed=seed + 2, thick=1, closed=True, wob=1.2)
    arch = [(x0, top + h)] + [(cx + (w / 2.0) * math.cos(t), top + w / 2.0 - (w / 2.0) * math.sin(t)) for t in np.linspace(math.pi, 0, 40)] + [(x1, top + h)]
    cv2.fillPoly(canvas, [np.round(arch).astype(np.int32)], (0, 0, 0, 0))
    inner = [(x0 + 22, top + h)] + [(cx + (w / 2.0 - 22) * math.cos(t), top + w / 2.0 - (w / 2.0 - 22) * math.sin(t)) for t in np.linspace(math.pi, 0, 40)] + [(x1 - 22, top + h)]
    _hatch_polygon(canvas, inner, step=4, angle=82, gc=gc, alpha=60, seed=seed + 3)
    _pline(canvas, arch, gc, alpha=245, seed=seed + 4, thick=2, wob=0.35)
    _pline(canvas, inner, gc, alpha=200, seed=seed + 5, thick=2, wob=0.3)
    for i in range(11):   # voussoirs
        t = math.pi - (i + 0.5) * math.pi / 11
        _pline(canvas, [(cx + (w / 2.0 - 22) * math.cos(t), top + w / 2.0 - (w / 2.0 - 22) * math.sin(t)),
                        (cx + (w / 2.0) * math.cos(t), top + w / 2.0 - (w / 2.0) * math.sin(t))], gc, alpha=190, seed=seed + 10 + i, passes=1, wob=0.2)
    # six rings in two rows of three (no keyhole)
    rr = 24
    for row, ry in enumerate((top + h * 0.54, top + h * 0.80)):
        for col in range(3):
            rx = cx + (col - 1) * 82
            cv2.fillPoly(canvas, [np.round(_circle_pts(rx, ry, rr, n=32)).astype(np.int32)], (0, 0, 0, 0))
            _pline(canvas, _circle_pts(rx, ry, rr, n=40), gc, alpha=245, seed=seed + 30 + row * 3 + col, thick=2, closed=True, wob=0.2)
            _pline(canvas, _circle_pts(rx, ry, rr - 8, n=32), gc, alpha=170, seed=seed + 40 + row * 3 + col, thick=1, closed=True, wob=0.2)
            cv2.circle(canvas, (int(rx), int(ry)), 3, (*gc, 230), -1, cv2.LINE_AA)


def render_art_27b_bridge(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    c = _canvas()
    X0, W = BACK_X0, TEXT_W
    _text(c, "The Bridge", X0, 74, 64, 27501, gc)
    _divider(c, X0, 162, W, 27503, gc)
    p1 = "Aurelia, spring 1971: I cross it running, the chart case on my back. He shouts. I shout back that charts are lighter than worries."
    y = _paragraph(c, p1, X0, 206, W, size=37, lh=52, seed=27510, gc=gc)

    bw, bh = _place_asset(c, "journal/page27/assets/davinci_southern_bridge_alpha.png", X0 + 2, y + 50, target_w=1330)
    y = y + 50 + bh + 90

    # two small plates side by side: the chart case, the door under the first arch
    cw, ch = _place_asset(c, "journal/page27/assets/davinci_chart_case_alpha.png", X0 + 6, y + 40, target_w=640)
    _text(c, "The chart case. It floats, he says.", X0 + 40, y + 40 + ch + 50, 30, 27540, gc)
    door_cx = X0 + 1020
    door_top = y + 20
    _draw_door_sketch(c, door_cx, door_top, 270, 400, gc)
    cap = "Under the first arch, a door: six rings, no keyhole. It waits for someone."
    ylines = _wrap(cap, 30, 430)
    yy = door_top + 400 + 56
    for i, ln in enumerate(ylines):
        _text(c, ln, door_cx - 215, yy + i * 38, 30, 27545 + i, gc)
    y = max(y + 40 + ch + 50 + 40, yy + len(ylines) * 38) + 76

    _divider(c, X0, y + 30, 720, 27580, gc)
    _paragraph(c, "Hermes, this winter: She has not asked about the bridge. I have not dared to tell her.", X0, y + 86, W, size=37, lh=52, seed=27590, gc=gc)
    return _clear_foot(c)


# =========================================================================
# 28A · THE BURNT CHART + THE ALIGNMENT
# =========================================================================

V2_TABLE_CX, V2_TABLE_CY, V2_TABLE_R = 885, 686, 320.0


def _light_table(c, data, cx, cy, R, gc, record=None):
    r_bevel_in, r_rim_mid, r_rim_out, r_outer_lip = R + 10.0, R + 34.0, R + 58.0, R + 66.0
    rim_poly = _circle_pts(cx, cy, r_outer_lip, n=160) + list(reversed(_circle_pts(cx, cy, R, n=160)))
    _hatch_polygon(c, rim_poly, step=7, angle=45, gc=gc, alpha=38, seed=28050)
    for rr, th, al, sd in [(r_outer_lip, 2, 240, 28051), (r_rim_out, 1, 185, 28052), (r_bevel_in, 1, 185, 28053), (R, 2, 245, 28054)]:
        _pline(c, _circle_pts(cx, cy, rr, n=180), gc, alpha=al, seed=sd, thick=th, closed=True, wob=0.3)
    months = ["SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER", "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST"]
    for m_i, m_name in enumerate(months):
        ang_center = math.pi / 2.0 + m_i * (math.pi / 6.0)
        ang_div = ang_center - math.pi / 12.0
        _pline(c, [(cx + R * math.cos(ang_div), cy + R * math.sin(ang_div)), (cx + r_rim_out * math.cos(ang_div), cy + r_rim_out * math.sin(ang_div))],
               gc, alpha=185, seed=28060 + m_i, passes=1, wob=0.15)
        for sub in range(1, 6):
            asub = ang_div + sub * (math.pi / 36.0)
            cv2.line(c, (int(cx + R * math.cos(asub)), int(cy + R * math.sin(asub))),
                     (int(cx + r_bevel_in * math.cos(asub)), int(cy + r_bevel_in * math.sin(asub))), (*gc, 145), 1, cv2.LINE_AA)
        _draw_rotated_label_on_rim(c, m_name, cx, cy, r_rim_mid, ang_center, size=22, gc=gc, seed=28100 + m_i)
    for k_riv in range(12):
        ra = math.radians(k_riv * 30 + 15)
        cv2.circle(c, (int(round(cx + (r_rim_out + 4) * math.cos(ra))), int(round(cy + (r_rim_out + 4) * math.sin(ra)))), 2, (*gc, 185), -1, cv2.LINE_AA)
    for rf, dashed in ((0.30, False), (0.58, True), (0.85, False)):
        rr = R * rf
        if dashed:
            for d_i in range(48):
                a0_d = 2 * math.pi * d_i / 48.0
                _pline(c, _circle_pts(cx, cy, rr, a0=a0_d, a1=a0_d + (math.pi / 48.0) * 0.9, n=5), gc, alpha=52, seed=28140 + d_i, passes=1, thick=1, wob=0.15)
        else:
            _pline(c, _circle_pts(cx, cy, rr, n=120), gc, alpha=44, seed=28130 + int(rf * 100), passes=1, thick=1, wob=0.2)
    for h_i in range(12):
        ha = math.radians(h_i * 30)
        _pline(c, [(cx + (R * 0.14) * math.cos(ha), cy + (R * 0.14) * math.sin(ha)), (cx + (R - 4) * math.cos(ha), cy + (R - 4) * math.sin(ha))],
               gc, alpha=36, seed=28190 + h_i, passes=1, thick=1, wob=0.2)
    # the brass needle at the foot: the night of 23 September stands under it
    nx, ny = cx, cy + r_outer_lip + 10
    tri = [(nx, ny), (nx - 15, ny + 34), (nx + 15, ny + 34)]
    cv2.fillPoly(c, [np.round(tri).astype(np.int32)], (*gc, 215), cv2.LINE_AA)
    _pline(c, tri, gc, alpha=245, seed=28290, thick=1, closed=True, wob=0.2)

    studs_px = {}
    star_label_offsets = {"Polaris": (0, -94, "center"), "Vega": (0, -98, "center"), "Deneb": (-72, -18, "right"),
                          "Altair": (-72, -20, "right"), "Arcturus": (-40, -90, "center"), "Aldebaran": (26, 60, "center")}
    for idx_s, sname in enumerate(["Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"]):
        ux, uy = data["stars_unit"][sname]
        sx, sy = cx + ux * R, cy + uy * R
        studs_px[sname] = [round(sx, 1), round(sy, 1)]
        _draw_brass_stud(c, sx, sy, r=11, gc=gc, seed=28200 + idx_s * 17)
        odx, ody, anch = star_label_offsets[sname]
        _text(c, sname, sx + odx, sy + ody, 26, 28280 + idx_s, gc, anchor=anch)
    return studs_px


def _icon_hole_on_stud(c, x, y, gc):
    """Mini diagram: a piece with its pin-hole lying over a brass stud."""
    _draw_brass_stud(c, x + 34, y + 30, r=11, gc=gc, seed=28990)
    _rough_scrap(c, x - 16, y - 24, 70, 54, -12, gc, 28991)
    cv2.circle(c, (int(x - 6), int(y - 12)), 9, (0, 0, 0, 0), -1, cv2.LINE_AA)
    _pline(c, _circle_pts(x - 6, y - 12, 9, n=24), gc, alpha=245, seed=28992, thick=2, closed=True, wob=0.2)
    # rays of the stud's light coming up through the hole
    for a in (-60, -30, 0, 30, 60):
        ar = math.radians(a - 90)
        cv2.line(c, (int(x - 6 + 14 * math.cos(ar)), int(y - 12 + 14 * math.sin(ar))),
                 (int(x - 6 + 26 * math.cos(ar)), int(y - 12 + 26 * math.sin(ar))), (*gc, 190), 1, cv2.LINE_AA)


def _icon_join_lines(c, x, y, gc):
    """Mini diagram: two pieces edge to edge, one line running across the join."""
    _rough_scrap(c, x - 50, y, 58, 50, 8, gc, 28993)
    _rough_scrap(c, x + 50, y, 58, 50, -9, gc, 28994)
    pts = [(x - 96, y + 12), (x - 40, y - 6), (x + 6, y - 2), (x + 60, y - 18), (x + 104, y - 8)]
    _pline(c, pts, gc, alpha=235, seed=28995, thick=2, wob=0.25)
    for p in (pts[1], pts[3]):
        cv2.circle(c, (int(p[0]), int(p[1])), 4, (*gc, 240), -1, cv2.LINE_AA)


def _three_rings(c, cx, cy, gc, s=502.0):
    bands = [(0.165, 0.25), (0.262, 0.338), (0.35, 0.428)]
    for bi, (a, b) in enumerate(bands):
        r0, r1 = a * s, b * s
        ring = _circle_pts(cx, cy, r1, n=140) + list(reversed(_circle_pts(cx, cy, r0, n=140)))
        cv2.fillPoly(c, [np.round(ring).astype(np.int32)], (0, 0, 0, 0))
        _hatch_polygon(c, ring, step=5, angle=40 + 20 * bi, gc=gc, alpha=62, seed=28700 + bi)
        _pline(c, _circle_pts(cx, cy, r1, n=160), gc, alpha=240, seed=28710 + bi, thick=2, closed=True, wob=0.3)
        _pline(c, _circle_pts(cx, cy, r0, n=160), gc, alpha=240, seed=28720 + bi, thick=2, closed=True, wob=0.3)
        if bi > 0:
            for t in range(72):
                ang = t * math.pi / 36.0
                ln = (r1 - r0) * (0.55 if t % 6 == 0 else 0.3)
                cv2.line(c, (int(cx + (r1 - ln) * math.cos(ang)), int(cy + (r1 - ln) * math.sin(ang))),
                         (int(cx + r1 * math.cos(ang)), int(cy + r1 * math.sin(ang))), (*gc, 200), 1, cv2.LINE_AA)
    # the hub with the plumb line, and the middle ring's printed mark (354, six degrees west of north)
    hub = 0.165 * s
    cv2.fillPoly(c, [np.round(_circle_pts(cx, cy, hub - 2, n=48)).astype(np.int32)], (0, 0, 0, 0))
    _pline(c, [(cx - hub + 12, cy), (cx + hub - 12, cy)], gc, alpha=140, seed=28730, passes=1, wob=0.2)
    _pline(c, [(cx, cy - hub + 12), (cx, cy + hub - 12)], gc, alpha=140, seed=28731, passes=1, wob=0.2)
    bob = [(cx, cy - 4), (cx - 9, cy + 34), (cx, cy + 52), (cx + 9, cy + 34)]
    cv2.fillPoly(c, [np.round(bob).astype(np.int32)], (*gc, 215), cv2.LINE_AA)
    _pline(c, [(cx, cy - hub + 12), (cx, cy - 4)], gc, alpha=235, seed=28732, passes=1, wob=0.15)
    a = math.radians(354 - 90)
    rm = bands[1][1] * s
    tip = (cx + (rm + 2) * math.cos(a), cy + (rm + 2) * math.sin(a))
    base = ((cx + (rm + 26) * math.cos(a - 0.06)), cy + (rm + 26) * math.sin(a - 0.06)), ((cx + (rm + 26) * math.cos(a + 0.06)), cy + (rm + 26) * math.sin(a + 0.06))
    cv2.fillPoly(c, [np.round([tip, base[0], base[1]]).astype(np.int32)], (*gc, 225), cv2.LINE_AA)
    # north tick at the top of the whole instrument
    top = bands[2][1] * s
    cv2.fillPoly(c, [np.round([(cx, cy - top - 6), (cx - 11, cy - top - 30), (cx + 11, cy - top - 30)]).astype(np.int32)], (*gc, 225), cv2.LINE_AA)
    return tip


def render_game_28a_burnt_chart(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    data = _load_tower_data()["chart"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W
    _text(c, "The Burnt Chart", X0, 58, 64, 28001, gc)
    _divider(c, X0, 138, W, 28003, gc)
    _paragraph(c, "Hermes: This is the sky of 23 September 1970, the night I gave her the disc. The fire broke it in eight.",
               X0, 166, W, size=35, lh=44, seed=28010, gc=gc)

    cx, cy, R = V2_TABLE_CX, V2_TABLE_CY, V2_TABLE_R
    studs_px = _light_table(c, data, cx, cy, R, gc)
    _N_ = None
    # left and right of the table: the two small drawn rules
    _icon_hole_on_stud(c, 345, 620, gc)
    _text(c, "Hole on", 240, 724, 28, 28310, gc)
    _text(c, "its stud", 240, 760, 28, 28311, gc)
    _icon_join_lines(c, 1445, 620, gc)
    _text(c, "No hole?", 1340, 724, 28, 28312, gc)
    _text(c, "Join the lines", 1340, 760, 28, 28313, gc)

    # the eight pieces: tiles, each with its neighbours drawn as a star-picture (turned, as a loose piece lies)
    tile_w, tile_h = 300, 210
    gap = (W - 4 * tile_w) // 3
    row_y = [1165, 1540]
    rots = [38, -64, 118, -26, 152, -108, 74, -146]
    names = ["Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran", "The Plough", "The W"]
    for i, (fig, star) in enumerate(PIECES):
        col, row = i % 4, i // 4
        tx = X0 + col * (tile_w + gap) + tile_w // 2
        ty = row_y[row] + tile_h // 2
        _rough_scrap(c, tx, ty, tile_w // 2, tile_h // 2, [-6, 7, -4, 5, 4, -7, 6, -5][i], gc, 28400 + i * 7)
        _star_picture(c, fig, tx, ty, 150, 100, rots[i], gc, 28450 + i * 5, hole=(star is not None))
        _text(c, names[i], tx, row_y[row] + tile_h + 58, 30, 28470 + i, gc, anchor="center")

    # The Alignment
    _divider(c, X0, 1856, W, 28500, gc)
    _text(c, "The Alignment", X0, 1880, 44, 28510, gc)
    aw, ah = _place_asset(c, "journal/page28/assets/davinci_astrolabe_pedestal_alpha.png", X0 + 20, 2010, target_w=205)
    rcx, rcy = 800, 2150
    _three_rings(c, rcx, rcy, gc)
    lab_x = rcx + 215 + 105
    rows = [(rcy - 135, ["Outer · Sandstone Sanctuary", "its bearing is on the chart"]),
            (rcy - 35, ["Middle · Stage Tower", "354° North"]),
            (rcy + 65, ["Inner · this tower", "the plumb line"])]
    for ry, ls in rows:
        for j, ln in enumerate(ls):
            _text(c, ln, lab_x, ry + j * 34, 28, 28600 + ry + j, gc)
    # leaders (thin dotted, from each band to its label)
    for ry, rmid in ((rcy - 135 + 16, 0.389 * 502), (rcy - 35 + 16, 0.30 * 502), (rcy + 65 + 16, 0.2075 * 502)):
        dy = ry - rcy
        if abs(dy) < rmid:
            x0 = rcx + math.sqrt(rmid ** 2 - dy ** 2)
            _dotted(c, (x0, ry), (lab_x - 48, ry), gc, gap=12, alpha=170)
    _text(c, "Aurelia: Three lines, one point.", lab_x, rcy + 175, 35, 28620, gc)

    if record is not None:
        record["28A"] = {"cx": cx, "cy": cy, "R": R, "studs": studs_px}
    return _clear_foot(c)


# =========================================================================
# 28B · THE FOURTH DOOR
# =========================================================================

def _ring_dial(c, cx, cy, r, gc, seed):
    cv2.fillPoly(c, [np.round(_circle_pts(cx, cy, r, n=64)).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(c, _circle_pts(cx, cy, r, n=64), step=5, angle=45, gc=gc, alpha=50, seed=seed)
    _pline(c, _circle_pts(cx, cy, r, n=72), gc, alpha=245, seed=seed + 1, thick=2, closed=True, wob=0.25)
    _pline(c, _circle_pts(cx, cy, r - 14, n=64), gc, alpha=190, seed=seed + 2, thick=1, closed=True, wob=0.2)
    for t in range(26):   # the twenty-six notches of a ring
        ang = t * 2 * math.pi / 26 - math.pi / 2
        ln = 15 if t % 5 == 0 else 9
        cv2.line(c, (int(cx + (r - ln) * math.cos(ang)), int(cy + (r - ln) * math.sin(ang))),
                 (int(cx + r * math.cos(ang)), int(cy + r * math.sin(ang))), (*gc, 220), 1, cv2.LINE_AA)
    cv2.fillPoly(c, [np.round([(cx, cy - r + 2), (cx - 7, cy - r - 12), (cx + 7, cy - r - 12)]).astype(np.int32)], (*gc, 225), cv2.LINE_AA)
    cv2.circle(c, (int(cx), int(cy)), 4, (*gc, 230), -1, cv2.LINE_AA)


def render_art_28b_fourth_door(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    c = _canvas()
    X0, W = BACK_X0, TEXT_W
    cx = X0 + W // 2
    _text(c, "The Fourth Door", X0, 58, 64, 28701, gc)
    _divider(c, X0, 138, W, 28703, gc)
    rule = "Rule of the Founders: Below the first arch we shut a fourth chamber. Its door has six rings, no keyhole. It opens to a name."
    y = _paragraph(c, rule, X0, 166, W, size=35, lh=44, seed=28710, gc=gc)

    pw, ph = _place_asset(c, "journal/page28/assets/davinci_fourth_door_gorge_alpha.png", cx - 380, y + 40, target_w=760)
    y = y + 40 + ph + 66

    # six rings, twenty-six notches each, and a box under each to write in
    r = 74
    step = (W - 2 * 96) / 5.0
    for i in range(6):
        dx = X0 + 96 + i * step
        _ring_dial(c, dx, y + r + 14, r, gc, 28760 + i * 7)
        cv2.rectangle(c, (int(dx - 50), int(y + 2 * r + 52)), (int(dx + 50), int(y + 2 * r + 122)), (*gc, 190), 2, cv2.LINE_AA)
    y = y + 2 * r + 122 + 52
    _text(c, "26 notches each", cx, y, 30, 28810, gc, anchor="center")
    y += 78

    y = _paragraph(c, "Hermes: I thought the name was lost. Aurelia says it was only waiting to be born.", X0, y, W, size=35, lh=45, seed=28750, gc=gc)

    _divider(c, X0, y + 40, W, 28770, gc)
    y_head = y + 66
    _text(c, "The Book of Seekers", X0, y_head, 44, 28780, gc)

    # the codex is drawn at full size on its own sheet, then set down smaller
    big = _canvas()[:700, :1500].copy()
    rx0, y_r1, y_r2, y_r3, sig_len, book_bot = _draw_open_book_and_quill(big, 10, 10, gc=gc, seed=28800)
    _text(big, "Hermes · surveyor · 1970", rx0 + 8, y_r1 - 74, 36, 28880, gc)
    _text(big, "Aurelia · keeper of the charts · 1970", rx0 + 8, y_r2 - 74, 36, 28885, gc)
    sc = 0.86
    small = cv2.resize(big[:int(book_bot + 40), :1400], None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
    by = y_head + 96
    blit_rgba(c, small, X0, by)
    y = by + small.shape[0] + 40

    emblem = create_pencil_emblem(diameter=110, gc=gc)
    eh, ew = emblem.shape[:2]
    blit_rgba(c, emblem, cx - ew // 2, y)
    _text(c, "The Order thanks its Keeper.", cx, y + eh + 36, 33, 28910, gc, anchor="center")
    _text(c, "The Eclipse Order · 22:22", cx, y + eh + 92, 31, 28920, gc, anchor="center")
    return _clear_foot(c)


# =========================================================================
# V3 · the approved sketches with the engraved plates (14-12-2026)
# The engraving paints the picture; the code draws everything the web rooms use (plan, studs, rings, dials, QR, text).
# Swap a plate by changing one constant below (the 27B plate in particular).
# =========================================================================

PLATE_27A = "journal/page27/assets/v3_27a_volvelle_engraving.png"          # 27A-A_v2 (Apian volvelle)
PLATE_27B = "journal/page27/assets/v3_27b_bridge_deck_engraving.png"       # ai_v3/fresh/I2b (the bridge deck from the tower gate)
PLATE_28A = "journal/page28/assets/v3_28a_planisphere_engraving.png"       # 28A-A_v3 (Cellarius light table + astrolabe)
PLATE_28B = "journal/page28/assets/v3_28b_through_mountain_engraving.png"  # 28B-C2_v1 (Kircher cut-away, the bridge broken)
MAX_UPSCALE = 1.6
_KEYED = {}


def _paper_surface(lum):
    """The paper of the engraving (its tone and vignette) as a smooth surface: a cubic fitted to the brightest pixels."""
    h, w = lum.shape
    s = 8
    small = cv2.resize(lum, (w // s, h // s), interpolation=cv2.INTER_AREA).astype(np.float64)
    yy, xx = np.mgrid[0:small.shape[0], 0:small.shape[1]]
    X = (xx / small.shape[1] - 0.5).ravel()
    Y = (yy / small.shape[0] - 0.5).ravel()
    z = small.ravel()
    A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y, X ** 3, Y ** 3, X * X * Y, X * Y * Y], 1)
    keep = np.ones_like(z, bool)
    for _ in range(8):   # refit on what is brighter than the fit: the ink falls away, the paper stays
        coef, *_ = np.linalg.lstsq(A[keep], z[keep], rcond=None)
        fit = A @ coef
        keep = z > fit - 4
    return cv2.resize(fit.reshape(small.shape).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)


def _keyed_alpha(rel_path):
    """The engraving without its own paper: ink as alpha (0-1), so on white it prints as the plate multiplied onto paper."""
    if rel_path not in _KEYED:
        img = cv2.imread(os.path.join(PROJECT_ROOT, rel_path))
        if img is None:
            raise FileNotFoundError(f"Missing engraving: {rel_path}")
        lum = img.astype(np.float32).mean(2)
        norm = np.clip(lum / _paper_surface(lum), 0.0, 1.0)
        a = np.clip((1.0 - norm) * (255.0 / (255.0 - GRAPHITE_COLOR[0])), 0.0, 1.0)
        a[a < 0.035] = 0.0
        _KEYED[rel_path] = a
    return _KEYED[rel_path]


def _plate(rel_path, crop, scale, veil=None, gc=GRAPHITE_COLOR):
    """Crop the keyed engraving to its plate, scale it (never past 1.6x) and return it as graphite RGBA.
    veil(alpha) may lighten the part where the code draws (a cream veil: less ink, same paper)."""
    assert scale <= MAX_UPSCALE, f"{rel_path}: upscale {scale:.2f} > {MAX_UPSCALE}"
    x0, y0, x1, y1 = crop
    a = _keyed_alpha(rel_path)[y0:y1, x0:x1]
    w, h = int(round((x1 - x0) * scale)), int(round((y1 - y0) * scale))
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    if veil is not None:
        a = veil(a)
    a = np.clip(a, 0.0, 1.0)
    a[a < 0.035] = 0.0
    out = np.zeros((h, w, 4), np.uint8)
    out[:, :, 0], out[:, :, 1], out[:, :, 2] = gc
    out[:, :, 3] = np.round(a * 255.0).astype(np.uint8)
    return out


def _radial_veil(cx, cy, r, keep=0.22, soft=14.0):
    """Inside radius r (plate pixels) the ink is kept at `keep`: the engraving stays as a ghost under the code."""
    def f(a):
        h, w = a.shape
        yy, xx = np.mgrid[0:h, 0:w]
        d = np.hypot(xx - cx, yy - cy)
        t = np.clip((d - (r - soft)) / soft, 0.0, 1.0)
        return a * (keep + (1.0 - keep) * t)
    return f


# ---- 27A · The Cold Dome (27A-A, the Volvelle) ----
V3_27A_S = 0.76                                     # engraving -> page
V3_27A_ENG_C = (898.0, 1208.0)                      # centre of the volvelle in the engraving
V3_27A_ENG_WALL = 540.0                             # inner edge of the frosted dome ring (engraving px) = the wall of the room
V3_27A_CROP = (80, 290, 1720, 2125)
V3_27A_ROUNDELS = {"smoke": (205.7, 390.4), "stone": (1587.2, 390.0), "iron": (187.7, 2024.1), "glass": (1603.0, 2023.8)}
V3_27A_ROUNDEL_R = 92.0
V3_27A_SLOT_TOP = 380.0
V3_SEAL_27A_CX, V3_SEAL_27A_CY, V3_SEAL_27A_R = 1340, 2150, 196   # direct QR: 41 modules + quiet zone at 8 px (328 px of code)
HERMES_27A = "Hermes: My dome is dark and every mirror faces the wall. One thread of Polaris is enough, if we carry it to the shelf."


def render_v3_27a_cold_dome(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    from scripts.journal import sheet_seal
    data = _load_tower_data()["dome"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W
    s = V3_27A_S
    cx, cy = float(DOME_CX), 1080.0                 # DOME_CX: the shelf's wall normal is measured from it
    ex, ey = V3_27A_ENG_C
    to_page = lambda px, py: (cx + (px - ex) * s, cy + (py - ey) * s)
    r_wall = V3_27A_ENG_WALL * s
    k = r_wall / data["radius"]

    _text(c, "The Cold Dome", X0, 62, 64, 27001, gc)
    _divider(c, X0, 142, W, 27003, gc)
    _paragraph(c, HERMES_27A, X0, 174, W, size=35, lh=45, seed=27010, gc=gc)

    # the plate: the turning dome ring with its slit over the floor; a veil where the plan is drawn
    x0c, y0c, x1c, y1c = V3_27A_CROP
    px0, py0 = to_page(x0c, y0c)
    veil = _radial_veil((ex - x0c) * s, (ey - y0c) * s, r_wall - 8, keep=0.2)
    blit_rgba(c, _plate(PLATE_27A, V3_27A_CROP, s, veil=veil, gc=gc), int(round(px0)), int(round(py0)))

    # Polaris above the slit, and her thread down through it
    slot_y = to_page(ex, V3_27A_SLOT_TOP)[1]
    star_y = slot_y - 42
    _engraved_star(c, cx, star_y, 16, gc)
    _text(c, "Polaris", cx + 84, star_y - 34, 30, 27040, gc)

    # the wall of the room (the slit open at north) and a few faint ribs of the floor
    gap = 0.07
    _pline(c, _circle_pts(cx, cy, r_wall, a0=-math.pi / 2 + gap, a1=1.5 * math.pi - gap, n=220), gc, alpha=235, seed=27052, thick=2, wob=0.3)
    for sgn in (-1, 1):
        a = -math.pi / 2 + sgn * gap
        _pline(c, [(cx + (r_wall - 10) * math.cos(a), cy + (r_wall - 10) * math.sin(a)), (cx + (r_wall + 40) * math.cos(a), cy + (r_wall + 40) * math.sin(a))],
               gc, alpha=245, seed=27095 + sgn, thick=3, wob=0.2)
    for i in range(12):
        a = math.radians(i * 30 - 90)
        _pline(c, [(cx + 2.4 * k * math.cos(a), cy + 2.4 * k * math.sin(a)), (cx + (r_wall - 14) * math.cos(a), cy + (r_wall - 14) * math.sin(a))],
               gc, alpha=40, seed=27120 + i, passes=1, wob=0.25)

    plan = lambda e, n: (cx + e * k, cy - n * k)
    blocks_px = {}
    for bname, (be, bn, br) in data["blocks"].items():
        bx, by = plan(be, bn)
        blocks_px[bname] = [round(bx, 1), round(by, 1), round(br * k, 1)]
        if bname == "pier":
            _draw_telescope_pier(c, bx, by, br * k, gc=gc, seed=27200)
        elif bname.startswith("brazier"):
            _draw_iron_brazier(c, bx, by, br * k, gc=gc, seed=27300 + len(blocks_px))
        else:
            _draw_fallen_ladder(c, bx, by, br * k, gc=gc, seed=27400)

    mirrors_px = {}
    tag_at = {"I": (78, 0), "II": (0, 72), "III": (0, 74), "IV": (0, -74), "V": (78, 0), "VI": (-78, 0), "VII": (78, 0)}
    for m_id, (me, mn) in data["mirrors"].items():
        mx, my = plan(me, mn)
        mirrors_px[m_id] = [round(mx, 1), round(my, 1)]
        _draw_mirror_stand(c, mx, my, k * 1.8, cracked=(m_id in set(data.get("cracked", ["III"]))), gc=gc, seed=27500 + len(mirrors_px) * 19)
        odx, ody = tag_at[m_id]
        _numeral_tag(c, mx + odx, my + ody, m_id, gc, 27580 + len(mirrors_px))
    sx, sy = plan(*data["shelf"])
    _draw_chart_shelf_and_tube(c, sx, sy, *mirrors_px["V"], k, gc=gc, seed=27600)
    _dotted(c, (cx, star_y + 30), (cx, mirrors_px["I"][1] - 32), gc)

    # the four corner roundels hold the four things that stop the light
    words = {"smoke": "smoke", "stone": "stone", "iron": "iron", "glass": "broken glass"}
    rr = V3_27A_ROUNDEL_R * s
    for kind, (rx_e, ry_e) in V3_27A_ROUNDELS.items():
        rx, ry = to_page(rx_e, ry_e)
        if kind == "smoke":
            _draw_iron_brazier(c, rx, ry, 34, gc=gc, seed=27711)
        elif kind == "stone":
            _draw_telescope_pier(c, rx, ry, 36, gc=gc, seed=27712)
        elif kind == "iron":
            _draw_fallen_ladder(c, rx, ry, 34, gc=gc, seed=27713)
        else:
            _draw_mirror_stand(c, rx, ry, 78, cracked=True, gc=gc, seed=27714)
        inward = 1 if rx < cx else -1          # (15-12) the word beside its roundel, on the side toward the dome
        _text(c, words[kind], rx + inward * (rr + 46), ry - 22, 30, 27720 + len(kind), gc, anchor="left" if inward > 0 else "right")

    # under the plate: the rule of the light, Aurelia, the seal
    y = _paragraph(c, "Light stops at smoke, stone, iron and broken glass.", X0, 1880, 860, size=30, lh=40, seed=27760, gc=gc)
    y = _paragraph(c, "The burning-glass sees one stand only.", X0, y + 4, 860, size=30, lh=40, seed=27765, gc=gc)
    _paragraph(c, "Aurelia: A mirror gives back twice what you turn it. Turn gently.", X0, y + 56, 820, size=36, lh=48, seed=27780, gc=gc)
    qx, qy, qr = V3_SEAL_27A_CX, V3_SEAL_27A_CY, V3_SEAL_27A_R
    for half, th, al in ((qr + 30, 3, 245), (qr + 18, 1, 170)):   # the engraved plaque round the code
        box = [(qx - half, qy - half), (qx + half, qy - half), (qx + half, qy + half), (qx - half, qy + half)]
        _pline(c, box, gc, alpha=al, seed=27880 + half, thick=th, closed=True, wob=0.3)
    for sxn in (-1, 1):
        for syn in (-1, 1):
            hx, hy = qx + sxn * (qr + 30), qy + syn * (qr + 30)
            cv2.circle(c, (int(hx), int(hy)), 9, (*gc, 240), 2, cv2.LINE_AA)
            cv2.circle(c, (int(hx), int(hy)), 3, (*gc, 240), -1, cv2.LINE_AA)
    sheet_seal.draw_seal(c, qx, qy, qr, "27A", gc=gc, seed=27900, direct=True, mode="clean")

    if record is not None:
        record["27A"] = {"cx": cx, "cy": cy, "k": round(k, 3), "mirrors": mirrors_px, "blocks": blocks_px,
                         "shelf": [round(sx, 1), round(sy, 1)], "seal": {"cx": qx, "cy": qy, "r": qr, "kind": "direct QR, 8 px modules"}}
    return _clear_foot(c)


# ---- 27B · The Bridge (Aurelia IV): one plate, chosen by the Operator 14-12 ----
V3_27B_CROP = (30, 35, 1762, 2362)        # the plate with its own engraved border
V3_27B_TOP, V3_27B_BOTTOM = 340, 1780


def render_v3_27b_bridge(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    c = _canvas()
    X0, W = BACK_X0, TEXT_W
    _text(c, "The Bridge", X0, 58, 64, 27501, gc)
    _divider(c, X0, 138, W, 27503, gc)
    y = _paragraph(c, "Aurelia, spring 1971: I cross it running, the chart case at my side. He shouts. I shout back that charts are lighter than worries.",
                   X0, 172, W, size=37, lh=52, seed=27510, gc=gc)
    x0c, y0c, x1c, y1c = V3_27B_CROP
    s = (V3_27B_BOTTOM - V3_27B_TOP) / float(y1c - y0c)
    plate = _plate(PLATE_27B, V3_27B_CROP, s, gc=gc)
    blit_rgba(c, plate, X0 + (W - plate.shape[1]) // 2, V3_27B_TOP)

    yb = V3_27B_BOTTOM + 70
    cw, ch = _place_asset(c, "journal/page27/assets/davinci_chart_case_alpha.png", X0 + 10, yb, target_w=470)
    _text(c, "The chart case. It floats, he says.", X0 + 10, yb + ch + 44, 30, 27540, gc)
    _paragraph(c, "Under the first arch, a door: six rings, no keyhole. It waits for someone.", X0 + 600, yb + 40, 700, size=30, lh=42, seed=27545, gc=gc)
    yd = yb + ch + 44 + 40 + 46
    _divider(c, X0, yd, W, 27580, gc)
    _paragraph(c, "Hermes, this winter: She has not asked about the bridge. I have not dared to tell her.", X0, yd + 30, W, size=35, lh=48, seed=27590, gc=gc)
    return _clear_foot(c)


# ---- 28A · The Burnt Chart + The Alignment (28A-A, Cellarius planisphere) ----
V3_28A_TABLE_CROP = (380, 160, 1412, 1195)
V3_28A_ENG_C, V3_28A_ENG_RV = (896.5, 676.5), 335.0       # the vellum disc in the engraving
V3_28A_ASTRO_CROP = (495, 1235, 1300, 2380)
V3_28A_CX, V3_28A_CY, V3_28A_R = 885.0, 775.0, 270.0      # R = the rim of the sky (1 chart unit); the vellum is 1.13 (S30 RV)
S30_RV = 1.13
S30_DAY0 = 266
S30_MONTH_START = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335]
S30_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
CLUES_28A = [("Polaris", "bear", "alone at the centre"), ("Vega", "lyre", "beside a slanted box"), ("Deneb", "cross", "at the head of a cross"),
             ("Altair", "eagle", "between two faint stars"), ("Arcturus", "kite", "at the foot of a kite"), ("Aldebaran", "bull", "the red eye of a V")]


def _s30_day_angle(doy):
    """S30 dayAngle: 23 September at the foot, the year running clockwise (screen angle, y down)."""
    return math.radians(90.0 + (doy - S30_DAY0) * 360.0 / 365.0)


def _v3_light_table(c, data, cx, cy, R, gc):
    rv = R * S30_RV
    _pline(c, _circle_pts(cx, cy, R, n=200), gc, alpha=55, seed=28054, passes=1, thick=1, closed=True, wob=0.25)   # the rim of the sky (a hairline)
    for m, st in enumerate(S30_MONTH_START):
        a = _s30_day_angle(st)
        _pline(c, [(cx + R * math.cos(a), cy + R * math.sin(a)), (cx + rv * math.cos(a), cy + rv * math.sin(a))], gc, alpha=215, seed=28060 + m, passes=1, wob=0.15)
        for dd in (10, 20):
            ad = _s30_day_angle(st + dd)
            cv2.line(c, (int(cx + (rv - 8) * math.cos(ad)), int(cy + (rv - 8) * math.sin(ad))),
                     (int(cx + rv * math.cos(ad)), int(cy + rv * math.sin(ad))), (*gc, 200), 1, cv2.LINE_AA)
        nxt = S30_MONTH_START[m + 1] if m < 11 else 366
        _draw_rotated_label_on_rim(c, S30_MONTHS[m], cx, cy, R + 15, _s30_day_angle((st + nxt) / 2.0), size=22, gc=gc, seed=28100 + m)
    # the brass needle, fixed at the foot, reaching over the ring of months
    tri = [(cx, cy + rv + 2), (cx - 14, cy + rv + 40), (cx + 14, cy + rv + 40)]
    cv2.fillPoly(c, [np.round(tri).astype(np.int32)], (*gc, 225), cv2.LINE_AA)
    _pline(c, tri, gc, alpha=245, seed=28290, thick=1, closed=True, wob=0.2)
    studs = {}
    offs = {"Polaris": (-50, -16, "right"), "Vega": (60, -16, "left"), "Deneb": (-50, -16, "right"),   # (15-12) names beside their studs, at the 40 px rule
            "Altair": (-60, -32, "right"), "Arcturus": (-30, -84, "center"), "Aldebaran": (50, -16, "left")}
    for i, name in enumerate(["Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"]):
        ux, uy = data["stars_unit"][name]
        sx, sy = cx + ux * R, cy + uy * R
        studs[name] = [round(sx, 1), round(sy, 1)]
        _draw_brass_stud(c, sx, sy, r=11, gc=gc, seed=28200 + i * 17)
        dx, dy, anc = offs[name]
        _text(c, name, sx + dx, sy + dy, 26, 28280 + i, gc, anchor=anc)
    return studs


def render_v3_28a_burnt_chart(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    data = _load_tower_data()["chart"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W
    _text(c, "The Burnt Chart", X0, 58, 64, 28001, gc)
    _divider(c, X0, 138, W, 28003, gc)
    _paragraph(c, "Hermes: The sky of 23 September 1970, the night I gave her the disc. The fire broke it in eight.",
               X0, 166, W, size=35, lh=44, seed=28010, gc=gc)

    cx, cy, R = V3_28A_CX, V3_28A_CY, V3_28A_R
    s = R * S30_RV / V3_28A_ENG_RV
    ex, ey = V3_28A_ENG_C
    x0c, y0c = V3_28A_TABLE_CROP[:2]
    veil = _radial_veil((ex - x0c) * s, (ey - y0c) * s, R * S30_RV - 4, keep=0.3, soft=6.0)
    blit_rgba(c, _plate(PLATE_28A, V3_28A_TABLE_CROP, s, veil=veil, gc=gc), int(round(cx - (ex - x0c) * s)), int(round(cy - (ey - y0c) * s)))
    studs_px = _v3_light_table(c, data, cx, cy, R, gc)

    # the two drawn rules beside the table
    _rough_scrap(c, 300, 500, 86, 70, -8, gc, 28301)
    _star_picture(c, "plough", 300, 500, 120, 80, 14, gc, 28305, hole=False)
    _text(c, "no hole?", 300, 624, 28, 28310, gc, anchor="center")
    _text(c, "join the lines", 300, 660, 28, 28311, gc, anchor="center")
    _rough_scrap(c, 1470, 500, 86, 70, 7, gc, 28302)
    _star_picture(c, "bear", 1470, 500, 120, 80, -22, gc, 28306, hole=True)
    _text(c, "hole on", 1470, 624, 28, 28312, gc, anchor="center")
    _text(c, "its stud", 1470, 660, 28, 28313, gc, anchor="center")

    # the six pieces with a great star: know a star by its neighbours (turned, as a loose piece lies)
    rots = [38, -64, 118, -26, 152, -108]
    for i, (star, fig, clue) in enumerate(CLUES_28A):
        x = 300 + i * 234
        _rough_scrap(c, x, 1345, 98, 80, [-6, 7, -4, 5, 4, -7][i], gc, 28400 + i * 7)
        _star_picture(c, fig, x, 1345, 130, 92, rots[i], gc, 28450 + i * 5, hole=True)
        _text(c, star, x, 1478, 28, 28470 + i, gc, anchor="center")
        _text(c, clue, x, 1516, 22, 28490 + i, gc, anchor="center")

    # The Alignment
    _divider(c, X0, 1584, W, 28500, gc)
    _text(c, "The Alignment", X0, 1612, 50, 28510, gc)
    def fade_foot(al):
        h = al.shape[0]
        ramp = np.clip((h - np.arange(h, dtype=np.float32)) / 70.0, 0.0, 1.0)[:, None]
        return al * ramp
    astro = _plate(PLATE_28A, V3_28A_ASTRO_CROP, 0.53, veil=fade_foot, gc=gc)
    blit_rgba(c, astro, 214, 1716)
    rcx, rcy = 905, 2036
    _three_rings(c, rcx, rcy, gc)
    lab_x = 1170
    for i, (a, b, d) in enumerate([("Outer", "Sandstone Sanctuary", "its bearing is on the chart"), ("Middle", "Stage Tower", "354° North"),
                                    ("Inner", "this tower", "the plumb line, first")]):
        yy = 1826 + i * 120
        _text(c, f"{a} · {b}", lab_x, yy, 30, 28600 + i, gc)
        _text(c, d, lab_x, yy + 42, 30, 28610 + i, gc)
    _text(c, "Aurelia: Three lines, one point.", lab_x, 2216, 32, 28620, gc)

    if record is not None:
        record["28A"] = {"cx": cx, "cy": cy, "R": R, "studs": studs_px, "day0_at_needle": S30_DAY0}
    return _clear_foot(c)


# ---- 28B · The Fourth Door (28B-C, through the mountain) ----
V3_28B_CROP = (150, 148, 1645, 2260)
V3_28B_W, V3_28B_TOP = 1000, 262
V3_28B_VAULT_MARK = (455, 1840)            # the back wall of the dark chamber (engraving px): the half-lit disc, nothing else


def _v3_vault_lit(c, vx, vy, gc):
    """(15-12) The dark chamber shows what waits: a shaft of light from the Order's disc onto a stone plinth, and on it
    a sealed envelope with the half-lit wax seal. Nothing is written on it: the gift stays inside."""
    h, w = c.shape[:2]
    mask = np.zeros((h, w), np.float32)
    beam = [(vx - 22, vy - 10), (vx + 22, vy - 10), (vx + 78, vy + 132), (vx - 78, vy + 132)]
    cv2.fillPoly(mask, [np.round(beam).astype(np.int32)], 1.0, cv2.LINE_AA)
    cv2.ellipse(mask, (int(vx), int(vy + 132)), (86, 14), 0, 0, 360, 1.0, -1, cv2.LINE_AA)
    mask = cv2.GaussianBlur(mask, (0, 0), 9)
    c[..., 3] = (c[..., 3].astype(np.float32) * (1.0 - 0.62 * mask)).astype(np.uint8)
    # the disc on the back wall, larger, on a clean ground
    od_y = vy - 26
    cv2.circle(c, (int(vx), int(od_y)), 26, (0, 0, 0, 0), -1, cv2.LINE_AA)
    _draw_small_order_disc(c, vx, od_y, r=19, gc=gc)
    # the stone plinth
    p0, p1, pw = vy + 86, vy + 132, 34
    cv2.rectangle(c, (int(vx - pw), int(p0)), (int(vx + pw), int(p1)), (0, 0, 0, 0), -1)
    _pline(c, [(vx - pw - 6, p0), (vx + pw + 6, p0), (vx + pw + 6, p0 + 8), (vx - pw - 6, p0 + 8)], gc, alpha=235, seed=28731, thick=2, closed=True, wob=0.2)
    _pline(c, [(vx - pw, p0 + 8), (vx - pw, p1), (vx + pw, p1), (vx + pw, p0 + 8)], gc, alpha=235, seed=28732, thick=2, wob=0.2)
    for i in range(7):   # shade on the plinth's right side
        xx = vx + pw - 3 - i * 4
        cv2.line(c, (int(xx), int(p0 + 12)), (int(xx), int(p1 - 2)), (*gc, 120), 1, cv2.LINE_AA)
    # the sealed envelope standing on it, leaning back a little
    ew, eh = 84, 54
    ex0, ey1 = vx - ew / 2, p0 - 1
    ey0 = ey1 - eh
    env = [(ex0 + 3, ey0), (ex0 + ew - 3, ey0), (ex0 + ew, ey1), (ex0, ey1)]
    cv2.fillPoly(c, [np.round(env).astype(np.int32)], (0, 0, 0, 0), cv2.LINE_AA)
    _pline(c, env, gc, alpha=245, seed=28741, thick=2, closed=True, wob=0.2)
    _pline(c, [(ex0 + 3, ey0), (vx, ey0 + eh * 0.55), (ex0 + ew - 3, ey0)], gc, alpha=225, seed=28742, thick=1, wob=0.2)
    _pline(c, [(ex0, ey1), (vx - 10, ey0 + eh * 0.62)], gc, alpha=150, seed=28743, passes=1, wob=0.2)
    _pline(c, [(ex0 + ew, ey1), (vx + 10, ey0 + eh * 0.62)], gc, alpha=150, seed=28744, passes=1, wob=0.2)
    sy = ey0 + eh * 0.55
    cv2.circle(c, (int(vx), int(sy)), 12, (*gc, 235), -1, cv2.LINE_AA)            # the wax
    cv2.circle(c, (int(vx), int(sy)), 8, (0, 0, 0, 0), -1, cv2.LINE_AA)
    _draw_small_order_disc(c, vx, sy, r=7, gc=gc)


def render_v3_28b_fourth_door(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    c = _canvas()
    X0, W = BACK_X0, TEXT_W
    cx = X0 + W // 2
    _text(c, "The Fourth Door", X0, 58, 64, 28701, gc)
    _divider(c, X0, 138, W, 28703, gc)
    _paragraph(c, "Below the first arch, a fourth chamber. Six rings, no keyhole. It opens to a name.", X0, 166, W, size=35, lh=44, seed=28710, gc=gc)

    x0c, y0c, x1c, y1c = V3_28B_CROP
    s = V3_28B_W / float(x1c - x0c)
    px0 = cx - V3_28B_W // 2
    plate = _plate(PLATE_28B, V3_28B_CROP, s, gc=gc)
    blit_rgba(c, plate, px0, V3_28B_TOP)
    plate_bot = V3_28B_TOP + plate.shape[0]
    vx, vy = px0 + (V3_28B_VAULT_MARK[0] - x0c) * s, V3_28B_TOP + (V3_28B_VAULT_MARK[1] - y0c) * s
    _v3_vault_lit(c, vx, vy, gc)

    # the six rings of the door, twenty-six notches each, and a box under each to write in
    r = 62
    step = (W - 2 * 96) / 5.0
    yd = plate_bot + 40 + r
    for i in range(6):
        dx = X0 + 96 + i * step
        _ring_dial(c, dx, yd, r, gc, 28760 + i * 7)
        cv2.rectangle(c, (int(dx - 48), int(yd + r + 30)), (int(dx + 48), int(yd + r + 96)), (*gc, 190), 2, cv2.LINE_AA)
    y = yd + r + 96 + 66
    y = _paragraph(c, "Hermes: I thought the name was lost. Aurelia says it was waiting to be born.", X0, y, W, size=35, lh=45, seed=28750, gc=gc)

    yh = y + 30
    _text(c, "The Book of Seekers", X0, yh, 42, 28780, gc)
    _text(c, "Hermes · Aurelia · 1970", X0, yh + 72, 30, 28785, gc)
    _draw_small_order_disc(c, X0 + 18, yh + 184, r=14, gc=gc)
    _pline(c, [(X0 + 52, yh + 196), (X0 + 820, yh + 196)], gc, alpha=200, seed=28790, passes=1, wob=0.4)

    emblem = create_pencil_emblem(diameter=104, gc=gc)
    eh, ew = emblem.shape[:2]
    ex = X0 + W - 190
    blit_rgba(c, emblem, ex - ew // 2, yh + 44)
    _text(c, "The Order thanks its Keeper.", X0 + W, yh + eh + 84, 32, 28910, gc, anchor="right")
    _text(c, "22:22", X0 + W, yh + eh + 132, 30, 28920, gc, anchor="right")
    return _clear_foot(c)


TOWER_SHEETS = [
    (27, ("27A The Cold Dome", render_v3_27a_cold_dome, "page27_front", False, False),
         ("27B The Bridge", render_v3_27b_bridge, "page27_back", True, False)),
    (28, ("28A The Burnt Chart", render_v3_28a_burnt_chart, "page28_front", False, False),
         ("28B The Fourth Door", render_v3_28b_fourth_door, "page28_back", True, False)),
]


WEB_PAGE_SIZE = (1200, 1703)
WEB_PAGES = {"page27_front": "page_27a_cold_dome.webp", "page27_back": "page_27b_the_bridge.webp",
             "page28_front": "page_28a_burnt_chart.webp", "page28_back": "page_28b_fourth_door.webp"}


def _watch_self():
    """Make the verifier see the text of this module (it only wraps scripts.journal.*)."""
    from scripts.journal import verify_sheets as vs
    me = sys.modules[__name__]
    for attr, watch in (("render_pencil_text", vs._watch_text), ("blit_rgba", vs._watch_blit)):
        fn = getattr(me, attr)
        if not getattr(fn, "_watched", False):
            setattr(me, attr, watch(fn))


def build(sheets=TOWER_SHEETS):
    from scripts.journal.pdf_builder import PDFBuilder
    from scripts.journal import verify_sheets, sheet_seal

    verify_sheets.install()
    journal = os.path.join(PROJECT_ROOT, "journal")
    paper = cv2.imread(os.path.join(journal, "page01", "real_paper_300dpi.png"))
    if paper is not None:
        paper = cv2.resize(paper, (CANVAS_WIDTH_PX, CANVAS_HEIGHT_PX), interpolation=cv2.INTER_LANCZOS4)

    # Record exact drawn puzzle coordinates for journal/tower_sheets.json
    coords_record = {}
    render_v3_27a_cold_dome(gc=GRAPHITE_COLOR, record=coords_record)
    render_v3_28a_burnt_chart(gc=GRAPHITE_COLOR, record=coords_record)

    pdf_paths = []
    for num, *faces in sheets:
        base = os.path.join(journal, f"page{num:02d}")
        os.makedirs(os.path.join(base, "pdf"), exist_ok=True)
        os.makedirs(os.path.join(base, "mockups"), exist_ok=True)
        os.makedirs(os.path.join(base, "assets"), exist_ok=True)
        for label, renderer, stem, is_back, bleed in faces:
            canvas, errors, warnings, notes = verify_sheets.check_face(num, label, renderer, stem, is_back, bleed)
            for wmsg in warnings:
                print(f"    note: {wmsg}")
            if errors:
                raise SystemExit(f"✗ {label}: " + "; ".join(errors) + " (python3 scripts/journal/verify_sheets.py --sheets 27-28)")
            # Strict ring-hole and foot-band assertions (every face, no exceptions)
            zone = canvas[:, 1583:, 3] if is_back else canvas[:, :165, 3]
            assert not np.count_nonzero(zone), f"{label}: pixels in the ring holes"
            assert not np.count_nonzero(canvas[CANVAS_HEIGHT_PX - FOOT:, :, 3]), f"{label}: pixels in the foot band"

            pdf_out = os.path.join(base, "pdf", f"{stem}_A5.pdf")
            PDFBuilder.save_a5_pdf_from_rgba(canvas, pdf_out, dpi=300)
            pdf_paths.append(pdf_out)

            if paper is not None:
                bg = cv2.flip(paper, 1) if is_back else paper
                a = (canvas[:, :, 3].astype(np.float32) / 255.0)[:, :, None]
                out = (canvas[:, :, :3].astype(np.float32) * a + bg.astype(np.float32) * (1 - a)).astype(np.uint8)
                cv2.imwrite(os.path.join(base, "mockups", f"{stem}_real_paper_mockup.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 96])
                # the page image the web rooms show (1200 x 1703, RGB, WebP q84)
                web = cv2.resize(out, WEB_PAGE_SIZE, interpolation=cv2.INTER_AREA)
                cv2.imwrite(os.path.join(PROJECT_ROOT, "web", "assets", "journal_pages", WEB_PAGES[stem]), web, [cv2.IMWRITE_WEBP_QUALITY, 84])
            print(f"  ✓ {label} ({notes})")

    # Write 4-page duplex A5 print bundle (27A, 27B, 28A, 28B)
    os.makedirs(os.path.dirname(BUNDLE_PDF), exist_ok=True)
    writer = pypdf.PdfWriter()
    for pp in pdf_paths:
        writer.add_page(pypdf.PdfReader(pp).pages[0])
    with open(BUNDLE_PDF, "wb") as fh:
        writer.write(fh)
    print(f"  -> Tower Path A5 bundle (4 pages: 27A, 27B, 28A, 28B): {BUNDLE_PDF}")

    # Write journal/tower_sheets.json
    with open(TOWER_SHEETS_JSON, "w", encoding="utf-8") as fh:
        json.dump(coords_record, fh, indent=2)
        fh.write("\n")
    print(f"  -> Geometry manifest: {TOWER_SHEETS_JSON}")

    # Print seal hash for web/hub/js/sheet-seals.js (do not edit web/)
    seal_info = sheet_seal.codes()["27A"]
    print(f"  -> Sheet 27A seal (node {seal_info['node']}): code={seal_info['code']}  hash='{seal_info['hash']}'")


if __name__ == "__main__":
    from scripts.journal.build_tower_path import build as _main_build
    _main_build()
