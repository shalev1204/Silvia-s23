"""S24 probe: The Fly Tower on 1440x900 and 390x844.
The opening film (three shots), the How to play (four pages), Part I (the clinometer: a wrong settle, a drag on the 3D wheel,
the right settle), a cut and a relock, a curtain that falls and is hauled back, the chief and the raiders' survey,
the mode without the clock, Part II (a drag from the pile, an overload, the right load), the closing film and the reward.
Screenshots and the console errors of each view. Args: OUT [VIEWS mac,phone] [PORT 8844]. Env: S24_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8844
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
        extra = {"order_inventory_relics": json.dumps(["raiders_survey"])}
        if not fresh: extra.update({"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", extra=extra), PORT, vw, vh)
        if os.environ.get("S24_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#fly3d-stage")
        def shot(name):
            try: stage.screenshot(path=os.path.join(w.out, name + ".png"), timeout=15000)
            except Exception as e: print("  (no stage shot", name, str(e)[:60] + ")")
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        st = lambda: js("window.__flytower.state()")
        check(js("typeof window.STAGE_OPENERS[44]") == "function" and js("typeof window.STAGE_CARDS[44]") == "function", "registered on node 44")
        js("window.STAGE_OPENERS[44]()"); w.wait(2000)
        check(js("getComputedStyle(document.getElementById('modal-fly-tower').display") if False else js("getComputedStyle(document.getElementById('modal-fly-tower')).display") != "none", "modal opens")
        wd = js("window.__flytower.world()")
        check(wd.get("gl") and wd.get("raiders") == 3 and wd.get("hermes") and wd.get("aurelia"), "3D stage with three raiders, Hermes, Aurelia", wd)
        if fresh:
            check(js("window.__flytower.cine()"), "opening film plays")
            w.wait(1500); shot("cine_1"); w.wait(5500); shot("cine_2"); w.wait(5500); shot("cine_3"); w.wait(6000)
            check(not js("window.__flytower.cine()") and js("!document.getElementById('fly3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-fly-howto-next').click()"); w.wait(450)
            check(js("document.getElementById('fly3d-howto').hidden"), "How to play closes on Begin")
        w.wait(1200)
        page("play_0_page"); shot("play_0_stage")
        s = st()
        check(not s["started"] and s["lines"] == 6 and s["part"] == "level", "clock waits for the first turn", s)
        check(js("document.getElementById('fly-weigh-card').classList.contains('is-locked')"), "Part II locked while the brake is on")
        # a weight before the brake: refused
        js("window.__flytower.add('s')"); w.wait(200)
        check(st()["sum"] == 0 and "brake" in js("document.getElementById('fly-level-feedback').textContent"), "no weight with the brake on")
        # drag on the 3D wheel: a quarter turn clockwise
        c = js("(() => { const a = window.__flytower.wheelAt(); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
        e = js("(() => { const a = window.__flytower.wheelAt(); return window.__flytower.screenOf(a[0] + 0.42, a[1], a[2]); })()")
        R = max(8, 0.7 * ((e[0] - c[0]) ** 2 + (e[1] - c[1]) ** 2) ** 0.5)
        print("  wheel on screen at", c, "radius", round(R / 0.7))
        w.page.mouse.move(c[0], c[1] - R); w.wait(400); shot("hover_wheel")
        w.page.mouse.down()
        import math
        for k in range(1, 13):
            a = -math.pi / 2 + k * math.pi / 24
            w.page.mouse.move(c[0] + R * math.cos(a), c[1] + R * math.sin(a)); w.wait(40)
        w.page.mouse.up(); w.wait(300)
        s = st()
        check(s["started"] and s["rest"] != 64, "drag on the 3D wheel turns it and starts the clock", s)
        print("  rest after drag:", s["rest"])
        # a wrong settle near the mark: 44
        js("window.__flytower.level(44)"); w.wait(500); shot("swinging")
        js("window.__flytower.advance(5)"); w.wait(400)
        s = st()
        check(not s["brakeOff"] and "44" in js("document.getElementById('fly-level-feedback').textContent"), "a still bob on 44 holds the brake", s)
        page("wrong_settle_page"); shot("wrong_settle_stage")
        check(js("Number(localStorage.getItem('order_hint_s24-level_fails') || 0)") >= 1, "a near miss counts a fail on the ladder")
        # the buttons (keyboard on the stage): back to 38
        js("window.__flytower.calm(true)")   # the knives wait while the probe settles the bob (the real clock is tested below)
        js("window.__flytower.level(44)"); js("document.getElementById('fly3d-stage').focus()")
        for _ in range(6): w.page.keyboard.press("ArrowLeft"); w.wait(60)
        check(st()["rest"] == 38, "arrow keys turn the wheel", st())
        w.wait(600); shot("settling")
        js("window.__flytower.advance(3.5)"); w.wait(700)
        s = st()
        check(s["brakeOff"] and s["part"] == "weigh", "a still bob on 38 lifts the brake", s)
        check(not js("document.getElementById('fly-weigh-card').classList.contains('is-locked')"), "Part II unlocked")
        w.wait(2600); page("brake_off_page"); shot("brake_off_stage")
        # a cut jolts the bob off the mark: the brake comes back
        js("window.__flytower.calm(false); window.__flytower.cutNow()"); w.wait(250); shot("cut_moment"); w.wait(1500)
        s = st()
        check(s["lines"] <= 5 and not s["brakeOff"], "a cut drops the curtain and the jolt relocks the brake", s)
        page("relock_page")
        js("window.__flytower.level(38)"); js("window.__flytower.advance(4)")
        check(st()["brakeOff"], "level again after the jolt", st())
        # the chief: the button shows, the satchel tray, the right relic
        js("window.__flytower.advance(0.1)")
        check(js("!document.getElementById('btn-fly-chief').hidden"), "chief button shows when she holds the survey")
        js("document.getElementById('btn-fly-chief').click()"); w.wait(900); page("chief_tray")
        ok = js("(() => { const b = [...document.querySelectorAll('.relic-tray [data-relic]')].find(x => x.getAttribute('data-relic') === 'raiders_survey'); if (b) { b.click(); return true; } return false; })()")
        w.wait(900)
        if not js("window.__flytower.state().chief"):
            print("  tray button not found by selector; listing tray buttons:", js("[...document.querySelectorAll('button')].filter(b => b.offsetParent && /survey|map|raider/i.test(b.textContent + (b.getAttribute('aria-label')||''))).map(b => b.className + ' :: ' + b.textContent.slice(0,60))"))
        check(js("window.__flytower.state().chief"), "showing the survey slows the knives", ok)
        w.wait(1500); page("chief_shown")
        # from here on, the mode without the clock keeps the knives still while the probe takes its time
        js("document.getElementById('btn-fly-calm').click()"); w.wait(300)
        check(st()["calm"] and "No clock" in js("document.getElementById('fly-clock-text').textContent"), "the mode without the clock")
        s0 = st()["lines"]; js("window.__flytower.advance(40)")
        check(st()["lines"] == s0, "no cut without the clock", st())
        if not st()["brakeOff"]: js("window.__flytower.level(38)"); js("window.__flytower.advance(4)")
        page("calm_page")
        # Part II: drag a sandbag from the pile into the cradle
        w.wait(1500)
        sp = js("(() => { const a = window.__flytower.weightAt('s'); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
        cp = js("(() => { const a = window.__flytower.cradleAt(); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
        w.page.mouse.move(sp[0], sp[1]); w.wait(400); shot("hover_sack")
        w.page.mouse.down()
        for k in range(1, 11):
            w.page.mouse.move(sp[0] + (cp[0] - sp[0]) * k / 10, sp[1] + (cp[1] - sp[1]) * k / 10); w.wait(50)
        shot("drag_sack")
        w.page.mouse.up(); w.wait(900)
        check(st()["load"] == ["s"], "a sandbag dragged into the cradle", st())
        print("  DEBUG after drag:", js("document.getElementById('fly-weigh-feedback').textContent"), "| level fb:", js("document.getElementById('fly-level-feedback').textContent"), "| sp", sp, "cp", cp)
        js("document.getElementById('btn-fly-sack').click()"); w.wait(500); print("  DEBUG sack click:", st()["load"], js("document.getElementById('fly-weigh-feedback').textContent"))
        js("window.__flytower.take && window.__flytower.take()"); w.wait(300)
        # overload: 3 ingots + the sack = 18
        for _ in range(3): js("document.getElementById('btn-fly-ingot').click()"); w.wait(350)
        w.wait(900)
        s = st()
        check(s["sum"] == 18 and not s["done"] and "Too heavy" in js("document.getElementById('fly-weigh-feedback').textContent"), "overload groans", s)
        page("over_page"); shot("over_stage")
        # take two ingots out (chip clicks), then two sacks: 3+5+3+3 = 14
        js("document.querySelectorAll('#fly-load .fly-chip.is-ingot')[0].click()"); w.wait(350)
        js("document.querySelectorAll('#fly-load .fly-chip.is-ingot')[0].click()"); w.wait(350)
        check(st()["sum"] == 8, "chips take weights out", st())
        js("document.getElementById('btn-fly-sack').click()"); w.wait(500)
        page("almost_page")
        fps = js(FPS); calls = js("window.__flytower.gfx().renderer.info.render.calls")
        print("  fps", fps, "draw calls", calls)
        js("document.getElementById('btn-fly-sack').click()"); w.wait(900)
        check(js("window.__flytower.state().done") and js("localStorage.getItem('order_fly_tower_completed')") == "true", "won with 3 sandbags and 1 ingot")
        if not os.environ.get("S24_CALM"):
            w.wait(2000); shot("rise_1"); w.wait(3000); shot("rise_2"); w.wait(2600)
            for i in range(4):
                shot(f"close_{i + 1}"); w.wait(4800 if i < 3 else 3000)
        else:
            w.wait(2500)
        for _ in range(16):
            if js("window.__flytower.rewardOpen()"): break
            w.wait(500)
        check(js("window.__flytower.rewardOpen()"), "reward opens")
        w.wait(3200); page("reward")
        wd = js("window.__flytower.world()")
        check(wd.get("curtain", 0) > 5.5 and wd.get("raiders") == 0, "curtain up, the raiders gone", wd)
        print("  glyph keys", js("Object.keys(localStorage).filter(k => /glyph/i.test(k)).map(k => k + '=' + localStorage.getItem(k).slice(0, 80))"))
        print("  relics", js("localStorage.getItem('order_inventory_relics')"))
        w.page.keyboard.press("Escape"); w.wait(900); shot("room_after"); page("room_after_page")
        if fresh:
            # the mode without the clock, and a curtain that falls, on a second visit (a fresh attempt of a won room is not possible: reset)
            js("localStorage.removeItem('order_fly_tower_completed')")
            w.page.keyboard.press("Escape"); w.wait(600)
            js("window.STAGE_OPENERS[44]()"); w.wait(1800)
            js("window.__flytower.calm(false)"); js("window.__flytower.turn(1)"); js("window.__flytower.advance(0.2)")
            for i in range(6):
                js("window.__flytower.cutNow()"); w.wait(150)
            w.wait(1200); s = st()
            check(s["slam"] and s["lines"] == 0, "six cuts slam the curtain", s)
            shot("slam"); js("window.__flytower.advance(5.2)"); w.wait(1500)
            s = st()
            check(not s["slam"] and s["lines"] == 6 and s["rest"] == 64, "the Ashes haul it back up", s)
            check(js("Number(localStorage.getItem('order_fly_tower_falls'))") >= 1, "the fall is counted")
            shot("hauled_back"); page("hauled_back_page")
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:30]]
        w.close()
print("FAILS:", fails)
