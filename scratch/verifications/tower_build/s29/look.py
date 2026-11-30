"""S29 first looks: python3 look.py [what] [mac|phone]. Screenshots in the scratchpad (tower/s29/look_<tag>)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s29"
PORT = 8929
WHAT = sys.argv[1] if len(sys.argv) > 1 else "all"
TAGS = [sys.argv[2]] if len(sys.argv) > 2 else ["mac"]
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
SEEN = {"order_cold_dome_howto": "seen", "order_cold_dome_cine_intro": "seen"}
H.serve(PORT, ["s29"])
with sync_playwright() as p:
    for tag in TAGS:
        vw, vh = SIZES[tag]
        w = H.walk(p, os.path.join(OUT, "look_" + tag), H.peak_state(extra=SEEN), PORT, vw, vh)
        w.open(); js = w.js
        js("window.PEAK_OPENERS[49]()"); w.wait(3500)
        print(tag, "open:", js("getComputedStyle(document.getElementById('modal-cold-dome')).display"), js("window.__colddome.world()"))
        print(" state", js("window.__colddome.state()"))
        w.shot("part1")
        if WHAT in ("all", "film"):
            for i in range(3):
                js("window.__colddome.pinShot('opening', %d, 0.5)" % i); w.wait(900); w.shot("film_open_%d" % i)
            js("window.__colddome.unpin()"); w.wait(600)
        if WHAT in ("all", "dome"):
            js("window.__colddome.setDome(-20)"); w.wait(1200); w.shot("dome_m20")
        js("window.__colddome.setDome(-4)"); w.wait(2600); w.shot("dome_home")
        print(" after home", js("window.__colddome.state()"))
        w.wait(3500); w.shot("room_start")
        for a, b in (("I", "IV"), ("IV", "VII"), ("VII", "V")):
            print("  aim", a, b, js("window.__colddome.aimAt('%s','%s')" % (a, b))); w.wait(700)
        w.wait(600); w.shot("room_three")
        print(" chain", js("window.__colddome.state().chain"))
        js("window.__colddome.setPlan(true)"); w.wait(1800); w.shot("plan")
        js("window.__colddome.setPlan(false)"); w.wait(1500)
        js("window.__colddome.aimAt('I','III')"); w.wait(1200); w.shot("dead_III")
        js("window.__colddome.aimAt('I','IV')"); w.wait(500)
        if WHAT in ("all", "win"):
            js("window.__colddome.aimAt('V','shelf')"); w.wait(1200); w.shot("heating")
            w.wait(2500); w.shot("won")
            w.wait(4500); w.shot("film_end_0"); w.wait(7000); w.shot("film_end_1")
            w.wait(8000); w.shot("reward")
            print(" end", js("window.__colddome.state()"), js("window.__colddome.rewardOpen()"))
        print(" errors", w.errors[:8])
        w.close()
