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
    _pline(canvas, _circle_pts(cx, cy, r, n=64), gc, alpha=210, seed=seed, thick=2, wob=0.3)
    _pline(canvas, _circle_pts(cx, cy, r - 6, n=64), gc, alpha=145, seed=seed + 1, thick=1, wob=0.25)
    for k in range(36):
        a = k * (2 * math.pi / 36.0)
        r0 = r - 6 if k % 3 == 0 else r - 3
        cv2.line(canvas, (int(cx + r0 * math.cos(a)), int(cy + r0 * math.sin(a))),
                 (int(cx + r * math.cos(a)), int(cy + r * math.sin(a))), (*gc, 160), 1, cv2.LINE_AA)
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


def render_game_27a_cold_dome(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    """Sheet 27 · Cara A (front: X < 165 empty). The Cold Dome."""
    from scripts.journal import sheet_seal
    data = _load_tower_data()["dome"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W

    # 1. Title & divider
    _text(c, "The Cold Dome", X0, 62, 64, 27001, gc)
    _divider(c, X0, 142, W, 27003, gc)

    # 2. Opening text (Hermes, verbatim)
    hermes_txt = (
        "Hermes: We came over the pass at dusk. My dome is dark. The Ashes have turned every mirror to "
        "the wall, broken the glass of one, and left their braziers smoking on my floor. But the slit "
        "still opens to the north, and Polaris has not moved in fifty-five years. One thread of her "
        "light is enough, if we can carry it across the room to the shelf where the charts are kept."
    )
    y = _paragraph(c, hermes_txt, X0, 174, W, size=35, lh=45, seed=27010, gc=gc)

    # 3. Main Plate: Engraved Floor Plan of the Round Observatory Room
    cx, cy, k = DOME_CX, DOME_CY, DOME_K
    r_in = 10.0 * k       # 520 px
    r_out = r_in + 32.0   # 552 px
    to_px = lambda e, n: (cx + e * k, cy - n * k)

    # Label for north slit (strictly >= 42 px below Hermes and >= 45 px above north wall top y=530!)
    _text(c, "The slit · Polaris", cx, 452, 26, 27040, gc, anchor="center")

    # Compass rose cleanly in upper-left corner outside circular wall
    _draw_compass_rose(c, 305, 598, r=64, gc=gc, seed=27100)

    # Circular stone wall with double engraved circles, ashlar coursing, and north slit gap at top (-pi/2)
    gap_half = 0.085  # crisp slit gap at north (-pi/2)
    a_start = -math.pi / 2.0 + gap_half
    a_end = 1.5 * math.pi - gap_half
    arc_out = _circle_pts(cx, cy, r_out, a0=a_start, a1=a_end, n=180)
    arc_in = _circle_pts(cx, cy, r_in, a0=a_start, a1=a_end, n=180)
    wall_poly = arc_out + list(reversed(arc_in))
    _hatch_polygon(c, wall_poly, step=6, angle=45, gc=gc, alpha=90, seed=27050)
    _hatch_polygon(c, wall_poly, step=10, angle=-45, gc=gc, alpha=55, seed=27051)
    _pline(c, arc_out, gc, alpha=240, seed=27052, thick=2, wob=0.35)
    _pline(c, arc_in, gc, alpha=240, seed=27053, thick=2, wob=0.35)
    # Stone coursing radial ashlar lines around the wall ring
    for seg_i in range(48):
        ang = a_start + (a_end - a_start) * (seg_i / 47.0)
        p0 = (cx + r_in * math.cos(ang), cy + r_in * math.sin(ang))
        p1 = (cx + r_out * math.cos(ang), cy + r_out * math.sin(ang))
        _pline(c, [p0, p1], gc, alpha=190, seed=27060 + seg_i, passes=1, thick=2 if seg_i in (0, 47) else 1, wob=0.2)
    # Slit jamb moldings flanking the north opening
    for sgn in (-1, 1):
        ang_j = -math.pi / 2.0 + sgn * gap_half
        p0 = (cx + (r_in - 6) * math.cos(ang_j), cy + (r_in - 6) * math.sin(ang_j))
        p1 = (cx + (r_out + 8) * math.cos(ang_j), cy + (r_out + 8) * math.sin(ang_j))
        _pline(canvas=c, pts=[p0, p1], gc=gc, alpha=245, seed=27095 + sgn, thick=3, wob=0.2)

    # Subtle stone floor concentric paving hairline near wall only (keeps interior pristine & uncluttered)
    _pline(c, _circle_pts(cx, cy, r_in - 12, a0=a_start, a1=a_end, n=140), gc, alpha=70, seed=27099, passes=1, thick=1, wob=0.25)

    # Obstacles (EXACT radius from tower_data.json!)
    blocks_px = {}
    for bname, (be, bn, br) in data["blocks"].items():
        bx, by = to_px(be, bn)
        rad_px = br * k
        blocks_px[bname] = [round(bx, 1), round(by, 1), round(rad_px, 1)]
        if bname == "pier":
            _draw_telescope_pier(c, bx, by, rad_px, gc=gc, seed=27200)
        elif bname.startswith("brazier"):
            _draw_iron_brazier(c, bx, by, rad_px, gc=gc, seed=27300 + hash(bname) % 97)
        else:
            _draw_fallen_ladder(c, bx, by, rad_px, gc=gc, seed=27400)

    # Seven Mirror Stands + Roman numerals cleanly placed beside each stand (zero overlaps!)
    mirrors_px = {}
    # Careful (dx, dy) label offsets in px so every Roman numeral sits cleanly in open floor space
    label_offsets = {
        "I":   (80, -16),
        "II":  (-56, 66),
        "III": (16, 74),
        "IV":  (-18, -108),
        "V":   (82, -6),
        "VI":  (-84, -16),
        "VII": (82, -16),
    }
    cracked_set = set(data.get("cracked", ["III"]))
    for m_id, (me, mn) in data["mirrors"].items():
        mx, my = to_px(me, mn)
        mirrors_px[m_id] = [round(mx, 1), round(my, 1)]
        _draw_mirror_stand(c, mx, my, k, cracked=(m_id in cracked_set), gc=gc, seed=27500 + len(mirrors_px) * 19)
        odx, ody = label_offsets[m_id]
        _text(c, m_id, mx + odx, my + ody, 26, 27580 + len(mirrors_px), gc, anchor="center")

    # The Chart Shelf & exact burning-glass tube pointing directly at Mirror V!
    se, sn = data["shelf"]
    sx, sy = to_px(se, sn)
    vx, vy = mirrors_px["V"]
    _draw_chart_shelf_and_tube(c, sx, sy, vx, vy, k, gc=gc, seed=27600)
    # Label "The chart shelf" cleanly outside the lower-right outer wall (>= 45 px from wall!)
    _text(c, "The chart shelf", 1458, 1528, 25, 27650, gc, anchor="center")

    # 4. Four Rules (28-33 px -> 30 px) and Aurelia's line (35 px)
    ry = 1678
    rules = [
        "I. Turn the dome until the star stands in the slit. Her light falls on Mirror I.",
        "II. A mirror sends the light on to any stand it can see. Smoke, stone and iron stop it.",
        "III. The glass of Mirror III is broken. Light that reaches it dies there.",
        "IV. The burning-glass on the shelf looks at one stand only. The light must come from that one.",
    ]
    for idx_r, rtxt in enumerate(rules):
        ry = _paragraph(c, rtxt, X0, ry, W, size=30, lh=38, seed=27700 + idx_r * 11, gc=gc)
        ry += 4

    aurelia_txt = "Aurelia: He used to say a mirror gives back twice what you turn it. So turn it gently."
    ry = _paragraph(c, aurelia_txt, X0, ry + 12, W, size=35, lh=46, seed=27780, gc=gc)

    # 5. Closing divider & QR medallion seal of face "27A"
    _divider(c, X0, 1986, W, 27800, gc)
    sheet_seal.draw_seal(c, SEAL_27A_CX, SEAL_27A_CY, SEAL_27A_R, "27A", gc=gc, seed=27900)

    if record is not None:
        record["27A"] = {
            "cx": cx,
            "cy": cy,
            "k": k,
            "mirrors": mirrors_px,
            "blocks": blocks_px,
            "shelf": [round(sx, 1), round(sy, 1)],
            "seal": {"cx": SEAL_27A_CX, "cy": SEAL_27A_CY, "r": SEAL_27A_R},
        }
    return _clear_foot(c)


# -------------------------------------------------------------------------
# FACE 27B · THE BRIDGE (Aurelia's notebook, spring 1971)
# -------------------------------------------------------------------------

def render_art_27b_bridge(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    """Sheet 27 · Cara B (back: X > 1583 empty). Aurelia's notebook: The Bridge."""
    c = _canvas()
    X0, W = BACK_X0, TEXT_W

    # 1. Title & divider
    _text(c, "The Bridge", X0, 74, 64, 27501, gc)
    _divider(c, X0, 162, W, 27503, gc)

    # 2. Opening memory (Aurelia, spring 1971 — verbatim)
    p1 = (
        "Aurelia, spring 1971: The Southern Bridge has two rows of stone arches, one above the other. "
        "Hermes counts the arches every time and walks in the middle, far from the edge. I cross it "
        "running, with the chart case on my back, and he shouts at me from the far side. I shout back "
        "that the charts are lighter than his worries."
    )
    y = _paragraph(c, p1, X0, 206, W, size=37, lh=52, seed=27510, gc=gc)

    # 3. Sketch 1 (large, heart of the page): THE SOUTHERN BRIDGE
    bw, bh = _place_asset(c, "journal/page27/assets/davinci_southern_bridge_alpha.png", X0 + 5, y + 54, target_w=1320)
    y = y + 54 + bh + 64

    # 4. Sketch 2 (small chart case) beside its caption
    cw, ch = _place_asset(c, "journal/page27/assets/davinci_chart_case_alpha.png", X0 + 18, y, target_w=555)
    cap_x = X0 + 18 + cw + 60
    cap_w = (X0 + W) - cap_x
    cap_txt = "The chart case. It floats, he says. I hope I never learn if that is true."
    _paragraph(c, cap_txt, cap_x, y + ch // 2 - 48, cap_w, size=29, lh=42, seed=27540, gc=gc)
    y = y + ch + 72

    # 5. Aurelia's note on the door beneath the first arch (verbatim)
    p2 = (
        "Aurelia: Under the first arch, where the ibex go, there is a door in the rock with six rings of "
        "bronze and no keyhole. Hermes says the founders shut it before either of us was born. He says "
        "it is waiting for someone."
    )
    y = _paragraph(c, p2, X0, y, W, size=37, lh=52, seed=27560, gc=gc)

    # 6. Short hand-drawn rule + Hermes's winter line (matching Sheet 21A style)
    _divider(c, X0, y + 48, 720, 27580, gc)
    hermes_line = "Hermes, this winter: She has not asked me about the bridge. I have not dared to tell her."
    _paragraph(c, hermes_line, X0, y + 104, W, size=37, lh=52, seed=27590, gc=gc)

    return _clear_foot(c)


# -------------------------------------------------------------------------
# FACE 28A · THE BURNT CHART (Light Table + 6 Exact Studs + The Alignment)
# -------------------------------------------------------------------------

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


def _draw_burnt_chart_scrap(canvas, cx, cy, rx, ry, ang_deg, gc=GRAPHITE_COLOR, seed=28300):
    """Loose charred curling scrap of an antique star chart with tiny engraved stars & line fragments (no names)."""
    rng = np.random.default_rng(seed)
    rad = math.radians(ang_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    rot = lambda px, py: (cx + px * ca - py * sa, cy + px * sa + py * ca)
    # Irregular scalloped charred parchment polygon
    n_v = 28
    pts = []
    for i in range(n_v):
        t = 2 * math.pi * i / n_v
        wob = 1.0 + 0.16 * math.sin(3 * t + seed) + 0.10 * math.cos(5 * t - seed) + rng.uniform(-0.07, 0.07)
        pts.append(rot(rx * wob * math.cos(t), ry * wob * math.sin(t)))
    cv2.fillPoly(canvas, [np.round(pts).astype(np.int32)], (0, 0, 0, 0))
    # Charred darkened burn band around outer edge
    inner_pts = [rot((rx * 0.80) * (1.0 + 0.12 * math.sin(3 * (2 * math.pi * i / n_v) + seed)) * math.cos(2 * math.pi * i / n_v),
                     (ry * 0.80) * (1.0 + 0.12 * math.sin(3 * (2 * math.pi * i / n_v) + seed)) * math.sin(2 * math.pi * i / n_v))
                 for i in range(n_v)]
    _hatch_polygon(canvas, pts, step=4, angle=ang_deg + 45, gc=gc, alpha=145, seed=seed + 1)
    cv2.fillPoly(canvas, [np.round(inner_pts).astype(np.int32)], (0, 0, 0, 0))
    _pline(canvas, pts, gc, alpha=245, seed=seed + 2, thick=2, closed=True, wob=0.45)
    _pline(canvas, inner_pts, gc, alpha=140, seed=seed + 3, passes=1, thick=1, closed=True, wob=0.5)
    # Delicate engraved celestial arc fragment & 3-4 tiny unnamed star points inside the scrap
    arc_p = [rot(-rx * 0.55 + rx * 1.1 * u, -ry * 0.15 + 14 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 12)]
    _pline(canvas, arc_p, gc, alpha=130, seed=seed + 4, passes=1, wob=0.2)
    stars = [rot(-rx * 0.35, -ry * 0.20), rot(0, ry * 0.15), rot(rx * 0.32, -ry * 0.12), rot(rx * 0.18, ry * 0.32)]
    _pline(canvas, stars[:3], gc, alpha=165, seed=seed + 5, passes=1, wob=0.2)
    for sx, sy in stars:
        sr = 5
        cv2.line(canvas, (int(sx - sr), int(sy)), (int(sx + sr), int(sy)), (*gc, 225), 1, cv2.LINE_AA)
        cv2.line(canvas, (int(sx), int(sy - sr)), (int(sx), int(sy + sr)), (*gc, 225), 1, cv2.LINE_AA)
        cv2.circle(canvas, (int(sx), int(sy)), 2, (*gc, 235), -1, cv2.LINE_AA)


def render_game_28a_burnt_chart(gc: tuple = GRAPHITE_COLOR, record: dict = None) -> np.ndarray:
    """Sheet 28 · Cara A (front: X < 165 empty). The Burnt Chart & The Alignment."""
    data = _load_tower_data()["chart"]
    c = _canvas()
    X0, W = FRONT_X0, TEXT_W

    # 1. Title & divider
    _text(c, "The Burnt Chart", X0, 58, 64, 28001, gc)
    _divider(c, X0, 138, W, 28003, gc)

    # 2. Opening paragraph (Hermes, verbatim)
    hermes_txt = (
        "Hermes: This is the chart Aurelia carried out of the fire. It is the sky of the twenty-third "
        "of September 1970, the night I gave her the disc. The fire broke it in eight. I kept the "
        "pieces in their case for fifty-five years and never had the heart to mend it."
    )
    _paragraph(c, hermes_txt, X0, 166, W, size=35, lh=44, seed=28010, gc=gc)

    # 3. Plate 1: THE LIGHT TABLE (cx=790, cy=770, inner glass radius R=320 px)
    cx, cy, R = TABLE_CX, TABLE_CY, TABLE_R
    r_bevel_in = R + 10.0
    r_rim_mid = R + 34.0
    r_rim_out = R + 58.0
    r_outer_lip = R + 66.0

    # Brass rim concentric engraved bevel rings
    rim_poly = _circle_pts(cx, cy, r_outer_lip, n=160) + list(reversed(_circle_pts(cx, cy, R, n=160)))
    _hatch_polygon(c, rim_poly, step=7, angle=45, gc=gc, alpha=38, seed=28050)
    for rr, th, al, sd in [
        (r_outer_lip, 2, 240, 28051),
        (r_rim_out,   1, 185, 28052),
        (r_bevel_in,  1, 185, 28053),
        (R,           2, 245, 28054),
    ]:
        _pline(c, _circle_pts(cx, cy, rr, n=180), gc, alpha=al, seed=sd, thick=th, closed=True, wob=0.3)

    # Subtle radial division ticks separating the 12 months around the brass rim (September at bottom 6 o'clock!)
    months = [
        "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
        "JANUARY", "FEBRUARY", "MARCH", "APRIL",
        "MAY", "JUNE", "JULY", "AUGUST",
    ]
    for m_i, m_name in enumerate(months):
        ang_center = math.pi / 2.0 + m_i * (math.pi / 6.0)  # 0 = September at bottom (+pi/2), growing clockwise!
        ang_div = ang_center - math.pi / 12.0
        p0 = (cx + R * math.cos(ang_div), cy + R * math.sin(ang_div))
        p1 = (cx + r_rim_out * math.cos(ang_div), cy + r_rim_out * math.sin(ang_div))
        _pline(c, [p0, p1], gc, alpha=185, seed=28060 + m_i, passes=1, wob=0.15)
        # Fine degree sub-ticks along inner bevel between R and r_bevel_in
        for sub in range(1, 6):
            asub = ang_div + sub * (math.pi / 36.0)
            cv2.line(c, (int(cx + R * math.cos(asub)), int(cy + R * math.sin(asub))),
                     (int(cx + r_bevel_in * math.cos(asub)), int(cy + r_bevel_in * math.sin(asub))), (*gc, 145), 1, cv2.LINE_AA)
        # Engraved small-cap month label around brass rim (22 px)
        _draw_rotated_label_on_rim(c, m_name, cx, cy, r_rim_mid, ang_center, size=22, gc=gc, seed=28100 + m_i)

    # Six exact brass studs on the almost-empty pale glass interior (x = cx + X*R, y = cy + Y*R, within < 1 px!)
    studs_px = {}
    star_label_offsets = {
        "Polaris":   (0, -94, "center"),
        "Vega":      (60, -18, "left"),
        "Deneb":     (-60, -18, "right"),
        "Altair":    (-60, -24, "right"),
        "Arcturus":  (-28, 56, "center"),
        "Aldebaran": (26, 60, "center"),
    }
    for idx_s, sname in enumerate(["Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"]):
        ux, uy = data["stars_unit"][sname]
        sx = cx + ux * R
        sy = cy + uy * R
        studs_px[sname] = [round(sx, 1), round(sy, 1)]
        _draw_brass_stud(c, sx, sy, r=11, gc=gc, seed=28200 + idx_s * 17)
        odx, ody, anch = star_label_offsets[sname]
        _text(c, sname, sx + odx, sy + ody, 26, 28280 + idx_s, gc, anchor=anch)

    # Loose charred curling burnt star-chart scraps beside the Light Table (decoration only, zero star names!)
    _draw_burnt_chart_scrap(c, 1385, 555, 118, 76, -18, gc=gc, seed=28301)
    _draw_burnt_chart_scrap(c, 1405, 845, 108, 86, 24, gc=gc, seed=28302)
    _draw_burnt_chart_scrap(c, 322, 1035, 86, 62, -26, gc=gc, seed=28303)

    # 4. Under Plate 1: "To know a star by its neighbours" + 6 lines + mending rule (verbatim)
    y = 1196
    _text(c, "To know a star by its neighbours", X0, y, 32, 28400, gc)
    y += 42
    neighbour_lines = [
        "Polaris · alone at the centre. The Little Bear hangs from it.",
        "Vega · beside a small slanted box of four stars.",
        "Deneb · at the head of a great cross.",
        "Altair · one bright star between two faint ones, all in a line.",
        "Arcturus · at the foot of a kite. The handle of the Plough points to it.",
        "Aldebaran · the red eye in a V of small stars.",
    ]
    for k, ln in enumerate(neighbour_lines):
        _text(c, ln, X0, y, 29, 28410 + k * 3, gc)
        y += 37

    mend_rule = (
        "Each piece that holds one of the six has a pin-hole burnt through its star. Lay the hole on "
        "its stud. Two pieces hold none of the six. They join by their lines."
    )
    y = _paragraph(c, mend_rule, X0, y + 10, W, size=30, lh=39, seed=28450, gc=gc)

    # 5. Hand-drawn divider & Section Heading: The Alignment (44 px)
    _divider(c, X0, y + 16, W, 28500, gc)
    y_align = y + 48
    _text(c, "The Alignment", X0, y_align, 44, 28510, gc)

    # 6. Plate 2 (left): THE ASTROLABE on a stone pedestal + 3 ring notes & Aurelia on right
    plate_y = y_align + 108
    aw, ah = _place_asset(c, "journal/page28/assets/davinci_astrolabe_pedestal_alpha.png", X0 + 22, plate_y, target_w=314)
    _text(c, "The Astrolabe", X0 + 22 + aw // 2, plate_y + ah + 44, 26, 28540, gc, anchor="center")

    rx = X0 + 22 + aw + 72
    rw = (X0 + W) - rx
    ry = plate_y + 34
    ring_notes = [
        "Inner ring · this tower · the plumb line. Set it first, or every bearing lies.",
        "Middle ring · the Stage Tower · 354° North.",
        "Outer ring · the Sandstone Sanctuary · its bearing is written on the mended chart.",
    ]
    for idx_rn, rnt in enumerate(ring_notes):
        ry = _paragraph(c, rnt, rx, ry, rw, size=31, lh=42, seed=28560 + idx_rn * 11, gc=gc)
        ry += 16

    aurelia_28a = "Aurelia: Three lines, one point. He drew it for me once on a frosted window."
    _paragraph(c, aurelia_28a, rx, ry + 20, rw, size=35, lh=46, seed=28620, gc=gc)

    if record is not None:
        record["28A"] = {
            "cx": cx,
            "cy": cy,
            "R": R,
            "studs": studs_px,
        }
    return _clear_foot(c)


# -------------------------------------------------------------------------
# FACE 28B · THE FOURTH DOOR (Last page of the journal + Book of Seekers)
# -------------------------------------------------------------------------

def _draw_small_order_disc(canvas, cx, cy, r=15, gc=GRAPHITE_COLOR):
    """Small crisp engraved half-light, half-shadow disc (◐) of the Order."""
    cv2.circle(canvas, (int(cx), int(cy)), int(r), (*gc, 240), 2, cv2.LINE_AA)
    cv2.line(canvas, (int(cx), int(cy - r)), (int(cx), int(cy + r)), (*gc, 240), 2, cv2.LINE_AA)
    # Left half shaded dark (classic ◐ symbol)
    angles = np.linspace(math.pi / 2.0, 1.5 * math.pi, 24)
    pts = [(int(round(cx + r * math.cos(t))), int(round(cy + r * math.sin(t)))) for t in angles]
    cv2.fillPoly(canvas, [np.array(pts, np.int32)], (*gc, 235), cv2.LINE_AA)


def _draw_open_book_and_quill(canvas, bx0, by0, gc=GRAPHITE_COLOR, seed=28800):
    """Engraved Renaissance open ledger book lying on a carved wooden lectern, with wide ruled
    right-hand page (empty 3rd signature line >= 700 px long and >= 90 px clear above it),
    plus an engraved inkpot and goose quill beside it."""
    # Dimensions of the open book on lectern:
    # Left page (foreshortened): x = bx0+35 .. bx0+235
    # Spine gutter: x = bx0+235 .. bx0+255
    # Right page (wide & flat for real pen signature!): x = bx0+255 .. bx0+1075 (820 px wide!)
    # Page height: y = by0+20 .. by0+495 (475 px tall!)
    sp_x = bx0 + 210
    lp_x0 = bx0 + 36
    rp_x1 = bx0 + 1072
    pt_y0 = by0 + 22
    pt_y1 = by0 + 500

    # 1. Carved wooden lectern backboard & projecting bottom ledge
    lec_pts = [
        (bx0 + 10, pt_y0 - 12),
        (rp_x1 + 26, pt_y0 - 12),
        (rp_x1 + 36, pt_y1 + 36),
        (bx0, pt_y1 + 36),
    ]
    _hatch_polygon(canvas, lec_pts, step=6, angle=45, gc=gc, alpha=60, seed=seed)
    _pline(canvas, lec_pts, gc, alpha=230, seed=seed + 1, thick=2, closed=True, wob=0.35)
    # Bottom wooden book-rest lip molding
    lip_pts = [(bx0 - 6, pt_y1 + 22), (rp_x1 + 42, pt_y1 + 22), (rp_x1 + 42, pt_y1 + 44), (bx0 - 6, pt_y1 + 44)]
    cv2.fillPoly(canvas, [np.round(lip_pts).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, lip_pts, step=4, angle=0, gc=gc, alpha=95, seed=seed + 2)
    _pline(canvas, lip_pts, gc, alpha=240, seed=seed + 3, thick=2, closed=True, wob=0.3)

    # 2. Heavy leather book cover boards peeking around the page block
    cov_pts = [(lp_x0 - 14, pt_y0 - 4), (rp_x1 + 14, pt_y0 - 4), (rp_x1 + 18, pt_y1 + 20), (lp_x0 - 18, pt_y1 + 20)]
    cv2.fillPoly(canvas, [np.round(cov_pts).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, cov_pts, step=4, angle=-45, gc=gc, alpha=110, seed=seed + 5)
    _pline(canvas, cov_pts, gc, alpha=240, seed=seed + 6, thick=2, closed=True, wob=0.3)

    # 3. Left foreshortened page block (stacked edges + curved top)
    l_top = [(lp_x0 + (sp_x - lp_x0) * u, pt_y0 + 10 * math.sin(math.pi * u) + 6 * u) for u in np.linspace(0, 1, 18)]
    l_bot = [(sp_x - (sp_x - lp_x0) * u, pt_y1 + 6 * (1 - u) + 10 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 18)]
    l_page = l_top + l_bot
    cv2.fillPoly(canvas, [np.round(l_page).astype(np.int32)], (0, 0, 0, 0))
    # Subtle gutter shadow near spine on left page
    l_sh = [(sp_x - 36, pt_y0 + 10), (sp_x, pt_y0 + 14), (sp_x, pt_y1 + 8), (sp_x - 36, pt_y1 + 10)]
    _hatch_polygon(canvas, l_sh, step=4, angle=80, gc=gc, alpha=75, seed=seed + 10)
    _pline(canvas, l_page, gc, alpha=235, seed=seed + 11, thick=2, closed=True, wob=0.3)
    # Decorative left-page faint lines (old archive entries implied, no text!)
    for ly in range(pt_y0 + 75, pt_y1 - 50, 36):
        _pline(canvas, [(lp_x0 + 26, ly), (sp_x - 32, ly + 4)], gc, alpha=70, seed=seed + ly, passes=1, wob=0.4)
    # Stacked gilt/paper page thickness lines along bottom of left page
    for dy_s in (6, 12):
        _pline(canvas, [(p[0] - dy_s // 2, p[1] + dy_s) for p in l_bot], gc, alpha=155, seed=seed + 20 + dy_s, passes=1, wob=0.25)

    # 4. Right-hand open page (wide & clean for the Book of Seekers entries + signature line!)
    r_top = [(sp_x + (rp_x1 - sp_x) * u, pt_y0 + 12 * (1 - u) ** 2 - 4 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 24)]
    r_bot = [(rp_x1 - (rp_x1 - sp_x) * u, pt_y1 + 10 * (u ** 2)) for u in np.linspace(0, 1, 24)]
    r_page = r_top + r_bot
    cv2.fillPoly(canvas, [np.round(r_page).astype(np.int32)], (0, 0, 0, 0))
    # Soft spine shadow on extreme left edge of right page only (strictly x < sp_x + 28, far from text!)
    r_sh = [(sp_x, pt_y0 + 12), (sp_x + 26, pt_y0 + 10), (sp_x + 26, pt_y1 + 8), (sp_x, pt_y1 + 10)]
    _hatch_polygon(canvas, r_sh, step=4, angle=85, gc=gc, alpha=70, seed=seed + 30)
    _pline(canvas, r_page, gc, alpha=240, seed=seed + 31, thick=2, closed=True, wob=0.3)
    for dy_s in (6, 12):
        _pline(canvas, [(p[0] + dy_s // 2, p[1] + dy_s) for p in r_bot], gc, alpha=155, seed=seed + 35 + dy_s, passes=1, wob=0.25)
    # Spine crease line
    _pline(canvas, [(sp_x, pt_y0 + 12), (sp_x, pt_y1 + 12)], gc, alpha=230, seed=seed + 39, thick=2, wob=0.2)

    # 5. Three wide ruled lines on the right-hand page:
    #    Line 1 (Hermes):  rule at y = pt_y0 + 122  (text above it, >= 14 px above rule!)
    #    Line 2 (Aurelia): rule at y = pt_y0 + 236
    #    Line 3 (◐ + empty signature line >= 700 px long, >= 115 px clear above it!): rule at y = pt_y0 + 412
    rx0 = sp_x + 56      # x = 501
    rx1 = rp_x1 - 36     # x = 1232 (total ruled line width = 731 px!)
    y_r1 = pt_y0 + 126
    y_r2 = pt_y0 + 240
    y_r3 = pt_y0 + 420   # 180 px below Line 2 -> > 120 px clear empty space above signature line!

    # Keep rules thin (height <= 2 px) so verify_sheets treats them cleanly as horizontal rules!
    for idx_l, yr in enumerate((y_r1, y_r2)):
        cv2.line(canvas, (int(rx0), int(yr)), (int(rx1), int(yr)), (*gc, 145), 1, cv2.LINE_AA)
    # Third line: ◐ disc at left end + EMPTY 708 px signature line!
    disc_cx = rx0 + 16
    disc_cy = y_r3 - 18
    _draw_small_order_disc(canvas, disc_cx, disc_cy, r=14, gc=gc)
    sig_x0 = disc_cx + 28  # leaves 703 px empty ruled line up to rx1 + 16!
    sig_x1 = rp_x1 - 24
    cv2.line(canvas, (int(sig_x0), int(y_r3)), (int(sig_x1), int(y_r3)), (*gc, 175), 2, cv2.LINE_AA)

    # 6. Engraved small bronze inkpot & diagonal goose quill resting beside the book on the right!
    ix = rp_x1 + 150
    iy = pt_y1 + 22
    # Inkpot base & urn body (compact so X stays strictly <= 1565 < 1583!)
    _pline(canvas, [(ix - 42, iy), (ix + 42, iy), (ix + 38, iy - 10), (ix - 38, iy - 10)], gc, alpha=225, seed=seed + 50, closed=True, thick=2, wob=0.25)
    body = [(ix - 36, iy - 10), (ix - 44, iy - 42), (ix - 24, iy - 68), (ix + 24, iy - 68), (ix + 44, iy - 42), (ix + 36, iy - 10)]
    cv2.fillPoly(canvas, [np.round(body).astype(np.int32)], (0, 0, 0, 0))
    _hatch_polygon(canvas, [(ix, iy - 68), (ix + 24, iy - 68), (ix + 44, iy - 42), (ix + 36, iy - 10), (ix, iy - 10)], step=4, angle=60, gc=gc, alpha=95, seed=seed + 51)
    _pline(canvas, body, gc, alpha=235, seed=seed + 52, closed=True, thick=2, wob=0.25)
    _pline(canvas, [(ix - 24, iy - 68), (ix - 28, iy - 82), (ix + 28, iy - 82), (ix + 24, iy - 68)], gc, alpha=230, seed=seed + 53, closed=True, thick=2, wob=0.2)
    res_ell = [(ix + 24 * math.cos(u), iy - 82 + 7 * math.sin(u)) for u in np.linspace(0, 2 * math.pi, 28)]
    _hatch_polygon(canvas, res_ell, step=2, angle=45, gc=gc, alpha=225, seed=seed + 54)
    _pline(canvas, res_ell, gc, alpha=240, seed=seed + 55, closed=True, thick=2, wob=0.2)

    # Goose quill standing diagonally out of the inkpot (rising upward-right within x <= 1565!)
    q_pts = [(ix + 4 + 78 * u + 12 * math.sin(math.pi * u), iy - 84 - 280 * u) for u in np.linspace(0, 1, 32)]
    _pline(canvas, q_pts, gc, alpha=235, seed=seed + 60, thick=2, wob=0.2)
    # Feather vanes along upper 72% of quill shaft
    v_left, v_right = [], []
    for i in range(9, 32):
        v = (i - 9) / 22.0
        px, py = q_pts[i]
        wl = 30 * (math.sin(math.pi * v) ** 0.7) * (1 - 0.15 * v)
        wr = 22 * (math.sin(math.pi * v) ** 0.8) * (1 - 0.20 * v)
        v_left.append((px - wl, py - wl * 0.28))
        v_right.append((px + wr, py + wr * 0.28))
    _pline(canvas, v_left, gc, alpha=205, seed=seed + 61, thick=1, wob=0.3)
    _pline(canvas, v_right, gc, alpha=195, seed=seed + 62, thick=1, wob=0.3)
    _hatch_polygon(canvas, q_pts[9:] + v_left[::-1], step=4, angle=48, gc=gc, alpha=70, seed=seed + 63)
    _hatch_polygon(canvas, q_pts[9:] + v_right[::-1], step=4, angle=-28, gc=gc, alpha=65, seed=seed + 64)

    return (rx0, y_r1, y_r2, y_r3, sig_x1 - sig_x0, pt_y1 + 44)


def render_art_28b_fourth_door(gc: tuple = GRAPHITE_COLOR) -> np.ndarray:
    """Sheet 28 · Cara B (back: X > 1583 empty). The Fourth Door (final page of the journal)."""
    c = _canvas()
    X0, W = BACK_X0, TEXT_W
    cx = X0 + W // 2  # 863

    # 1. Title & divider
    _text(c, "The Fourth Door", X0, 58, 64, 28701, gc)
    _divider(c, X0, 138, W, 28703, gc)

    # 2. Opening text: From the Rule of the Founders (verbatim)
    rule_p1 = (
        "From the Rule of the Founders: Below the first arch of the Southern Bridge, under the "
        "northern tower, we shut a fourth chamber and named it the Vault of the Grand Eclipse. Its "
        "door has six rings and no keyhole."
    )
    rule_p2 = "It does not open to a word, a number or a star. It opens to a name."
    y = _paragraph(c, rule_p1, X0, 168, W, size=35, lh=44, seed=28710, gc=gc)
    y = _paragraph(c, rule_p2, X0, y + 6, W, size=35, lh=44, seed=28725, gc=gc)

    # 3. Plate 1: The weathered bronze door with SIX rings in snowy gorge + broken bridge above
    pw, ph = _place_asset(c, "journal/page28/assets/davinci_fourth_door_gorge_alpha.png", cx - 465, y + 44, target_w=930)
    y = y + 44 + ph + 46

    # 4. Hermes paragraph (verbatim)
    hermes_28b = (
        "Hermes: For fifty-five years I believed the name was lost. Aurelia says it was never lost. It "
        "was only waiting to be born."
    )
    y = _paragraph(c, hermes_28b, X0, y, W, size=35, lh=45, seed=28750, gc=gc)

    # 5. Hand-drawn divider & Section Heading: The Book of Seekers (44 px)
    _divider(c, X0, y + 18, W, 28770, gc)
    y_book_head = y + 48
    _text(c, "The Book of Seekers", X0, y_book_head, 44, 28780, gc)

    # 6. Plate 2: Open book on lectern + 3 lines (32 px) + empty >= 700 px signature line + quill & ink pot
    book_y0 = y_book_head + 96
    rx0, y_r1, y_r2, y_r3, sig_len, book_bot = _draw_open_book_and_quill(c, X0 + 2, book_y0, gc=gc, seed=28800)
    assert sig_len >= 700, f"Empty signature line too short: {sig_len} px"

    # Write the two historical Seeker lines inside the right-hand page (text well above ruled lines!)
    _text(c, "Hermes · surveyor · 1970", rx0 + 8, y_r1 - 68, 32, 28880, gc)
    _text(c, "Aurelia · keeper of the charts · 1970", rx0 + 8, y_r2 - 68, 32, 28885, gc)

    # Caption beneath the lectern (>= 48 px below lectern base!)
    cap_y = book_bot + 48
    _text(c, "The last line is empty.", cx, cap_y, 26, 28900, gc, anchor="center")

    # 7. Foot of the face: engraved Order medallion (◐) + "The Eclipse Order · 22:22"
    emblem = create_pencil_emblem(diameter=118, gc=gc)
    eh, ew = emblem.shape[:2]
    em_y = cap_y + 76
    blit_rgba(c, emblem, cx - ew // 2, em_y)
    _text(c, "The Eclipse Order · 22:22", cx, em_y + eh + 44, 31, 28920, gc, anchor="center")

    return _clear_foot(c)


# -------------------------------------------------------------------------
# TOWER_SHEETS registry & stand-alone build()
# -------------------------------------------------------------------------

TOWER_SHEETS = [
    (27,
     ("Hoja 27 · Cara A (Game T1: The Cold Dome)", render_game_27a_cold_dome, "page27_front", False, False),
     ("Hoja 27 · Cara B (Cuaderno de Aurelia: The Bridge)", render_art_27b_bridge, "page27_back", True, False)),
    (28,
     ("Hoja 28 · Cara A (Game T2: The Burnt Chart & The Alignment)", render_game_28a_burnt_chart, "page28_front", False, False),
     ("Hoja 28 · Cara B (Final: The Fourth Door & The Book of Seekers)", render_art_28b_fourth_door, "page28_back", True, False)),
]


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
    render_game_27a_cold_dome(gc=GRAPHITE_COLOR, record=coords_record)
    render_game_28a_burnt_chart(gc=GRAPHITE_COLOR, record=coords_record)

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
