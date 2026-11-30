"""S28 · the gesture "set the mirror by hand", probed with REAL pointer events (mouse on the Mac size, touch on the phone size).
A wrong piece carried to the gap that glows, the right one, a piece offered to a gap before its time, a tap that keeps the piece in
the hand, the ninth piece and the healing of the glass, the five arches touched in the whole picture. Screenshots of every moment.
Args: OUT [VIEWS mac,phone] [PORT 8909] [STOP after: carry|set|heal|all]. Env: S28_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8909
STOP = sys.argv[4] if len(sys.argv) > 4 else "all"
CALM = bool(os.environ.get("S28_CALM"))
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]; touch = tag == "phone"
        print("==", tag, "(reduced motion)" if CALM else "")
        st = H.stage_state("s23", "s24", "s25", "s26", "s27", extra={"order_sheet_seal_45": "true", "order_mirror_stage_howto": "seen", "order_mirror_stage_cine_intro": "seen",
                                                                   "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])})
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "")), st, PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        cdp = w.ctx.new_cdp_session(w.page)
        if touch: cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 1})
        w.open(); js = w.js; pg = w.page
        n = [0]
        def shot(name):
            n[0] += 1; pg.screenshot(path=os.path.join(w.out, "%02d_%s.png" % (n[0], name)))
        M = "window.__mirrorstage"
        state = lambda: js(M + ".state()")
        hand = lambda: js(M + ".hand()")
        def down(pt):
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pt[0], "y": pt[1]}]})
            else: pg.mouse.move(pt[0], pt[1]); pg.mouse.down()
        def move(pt):
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": pt[0], "y": pt[1]}]})
            else: pg.mouse.move(pt[0], pt[1])
        def up():
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else: pg.mouse.up()
        def glide(a, b, steps=14, ms=28, mid=None):
            for k in range(1, steps + 1):
                u = k / steps; move([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); w.wait(ms)
                if mid and k == steps // 2: mid()
        def drop_at(b):   # a finger carries the piece TOUCH_UP px above itself: aim so that the piece is over b
            return [b[0], b[1] + (58 if touch else 0)]
        def carry(pi, gap, name=None, hold=350):
            a = js(M + ".grabAt(%d)" % pi)
            down(a); w.wait(260)   # the first time the panel falls away and the scene slides to its new middle
            b = drop_at(js(M + ".gapAt(%d)" % gap))
            glide(a, b, mid=(lambda: shot(name + "_carry")) if name else None)
            w.wait(hold)
            if name: shot(name + "_over")
            info = js(M + ".heldAt()"); hd = hand()
            up()
            return info, hd
        def settle(ms=9000):
            for _ in range(ms // 200):
                if not state()["busy"]: return
                w.wait(200)

        js("window.STAGE_OPENERS[48]()"); w.wait(4200)
        wd = js(M + ".world()")
        check(wd.get("gl") and wd.get("onTray") == 8 and wd.get("photo"), "the stage opens: eight pieces on the velvet, drawn from the photograph", wd)
        check(js("document.querySelector('.mstage-fragment').getAttribute('src')").endswith("item_mirror_fragment_9.jpg"), "Fragment IX in the victory card is the photograph")
        check(js("[...document.querySelectorAll('#mstage-pieces img')].every((i) => i.dataset.photo === '1')"), "the pieces in the panel show their glimpse of the photograph")
        shot("open")
        # every piece on the velvet is large enough for a hand
        sizes = js("""(() => { const m = window.__mirrorstage, W = m.gfx(), T = W.T, out = []; W.pieces.slice(0, 8).forEach((q) => { const b = new T.Box3().setFromObject(q.mesh); const c = [];
          for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) c.push(m.screenOf(x, y, z));
          out.push([Math.max(...c.map((v) => v[0])) - Math.min(...c.map((v) => v[0])), Math.max(...c.map((v) => v[1])) - Math.min(...c.map((v) => v[1]))]); }); return out; })()""")
        print("  pieces on the velvet, px:", sizes)
        check(all(max(a, b) >= 44 for a, b in sizes), "every piece on the velvet is at least 44 px to the hand", sizes)
        # the ghost hand shows the motion
        if not CALM: w.wait(3000)
        check(hand()["ghost"] and not hand()["seen"], "the ghost hand shows the way from the velvet to the glowing gap", hand())
        shot("ghost")
        # 1 · a wrong piece carried to the gap that glows: not taken, it slides back, one miss
        info, hd = carry(3, 0, "wrong")
        print("  in the hand:", info, hd)
        check(hd["held"] == 3 and hd["gap"] == 0 and hd["away"], "a piece is in her hand over Gap I, and the side panel has fallen away", hd)
        w.wait(500); shot("wrong_bump"); w.wait(600); settle(); w.wait(300)
        s = state()
        check(s["set"] == 0 and s["misses"] == 1 and hand()["seen"], "the wrong piece is not taken: it slides back, one miss, and the ghost hand rests", (s, hand()))
        check(not hand()["ghost"], "the ghost hand is gone once she has done it herself")
        shot("wrong_back")
        if STOP == "carry": w.close(); continue
        # 2 · the right piece: it sets
        info, hd = carry(0, 0, "right")
        w.wait(250); shot("right_setting"); w.wait(700); settle(); shot("right_set")
        s = state()
        check(s["set"] == 1 and s["misses"] == 1, "the moon carried to Gap I sets", s)
        # 3 · a piece offered to a gap before its time: it goes back, and nothing is counted
        info, hd = carry(1, 4, None)
        w.wait(300); settle(); s = state()
        check(s["set"] == 1 and s["misses"] == 1 and "Not that gap yet" in js("document.getElementById('mstage-tray-feedback').textContent"), "a piece offered to another gap goes back, and it is not a miss", s)
        shot("not_yet")
        # 4 · a tap takes the piece up and it stays in the hand; a tap on the gap sets it down
        a = js(M + ".grabAt(1)"); down(a); w.wait(60); up(); w.wait(500)
        check(hand()["held"] == 1 and hand()["sticky"], "a tap takes the piece up, and it stays in her hand", hand())
        shot("tap_held")
        b = drop_at(js(M + ".gapAt(1)"))
        if not touch: glide(a, b, 8, 24); w.wait(200)
        down(b); w.wait(120 if not touch else 500); up(); w.wait(600); settle()
        check(state()["set"] == 2, "a second tap, on the gap, sets it", state())
        shot("tap_set")
        # 5 · dropped on the velvet: it goes home, no miss
        a = js(M + ".grabAt(5)"); down(a); w.wait(120); glide(a, [a[0] + 60, a[1] - 20], 6); up(); w.wait(300); settle()
        check(state()["misses"] == 1 and hand()["held"] == -1, "a piece put down on the velvet goes home", state())
        if STOP == "set": w.close(); continue
        # 6 · the rest by hand, to the eighth
        for pi in range(2, 8):
            carry(pi, pi, "p%d" % pi if pi in (4, 7) else None, hold=200); w.wait(500); settle()
        check(state()["set"] == 8, "eight in the frame, all by hand", state())
        w.wait(700 if CALM else 4300); shot("ninth_given")
        check(state()["ninth"], "the ninth piece lies on the velvet", state())
        w.wait(600 if CALM else 2400)
        # 7 · the ninth, and the healing
        info, hd = carry(8, 8, "ninth")
        w.wait(250); settle(); shot("heal_0")
        check(state()["set"] == 9 and state()["part"] == 3, "the ninth piece sets: the mirror is whole", state())
        if not CALM:
            for k in range(1, 8):
                w.wait(950); shot("heal_%d" % k); print("   heal", js(M + ".world().heal"), hand()["away"])
            w.wait(1500)
        else: w.wait(800)
        shot("whole")
        check(js(M + ".world().heal") == 1 and not hand()["away"], "the glass shows one picture, and the panel is back", (js(M + ".world()"), hand()))
        if STOP == "heal": w.close(); continue
        # 8 · the five arches, touched in the photograph; a door is not one of them
        w.wait(2500)
        def tap(pt):
            if touch: down(pt); w.wait(60); up()
            else: pg.mouse.click(pt[0], pt[1])
            w.wait(450)
        at = lambda i: js("(() => { const m = %s, a = m.archAt(%d); return m.screenOf(a[0], a[1], a[2]); })()" % (M, i))
        tap(at(7)); check(state()["arches"] == [], "a door touched in the glass is not counted", state())
        shot("door")
        for i in range(5):
            tap(at(i))
            if i == 2: shot("arches_3")
        check(state()["done"] and js(M + ".name()"), "the five arches of the photograph, touched in the glass: the mirror speaks", state())
        w.wait(3200); shot("name")
        w.wait(4500); shot("after_name")
        print("  errors:", w.errors[:8])
        check(not w.errors, "no page errors", w.errors[:5])
        w.close()
print("FAILS:", fails)
