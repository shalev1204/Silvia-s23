"""Tower I (the return): the numbers the printed sheets 27-28 and the web games share.
Run: python3 scratch/verifications/tower_build/design_data.py  -> writes tower_data.json beside this file.
Nothing here is shown to Silvia; it is the Operator's and the builders' reference."""
import json, math, itertools, os, random

OUT = os.path.join(os.path.dirname(__file__), "tower_data.json")

# ---- 1. The three towers (sheet 26B prints: II-I 240 leagues, III-I 210 leagues bearing 354, II-III 180 leagues)
def towers():
    a, b, c = 240.0, 210.0, 180.0            # I-II, I-III, II-III
    ang_I = math.degrees(math.acos((a*a + b*b - c*c) / (2*a*b)))   # angle at Tower I between II and III
    I_to_III = (354 + 180) % 360              # 174
    I_to_II = (I_to_III + ang_I) % 360        # Tower II lies west of Tower III
    II_to_I = (I_to_II + 180) % 360
    def pt(bearing, dist): return (dist*math.sin(math.radians(bearing)), dist*math.cos(math.radians(bearing)))
    P = {"I": (0.0, 0.0), "II": pt(I_to_II, a), "III": pt(I_to_III, b)}
    d23 = math.dist(P["II"], P["III"])
    return {"bearing_III_to_I": 354, "bearing_II_to_I_exact": round(II_to_I, 2), "bearing_II_to_I": round(II_to_I),
            "angle_at_I": round(ang_I, 2), "check_II_III_leagues": round(d23, 1),
            "xy_leagues_east_north": {k: [round(v[0], 1), round(v[1], 1)] for k, v in P.items()}}

# ---- 2. The burnt chart: a planisphere of the northern sky; RA 21 h at the foot (evening of 23 September)
STARS = {  # name: (RA hours, Dec degrees, note for the sheet)
    "Polaris":   (2.530, 89.26), "Vega": (18.615, 38.78), "Deneb": (20.690, 45.28),
    "Altair":    (19.846, 8.87), "Arcturus": (14.261, 19.18), "Aldebaran": (4.599, 16.51)}
FIGURES = {  # helper stars for the engraved figures (RA h, Dec deg), so paper and web draw the same sky
    "Plough": [(11.062, 61.75), (11.031, 56.38), (11.897, 53.69), (12.257, 57.03), (12.900, 55.96), (13.399, 54.93), (13.792, 49.31)],
    "Cassiopeia": [(0.153, 59.15), (0.675, 56.54), (0.945, 60.72), (1.430, 60.24), (1.907, 63.67)],
    "Cross (Cygnus)": [(20.690, 45.28), (20.370, 40.26), (19.512, 27.96), (20.770, 33.97), (19.749, 45.13)],
    "Lyre": [(18.615, 38.78), (18.746, 37.61), (18.835, 33.36), (18.982, 32.69), (18.908, 36.90)],
    "Eagle": [(19.846, 8.87), (19.771, 10.61), (19.922, 6.41)],
    "Kite (Bootes)": [(14.261, 19.18), (14.750, 27.07), (15.258, 33.31), (15.032, 40.39), (14.535, 38.31), (14.531, 30.37)],
    "Bull's eye": [(4.599, 16.51), (4.330, 15.63), (4.382, 17.54), (4.477, 19.18), (3.791, 24.11)],
    "Little Bear": [(2.530, 89.26), (17.537, 86.59), (16.766, 82.04), (15.734, 77.79), (14.845, 74.16), (15.345, 71.83), (16.292, 75.76)],
}
RIM_DEC = -10.0
def chart_xy(ra, dec, R=1.0):
    r = R * (90 - dec) / (90 - RIM_DEC)
    phi = math.radians((ra - 21.0) * 15.0)     # clockwise from the foot of the chart
    return (-r * math.sin(phi), r * math.cos(phi))   # x right, y DOWN, unit circle
def chart():
    stars = {k: [round(c, 4) for c in chart_xy(*v)] for k, v in STARS.items()}
    figs = {k: [[round(c, 4) for c in chart_xy(*p)] for p in pts] for k, pts in FIGURES.items()}
    return {"projection": "x = cx + X*R, y = cy + Y*R (y down); rim = Dec -10; RA 21 h at the foot; RA grows clockwise",
            "stars_unit": stars, "figures_unit": figs}

# ---- 3. The cold dome: plan of the mirror stands (units: paces; north up; the round room has radius 10)
def seg_hits_circle(p, q, c, r):
    (x1, y1), (x2, y2), (cx, cy) = p, q, c
    dx, dy = x2-x1, y2-y1; L2 = dx*dx + dy*dy
    t = max(0.0, min(1.0, ((cx-x1)*dx + (cy-y1)*dy) / L2))
    return math.hypot(x1 + t*dx - cx, y1 + t*dy - cy) < r
DOME = {
    "radius": 10,
    "slit": [0.0, 9.3],                       # foot of the slit: the light of Polaris lands on mirror I here
    "mirrors": {"I": [0.0, 8.2], "II": [-7.2, 3.4], "III": [6.6, 4.6], "IV": [-5.6, -6.0], "V": [1.2, -7.6], "VI": [7.4, -1.4], "VII": [-2.6, -2.9]},
    "cracked": ["III"],                       # its glass is broken: the light dies there
    "blocks": {"pier": [0.0, 0.6, 2.1], "brazier_west": [-3.6, 5.9, 0.9], "brazier_south": [-2.2, -6.9, 0.9], "brazier_east": [4.3, 1.9, 0.9], "fallen_ladder": [4.4, -4.6, 0.9]},
    "shelf": [8.4, -5.2],                     # the chart shelf, behind its burning-glass
    "glass_tube_from": "V",                   # the tube of the burning-glass looks at this stand: only light from there opens it
}
def dome():
    M = DOME["mirrors"]; B = DOME["blocks"]
    def clear(a, b, skip=()):
        for k, (x, y, r) in B.items():
            if seg_hits_circle(a, b, (x, y), r): return False
        for k, p in M.items():                 # another stand in the way also stops the light
            if k in skip: continue
            if seg_hits_circle(a, b, p, 0.45): return False
        return True
    good = [k for k in M if k not in DOME["cracked"]]
    links = {a: [b for b in M if b != a and clear(M[a], M[b], (a, b))] for a in M}
    last = [k for k in good if clear(M[k], DOME["shelf"], (k,))]
    routes = []
    def walk(path):
        k = path[-1]
        if k == DOME["glass_tube_from"] and k in last: routes.append(list(path))
        for n in links[k]:
            if n in path or n in DOME["cracked"]: continue
            walk(path + [n])
    walk(["I"])
    best = min(routes, key=len) if routes else None
    def face(prev, at, nxt):                   # compass bearing the mirror must FACE (its normal), degrees
        def unit(a, b):
            d = math.hypot(b[0]-a[0], b[1]-a[1]); return ((b[0]-a[0])/d, (b[1]-a[1])/d)
        u, v = unit(at, prev), unit(at, nxt)
        n = (u[0]+v[0], u[1]+v[1])
        return round(math.degrees(math.atan2(n[0], n[1])) % 360, 1)
    faces = {}
    if best:
        pts = [DOME["slit"]] + [M[k] for k in best] + [DOME["shelf"]]
        # the light of Polaris comes down the slit from the north, so mirror I sees it arriving from due north
        pts[0] = [M["I"][0], M["I"][1] + 5]
        for i, k in enumerate(best): faces[k] = face(pts[i], pts[i+1], pts[i+2])
    return {**DOME, "sight_lines": links, "stands_that_see_the_shelf": last, "all_routes": routes, "route": best, "mirror_faces_deg": faces}

if __name__ == "__main__":
    data = {"towers": towers(), "chart": chart(), "dome": dome()}
    json.dump(data, open(OUT, "w"), indent=1)
    t = data["towers"]; print("Tower II -> Tower I bearing:", t["bearing_II_to_I_exact"], "->", t["bearing_II_to_I"], "| II-III check:", t["check_II_III_leagues"])
    for k, v in data["chart"]["stars_unit"].items(): print(f"  {k:10s} {v}")
    d = data["dome"]; print("sight lines:", d["sight_lines"]); print("see the shelf:", d["stands_that_see_the_shelf"])
    print("routes:", d["all_routes"]); print("route:", d["route"], d["mirror_faces_deg"])
