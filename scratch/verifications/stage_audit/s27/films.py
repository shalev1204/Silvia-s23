"""S27 films and camera phases (03-12-2026): every shot of the opening and closing films at its start, middle and end, and the
resting camera of each phase (pin, ring, dial, terrace), on one view. Args: OUT [mac|phone] [PORT 8847]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8847
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
L = "window.__lantern"
P = "order_kaleidoscope_lantern_"
seen = {P + "howto": "seen", P + "cine_intro": "seen", P + "cine_outro": "seen", "order_stage_pause_skipped_47": "true"}
PHASES = [("pin", {}), ("ring", {P + "pin": "true", P + "ring": "5"}), ("dial", {P + "pin": "true", P + "north": "true"}),
          ("dial_aligned", {P + "pin": "true", P + "north": "true", P + "prisms": json.dumps([3, 3, 3, 3, 3])})]
errs = []
with sync_playwright() as p:
    vw, vh = SIZES[TAG]
    def room(done, extra, name):
        st = H.stage_state("s23", "s24", "s25", "s26", *(["s27"] if done else []), extra=dict(seen, **extra))
        w = H.stage_walk(p, os.path.join(OUT, TAG), st, PORT, vw, vh); w.open()
        w.js("window.STAGE_OPENERS[47]()"); w.wait(2500)
        stage = w.page.locator("#lantern3d-stage")
        return w, (lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png")))
    # the opening film, on a fresh gallery
    w, shot = room(False, {}, "intro")
    w.js(f"{L}.film('intro')")
    for i, dur in enumerate([6, 5.5, 6]):
        w.wait(700); shot(f"intro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - 700); shot(f"intro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"intro{i + 1}_c"); w.wait(300)
    w.wait(1500)
    errs += [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    w.b.close()
    # the resting camera of each phase
    for name, extra in PHASES:
        w, shot = room(False, extra, name)
        print(name, w.js(f"{L}.state()"), w.js(f"{L}.world()").get("phase"))
        w.wait(1500); shot("phase_" + name)
        errs += [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
        w.b.close()
    # the closing film, on a won gallery
    w, shot = room(True, {}, "outro")
    shot("phase_terrace")
    w.js(f"{L}.film('outro')")
    print(" hermes/aurelia as the film starts", w.js(f"{L}.world()").get("hermes"), w.js(f"{L}.world()").get("aurelia"))
    # shot 1 (the drawer) is short; shot 2 is the close one of the fragment rising, with its glint 1.85 s in
    for i, dur in enumerate([2, 3, 5.5, 6.5]):
        if i == 1:
            # by the clock of the win (e: seconds since the word), not by waits: a screenshot takes its own time
            for name, at in (("a", 3.6), ("b", 4.4), ("c_glint0", 5.3), ("d_glint1", 5.55), ("e_glint2", 5.85), ("f", 6.25)):
                while w.js(f"{L}.world()").get("win", 0) < at: w.wait(30)
                shot(f"outro2_{name}")
            while w.js(f"{L}.world()").get("win", 0) < 6.4: w.wait(30)
            continue
        a = min(700, int(dur * 1000 / 3))
        w.wait(a); shot(f"outro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - a); shot(f"outro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"outro{i + 1}_c"); w.wait(300)
    w.wait(800); print(" after the film", w.js(f"{L}.world()"))
    errs += [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    w.b.close()
print("errors:", errs[:5])
