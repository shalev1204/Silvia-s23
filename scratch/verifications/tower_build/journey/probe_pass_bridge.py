"""4 Dec: the pass music on the map of the Peaks, the bridge music in the memory of the Southern Bridge (no hush), and the
gore of an open room shows its card instead of opening it; the Wire button says Peaks once the Dome is won. PORT 9394"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = 9394
J.H.serve(PORT, [])
fails = []
def check(ok, what, info=""):
    print(("PASS " if ok else "FAIL ") + what, "" if ok else info); (None if ok else fails.append(what))
with sync_playwright() as p:
    state = json.load(open(J.state_path("mac", "s29")))
    state["order_active_map_path"] = "peaks"
    w = J.walk(p, "mac", "probe_pass_bridge", state, PORT)
    w.open(); w.js('performance.setResourceTimingBufferSize(5000)'); w.page.mouse.click(700, 450); w.wait(500)
    w.js("window.__eclipseOrderOn = false; window.switchMapPath && window.switchMapPath('peaks')"); w.page.keyboard.press("Shift"); w.wait(5000)
    st = w.js("window.EclipseAmbience.state()")
    check(st["track"] == "peaks_pass", "the map of the Peaks plays the pass", st)
    # gore of an open room: card, not the room
    g = w.js("(() => { const g = document.querySelector('.td-gore[data-node=\"49\"]'); return g ? g.getAttribute('class') : null; })()")
    if g and ("is-open" in g or "is-won" in g):
        w.js("document.querySelector('.td-gore[data-node=\"49\"]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); w.wait(1200)
        opened = w.js("(() => { const m = document.getElementById('modal-cold-dome'); return !!(m && m.style.display !== 'none' && m.offsetWidth); })()")
        check(not opened and w.js("document.getElementById('insp-title').innerText") == "The Cold Dome", "a tap on an open gore shows its card and leaves the room shut", (opened, g))
    else:
        print("skip gore check, gore state:", g)
    w.js("window.BridgeMemory && window.BridgeMemory.play({ from: 'probe' })"); w.wait(10000)
    st = w.js("window.EclipseAmbience.state()")
    check(st["track"] == "peaks_bridge" and not st["hushed"], "the memory of the bridge plays its own music", st)
    codes = w.js("Promise.all(['pass', 'bridge'].map(n => fetch('./assets/audio/stage/music/peaks_' + n + '.mp3').then(r => r.status)))")
    check(codes == [200, 200], "both music files are served", codes)
    errs = w.js("window.__jsErrors || []"); check(not errs, "no JS errors", errs)
    w.ctx.close()
print("ALL PASS" if not fails else "FAILS: %s" % fails)
