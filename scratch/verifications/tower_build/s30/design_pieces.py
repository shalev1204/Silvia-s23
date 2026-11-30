"""Station 30 · design check of the eight pieces (not shipped): the same seeds as s30-burnt-chart.js (SEEDS), without the edge noise.
Prints which piece holds each star, areas, neighbours and rim arcs, and saves a picture.  python3 design_pieces.py [out.png]"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "..", "tower_data.json")))["chart"]
S, F = D["stars_unit"], D["figures_unit"]
RV = 1.13
NAMES = ["POL", "VEG", "DEN", "ALT", "ARC", "ALD", "PLO", "CAS"]
FIG = {"Little Bear": 0, "Lyre": 1, "Cross (Cygnus)": 2, "Eagle": 3, "Kite (Bootes)": 4, "Bull's eye": 5, "Plough": 6, "Cassiopeia": 7}
def pol(r, deg): return [round(r * math.cos(math.radians(deg)), 4), round(r * math.sin(math.radians(deg)), 4)]
ANCH = json.load(open(os.path.join(HERE, "anchors.json")))
seeds = []
for f, i in FIG.items():
    seeds += [(p[0], p[1], i) for p in F[f]]
for i, lst in enumerate(ANCH):
    seeds += [(*pol(r, a), i) for r, a in lst]
N = 700
ax = (np.arange(N) + 0.5) / N * 2 * RV - RV
X, Y = np.meshgrid(ax, ax)
best = np.full((N, N), 9e9); lab = np.zeros((N, N), int)
for x, y, i in seeds:
    d = (X - x) ** 2 + (Y - y) ** 2
    m = d < best; best[m] = d[m]; lab[m] = i
inside = X * X + Y * Y <= RV * RV
lab[~inside] = -1
at = lambda x, y: lab[int((y + RV) / (2 * RV) * N), int((x + RV) / (2 * RV) * N)]
for f, i in FIG.items():
    got = [NAMES[at(*p)] for p in F[f]]
    print(f"{f:16s} -> {NAMES[i]} {'OK' if all(g == NAMES[i] for g in got) else got}")
cell = (2 * RV / N) ** 2
for i, n in enumerate(NAMES):
    m = lab == i; ys, xs = np.nonzero(m)
    cx, cy = ax[xs].mean(), ax[ys].mean()
    rim = sorted(set(int(round(math.degrees(math.atan2(ax[y], ax[x])) / 5) * 5) for y, x in zip(ys, xs) if ax[x] ** 2 + ax[y] ** 2 > (RV - 0.03) ** 2))
    nb = set()
    for dy, dx in ((0, 1), (1, 0)):
        a, b = lab[:N - dy, :N - dx], lab[dy:, dx:]
        k = (a != b) & (a >= 0) & (b >= 0) & ((a == i) | (b == i))
        nb |= set(a[k]) | set(b[k])
    print(f"{n} area {m.sum() * cell:.2f} centroid ({cx:.3f},{cy:.3f}) box x[{ax[xs].min():.2f},{ax[xs].max():.2f}] y[{ax[ys].min():.2f},{ax[ys].max():.2f}] rim {rim[0] if rim else None}..{rim[-1] if rim else None} ({len(rim) * 5} deg) nb {[NAMES[j] for j in sorted(nb) if j != i]}")
COL = [(240, 220, 150), (150, 200, 240), (240, 160, 160), (170, 240, 170), (240, 190, 120), (220, 150, 230), (160, 160, 240), (150, 230, 220)]
img = np.zeros((N, N, 3), np.uint8) + 20
for i in range(8): img[lab == i] = COL[i]
im = Image.fromarray(img); d = ImageDraw.Draw(im)
px = lambda x, y: ((x + RV) / (2 * RV) * N, (y + RV) / (2 * RV) * N)
for x, y, i in seeds:
    u, v = px(x, y); d.ellipse([u - 2, v - 2, u + 2, v + 2], fill=(0, 0, 0))
for k, p in S.items():
    u, v = px(*p); d.ellipse([u - 5, v - 5, u + 5, v + 5], outline=(200, 0, 0), width=2); d.text((u + 7, v - 5), k, fill=(0, 0, 0))
for r in (1.0,):
    d.ellipse([*px(-r, -r), *px(r, r)], outline=(90, 90, 90))
im.save(sys.argv[1] if len(sys.argv) > 1 else "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s30/pieces.png")
