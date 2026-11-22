"""The reward card of Stations 17 to 19 can be scrolled with the wheel down to its buttons (it could not: the modal swallowed the wheel),
and "How to play" fills the calm panel from side to side. Opens each finished station from the saved states. Args: SCRATCH_DIR OUT [PORT]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
SP, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8819
W.start_server(port=PORT)
load = lambda f: (lambda s: s.get("data", s))(json.load(open(os.path.join(SP, f))))
CASES = [("s17", "leg17/state_after_17.json", "window.openSolsticeModal()", "modal-solstice-arch", "window.__cairn5.showReward()"),
         ("s18", "leg18/state_after_18.json", "window.openSteleModal()", "modal-polybius-stele", "window.__stele.showReward && window.__stele.showReward()"),
         ("s19", "leg19/state_after_19.json", "window.openOracleModal()", "modal-oracle-horizon", "window.__oracle.showReward && window.__oracle.showReward()")]
INFO = """(m) => { const b = document.querySelector('#' + m + ' .chasm3d-reward'); if (!b || b.hidden) return null;
  const br = b.getBoundingClientRect(), card = b.querySelector('.chasm3d-reward-card').getBoundingClientRect(), last = [...b.querySelectorAll('.chasm3d-reward-actions button')].pop().getBoundingClientRect();
  return { top: Math.round(b.scrollTop), max: b.scrollHeight - b.clientHeight, cardTop: Math.round(card.top - br.top), lastBottom: Math.round(last.bottom - br.bottom) }; }"""
with sync_playwright() as p:
    for name, state, opener, modal, show in CASES:
        w = Walk(p, os.path.join(OUT, name), load(state), PORT, 1440, 820)
        w.open(); w.js(opener); w.wait(2500)
        for _ in range(80):
            if not w.js("!!document.querySelector('#%s .chasm3d-stage.is-cine')" % modal): break
            w.js("(b => b && b.click())(document.querySelector('#%s .cine-skip'))" % modal); w.wait(400)
        w.js("[...document.querySelectorAll('#%s [id$=\"-howto-skip\"]')].forEach(b => b.offsetParent && b.click())" % modal); w.wait(500)
        help_ = w.js("(m => { const h = document.querySelector('#' + m + ' .calm-panel .chasm3d-help'); if (!h) return null; const p = h.closest('.calm-panel'), cs = getComputedStyle(p); return [Math.round(h.getBoundingClientRect().width), Math.round(p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))]; })('%s')" % modal)
        print(name, "How to play width / panel inner width:", help_)
        w.js(show); w.wait(1200)
        if not w.js(INFO, modal):
            w.js("(b => b && b.click())(document.querySelector('#%s [id$=\"-reward\"]'))" % modal); w.wait(1200)
        a = w.js(INFO, modal); print(name, "reward open:", a)
        if a:
            box = w.page.locator("#%s .chasm3d-reward" % modal).bounding_box()
            w.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            for _ in range(12): w.page.mouse.wheel(0, 400); w.wait(80)
            w.wait(400); b = w.js(INFO, modal); print(name, "after the wheel:", b); w.shot("reward_bottom")
            for _ in range(12): w.page.mouse.wheel(0, -400); w.wait(80)
            w.wait(300); print(name, "back at the top:", w.js(INFO, modal))
        print(name, "errors:", [e for e in w.errors if "404" not in e][:4])
        w.b.close()
