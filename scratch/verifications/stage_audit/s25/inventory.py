"""Satchel audit (02-12-2026): with the Stage rooms and the Cold Dome won, open the satchel at a Mac and a phone; every picture
must load, and the Stage ones must be transparent PNGs; photograph the grid and the detail of each Stage object. Args: OUT [PORT]."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8886
H.serve(PORT, [])
IMGS = """[...document.querySelectorAll('#modal-satchel-inventory img')].filter(i => i.getBoundingClientRect().width > 0)
  .map(i => [i.getAttribute('src'), i.complete && i.naturalWidth > 0])"""
fails = []
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        st = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={"order_cold_dome_completed": "true"})
        w = H.stage_walk(p, os.path.join(OUT, tag), st, PORT, vw, vh); w.open(); js = w.js
        js("window.switchMapPath('stage', true)"); w.wait(1200)
        js("document.getElementById('btn-open-inventory').click()"); w.wait(2000); w.shot("grid")
        imgs = js(IMGS)
        bad = [s for s, ok in imgs if not ok]
        old = [s for s, ok in imgs if any(k in s for k in ("mirror_fragment", "lutenist", "plumb", "twin_disc", "feather_twin", "iron_pin", "meridian", "chart_case", "servant_key")) and not s.endswith(".png")]
        print(tag, len(imgs), "pictures; not loaded:", bad, "; Stage ones not png:", old)
        fails += bad + old
        slots = js("[...document.querySelectorAll('#modal-satchel-inventory img')].filter(i => i.getBoundingClientRect().width > 0 && /fragment_6|twin_disc|meridian|chart_case/.test(i.src)).length")
        for key in ("mirror_fragment_6", "twin_disc", "meridian_dial", "chart_case"):
            js(f"(() => {{ const i = [...document.querySelectorAll('#modal-satchel-inventory img')].find(i => i.src.includes('item_{key}') && i.getBoundingClientRect().width < 200); if (i) (i.closest('button,[role=button],.si-slot,li,div') || i).click(); }})()")
            w.wait(900); w.shot("detail_" + key)
        print(tag, "errors", [e for e in w.errors if e.startswith("JS") or "404" in e][:4]); w.b.close()
print("FAILS", fails)
