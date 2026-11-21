"""Hermes's radio inside the games, seen: Cairn IV (3D), the Camera Obscura (Stage) and the Clepsydra (2D), desktop and phone.
Args: STATE OUT [PORT]. Saves a screenshot of each game a moment after it opens, with the greeting on screen."""
import json, sys, os
from playwright.sync_api import sync_playwright
from walk_common import Walk, W  # noqa: F401

state = dict(W.A11Y_SEED, order_cairn4_march_start="1", order_cairn4_howto="seen", order_gallery_howto="seen", order_gallery_cine_intro="seen", order_cairn4_cine_intro="seen", order_story_monolith_v1="done", order_story_dream_v2="done", order_story_dream_v3="done", order_cairn4_sound="off") if sys.argv[1] == "a11y" else json.load(open(sys.argv[1])); state = state.get("data", state); out = sys.argv[2]
port = int(sys.argv[3]) if len(sys.argv) > 3 else 8799
W.start_server(port)
GAMES = [("cairn4", "window.openCairnFourModal()", "modal-cairn-four"), ("gallery", "window.openWhisperingGalleryModal()", "modal-whispering-gallery"), ("cairn1", "window.openCairnOneModal()", "modal-cairn-one")]
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "desk"), (390, 844, "phone")):
        w = Walk(p, os.path.join(out, tag), state, port, vw, vh)
        w.page.add_init_script("window.__radioFast = true")
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3000)
        for _ in range(3):
            btn = w.page.get_by_role("button", name="Continue the story")
            if btn.count() and btn.first.is_visible(): btn.first.click(); w.wait(900)
        for name, opener, mid in GAMES:
            w.js(opener); w.wait(400)
            for _ in range(3):   # a how-to or a film may open first: skip them so the radio can speak
                w.js("""() => { const s = document.querySelector('.chasm3d-howto:not([hidden]) .chasm3d-howto-skip'); if (s) s.click();
                               const c = document.getElementById('cinematic-layer'); if (c && !c.hidden) { const x = c.querySelector('.cine-close'); if (x) x.click(); } }""")
                w.wait(700)
            w.wait(600)
            info = w.js("""id => { const m = document.getElementById(id); const s = m.querySelector('.game-radio'); const h = m.querySelector('[class*="header-bar"]');
              const r = s && s.getBoundingClientRect(), hr = h && h.getBoundingClientRect();
              return {on: !!s && s.classList.contains('is-on'), text: s ? s.innerText : '', top: r && Math.round(r.top), headBottom: hr && Math.round(hr.bottom),
                      left: r && Math.round(r.left), right: r && Math.round(r.right), headH: hr && Math.round(hr.height),
                      toggle: !!m.querySelector('.gr-toggle'), lines: window.__radioLines || []} }""", mid)
            print(tag, name, json.dumps(info)[:400])
            w.shot(name)
            w.js("id => { const m = document.getElementById(id); const x = m.querySelector('[class*=\"close-btn\"]'); if (x) x.click(); }", mid); w.wait(800)
        print(tag, "scrollWidth:", w.js("document.documentElement.scrollWidth"), "errors:", w.errors[:5])
        w.b.close()
