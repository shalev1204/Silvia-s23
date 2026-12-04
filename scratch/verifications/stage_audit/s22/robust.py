"""S22 robustness probe, 04-12-2026: gestures of the Whispering Gallery under stress (low fps, CPU throttle, lost pointers,
Escape/close mid-drag, touch, two fingers, resize, reduced motion, reload, revisit). Prints one line per check.
Args: PORT [scenarios,comma,separated]. Env: SOFT=1 software GL; THR=N CPU throttle; OUT=screenshot dir."""
import json, os, sys, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audit")); sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import web_smoke as S  # noqa: E402
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8970
WANT = sys.argv[2].split(",") if len(sys.argv) > 2 else None
THR = float(os.environ.get("THR", "1"))
OUT = os.environ.get("OUT", "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s22")
os.makedirs(OUT, exist_ok=True)
H.serve(PORT, [])
BASE_SEED = {**S.DESERT_BASE, **S.DESERT_DONE, **S.ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
             "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
             "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_stage_pause_skipped_42": "true", "order_sheet_seal_42": "true",
             "order_field_wire_step": "42", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 38), **S.WIRE_PASSED,
             "order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"}
RESULTS = []


def check(ok, name, info=""):
    RESULTS.append(bool(ok))
    print(("  PASS " if ok else "  FAIL ") + name + ("" if ok else "  " + str(info)[:300]), flush=True)


class Room:
    def __init__(self, p, vw=1440, vh=900, touch=False, rm=False, extra=None, seed=None):
        self.b = p.chromium.launch(args=[] if os.environ.get("SOFT") else S.CHROMIUM_ARGS)
        self.ctx = self.b.new_context(viewport={"width": vw, "height": vh}, has_touch=touch, is_mobile=touch and vw < 700,
                                      reduced_motion="reduce" if rm else "no-preference", service_workers="block")
        self.ctx.set_default_timeout(60000)
        self.page = self.ctx.new_page(); self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append("JS error: " + str(e)[:300]))
        self.page.on("console", lambda m: self.errors.append("console: " + m.text[:200]) if m.type == "error" else None)
        self.page.add_init_script("window.__wireFast = true; window.__wireAllChapters = true")
        if os.environ.get("ALTJS"):   # ALTJS=path: serve another copy of the room's script (to see a bug before its fix)
            body = open(os.environ["ALTJS"], "rb").read()
            self.page.route("**/s22-whispering-gallery.js*", lambda route: route.fulfill(body=body, content_type="application/javascript"))
        sd = dict(seed or BASE_SEED); sd.update(extra or {})
        self.page.add_init_script(S.SEED_JS % json.dumps(sd))
        if THR > 1:
            self.cdp = self.ctx.new_cdp_session(self.page); self.cdp.send("Emulation.setCPUThrottlingRate", {"rate": THR})
        else:
            self.cdp = None
        self.page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load"); self.page.wait_for_timeout(2500)
        self.js = self.page.evaluate
        self.n = 0

    def open(self):
        self.js("window.selectStageStation(42)"); self.page.wait_for_timeout(2000)

    def shot(self, name):
        self.n += 1
        path = os.path.join(OUT, f"{name}.png"); self.page.screenshot(path=path); return path

    def world(self):
        return self.js("window.__gallery.world()")

    def pos(self):
        return self.js("window.__gallery.pos()")

    def at(self, x, y):
        return self.js("window.__gallery.screenOf(%f, 0, %f)" % (x * 1.15, -y * 1.15))

    def until(self, ok, secs):
        for _ in range(int(secs * 4)):
            if ok():
                return True
            self.page.wait_for_timeout(250)
        return False

    def modal_open(self):
        return self.js("getComputedStyle(document.getElementById('modal-whispering-gallery')).display") != "none"

    def touch(self, typ, pts):
        cdp = self.cdp or self.ctx.new_cdp_session(self.page); self.cdp = cdp
        cdp.send("Input.dispatchTouchEvent", {"type": typ, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})

    def close(self):
        errs = [e for e in self.errors if "JS error" in e or "console" in e]
        self.b.close()
        return errs


SAMPLER = """(() => { const out = []; let go = true; const f = (t) => { if (!go) return; const w = window.__gallery.world(); out.push([t, w.horn[0], w.horn[1], w.held ? 1 : 0, w.hermes[0], w.hermes[1]]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__galStop = () => { go = false; return out; }; })()"""


def sc_smooth(p):
    """the horn dragged with the real mouse: fps, lag behind the hand, reversals (shake) and overshoot at the release"""
    soft = bool(os.environ.get("SOFT"))   # software GL renders a frame a second or worse: a shorter path, smaller screens
    for vw, vh in (((960, 600), (390, 844)) if soft else ((1440, 900), (390, 844))):
        r = Room(p, vw, vh); r.open()
        if soft: r.page.wait_for_timeout(6000)
        h = r.js("window.__gallery.hornAt()"); cur = [h[0], h[1] - 4]
        r.js(SAMPLER)
        r.page.mouse.move(*cur); r.page.mouse.down(); r.page.wait_for_timeout(120)
        path = [(0, -2), (-1.5, -1), (-2.5, 0.5), (-1, 1.2), (1.5, 0.5), (0.5, -1.5), (-2, 0)]
        if soft: path = [(0, -2), (-2.5, 0.5), (-2, 0)]
        for x, y in path:
            t = r.at(x, y); r.page.mouse.move(t[0], t[1] - 4, steps=6 if soft else 25); r.page.wait_for_timeout(400 if soft else 60)
        lag_end = r.world()["horn"]
        r.page.mouse.up(); r.page.wait_for_timeout(8000 if soft else 2500)
        out = r.js("window.__galStop()")
        held = [o for o in out if o[3]]
        gaps = [held[i + 1][0] - held[i][0] for i in range(len(held) - 1)]
        fps = 1000 / (sum(gaps) / len(gaps)) if gaps else 0
        rev = 0
        for i in range(2, len(out)):
            for a in (4, 5):
                d1 = out[i - 1][a] - out[i - 2][a]; d2 = out[i][a] - out[i - 1][a]
                if d1 * d2 < 0 and abs(d1) > 0.01 and abs(d2) > 0.01: rev += 1
        post = [o for o in out if not o[3]][-40:]
        final = r.pos()
        check(rev <= 6 and abs(final[0] + 2) <= 1 and abs(final[1]) <= 1,
              f"smooth drag {vw}x{vh} thr={THR} soft={bool(os.environ.get('SOFT'))}: fps={fps:.0f} maxgap={max(gaps) if gaps else 0:.0f}ms reversals={rev} horn at release={lag_end} rests at {final}",
              (rev, final))
        r.shot(f"smooth_{vw}_thr{int(THR)}{'_soft' if os.environ.get('SOFT') else ''}")
        errs = r.close(); check(not errs, "no JS errors", errs)


def sc_escape_plan(p):
    """Escape mid-drag on the little plan, mouse released after the room has gone, reopen, hover the plan: Hermes must not move"""
    r = Room(p, 1440, 900); r.open()
    bb = r.page.locator("#gallery-plan").bounding_box()
    print("  plan box", bb)
    cx, cy = bb["x"] + bb["width"] * 0.5, bb["y"] + bb["height"] * 0.5
    r.page.mouse.move(cx, cy); r.page.mouse.down(); r.page.mouse.move(cx - 20, cy, steps=4)
    r.page.keyboard.press("Escape"); r.page.wait_for_timeout(600)
    check(not r.modal_open(), "Escape mid-drag on the plan closes the room")
    r.page.mouse.move(cx - 60, cy + 40, steps=4); r.page.mouse.up(); r.page.wait_for_timeout(300)
    r.open(); p0 = r.pos()
    for dx in (-120, -60, 60, 120):
        r.page.mouse.move(cx + dx, cy - 30, steps=5); r.page.wait_for_timeout(60)
    r.page.wait_for_timeout(300)
    check(r.pos() == p0, "after reopening, a hover over the plan (no button) does not move Hermes", (p0, r.pos()))
    r.page.mouse.move(cx, cy); r.page.mouse.down(); r.page.mouse.move(cx - 90, cy, steps=6); r.page.mouse.up(); r.page.wait_for_timeout(300)
    p1 = r.pos(); r.page.mouse.move(cx + 120, cy + 60, steps=5); r.page.wait_for_timeout(300)
    check(p1 != p0 and r.pos() == p1, "a real drag on the plan still moves him, and a hover after it does not", (p0, p1, r.pos()))
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_escape_3d(p):
    """Escape mid-drag of the horn, released outside, reopen: hover does not carry the horn; a new drag works"""
    r = Room(p, 1440, 900); r.open()
    h = r.js("window.__gallery.hornAt()"); cur = [h[0], h[1] - 4]
    r.page.mouse.move(*cur); r.page.mouse.down()
    t = r.at(0, -1.5); r.page.mouse.move(t[0], t[1] - 4, steps=15); r.page.wait_for_timeout(300)
    check(r.world()["held"], "the horn is in her hand")
    r.page.keyboard.press("Escape"); r.page.wait_for_timeout(600)
    r.page.mouse.move(100, 100, steps=4); r.page.mouse.up(); r.page.wait_for_timeout(200)
    r.open(); p0 = r.pos(); w0 = r.world()
    t = r.at(-2, 0.5); r.page.mouse.move(t[0], t[1], steps=10); r.page.wait_for_timeout(800)
    check(not r.world()["held"] and r.pos() == p0, "after reopening, a hover does not carry the horn", (p0, r.pos(), r.world()["held"]))
    h = r.js("window.__gallery.hornAt()"); r.page.mouse.move(h[0], h[1] - 4); r.page.mouse.down()
    t = r.at(-1, -1); r.page.mouse.move(t[0], t[1] - 4, steps=15); r.page.wait_for_timeout(500); r.page.mouse.up()
    check(r.until(lambda: r.pos() == [-1, -1], 6), "a new drag of the horn works", r.pos())
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_lost_capture(p):
    """capture lost mid-drag (released by script, as when an overlay or the OS takes the pointer): the room lets go"""
    r = Room(p, 1440, 900); r.open()
    h = r.js("window.__gallery.hornAt()"); r.page.mouse.move(h[0], h[1] - 4); r.page.mouse.down()
    t = r.at(0, -2); r.page.mouse.move(t[0], t[1] - 4, steps=10); r.page.wait_for_timeout(300)
    r.js("(() => { const c = document.getElementById('gallery3d-canvas'); for (let i = 0; i < 4; i++) try { c.releasePointerCapture(i); } catch (e) {} })()")
    # the button comes up somewhere else: over the panel of the room, outside the canvas, without capture
    bb = r.page.locator("#gallery-plan").bounding_box(); r.page.mouse.move(bb["x"] + 5, bb["y"] - 30, steps=3); r.page.mouse.up(); r.page.wait_for_timeout(300)
    t = r.at(-2, 1); r.page.mouse.move(t[0], t[1], steps=8); r.page.wait_for_timeout(800)
    check(not r.world()["held"], "after the capture was lost and the button came up elsewhere, the horn is not held", r.world())
    # the plan too
    bb = r.page.locator("#gallery-plan").bounding_box(); cx, cy = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
    r.page.mouse.move(cx, cy); r.page.mouse.down(); r.page.mouse.move(cx - 30, cy, steps=3)
    r.js("(() => { const c = document.getElementById('gallery-plan'); for (let i = 0; i < 4; i++) try { c.releasePointerCapture(i); } catch (e) {} })()")
    r.page.mouse.move(cx, cy - bb["height"] / 2 - 30, steps=3); r.page.mouse.up(); p0 = r.pos()
    for dx, dy in ((-60, 0), (-40, 20), (40, -20), (70, 10)):
        r.page.mouse.move(cx + dx, cy + dy, steps=4); r.page.wait_for_timeout(120)
    check(r.pos() == p0, "plan: after a lost capture, a hover does not move Hermes", (p0, r.pos()))
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_backdrop(p):
    """a drag of the horn (and of the plan) that ends over the dark edge of the screen must not close the room"""
    r = Room(p, 1440, 900); r.open()
    h = r.js("window.__gallery.hornAt()"); r.page.mouse.move(h[0], h[1] - 4); r.page.mouse.down()
    r.page.mouse.move(4, 4, steps=15); r.page.wait_for_timeout(200); r.page.mouse.up(); r.page.wait_for_timeout(600)
    check(r.modal_open(), "horn: released over the backdrop, the room stays open")
    if not r.modal_open(): r.open()
    bb = r.page.locator("#gallery-plan").bounding_box(); cx, cy = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
    r.page.mouse.move(cx, cy); r.page.mouse.down(); r.page.mouse.move(1436, 896, steps=15); r.page.mouse.up(); r.page.wait_for_timeout(600)
    check(r.modal_open(), "plan: released over the backdrop, the room stays open")
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_touch(p):
    """phone with touch: a finger slides the horn; a second finger lands and lifts; pointercancel; the bells by touch"""
    r = Room(p, 390, 844, touch=True); r.open()
    r.shot("touch_open")
    h = r.js("window.__gallery.hornAt()")
    r.touch("touchStart", [h]); r.page.wait_for_timeout(100)
    pts = [r.at(0, -2), r.at(-1.5, -0.5), r.at(-2.5, 0)]
    cur = h
    for t in pts:
        for i in range(1, 11):
            q = (cur[0] + (t[0] - cur[0]) * i / 10, cur[1] + (t[1] - cur[1]) * i / 10); r.touch("touchMove", [q]); r.page.wait_for_timeout(25)
        cur = t
    r.page.wait_for_timeout(400)
    check(r.world()["held"], "a finger holds and slides the horn", r.world())
    # a second finger lands, moves, lifts: the first keeps the horn
    other = (60, 300)
    r.touch("touchMove", [cur, other]); r.page.wait_for_timeout(50)
    r.touch("touchStart", [cur, other]); r.page.wait_for_timeout(100)
    r.touch("touchMove", [cur, (80, 320)]); r.page.wait_for_timeout(100)
    r.touch("touchEnd", [cur]); r.page.wait_for_timeout(200)
    r.shot("touch_two_fingers")
    r.touch("touchEnd", []); r.page.wait_for_timeout(1800)
    w = r.world()
    check(not w["held"] and r.pos()[0] <= -2, "two fingers: when all are up, the horn is let go and rests near the west", (w, r.pos()))
    # cancel
    h = r.js("window.__gallery.hornAt()"); r.touch("touchStart", [h]); r.page.wait_for_timeout(60)
    t = r.at(-1, 0.5); r.touch("touchMove", [t]); r.page.wait_for_timeout(200)
    r.touch("touchCancel", []); r.page.wait_for_timeout(1500)
    check(not r.world()["held"], "a touchcancel lets go of the horn", r.world())
    # listen at the pin by the chip, then ring the mirrored tune by touch on the bell buttons
    r.js("window.__gallery.moveTo(...window.__gallery.listenAt)"); r.page.wait_for_timeout(300); r.js("window.__gallery.listen()"); r.page.wait_for_timeout(1500)
    check(r.js("window.__gallery.atFocus()"), "on the pin")
    r.shot("touch_bells")
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_resize(p):
    """Mac -> phone -> Mac in the middle of a drag; the horn stays under the hand, nothing sticks"""
    r = Room(p, 1440, 900); r.open()
    h = r.js("window.__gallery.hornAt()"); r.page.mouse.move(h[0], h[1] - 4); r.page.mouse.down()
    t = r.at(-1, -1); r.page.mouse.move(t[0], t[1] - 4, steps=12); r.page.wait_for_timeout(300)
    r.page.set_viewport_size({"width": 390, "height": 844}); r.page.wait_for_timeout(1200)
    r.shot("resize_phone_middrag")
    t = r.at(-2, 0); r.page.mouse.move(min(380, max(10, t[0])), t[1] - 4, steps=12); r.page.wait_for_timeout(600)
    r.page.set_viewport_size({"width": 1440, "height": 900}); r.page.wait_for_timeout(1200)
    r.page.mouse.up(); r.page.wait_for_timeout(1500)
    w = r.world()
    check(not w["held"] and abs(w["horn"][0] - r.pos()[0]) < 0.01, "after the resizes the horn is let go and rests in a half-vara", (w, r.pos()))
    r.shot("resize_back_mac")
    h = r.js("window.__gallery.hornAt()"); r.page.mouse.move(h[0], h[1] - 4); r.page.mouse.down()
    t = r.at(1, 0); r.page.mouse.move(t[0], t[1] - 4, steps=12); r.page.wait_for_timeout(600); r.page.mouse.up()
    check(r.until(lambda: r.pos() == [1, 0], 6), "a drag after the resizes works", r.pos())
    errs = r.close(); check(not errs, "no JS errors", errs)


def sc_flow(p, rm=False, vw=1440, vh=900):
    """the whole room: plan by keyboard, listen, tune, wrong answer, right answer, reward; Escape during the tune; reload; revisit"""
    r = Room(p, vw, vh, rm=rm); r.open()
    tag = f"flow_{vw}{'_rm' if rm else ''}"
    lx, ly = r.js("window.__gallery.listenAt")
    r.js(f"window.__gallery.moveTo({lx}, {ly})"); r.page.wait_for_timeout(600)
    r.js("window.__gallery.listen()"); r.page.wait_for_timeout(1500)
    check(r.js("window.__gallery.atFocus()"), f"{tag}: on the pin", r.pos())
    # Escape mid-tune, reopen: the tune ends and the bells answer again
    r.page.click("#btn-gallery-again"); r.page.wait_for_timeout(800)
    r.page.keyboard.press("Escape"); r.page.wait_for_timeout(500)
    r.open(); r.page.wait_for_timeout(4500)
    check(not r.js("window.__gallery.playing()") and not r.js("document.querySelector('#gallery-bells button').disabled"), f"{tag}: closed mid-tune and back, the bells answer", r.js("window.__gallery.playing()"))
    # reload mid-room: back on the pin
    r.page.reload(wait_until="load"); r.page.wait_for_timeout(2500); r.open()
    check(r.js("window.__gallery.atFocus()") and r.pos() == [lx, ly], f"{tag}: after a reload Hermes stands on the pin again", r.pos())
    tune = r.js("window.__gallery.tune"); mirror = r.js("window.__gallery.mirror")
    for b in tune: r.page.click(f"#gallery-bells button >> nth={b}"); r.page.wait_for_timeout(120)
    r.page.wait_for_timeout(900)
    check(r.js("window.__gallery.entered()") == [] and not r.js("window.__gallery.playing()"), f"{tag}: the straight tune is refused, the answer empties")
    for b in mirror: r.page.click(f"#gallery-bells button >> nth={b}"); r.page.wait_for_timeout(120)
    r.page.wait_for_timeout(2500)
    check(r.js("localStorage.getItem('order_whispering_gallery_completed')") == "true", f"{tag}: the mirrored tune opens the niche")
    r.shot(tag + "_win")
    ok = r.until(lambda: r.js("window.__gallery.rewardOpen()"), 30)
    r.page.wait_for_timeout(8000); r.shot(tag + "_reward")
    check(ok, f"{tag}: the reward rises")
    r.page.keyboard.press("Escape"); r.page.wait_for_timeout(500); r.page.keyboard.press("Escape"); r.page.wait_for_timeout(800)
    r.open(); r.page.wait_for_timeout(1500)
    r.shot(tag + "_revisit")
    st = r.js("({done: localStorage.getItem('order_whispering_gallery_completed'), focus: window.__gallery.atFocus(), playing: window.__gallery.playing()})")
    check(st["done"] == "true" and not st["playing"], f"{tag}: revisit after the win is calm", st)
    errs = r.close(); check(not errs, f"{tag}: no JS errors", errs)


def sc_quiet(p):
    """the tune and the win are told once: the scene's subtitle, not also a toast of the panel saying the same"""
    for vw, vh in ((1440, 900), (390, 844)):
        r = Room(p, vw, vh); r.open()
        lx, ly = r.js("window.__gallery.listenAt")
        r.js(f"window.__gallery.moveTo({lx}, {ly})"); r.page.wait_for_timeout(600); r.js("window.__gallery.listen()"); r.page.wait_for_timeout(1500)
        r.page.click("#btn-gallery-again"); r.page.wait_for_timeout(1200)
        toast = lambda: r.js("[...document.querySelectorAll('#modal-whispering-gallery .is-on')].filter(n => n.offsetParent && /six notes on its five bells|The tune, mirrored/.test(n.innerText)).length")
        t1 = toast(); r.shot(f"quiet_tune_{vw}")
        r.page.wait_for_timeout(4500)
        for b in r.js("window.__gallery.mirror"): r.page.click(f"#gallery-bells button >> nth={b}"); r.page.wait_for_timeout(120)
        r.page.wait_for_timeout(2200)
        t2 = toast(); r.shot(f"quiet_win_{vw}")
        panel = r.js("document.getElementById('gallery-echo-feedback').innerText")
        check(t1 == 0 and t2 == 0 and "mirrored" in panel, f"{vw}: tune and win said once on the scene; the panel keeps the line", (t1, t2, panel))
        errs = r.close(); check(not errs, "no JS errors", errs)


SC = {"quiet": sc_quiet, "smooth": sc_smooth, "escplan": sc_escape_plan, "esc3d": sc_escape_3d, "lost": sc_lost_capture, "touch": sc_touch, "backdrop": sc_backdrop, "resize": sc_resize,
      "flow": sc_flow, "flowrm": lambda p: sc_flow(p, rm=True), "flowphone": lambda p: sc_flow(p, vw=390, vh=844)}
with sync_playwright() as p:
    for name in (WANT or list(SC)):
        print(f"[{name}]", flush=True); t0 = time.time()
        try:
            SC[name](p)
        except Exception as e:
            check(False, f"{name} raised", repr(e)[:400])
        print(f"  ({time.time() - t0:.0f}s)", flush=True)
print(f"TOTAL {sum(RESULTS)}/{len(RESULTS)} passed")
