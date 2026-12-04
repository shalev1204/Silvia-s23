"""S25 on a phone (4 Dec): a real subtitle runs wide and low, and the notice steps aside while it speaks. Port 9462."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = 9462
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/polish_s25"
H.serve(PORT, [])
STAGE = {"lamps": [{"h": 1, "lit": True}, {"h": 3, "lit": True}, {"h": 5, "lit": False}], "moon": {"n": 4, "up": True, "lv": 2}, "tower": {"n": 7, "up": True}, "mask": {"n": 10, "up": True}}
SEED = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_gesture_seen": "seen",
        "order_shadow_theatre_stage": json.dumps(STAGE)}
fails = []
with sync_playwright() as p:
    for mode, (vw, vh) in (("phone", (390, 844)), ("mac", (1440, 900))):
        w = H.stage_walk(p, os.path.join(OUT, mode), H.stage_state("s23", "s24", extra=SEED), PORT, vw, vh)
        w.open(); w.js("window.STAGE_OPENERS[45]()"); w.wait(2500)
        w.js("window.__shadow.light(2, true)")
        for _ in range(40):
            if w.js("document.getElementById('shadow3d-subtitle').classList.contains('is-on')"): break
            w.wait(200)
        w.wait(400)   # the linen unrolls: a real subtitle
        m = w.js("""(() => { const s = document.getElementById('shadow3d-subtitle'), st = s.closest('.chasm3d-stage');
          const t = Array.from(document.querySelectorAll('#modal-shadow-theatre .calm-toast, #shadow3d-status')).filter(e => e.offsetWidth && getComputedStyle(e.closest('.chasm3d-status') || e).opacity > 0.2).pop();
          const a = s.getBoundingClientRect(), b = st.getBoundingClientRect(), c = t ? t.getBoundingClientRect() : null;
          return {on: s.classList.contains('is-on'), w: Math.round(a.width), sw: Math.round(b.width), gap: Math.round(b.bottom - a.bottom), top: Math.round(a.top),
            toast: c ? {top: Math.round(c.top), bottom: Math.round(c.bottom), op: getComputedStyle(t).opacity} : null}; })()""")
        w.shot("subtitle")
        ok = m["on"] and (mode == "mac" or (m["gap"] < 40 and m["w"] > m["sw"] * 0.6))
        over = m["toast"] and float(m["toast"]["op"]) > 0.2 and m["toast"]["bottom"] > m["top"] and m["toast"]["top"] < m["top"] + 40
        print(("PASS" if ok else "FAIL"), mode, "subtitle wide and low", m); print(("FAIL" if over else "PASS"), mode, "no notice over the subtitle")
        if not ok: fails.append(mode + " sub")
        if over: fails.append(mode + " overlap")
        errs = [e for e in w.errors if "favicon" not in e]
        print(("FAIL" if errs else "PASS"), mode, "no JS errors", errs[:3])
        if errs: fails.append(mode + " js")
print("FAILS:", fails)
