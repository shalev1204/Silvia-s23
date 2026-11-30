"""S23 gesture probe: THE CRANK with real pointer events (mouse on 1440x900, touch on 390x844).
The ghost hand, a turn by hand (the old song), backward (the pawl holds), a wrong song (the drum catches), the right song, the toy.
Args: OUT [VIEWS mac,phone] [PORT 8904]. Env: S23_CALM=1 (reduced motion), S23_STOP=<stage> to stop early."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8904
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
MIRROR = [2, 1, 5, 0, 5, 3]
O = "window.__orchestra"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        touch = tag == "phone"
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state(extra={"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}), PORT, vw, vh)
        if touch:
            # a context with touch: the same walk, on a phone that has fingers
            w.ctx.close()
            w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block", has_touch=True, is_mobile=True, device_scale_factor=2)
            w.ctx.set_default_timeout(60000); w.ctx.set_default_navigation_timeout(120000)
            w.page = w.ctx.new_page(); pg = w.page
            pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
            pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
            pg.on("response", lambda r: w.errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
            import walk_common
            pg.add_init_script("window.__wireFast = true")
            pg.add_init_script(walk_common.SEED % json.dumps(H.stage_state(extra={"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"})))
            pg.add_init_script(walk_common.LOG_JS)
        if os.environ.get("S23_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        cdp = w.ctx.new_cdp_session(w.page) if touch else None
        shot = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        def crank(): return js(O + ".crank()")

        class Hand:
            """One finger or the mouse, held down on the grip and carried round the wheel."""
            def __init__(self): self.a = None; self.c = None; self.rad = 0
            def _ev(self, kind, x, y):
                if touch:
                    cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": y, "id": 1}]})
                elif kind == "touchStart": w.page.mouse.move(x, y); w.page.mouse.down()
                elif kind == "touchMove": w.page.mouse.move(x, y)
                else: w.page.mouse.up()
            def grab(self):
                c = crank(); self.c = c
                self.a = math.atan2(c["gripY"] - c["y"], c["gripX"] - c["x"]); self.rad = max(c["r"], 22)
                self._ev("touchStart", c["x"] + math.cos(self.a) * self.rad, c["y"] + math.sin(self.a) * self.rad); w.wait(60)
            def turn(self, turns, secs_per_turn=0.8, steps=28):
                n = max(1, int(abs(turns) * steps)); d = math.copysign(2 * math.pi / steps, turns)
                for _ in range(n):
                    self.a += d
                    self._ev("touchMove", self.c["x"] + math.cos(self.a) * self.rad, self.c["y"] + math.sin(self.a) * self.rad)
                    w.wait(int(secs_per_turn * 1000 / steps))
            def drop(self): self._ev("touchEnd", 0, 0); w.wait(80)

        js("window.STAGE_OPENERS[43]()"); w.wait(3900)
        c = crank()
        check(c and c["free"] and not c["seen"] and c["size"] >= 44, "the crank lies on the scene, free, at least 44 px", c)
        print("  crank", c)
        shot("01_open"); w.wait(900); shot("02_ghost_a"); w.wait(900); shot("03_ghost_b"); w.wait(2400)
        c = crank(); check(c["hint"], "the arrow of light stays after the ghost hand", c)
        shot("04_hint")
        if os.environ.get("S23_STOP") == "look": w.close(); continue

        # backward: the pawl holds
        h = Hand(); h.grab(); shot("05_grabbed")
        check(crank()["held"], "a press on the grip takes the crank")
        h.turn(-0.8); c = crank()
        check(c["pos"] < 0.02 and not js(O + ".playing()"), "turned backward, the drum does not move", c)
        # forward, slowly: two measures, then stop while holding
        h.turn(1.5, 1.1); c = crank(); shot("06_mid_turn")
        check(js(O + ".playing()") and c["hand"] and c["mode"] == "old" and 1.2 < c["pos"] < 1.8, "a turn and a half forward: the drum is one and a half measures on, playing the old song", c)
        sc = js("document.getElementById('orchestra3d-score').innerText.replace(/\\s+/g, ' ')")
        check("F" in sc and "A" in sc, "two bells have rung under her hand (F, A)", sc)
        h.turn(4.6, 0.6); h.drop(); w.wait(1400); shot("07_old_done")
        check(js(O + ".heard()") and not js(O + ".playing()") and "F · A · C · A · D · E" in js("document.getElementById('orchestra-listen-feedback').innerText"), "six turns by hand: the old song is heard and written out", js("document.getElementById('orchestra-listen-feedback').innerText"))
        c = crank(); check(c["seen"] and not c["hint"] and abs(c["pos"]) < 0.01, "the gesture is learnt, the arrow gone, the wheel back in its notch", c)
        # let go in the middle: the flywheel falls into a notch, then the drum rolls back
        h = Hand(); h.grab(); h.turn(2.5, 0.7); h.drop(); w.wait(900); c = crank(); shot("08_let_go")
        check(abs(c["pos"] - round(c["pos"])) < 0.02 and c["hand"], "let go in mid-turn, the wheel falls into a notch and the song waits", c)
        w.wait(5200); c = crank()
        check(not js(O + ".playing()") and abs(c["pos"]) < 0.02 and "let go" in js("document.getElementById('orchestra-listen-feedback').innerText"), "after a moment the drum rolls back to the left rim", c)
        fails0 = js("localStorage.getItem('order_hint_s23-score_fails')")
        # her own pins: E D then a wrong one
        js(O + ".setPin(0, 2)"); js(O + ".setPin(1, 1)"); w.wait(300)
        h = Hand(); h.grab(); h.turn(3.2, 0.7); w.wait(200); shot("09_caught"); h.drop(); w.wait(1500)
        fb = js("document.getElementById('orchestra-pin-feedback').innerText")
        check("2 bolts slid" in fb and "measure III" in fb and not js(O + ".done()"), "E and D slide two bolts, then measure III catches the drum under her hand", fb)
        check(js("localStorage.getItem('order_hint_s23-score_fails')") == str(int(fails0 or 0) + 1), "the caught song counts as one miss", js("localStorage.getItem('order_hint_s23-score_fails')"))
        shot("10_after_jam")
        for m in range(2, 6): js(O + ".setPin(%d, %d)" % (m, MIRROR[m]))
        w.wait(1200)
        h = Hand(); h.grab(); h.turn(3.0, 0.7); shot("11_bolts_mid"); check(js(O + ".bolts()") >= 2, "bolts slide as she turns", js(O + ".bolts()"))
        h.turn(3.3, 0.7); h.drop(); w.wait(1500)
        check(js(O + ".done()"), "the song in the mirror, turned by hand, opens the door")
        js(O + ".skipCine()"); w.wait(1800)
        for _ in range(20):
            if js(O + ".rewardOpen()"): break
            w.wait(300)
        shot("12_reward")
        w.page.keyboard.press("Escape"); w.wait(1500)
        if js(O + ".rewardOpen()"): js("document.querySelector('.chasm3d-reward button:last-of-type').click()"); w.wait(900)
        shot("13_won_room")
        c = crank(); check(c and c["free"], "the room is won and the crank stays, free", c); print("  crank", c)
        # the toy: forward the song in the mirror, backward the old song
        FPS = "async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2); }"
        print("  fps", js(FPS), "draw calls", js(O + ".gfx().renderer.info.render.calls"))
        h = Hand(); h.grab(); h.turn(3.2, 0.7); c = crank(); shot("14_toy_forward")
        check(c["toy"] and c["toy"]["dir"] == 1 and c["toy"]["letters"][:3] == ["E", "D", "A"], "won: forward it plays the song in the mirror", c)
        h.turn(-3.2, 0.7); h.drop(); w.wait(600)
        h = Hand(); h.grab(); h.turn(-6.2, 0.7); c = crank(); shot("15_toy_backward"); h.drop()
        st = js("document.getElementById('orchestra3d-status').innerText")
        check(c["toy"] and c["toy"]["dir"] == -1, "won: backward it gives the old song back", (c, st)); print("  toy", c["toy"], "|", st)
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:20]]
        w.close()
print("FAILS:", fails)
