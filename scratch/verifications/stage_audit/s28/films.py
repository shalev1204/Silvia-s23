"""S28 films and camera phases (03-12-2026): every shot of the opening and closing films at its start, middle and end, and the
resting camera of each phase (velvet, eight set, whole glass, won), on one view. Args: OUT [mac|phone] [PORT 8847]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8847
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrorstage"
K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
seen = {K + "howto": "seen", K + "cine_intro": "seen", K + "gesture_seen": "seen", "order_inventory_relics": RELICS}
PHASES = [("velvet", {}), ("four_set", {K + "set": "4"}), ("whole", {K + "set": "9"}), ("arches", {K + "set": "9", K + "arches": "[0,1,2]"})]
errs = []
with sync_playwright() as p:
    vw, vh = SIZES[TAG]
    def room(done, extra):
        st = H.stage_state("s23", "s24", "s25", "s26", "s27", *(["s28"] if done else []), extra=dict(seen, **extra))
        w = H.stage_walk(p, os.path.join(OUT, TAG), st, PORT, vw, vh); w.open()
        w.js("window.STAGE_OPENERS[48]()"); w.wait(2500)
        stage = w.page.locator("#mstage3d-stage")
        return w, (lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png")))
    def bad(w): return [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    w, shot = room(False, {})
    w.js(f"{M}.film('open')")
    for i, dur in enumerate([6, 5.5, 6]):
        w.wait(700); shot(f"intro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - 700); shot(f"intro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"intro{i + 1}_c"); w.wait(300)
    w.wait(1500); errs += bad(w); w.b.close()
    for name, extra in PHASES:
        w, shot = room(False, extra)
        print(name, w.js(f"{M}.state()"), w.js(f"{M}.world()").get("phase"))
        w.wait(1500); shot("phase_" + name); errs += bad(w); w.b.close()
    w, shot = room(True, {})
    w.wait(1000); shot("phase_won")
    w.js(f"{M}.film('close')")
    for i, dur in enumerate([6, 8, 6, 6.5]):
        w.wait(700); shot(f"outro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - 700); shot(f"outro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"outro{i + 1}_c"); w.wait(300)
    errs += bad(w); w.b.close()
print("errors:", errs[:5])
