"""Stage rooms S20–S25 audit (02-12-2026): each room opened fresh (films and how-to seen, not won) and won, at a Mac and a phone,
then its reward. On every view: a screenshot, the JS errors, and three measured checks on the visible text of the room:
  contrast  text colour against the first opaque background behind it (WCAG ratio < 3 is flagged; gradients use their first stop)
  overlap   two visible texts whose boxes cross (neither inside the other)
  clipped   a text cut by its own box (scrollWidth > clientWidth with overflow hidden/ellipsis)
Args: OUT [PORT] [rooms e.g. 40,41] [views mac,phone]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8890
NODES = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "40,41,42,43,44,45").split(",")]
VIEWS = (sys.argv[4] if len(sys.argv) > 4 else "mac,phone").split(",")
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
H.serve(PORT, [])
ROOM = {40: ("s20", "masks", "order_masks_gate_completed"), 41: ("s21", "camera", "order_camera_obscura_completed"),
        42: ("s22", "gallery", "order_whispering_gallery_completed"), 43: ("s23", "orchestra", "order_automaton_orchestra_completed"),
        44: ("s24", "fly_tower", "order_fly_tower_completed"), 45: ("s25", "shadow_theatre", "order_shadow_theatre_completed")}
ORDER = ["s20", "s21", "s22", "s23", "s24", "s25"]
CHECK = r"""(() => {
  const root = document.querySelector('.is-stage-frame[style*="flex"], .is-stage-frame.active') || [...document.querySelectorAll('.is-stage-frame')].find((m) => getComputedStyle(m).display !== 'none');
  if (!root) return { err: 'no room open' };
  const parse = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(',').map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (e) => { let stack = []; for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n); let c = parse(cs.backgroundColor);
      if ((!c || c[3] < 0.5) && cs.backgroundImage.includes('gradient')) { const g = cs.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i); if (g) c = parse(g[0].startsWith('#') ? null : g[0]); }
      if (cs.backgroundImage.includes('url(') && !cs.backgroundImage.includes('gradient')) return null;   // a picture behind: not measurable
      if (n.tagName === 'CANVAS') return null;
      if (c && c[3] >= 0.5) { stack.push(c); if (c[3] >= 0.85) break; } }
    if (!stack.length) return null; let base = stack.pop(); while (stack.length) { const t = stack.pop(); base = base.map((v, i) => i < 3 ? v * (1 - t[3]) + t[i] * t[3] : 1); } return base; };
  const texts = []; root.querySelectorAll('*').forEach((e) => {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    if (e.closest('svg') || e.closest('[aria-hidden="true"] canvas')) return;
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return;
    let vis = true; for (let n = e; n; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.35) { vis = false; break; } }
    if (!vis) return;
    // only what she can see: the text must be on top at its own centre (a card laid over the panel hides the panel's texts)
    const cx = Math.min(innerWidth - 1, Math.max(0, (b.left + b.right) / 2)), cy = Math.min(innerHeight - 1, Math.max(0, (b.top + b.bottom) / 2));
    const top = document.elementFromPoint(cx, cy); if (!top || !(e.contains(top) || top.contains(e) || top === e)) return;
    texts.push(e); });
  const name = (e) => (e.id ? '#' + e.id : '') + '.' + ((typeof e.className === 'string' ? e.className : '').trim().split(/\s+/).slice(0, 2).join('.')) + ' "' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '"';
  const low = [], over = [], clip = [];
  texts.forEach((e) => { const cs = getComputedStyle(e), fg = parse(cs.color), bg = bgOf(e); if (fg && bg && fg[3] > 0.4) { const r = ratio(fg, bg); if (r < 3) low.push([name(e), +r.toFixed(2), cs.color, 'rgb(' + bg.slice(0, 3).map(Math.round).join(',') + ')']); }
    if ((cs.overflow.includes('hidden') || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2 && !e.closest('.chasm3d-subtitle')) clip.push(name(e)); });
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.contains(b) || b.contains(a)) continue;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (w > 4 && h > 4) over.push([name(a), name(b), Math.round(w) + 'x' + Math.round(h)]); }
  return { n: texts.length, low, over: over.slice(0, 25), clip, hscroll: document.documentElement.scrollWidth > innerWidth + 1 }; })()"""
report = {}
with sync_playwright() as p:
    for node in NODES:
        sid, key, flag = ROOM[node]
        prev = ORDER[:ORDER.index(sid)]
        seen = {f"order_{key}_howto": "seen", f"order_{key}_cine_intro": "seen", f"order_{key}_gesture_seen": "seen"}
        seals = {f"order_sheet_seal_{n}": "true" for n in range(40, 49)}
        for state in ("fresh", "done"):
            extra = {**seen, **seals}
            if state == "fresh": extra[flag] = "false"
            done = tuple(prev) + ((sid,) if state == "done" else ())
            for tag in VIEWS:
                vw, vh = SIZES[tag]
                w = H.stage_walk(p, os.path.join(OUT, f"{sid}_{state}_{tag}"), H.stage_state(*[d for d in done if d not in ("s20", "s21", "s22")], extra=extra), PORT, vw, vh)
                w.open(); js = w.js
                js(f"window.STAGE_OPENERS[{node}]()"); w.wait(4500)
                if js("!!document.querySelector('.cine-skip, [class*=cine] button[class*=skip]')"): js("document.querySelectorAll('.cine-skip, [class*=cine] button[class*=skip]').forEach((b) => b.click())"); w.wait(1500)
                w.shot("room"); res = {"room": js(CHECK)}
                if state == "done":
                    btn = js("(() => { const b = [...document.querySelectorAll('.is-stage-frame button')].find((b) => /see your reward/i.test(b.textContent) && b.getBoundingClientRect().width > 0); if (b) { b.click(); return true; } return false; })()")
                    w.wait(6500)
                    if btn: w.shot("reward"); res["reward"] = js(CHECK)
                    js("(() => { const r = document.querySelector('.chasm3d-reward'); if (r) r.scrollTop = 9999; })()"); w.wait(700); w.shot("reward_end")
                res["errors"] = [e for e in w.errors if e.startswith("JS") or "404" in e or "Failed to load" in e][:6]
                report[f"{sid} {state} {tag}"] = res
                print(f"== {sid} {state} {tag}: errors {len(res['errors'])}")
                for part in ("room", "reward"):
                    r = res.get(part)
                    if not r: continue
                    if r.get("err"): print("   ", part, r["err"]); continue
                    print(f"   {part}: {r['n']} texts, low {len(r['low'])}, overlap {len(r['over'])}, clipped {len(r['clip'])}, hscroll {r['hscroll']}")
                    for x in r["low"][:12]: print("     LOW ", x)
                    for x in r["over"][:12]: print("     OVER", x)
                    for x in r["clip"][:8]: print("     CLIP", x)
                for e in res["errors"]: print("     ERR", e[:200])
                w.b.close()
json.dump(report, open(os.path.join(OUT, "report.json"), "w"), indent=1)
