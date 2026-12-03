"""S25 audit (02-12-2026): the room already won; open the reward and photograph it as it deals, at a Mac and a phone; read the
colours of the play card. Args: OUT [PORT]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8883
H.serve(PORT, [])
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", "s25"), PORT, vw, vh); w.open(); js = w.js
        js("window.STAGE_OPENERS[45]()"); w.wait(2500); w.shot("done_room")
        js("window.__shadow.showReward()")
        for t in (600, 1500, 3000, 6000):
            w.wait(t - (0 if t == 600 else {1500: 600, 3000: 1500, 6000: 3000}[t])); w.shot(f"reward_{t}")
        print(tag, json.dumps(js("""[...document.querySelectorAll('.chasm3d-reward *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().width > 0)
          .map((e) => { const cs = getComputedStyle(e), b = e.getBoundingClientRect(); return [e.className && e.className.baseVal === undefined ? e.className : e.tagName, e.textContent.trim().slice(0, 30), cs.color, cs.opacity, Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; })"""))[:4000])
        for i in range(6):
            if not js("document.querySelector('.chasm3d-reward') && document.querySelector('.chasm3d-reward').scrollHeight > document.querySelector('.chasm3d-reward').clientHeight + 4"): break
            js(f"document.querySelector('.chasm3d-reward').scrollTop = {(i + 1) * 500}"); w.wait(500); w.shot(f"reward_scroll{i}")
        print(tag, "errors", [e for e in w.errors if e.startswith("JS")][:4]); w.b.close()
