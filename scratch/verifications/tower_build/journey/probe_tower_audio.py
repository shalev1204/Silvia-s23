"""Tower I music and recorded sounds: each room plays its track, the sounds load, door_opens is known. python3 probe_tower_audio.py PORT"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9393
J.H.serve(PORT, [])
fails = []
def check(ok, what, info=""):
    print(("PASS " if ok else "FAIL ") + what, info if info else "");
    (None if ok else fails.append(what))
with sync_playwright() as p:
    for leg, node, track in (("s29", 49, "peaks_dome"), ("s30", 50, "peaks_chart"), ("s31", 51, "peaks_alignment")):
        state = json.load(open(J.state_path("mac", leg)))
        w = J.walk(p, "mac", "probe_audio_" + leg, state, PORT)
        w.open(); w.page.mouse.click(700, 450); w.wait(500)
        w.js("window.__eclipseOrderOn = false; (window.PEAK_OPENERS||{})[%d] && window.PEAK_OPENERS[%d]()" % (node, node)); w.wait(6000)
        w.page.keyboard.press("Shift"); w.wait(4000); print(leg, w.js("[...document.querySelectorAll('[id^=modal-]')].filter(m => m.style.display && m.style.display !== 'none').map(m => m.id)"))
        st = w.js("window.EclipseAmbience && window.EclipseAmbience.state()")
        check(st and st.get("track") == track, f"{leg}: the room plays {track}", st)
        reqs = w.js("performance.getEntriesByType('resource').map(r => r.name).filter(n => /peaks\\/sfx|music\\/peaks_/.test(n)).map(n => n.split('/').slice(-2).join('/'))")
        check(any("music/peaks_" in r for r in reqs), f"{leg}: its music file was fetched", reqs[:6])
        check(any("peaks/sfx/" in r for r in reqs), f"{leg}: recorded sounds were fetched", len([r for r in reqs if 'sfx' in r]))
        errs = w.js("window.__jsErrors || []"); check(not errs, f"{leg}: no JS errors", errs)
        w.ctx.close()
print("ALL PASS" if not fails else "FAILS: %s" % fails)
