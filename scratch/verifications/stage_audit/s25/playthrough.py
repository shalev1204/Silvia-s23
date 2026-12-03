"""S25 audit probe (02-12-2026, the integrated room, no modal.html injected): The Shadow Theatre on 1440x900 and 390x844.
The opening film (three shots), the How to play (four pages), Part I (a bell rung too soon, a fallen figure stood up and a lamp lit by
clicks in the 3D theatre, the rest by the keyboard and the panel), the three scenes of the play (a shadow picked on the linen, the
letters gathering and burning), a wrong word, ALWAYS, the closing film and the reward.
Screenshots and the console errors of each view. Args: OUT [VIEWS mac,phone] [PORT 8845]. Env: S25_CALM=1 (reduced motion)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8845
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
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
        extra = {"order_sheet_seal_45": "true"}
        if not fresh: extra.update({"order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", extra=extra), PORT, vw, vh)
        if os.environ.get("S25_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#shadow3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        S = lambda: js("window.__shadow.state()")
        check(js("typeof window.STAGE_OPENERS[45]") == "function" and js("typeof window.STAGE_CARDS[45]") == "function", "registered on node 45")
        card = js("window.STAGE_CARDS[45]()")
        check(card.get("title", "").startswith("The Shadow Theatre"), "map card", card.get("title"))
        js("window.STAGE_OPENERS[45]()"); w.wait(1800)
        check(js("getComputedStyle(document.getElementById('modal-shadow-theatre')).display") != "none", "modal opens")
        wd = js("window.__shadow.world()")
        check(wd.get("gl") and wd.get("figures") == 3 and wd.get("lamps") == 3 and wd.get("hermes") and wd.get("aurelia"), "3D theatre with three figures, three lamps, Hermes, Aurelia", wd)
        if fresh:
            if os.environ.get("S25_CALM"): check(not js("window.__shadow.cine()"), "with reduced motion the opening film is skipped (by design)")
            else: check(js("window.__shadow.cine()"), "opening film plays")
            w.wait(1200); shot("cine_1"); w.wait(5400); shot("cine_2"); w.wait(5500); shot("cine_3"); w.wait(5200)
            for _ in range(10):
                if not js("window.__shadow.cine()"): break
                w.wait(500)
            check(not js("window.__shadow.cine()") and js("!document.getElementById('shadow3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-shadow-howto-next').click()"); w.wait(400)
            check(js("document.getElementById('shadow3d-howto').hidden"), "How to play closes on Begin")
        w.wait(1200)
        page("set_0_page"); shot("set_0_stage")
        check(js("document.getElementById('shadow-play-game').classList.contains('is-locked')"), "Part II locked before the stage is set")
        # a bell rung too soon
        js("document.getElementById('btn-shadow-check').click()"); w.wait(500)
        fb = js("document.getElementById('shadow-set-feedback').textContent")
        check("does not stir" in fb, "ringing too soon says what is wrong", fb)
        # a fallen figure stood up by a click on it in the theatre (the moon)
        pt = js("(() => { const p = window.__shadow.posOf('moon'); return window.__shadow.screenOf(p[0], p[1], p[2]); })()")
        w.page.mouse.move(pt[0], pt[1]); w.wait(400)
        w.page.mouse.click(pt[0], pt[1]); w.wait(900)
        st = S()
        check(st["sel"] == "moon" and st["stage"]["moon"]["up"], "a click on the fallen moon stands it up", st)
        # a lamp chosen and lit by two clicks
        pt = js("(() => { const p = window.__shadow.posOf('lamp1'); return window.__shadow.screenOf(p[0], p[1], p[2]); })()")
        w.page.mouse.move(pt[0], pt[1]); w.wait(400); shot("hover_lamp")
        w.page.mouse.click(pt[0], pt[1]); w.wait(300); w.page.mouse.click(pt[0], pt[1]); w.wait(900)
        st = S()
        check(st["sel"] == "lamp1" and st["stage"]["lamps"][1]["lit"], "two clicks on the middle lamp choose and light it", st)
        shot("lamp_lit")
        # the lamps along the rail: the keyboard on the stage (1 = left lamp, arrows, Enter)
        js("document.getElementById('shadow3d-stage').focus()")
        w.page.keyboard.press("1"); w.wait(150)
        for _ in range(3): w.page.keyboard.press("ArrowLeft"); w.wait(200)
        w.page.keyboard.press("Enter"); w.wait(200)
        w.page.keyboard.press("2"); w.wait(150)
        for _ in range(2): w.page.keyboard.press("ArrowLeft"); w.wait(200)
        w.page.keyboard.press("3"); w.wait(150)
        w.page.keyboard.press("ArrowLeft"); w.wait(200)
        w.page.keyboard.press("Enter"); w.wait(300)
        st = S()
        check([l["h"] for l in st["stage"]["lamps"]] == [1, 3, 5] and all(l["lit"] for l in st["stage"]["lamps"]), "keyboard hangs and lights the lamps on II, IV, VI", st["stage"]["lamps"])
        # the moon to the left by the panel pad; the tower by the keyboard; the stranger by the chip
        js("document.querySelector('#shadow-chips [data-id=\"moon\"]').click()"); w.wait(150)
        for _ in range(6): js("document.getElementById('btn-shadow-left').click()"); w.wait(120)
        page("set_mid_page")
        js("document.getElementById('shadow3d-stage').focus()")
        w.page.keyboard.press("5"); w.wait(300)
        for _ in range(4): w.page.keyboard.press("ArrowRight"); w.wait(200)
        shot("set_almost")
        js("document.querySelector('#shadow-chips [data-id=\"mask\"]').click()"); w.wait(2600)
        st = S()
        check(st["set"], "the stage is set: the linen comes down", st)
        check(js("!document.getElementById('shadow-play-game').classList.contains('is-locked')"), "Part II unlocked")
        shot("linen_falling"); w.wait(2000)
        shot("hall_0"); page("hall_0_page")
        # Scene I · the Tower Alone: one flame on hook I, the tower on mark IV, the stranger in the wings, the moon over the tower
        sh = "window.__shadow"
        js(f"{sh}.moveTo('lamp0', 0); {sh}.light(1, false); {sh}.light(2, false); {sh}.moveTo('mask', 14)"); w.wait(900)
        js(f"{sh}.moveTo('moon', 3); {sh}.level(4)"); w.wait(300); js(f"{sh}.level(4)"); w.wait(1500)
        sc = js(f"{sh}.scene()")
        check(sc and sc["lines"] == [True, True, True, False] and sc["c"] > 0.6, "scene I: three lines set, the moon one notch off", sc)
        shot("scene1_near")
        # the moon's shadow picked on the linen and moved by drag (one notch right)
        pt = js(f"(() => {{ const s = {sh}.shadowOf('moon', 0); return {sh}.screenOf(s[0], s[1], 0); }})()")
        w.page.mouse.move(pt[0], pt[1]); w.wait(500)
        check(js(f"{sh}.hover()") == "moon", "the pointer finds the moon's shadow on the linen", js(f"{sh}.hover()"))
        shot("scene1_hover")
        # drag by the distance one notch moves its shadow (0.3 m x 2.5 on the linen)
        q = js(f"(() => {{ const s = {sh}.shadowOf('moon', 0); return {sh}.screenOf(s[0] + 0.75, s[1], 0); }})()")
        w.page.mouse.down(); w.page.mouse.move((pt[0] + q[0]) / 2, pt[1], steps=4); w.page.mouse.move(q[0], q[1], steps=6); w.page.mouse.up(); w.wait(1500)
        st = S()
        check(st["scenes"] >= 1, "dragging the moon's shadow plays scene I", st)
        shot("scene1_burn"); w.wait(3600)
        page("scene1_page")
        # Scene II · the Stranger
        js(f"{sh}.moveTo('lamp2', 6); {sh}.light(2, true); {sh}.light(0, false); {sh}.moveTo('tower', 5); {sh}.moveTo('mask', 6); {sh}.moveTo('moon', 9)"); w.wait(600)
        js(f"{sh}.level(3)"); w.wait(250); js(f"{sh}.level(2)"); w.wait(1200)
        check(S()["scenes"] == 2, "scene II played", S())
        w.wait(300); shot("scene2_burn"); w.wait(3600); shot("scene3_start")
        # the prompter's bell in scene III before it is set
        js(f"{sh}.light(1, true); {sh}.light(2, false)"); w.wait(300)
        js("document.getElementById('btn-shadow-prompt').click()"); w.wait(400)
        fb = js("document.getElementById('shadow-play-feedback').textContent")
        check("tower" in fb, "the prompter's bell names the line that is not right", fb)
        js(f"{sh}.moveTo('mask', 14); {sh}.moveTo('tower', 11)"); w.wait(300)
        js(f"{sh}.view('back')"); w.wait(1800); shot("behind_linen"); page("behind_linen_page")
        js(f"{sh}.view('front')"); w.wait(200)
        js(f"{sh}.level(1)"); w.wait(250); js(f"{sh}.level(0)"); w.wait(1200)
        check(S()["scenes"] == 3, "scene III played", S())
        w.wait(300); shot("scene3_burn"); w.wait(3600)
        page("word_page")
        # the word
        js("document.getElementById('shadow-word-input').value = 'SALWAY'; document.getElementById('btn-shadow-speak').click()"); w.wait(500)
        fb = js("document.getElementById('shadow-word-feedback').textContent")
        check("order" in fb and not S()["done"], "a word in the wrong order is refused", fb)
        fps = js(FPS); calls = js("window.__shadow.gfx().renderer.info.render.calls")
        print("  fps", fps, "draw calls", calls)
        js("document.getElementById('shadow-word-input').value = 'always'"); w.page.locator("#shadow-word-input").press("Enter"); w.wait(600)
        check(S()["done"] and js("localStorage.getItem('order_shadow_theatre_completed')") == "true", "won with ALWAYS")
        if not os.environ.get("S25_CALM"):
            sub = lambda: js("(document.getElementById('shadow3d-subtitle') || {}).textContent || ''")
            def until(word):
                for _ in range(40):
                    if word in sub(): return
                    w.wait(250)
            until("turns once"); w.wait(3200); shot("close_1")
            until("Fragment VI"); w.wait(3000); shot("close_2")
            until("six letters burn"); w.wait(3500); shot("close_3"); w.wait(2500)
        else:
            w.wait(2500)
        for _ in range(14):
            if js("window.__shadow.rewardOpen()"): break
            w.wait(500)
        check(js("window.__shadow.rewardOpen()"), "reward opens")
        w.wait(1500); page("reward")
        wd = js("window.__shadow.world()")
        check(wd.get("lid", 0) > 1 and wd.get("shard"), "lid open, Fragment VI risen", wd)
        print("  glyph keys", js("Object.keys(localStorage).filter(k => /glyph/i.test(k)).map(k => k + '=' + localStorage.getItem(k).slice(0, 60))"))
        w.page.keyboard.press("Escape"); w.wait(900); shot("room_after"); page("room_after_page")
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:30]]
        w.close()
print("FAILS:", fails)
