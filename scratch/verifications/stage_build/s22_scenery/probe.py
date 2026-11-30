"""Station 22 scenery pass: re-runs, by hand, the room half of the smoke's test_whispering_gallery (the 3D hall, the click and the
walk, the keyboard search, the pin, the tune, the wrong tune, the mirror, the door, the reward, the solved reload) on port 8842,
and measures the real draw calls of one frame (renderer.info.autoReset off) and the frame times.
usage: python3 probe.py [desktop|mobile]"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

WHICH = sys.argv[1] if len(sys.argv) > 1 else "desktop"
VW, VH = (1440, 900) if WHICH == "desktop" else (390, 844)
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s22_scenery/probe_" + WHICH
PORT = 8842
fails = []


def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + (("  [" + str(extra)[:160] + "]") if not ok and extra else ""))
    if not ok:
        fails.append(what)


FRAME_JS = """new Promise(r => { const W = window.__gallery.gfx(); const info = W.renderer.info; info.autoReset = false;
  requestAnimationFrame(() => { info.reset(); requestAnimationFrame(() => { const o = {calls: info.render.calls, tris: info.render.triangles,
  geos: info.memory.geometries, texs: info.memory.textures, progs: (info.programs || []).length}; info.autoReset = true; r(o); }); }); })"""
FPS_JS = """new Promise(r => { const ts = []; let n = 0; const f = (t) => { ts.push(t); if (++n < 120) requestAnimationFrame(f); else r(ts); }; requestAnimationFrame(f); })
  .then(ts => { const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b); return {med: +d[d.length >> 1].toFixed(1), p90: +d[Math.floor(d.length * 0.9)].toFixed(1)}; })"""

with sync_playwright() as p:
    srv = H.serve(PORT, [])
    try:
        st = H.stage_state(extra={"order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"})
        st = {k: v for k, v in st.items() if k not in ("order_whispering_gallery_focus", "order_whispering_gallery_completed")}
        st["order_stage_pause_skipped_42"] = "true"; st["order_sheet_seal_42"] = "true"
        w = H.stage_walk(p, OUT, st, PORT, VW, VH)
        js = w.js
        get = lambda k: js("(k => localStorage.getItem(k))('%s')" % k)
        text = lambda i: js("document.getElementById('%s').innerText" % i)
        shown = lambda i: js("getComputedStyle(document.getElementById('%s')).display" % i) != "none"
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
        js("window.STAGE_OPENERS[42]()"); w.wait(4000)
        js("document.getElementById('btn-gallery-howto-skip') && document.getElementById('btn-gallery-howto-skip').click()"); w.wait(1500)

        check(js("window.__gallery.pos()") == [0, -3.5] and not shown("gallery-bells-card") and "No whisper reaches here" in text("gallery-heard"),
              "the gallery opens with Hermes at the door, hearing nothing, and no bells yet", js("window.__gallery.pos()"))
        check(js("document.querySelectorAll('#gallery-plan .gallery-column').length") == 17, "the plan draws the seventeen columns")
        print("  hall frame:", json.dumps(js(FRAME_JS)), "fps:", json.dumps(js(FPS_JS)))
        w3 = js("window.__gallery.world()")
        check(w3.get("gl") and w3.get("plate") is False and w3.get("raiders") == 2, "a 3D hall with two raiders and no plate showing", w3)
        pt = js("window.__gallery.screenOf(-1.15, 0, 1.15)")
        w.page.mouse.click(pt[0], pt[1]); w.wait(300)
        check(js("window.__gallery.pos()") == [-1, -1], "a click on the floor sends Hermes there", js("window.__gallery.pos()"))
        walked = False
        for _ in range(60):
            h = js("window.__gallery.world()").get("hermes") or [0, 0]
            if abs(h[0] + 1.15) < 0.05 and abs(h[1] - 1.15) < 0.05:
                walked = True; break
            w.wait(250)
        check(walked, "Hermes walks across the hall to the click", js("window.__gallery.world()").get("hermes"))
        js("window.__gallery.moveTo(0, -3.5)"); w.wait(600)
        w.page.focus("#gallery-plan")
        for _ in range(7):
            w.page.keyboard.press("ArrowUp")
        check(js("window.__gallery.pos()") == [0, 0] and js("window.__gallery.clarity()") == 0, "seven steps north: the middle, still silent")
        for _ in range(4):
            w.page.keyboard.press("ArrowLeft")
        w.page.keyboard.press("ArrowUp"); w.page.keyboard.press("ArrowLeft")
        check(js("window.__gallery.pos()") == [-2.5, 0.5] and 0 < js("window.__gallery.clarity()") < 1, "very close: a murmur")
        check(js("window.__gallery.moveTo(3, 0)") is False, "Hermes will not walk into the raiders")
        w.page.focus("#gallery-plan")
        w.page.keyboard.press("ArrowDown"); w.page.keyboard.press("ArrowLeft")
        check(js("window.__gallery.pos()") == [-3, 0] and "Clear as a bell" in text("gallery-heard"), "three varas west: clear as a bell")
        w.page.keyboard.press("Enter"); w.wait(400)
        check(js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") == "true" and shown("gallery-bells-card")
              and js("window.__gallery.world()").get("plate") is True, "at the west pin: the plate shows and the bells appear")
        w.wait(1600)
        for _ in range(40):
            if not js("window.__gallery.playing()"):
                break
            w.wait(250)
        check(not js("window.__gallery.playing()") and js("document.querySelectorAll('#gallery-bells .gallery-bell').length") == 5, "the tune has played: five bells wait")
        print("  bells frame:", json.dumps(js(FRAME_JS)), "fps:", json.dumps(js(FPS_JS)))
        js("window.__gallery.tune.forEach(b => window.__gallery.strike(b))"); w.wait(300)
        check("Note for note" in text("gallery-echo-feedback") and get("order_whispering_gallery_completed") is None, "note for note stays shut")
        js("[0, 0, 0, 0, 0, 0].forEach(b => window.__gallery.strike(b))"); w.wait(300)
        check("stays shut" in text("gallery-echo-feedback"), "a wrong tune is refused")
        w.wait(800)
        for b in js("window.__gallery.mirror"):
            w.page.click("#gallery-bells .gallery-bell:nth-child(%d)" % (b + 1)); w.wait(150)
        w.wait(900)
        check(get("order_whispering_gallery_completed") == "true" and shown("gallery-victory") and "niche is open" in text("gallery3d-status"), "the mirror opens the niche")
        opened = 0
        for _ in range(30):
            opened = js("window.__gallery.world()").get("door") or 0
            if opened > 0.9:
                break
            w.wait(200)
        check(opened > 0.9, "the little door swings open", opened)
        for _ in range(40):
            if js("window.__gallery.rewardOpen()"):
                break
            w.wait(500)
        check(js("window.__gallery.rewardOpen()"), "the reward rises by itself")
        w.shot("reward")
        # the solved room on a reload: the muted bells glow, the hall still draws
        w.page.reload(wait_until="load"); w.wait(3500)
        js("window.STAGE_OPENERS[42]()"); w.wait(4000)
        js("(() => { const r = document.querySelector('#modal-whispering-gallery .chasm3d-reward'); if (r && !r.hidden) { const b = [...r.querySelectorAll('button')].find(x => /Stay/.test(x.innerText)); if (b) b.click(); } })()"); w.wait(1500)
        w3 = js("window.__gallery.world()")
        check(w3.get("gl") and (w3.get("door") or 0) > 0.9, "reloaded solved: the hall draws with the niche open", w3)
        print("  solved frame:", json.dumps(js(FRAME_JS)))
        w.shot("solved")
        print("  errors:", json.dumps(w.errors))
        if w.errors:
            fails.append("page errors")
        w.close()
    finally:
        srv.shutdown()
print("RESULT:", "PASS" if not fails else "FAIL " + json.dumps(fails))
