"""Reward layout shots (02-12-2026): each Stage room (S20–S28) and Tower room (S29–S31) won, its reward opened; measures whether
the two columns start at the same height and whether the relic and the glyph share a row. Args: OUT [PORT] [nodes] [mac|phone]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
import importlib.util  # noqa: E402
_t = importlib.util.spec_from_file_location("tower_harness", os.path.join(HERE, "..", "..", "tower_build", "harness.py"))
T = importlib.util.module_from_spec(_t); _t.loader.exec_module(T)
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8892
NODES = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "40,41,42,43,44,45,46,47,48,49,50,51").split(",")]
TAG = sys.argv[4] if len(sys.argv) > 4 else "mac"
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
KEYS = {40: "masks", 41: "camera", 42: "gallery", 43: "orchestra", 44: "fly_tower", 45: "shadow_theatre", 46: "mirrors", 47: "lantern", 48: "mirror_stage",
        49: "cold_dome", 50: "burnt_chart", 51: "alignment"}
STAGE = ["s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28"]
H.serve(PORT, [])
MEASURE = """() => { const r = [...document.querySelectorAll('.chasm3d-reward')].find((b) => !b.hidden); if (!r) return null;
  const a = r.querySelector('.rw-map'), b = r.querySelector('.rw-loot'), rel = r.querySelector('.rw-loot > .drw-relics'), g = r.querySelector('.rw-loot > .rw-glyphbox');
  const top = (e) => e ? Math.round(e.getBoundingClientRect().top) : null;
  return { mapTop: top(a), lootTop: top(b), relicTop: top(rel), glyphTop: top(g), sameRow: !!(rel && g && Math.abs(top(rel) - top(g)) < 3) }; }"""
with sync_playwright() as p:
    for node in NODES:
        k = KEYS[node]
        seen = {f"order_{k}_{x}": "seen" for x in ("howto", "cine_intro", "cine_outro", "gesture_seen")}
        if node >= 49:
            done = {49: ("s29",), 50: ("s29", "s30"), 51: ("s29", "s30", "s31")}[node]
            st = T.peak_state(*done, extra=seen); sid = done[-1]
        else:
            sid = STAGE[node - 40]
            st = H.stage_state(*[s for s in STAGE[:node - 39] if s not in ("s20", "s21", "s22")], extra={**seen, **{f"order_sheet_seal_{n}": "true" for n in range(40, 49)}})
        w = H.stage_walk(p, os.path.join(OUT, f"{sid}_{TAG}"), st, PORT, *SIZES[TAG]); w.open(); js = w.js
        js(f"(window.{'PEAK' if node >= 49 else 'STAGE'}_OPENERS)[{node}]()"); w.wait(3500)
        js("document.querySelectorAll('.cine-skip').forEach((b) => b.click())"); w.wait(800)
        js("(() => { const b = [...document.querySelectorAll('.chasm-modal-backdrop button')].find((b) => /see your reward/i.test(b.textContent) && b.getBoundingClientRect().width > 0); if (b) b.click(); })()")
        w.wait(7000); w.shot("reward")
        print(sid, TAG, js(MEASURE), [e for e in w.errors if e.startswith("JS")][:2], flush=True)
        w.b.close()
