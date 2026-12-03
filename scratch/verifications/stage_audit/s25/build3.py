"""S25 build probe (03-12-2026, the three approved items): Part I on opening (the fallen figures from the stage's high camera,
Hermes at the right edge), and the won room on a revisit (Aurelia with the disc). Mac 1440x900 and phone 390x844; with
S25_CALM=1 reduced motion. Prints where Hermes and Aurelia's disc fall on the stage (fraction of its width/height) so the
framing is checked, not only looked at. Args: OUT [VIEWS mac,phone] [PORT 8862]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8862
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

# where a few things fall in the stage, as fractions of its box (0..1 inside)
WHERE = r"""() => {
  const s = window.__shadow, W = s.gfx(), r = document.getElementById('shadow3d-stage').getBoundingClientRect();
  const fr = (p) => { const q = s.screenOf(p[0], p[1], p[2]); return [+((q[0] - r.left) / r.width).toFixed(3), +((q[1] - r.top) / r.height).toFixed(3)]; };
  const out = { phase: s.phase() };
  if (W.hermes) { W.scene.updateMatrixWorld(); const b = new W.T.Box3(); W.hermes.traverse((o) => { if (o.isMesh && !o.isSprite && o.visible) b.expandByObject(o); }); out.hermesL = fr([b.min.x, (b.min.y + b.max.y) / 2, b.max.z]); out.hermesR = fr([b.max.x, (b.min.y + b.max.y) / 2, b.max.z]); out.hermesTop = fr([(b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2]); }
  if (W.disc) { const v = W.disc.getWorldPosition(new W.T.Vector3()); out.disc = fr([v.x, v.y, v.z]); }
  if (W.aurelia) { const b = new W.T.Box3().setFromObject(W.aurelia); out.aurTop = fr([(b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2]); out.aurFoot = fr([(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2]); }
  out.linenL = fr([-2.0, 1.8, 0]); out.linenR = fr([2.0, 1.8, 0]); out.box = fr([0, 0.62, 0.42]);
  ['tower', 'mask', 'moon'].forEach((f) => { out[f] = fr(s.posOf(f)); });
  return out;
}"""

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        calm = bool(os.environ.get("S25_CALM"))
        print("==", tag, "calm" if calm else "")
        base = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_radio_quiet": "true"}
        # Part I, fresh
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if calm else "")), H.stage_state("s23", "s24", extra=base), PORT, vw, vh)
        if calm: w.page.emulate_media(reduced_motion="reduce")
        w.open(); js = w.js
        stage = w.page.locator("#shadow3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        js("window.STAGE_OPENERS[45]()"); w.wait(2600)
        js("window.__shadow.settle()"); w.wait(600)
        wh = js(WHERE); print("  part I", wh)
        check(wh["phase"] == "stage", "part I on the stage shot", wh["phase"])
        if "hermesR" in wh: check(wh["hermesR"][0] <= 1.05 and wh["hermesL"][0] >= 0, "Hermes whole inside the stage view (bounding box with staff and lantern)", wh)
        for f in ("tower", "mask", "moon"): check(0.02 < wh[f][0] < 0.98 and 0.02 < wh[f][1] < 0.98, f + " inside the frame", wh[f])
        check(0 <= wh["linenL"][0] and wh["linenR"][0] <= 1, "the linen frame stays in view", wh)
        shot("p1_stage"); w.page.screenshot(path=os.path.join(w.out, "p1_page.png"))
        # the fallen figures glow, and stop glowing once they stand
        op = js("(() => { const W = window.__shadow.gfx(); return ['tower','mask','moon'].map((f) => +W.figs[f].pool.material.opacity.toFixed(2)); })()")
        check(all(o > 0.12 for o in op), "each fallen figure lies in a warm pool", op)
        js("window.__shadow.raise('tower')"); w.wait(1600)
        op2 = js("(() => { const W = window.__shadow.gfx(); return [W.figs.tower.pool.visible, +W.figs.tower.halo.material.opacity.toFixed(2)]; })()")
        check(not op2[0], "the tower stood up: its pool goes out", op2)
        shot("p1_tower_up")
        # the How to play says how the book answers now
        check("all four lines take their" in js("document.getElementById('shadow3d-howto').textContent"), "How to play: the ticks come with the whole scene")
        # Part I set, then scene I: three lines right and the moon off: no tick; the moon right: four ticks at once
        sh = "window.__shadow"
        js(f"{sh}.raise('moon'); {sh}.raise('mask'); {sh}.moveTo('lamp0',1); {sh}.moveTo('lamp1',3); {sh}.moveTo('lamp2',5); {sh}.light(0,true); {sh}.light(1,true); {sh}.light(2,true)")
        js(f"{sh}.moveTo('mask', 10); {sh}.moveTo('tower', 7); {sh}.moveTo('moon', 4)"); w.wait(3400)
        check(js(f"{sh}.state()")["set"], "part I set", js(f"{sh}.state()"))
        js(f"{sh}.moveTo('lamp0', 0); {sh}.light(1, false); {sh}.light(2, false); {sh}.moveTo('mask', 14); {sh}.moveTo('moon', 3); {sh}.level(3)"); w.wait(700)
        sc = js(f"{sh}.scene()"); ticks = js("document.querySelectorAll('#shadow-book .shadow-tick.is-ok').length")
        check(sc["lines"][:3] == [True, True, True] and ticks == 0, "three lines right, the moon off: the book shows no tick", (sc, ticks))
        w.page.locator("#shadow-book").screenshot(path=os.path.join(w.out, "book_trying.png"))
        w.wait(900)
        check(js(f"{sh}.world()")["c"] == 0, "the moon one notch off: no letters glow on the linen", js(f"{sh}.world()"))
        shot("scene1_off")
        js(f"{sh}.moveTo('moon', 4)"); js(f"{sh}.level(4)"); w.wait(150)
        ticks = js("document.querySelectorAll('#shadow-book .shadow-tick.is-ok').length"); fresh = js("document.querySelectorAll('#shadow-book .shadow-tick.is-new').length"); c = js(f"{sh}.frames(2) || {sh}.world()")["c"]
        check(js(f"{sh}.state()")["scenes"] == 1 and ticks == 4 and fresh == 4, "the scene locks: all four ticks pop together", (ticks, fresh))
        w.wait(250); w.page.locator("#shadow-book").screenshot(path=os.path.join(w.out, "book_locked.png"))
        w.wait(500); shot("scene1_lock_a"); c = max(c, js(f"{sh}.world()")["c"]); w.wait(500 if calm else 900); shot("scene1_lock_b")
        check(c > 0.3, "at the lock the letters burn in", c)
        w.wait(4200)
        wh = js(WHERE); print("  part II", wh)
        check(wh["phase"] == "hall", "part II on the hall shot", wh["phase"])
        # (on a wide screen he stands in the gap between the linen's right post and the tied curtain; an upright phone frames the
        # linen's width and nothing beside it, so there he is off the frame, as he was before the move)
        if tag == "mac": check(wh["hermesL"][0] > wh["linenR"][0] + 0.004 , "Hermes beside the linen, clear of its right post", wh)
        shot("p2_hall")
        js(f"{sh}.view('back')"); w.wait(2600); wb = js(WHERE)
        check(wb["hermesR"][0] <= 1.05, "behind the linen Hermes steps back in and stays whole", wb)
        shot("p2_behind"); js(f"{sh}.view('front')"); w.wait(2000)
        errs = [e for e in w.errors if "favicon" not in e]
        check(not errs, "no JS errors in part I", errs)
        w.close()
        # the won room on a revisit
        st = dict(base); st.update({"order_shadow_theatre_completed": "true", "order_shadow_theatre_set": "true", "order_shadow_theatre_scenes": "3"})
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if calm else "")), H.stage_state("s23", "s24", extra=st), PORT, vw, vh)
        if calm: w.page.emulate_media(reduced_motion="reduce")
        w.open(); js = w.js
        stage = w.page.locator("#shadow3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        js("window.STAGE_OPENERS[45]()"); w.wait(2000)
        for _ in range(30):
            if not js("window.__shadow.cine()"): break
            w.wait(500)
        w.wait(2500)
        wh = js(WHERE); print("  won", wh)
        check(0.03 < wh["disc"][0] < 0.97 and 0.05 < wh["disc"][1] < 0.95, "the disc is in the won room's frame", wh.get("disc"))
        check(wh["phase"] == "rest", "the won room rests on its own shot", wh["phase"])
        check(0.02 < wh["aurTop"][0] < 0.98 and wh["aurTop"][1] > 0.0, "Aurelia's head is in frame", wh)
        check(js("window.__shadow.gfx().discGlint.material.opacity") > 0.15, "the disc glints in her hands")
        shot("won_rest"); w.page.screenshot(path=os.path.join(w.out, "won_page.png"))
        w.wait(4000); shot("won_rest_later")
        errs = [e for e in w.errors if "favicon" not in e]
        check(not errs, "no JS errors in the won room", errs)
        w.close()
print("FAILS:", fails)
