"""S27: the pulse of the rose in the eye-piece (03-12-2026). (1) The light comes to rest on the lily: the rose sits true and gives one
pulse of light (~0.95 s; reduced motion: a still glow). (2) The dial takes the word with the eye-piece open: the same pulse, and only
then the eye-piece closes. Screenshots of the stage at fixed times. Args: OUT [PORT 8905]. Env: S27_CALM=1 (reduced motion)."""
import json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8905
CALM = bool(os.environ.get("S27_CALM"))
H.serve(PORT, [])
P = "order_kaleidoscope_lantern_"; L = "window.__lantern"
seen = {P + "howto": "seen", P + "cine_intro": "seen", P + "cine_outro": "seen", "order_stage_pause_skipped_47": "true",
        P + "gesture_seen": "true", P + "gesture_petal_seen": "true", P + "pin": "true", P + "ring": "1"}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
with sync_playwright() as p:
    for tag, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        print("==", tag, "calm" if CALM else "")
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "")), H.stage_state("s23", "s24", "s25", "s26", extra=seen), PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        w.open(); js = w.js
        js("window.STAGE_OPENERS[47]()"); w.wait(2600)
        stage = w.page.locator("#lantern3d-stage")
        shot = lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png"))
        js(L + ".eyeOpen()"); w.wait(900)
        js(L + ".setRing(0)"); w.wait(900); shot("1_lily_before")
        t0 = time.time(); js(L + ".rest()")
        for at in (0.08, 0.3, 0.6, 1.05, 1.5):
            while time.time() - t0 < at: w.wait(10)
            shot("2_lock_%04d" % int(at * 1000))
        s = js(L + ".state()"); e = js(L + ".eye()")
        check(s["north"] and e["open"], "the light rests on the lily; the eye-piece stays open for the petals", (s, e))
        # the word, with the eye-piece open
        js(L + ".state().prisms.forEach((v, i) => { for (let n = 0; n < Math.abs(v - 3); n++) " + L + ".turnPrism(i, v < 3 ? 1 : -1); })"); w.wait(2000)
        check(js(L + ".state()")["aligned"], "the five rays sit on the band")
        shot("3_word_before")
        if not js(L + ".eye()")["open"]: print("  (the eye-piece had closed; opened again)"); js(L + ".eyeOpen()"); w.wait(900)
        js("""(() => { const n = document.getElementById('lantern-eye'); window.__eyeT = {}; new MutationObserver(() => { if (!n.classList.contains('is-open') && !window.__eyeT.closed) window.__eyeT.closed = performance.now(); }).observe(n, { attributes: true }); window.__eyeT.t0 = performance.now(); })()""")
        t0 = time.time(); js(L + ".speak('NORTH')")
        opened = []
        for at in (0.1, 0.35, 0.65, 0.9, 1.4):
            while time.time() - t0 < at: w.wait(10)
            shot("3_word_%04d" % int(at * 1000)); opened.append(js(L + ".eye()")["open"])
        ct = js("window.__eyeT.closed ? window.__eyeT.closed - window.__eyeT.t0 : -1")
        print("  the eye-piece closed", round(ct), "ms after the word")
        check((650 if CALM else 950) <= ct <= 1300 and not opened[-1], "the eye-piece waits for the pulse, then closes", ct)
        errs = [x for x in w.errors if x.startswith("JS") or "Failed to load" in x or "HTTP 404" in x]
        check(not errs, "no JS errors", errs[:3])
        w.b.close()
print("FAILS:", fails)
