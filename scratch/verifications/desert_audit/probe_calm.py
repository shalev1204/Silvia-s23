"""The calm side panel (hub/js/calm-panel.js) on S17, S18 and S19, from Silvia's real states.
Args: SCRATCH_DIR OUT [PORT]. SCRATCH_DIR holds silvia_save.json and leg17/leg18 state_after files.
Saves screenshots of each panel (Now, a wrong answer, a right one, Notes) on a Mac and a phone, and prints what it finds."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W

SP, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8813
ONLY = sys.argv[4].split(",") if len(sys.argv) > 4 else None
W.start_server(port=PORT)
load = lambda f: (lambda s: s.get("data", s))(json.load(open(os.path.join(SP, f))))
CASES = [
    ("s17", "silvia_save.json", "window.selectDesertStation(26)", "window.openSolsticeModal()", "modal-solstice-arch", "solstice",
     "#solstice-key-input", "#btn-solstice-speak", "SUNRISE", "DAYBREAK", "() => window.__cairn5 && window.__cairn5.cine()"),
    ("s18", "leg17/state_after_17.json", "window.selectDesertStation(13)", "window.openSteleModal()", "modal-polybius-stele", "stele",
     None, None, None, None, None),
    ("s19", "leg19/state_after_19.json", "window.selectDesertStation(14)", "window.openOracleModal()", "modal-oracle-horizon", "oracle",
     None, None, None, None, None),
]
INFO = """(m) => { const p = document.querySelector('#' + m + ' .chasm3d-panel'); const r = p.getBoundingClientRect();
  return { calm: p.classList.contains('calm-panel'), chips: [...p.querySelectorAll('.calm-chip')].map(c => c.className.replace('calm-chip','').trim() + ':' + c.innerText.replace(/\\s+/g,' ')),
    step: (p.querySelector('.calm-step .calm-head-title') || {}).innerText, voice: (p.querySelector('.chasm3d-voice') || {}).innerText,
    more: !p.querySelector('.calm-more').hidden, toast: (document.querySelector('#' + m + ' .calm-toast.is-on') || {}).innerText || '',
    log: [...p.querySelectorAll('.calm-log li')].map(l => l.className + ': ' + l.innerText.slice(0, 80)), w: Math.round(r.width), h: Math.round(r.height),
    overflowX: p.scrollWidth > p.clientWidth + 1 } }"""

with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
        for name, state, sel, opener, modal, pre, inp, btn, wrong, right, cine in CASES:
            if (tag == "phone" and name != "s17") or (ONLY and name not in ONLY):
                continue
            w = Walk(p, os.path.join(OUT, tag + "_" + name), load(state), PORT, vw, vh)
            w.open()
            w.js(sel); w.wait(1500)
            if name == "s19" or w.js("getComputedStyle(document.getElementById('%s')).display" % modal) == "none":
                w.js(opener); w.wait(1500)
            k = 0
            while k < 120 and w.js("!!document.querySelector('#%s .chasm3d-stage.is-cine')" % modal):
                w.wait(500); k += 1
            for _ in range(6):
                if w.js("(h => h && !h.hidden)(document.getElementById('%s3d-howto'))" % pre):
                    w.js("document.getElementById('btn-%s-howto-skip').click()" % pre); w.wait(600)
            w.wait(800)
            w.shot("now")
            print(tag, name, "open:", json.dumps(w.js(INFO, modal), ensure_ascii=False))
            if inp:
                w.page.fill(inp, wrong); w.page.click(btn); w.wait(900); w.shot("wrong")
                print(tag, name, "wrong:", json.dumps(w.js(INFO, modal), ensure_ascii=False))
                w.wait(5000)
                w.page.fill(inp, right); w.page.click(btn); w.wait(1500); w.shot("right")
                print(tag, name, "right:", json.dumps(w.js(INFO, modal), ensure_ascii=False))
                w.js("document.querySelector('#%s .calm-chip.is-done') && document.querySelector('#%s .calm-chip.is-done').click()" % (modal, modal)); w.wait(400)
                w.shot("peek")
            w.js("document.querySelector('#%s .calm-tab:nth-child(2)').click()" % modal); w.wait(500)
            w.shot("notes")
            print(tag, name, "errors:", [e for e in w.errors if "HTTP 404" not in e][:5])
            w.b.close()
