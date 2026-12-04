"""S27 audit playthrough (03-12-2026, the integrated room; from stage_build/s27/probe.py): The Kaleidoscope Lantern on 1440x900 (mac) and 390x844 (phone).
mac: the opening film (three shots), the How to play (four pages), Part I (a wrong rock, three right rocks, the pin clicked in 3D,
the whirl), Part II (two wrong arches, the compass from the satchel, the north arch with the keyboard), Part III (a track clicked
on the 3D dial, the prisms on the panel, the spectacles through the relic tray, a wrong word, NORTH), the closing film, the reward.
phone: films and how-to seen; the Lutenist's Key through the tray, an arch clicked on the plan, NORTH spoken before the rays are set.
Args: OUT [VIEWS mac,phone] [PORT 8847]. Env: S27_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8847
CALM = bool(os.environ.get("S27_CALM"))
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
        fresh = tag == "mac" and not CALM
        base = H.stage_state("s23", "s24", "s25", "s26")
        relics = json.loads(base.get("order_inventory_relics") or "[]")
        for r in ("servant_spectacles", "lutenist_key"):
            if r not in relics: relics.append(r)
        extra = {"order_inventory_relics": json.dumps(relics), "order_stage_pause_skipped_47": "true"}
        if not fresh: extra.update({"order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_intro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "")), H.stage_state("s23", "s24", "s25", "s26", extra=extra), PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        L = "window.__lantern"
        stage = w.page.locator("#lantern3d-stage")
        def shot(name): w.n += 1; stage.screenshot(path=os.path.join(w.out, f"{w.n:02d}_{name}.png"))
        def page(name): w.shot(name)
        def st(): return js(L + ".state()")
        def until(cond, ms=15000):
            for _ in range(ms // 300):
                if cond(st()): return True
                w.wait(300)
            return False
        def click3d(pt):
            xy = js(f"{L}.screenOf({pt[0]}, {pt[1]}, {pt[2]})"); w.page.mouse.move(xy[0], xy[1]); w.wait(250); w.page.mouse.click(xy[0], xy[1])
        check(js("typeof window.STAGE_OPENERS[47]") == "function" and js("typeof window.STAGE_CARDS[47]") == "function", "registered on node 47")
        card = js("window.STAGE_CARDS[47]()")
        check(card.get("title", "").startswith("The Kaleidoscope Lantern"), "card", card.get("title"))
        js("window.STAGE_OPENERS[47]()"); w.wait(1800)
        check(js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none", "modal opens")
        wd = js(L + ".world()")
        check(wd.get("gl") and wd.get("hermes") and wd.get("aurelia"), "3D gallery with Hermes and Aurelia", wd)
        if fresh:
            check(js(L + ".cine()"), "opening film plays")
            w.wait(2500); shot("cine_1"); w.wait(4500); shot("cine_2"); w.wait(5800); shot("cine_3"); w.wait(5000)
            for _ in range(10):
                if not js(L + ".cine()"): break
                w.wait(800)
            check(not js(L + ".cine()") and js("!document.getElementById('lantern3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-lantern-howto-next').click()"); w.wait(400)
            check(js("document.getElementById('lantern3d-howto').hidden"), "How to play closes on Begin")
        w.wait(1200)
        page("pin_0_page"); shot("pin_0_stage")
        check(js("document.getElementById('lantern-angle-step').classList.contains('is-locked')"), "Part II locked while the pin is in")
        if tag == "mac":
            # Part I: the same way twice is a fail; then left, right, left; then the pin clicked in the scene
            js("document.getElementById('btn-lantern-rock-left').click()"); w.wait(700)
            js("document.getElementById('btn-lantern-rock-left').click()"); w.wait(700)
            check(st()["rocks"] == 0 and "bites harder" in js("document.getElementById('lantern-pin-feedback').textContent"), "same way twice bites harder", st())
            for b in ("left", "right", "left"):
                js(f"document.getElementById('btn-lantern-rock-{b}').click()"); w.wait(800)
            check(st()["loose"], "three alternating rocks loosen the pin", st())
            w.wait(900); shot("pin_loose"); page("pin_loose_page")
            click3d(js(L + ".pinAt()")); w.wait(900)
            s = st(); check(s["pin"], "a click on the pin in 3D lifts it", s)
            shot("whirl_mid"); w.wait(2600)
            s = st(); check(s["ring"] == 5 and s["prisms"] == [0, 5, 1, 6, 4], "the drum whirls to the south-west, prisms scattered", s)
            w.wait(1200); page("angle_0_page"); shot("angle_0_stage")
            # Part II: rest on the star (wrong), turn to the cross with the plan and rest (wrong)
            js("document.getElementById('btn-lantern-rest').click()"); w.wait(700)
            check("star" in js("document.getElementById('lantern-angle-feedback').textContent"), "a star arch stays dark")
            js("document.querySelector('#lantern-plan .lp-bay[data-bay=\"2\"]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); w.wait(1800)
            check(st()["ring"] == 2, "a click on the plan turns the ring to the cross", st())
            js("document.getElementById('btn-lantern-rest').click()"); w.wait(900)
            check("cross" in js("document.getElementById('lantern-angle-feedback').textContent"), "the cross stays dark")
            shot("angle_cross"); page("angle_cross_page")
            # the compass from the satchel
            r = js("window.RelicUse.offer('surveyor_compass')")
            check(r.get("used"), "the compass is used in the gallery", r)
            w.wait(1200); shot("compass")
            # the keyboard on the stage: left twice from the cross to the lily
            js("document.getElementById('lantern3d-stage').focus()")
            w.page.keyboard.press("ArrowLeft"); w.wait(500); w.page.keyboard.press("ArrowLeft"); w.wait(1200)
            check(st()["ring"] == 0, "arrow keys turn the ring to the lily", st())
            shot("angle_lily")
            w.page.keyboard.press("Enter"); w.wait(2600)
            check(st()["north"], "Enter lets the light rest on the north arch", st())
            check(not js("document.getElementById('lantern-word-step').classList.contains('is-locked')"), "Part III unlocked")
            shot("north_dial"); page("north_page")
            # Part III: a click on track I of the 3D dial (prism I starts on notch 0 → one up)
            click3d(js(L + ".trackAt(0, 3)")); w.wait(700)
            check(st()["prisms"][0] == 1, "a click on a dial track moves its ray", st())
            for i, n in ((0, 2), (1, -2), (2, 2)):
                for _ in range(abs(n)):
                    js(f"document.querySelectorAll('#lantern-prisms .lantern-prism')[{i}].querySelectorAll('button')[{0 if n > 0 else 1}].click()"); w.wait(260)
            s = st(); check(s["prisms"][:3] == [3, 3, 3], "three rays on the band from the panel", s)
            w.wait(800); shot("three_rays"); page("three_rays_page")
            # the spectacles, through the tray
            js("document.getElementById('btn-lantern-twice').click()"); w.wait(900)
            check(js("window.RelicUse.isOpen()"), "the relic tray opens for the spectacles")
            page("tray_spectacles")
            js("document.querySelector('.rt-item[data-relic=\"spyglass_lens\"]') && document.querySelector('.rt-item[data-relic=\"spyglass_lens\"]').click()"); w.wait(700)
            js("document.querySelector('.rt-item[data-relic=\"servant_spectacles\"]').click()"); w.wait(2600)
            check(st()["answer"] and w.get("order_kaleidoscope_lantern_answer") == "seen", "the spectacles show ANSWER", st())
            shot("answer"); page("answer_page")
            # a wrong word, then the rest of the rays with the keyboard, then NORTH
            js("document.getElementById('lantern-word-input').value = 'south'; document.getElementById('btn-lantern-speak').click()"); w.wait(700)
            check(not st()["done"] and "dark" in js("document.getElementById('lantern-word-feedback').textContent"), "a wrong word is refused")
            js("document.getElementById('lantern3d-stage').focus()")
            for k in ("ArrowRight", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown"):
                w.page.keyboard.press(k); w.wait(220)
            s = st(); check(s["aligned"], "keyboard sets the last rays", s)
            w.wait(1400); shot("aligned"); page("aligned_page")
            fps = js(FPS); calls = js(L + ".gfx().renderer.info.render.calls")
            print("  fps", fps, "draw calls", calls)
            w.page.fill("#lantern-word-input", "North"); w.page.keyboard.press("Enter"); w.wait(1200)
        else:
            # phone: the Lutenist's Key through the tray
            check(js("getComputedStyle(document.getElementById('btn-lantern-key')).display") != "none", "the key button shows when she holds the key")
            js("document.getElementById('btn-lantern-key').click()"); w.wait(900)
            page("tray_key")
            js("document.querySelector('.rt-item[data-relic=\"lutenist_key\"]').click()"); w.wait(1000)
            until(lambda s: s["pin"] and not s["whirl"])
            s = st(); check(s["pin"] and s["prisms"] == [3, 4, 3, 2, 3], "the key frees the gear train gently", s)
            check(w.get("order_kaleidoscope_lantern_key_used") == "true", "key use saved")
            w.wait(1500); page("key_page"); shot("key_stage")
            js("document.querySelector('#lantern-plan .lp-bay[data-bay=\"0\"]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); w.wait(1200)
            until(lambda s: s["ring"] == 0)
            check(st()["ring"] == 0, "a click on the lily of the plan turns the ring", st())
            shot("angle_lily")
            js("document.getElementById('btn-lantern-rest').click()"); w.wait(2600)
            until(lambda s: s["north"])
            check(st()["north"], "north set", st())
            shot("north_dial"); page("north_page")
            js("document.getElementById('lantern-dial').scrollIntoView({block: 'center'})"); w.wait(400); page("dial_panel")
            js("document.getElementById('lantern-word-input').value = 'NORTH'; document.getElementById('btn-lantern-speak').click()"); w.wait(1500)
        check(st()["done"] and w.get("order_kaleidoscope_lantern_completed") == "true", "won", st())
        if not CALM:
            # by the clock of the win (seconds since the word): the drawer, the fragment's glint in its close shot, the door, the terrace
            for name, at in (("close_1", 2.6), ("close_1b_glint", 5.4), ("close_2", 8.4), ("close_2b_hermes", 10.4), ("close_2c", 11.6), ("close_3", 12.6), ("close_3b", 14.5), ("close_3c", 16.4), ("close_3d", 18.0)):
                while (js(L + ".world()").get("win") or 0) < at and (js(L + ".world()").get("win") or 0) < 99: w.wait(30)
                shot(name)
            w.wait(4500)
        else:
            w.wait(2500)
        for _ in range(16):
            if js(L + ".rewardOpen()"): break
            w.wait(600)
        check(js(L + ".rewardOpen()"), "reward opens")
        hw = js(L + ".world()").get("hermes"); check(hw and abs(hw[0] - 1.5) < 0.1 and abs(hw[1] + 12.4) < 0.1, "Hermes stands on the terrace by the telescope", hw)
        w.wait(2600); page("reward"); w.wait(5500); page("reward_lines")
        geo = js("""(() => { const r = document.querySelector('.chasm3d-reward.is-on') || document.querySelector('.chasm3d-reward');
          if (!r) return null; const q = (s) => { const n = r.querySelector(s); if (!n) return null; const b = n.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
          const hid = [...r.querySelectorAll('.drw-lines li')].filter((n) => +getComputedStyle(n).opacity < 0.5).length;
          return { box: q('.rw-grid'), map: q('.rw-map'), sub: q('.rw-sub'), next: q('.rw-next'), loot: q('.rw-loot'), hiddenLines: hid, scroll: r.scrollHeight > r.clientHeight + 2 }; })()""")
        print("   reward geometry:", geo)
        js("document.querySelector('.chasm3d-reward') && document.querySelector('.chasm3d-reward').scrollTo && [...document.querySelectorAll('.chasm3d-reward *')].forEach(e => { if (e.scrollHeight > e.clientHeight + 20) e.scrollTop = e.scrollHeight; })"); w.wait(500); page("reward_end")
        wd = js(L + ".world()")
        check(wd.get("door", 0) > 0.95, "door open", wd)
        print("  glyph/notebook keys", js("Object.keys(localStorage).filter(k => /glyph|notebook|clue|letter/i.test(k)).map(k => k + '=' + String(localStorage.getItem(k)).slice(0, 80))"))
        w.page.keyboard.press("Escape"); w.wait(1200)
        if js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none": shot("terrace_after")
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:30]]
        w.close()
print("FAILS:", fails)
