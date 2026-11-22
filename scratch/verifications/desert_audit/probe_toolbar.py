"""The brass toolbar of the games (hub/js/game-toolbar.js): opens S17 and the Chasm on a Mac and a phone, mutes the sound,
turns the radio off, folds the panel, and saves a close shot of the header each time. Args: SCRATCH_DIR OUT [PORT]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
SP, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8815
W.start_server(port=PORT)
save = (lambda s: s.get("data", s))(json.load(open(os.path.join(SP, "silvia_save.json"))))
ROW = """(m) => { const h = document.querySelector('#' + m + ' .chasm-header-bar'); return [...h.querySelectorAll('button')].filter(b => b.offsetParent)
  .map(b => { const r = b.getBoundingClientRect(); return (b.id || b.className.split(' ').slice(-1)[0]) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' y' + Math.round(r.top); }) }"""
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
        for name, opener, modal in (("s17", "window.openSolsticeModal()", "modal-solstice-arch"), ("chasm", "window.openWhisperingChasmModal()", "modal-whispering-chasm")):
            w = Walk(p, os.path.join(OUT, tag + "_" + name), save, PORT, vw, vh)
            w.open(); w.js(opener); w.wait(2500)
            for _ in range(60):
                if not w.js("!!document.querySelector('#%s .chasm3d-stage.is-cine')" % modal): break
                w.wait(500)
            w.js("[...document.querySelectorAll('[id$=\"3d-howto\"]')].forEach(h => { if (!h.hidden) { const s = h.querySelector('[id$=\"-howto-skip\"]'); if (s) s.click(); } })"); w.wait(600)
            hb = lambda k=[0]: (k.__setitem__(0, k[0] + 1), w.page.locator("#%s .chasm-header-bar" % modal).screenshot(path=os.path.join(w.out, "head_%d.png" % k[0])))
            print(tag, name, "open:", w.js("getComputedStyle(document.getElementById('%s')).display" % modal), w.js(ROW, modal))
            hb()
            w.js("document.getElementById('ambience-toggle').click()"); w.js("document.querySelector('#%s .gr-toggle') && document.querySelector('#%s .gr-toggle').click()" % (modal, modal)); w.wait(300)
            if tag == "mac": w.js("document.querySelector('#%s .gf-fold').click()" % modal); w.wait(400)
            hb()
            w.js("document.getElementById('ambience-toggle').click()"); w.js("document.querySelector('#%s .gr-toggle') && document.querySelector('#%s .gr-toggle').click()" % (modal, modal))
            w.js("document.querySelector('#%s .chasm-close-btn').click()" % modal); w.wait(800)
            print(tag, name, "after close, speaker in body:", w.js("document.getElementById('ambience-toggle').parentElement === document.body"), "errors:", [e for e in w.errors if "404" not in e][:3])
            w.b.close()
