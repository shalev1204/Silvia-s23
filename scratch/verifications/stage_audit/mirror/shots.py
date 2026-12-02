"""The Mirror of Tower III on the Velvet Stage map (02-12-2026): photograph it as it stands, mirror view and tower view, at a
Mac and a phone, beside the Dome of Tower I; and measure its boxes (edges, gaps, centres) so the polish can be checked by numbers.
Args: OUT [PORT] [done rooms, e.g. s23,s24]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8880
DONE = tuple(x for x in (sys.argv[3] if len(sys.argv) > 3 else "s23,s24").split(",") if x)
H.serve(PORT, [])
BOXES = """(() => { const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0);
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const o = {}; for (const s of ['.map-section-divider', '#stage-map-canvas-wrap', '.stage-mirror', '.stage-mirror-tabs', '.stage-mirror-glass', '.stage-tower',
    '.stage-mirror-caption', '.stage-mirror-speaker', '.stage-mirror-programme', '.sm-prog-head', '.stage-mirror-ribbon', '.view-header, .view-title'])
    o[s] = q(s).map(r); o.scrollW = document.documentElement.scrollWidth; o.vw = innerWidth; return o; })()"""
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "laptop": (1180, 800), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state(*DONE), PORT, vw, vh); w.open(); js = w.js
        js("window.switchMapPath('stage', true)"); w.wait(1500)
        js("document.querySelector('.map-section-divider').scrollIntoView({block: 'start'})"); w.wait(600)
        w.shot("mirror_view"); print(tag, json.dumps(js(BOXES)))
        w.page.locator("#stage-map-canvas-wrap").screenshot(path=os.path.join(OUT, tag, "mirror_wrap.png"))
        if js("!!document.querySelector('.stage-mirror-tabs button[data-view=tower]') && !document.querySelector('.stage-mirror-tabs').hidden"):
            js("document.querySelector('.stage-mirror-tabs button[data-view=tower]').click()"); w.wait(900)
            w.page.locator("#stage-map-canvas-wrap").screenshot(path=os.path.join(OUT, tag, "tower_wrap.png"))
            js("document.querySelector('.stage-mirror-tabs button[data-view=mirror]').click()"); w.wait(400)
        js("window.switchMapPath('peaks', true)"); w.wait(1500)
        js("document.querySelector('.map-section-divider').scrollIntoView({block: 'start'})"); w.wait(600)
        w.shot("dome_view")
        js("window.switchMapPath('desert', true)"); w.wait(2500)
        js("document.querySelector('.map-section-divider').scrollIntoView({block: 'start'})"); w.wait(600)
        w.shot("desert_view")
        js("window.switchMapPath('stage', true)"); w.wait(600)
        print(tag, "errors", [e for e in w.errors if e.startswith("JS")][:3])
        w.b.close()
