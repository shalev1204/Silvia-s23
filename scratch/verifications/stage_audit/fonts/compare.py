"""Stage type = Desert type (02-12-2026). For every visible text on the Velvet Stage map, the Wire on a Stage step and the
nine rooms, read the computed type (family, size, weight, style, letter-spacing, transform, line-height), then lift the
Stage scope (html[data-map-path], .is-stage-wire, .is-stage-frame, html.in-stage-room) and read it again: any change is a
Stage override of the type. Then compare the shared room classes of each Stage room with a Desert room (S14) and a
Tower I room. Args: OUT [PORT] [only: map|wire|rooms]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8877; ONLY = sys.argv[3] if len(sys.argv) > 3 else ""
VW, VH = (int(v) for v in os.environ.get("VP", "1440x900").split("x"))
H.serve(PORT, [])
TYPO = """((root) => { const out = {}; let i = 0;
  (root ? document.querySelectorAll(root) : [document.body]).forEach((r) => r.querySelectorAll('*').forEach((e) => {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return;
    if (!e.dataset.tq) e.dataset.tq = 't' + (++window.__tq || (window.__tq = 1));
    const cls = (typeof e.className === 'string' ? e.className : '').trim().split(/\\s+/).filter((c) => c && !/^is-|active|^st-anim/.test(c)).slice(0, 2).join('.');
    out[e.dataset.tq] = { key: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls ? '.' + cls : ''), txt: [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim().slice(0, 28),
      f: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), s: cs.fontSize, w: cs.fontWeight, st: cs.fontStyle, ls: cs.letterSpacing, tt: cs.textTransform, lh: cs.lineHeight, vis: b.bottom > 0 && b.top < innerHeight };
  })); return out; })"""
PROPS = ("f", "s", "w", "st", "ls", "tt", "lh")
LIFT = """(() => { const h = document.documentElement; window.__lift = { path: h.getAttribute('data-map-path'), room: h.classList.contains('in-stage-room'),
  frames: [...document.querySelectorAll('.is-stage-frame')], wire: [...document.querySelectorAll('.is-stage-wire')] };
  if (window.__lift.path === 'stage') h.setAttribute('data-map-path', 'desert'); h.classList.remove('in-stage-room');
  window.__lift.frames.forEach((m) => m.classList.remove('is-stage-frame')); window.__lift.wire.forEach((m) => m.classList.remove('is-stage-wire')); })()"""
DROP = """(() => { const L = window.__lift; const h = document.documentElement; if (L.path) h.setAttribute('data-map-path', L.path); h.classList.toggle('in-stage-room', L.room);
  L.frames.forEach((m) => m.classList.add('is-stage-frame')); L.wire.forEach((m) => m.classList.add('is-stage-wire')); })()"""
report = {}
def lift_diff(tag, js, root=None):
    if root: js(f"document.querySelectorAll({json.dumps(root)}).forEach((r) => r.dataset.tqroot = '1')"); root = '[data-tqroot]'
    a = js(TYPO + f"({json.dumps(root)})"); js(LIFT); b = js(TYPO + f"({json.dumps(root)})"); js(DROP)
    diffs = {}
    for k, va in a.items():
        vb = b.get(k)
        if not vb: continue
        d = {p: (va[p], vb[p]) for p in PROPS if va[p] != vb[p]}
        if d: diffs.setdefault(va["key"], {"txt": va["txt"], "d": d, "n": 0})["n"] += 1
    report[tag] = diffs
    print(f"== {tag}: {len(a)} texts, {len(diffs)} overridden kinds")
    for k, v in list(diffs.items())[:60]:
        print(f"   {k[:60]:60s} x{v['n']:<3d} '{v['txt']}'  " + "  ".join(f"{p}:{x}->{y}" for p, (x, y) in v["d"].items()))
    return a
def by_class(snap):
    c = {}
    for v in snap.values():
        c.setdefault(v["key"].split("#")[0] if "#" not in v["key"] else v["key"], set()).add(tuple(v[p] for p in PROPS))
    return c
with sync_playwright() as p:
    state = H.stage_state("s23", "s24", "s25", "s26", "s27", extra={k: "seen" for k in ("order_fly_tower_howto", "order_fly_tower_cine_intro")})
    w = H.stage_walk(p, OUT, state, PORT, VW, VH); w.open(); js = w.js
    if ONLY in ("", "map"):
        js("window.switchMapPath('stage', true)"); w.wait(900)
        lift_diff("stage map", js)
    if ONLY in ("", "wire"):
        js("document.getElementById('btn-header-messenger').click()"); w.wait(2500)
        lift_diff("wire step 44", js)
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3000); w.recap()
    rooms = {}
    if ONLY in ("", "rooms"):
        for node in range(40, 49):
            js(f"window.STAGE_OPENERS[{node}]()"); w.wait(3200)
            rooms[node] = lift_diff(f"room {node}", js, ".is-stage-frame")
            w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(2500); w.recap()
        for name, opener in (("S17 desert", "window.openSolsticeModal()"), ("S18 desert", "window.openSteleModal()"), ("S29 tower I", "window.openColdDomeModal()")):
            js(opener); w.wait(3500)
            ref = js(TYPO + "('.chasm-workbench-modal.active, .modal-overlay.active, [aria-modal=\"true\"]')") or js(TYPO + "(null)")
            rc = by_class(ref); print(f"== shared classes vs {name} ({len(ref)} texts)")
            for node, snap in rooms.items():
                sc = by_class(snap)
                for k in sorted(set(sc) & set(rc)):
                    if not (sc[k] & rc[k]) and k not in ("div", "span", "p", "b", "strong", "li", "small", "em", "i"):
                        print(f"   room {node} {k[:50]:50s} stage {sorted(sc[k])[:2]}  desert {sorted(rc[k])[:2]}")
            w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(2500); w.recap()
    print("errors", [e for e in w.errors if e.startswith("JS")][:4])
    json.dump(report, open(os.path.join(OUT, "compare.json"), "w"), indent=1, default=list)
    w.b.close()
