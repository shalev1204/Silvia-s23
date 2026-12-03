"""S26 audit probe (03-12-2026, the integrated room): The Hall of Mirrors on 1440x900 (fresh: film, How to play) and 390x844.
Map card, opening film, How to play, the hall at the gate (twins in the glass, the ghost hand), the lifted candle toward glass and
toward an open way, a pane bumped, stone, the west half walked by the keyboard (lanterns, shadow), the silver axis (raiders in the
glass), Pope-E's reflection, a count spent (twenty paces), "walk the paces you know", the compass, the east half, the closing film,
the reward, the revisit. Screenshots, console errors, frame rate. Args: OUT [VIEWS mac,phone] [PORT 8846]. Env: CALM=1 (reduced motion)."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8846
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
FPS = """async () => { const d = []; let last = 0; const t0 = performance.now(); await new Promise((res) => { const f = (now) => { if (last) d.push(now - last); last = now; if (now - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  return { fps: Math.round(d.length / 2.5), max: Math.round(Math.max(...d)), over50: d.filter((x) => x > 50).length }; }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        fresh = tag == "mac"
        extra = {"order_sheet_seal_46": "true"}
        if not fresh: extra.update({"order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", "s25", extra=extra), PORT, vw, vh)
        if os.environ.get("CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#mirrors3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        M = "window.__mirrors"
        key = lambda k, n=1, gap=650: [ (w.page.keyboard.press(k), w.wait(gap)) for _ in range(n) ]
        check(js("typeof window.STAGE_OPENERS[46]") == "function" and js("typeof window.STAGE_CARDS[46]") == "function", "registered on node 46")
        card = js("window.STAGE_CARDS[46]()")
        check(card.get("title", "").startswith("The Hall of Mirrors"), "map card", card.get("title"))
        check(js(f"{M}.routeBays.length") == 21, "the true path is twenty paces", js(f"{M}.routeBays.length"))
        js("window.STAGE_OPENERS[46]()"); w.wait(1500)
        check(js("getComputedStyle(document.getElementById('modal-hall-of-mirrors').querySelector('.chasm-modal-backdrop') || document.getElementById('modal-hall-of-mirrors')).display") != "none", "modal opens")
        wd = js(f"{M}.world()")
        check(wd.get("gl") and wd.get("post"), "3D hall with post-processing", wd)
        if fresh:
            check(js(f"{M}.cine()"), "opening film plays")
            w.wait(1500); shot("cine_1"); w.wait(5500); shot("cine_2"); w.wait(6000); shot("cine_3"); w.wait(5200)
            for _ in range(16):
                if not js(f"{M}.cine()"): break
                w.wait(500)
            check(not js(f"{M}.cine()") and js("!document.getElementById('mirrors3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-mirrors-howto-next').click()"); w.wait(450)
            check(js("document.getElementById('mirrors3d-howto').hidden"), "How to play closes on Begin")
        w.wait(1600)
        page("gate_page"); shot("gate_stage")
        wd = js(f"{M}.world()")
        print("   at the gate:", wd, "| readout:", js("document.getElementById('mirrors-read-west').textContent"))
        # the ghost hand (fresh only: it waits 1.1 s after the How to play, then plays 3.8 s)
        if fresh:
            w.wait(1200); shot("ghost_hand_mid")
            check(js(f"{M}.look().ghost"), "the ghost hand shows how to lift the candle", js(f"{M}.look()"))
            w.wait(3500)
        js("document.getElementById('mirrors3d-stage').focus()")
        # the candle lifted into glass (north of the gate bay? the gate looks east: lift east = open, step to (0,2) first)
        key("ArrowRight", 1, 900)
        route = js(f"{M}.route")
        arrows = {"N": "ArrowUp", "E": "ArrowRight", "S": "ArrowDown", "W": "ArrowLeft"}
        tested_glass = tested_open = False
        def try_look():
            # the candle lifted into glass and down an open way, and a pane bumped, at the first bay of the path that has them
            global tested_glass, tested_open
            kinds = {d: js(f"{M}.kindOf('{d}')") for d in "NESW"}
            gl = next((d for d in "NESW" if kinds[d] == "glass"), None)
            op = next((d for d in "NESW" if kinds[d] == "open"), None)
            if gl and not tested_glass:
                tested_glass = True
                print("   at", js(f"{M}.pos()"), "the candle reads:", kinds)
                js(f"{M}.lift('{gl}')"); w.wait(1600); shot("look_glass"); lk = js(f"{M}.look()"); js(f"{M}.lower()"); w.wait(700)
                check(lk["answer"] >= 0.99 and lk["kind"] == "glass", "glass answers the lifted candle with a second flame", lk)
                before = js(f"{M}.paces()"); w.page.keyboard.press(arrows[gl]); w.wait(300); shot("bump_glass"); w.wait(900)
                check(js(f"{M}.paces()") == before, "a pane costs no pace", js(f"{M}.paces()"))
                print("   bump feedback:", js("document.getElementById('mirrors-west-feedback').textContent"))
            if op and not tested_open:
                tested_open = True
                js(f"{M}.lift('{op}')"); w.wait(1600); shot("look_open"); lk = js(f"{M}.look()"); js(f"{M}.lower()"); w.wait(700)
                check(lk["run"] > 0.2 and lk["answer"] == 0, "an open way lets the light run on", lk)
        try_look()
        # the west half, by the keyboard, along the true path (we are on pace 1)
        for i in range(1, 10):
            if not tested_glass: try_look()
            w.page.keyboard.press(arrows[route[i]]); w.wait(720)
            if i in (3, 6):
                shot(f"west_pace_{i + 1}"); print(f"   pace {i + 1}:", js(f"{M}.world()"), "| ", js("document.getElementById('mirrors3d-status').textContent"))
        check(tested_glass, "a bay with glass was found on the west path")
        check(js(f"{M}.paces()") == 10 and js(f"{M}.onRoute()"), "ten right paces through the west half", (js(f"{M}.paces()"), js(f"{M}.pos()")))
        check(js(f"{M}.world()").get("lit") >= 8, "the lanterns behind him are lit", js(f"{M}.world()"))
        page("west_page")
        # the silver axis
        w.page.keyboard.press(arrows[route[10]]); w.wait(1600); shot("axis_1"); page("axis_1_page")
        check(js(f"{M}.axis()"), "the silver axis is reached")
        w.wait(1800); shot("axis_raiders"); print("   axis:", js(f"{M}.world()"))
        w.wait(3400); shot("pope_1"); w.wait(2400); shot("pope_2"); print("   pope:", js(f"{M}.world()"))
        w.wait(3000)
        # a count spent: the wrong way in the east half until twenty paces
        js("document.getElementById('mirrors3d-stage').focus()")
        before_resets = js("localStorage.getItem('order_hall_of_mirrors_resets')")
        moves = 0
        for _ in range(30):
            if js(f"{M}.paces()") >= 20 or js(f"{M}.pos()") == [-1, 2]: break
            # wander: S then N then S... from (6,1) east/west back and forth along open ways
            p0 = js(f"{M}.pos()")
            for d in "SWNE":
                nb = [p0[0] + {"N": 0, "E": 1, "S": 0, "W": -1}[d], p0[1] + {"N": -1, "E": 0, "S": 1, "W": 0}[d]]
                if js(f"{M}.edge({json.dumps(p0)}, {json.dumps(nb)})") in ("open",):
                    w.page.keyboard.press(arrows[d]); w.wait(650); moves += 1; break
            if js(f"{M}.paces()") == 19: shot("count_19")
        w.wait(400); shot("count_spent"); w.wait(1800)
        check(js(f"{M}.pos()") == [-1, 2] and js("localStorage.getItem('order_hall_of_mirrors_resets')") != before_resets, "twenty paces outside the chamber send him back to the gate", (js(f"{M}.pos()"), moves))
        page("after_reset_page")
        # walk the paces you know
        btn = js("(() => { const b = document.getElementById('btn-mirrors-replay-east'); return b && !b.hidden ? b.textContent : ''; })()")
        print("   replay button:", btn)
        js("(document.getElementById('btn-mirrors-replay-east').hidden ? document.getElementById('btn-mirrors-replay') : document.getElementById('btn-mirrors-replay-east')).click()")
        for _ in range(40):
            w.wait(300)
            if not js(f"{M}.busy()") and js(f"{M}.paces()") > 0: break
        w.wait(800)
        check(js(f"{M}.paces()") >= 10 and js(f"{M}.onRoute()"), "walk the paces you know reaches the axis or beyond", (js(f"{M}.paces()"), js(f"{M}.pos()")))
        shot("replayed"); page("replayed_page")
        # the compass (if in the satchel)
        print("   compass button:", js("!document.getElementById('btn-mirrors-compass').hidden"))
        # the east half: the rest of the true path
        js("document.getElementById('mirrors3d-stage').focus()")
        n = js(f"{M}.paces()")
        for i in range(n, 19):
            w.page.keyboard.press(arrows[route[i]]); w.wait(720)
            if i == 15: shot("east_pace_16")
        page("east_19_page"); shot("east_19")
        w.page.keyboard.press(arrows[route[19]]); w.wait(1500)
        check(js("localStorage.getItem('order_hall_of_mirrors_completed')") == "true", "the twentieth pace opens the chamber")
        shot("win_0")
        if fresh:
            w.wait(1500)
            check(js(f"{M}.cine()"), "closing film plays")
            w.wait(1200); shot("outro_1"); w.wait(4800); shot("outro_2"); w.wait(5200); shot("outro_3_speaker"); w.wait(2800)
            for _ in range(20):
                if not js(f"{M}.cine()"): break
                w.wait(500)
        else:
            w.wait(1600); shot("win_speaker")
        for _ in range(20):
            if js(f"{M}.rewardOpen()"): break
            w.wait(400)
        check(js(f"{M}.rewardOpen()"), "the reward opens by itself")
        w.wait(2600); page("reward"); w.wait(3500); page("reward_lines")
        geo = js("""(() => { const r = document.querySelector('.chasm3d-reward.is-on') || document.querySelector('.chasm3d-reward');
          if (!r) return null; const q = (s) => { const n = r.querySelector(s); if (!n) return null; const b = n.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
          return { box: q('.rw-grid'), map: q('.rw-map'), sub: q('.rw-sub'), next: q('.rw-next'), relics: q('.drw-relics'), glyph: q('.rw-glyphbox'), loot: q('.rw-loot'), scroll: r.scrollHeight > r.clientHeight + 2 }; })()""")
        print("   reward geometry:", geo)
        js("(() => { const r = document.querySelector('.chasm3d-reward'); if (r) r.scrollTop = 9999; const s = r && r.querySelector('.rw-scroll, .rw-card'); if (s) s.scrollTop = 9999; })()"); w.wait(500); page("reward_end")
        fps = js(FPS); print("   frames during the reward:", fps)
        # to the Field Wire: the two relic cards
        js("(() => { const b = [...document.querySelectorAll('.chasm3d-reward button')].find((x) => /Field Wire/.test(x.textContent)); if (b) b.click(); })()"); w.wait(1400); page("relic_card_1")
        js("(() => { const b = document.getElementById('iac-btn-collect'); if (b) b.click(); })()"); w.wait(1200); page("relic_card_2")
        js("(() => { const b = document.getElementById('iac-btn-collect'); if (b) b.click(); })()"); w.wait(1500); page("after_wire")
        # the revisit
        js("window.STAGE_OPENERS[46]()"); w.wait(2500); page("revisit_page"); shot("revisit_stage")
        fps = js(FPS); print("   frames on revisit:", fps)
        check(fps["fps"] >= 40, "the revisited hall keeps its frame rate", fps)
        errs = [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
        check(not errs, "no JS errors or missing files", errs[:6])
        w.b.close()
print("FAILS:", fails if fails else "none")
