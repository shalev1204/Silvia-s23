"""S26 audit: the won hall (revisit) on one view: the chamber camera over a few seconds (the fragment turns on its pedestal),
where the fragment and Hermes fall on screen. Args: OUT [mac|phone] [PORT 8862]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8862
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrors"
seen = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen"}
with sync_playwright() as p:
    vw, vh = SIZES[TAG]
    w = H.stage_walk(p, os.path.join(OUT, TAG), H.stage_state("s23", "s24", "s25", "s26", extra=seen), PORT, vw, vh); w.open()
    stage = w.page.locator("#mirrors3d-stage"); shot = lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png"))
    w.js("window.STAGE_OPENERS[46]()"); w.wait(3500)
    for i in range(4):
        g = w.js(f"(() => {{ const W = {M}.gfx(); const v = new W.T.Vector3(); W.shard.getWorldPosition(v); return {{ shard: {M}.screenOf(v.x, v.y, v.z), rot: +W.shard.rotation.y.toFixed(2), hermes: {M}.screenOf(W.hermes.position.x, 1.0, W.hermes.position.z) }}; }})()")
        print(i, g)
        shot(f"chamber_{i}"); w.wait(1600)
    errs = [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    print("errors:", errs[:5])
    w.b.close()
