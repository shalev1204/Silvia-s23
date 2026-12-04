"""S31 · the scorched lens (A-56 n.º 5, 4 Dec): after his first move Hermes asks once for an eye; the lens is lent, never spent;
a few seconds before each move Hermes names the ring, and that ring is the one the hand reaches for; a ring held is never his.
Also the Use button, the reload, and no JS errors. Mac and phone. Port 8935."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8935
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31_lens"
SEEN = {"order_peak_watch_skipped_51": "true", "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"}
A = "window.__alignment"
fails = []
def wait_hand(w, secs=8):
    for _ in range(int(secs * 5)):
        st = w.js(A + ".state()")
        if st["hisHand"]: return st
        w.wait(200)
    return w.js(A + ".state()")
def check(ok, what, d=""):
    print(("PASS " if ok else "FAIL ") + what + ("" if ok else "  " + str(d)[:300]))
    if not ok: fails.append(what)
ADD = "(() => { const k = 'order_inventory_relics'; let l = []; try { l = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (l.indexOf('spyglass_lens') < 0) l.push('spyglass_lens'); localStorage.setItem(k, JSON.stringify(l)); return window.RelicUse.has('spyglass_lens'); })()"
tray = "!!document.querySelector('#relic-tray.is-on') && !document.getElementById('relic-tray').hidden"
H.serve(PORT, [])
with sync_playwright() as p:
    for mode, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        print("==", mode)
        w = H.walk(p, OUT + "/" + mode, H.peak_state("s29", "s30", extra=SEEN), PORT, vw, vh)
        w.open()
        check(w.js(ADD), mode + ": the lens is in the satchel")
        w.js("window.PEAK_OPENERS[51]()"); w.wait(4300)
        w.js(A + ".hang(false)")
        for _ in range(30):
            w.wait(300); w.js(A + ".still(true)")
            if w.js(A + ".state().phase") == "rings": break
        w.wait(600)
        w.js(A + ".setClock(0.3)")
        st0 = wait_hand(w)
        check(st0["hisHand"], mode + ": his hand moves a ring", st0)
        w.js(A + ".endHisMove()"); w.wait(3400)
        asked = w.js(tray)
        txt = w.js("(document.getElementById('relic-tray') || {}).innerText || ''")
        check(asked and "sees far" in txt, mode + ": after his first move Hermes asks once for an eye", txt[:160])
        if mode == "mac":
            w.js("document.querySelector('#relic-tray .rt-item[data-relic=brass_plumb_bob]') && document.querySelector('#relic-tray .rt-item[data-relic=brass_plumb_bob]').click()"); w.wait(600)
            check("I want an eye" in w.js("document.getElementById('relic-tray').innerText"), "mac: a wrong relic gets a line")
            w.js("document.querySelector('#relic-tray .rt-cancel').click()"); w.wait(600)
            check(not w.js(tray) and w.js("localStorage.getItem('order_alignment_lens')") is None, "mac: Not now closes, nothing used")
            r = w.js("window.RelicUse.offer('spyglass_lens')"); w.wait(600)
            check(r and r.get("used"), "mac: the Use button lends the lens", r)
        else:
            w.js("document.querySelector('#relic-tray .rt-item[data-relic=spyglass_lens]').click()"); w.wait(800)
        check(w.js("localStorage.getItem('order_alignment_lens')") == "used" and w.js("window.RelicUse.has('spyglass_lens')"), mode + ": lent and still in the satchel")
        w.shot("lent")
        # the warning, and the ring it names is the one he takes
        w.js(A + ".setClock(3.5)"); w.wait(600)
        said = w.js("document.getElementById('alignment-dispatch-text').innerText")
        check("glove is lifting" in said, mode + ": a few seconds before the move Hermes names the ring", said)
        named = "middle" if "middle ring" in said else "outer" if "outer ring" in said else None
        w.shot("warned")
        st = wait_hand(w)
        check(st["hisHand"] and st["hisRing"] == named, mode + ": the hand reaches for the ring the lens saw", (named, st["hisRing"]))
        w.js(A + ".endHisMove()"); w.wait(600)
        # reload: still lent, no ask
        w.page.reload(wait_until="load"); w.wait(2500); w.js("window.PEAK_OPENERS[51]()"); w.wait(4300)
        w.js(A + ".setClock(3.5)"); w.wait(700)
        check(not w.js(tray) and "glove is lifting" in w.js("document.getElementById('alignment-dispatch-text').innerText"), mode + ": after a reload the lens still watches, and nothing is asked")
        errs = [e for e in w.errors if "favicon" not in e]
        check(not errs, mode + ": no JS errors", errs[:3])
print("FAILS:", fails)
