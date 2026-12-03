"""Stage buttons on hover (02-12-2026): in each Stage room (and its how-to and reward), hover every visible button and measure its text
against its background while hovered; a ratio under 3 is flagged. Args: OUT [PORT] [nodes]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8899
NODES = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "40,41,42,43,44,45,46,47,48").split(",")]
H.serve(PORT, [])
KEY = {40: "masks", 41: "camera", 42: "gallery", 43: "orchestra", 44: "fly_tower", 45: "shadow_theatre", 46: "mirrors", 47: "lantern", 48: "mirror_stage"}
PRE = ["s23", "s24", "s25", "s26", "s27", "s28"]
MEASURE = r"""(b) => {
  const parse = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(',').map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cs = getComputedStyle(b); const fg = parse(cs.color);
  let bg = null; for (let n = b; n && !bg; n = n.parentElement) { const s = getComputedStyle(n); const g = s.backgroundImage.match(/rgba?\([^)]+\)/g);
    if (g && g.length) { const cols = g.map(parse); bg = cols.map((c) => c.slice(0, 3)).reduce((a, c) => a.map((v, i) => v + c[i] / cols.length), [0, 0, 0]); }
    else { const c = parse(s.backgroundColor); if (c && c[3] > 0.5) bg = c.slice(0, 3); } }
  if (!fg || !bg) return null; const x = lum(fg), y = lum(bg);
  return [(Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), cs.color, 'rgb(' + bg.map(Math.round).join(',') + ')'];
}"""
LIST = """() => { const m = [...document.querySelectorAll('.is-stage-frame')].find((m) => getComputedStyle(m).display !== 'none'); if (!m) return [];
  return [...m.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return r.width > 4 && r.height > 4 && !b.disabled && b.textContent.trim() && t && (b === t || b.contains(t)); })
   .map((b, i) => { b.dataset.hv = i; return [i, (b.id ? '#' + b.id : '') + '.' + b.className.split(' ').slice(0, 3).join('.'), b.textContent.trim().slice(0, 30)]; }); }"""
bad = []
def sweep(w, tag):
    for i, name, text in w.js(LIST):
        loc = w.page.locator(f'[data-hv="{i}"]').first
        try: loc.hover(timeout=1500, force=True)
        except Exception: continue
        w.wait(260)
        r = loc.evaluate(MEASURE)
        if r and r[0] < 3: bad.append((tag, name, text, round(r[0], 2), r[1], r[2])); print("LOW", tag, name, repr(text), round(r[0], 2), r[1], r[2])
    w.page.mouse.move(2, 2)
with sync_playwright() as p:
    for node in NODES:
        key = KEY[node]
        for state in ("howto", "fresh", "done"):
            extra = {f"order_{key}_cine_intro": "seen", f"order_{key}_gesture_seen": "seen"}
            if state != "howto": extra[f"order_{key}_howto"] = "seen"
            idx = node - 40
            done = PRE[:max(0, idx - 3)] + ([PRE[idx - 3]] if state == "done" and idx >= 3 else [])
            if state == "done" and idx < 3: extra[{40: "order_masks_gate_completed", 41: "order_camera_obscura_completed", 42: "order_whispering_gallery_completed"}[node]] = "true"
            if state != "done" and idx < 3: extra[{40: "order_masks_gate_completed", 41: "order_camera_obscura_completed", 42: "order_whispering_gallery_completed"}[node]] = "false"
            w = H.stage_walk(p, os.path.join(OUT, f"{node}_{state}"), H.stage_state(*done, extra=extra), PORT, 1440, 900)
            w.open(); w.js(f"window.STAGE_OPENERS[{node}]()"); w.wait(4200)
            sweep(w, f"{node} {state}")
            if state == "done":
                w.js("(() => { const b = [...document.querySelectorAll('.is-stage-frame button')].find((b) => /see your reward/i.test(b.textContent) && b.getBoundingClientRect().width > 0); if (b) b.click(); })()"); w.wait(6000)
                w.js("(() => { const r = document.querySelector('.chasm3d-reward.is-on'); if (r) r.scrollTop = 9999; })()"); w.wait(600)
                sweep(w, f"{node} reward")
            w.b.close()
print("LOW TOTAL", len(bad))
