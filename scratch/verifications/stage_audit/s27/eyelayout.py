"""S27 audit: in the eye-piece, nothing the scene says may cover the heart button, the rose's lily mark or the inset.
Raises a real error toast (rest on a wrong arch) with the eye-piece open, then measures every box. Args: OUT [PORT]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8873
H.serve(PORT, [])
P = "order_kaleidoscope_lantern_"
seen = {P + "howto": "seen", P + "cine_intro": "seen", P + "cine_outro": "seen", "order_stage_pause_skipped_47": "true",
        P + "gesture_seen": "true", P + "gesture_petal_seen": "true", P + "pin": "true"}
R = """(s) => { const n = document.querySelector(s); if (!n || n.hidden) return null; const b = n.getBoundingClientRect(); const cs = getComputedStyle(n);
  if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05 || !b.width) return null;
  return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }"""
def hit(a, b):
    return a and b and a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
def circ_box(c, r):
    return [c[0] - r, c[1] - r, c[0] + r, c[1] + r]
fails = []
with sync_playwright() as p:
    for tag, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        print("==", tag)
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", "s25", "s26", extra=seen), PORT, vw, vh); w.open()
        w.js("window.STAGE_OPENERS[47]()"); w.wait(2600)
        w.js("window.__lantern.eyeOpen()"); w.wait(900)
        w.js("window.__lantern.setRing(3)"); w.wait(1400)
        w.js("window.__lantern.rest()"); w.wait(900)
        q = lambda s: w.page.evaluate(R, s)
        e = w.js("window.__lantern.eye()"); cv = q("#lantern-eye canvas")
        toast = q("#modal-kaleidoscope-lantern .calm-toast.is-on"); radio = q("#modal-kaleidoscope-lantern .chasm3d-stage > .game-radio")
        act = q("#lantern-eye .lantern-eye-act"); tog = q("#btn-lantern-eye")
        sh = e.get("shrink", 0)   # with a notice over it, the circle draws itself smaller, its top where it was
        c = [cv[0] + e["c"][0], cv[1] + e["c"][1]]; ins = [cv[0] + e["inset"][0], cv[1] + e["inset"][1] - sh]; ir = e["inset"][2] - sh
        lily = circ_box([c[0], c[1] - e["R"]], 18)          # the lily mark at the top of the rim
        inset = circ_box(ins, ir)
        gap = ((ins[0] - c[0]) ** 2 + (ins[1] - c[1]) ** 2) ** 0.5 - e["R"] - ir
        print(" eye", {k: e[k] for k in ("R", "size", "c", "inset", "act", "shrink")}, "rose-inset gap", round(gap))
        print(" toast", toast, "radio", radio, "act", act, "toggle", tog)
        w.shot(f"eye_toast_{tag}")
        w.wait(9000); e2 = w.js("window.__lantern.eye()"); print(" later: shrink", e2["shrink"]); fails += [f"{tag} circle did not grow back"] if e2["shrink"] > 0.5 else []
        radio = q("#modal-kaleidoscope-lantern .chasm3d-stage > .game-radio"); print(" later: toast", q("#modal-kaleidoscope-lantern .calm-toast.is-on"), "radio", radio)
        if hit(radio, act) or hit(radio, lily): fails.append(f"{tag} radio later"); print("  OVERLAP radio later")
        w.shot(f"eye_later_{tag}")
        for name, a, b in (("toast/heart", toast, act), ("toast/lily", toast, lily),
                           ("radio/heart", radio, act), ("radio/lily", radio, lily), ("toast/radio", toast, radio)):
            if hit(a, b): fails.append(f"{tag} {name}"); print("  OVERLAP", name, a, b)
        for name, a in (("toast", toast), ("radio", radio)):   # the foot of the inset may sit under a notice; never more than a third of it
            if a and hit(a, inset): fails.append(f"{tag} {name}/inset"); print("  OVERLAP", name, "covers the inset by", inset[3] - a[1], "px", a, inset)
            elif a and inset[3] <= a[1] and a[0] < inset[2] and inset[0] < a[2]: print("  ", name, "clears the foot of the inset by", a[1] - inset[3], "px")
        if gap < 8: fails.append(f"{tag} rose/inset gap {round(gap)}"); print("  rose and inset too close")
        if not toast: print("  (no toast on screen)")
        print(" errors", w.errors[:3]); fails += [f"{tag} js"] if w.errors else []
        w.b.close()
print("FAILS:", fails)
