"""S26 films and beats (03-12-2026): every shot of the opening and closing films at its start, middle and end, the axis beat
(raiders in the glass) and Pope-E's walk, on one view. Args: OUT [mac|phone] [PORT 8847]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8847
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrors"
seen = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen"}
with sync_playwright() as p:
    vw, vh = SIZES[TAG]
    # the opening film and the axis beat, on a fresh hall
    w = H.stage_walk(p, os.path.join(OUT, TAG), H.stage_state("s23", "s24", "s25", extra=seen), PORT, vw, vh); w.open()
    stage = w.page.locator("#mirrors3d-stage"); shot = lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png"))
    w.js("window.STAGE_OPENERS[46]()"); w.wait(2500)
    w.js(f"{M}.film('intro')")
    for i, dur in enumerate([5.5, 6, 5.5]):
        w.wait(700); shot(f"intro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - 700); shot(f"intro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"intro{i + 1}_c"); w.wait(300)
    w.wait(1500)
    for d in w.js(f"{M}.route")[:9]: w.js(f"{M}.step('{d}')")
    w.js(f"{M}.settle()"); w.wait(600)
    w.js("document.getElementById('mirrors3d-stage').focus()"); w.page.keyboard.press("ArrowRight"); w.wait(900)
    w.page.keyboard.press("ArrowRight")   # pressed during the beat: must be let go
    w.wait(1600); shot("axis_a"); w.wait(2000); shot("axis_b"); w.wait(2200); shot("axis_c")
    w.wait(1800); shot("pope_a"); w.wait(2000); shot("pope_b"); w.wait(2000); shot("pope_c"); w.wait(2000); shot("pope_d"); w.wait(1500)
    print("pope phase:", w.js(f"{M}.world()"))
    print("after the beat:", w.js(f"{M}.pos()"), w.js(f"{M}.paces()"), "(should be [6,1] and 10)")
    errs = [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    print("errors (walk):", errs[:5])
    w.b.close()
    # the closing film, on a won hall
    w = H.stage_walk(p, os.path.join(OUT, TAG), H.stage_state("s23", "s24", "s25", "s26", extra=seen), PORT, vw, vh); w.open()
    stage = w.page.locator("#mirrors3d-stage"); shot = lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png"))
    w.js("window.STAGE_OPENERS[46]()"); w.wait(2500); shot("won_open")
    w.js(f"{M}.film('outro')")
    for i, dur in enumerate([4.8, 5, 6]):
        w.wait(700); shot(f"outro{i + 1}_a"); w.wait(int(dur * 1000 / 2) - 700); shot(f"outro{i + 1}_b"); w.wait(int(dur * 1000 / 2) - 300); shot(f"outro{i + 1}_c"); w.wait(300)
    errs = [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e]
    print("errors:", errs[:5])
    w.b.close()
