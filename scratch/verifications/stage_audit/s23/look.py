"""S23 audit: which boxes overlap over the scene on each size, and the reward once its reveal is over. Args: OUT [PORT]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8861
H.serve(PORT, [])
SEEN = {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_cine_close": "seen", "order_orchestra_gesture_seen": "true"}
BOXES = """(() => { const st = document.getElementById('orchestra3d-stage').getBoundingClientRect();
  return [...document.querySelectorAll('#modal-automaton-orchestra *, .stage-frame-line, [class*="sf-"], [class*="stage-voice"]')].filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 60 && r.height > 18 && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && e.offsetParent !== null && (e.innerText || '').trim().length > 20 && r.top < st.bottom && r.bottom > st.top && r.left < st.right && r.right > st.left
      && !e.closest('.chasm3d-panel') && ![...e.children].some(c => (c.innerText||'').trim() === (e.innerText||'').trim()); })
   .map(e => { const r = e.getBoundingClientRect(); return { id: e.id, cls: e.className.toString().slice(0, 60), t: (e.innerText || '').trim().slice(0, 50), r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] }; }); })()"""
def overlaps(bs):
    out = []
    for i, a in enumerate(bs):
        for b in bs[i+1:]:
            A, B = a["r"], b["r"]
            if A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3] and not (a["t"] in b["t"] or b["t"] in a["t"]):
                out.append((a["cls"] or a["id"], a["t"][:30], b["cls"] or b["id"], b["t"][:30]))
    return out
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state(extra=SEEN), PORT, vw, vh)
        w.open(); js = w.js
        js("window.STAGE_OPENERS[43]()"); w.wait(3000)
        print("==", tag, "open:", overlaps(js(BOXES)))
        js("document.getElementById('btn-orchestra-listen').click()"); w.wait(2500)
        print("  listening:", overlaps(js(BOXES)))
        w.wait(4500)
        print("  heard:", overlaps(js(BOXES)))
        w.page.screenshot(path=os.path.join(w.out, "heard.png"))
        # the right song, then the reward after its reveal
        js("window.__orchestra && window.__orchestra.setPins ? window.__orchestra.setPins([4,3,5,0,5,3].map((_,i)=>[2,1,5,0,5,3][i])) : 0")
        for m, r in enumerate([2, 1, 5, 0, 5, 3]):
            js("document.querySelector('.orch-cell[data-m=\"%d\"][data-r=\"%d\"]').click()" % (m, r)); w.wait(150)
        js("document.getElementById('btn-orchestra-play').click()"); w.wait(2600)
        w.page.screenshot(path=os.path.join(w.out, "playing.png"))
        print("  playing:", overlaps(js(BOXES)), js("window.__orchestra.world()"))
        w.wait(9000)
        for _ in range(6):
            if js("!!document.querySelector('.reward-screen.is-open, .rw-open, [class*=reward][class*=open]')"): break
            js("const b=document.getElementById('btn-orchestra-reward'); if (b && b.offsetParent) b.click()"); w.wait(2000)
        w.wait(7000)
        w.page.screenshot(path=os.path.join(w.out, "reward_late.png"))
        print("  errors", w.errors[:6])
        w.close()
