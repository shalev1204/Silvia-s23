"""S27 audit: geometry of the stage, the film subtitle, the cinema title and the eye-piece on one view (numbers, no screenshots).
Args: OUT [mac|phone] [PORT]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "phone"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8863
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
P = "order_kaleidoscope_lantern_"
seen = {P + "howto": "seen", P + "cine_intro": "seen", P + "cine_outro": "seen", "order_stage_pause_skipped_47": "true"}
R = """(s) => { const n = document.querySelector(s); if (!n) return null; const b = n.getBoundingClientRect(); const cs = getComputedStyle(n);
  return {x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), ws: cs.whiteSpace, ov: cs.overflow, fs: cs.fontSize}; }"""
with sync_playwright() as p:
    vw, vh = SIZES[TAG]
    w = H.stage_walk(p, os.path.join(OUT, TAG), H.stage_state("s23", "s24", "s25", "s26", extra=seen), PORT, vw, vh); w.open()
    w.js("window.STAGE_OPENERS[47]()"); w.wait(2500)
    q = lambda s: w.page.evaluate(R, s)
    print("stage", q("#lantern3d-stage"), "aspect", w.js("window.__lantern.gfx().camera.aspect"))
    w.js("window.__lantern.film('intro')"); w.wait(1200)
    print("cine title", q("#lantern3d-stage .cine-title"), q("#lantern3d-stage .cine-title strong"), "scrollW", w.js("document.querySelector('#lantern3d-stage .cine-title strong').scrollWidth"))
    print("subtitle", q("#lantern3d-subtitle"), "bars", q("#lantern3d-stage .cine-top"), q("#lantern3d-stage .cine-bottom"))
    w.js("window.__lantern.skipCine()"); w.wait(800)
    w.js("window.__lantern.eyeOpen()"); w.wait(900)
    print("eye", w.js("window.__lantern.eye()"), "toggle", q("#btn-lantern-eye"), "cap", q("#lantern-eye .lantern-eye-cap"), "act", q("#lantern-eye .lantern-eye-act"))
    print("errors", w.errors[:3])
    w.b.close()
