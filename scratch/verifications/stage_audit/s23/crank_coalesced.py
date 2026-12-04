"""S23 crank on a slow machine (04-12-2026): Chrome sends one pointermove a frame, carrying the samples in between as coalesced
events. This probe dispatches those moves in the page (no CDP round trip, so a loaded machine does not change the result):
each move jumps 144 degrees round the wheel and carries the 8 samples of 18 degrees it went through. The crank must turn and the
old song must play through. Then the same hand with plain moves of 30 degrees (the fast machine). Args: OUT [PORT 8994]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8994
H.serve(PORT, [])
SEEN = {"order_sheet_seal_43": "true", "order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_gesture_seen": "seen"}
TURN = """async ([turns, perMove, sub, waitMs]) => {
  const O = window.__orchestra, c = O.crank(), b = document.getElementById('orchestra-crank'), R = c.r, id = 77;
  const at = (a) => ({ clientX: c.x + R * Math.cos(a), clientY: c.y + R * Math.sin(a) });
  const ev = (type, a, extra) => new PointerEvent(type, Object.assign({ pointerId: id, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, button: 0, buttons: 1 }, at(a), extra || {}));
  let a = -Math.PI / 2, maxPos = 0;
  b.dispatchEvent(ev('pointerdown', a));
  const n = Math.round(turns * 360 / perMove);
  for (let k = 0; k < n; k++) {
    const pts = []; for (let s = 1; s <= sub; s++) pts.push(ev('pointermove', a + (perMove / sub) * s * Math.PI / 180));
    a += perMove * Math.PI / 180;
    b.dispatchEvent(ev('pointermove', a, sub > 1 ? { coalescedEvents: pts } : {}));
    await new Promise((r) => setTimeout(r, waitMs));
    maxPos = Math.max(maxPos, O.crank() ? O.crank().pos : 0);
  }
  b.dispatchEvent(ev('pointerup', a, { buttons: 0 }));
  return { maxPos, heard: O.heard() };
}"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
with sync_playwright() as p:
    for label, args in (("slow machine: 144-degree moves with coalesced samples", [6.8, 144, 8, 260]), ("fast machine: plain 30-degree moves", [6.8, 30, 1, 50])):
        w = H.stage_walk(p, os.path.join(OUT, label[:4]), H.stage_state(extra=SEEN), PORT, 1440, 900)
        w.open(); js = w.js
        js("window.STAGE_OPENERS[43]()"); w.wait(3500); js("window.__orchestra.settle()"); w.wait(1500)
        r = js(TURN, args); w.wait(2500)
        check(r["heard"], f"{label}: the old song heard (max drum position {r['maxPos']:.2f})", r)
        check(not [e for e in w.errors if "JS" in e], "no JS errors", w.errors[:3])
        w.b.close()
print("FAILS:", fails)
