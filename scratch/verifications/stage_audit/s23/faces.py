"""S23: close-ups of the three clockwork musicians (their painted faces). Args: OUT [PORT]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8871
H.serve(PORT, [])
SEEN = {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_cine_close": "seen", "order_orchestra_gesture_seen": "true"}
SHOT = """((x, y, z, tx, ty, tz) => { const W = window.__orchestra.gfx(); const c = W.camera.clone(); c.aspect = 1; c.fov = 30; c.updateProjectionMatrix();
  c.position.set(x, y, z); c.lookAt(tx, ty, tz); const r = W.renderer, s = r.getSize(new W.T.Vector2());
  r.setSize(600, 600, false); r.render(W.scene, c); const url = r.domElement.toDataURL('image/png'); r.setSize(s.x, s.y, false); return url; })"""
import base64
with sync_playwright() as p:
    w = H.stage_walk(p, os.path.join(OUT, "faces"), H.stage_state(extra=SEEN), PORT, 1440, 900)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[43]()"); w.wait(3500)
    js("(() => { const W = window.__orchestra.gfx(); W.renderer.domElement.getContext('webgl2', {preserveDrawingBuffer: true}); })()")
    heads = js("""(() => { const W = window.__orchestra.gfx(); return W.players.map(pl => { const v = new W.T.Vector3(); pl.head.getWorldPosition(v); const d = new W.T.Vector3(0, 0, 1).transformDirection(pl.head.matrixWorld); return [v.x, v.y, v.z, d.x, d.y, d.z]; }); })()""")
    print("heads", heads)
    for i, (x, y, z, dx, dy, dz) in enumerate(heads or []):
        for name, (k, side) in {"front": (0.9, 0), "three_q": (0.9, 0.6), "wide": (2.4, 0.2), "back": (-0.9, 0), "top": (0.35, 0)}.items():
            px, pz = x + dx * k + dz * side * k * -1, z + dz * k + dx * side * k
            url = js("(%s)(%f,%f,%f,%f,%f,%f)" % (SHOT, px, y + 0.05 + (0.4 if name == 'wide' else 0.7 if name == 'top' else 0), pz, x, y - (0.35 if name == 'wide' else 0), z))
            open(os.path.join(w.out, "head%d_%s.png" % (i, name)), "wb").write(base64.b64decode(url.split(",")[1]))
    w.page.screenshot(path=os.path.join(w.out, "scene.png"))
    print("errors", js("(window.__errs||[]).slice(0,5)"))
