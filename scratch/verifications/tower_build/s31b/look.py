"""The bridge memory: a quick look at each beat, pinned through the hook (no real input: probe.py does that).
python3 look.py [mac|phone] [beat ...]     Pictures: <scratchpad>/tower/s31b/look_<size>/"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8932
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31b"
args = sys.argv[1:]
size = "phone" if "phone" in args else "mac"
beats = [a for a in args if a not in ("mac", "phone")] or ["fire", "bridge", "run", "wave", "break", "throw", "short", "fall", "lines"]
vw, vh = (390, 844) if size == "phone" else (1440, 900)
H.serve(PORT, ["s31b"])
with sync_playwright() as p:
    w = H.walk(p, os.path.join(OUT, "look_" + size), H.peak_state("s29", "s30"), PORT, vw, vh)
    for f in os.listdir(w.out):
        if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    w.open()
    js = w.js
    F = lambda n, dt=1 / 30: js("([n, dt]) => window.__bridgememory.frames(n, dt)", [n, dt])
    st = lambda: js("window.__bridgememory.state()")
    print("api", js("typeof window.BridgeMemory + ' ' + Object.keys(window.BridgeMemory).join(',')"))
    js("window.__got = null; window.BridgeMemory.play({ from: 'look', onDone: r => { window.__got = r; } })"); w.wait(1200)
    s = st(); print("start", {k: s[k] for k in ("stage", "mode", "gl", "replay", "listeners")}, js("window.__bridgememory.world()"))
    if "fire" in beats:
        js("window.__bridgememory.go('fire')"); F(75); w.wait(500); w.shot("fire_date")
        F(40); w.wait(300); w.shot("fire_late")
    if "bridge" in beats:
        js("window.__bridgememory.go('bridge')"); F(8); w.wait(400); w.shot("bridge")
    if "run" in beats:
        js("window.__bridgememory.go('run')"); F(60); w.wait(300); w.shot("run_ghost")
        js("window.__bridgememory.hold(true)"); F(70); w.wait(300); w.shot("run_running"); print("run", st()["u"], st()["steps"])
    if "wave" in beats:
        js("window.__bridgememory.go('wave')"); js("window.__bridgememory.hold(true)"); F(30); w.wait(200); w.shot("wave_warn"); print("warn", st()["wave"], st()["ghost"])
        js("window.__bridgememory.hold(false)"); F(40); w.wait(200); w.shot("wave_grip"); print("grip", st()["wave"], st()["grip"])
        F(60); js("window.__bridgememory.go('wave')"); js("window.__bridgememory.hold(true)"); F(62); w.wait(200); w.shot("wave_stumble"); print("stumble", st()["wave"], st()["stumbles"])
        js("window.__bridgememory.hold(false)"); F(90)
    if "break" in beats:
        js("window.__bridgememory.go('break')"); F(9); w.wait(200); w.shot("break_crack")
        F(30); w.wait(200); w.shot("break_slow")
    if "throw" in beats:
        js("window.__bridgememory.go('throw')"); F(50); w.wait(300); w.shot("throw_ghost"); print("hermes at", js("window.__bridgememory.hermesAt()"))
        js("window.__bridgememory.gfx() && (window.__s = 1)"); js("(() => { const h = window.__bridgememory; h.hold(false); })()")
    if "short" in beats:
        js("window.__bridgememory.go('throw')"); F(10)
        print("short throw reach:", js("window.__bridgememory.throwAt(0.3, 0)")); F(22); w.wait(200); w.shot("short_flight")
        F(40); w.wait(200); w.shot("short_steady"); print("steady", st()["sub"], st()["short"])
        F(60); print("again", st()["sub"], st()["short"], st()["need"])
    if "fall" in beats:
        js("window.__bridgememory.go('throw')"); F(10)
        print("throw reach:", js("window.__bridgememory.throwAt(0.8, 4)")); F(25); w.wait(200); w.shot("throw_flight")
        F(40); w.wait(200); w.shot("caught"); print("after throw", st()["stage"], st()["t"])
        for i, n in enumerate((30, 30, 30, 30, 30, 25)):
            F(n); w.wait(200); w.shot("fall_%d" % (i + 1))
        print("fall", st()["stage"], st()["t"], st()["white"])
    if "lines" in beats:
        js("window.__bridgememory.go('white')"); F(100); w.wait(300)
        for i in range(4):
            F(70); w.wait(300); w.shot("line_%d" % i); print("line", st()["line"], st()["stage"])
            js("window.__bridgememory.advance()"); F(34)
        F(60); w.wait(300)
        print("end", st(), js("window.__got"), "root left:", js("!!document.getElementById('bridge-memory')"))
    print("ERRORS", [e for e in w.errors])
    w.b.close()
