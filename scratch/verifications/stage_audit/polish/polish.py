"""Five small fixes of 4 Dec: toast placement, glyph card on a phone, S25 phone subtitle, S28 early card, S24 chief without the survey.
python3 polish.py PORT"""
import os, sys, json
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9460
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/polish"
H.serve(PORT, [])
fails = []
def check(ok, what, info=""):
    print(("PASS " if ok else "FAIL ") + what, ("" if ok and not info else str(info)[:300])); (None if ok else fails.append(what))
TOAST = "(() => { const t = document.getElementById('desert-toast-banner'); const r = t.getBoundingClientRect(); return {text: t.textContent, foot: t.classList.contains('at-foot'), top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), vh: innerHeight, vw: innerWidth}; })()"
MSG = "✦ Fragment II is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire."
with sync_playwright() as p:
    for view, vw, vh in (("mac", 1440, 900), ("phone", 390, 844)):
        st = H.stage_state("s23", extra={"order_inventory_relics": json.dumps(["gilded_feather", "order_wax_seal", "surveyor_compass"])})
        w = H.stage_walk(p, f"{OUT}/{view}", st, PORT, vw, vh); w.open(); w.wait(1500)
        # 1-2 · toasts
        w.js("window.showDesertToast(%s)" % json.dumps(MSG)); w.wait(600); t = w.js(TOAST)
        check(t["foot"] and t["bottom"] > t["vh"] - 120 and "waiting for you" in t["text"], f"{view}: on the map the toast speaks from the foot, and still points to the Wire", t)
        check(t["w"] > min(300, vw * 0.7), f"{view}: the toast is wide, not a tall narrow block", t)
        w.shot("toast_map")
        w.js("document.getElementById('btn-header-messenger').click()"); w.wait(2500)
        w.js("window.showDesertToast(%s)" % json.dumps(MSG)); w.wait(600); t = w.js(TOAST)
        strip = w.js("(() => { const r = document.getElementById('wire-chapter-strip').getBoundingClientRect(); return Math.round(r.bottom); })()")
        check(w.js("document.body.getAttribute('data-active-view')") == "view-field-wire" and not t["foot"] and t["top"] >= strip and "waiting for you" not in t["text"],
              f"{view}: on the Wire it sits under the chapter strip and does not say she is awaited there", (t, strip))
        w.shot("toast_wire")
        # 3 · glyph card
        w.js("localStorage.removeItem('order_glyph_t'); window.EclipseGlyphCard && window.EclipseGlyphCard.grant('T', 'probe')"); w.wait(900)
        g = w.js("(() => { const c = document.querySelector('.egc-card'); if (!c) return null; const r = c.getBoundingClientRect(); return {top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight}; })()")
        if view == "phone": check(g and g["bottom"] > g["vh"] - 100 and g["top"] > g["vh"] * 0.6, "phone: the glyph card rises from the foot", g)
        else: check(g and g["top"] < 60, "mac: the glyph card stays at the top", g)
        w.shot("glyph")
        # 4 · S28 card before its script registers
        w.js("localStorage.setItem('order_mirror_stage_completed', 'true'); window.__s28card = window.STAGE_CARDS[48]; delete window.STAGE_CARDS[48]")
        w.js("document.querySelector('[data-view=\"view-quest-map\"]') && document.querySelector('[data-view=\"view-quest-map\"]').click()"); w.wait(800)
        w.js("window.selectStageStation ? window.selectStageStation(48) : window.selectMapNode(48, false)"); w.wait(1200)
        body = w.js("document.body.innerText")
        check("RECOVERED" in body.upper() and "THE DOOR IS STILL CLOSED" not in body.upper(), f"{view}: a won S28 whose card is not registered yet says recovered, not 'not yet'")
        w.shot("s28_early")
        w.js("window.STAGE_CARDS[48] = window.__s28card; localStorage.removeItem('order_mirror_stage_completed')")
        # 6 · S24 chief without the survey
        w.js("window.__eclipseOrderOn = false; window.STAGE_OPENERS[44]()"); w.wait(2500)
        w.js("window.__flytower.level(43)"); w.js("window.__flytower.advance(5)")
        w.page.focus("#fly3d-stage")
        for _ in range(5): w.page.keyboard.press("ArrowLeft")
        w.js("window.__flytower.advance(4)")
        lbl = w.js("(() => { const b = document.getElementById('btn-fly-chief'); return b && !b.hidden ? b.textContent : null; })()")
        check(lbl and "Look up" in lbl, f"{view}: without the survey the chief can still be faced", lbl)
        w.js("document.getElementById('btn-fly-chief').click()"); w.wait(700)
        said = w.js("document.getElementById('fly-dispatch-text').innerText")
        check(w.js("localStorage.getItem('order_fly_tower_chief')") == "shown" and "that walk" in said and not w.js("!!document.querySelector('.relic-tray')"),
              f"{view}: Hermes looks up, the knives slow, he knows that walk, and no tray opens", said[:120])
        w.shot("s24_chief")
        if view == "phone":
            # 3b · S25 subtitle on a phone
            w.js("document.querySelectorAll('[id^=modal-]').forEach(m => { if (m.style.display && m.style.display !== 'none') { const x = m.querySelector('.chasm-close-btn, .gf-close, [aria-label=Close]'); x && x.click(); } })"); w.wait(900)
            w.js("localStorage.setItem('order_fly_tower_completed', 'true'); window.STAGE_OPENERS[45]()"); w.wait(3000)
            w.js("window.__shadow && window.__shadow.skipCine(); const s = document.getElementById('shadow3d-subtitle'); if (s) { s.textContent = 'Hermes settles the Servant’s cracked spectacles on his nose. On the linen the crescent’s shadow splits in two, and its faint twin drifts away.'; s.classList.add('is-on'); }"); w.wait(800)
            sub = w.js("(() => { const s = document.querySelector('#modal-shadow-theatre .chasm3d-subtitle'); const st = s && s.closest('.chasm3d-stage'); if (!s) return null; const a = s.getBoundingClientRect(), b = st.getBoundingClientRect(); return {w: Math.round(a.width), sw: Math.round(b.width), gapBottom: Math.round(b.bottom - a.bottom)}; })()")
            check(sub is not None and sub["w"] > sub["sw"] * 0.6 and sub["gapBottom"] < 40, "phone: the S25 subtitle is wide and low", sub)
            w.shot("s25")
        errs = [e for e in w.errors if "favicon" not in e]
        check(not errs, f"{view}: no JS errors", errs[:4])
        w.ctx.close()
print("ALL PASS" if not fails else "FAILS: %s" % fails)
