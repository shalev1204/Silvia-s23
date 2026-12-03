"""S25 helper (03-12-2026): try camera framings of the won room without editing the room. Freezes the frame loop, sets each
candidate camera (p, l) and screenshots the stage. Args: OUT VIEW(mac|phone) PORT 'px,py,pz,lx,ly,lz;...'"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT, VIEW, PORT, CANDS = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
H.serve(PORT, [])
vw, vh = {"mac": (1440, 900), "phone": (390, 844)}[VIEW]
st = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_radio_quiet": "true",
      "order_shadow_theatre_completed": "true", "order_shadow_theatre_set": "true", "order_shadow_theatre_scenes": "3"}
with sync_playwright() as p:
    w = H.stage_walk(p, os.path.join(OUT, VIEW), H.stage_state("s23", "s24", extra=st), PORT, vw, vh)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[45]()"); w.wait(3500)
    print(js("""(() => { const W = window.__shadow.gfx(); W.scene.updateMatrixWorld(); const v = W.disc.getWorldPosition(new W.T.Vector3());
      const b = new W.T.Box3().setFromObject(W.aurelia); return { disc: [v.x, v.y, v.z].map((a) => +a.toFixed(2)), aur: [b.min.toArray(), b.max.toArray()].map((a) => a.map((x) => +x.toFixed(2))) }; })()"""))
    js("window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0"); w.wait(300)
    for i, c in enumerate(CANDS.split(";")):
        v = [float(x) for x in c.split(",")]
        js(f"""(() => {{ const W = window.__shadow.gfx(); W.camera.position.set({v[0]},{v[1]},{v[2]}); W.camera.lookAt({v[3]},{v[4]},{v[5]}); W.camera.updateMatrixWorld();
          for (let k = 0; k < 3; k++) {{ if (W.fx) W.fx.render(W.scene, W.camera, 0.016); else W.renderer.render(W.scene, W.camera); }} }})()""")
        w.wait(200)
        w.page.locator("#shadow3d-stage").screenshot(path=os.path.join(w.out, f"cand_{i}.png"))
    w.close()
