"""Side panels of S17-S19 (Desert) against S20-S28 (Stage): one picture each, unsolved, and a skeleton of the panel and header."""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8934
SP = sys.argv[1]
DESERT = [("s17", "openSolsticeModal", "order_arch_solstice_completed"), ("s18", "openSteleModal", "order_polybius_stele_completed"),
          ("s19", "openOracleModal", "order_oracle_horizon_completed")]
STAGE = [("s%d" % (20 + i), 40 + i) for i in range(9)]
STAGE_FLAGS = ["order_masks_gate_completed", "order_camera_obscura_completed", "order_whispering_gallery_completed", "order_automaton_orchestra_completed",
               "order_fly_tower_completed", "order_shadow_theatre_completed", "order_hall_of_mirrors_completed", "order_kaleidoscope_lantern_completed", "order_mirror_stage_completed"]
SKEL = r"""(id) => { const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find((x) => getComputedStyle(x).display !== 'none' && x.querySelector('.chasm3d-panel')); if (!m) return { id: null, calm: null, tools: [], radio: [], panel: 'NO MODAL OPEN: ' + [...document.querySelectorAll('.chasm-modal-backdrop')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.id).join(','), pw: 0 };
  const vis = (n) => n && n.offsetParent !== null;
  const head = m.querySelector('.chasm-header-bar');
  const tools = [...head.querySelectorAll('button')].filter(vis).map((b) => (b.className.split(' ').filter((c) => /gf-|gr-|gt-|amb|close|chasm-close/.test(c)).join('.') || b.id) + ':' + (b.title || b.getAttribute('aria-label') || b.textContent).slice(0, 30));
  const panel = m.querySelector('.chasm3d-panel');
  const walk = (n, d) => [...n.children].filter(vis).map((c) => '  '.repeat(d) + c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + '.' + [...c.classList].join('.') + (d < 2 ? '\n' + walk(c, d + 1) : '')).join('\n');
  const radio = [...m.querySelectorAll('[class*="gr-"]')].filter(vis).map((n) => n.className + ':' + n.textContent.slice(0, 60));
  return { id: m.id, calm: panel && panel.dataset.calm, tools, radio, panel: panel ? walk(panel, 0) : null, pw: panel && panel.getBoundingClientRect().width }; }"""
H.serve(PORT, [])
extra = {"order_stage_mirror_seen": "9"}
for k in ["stele", "oracle", "masks", "camera", "gallery", "orchestra", "fly_tower", "shadow_theatre", "mirrors", "kaleidoscope_lantern", "mirror_stage", "solstice", "arch"]:
    extra[f"order_{k}_howto"] = "seen"; extra[f"order_{k}_cine_intro"] = "seen"
for n in range(40, 49): extra[f"order_stage_pause_skipped_{n}"] = "true"
out = {}
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra=extra), PORT, 1440, 900, fast=True)
    w.open()
    for name, opener, flag in DESERT:
        w.js(f"localStorage.setItem('{flag}', '')"); w.js(f"window.{opener}()"); w.wait(4500); w.shot(name)
        out[name] = w.js(SKEL, None) if False else w.page.evaluate(SKEL, None)
        w.js(f"localStorage.setItem('{flag}', 'true')"); w.page.keyboard.press("Escape"); w.wait(800)
        w.js("document.querySelectorAll('.chasm-modal-backdrop').forEach((m) => { if (m.style.display !== 'none') { const c = m.querySelector('.chasm-close-btn'); c && c.click(); } })"); w.wait(800)
    for i, (name, node) in enumerate(STAGE):
        w.js(f"localStorage.setItem('{STAGE_FLAGS[i]}', '')"); w.js(f"window.STAGE_OPENERS[{node}]()"); w.wait(5000); w.shot(name)
        out[name] = w.page.evaluate(SKEL, None)
        w.js(f"localStorage.setItem('{STAGE_FLAGS[i]}', 'true')")
        w.js("document.querySelectorAll('.chasm-modal-backdrop').forEach((m) => { if (m.style.display !== 'none') { const c = m.querySelector('.chasm-close-btn'); c && c.click(); } })"); w.wait(900)
    out["errors"] = w.errors
    w.close()
json.dump(out, open(SP + "/panels.json", "w"), indent=1)
for k, v in out.items():
    if k == "errors": print("ERRORS", v[:8]); continue
    print("=====", k, v["id"], "calm=", v["calm"], "pw=", v["pw"]); print("TOOLS", v["tools"]); print("RADIO", v["radio"]); print(v["panel"])
