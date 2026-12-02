#!/usr/bin/env python3
"""Post-processes generated Tower Path pictures & renders PBR iris_blade.png + frost_glass.jpg."""

import math
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PIC_DIR = os.path.join(ROOT, "pictures")
OBJ_DIR = os.path.join(ROOT, "objects")
BRAIN = "/Users/carlespujol/.gemini/antigravity/brain/bc5b4f96-880c-4a38-90d3-a9a82c2809c3"

os.makedirs(PIC_DIR, exist_ok=True)
os.makedirs(OBJ_DIR, exist_ok=True)


def export_dome_inside():
    src = os.path.join(BRAIN, "dome_inside_1796071142848.jpg")
    im = Image.open(src).convert("RGB")
    im = im.resize((2048, 2048), Image.Resampling.LANCZOS)
    # Gentle unsharp mask to preserve crisp rivets & star after 2x upscale
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=55, threshold=3))
    out = os.path.join(PIC_DIR, "dome_inside.jpg")
    im.save(out, "JPEG", quality=90, subsampling=0, optimize=True)
    print(f"Saved {out} ({im.size})")


def export_chart_case():
    src = os.path.join(BRAIN, "chart_case_1796071148983.jpg")
    im = Image.open(src).convert("RGB")
    im = im.resize((1024, 1024), Image.Resampling.LANCZOS)
    arr = np.array(im, dtype=np.float32)
    # Crush near-black background compression noise cleanly to pure #000000
    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    ramp = np.clip((luma - 5.0) / 10.0, 0.0, 1.0)[:, :, None]
    arr = np.clip(arr * ramp, 0, 255).astype(np.uint8)
    out = os.path.join(OBJ_DIR, "chart_case.jpg")
    Image.fromarray(arr).save(out, "JPEG", quality=90, subsampling=0, optimize=True)
    print(f"Saved {out} (1024x1024, pure black border max={arr[:20, :20].max()})")


def _fbm(h, w, scales, seed=42):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    total_w = 0.0
    for s, wt in scales:
        gh, gw = max(2, h // s), max(2, w // s)
        n = rng.standard_normal((gh, gw)).astype(np.float32)
        up = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
        acc += up * wt
        total_w += wt
    acc /= max(total_w, 1e-6)
    acc = (acc - acc.mean()) / (acc.std() + 1e-6)
    return acc


def render_iris_blade():
    """Supersampled 2048->1024 PBR antique machined brass iris diaphragm leaf on transparent PNG."""
    S = 2048
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    # Normalize coordinates to [-1, 1] with generous margin so the blade fills ~78% cleanly uncropped
    x = (xx - S * 0.5) / (S * 0.5)
    y = (yy - S * 0.5) / (S * 0.5)

    # Authentic curved scimitar iris diaphragm leaf geometry (parametric swept centerline + tapered half-width):
    # Arc radius R_arc = 0.80 centered below at (0.0, 0.58), sweeping from left pivot (-2.28 rad) to right tip (-0.82 rad)
    cx_a, cy_a = 0.00, 0.78
    R_arc = 1.04
    n_seg = 160
    ts = np.linspace(0.0, 1.0, n_seg)
    a0, a1 = -2.25, -0.85
    angs = a0 + (a1 - a0) * ts
    radii = R_arc + 0.05 * np.sin(math.pi * ts)
    hw = 0.155 * (1.0 - ts) ** 0.72 + 0.088 * np.sin(math.pi * (ts ** 0.85)) * (1.0 - 0.82 * ts)
    hw[-1] = 0.005

    # Build exact outer and inner polygon boundary points in pixel coordinates
    outer_pts, inner_pts = [], []
    # Smooth semicircular cap around the pivot end (ts=0)
    piv_cx = cx_a + radii[0] * math.cos(angs[0])
    piv_cy = cy_a + radii[0] * math.sin(angs[0])
    piv_r = hw[0]
    # Tangential angle at pivot end pointing back along the arc
    for cap_i in range(25):
        u = cap_i / 24.0
        # Sweep from inner edge normal (angs[0] + pi) through back (-tangent) to outer edge normal (angs[0])
        ca = angs[0] + math.pi - math.pi * u  # Wait: inner is inward (-cos, -sin), back is -tangent (angs[0] - pi/2)
        # Specifically: outer normal = angs[0], back = angs[0] - pi/2, inner normal = angs[0] - pi
        ca = (angs[0] - math.pi) + math.pi * u
        outer_pts.append((piv_cx + piv_r * math.cos(ca), piv_cy + piv_r * math.sin(ca)))

    for i in range(1, n_seg):
        r_out = radii[i] + hw[i]
        r_in = radii[i] - hw[i]
        outer_pts.append((cx_a + r_out * math.cos(angs[i]), cy_a + r_out * math.sin(angs[i])))
        inner_pts.append((cx_a + r_in * math.cos(angs[i]), cy_a + r_in * math.sin(angs[i])))

    poly_norm = outer_pts + list(reversed(inner_pts))
    poly_px = np.array([[(px * 0.5 + 0.5) * S, (py * 0.5 + 0.5) * S] for px, py in poly_norm], dtype=np.float32)

    # Center bounding box cleanly in 2048x2048 frame with generous margin!
    min_x, max_x = poly_px[:, 0].min(), poly_px[:, 0].max()
    min_y, max_y = poly_px[:, 1].min(), poly_px[:, 1].max()
    sx = S * 0.5 - 0.5 * (min_x + max_x)
    sy = S * 0.5 - 0.5 * (min_y + max_y)
    poly_px[:, 0] += sx
    poly_px[:, 1] += sy

    piv_px = (piv_cx * 0.5 + 0.5) * S + sx
    piv_py = (piv_cy * 0.5 + 0.5) * S + sy
    c1_px = (cx_a * 0.5 + 0.5) * S + sx
    c1_py = (cy_a * 0.5 + 0.5) * S + sy

    # High-precision signed distance field from rasterized mask via cv2.distanceTransform
    mask_bin = np.zeros((S, S), dtype=np.uint8)
    cv2.fillPoly(mask_bin, [np.round(poly_px).astype(np.int32)], 255)
    dist_in = cv2.distanceTransform(mask_bin, cv2.DIST_L2, 5)
    dist_out = cv2.distanceTransform(255 - mask_bin, cv2.DIST_L2, 5)
    sdf_px = dist_out - dist_in  # negative inside, positive outside
    alpha = np.clip(0.5 - sdf_px / 1.6, 0.0, 1.0)

    # Heightmap for PBR shading: crisp chamfered machined edge + raised turned brass pivot rivet
    bevel_w = 14.0
    edge_h = np.clip(-sdf_px / bevel_w, 0.0, 1.0)
    blade_h = (np.sin(edge_h * math.pi * 0.5) ** 0.7) * 11.0

    # Ultra-fine satin concentric lathe/brushed machining marks (subtle, realistic, not coarse!)
    dist_c1 = np.hypot(xx - c1_px, yy - c1_py)
    ang_c1 = np.arctan2(yy - c1_py, xx - c1_px)
    rng = np.random.default_rng(771)
    r_idx = np.clip(dist_c1.astype(np.int32), 0, S * 2 - 1)
    radial_profile = rng.standard_normal(S * 2).astype(np.float32)
    radial_profile = cv2.GaussianBlur(radial_profile.reshape(1, -1), (1, 3), 0.7).ravel()
    radial_profile2 = rng.standard_normal(S * 2).astype(np.float32)
    radial_profile2 = cv2.GaussianBlur(radial_profile2.reshape(1, -1), (1, 11), 2.0).ravel()
    machining = 0.55 * radial_profile[r_idx] + 0.45 * radial_profile2[r_idx]

    # Delicate workshop micro-scratches across the aged brass surface
    scratch_layer = np.zeros((S, S), dtype=np.float32)
    for _ in range(110):
        x0 = rng.integers(180, S - 180)
        y0 = rng.integers(320, S - 320)
        ln = rng.uniform(35, 220)
        a = rng.uniform(0, math.pi * 2)
        x1 = int(x0 + ln * math.cos(a))
        y1 = int(y0 + ln * math.sin(a))
        val = float(rng.uniform(-0.55, 0.35))
        cv2.line(scratch_layer, (int(x0), int(y0)), (x1, y1), val, 1, cv2.LINE_AA)
    scratch_layer = cv2.GaussianBlur(scratch_layer, (3, 3), 0.6)

    # Organic antique patina & subtle oil/oxide mottling
    patina_n = _fbm(S, S, [(180, 1.0), (64, 0.65), (20, 0.35), (6, 0.18)], seed=314)
    fine_grain = _fbm(S, S, [(10, 0.5), (3, 0.35)], seed=519)

    # Turned brass pivot rivet at (piv_px, piv_py) with flush seated collar
    r_riv = np.hypot(xx - piv_px, yy - piv_py)
    R_riv = 70.0
    R_collar = 90.0
    groove = -3.4 * np.exp(-((r_riv - (R_riv + 3.5)) / 4.2) ** 2)
    collar_ring = 1.2 * np.exp(-((r_riv - R_collar) / 3.0) ** 2)
    u_riv = np.clip(r_riv / R_riv, 0.0, 1.0)
    rivet_dome = np.where(r_riv < R_riv, 22.0 * (1.0 - u_riv ** 3.2) ** 0.5, 0.0)
    riv_turn = np.where(r_riv < R_riv, 0.22 * np.sin(r_riv * 1.15), 0.0)

    total_h = (
        blade_h + groove + collar_ring + rivet_dome + riv_turn
        + 0.22 * machining + 0.55 * scratch_layer + 0.18 * fine_grain
    ).astype(np.float32)

    gx = cv2.Sobel(total_h, cv2.CV_32F, 1, 0, ksize=3) * 0.16
    gy = cv2.Sobel(total_h, cv2.CV_32F, 0, 1, ksize=3) * 0.16
    nz = np.ones_like(gx)
    norm = np.sqrt(gx * gx + gy * gy + nz * nz) + 1e-6
    nx, ny, nz = -gx / norm, -gy / norm, nz / norm

    # Lighting: warm candle/studio key light from upper-left + soft ambient sky fill
    L1 = np.array([-0.58, -0.60, 0.55], dtype=np.float32); L1 /= np.linalg.norm(L1)
    L2 = np.array([0.45, 0.50, 0.74], dtype=np.float32); L2 /= np.linalg.norm(L2)
    V = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    H1 = L1 + V; H1 /= np.linalg.norm(H1)
    H2 = L2 + V; H2 /= np.linalg.norm(H2)

    ndotl1 = np.clip(nx * L1[0] + ny * L1[1] + nz * L1[2], 0.0, 1.0)
    ndoth1 = np.clip(nx * H1[0] + ny * H1[1] + nz * H1[2], 0.0, 1.0)
    ndotl2 = np.clip(nx * L2[0] + ny * L2[1] + nz * L2[2], 0.0, 1.0)
    ndoth2 = np.clip(nx * H2[0] + ny * H2[1] + nz * H2[2], 0.0, 1.0)

    # Anisotropic brushed sheen sweeping gracefully along the curved leaf
    aniso = 0.5 + 0.5 * np.cos(2.0 * (ang_c1 + 0.65))
    aniso_spec = (0.38 + 0.62 * aniso) * (ndoth1 ** 16) + 0.65 * (ndoth1 ** 52)
    grad_light = np.clip(1.08 - 0.34 * ((xx / S) * 0.72 + (yy / S) * 0.68), 0.64, 1.18)

    # Subtle edge oxidation & rivet contact shadow
    edge_dark = np.clip((-sdf_px) / 56.0, 0.0, 1.0)
    edge_patina = 0.72 + 0.28 * (edge_dark ** 0.55)
    rivet_ao = 1.0 - 0.38 * np.exp(-((r_riv - (R_riv + 9.0)) / 15.0) ** 2) * (r_riv >= R_riv)
    r_sh = np.hypot(xx - (piv_px + 13.0), yy - (piv_py + 14.0))
    rivet_shadow = np.where((r_riv >= R_riv) & (r_sh < R_riv + 9.0), 0.64 + 0.36 * np.clip((r_sh - R_riv + 10.0) / 20.0, 0.0, 1.0), 1.0)
    rivet_shadow = cv2.GaussianBlur(rivet_shadow.astype(np.float32), (15, 15), 4.5)
    rivet_shadow = np.where(r_riv < R_riv, 1.0, rivet_shadow)

    pat_mask = np.clip(0.54 + 0.20 * patina_n, 0.20, 0.92)
    bright_brass = np.array([196.0, 158.0, 86.0], dtype=np.float32)
    aged_patina = np.array([92.0, 68.0, 36.0], dtype=np.float32)
    albedo = aged_patina[None, None, :] * (1.0 - pat_mask[:, :, None]) + bright_brass[None, None, :] * pat_mask[:, :, None]
    riv_tint = np.where(r_riv[:, :, None] < R_riv, np.array([1.05, 0.98, 0.88], dtype=np.float32), 1.0)
    albedo *= riv_tint * (1.0 + 0.032 * machining[:, :, None] + 0.03 * scratch_layer[:, :, None])

    key_col = np.array([1.08, 0.99, 0.84], dtype=np.float32)
    spec_col = np.array([255.0, 228.0, 162.0], dtype=np.float32)
    fill_col = np.array([0.84, 0.88, 0.96], dtype=np.float32)

    diffuse = albedo * (0.24 + 0.94 * ndotl1[:, :, None] * key_col + 0.24 * ndotl2[:, :, None] * fill_col)
    specular = spec_col[None, None, :] * (0.55 * aniso_spec[:, :, None] * (0.58 + 0.42 * pat_mask[:, :, None]) + 0.10 * (ndoth2 ** 22)[:, :, None])
    rgb = (diffuse + specular) * grad_light[:, :, None] * edge_patina[:, :, None] * rivet_ao[:, :, None] * rivet_shadow[:, :, None]
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)

    rgba = np.dstack([rgb, np.clip(alpha * 255.0, 0, 255).astype(np.uint8)])
    im_out = Image.fromarray(rgba).resize((1024, 1024), Image.Resampling.LANCZOS)
    out = os.path.join(PIC_DIR, "iris_blade.png")
    im_out.save(out, "PNG", optimize=True)
    print(f"Saved {out} (1024x1024 RGBA transparent PNG, bbox x=[{int(poly_px[:,0].min()//2)}, {int(poly_px[:,0].max()//2)}], y=[{int(poly_px[:,1].min()//2)}, {int(poly_px[:,1].max()//2)}])")


def _draw_fern_crystal(layer, x, y, angle, length, depth, rng, intensity=1.0):
    """Draws realistic feathery dendritic hoarfrost fern crystal plume onto float32 accumulation buffer."""
    if depth <= 0 or length < 6.0:
        return
    # Slight graceful curve along the crystal stem
    steps = max(4, int(length // 12))
    curv = rng.uniform(-0.025, 0.025)
    cx, cy, ca = x, y, angle
    step_len = length / steps
    for s in range(steps):
        nx = cx + step_len * math.cos(ca)
        ny = cy + step_len * math.sin(ca)
        t = s / float(steps)
        thick = max(1, int(round((1.0 - 0.65 * t) * (1.2 + depth * 0.75))))
        val = intensity * (0.72 + 0.28 * (1.0 - t))
        cv2.line(layer, (int(cx), int(cy)), (int(nx), int(ny)), float(val), thick, cv2.LINE_AA)

        # Spawn bilateral feathery needles at classic ~50-62 degree hexagonal ice crystal angle
        if depth >= 2 and s >= 1:
            sub_len = length * (0.48 - 0.28 * t) * rng.uniform(0.75, 1.15)
            for side in (-1.0, 1.0):
                if rng.random() < 0.88:
                    branch_ang = ca + side * rng.uniform(0.78, 1.08)
                    _draw_fern_crystal(layer, nx, ny, branch_ang, sub_len, depth - 1, rng, intensity * 0.82)
        elif depth == 1 and s >= 1:
            # Fine crystal ice barbs along terminal fronds
            barb = step_len * rng.uniform(0.85, 1.45)
            for side in (-1.0, 1.0):
                ba = ca + side * rng.uniform(0.85, 1.12)
                bx = nx + barb * math.cos(ba)
                by = ny + barb * math.sin(ba)
                cv2.line(layer, (int(nx), int(ny)), (int(bx), int(by)), float(intensity * 0.62), 1, cv2.LINE_AA)

        cx, cy = nx, ny
        ca += curv


def render_frost_glass():
    """Renders a 2048x1280 backlit deep-blue pane completely covered edge-to-edge with fern-like frost crystals."""
    W, H = 2048, 1280
    rng = np.random.default_rng(2026)

    # Layer 1: deep misty frost ice crystal base field (even edge-to-edge coverage)
    mist = _fbm(H, W, [(160, 1.0), (64, 0.8), (24, 0.6), (8, 0.45), (3, 0.3)], seed=108)
    mist = np.clip(0.5 + 0.22 * mist, 0.05, 1.0)
    micro_ice = _fbm(H, W, [(12, 0.5), (4, 0.7), (2, 0.9)], seed=209)
    micro_ice = np.clip(0.5 + 0.35 * micro_ice, 0.0, 1.0)

    # Layer 2: rich dense canopy of overlapping dendritic fern-like ice plumes covering 100% edge to edge!
    crystals_coarse = np.zeros((H, W), dtype=np.float32)
    crystals_fine = np.zeros((H, W), dtype=np.float32)

    # Nucleation grid jittered across entire frame including beyond borders so edges are 100% covered
    for gy in range(-120, H + 160, 155):
        for gx in range(-120, W + 160, 165):
            sx = gx + rng.uniform(-65, 65)
            sy = gy + rng.uniform(-65, 65)
            n_plumes = int(rng.integers(3, 6))
            base_ang = rng.uniform(0, 2 * math.pi)
            for k in range(n_plumes):
                ang = base_ang + k * (2 * math.pi / n_plumes) + rng.uniform(-0.35, 0.35)
                length = rng.uniform(110, 235)
                _draw_fern_crystal(crystals_coarse, sx, sy, ang, length, depth=3, rng=rng, intensity=rng.uniform(0.45, 0.85))

    # Secondary smaller feathery crystal clusters filling every micro-gap
    for _ in range(420):
        sx = rng.uniform(-60, W + 60)
        sy = rng.uniform(-60, H + 60)
        n_plumes = int(rng.integers(2, 5))
        base_ang = rng.uniform(0, 2 * math.pi)
        for k in range(n_plumes):
            ang = base_ang + k * (2 * math.pi / n_plumes) + rng.uniform(-0.4, 0.4)
            length = rng.uniform(45, 105)
            _draw_fern_crystal(crystals_fine, sx, sy, ang, length, depth=2, rng=rng, intensity=rng.uniform(0.35, 0.75))

    # Soft translucent ice-halo bloom around dendrites + crisp crystalline ridge highlights
    c_norm = np.clip(crystals_coarse * 0.75 + crystals_fine * 0.65, 0.0, 2.2)
    c_glow = cv2.GaussianBlur(c_norm, (21, 21), 6.0)
    c_soft = cv2.GaussianBlur(c_norm, (5, 5), 1.2)

    # Subtle optical crystal relief shading (refraction highlights on crystal edges)
    gx_c = cv2.Sobel(c_soft, cv2.CV_32F, 1, 0, ksize=3)
    gy_c = cv2.Sobel(c_soft, cv2.CV_32F, 0, 1, ksize=3)
    glint = np.clip(-0.6 * gx_c - 0.6 * gy_c, 0.0, 1.5)
    sparkle = np.clip((micro_ice - 0.72) * 3.5, 0.0, 1.0) * np.clip(c_norm + 0.35, 0.0, 1.0)

    # Backlit deep midnight-blue alpine night light (very even edge-to-edge, NO dark center blob or frame!)
    back_var = _fbm(H, W, [(420, 1.0), (180, 0.45)], seed=73)
    back_l = np.clip(0.95 + 0.07 * back_var, 0.86, 1.06)

    # Color palette: deep midnight cobalt glass -> icy cyan-blue translucent frost -> crisp luminous white fern ribs
    deep_blue = np.array([12.0, 28.0, 68.0], dtype=np.float32)
    mid_frost = np.array([66.0, 128.0, 196.0], dtype=np.float32)
    ice_white = np.array([224.0, 244.0, 255.0], dtype=np.float32)

    frost_density = np.clip(0.26 * mist + 0.52 * np.tanh(c_glow * 0.92) + 0.42 * np.tanh(c_norm * 1.05) * (0.78 + 0.32 * micro_ice), 0.0, 1.0)
    rib_bright = np.clip(0.55 * np.tanh(c_norm * 1.05) + 0.42 * glint + 0.28 * sparkle, 0.0, 1.0)

    rgb = (
        deep_blue[None, None, :] * (1.0 - frost_density[:, :, None])
        + mid_frost[None, None, :] * frost_density[:, :, None]
        + (ice_white - mid_frost)[None, None, :] * (rib_bright[:, :, None] ** 1.1)
    ) * back_l[:, :, None]
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)

    out = os.path.join(PIC_DIR, "frost_glass.jpg")
    Image.fromarray(rgb).save(out, "JPEG", quality=90, subsampling=0, optimize=True)
    print(f"Saved {out} ({W}x{H})")


if __name__ == "__main__":
    export_dome_inside()
    export_chart_case()
    render_iris_blade()
    render_frost_glass()
