"""The iPad check of the a11y section, one window at a time, saying which element sticks out past the screen and how far.
Args: [PORT] [MODAL_ID...]. Uses the smoke's A11Y_SEED and its list of station windows."""
import json, sys
from playwright.sync_api import sync_playwright
from walk_common import W

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8797
only = sys.argv[2:]
W.start_server(port)
base = f"http://127.0.0.1:{port}"
WHO = """(id) => { const m = document.getElementById(id), vw = document.documentElement.clientWidth, out = [];
  [m, ...m.querySelectorAll('*')].forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect();
    if (r.width && r.right > vw + 1) { const c = typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal);
      const p = e.parentElement; out.push(e.tagName + '#' + e.id + '.' + c + ' right=' + Math.round(r.right) + ' w=' + Math.round(r.width)
        + ' parent=' + (p && (p.id || (typeof p.className === 'string' ? p.className : p.tagName)))); } });
  return out.slice(0, 6); }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    page = ctx.new_page()
    page.add_init_script(W.SEED_JS % json.dumps(W.A11Y_SEED))
    page.goto(base + "/index.html", wait_until="load"); page.wait_for_timeout(2500)
    for fn, mid in W.A11Y_MODALS[:14]:
        if only and mid not in only:
            continue
        page.evaluate("v => { const b = document.querySelector(`[data-view='${v}']`); if (b) b.click(); }", "view-trail"); page.wait_for_timeout(600)
        page.evaluate(f"window.{fn}()" if fn.startswith("open") else f"window.{fn} 0")
        for t in (300, 900, 1800):
            page.wait_for_timeout(t if t == 300 else t - 300 * (t // 900))
            print(mid, t, page.evaluate(WHO, mid))
        page.keyboard.press("Escape"); page.wait_for_timeout(400)
        page.evaluate(f"document.getElementById('{mid}').style.display = 'none'")
    b.close()
