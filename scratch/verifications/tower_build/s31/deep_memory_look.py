"""S31 deep pass · the room played through the REAL bridge memory (s31b, not this room's file) with the mouse: the pin goes in,
the tremor, the run (let go at the first tremor, run through the second, let go at the third), the throw, the fall, the four
lines, and back on the terrace: the disc, his last move. Pictures every few seconds, and the time it takes. Port 8984."""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8984
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s31/memory"
A, B = "window.__alignment", "window.__bridgememory"
SEED = {"order_peak_watch_skipped_51": "true", "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen", "order_alignment_plumb": "still", "order_alignment_dial": "set",
        "order_alignment_pin_out": "true", "order_alignment_moves": "1", "order_alignment_gesture_seen": "true"}
H.serve(PORT, [])
with sync_playwright() as p:
    vw, vh = 1440, 900
    w = H.walk(p, OUT, H.peak_state("s29", "s30", extra=SEED), PORT, vw, vh)
    for f in os.listdir(w.out):
        if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    w.open(); w.wait(800); w.js("window.PEAK_OPENERS[51]()"); w.wait(4500)
    st = lambda: w.js(B + ".state()")
    def until(fn, secs=30, step=120):
        t0 = time.time()
        while time.time() - t0 < secs:
            s = st()
            if fn(s): return s
            w.wait(step)
        return None
    m = w.page.mouse
    w.js(A + ".setRing(1, 354)"); w.wait(900)
    a = w.js(A + ".at()"); pin, hole = a["pin"], a["rings"][1]["pinHole"]
    m.move(pin[0], pin[1]); w.wait(100); m.down(); w.wait(100)
    for k in range(1, 13): m.move(pin[0] + (hole[0] - pin[0]) * k / 12, pin[1] + (hole[1] - pin[1]) * k / 12); w.wait(26)
    w.wait(200); m.up(); t0 = time.time(); w.wait(900); w.shot("pin_in_tremor")
    s = until(lambda s: s["playing"], 12); print("memory starts %.1f s after the pin" % (time.time() - t0), s and s["stage"], s and s["mode"])
    w.wait(2500); w.shot("fire"); w.wait(3500); w.shot("fire_b")
    s = until(lambda s: s["stage"] == "run", 40); print("the run begins at %.1f s" % (time.time() - t0)); w.wait(1200); w.shot("run_ghost")
    cx, cy = vw / 2, vh * 0.6
    m.move(cx, cy); m.down(); w.wait(1500); w.shot("running")
    until(lambda s: s["wave"]["phase"] == "warn", 40); w.wait(600); w.shot("wave1_warn"); m.up()
    until(lambda s: s["wave"]["n"] == 1 and s["wave"]["phase"] == "", 20); m.down()
    until(lambda s: s["wave"]["n"] == 2 and s["wave"]["phase"] == "", 40); w.shot("after_wave2")
    until(lambda s: s["wave"]["phase"] == "warn" and s["wave"]["n"] == 2, 40); w.wait(500); m.up()
    until(lambda s: s["wave"]["n"] == 3, 20); m.down()
    s = until(lambda s: s["stage"] == "break", 40); print("the break at %.1f s · stumbles %s" % (time.time() - t0, s and s["stumbles"])); w.wait(300); w.shot("break"); m.up()
    until(lambda s: s["stage"] == "throw", 20); until(lambda s: s["ghost"] == "throw", 20); w.wait(1200); w.shot("throw_ghost")
    mm = min(vw, vh); ax, ay = vw / 2, vh * 0.5
    m.move(ax, ay); m.down(); 
    for k in range(1, 15): m.move(ax - 0.05 * mm * k / 14, ay + 0.27 * mm * k / 14); w.wait(25)
    w.wait(300); w.shot("aim"); m.up()
    s = until(lambda s: s["stage"] == "fall", 20); print("the fall at %.1f s · throws %s" % (time.time() - t0, s and s["throws"]))
    for n in range(4): w.wait(1700); w.shot("fall_%d" % n)
    until(lambda s: s["stage"] == "lines", 30); print("the lines at %.1f s" % (time.time() - t0))
    for i in range(4):
        until(lambda s, i=i: (not s["playing"]) or s["line"] >= i, 30); w.wait(2600); w.shot("line_%d" % i)
        print("   line %d: %s" % (i + 1, w.js("(document.querySelector('.bm-who') || {}).textContent + ' · ' + (document.querySelector('.bm-line') || {}).textContent")))
    t1 = time.time()
    while time.time() - t1 < 60 and st()["playing"]: w.wait(300)
    print("back on the terrace %.1f s after the pin (the four lines left to go on by themselves)" % (time.time() - t0)); w.wait(1200); w.shot("terrace_again")
    s = w.js(A + ".state()"); print("room:", s["phase"], "memory", s["memory"], "pin", s["pin"])
    for _ in range(60):
        if w.js(A + ".state().discs"): break
        w.wait(250)
    w.wait(2500); w.shot("her_disc")
    for _ in range(80):
        if w.js(A + ".state().lastDone"): break
        w.wait(250)
    w.shot("last_move"); s = w.js(A + ".state()"); print("room:", s["phase"], "discs", s["discs"], "lastDone", s["lastDone"], "moves", s["moves"])
    w.flush(); print("errors:", [e for e in w.errors if "favicon" not in e][:4]); w.ctx.close()
