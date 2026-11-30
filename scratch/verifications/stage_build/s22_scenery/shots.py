"""Station 22 scenery pass: screenshots of every camera the Whispering Gallery uses (opening film, the hall, the bells,
the closing scene, the solved room), on 1440x900 and 390x844, plus a frame-time sample and the draw calls.
usage: python3 shots.py <tag> [desktop|mobile|both] [film|play|both]"""
import os, sys, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

TAG = sys.argv[1] if len(sys.argv) > 1 else "before"
WHICH = sys.argv[2] if len(sys.argv) > 2 else "both"
PART = sys.argv[3] if len(sys.argv) > 3 else "both"
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s22_scenery/" + TAG
PORT = 8842


def run(p, vw, vh, name):
    out = os.path.join(OUT, name)
    res = {}
    if PART in ("film", "both"):
        st = H.stage_state(extra={"order_whispering_gallery_completed": None})
        st = {k: v for k, v in st.items() if v is not None}
        st.pop("order_whispering_gallery_focus", None)
        st.pop("order_whispering_gallery_completed", None)
        st["order_stage_pause_skipped_42"] = "true"; st["order_sheet_seal_42"] = "true"
        w = H.stage_walk(p, out, st, PORT, vw, vh)
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
        w.js("window.STAGE_OPENERS[42]()")
        for t, nm in ((3000, "film1"), (5500, "film2"), (5800, "film3")):
            w.wait(t); w.shot(nm)
        w.wait(3000)
        w.js("window.__gallery.skipCine()"); w.wait(800)
        w.js("document.getElementById('btn-gallery-howto-skip') && document.getElementById('btn-gallery-howto-skip').click()"); w.wait(2500)
        w.shot("hall")
        # walk him a little west to see him in the hall
        w.js("window.__gallery.moveTo(-1.5, 0.5)"); w.wait(3500); w.shot("hall_walk")
        # fps sample in the hall
        res["hall"] = w.js("""new Promise(r => { const ts = []; let n = 0; const f = (t) => { ts.push(t); if (++n < 90) requestAnimationFrame(f); else r(ts); }; requestAnimationFrame(f); })
           .then(ts => { const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b); const W = window.__gallery.gfx(); return {med: d[d.length >> 1], p90: d[Math.floor(d.length * 0.9)], calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles, px: W.renderer.getPixelRatio()}; })""")
        # to the pin
        w.js("window.__gallery.moveTo(-3, 0)"); w.wait(2500)
        w.js("window.__gallery.listen()"); w.wait(5000); w.shot("bells")
        w.wait(4000)
        res["bells"] = w.js("(() => { const W = window.__gallery.gfx(); return {calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles}; })()")
        w.js("window.__gallery.mirror.forEach((b, i) => setTimeout(() => window.__gallery.strike(b), i * 150))"); w.wait(1500)
        for t, nm in ((1800, "win_door"), (3000, "win_shard"), (3500, "win_raiders"), (4000, "win_letter")):
            w.wait(t); w.shot(nm)
        w.wait(4500); w.shot("reward")
        w.js("window.__gallery.showReward && 0"); 
        errs = list(w.errors)
        w.close()
        res["errors_film"] = errs
    if PART in ("play", "both"):
        st = H.stage_state(extra={"order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"})
        w = H.stage_walk(p, out, st, PORT, vw, vh)
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
        w.js("window.STAGE_OPENERS[42]()"); w.wait(3500)
        w.js("(() => { const r = document.querySelector('#modal-whispering-gallery .chasm3d-reward'); if (r && !r.hidden) { const b = [...r.querySelectorAll('button')].find(x => /Stay/.test(x.innerText)); if (b) b.click(); } })()"); w.wait(1500)
        w.shot("solved")
        res["solved"] = w.js("(() => { const W = window.__gallery.gfx(); return {calls: W.renderer.info.render.calls, tris: W.renderer.info.render.triangles}; })()")
        res["errors_play"] = list(w.errors)
        w.close()
    print(name, json.dumps(res, indent=1))


with sync_playwright() as p:
    srv = H.serve(PORT, [])
    try:
        if WHICH in ("desktop", "both"):
            run(p, 1440, 900, "desktop")
        if WHICH in ("mobile", "both"):
            run(p, 390, 844, "mobile")
    finally:
        srv.shutdown()
