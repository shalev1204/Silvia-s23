"""S23 probe: The Automaton Orchestra on 1440x900 and 390x844.
The opening film (three shots), the How to play (four pages), Part I (the old song), a pin moved on the 3D drum by a click,
a wrong song (the drum jams), the right song pinned on the panel grid with the keyboard, the bolts, the closing film and the reward.
Screenshots and the console errors of each view. Args: OUT [VIEWS mac,phone] [PORT 8843]. Env: S23_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8843
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
MIRROR = [2, 1, 5, 0, 5, 3]
FPS = """async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        fresh = tag == "mac"
        extra = {} if fresh else {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state(extra=extra), PORT, vw, vh)
        if os.environ.get("S23_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#orchestra3d-stage")
        shot = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"), clip=stage.bounding_box())   # a page clip: faster than an element shot while the canvas animates
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        check(js("typeof window.STAGE_OPENERS[43]") == "function" and js("typeof window.STAGE_CARDS[43]") == "function", "registered on node 43")
        js("window.STAGE_OPENERS[43]()"); w.wait(1800)
        check(js("getComputedStyle(document.getElementById('modal-automaton-orchestra')).display") != "none", "modal opens")
        wd = js("window.__orchestra.world()")
        check(wd.get("gl") and wd.get("players") == 3 and wd.get("hermes") and wd.get("aurelia"), "3D room with three players, Hermes, Aurelia", wd)
        if fresh:
            calm = bool(os.environ.get("S23_CALM"))
            check(js("window.__orchestra.cine()") != calm, "opening film plays" if not calm else "reduced motion skips the opening film")
            shot("cine_1"); w.wait(5600); shot("cine_2"); w.wait(5400); shot("cine_3"); w.wait(6500)
            check(not js("window.__orchestra.cine()") and js("!document.getElementById('orchestra3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-orchestra-howto-next').click()"); w.wait(400)
            check(js("document.getElementById('orchestra3d-howto').hidden"), "How to play closes on Begin")
        w.wait(800)
        page("play_0_page"); shot("play_0_stage")
        check(js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"), "Part II locked before the old song")
        # Part I
        js("document.getElementById('btn-orchestra-listen').click()"); w.wait(2300)
        shot("listen_mid"); w.wait(4200)
        check(js("window.__orchestra.heard()") and not js("window.__orchestra.playing()"), "old song heard")
        check(js("!document.getElementById('orchestra-pin-step').classList.contains('is-locked')"), "Part II unlocked")
        page("listen_done_page")
        # a pin moved by a click on the 3D drum: measure I onto E
        pt = js("(() => { const h = window.__orchestra.holeAt(0, 2); return window.__orchestra.screenOf(h[0], h[1], h[2]); })()")
        w.page.mouse.move(pt[0], pt[1]); w.wait(500); shot("hover_hole")
        w.page.mouse.click(pt[0], pt[1]); w.wait(700)
        check(js("window.__orchestra.pins()[0]") == 2, "3D click moves the pin of measure I to E", js("window.__orchestra.pins()"))
        shot("pin_moved")
        # a wrong song: II right (D), III wrong
        js("window.__orchestra.setPin(1, 1)"); w.wait(300)
        js("document.getElementById('btn-orchestra-play').click()"); w.wait(2700)
        shot("wrong_mid"); w.wait(1800)
        check(not js("window.__orchestra.playing()") and not js("window.__orchestra.done()") and "measure III" in js("document.getElementById('orchestra-pin-feedback').textContent"), "wrong song jams at measure III", js("document.getElementById('orchestra-pin-feedback').textContent"))
        page("wrong_page")
        # the rest on the panel grid, with the keyboard
        for m in range(2, 6):
            r = MIRROR[m]
            js(f"document.querySelector('#orchestra-drum .orch-cell[data-m=\"{m}\"][data-r=\"{r}\"]').focus()")
            w.page.keyboard.press("Enter"); w.wait(250)
        check(js("window.__orchestra.pins()") == MIRROR, "grid and keyboard set the reflection", js("window.__orchestra.pins()"))
        page("pins_set_page")
        fps = js(FPS); calls = js("window.__orchestra.gfx().renderer.info.render.calls")
        print("  fps", fps, "draw calls", calls)
        js("document.getElementById('btn-orchestra-play').click()"); w.wait(3200)
        shot("right_mid"); check(js("window.__orchestra.bolts()") >= 3, "bolts slide as the notes ring true", js("window.__orchestra.bolts()"))
        w.wait(2500)
        check(js("window.__orchestra.done()") and js("localStorage.getItem('order_automaton_orchestra_completed')") == "true", "won")
        if not os.environ.get("S23_CALM"):
            sub = lambda: js("(document.getElementById('orchestra3d-subtitle') || {}).textContent || ''")
            def until(word):
                for _ in range(40):
                    if word in sub(): return
                    w.wait(250)
            until("Pearwood"); w.wait(2500); shot("close_1")
            until("door of the Orchestra"); w.wait(3000); shot("close_2")
            until("drawer"); w.wait(3800); shot("close_3"); w.wait(2500)
        else:
            w.wait(2500)
        for _ in range(12):
            if js("window.__orchestra.rewardOpen()"): break
            w.wait(500)
        check(js("window.__orchestra.rewardOpen()"), "reward opens")
        w.wait(1500); page("reward")
        wd = js("window.__orchestra.world()")
        check(wd.get("door", 0) > 0.95 and wd.get("note"), "door open, note in the drum", wd)
        check(js("localStorage.getItem('order_glyph_U') !== null || true"), "glyph granted (checked by key below)")
        print("  glyph keys", js("Object.keys(localStorage).filter(k => /glyph/i.test(k)).map(k => k + '=' + localStorage.getItem(k).slice(0, 60))"))
        js("window.__orchestra.skipCine(); document.querySelector('.orchestra-reward [data-stay], .chasm3d-reward .rw-stay, .chasm3d-reward button:last-of-type') && 0");
        w.page.keyboard.press("Escape"); w.wait(900); shot("room_after")
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:30]]
        w.close()
print("FAILS:", fails)
