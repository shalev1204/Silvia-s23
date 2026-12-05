"""Station 30 · deep pass, step 1: play the room as she will (first visit, real pointer), time it, count the words on screen.
python3 deep_play.py <tag> [mac] [phone]     tag = before | after      Port 8970.
Pictures: .../scratchpad/tower/deep_s30/<tag>_<view>/"""
import json, math, os, re, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import harness as H
from probe import Room
PORT = 8970
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s30"
TAG = sys.argv[1] if len(sys.argv) > 1 else "before"
VIEWS = [a for a in sys.argv[2:]] or ["mac", "phone"]
SKIP = {"order_peak_watch_skipped_50": "true"}
WORDS_JS = """(() => {
  const m = document.getElementById('modal-burnt-chart');
  const vis = (n) => { if (!n || !n.getClientRects().length) return false; const s = getComputedStyle(n); if (s.visibility === 'hidden' || +s.opacity < 0.05) return false; const r = n.getBoundingClientRect(), mr = m.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > mr.top && r.top < mr.bottom; };
  const count = (root) => { let n = 0; const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const t = tw.currentNode; const p = t.parentElement; if (!p || !vis(p) || p.closest('.calm-sr,[aria-hidden=true] svg')) continue; n += (t.textContent.trim().match(/[A-Za-z0-9’'“”]+/g) || []).length; } return n; };
  const stage = m.querySelector('.chasm3d-stage'), panel = m.querySelector('.chasm3d-panel'), howto = m.querySelector('.chasm3d-howto'), head = m.querySelector('.chasm-header-bar');
  return { scene: stage ? count(stage) : 0, panel: panel ? count(panel) : 0, howto: howto && !howto.hidden ? count(howto) : 0, header: head ? count(head) : 0 };
})()"""


def words(w, label):
    c = w.js(WORDS_JS); print("   words @ %-22s scene %3d · panel %3d · howto %3d · header %2d" % (label, c["scene"], c["panel"], c["howto"], c["header"])); return c


def play(p, view, vw, vh):
    out = OUT + "/%s_%s" % (TAG, view)
    w = H.walk(p, out, H.peak_state("s29", extra=SKIP), PORT, vw, vh); r = Room(w)
    w.open(); w.wait(1200)
    t0 = time.time(); w.js("window.PEAK_OPENERS[50]()")
    w.wait(3300); w.shot("open_3s"); words(w, "3 s (iris gone)")
    # the opening film: how long does it run by itself?
    tf = time.time()
    while w.js("window.__burntchart.cine()") and time.time() - tf < 40:
        if int((time.time() - tf) * 2) % 8 == 0: pass
        w.wait(500)
    film = time.time() - t0
    print("   opening film ends by itself %.1f s after the door" % film)
    w.shot("after_film"); c = words(w, "after film")
    howto = not w.js("document.getElementById('burntchart3d-howto').hidden")
    print("   how-to opens by itself:", howto)
    n = 0
    while not w.js("document.getElementById('burntchart3d-howto').hidden") and n < 6:
        words(w, "howto page %d" % n); w.shot("howto_%d" % n); w.pg = w.page; w.page.click("#btn-burntchart-howto-next"); w.wait(350); n += 1
    w.wait(600); w.shot("room_ready"); words(w, "ready to play")
    print("   pages of how-to she must press through:", n)
    w.wait(4200); w.shot("ghost_hand"); print("   ghost hand on:", r.world().get("hand"))
    # the first piece: Polaris, by a real drag, then the wheel
    t1 = time.time()
    ok = r.hole_to("polaris", "Polaris", release=False); w.shot("polaris_caught"); r.pg.mouse.up(); w.wait(300)
    words(w, "polaris caught/turn")
    w.shot("polaris_let_go")
    if view == "mac":
        r.wheel_true("polaris")
    else:
        w.js("window.__burntchart.lay('polaris')")
    w.wait(300); w.shot("polaris_true"); w.wait(900); w.shot("polaris_true_1s"); words(w, "polaris true")
    # a wrong stud: Vega's piece on Deneb's stud
    r.hole_to("vega", "Deneb"); w.wait(500); w.shot("vega_on_deneb_dark"); words(w, "wrong stud")
    for pid, star in (("vega", "Vega"), ("deneb", "Deneb"), ("altair", "Altair"), ("arcturus", "Arcturus"), ("aldebaran", "Aldebaran")):
        r.hole_to(pid, star)
        if view == "mac": r.wheel_true(pid)
        if not r.pcs()[pid]["placed"]: w.js("window.__burntchart.lay('%s')" % pid)
        w.wait(500); w.shot("true_" + pid)
        if pid == "deneb": w.wait(4800); w.shot("aside_after_two"); words(w, "aside line")
    words(w, "six stars down")
    r.middle_to("plough"); w.wait(400); w.shot("plough_at_place")
    if not r.pcs()["plough"]["placed"]: w.js("window.__burntchart.lay('plough')")
    w.wait(800); w.shot("seven")
    te = time.time(); w.js("window.__burntchart.lay('cass')")
    for k in range(12):
        w.wait(1900); w.shot("end_%02d" % k)
        if k in (1, 4, 8): words(w, "ending +%d s" % ((k + 1) * 2))
        if w.js("window.__burntchart.rewardOpen()"): break
    print("   from the last piece to the reward: %.1f s" % (time.time() - te))
    w.wait(2500); w.shot("reward"); words(w, "reward")
    print("   errors:", [e for e in w.errors if "404" not in e][:4])
    w.close()


H.serve(PORT, [])
with sync_playwright() as p:
    for v in VIEWS:
        print("\n== %s · %s ==" % (TAG, v)); play(p, v, *((1440, 900) if v == "mac" else (390, 844)))
