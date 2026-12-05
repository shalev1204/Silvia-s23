"""S31 deep pass · a look at the room as she meets it (first visit: film, how-to, every phase), Mac and phone.
python3 deep_look.py <tag> [mac] [phone]     tag: before | after (the folder under deep_s31/). Port 8980.
Prints seconds to the first touch that can count, and the words on screen at each phase (scene overlays + panel)."""
import os, sys, time, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8980
TAG = sys.argv[1] if len(sys.argv) > 1 else "before"
WHAT = sys.argv[2:] or ["mac", "phone"]
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s31/" + TAG
A = "window.__alignment"
WORDS = """(() => {
  const m = document.getElementById('modal-alignment'); const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const count = (t) => (t || '').replace(/\\s+/g, ' ').trim().split(' ').filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const stage = document.getElementById('alignment3d-stage'), panel = m.querySelector('.chasm3d-panel');
  let scene = 0, sceneT = [];
  stage.querySelectorAll('.chasm3d-subtitle.is-on, .chasm3d-clock, .alignment-readout, .alignment-glass span, .alignment-ghost b, .calm-toast, .alignment-loupe-tag, .alignment-task, .alignment-cue, .radio-chip, [class*=radio]').forEach((e) => { if (vis(e) && !e.querySelector('.chasm3d-subtitle')) { const t = e.innerText || e.textContent; if (count(t)) { scene += count(t); sceneT.push(t.trim().slice(0, 90)); } } });
  let pn = 0;
  if (panel && vis(panel)) { const walk = (e) => { if (!vis(e)) return; if (e.tagName === 'DETAILS' && !e.open) { const s = e.querySelector('summary'); pn += count(s && s.innerText); return; } if (!e.children.length || e.tagName === 'BUTTON') { pn += count(e.innerText); return; } [...e.childNodes].forEach((c) => { if (c.nodeType === 3) pn += count(c.textContent); else if (c.nodeType === 1) walk(c); }); }; walk(panel); }
  const sr = stage.getBoundingClientRect(), pr = panel.getBoundingClientRect();
  return { scene, panel: pn, sceneT, stage: [Math.round(sr.width), Math.round(sr.height)], panelBox: [Math.round(pr.width), Math.round(pr.height)], vh: innerHeight };
})()"""
def words(w, label):
    d = w.js(WORDS); print("   words · %-22s scene %3d · panel %3d · stage %s (%.0f%% of height) %s" % (label, d["scene"], d["panel"], d["stage"], 100 * d["stage"][1] / d["vh"], d["sceneT"]))
    return d
def until(w, expr, secs=20):
    t0 = time.time()
    while time.time() - t0 < secs:
        if w.js(expr): return True
        w.wait(200)
    return False
H.serve(PORT, [])
with sync_playwright() as p:
    for mode in WHAT:
        vw, vh = (1440, 900) if mode == "mac" else (390, 844)
        print("==", TAG, mode)
        w = H.walk(p, OUT + "/" + mode, H.peak_state("s29", "s30", extra={"order_peak_watch_skipped_51": "true"}), PORT, vw, vh)
        for f in os.listdir(w.out):
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
        w.open(); w.wait(800)
        t0 = time.time(); w.js("window.PEAK_OPENERS[51]()")
        w.wait(4200); w.shot("film_a"); words(w, "film (4 s)")
        skip_at = w.js("(() => { const b = document.querySelector('#alignment3d-stage .cine-skip'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.width, r.height, getComputedStyle(b).opacity]; })()")
        print("   skip button:", skip_at)
        w.wait(7000); w.shot("film_b")
        until(w, "!" + A + ".cine()", 30); film_s = time.time() - t0
        w.wait(500); w.shot("after_film"); d = words(w, "after the film")
        howto = w.js("!document.getElementById('alignment3d-howto').hidden")
        print("   film ran %.1f s · how-to opens by itself: %s" % (film_s, howto))
        if howto:
            hw = w.js("[...document.querySelectorAll('#alignment3d-howto .chasm3d-howto-page')].map(p => p.innerText.replace(/\\s+/g,' ').trim().split(' ').length)")
            print("   how-to pages (words):", hw)
            w.js("document.getElementById('btn-alignment-howto-skip').click()"); w.wait(500)
        t_play = time.time() - t0
        print("   first touch possible at %.1f s after opening (film watched whole, how-to skipped at once)" % t_play)
        w.wait(1200); w.shot("plumb_none"); words(w, "plumb · empty hook")
        a = w.js(A + ".at()"); w.page.mouse.click(a["hook"][0], a["hook"][1]); w.wait(900)
        w.shot("tray_bob"); 
        if w.js("!!document.querySelector(\"#relic-tray .rt-item[data-relic='brass_plumb_bob']\")"): w.page.click("#relic-tray .rt-item[data-relic='brass_plumb_bob']")
        w.wait(1800); w.shot("bob_swings"); words(w, "plumb · swinging")
        for _ in range(400):
            s = w.js(A + ".state()")
            if s["plumb"] != "swing": break
            if s["inWindow"]:
                b = w.js(A + ".at()")["bob"]; w.page.mouse.click(b[0], b[1]); w.wait(200)
            w.wait(25)
        w.wait(1500); w.shot("rings_start"); words(w, "rings · start")
        w.wait(4200); w.shot("rings_ghost"); words(w, "rings · +5 s")
        a = w.js(A + ".at()"); s1 = a["rings"][1]["seat"]; w.page.mouse.click(s1[0], s1[1]); w.wait(800)
        if w.js("!!document.querySelector(\"#relic-tray .rt-item[data-relic='meridian_dial']\")"): w.page.click("#relic-tray .rt-item[data-relic='meridian_dial']")
        w.wait(1300); w.shot("dial"); words(w, "rings · dial seated")
        # drag the middle ring to 354 with the real mouse
        def turn_to(i, want):
            m = w.page.mouse
            for attempt in range(4):
                cur = w.js(A + ".state()")["rings"][i]["asked"]; d = (want - cur + 180) % 360 - 180
                if abs(d) < 0.5: break
                b0 = 70 + attempt * 7; n = max(6, int(abs(d) / 2.5)); q = w.js(A + ".ringPoint(%d,%f)" % (i, b0))
                m.move(q[0], q[1]); w.wait(120); m.down(); w.wait(120)
                for k in range(1, n + 1):
                    q = w.js(A + ".ringPoint(%d,%f)" % (i, b0 + d * k / n)); m.move(q[0], q[1]); w.wait(22)
                    if attempt == 0 and k == n // 2: w.shot("turning_%d" % i)
                w.wait(700); m.up(); w.wait(450)
        turn_to(1, 354); w.wait(600); w.shot("middle_true"); words(w, "rings · middle true")
        w.js(A + ".setClock(4.5)"); w.wait(3300); w.shot("before_his_move"); words(w, "rings · his move near")
        until(w, A + ".state().hisHand", 6); w.wait(1500); w.shot("his_hand"); words(w, "rings · his hand")
        until(w, "!" + A + ".state().hisHand", 8); until(w, A + ".state().pinOut", 8); w.wait(2500); w.shot("pin_offered"); words(w, "rings · pin offered")
        turn_to(1, 354); w.wait(500)
        w.js("window.__realBM = window.BridgeMemory; window.BridgeMemory = null")
        a = w.js(A + ".at()"); pin, hole = a["pin"], a["rings"][1]["pinHole"]; m = w.page.mouse
        m.move(pin[0], pin[1]); w.wait(100); m.down(); w.wait(100)
        for k in range(1, 13): m.move(pin[0] + (hole[0] - pin[0]) * k / 12, pin[1] + (hole[1] - pin[1]) * k / 12); w.wait(26)
        w.shot("pin_in_hand"); w.wait(200); m.up(); w.wait(1200); w.shot("tremor"); words(w, "tremor")
        until(w, "!!document.querySelector('.alignment-memory.is-on')", 10); w.wait(1500)
        w.js(A + ".endMemory()"); w.wait(1500); w.shot("back_on_terrace"); words(w, "after the memory")
        until(w, A + ".state().discs", 8); w.wait(3000); w.shot("discs"); words(w, "discs joined")
        until(w, A + ".state().lastDone", 16); w.wait(800); w.shot("last_move"); words(w, "after his last move")
        turn_to(2, 41); until(w, A + ".state().phase !== 'rings'", 6); w.wait(600); w.shot("aligned_0")
        for i in range(8):
            w.wait(3300); w.shot("lines_%d" % i)
            if i == 2: words(w, "film of the lines")
        until(w, "!" + A + ".cine()", 20); w.wait(1000); w.shot("lift"); words(w, "lift")
        c = w.js(A + ".at()")["centre"]; m.move(c[0], c[1]); m.down(); w.wait(100)
        for k in range(1, 11): m.move(c[0], c[1] - 26 * k); w.wait(30)
        w.wait(900); w.shot("lifting"); until(w, A + ".state().done", 6); m.up()
        for i in range(7):
            w.wait(3000); w.shot("close_%d" % i)
        until(w, A + ".rewardOpen()", 14); w.wait(3000); w.shot("reward"); 
        w.flush()
        print("   errors:", [e for e in w.errors if "favicon" not in e][:4])
        w.ctx.close()
