"""Where the draw calls of the dark room go: one frame counted whole, then with parts of the scene hidden. Args: [PORT 8841]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8841
H.serve(PORT, [])
COUNT = """(hide) => { const G = window.__camera.gfx(), r = G.renderer; const hidden = [];
  G.scene.children.forEach((o) => { if (hide(o)) { hidden.push(o); o.visible = false; } });
  r.info.autoReset = false; r.info.reset(); window.__camera.frames(1); const c = r.info.render.calls; r.info.autoReset = true;
  hidden.forEach((o) => { o.visible = true; }); return c; }"""
with sync_playwright() as p:
    st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"}); st.pop("order_camera_obscura_completed", None)
    w = H.stage_walk(p, "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s21_scenery/calls", st, PORT)
    w.open(); w.js("window.STAGE_OPENERS[41]()"); w.wait(3000)
    for name, fn in [("all", "() => false"), ("no figures", "(o) => o === window.__camera.gfx().hermes || o === window.__camera.gfx().aurelia || o === window.__camera.gfx().speaker"),
                     ("nothing", "(o) => true")]:
        print(name, w.js("(" + COUNT + ")(" + fn + ")"))
    print("scene children:", w.js("(() => { const t = {}; window.__camera.gfx().scene.children.forEach((o) => { const k = o.type; t[k] = (t[k] || 0) + 1; }); return t; })()"))
    print("meshes in scene:", w.js("(() => { let n = 0; window.__camera.gfx().scene.traverse((o) => { if (o.isMesh && o.visible) n++; }); return n; })()"))
    print("errors", w.errors[:3]); w.close()
