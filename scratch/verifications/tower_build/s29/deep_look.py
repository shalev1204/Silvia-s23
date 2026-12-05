"""Station 29 deep pass: quick looks at the room (no checks). usage: python3 deep_look.py <what> [mac|phone] [port]
what: dome | room | win"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H
from playwright.sync_api import sync_playwright
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s29"
WHAT = sys.argv[1] if len(sys.argv) > 1 else "dome"
VIEW = sys.argv[2] if len(sys.argv) > 2 else "mac"
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8961
VW, VH = (1440, 900) if VIEW == "mac" else (390, 844)
H.serve(PORT, [])
SEEN = {"order_cold_dome_cine_intro": "seen", "order_cold_dome_howto": "seen", "order_peak_watch_skipped_49": "true"}
with sync_playwright() as p:
    extra = dict(SEEN)
    if WHAT in ("room", "win"): extra["order_cold_dome_slit"] = "true"
    w = H.walk(p, os.path.join(OUT, "look_%s_%s" % (WHAT, VIEW)), H.peak_state(extra=extra), PORT, VW, VH)
    for f in os.listdir(w.out):
        if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    js = w.js
    w.open(); js("window.PEAK_OPENERS[49]()"); w.wait(5000)
    D = "window.__colddome"
    if WHAT == "dome":
        w.shot("dome_start")
        for deg in (-20, 0.0, 35):
            js("%s.peekDome(%f)" % (D, deg)); w.wait(900); w.shot("dome_%d" % int(deg))
    elif WHAT == "film":
        for which, n in (("opening", 3), ("ending", 2)):
            for i in range(n):
                js(D + ".pinShot('%s', %d, 0.5)" % (which, i)); w.wait(700); w.shot("%s_%d" % (which, i))
        js(D + ".unpin()")
    elif WHAT == "room":
        w.wait(1500); w.shot("room_frost"); print(js(D + ".state()"))
        c = js(D + ".mirrorAt('I')"); w.page.mouse.move(c[0], c[1]); w.page.mouse.down(); w.wait(250); w.shot("room_melting"); w.wait(700); w.page.mouse.up(); w.wait(300); w.shot("room_clear")
        b = js(D + ".detents('I').filter(x => x.to === 'IV')[0].deg"); js(D + ".setMirror('I', %f)" % (b - 5)); w.wait(200)
        js("(() => { const d = %s; })()" % D)
        js(D + ".turnBy('I', 1)"); w.wait(500); w.shot("room_near_IV"); print(js(D + ".state().near"))
        js(D + ".aimAt('I','IV')"); w.wait(900); w.shot("room_I_IV"); print(js(D + ".state().chain"))
        js(D + ".aimAt('IV','VII')"); js(D + ".aimAt('VII','V')"); w.wait(1200); w.shot("room_to_V")
        js(D + ".setPlan(true)"); w.wait(1800); w.shot("room_plan"); js(D + ".setPlan(false)"); w.wait(1200)
    elif WHAT == "win":
        w.wait(1200)
        for a, b in (("I", "IV"), ("IV", "VII"), ("VII", "V")): js(D + ".aimAt('%s','%s')" % (a, b)); w.wait(500)
        w.shot("before_last")
        js(D + ".aimAt('V','shelf')"); w.wait(900); w.shot("heating_1"); w.wait(900); w.shot("heating_2")
        for i in range(8): w.wait(700); w.shot("win_%d" % i)
        w.wait(4000); w.shot("film_a"); w.wait(6000); w.shot("film_b"); w.wait(7000); w.shot("reward")
    print([e for e in w.errors if "favicon" not in e][:5])
    w.close()
