"""Loading card audit (02-12-2026): each room of the Stage Path (S20–S28) and of Tower I (S29–S31, the Fourth Door) opened the first
time in a visit, films not seen, with the card switched on (window.__eclipseLoaderOn). For each: the card is up at once, its
title and how long it stays (5–10 s), what waited under it (the film, the curtain or the iris start only after it lifts), the
JS errors, and the frames of the first 3 s of play (longest frame, frames over 50 ms). Screenshots: card early, card late, after.
Args: OUT [PORT] [nodes e.g. 40,49] [mac|phone]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
import importlib.util  # noqa: E402
_t = importlib.util.spec_from_file_location("tower_harness", os.path.join(HERE, "..", "..", "tower_build", "harness.py"))
T = importlib.util.module_from_spec(_t); _t.loader.exec_module(T)
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8893
NODES = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "40,41,42,43,44,45,46,47,48,49,50,51,52").split(",")]
TAG = sys.argv[4] if len(sys.argv) > 4 else "mac"
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
H.serve(PORT, [])
STAGE = ["s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28"]
PEAK = {49: (), 50: ("s29",), 51: ("s29", "s30"), 52: ("s29", "s30", "s31")}
OPEN = "(n) => { window.__eclipseLoaderOn = true; window.__glT0 = performance.now(); (n >= 49 ? window.PEAK_OPENERS : window.STAGE_OPENERS)[n](); }"
PROBE = """() => { const g = document.querySelector('.game-loader'); const cine = [...document.querySelectorAll('.chasm3d-cine')].find((c) => !c.hidden);
  return { card: !!g, leaving: !!(g && g.classList.contains('is-leaving')), title: g ? g.querySelector('.gl-title').textContent : '',
    kicker: g ? g.querySelector('.gl-kicker').textContent : '', pct: g ? g.querySelector('.gl-pct').textContent : '',
    cine: !!cine, curtain: !!document.querySelector('.stage-curtain'), iris: !!document.querySelector('.tower-iris'),
    holding: window.EclipseLoader.holding(), t: Math.round(performance.now() - window.__glT0) }; }"""
FRAMES = """() => new Promise((ok) => { const d = []; let last = 0; const t0 = performance.now();
  const f = (now) => { if (last) d.push(now - last); last = now; if (now - t0 < 3000) requestAnimationFrame(f); else ok({ n: d.length, max: Math.round(Math.max(...d)), over50: d.filter((x) => x > 50).length }); };
  requestAnimationFrame(f); })"""
with sync_playwright() as p:
    for node in NODES:
        vw, vh = SIZES[TAG]
        if node >= 49:
            st = T.peak_state(*PEAK[node], extra={f"order_peak_watch_skipped_{n}": "true" for n in (50, 51, 52)}); sid = {49: "s29", 50: "s30", 51: "s31", 52: "s52"}[node]
        else:
            sid = STAGE[node - 40]
            st = H.stage_state(*[s for s in STAGE[:node - 40] if s not in ("s20", "s21", "s22")],
                               extra={**{f"order_sheet_seal_{n}": "true" for n in range(40, 49)}, **({"order_masks_gate_completed": "false"} if node == 40 else {})})
        w = H.stage_walk(p, os.path.join(OUT, f"{sid}_{TAG}"), st, PORT, vw, vh); w.open(); pg = w.page
        pg.evaluate(OPEN, node); pg.wait_for_timeout(300)
        early = pg.evaluate(PROBE); w.shot("card_early")
        pg.wait_for_timeout(2700); w.shot("card_late"); mid = pg.evaluate(PROBE)
        lift = None
        for _ in range(120):
            s = pg.evaluate(PROBE)
            if not s["card"] or s["leaving"]: lift = s; break
            pg.wait_for_timeout(100)
        frames = pg.evaluate(FRAMES)
        w.shot("after")
        errs = [e for e in w.errors if e.startswith("JS") or "Failed to load" in e or "HTTP 404" in e][:5]
        print(f"== {sid} {TAG}: card at 0.3s {early['card']} «{early['kicker']} / {early['title']}» {early['pct']} · "
              f"under the card: film {early['cine']}, curtain {early['curtain']}, iris {early['iris']}, holding {early['holding']} · at 3s {mid['pct']}")
        if lift:
            print(f"   lifted at {lift['t']} ms · then film {lift['cine']}, curtain {lift['curtain']}, iris {lift['iris']}, holding {lift['holding']}")
        else:
            print("   NEVER LIFTED")
        print(f"   first 3 s of play: {frames['n']} frames, longest {frames['max']} ms, over 50 ms: {frames['over50']}")
        for e in errs: print("   ERR", e[:220])
        w.b.close()
