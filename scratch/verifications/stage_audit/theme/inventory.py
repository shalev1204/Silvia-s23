"""Stage theme inventory: for each of the nine rooms of Tower III, every visible element whose colour, background or border
is still in the desert's warm family (gold, amber, brown), grouped by a short selector, plus the fonts in use. Screenshots too.
usage: inventory.py <outdir> [vw vh] [nodes, comma-separated]"""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8937; SP = sys.argv[1]; VW = int(sys.argv[2]) if len(sys.argv) > 2 else 1440; VH = int(sys.argv[3]) if len(sys.argv) > 3 else 900
NODES = [int(n) for n in sys.argv[4].split(",")] if len(sys.argv) > 4 else list(range(40, 49))
H.serve(PORT, [])
seen = {"order_%s_%s" % (r, k): "seen" for r in ["masks", "camera", "gallery", "orchestra", "fly_tower", "shadow_theatre", "mirrors", "kaleidoscope_lantern", "mirror_stage"] for k in ["howto", "cine_intro"]}
seen.update({"order_sheet_seal_%d" % n: "true" for n in range(40, 49)})
seen.update({"order_stage_pause_skipped_%d" % n: "true" for n in range(40, 49)})
FLAGS = ["order_masks_gate_completed", "order_camera_obscura_completed", "order_whispering_gallery_completed",
         "order_automaton_orchestra_completed", "order_fly_tower_completed", "order_shadow_theatre_completed",
         "order_hall_of_mirrors_completed", "order_kaleidoscope_lantern_completed", "order_mirror_stage_completed"]
extra = dict(seen, **{"order_masks_gate_awake": "true", "order_masks_carved": "", "order_masks_gate_completed": "", "order_masks_feather": "declined",
                      "order_stage_pause_skipped_41": "true", "order_stage_pause_skipped_42": "true"})
INV = r"""() => {
  const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find((x) => getComputedStyle(x).display !== 'none'); if (!m) return null;
  const rgb = (s) => { const k = (s || '').match(/rgba?\(([^)]+)\)/); if (!k) return null; const v = k[1].split(',').map(parseFloat); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const warm = (c) => { if (!c || c.a < 0.08) return false; const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.12) return false; let h; if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); if (h < 0) h += 360;
    return h >= 18 && h <= 62; };
  const warmIn = (s) => (s.match(/rgba?\([^)]+\)/g) || []).some((x) => warm(rgb(x)));
  const key = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
  const out = {}, fonts = {};
  m.querySelectorAll('*').forEach((e) => {
    if (!e.getClientRects().length) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
    if (e.closest('canvas, svg')) return;
    const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (hasText) fonts[f] = (fonts[f] || 0) + 1;
    if (hasText && /Cinzel|EB Garamond|Georgia|IM Fell|Courier|Space Mono/.test(f)) { const k = 'FONT ' + f + ' ' + key(e); out[k] = out[k] || { n: 0, why: { font: 1 } }; out[k].n++; }
    const why = [];
    if (hasText && warm(rgb(cs.color))) why.push('color');
    if (warm(rgb(cs.backgroundColor)) || warmIn(cs.backgroundImage)) why.push('bg');
    if (parseFloat(cs.borderTopWidth) > 0 && warm(rgb(cs.borderTopColor)) || parseFloat(cs.borderLeftWidth) > 0 && warm(rgb(cs.borderLeftColor))) why.push('border');
    if (warmIn(cs.boxShadow) || warmIn(cs.textShadow)) why.push('shadow');
    if (!why.length) return; const k = key(e); out[k] = out[k] || { n: 0, why: {} }; out[k].n++; why.forEach((w) => out[k].why[w] = 1);
  });
  return { id: m.id, warm: out, fonts };
}"""
res = {}
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra=extra), PORT, VW, VH, fast=True)
    w.open()
    for n in NODES:
        flags = {f: ("true" if i < n - 40 else "") for i, f in enumerate(FLAGS)}
        w.page.evaluate("o => Object.entries(o).forEach(([k, v]) => v ? localStorage.setItem(k, v) : localStorage.removeItem(k))", flags)
        w.page.reload(); w.wait(2500)
        w.js(f"window.STAGE_OPENERS[{n}]()"); w.wait(6000)
        w.js("document.querySelectorAll('.chasm3d-howto:not([hidden]) .chasm3d-howto-skip').forEach((b) => b.click())"); w.wait(600)
        w.shot(f"room_{n}")
        r = w.page.evaluate(INV); res[n] = r
        if r: print(n, r["id"], len(r["warm"]), "warm selectors;", "fonts", r["fonts"])
        w.js("document.querySelectorAll('.chasm-modal-backdrop').forEach((m) => { if (getComputedStyle(m).display !== 'none') { const x = m.querySelector('.gf-close, .chasm-close-btn, [data-close]'); if (x) x.click(); } })"); w.wait(500)
    print("ERRORS", w.errors[:6]); w.close()
json.dump(res, open(SP + "/inventory.json", "w"), indent=1)
