"""S25 audit (02-12-2026): open the room in Part II and read the colours of the prompter's book and the panel buttons, with the
rules that set them. Args: OUT [PORT] [VW VH]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8882
VW, VH = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1440, 900)
H.serve(PORT, [])
SOLVE_SET = """(() => { const s = window.__shadow; s.moveTo('lamp0', 1); s.moveTo('lamp1', 3); s.moveTo('lamp2', 5);
  [0,1,2].forEach((i) => s.light(i, true)); s.moveTo('moon', 4); s.level(2); s.moveTo('tower', 7); s.moveTo('mask', 10); return s.state(); })()"""
RULES = """((sels) => { const out = {}; for (const sel of sels) { const e = document.querySelector(sel); if (!e) { out[sel] = null; continue; }
  const cs = getComputedStyle(e); const hits = [];
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (x) { continue; }
    const walk = (list) => { for (const r of list) { if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
      if (r.selectorText && (r.style.color || r.style.background || r.style.backgroundImage || r.style.backgroundColor)) { try { if (e.matches(r.selectorText)) hits.push((sh.href || 'inline').split('/').pop() + ' | ' + r.selectorText.slice(0, 120) + ' | ' + (r.style.color || '') + ' ' + (r.style.background || r.style.backgroundColor || '').slice(0, 60)); } catch (x) {} } } };
    walk(rs); }
  out[sel] = { color: cs.color, bg: cs.backgroundImage.slice(0, 80) + ' ' + cs.backgroundColor, op: cs.opacity, hits: hits.slice(-8) }; } return out; })"""
with sync_playwright() as p:
    st = H.stage_state("s23", "s24", extra={"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen"})
    w = H.stage_walk(p, OUT, st, PORT, VW, VH); w.open(); js = w.js
    js("window.STAGE_OPENERS[45]()"); w.wait(2500)
    print("set", js(SOLVE_SET)["set"]); w.wait(4000)
    sels = ["#shadow-book", "#shadow-book .shadow-book-head b", "#shadow-book .shadow-book-head small", "#shadow-book .shadow-lines li", "#shadow-book .shadow-lines li span",
            "#btn-shadow-act", "#btn-shadow-speak", "#btn-shadow-prompt", "#btn-shadow-check"]
    print(json.dumps(js(RULES + "(" + json.dumps(sels) + ")"), indent=1))
    w.page.screenshot(path=os.path.join(OUT, "inspect.png"))
    print("errors", [e for e in w.errors if e.startswith("JS")][:4]); w.b.close()
