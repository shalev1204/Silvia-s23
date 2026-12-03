"""S28 audit helper (03-12-2026): which way Hermes and Aurelia face for a given yaw. Renders the won room from behind them
(the camera of the last shot of the closing film) with their yaw as built, and turned to look at the glass. Args: OUT [PORT 8864]."""
import base64, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8864
H.serve(PORT, [])
K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
SNAP = """(yaw) => { const W = window.__mirrorstage.gfx(); const T = W.T;
  if (yaw !== null) { W.hermes.rotation.y = Math.atan2(-1.95 * yaw, 2.75 * yaw) ; W.aurelia.rotation.y = Math.atan2(1.95 * yaw, 2.85 * yaw); }
  W.camera.clearViewOffset(); W.camera.position.set(0, 1.9, 7.2); W.camera.lookAt(0, 2.4, 0); W.camera.updateMatrixWorld();
  W.renderer.render(W.scene, W.camera); return W.renderer.domElement.toDataURL('image/png'); }"""
with sync_playwright() as p:
    st = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={K + "howto": "seen", K + "cine_intro": "seen", "order_inventory_relics": RELICS})
    w = H.stage_walk(p, os.path.join(OUT, "facing"), st, PORT, 1440, 900); w.open()
    w.js("window.STAGE_OPENERS[48]()"); w.wait(2500)
    w.js("cancelAnimationFrame(0); window.__stop = true")
    for name, yaw in (("as_built", None), ("plus", 1), ("minus", -1)):
        d = w.page.evaluate(SNAP, yaw)
        open(os.path.join(w.out, name + ".png"), "wb").write(base64.b64decode(d.split(",")[1]))
        print(name, w.js("[window.__mirrorstage.gfx().hermes.rotation.y, window.__mirrorstage.gfx().aurelia.rotation.y]"))
    w.close()
