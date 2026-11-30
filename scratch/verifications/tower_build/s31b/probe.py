"""The bridge memory (s31b): the probe. Plays the whole scene with REAL input on a Mac (1440×900, mouse; then keys only) and a
phone (390×844, one finger through the browser's own touch input), then the four still plates (reduced motion, and without
WebGL), saves pictures of every beat and prints what it finds. The hook is only read (state, where things are), never driven,
except `force()` for the no-WebGL plates.
python3 probe.py [mac] [keys] [phone] [reduced] [flat]     (no word: everything)
Pictures: <scratchpad>/tower/s31b/<part>/"""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8932
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31b"
WHAT = sys.argv[1:] or ["mac", "keys", "phone", "reduced", "flat"]
results = []
LINES = ["I went back into the fire for his charts. I would go back again.",
         "He called my name from the edge until dark. I heard every time. I could not make a sound.",
         "The Servant found me days later, walking the dry river with the disc in my arms, and I did not know my own name. I know it now.",
         "I thought the gorge had kept you. It only kept you waiting."]


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:220]) if detail and not ok else ""))


class Hand:
    """One way of touching the scene: a mouse, a finger, or the Space bar."""
    def __init__(self, w, kind):
        self.w = w; self.kind = kind; self.pg = w.page; self.at = [0, 0]
        if kind == "touch":
            self.cdp = w.ctx.new_cdp_session(w.page)
            self.cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    def _touch(self, kind, pts):
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": 1, "radiusX": 6, "radiusY": 6, "force": 1} for x, y in pts]})
    def down(self, x, y):
        self.at = [x, y]
        if self.kind == "mouse": self.pg.mouse.move(x, y); self.pg.mouse.down()
        elif self.kind == "touch": self._touch("touchStart", [(x, y)])
        else: self.pg.keyboard.down("Space")
    def move(self, x, y, steps=10, pause=30):
        x0, y0 = self.at
        for k in range(1, steps + 1):
            px, py = x0 + (x - x0) * k / steps, y0 + (y - y0) * k / steps
            if self.kind == "mouse": self.pg.mouse.move(px, py)
            elif self.kind == "touch": self._touch("touchMove", [(px, py)])
            self.w.wait(pause)
        self.at = [x, y]
    def up(self):
        if self.kind == "mouse": self.pg.mouse.up()
        elif self.kind == "touch": self._touch("touchEnd", [])
        else: self.pg.keyboard.up("Space")
    def tap(self, x, y):
        self.down(x, y); self.w.wait(90); self.up()


def scene(w, kind, vw, vh, label):
    js = w.js
    st = lambda: js("window.__bridgememory.state()")
    world = lambda: js("window.__bridgememory.world()")
    hand = Hand(w, kind)
    def until(cond, secs=60, step=70):
        t0 = time.time()
        while time.time() - t0 < secs:
            s = st()
            if cond(s): return s
            w.wait(step)
        return None
    cx, cy, m = vw / 2, vh * 0.62, min(vw, vh)
    js("window.__keys = []; document.addEventListener('keydown', e => window.__keys.push(e.key))")
    canv0 = js("document.querySelectorAll('canvas').length")
    check(js("window.BridgeMemory.seen()") is False and js("window.BridgeMemory.playing()") is False, label + ": nothing plays, nothing seen yet")
    js("window.__got = null; window.BridgeMemory.play({ from: 'probe', onDone: r => { window.__got = r; } })")
    s = st()
    check(s["playing"] and s["stage"] == "fire" and s["mode"] == "live" and s["gl"] and not s["replay"] and not s["skip"], label + ": the memory opens in 3D, with no Skip the first time", str(s)[:200])
    check(js("(() => { const r = document.getElementById('bridge-memory'); const z = +getComputedStyle(r).zIndex; const b = r.getBoundingClientRect(); return z > 1000040 && b.width >= innerWidth && b.height >= innerHeight && r.parentNode === document.body; })()"),
          label + ": the overlay covers the whole window, above everything")
    # ---- 1 the fire
    until(lambda s: s["stage"] != "fire" or s["t"] > 2.9); w.shot("1_fire_date")
    check(js("+getComputedStyle(document.querySelector('.bm-date')).opacity") > 0.8 and js("document.querySelector('.bm-date').textContent") == "Autumn 1971.", label + ": «Autumn 1971.» is on the screen")
    w.page.keyboard.press("Escape"); w.wait(150)
    check(st()["playing"] and js("window.__got") is None, label + ": Escape does not skip the first time")
    until(lambda s: "bridge" in s["seen"] and (s["stage"] == "run" or s["t"] > 4.95)); w.wait(350); w.shot("2_bridge")
    s = until(lambda s: s["stage"] == "run" and s["ghost"] == "run", 30)
    check(s is not None, label + ": the ghost hand shows how to run", str(st())[:160]); w.wait(700); w.shot("3_run_ghost")
    check(js("+getComputedStyle(document.querySelector('.bm-date')).opacity") < 0.05, label + ": the date is gone: nothing is written on the run")
    # ---- 2 the run: wave 1 let go in time, wave 2 run through it (a stumble), wave 3 let go
    u0 = st()["u"]; hand.down(cx, cy)
    s = until(lambda s: s["speed"] > 1.2, 20); check(s is not None and s["holding"] and s["ghost"] == "", label + ": holding makes her run, and the ghost hand goes", str(st())[:160])
    w.wait(500); w.shot("4_running")
    s = until(lambda s: s["wave"]["phase"] == "warn", 40); check(s is not None and s["wave"]["n"] == 0, label + ": the first tremor is announced", str(st())[:160])
    w.wait(650); s = st(); w.shot("5_wave1_warn")
    check(s["ghost"] == "letgo" and js("document.getElementById('bridge-memory').classList.contains('is-tremor')"), label + ": «Let go» is shown on the first wave, and the edges of the picture shake", str(s)[:200])
    hand.up()
    s = until(lambda s: s["wave"]["phase"] == "buck" and s["grip"] > 0.85, 20); w.wait(300); w.shot("6_wave1_grip")
    check(s is not None and s["stumbles"] == 0 and s["speed"] < 0.4, label + ": she lets go and steadies herself against the parapet: no stumble", str(st())[:200])
    until(lambda s: s["wave"]["n"] == 1 and s["wave"]["phase"] == "", 20)
    hand.down(cx, cy)
    s = until(lambda s: s["stumbles"] == 1, 40); ub = st()["u"]; w.wait(450); w.shot("7_wave2_stumble")
    check(s is not None and s["wave"]["n"] == 1, label + ": running through the second wave makes her stumble once", str(st())[:200])
    s = until(lambda s: s["wave"]["n"] == 2 and s["wave"]["phase"] == "", 20)   # still holding: she must not stumble twice
    check(s is not None and s["stumbles"] == 1 and ub - s["u"] < 0.05 and s["u"] > 0.28, label + ": a stumble costs a few steps, never more", str(st())[:200])
    s = until(lambda s: s["wave"]["phase"] == "warn" and s["wave"]["n"] == 2, 40); w.wait(500); hand.up()
    check(s is not None and st()["ghost"] != "letgo", label + ": the third tremor is announced, with no hand this time")
    until(lambda s: s["wave"]["n"] == 3, 20); hand.down(cx, cy)
    # ---- 3 the break
    UB = js("window.__bridgememory.data.breakAt")
    s = until(lambda s: s["stage"] == "break", 40); check(s is not None and s["stumbles"] == 1 and s["u"] >= UB - 0.001 and u0 < 0.1, label + ": three steps from him the keystone of the middle arch breaks", str(st())[:200])
    w.wait(250); w.shot("8_break"); hand.up()
    s = until(lambda s: s["stage"] == "throw", 20); wd = world()
    check(s is not None and s["slow"] < 0.06 and wd["hands"] and wd["caseInHands"] and not wd["her"], label + ": time almost stops, and the case is in her hands", str(wd)[:200])
    check("stone_break" in s["heard"] and "rope_snap" not in s["heard"] and "tremor" in s["heard"] and "high_note" in s["heard"], label + ": the stone break, the tremors and the one high note were asked for", str(s["heard"]))
    s = until(lambda s: s["ghost"] == "throw", 20); check(s is not None, label + ": the ghost hand shows the throw"); w.wait(1500); w.shot("9_throw_ghost")
    hm = js("window.__bridgememory.hermesAt()"); check(hm and 0 < hm[0] < vw and 0 < hm[1] < vh * 0.6, label + ": he is in the picture, on the far edge", str(hm))
    # ---- 4 the throw: one that falls short, then one that reaches
    ax, ay = vw / 2, vh * 0.5
    if kind == "keys":
        hand.down(0, 0); until(lambda s: s["power"] > 0.14, 10, 25); hand.up(); w.shot("10_aim_short")   # a short press of Space is a short throw
    else:
        hand.down(ax, ay); hand.move(ax + 4, ay + 0.1 * m); w.wait(250); s = st(); w.shot("10_aim_short")
        check(0.25 < s["power"] < 0.45 and world()["arc"], label + ": a small pull draws a small arc", str(s["power"])); hand.up()
    s = until(lambda s: s["sub"] == "steady", 20); w.wait(700); w.shot("11_steady")
    check(s is not None and s["throws"] == 1 and s["stage"] == "throw" and js("document.getElementById('bridge-memory').classList.contains('is-steady')"), label + ": the short throw is not lost: the memory steadies", str(st())[:200])
    s = until(lambda s: s["sub"] == "aim" and s["short"] == 1, 20); wd = world()
    check(s is not None and wd["caseInHands"] and s["need"] < 0.5, label + ": the moment comes again, a little kinder", str(st())[:200])
    txt = js("document.getElementById('bridge-memory').innerText").lower()
    check(not any(b in txt for b in ("wrong", "fail", "missed", "try again")), label + ": nothing on the screen says she was wrong")
    if kind == "keys":
        hand.down(0, 0); until(lambda s: s["power"] > 0.85, 10); w.shot("12_aim_reach"); hand.up()
    else:
        hand.down(ax, ay); hand.move(ax - 0.05 * m, ay + 0.27 * m, 14); w.wait(300); s = st(); w.shot("12_aim_reach")
        check(s["power"] > 0.8 and s["angle"] > 3, label + ": a long pull, down and to the left, aims far and a little right", str((s["power"], s["angle"]))); hand.up()
    s = until(lambda s: s["sub"] == "flight" and s["throws"] == 2, 10); w.wait(500); w.shot("13_flight")
    check(s is not None and world()["caseFlying"], label + ": the case flies")
    # ---- 5 the fall
    s = until(lambda s: s["stage"] == "fall", 20); check(s is not None, label + ": any throw that reaches lands in his arms")
    until(lambda s: s["t"] > 0.5, 10); wd = world(); w.shot("14_caught"); check(wd["heldByHim"] and not wd["caseFlying"], label + ": he holds the case", str(wd)[:160])
    for t, n in ((1.9, "15_fall_a"), (3.2, "16_fall_b"), (4.3, "17_fall_name"), (5.4, "18_fall_c"), (6.3, "19_fall_white")):
        until(lambda s, t=t: s["stage"] != "fall" or s["t"] >= t, 20); w.shot(n)
        if n == "17_fall_name":
            check(js("+getComputedStyle(document.querySelector('.bm-name')).opacity") > 0.6 and js("document.querySelector('.bm-name').textContent") == "Aurelia!", label + ": his voice calls her name once, and it is written above him at the edge")
            wd = world(); check(wd["cam"][1] < -1 and not wd["her"] and not wd["hands"] and wd["sheets"] > 0, label + ": the picture tilts up to the red sky, her maps whirl away: no body is ever shown", str(wd)[:160])
    # ---- 6 the lines
    s = until(lambda s: s["stage"] == "lines" and s["line"] == 0, 30); check(s is not None and not s["gl"], label + ": the sand rises, then white and a pale ground; the 3D scene is already gone", str(st())[:120])
    shown = lambda: js("[document.querySelector('.bm-line').textContent, +getComputedStyle(document.querySelector('.bm-lines')).opacity, document.querySelector('.bm-who').textContent]")
    for i in range(4):
        s = until(lambda s, i=i: s["line"] == i, 30); t0 = time.time()
        until(lambda s: False, 2.6); got = shown(); w.shot("2%d_line_%d" % (i, i))
        check(got[0] == LINES[i] and got[1] > 0.9 and got[2].lower().startswith("hermes" if i == 3 else "aurelia"), label + ": line %d is on the pale ground, whole" % (i + 1), str(got))
        if i == 1:   # this one is left alone: it goes on by itself after its six seconds
            s = until(lambda s: s["line"] == 2, 20); check(s is not None and 5 < time.time() - t0 < 16, label + ": a line left alone goes on by itself", "%.1f s" % (time.time() - t0))
        elif kind == "keys": w.page.keyboard.press("Space")
        else: hand.tap(cx, cy)
    s = until(lambda s: not s["playing"], 30)
    got = js("window.__got")
    check(s is not None and got == {"throws": 2, "skipped": False}, label + ": it ends and tells its caller { throws: 2, skipped: false }", str(got))
    check(js("!document.getElementById('bridge-memory')") and js("document.querySelectorAll('canvas').length") == canv0 and js("localStorage.getItem('order_bridge_memory')") == "seen" and js("window.BridgeMemory.seen()"),
          label + ": the overlay and its canvas are gone, and the memory is marked as seen")
    js("window.__keys = []"); w.page.keyboard.press("j"); w.wait(100)
    check(js("window.__keys") == ["j"], label + ": the keys are given back to the Hub", str(js("window.__keys")))
    # ---- a second visit can be skipped
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })"); w.wait(900)
    s = st(); w.shot("30_replay_skip"); check(s["replay"] and s["skip"], label + ": on a second visit there is a Skip button")
    js("window.__keys = []"); w.page.keyboard.press("j"); w.wait(80)
    check(js("window.__keys") == [], label + ": while it plays, the Hub underneath hears no key")
    if kind == "touch": hand.tap(*js("(() => { const b = document.querySelector('.bm-skip').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()"))
    elif kind == "keys": w.page.keyboard.press("Escape")
    else: w.page.click(".bm-skip")
    w.wait(400)
    check(js("window.__got") == {"throws": 0, "skipped": True} and not st()["playing"], label + ": Skip ends it at once: { throws: 0, skipped: true }", str(js("window.__got")))
    js("window.BridgeMemory.reset()"); check(js("window.BridgeMemory.seen()") is False, label + ": reset() forgets it")


def plates(w, vw, vh, label, flat):
    js = w.js; st = lambda: js("window.__bridgememory.state()")
    if flat: js("window.__bridgememory.force('flat')")
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })"); w.wait(1200)
    s = st(); check(s["stage"] == "plate1" and s["mode"] == ("flat" if flat else "still") and s["gl"] == (not flat), label + ": four still plates instead of the moving scene", str(s)[:160])
    vis = lambda c: js("(c) => { const b = document.querySelector(c); return !!b && !b.hidden && b.getBoundingClientRect().height >= 44; }", c)
    for n in (1, 2, 3):
        w.wait(900); w.shot("plate_%d" % n); s = st()
        check(s["stage"] == "plate%d" % n, label + ": plate %d" % n, s["stage"])
        if n == 1: check(js("+getComputedStyle(document.querySelector('.bm-date')).opacity") > 0.8, label + ": the date is on the first plate")
        if n < 3: check(vis(".bm-go") and not vis(".bm-throw"), label + ": plate %d has «Go on»" % n); w.page.click(".bm-go")
        else:
            check(vis(".bm-throw") and not vis(".bm-go") and js("document.querySelector('.bm-throw').textContent") == "Throw the case", label + ": the third plate has one button, «Throw the case»")
            w.page.keyboard.press("Enter")   # the button has the focus
    w.wait(1400); w.shot("plate_4"); s = st()
    check(s["stage"] == "plate4" and s["throws"] == 1 and not vis(".bm-throw"), label + ": the throw is one press, and the fourth plate follows", str(s)[:120])
    check(not js("document.getElementById('bridge-memory').classList.contains('is-tremor')"), label + ": nothing shakes")
    t0 = time.time()
    while time.time() - t0 < 30 and st()["stage"] != "lines": w.wait(200)
    for i in range(4):
        t0 = time.time()
        while time.time() - t0 < 20 and st().get("line") != i: w.wait(150)
        w.wait(1500); w.shot("plate_line_%d" % i)
        check(js("document.querySelector('.bm-line').textContent") == LINES[i], label + ": line %d" % (i + 1))
        w.page.keyboard.press("Space")
    t0 = time.time()
    while time.time() - t0 < 20 and st()["playing"]: w.wait(150)
    check(js("window.__got") == {"throws": 1, "skipped": False}, label + ": it ends with { throws: 1, skipped: false }", str(js("window.__got")))
    js("window.__bridgememory.force(null); window.BridgeMemory.reset()")


H.serve(PORT, ["s31b"])
with sync_playwright() as p:
    for part in WHAT:
        vw, vh = (390, 844) if part == "phone" else (1440, 900)
        w = H.walk(p, os.path.join(OUT, part), H.peak_state("s29", "s30"), PORT, vw, vh)
        for f in os.listdir(w.out):
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
        if part == "reduced": w.page.emulate_media(reduced_motion="reduce")
        print("\n==== " + part); w.open()
        try:
            if part in ("mac", "keys", "phone"): scene(w, {"mac": "mouse", "keys": "keys", "phone": "touch"}[part], vw, vh, part)
            else: plates(w, vw, vh, part, part == "flat")
        except Exception as e:
            check(False, part + ": the probe ran to its end", repr(e)[:300])
        errs = [e for e in w.errors]
        check(not errs, part + ": no page or console errors", errs[:4])
        w.b.close()
bad = [r for r in results if not r[0]]
print("\n%d checks, %d failed" % (len(results), len(bad)))
for r in bad: print("  FAILED:", r[1])
