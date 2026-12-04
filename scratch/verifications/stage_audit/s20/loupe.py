"""S20 hand mirror (loupe) smoothness probe, 04-12-2026: drags the mirror with the real mouse along a path, samples its position
every animation frame, and reports fps, frame gaps and jitter (back-and-forth moves of the glass), with and without the feather,
with and without a CPU throttle. Args: [PORT 8951] [THROTTLE 1]."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audit")); sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import web_smoke as S  # noqa: E402
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8951
THR = float(sys.argv[2]) if len(sys.argv) > 2 else 1
H.serve(PORT, [])
SAMPLER = """(() => { const out = []; let go = true; const b = document.querySelector('.masks-hm'); const f = (t) => { if (!go) return; const m = /translate3d\\(([-\\d.]+)px,\\s*([-\\d.]+)px/.exec(b.style.transform) || [0, 0, 0]; out.push([t, +m[1], +m[2], 0, b.classList.contains('is-held') ? 'hand' : null]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__loupeStop = () => { go = false; return out; }; })()"""
def run(p, feather, drawn, vw, vh):
    b = p.chromium.launch(args=[] if os.environ.get('SOFT') else S.CHROMIUM_ARGS)   # SOFT=1: software GL, a few frames a second (the worst machine)
    seed = {**S.DESERT_BASE, **S.DESERT_DONE, **S.ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_march_bypassed": "true", "order_masks_gesture_seen": "true",
            "order_field_wire_step": "34", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 30), **S.WIRE_PASSED}
    seed["order_masks_feather"] = {"pen": "pen", "none": "declined", "real": "", "notnow": ""}[feather]
    if os.environ.get("DPR"):
        ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=float(os.environ["DPR"])); page = ctx.new_page(); errors = []
        page.on("pageerror", lambda e: errors.append("JS error: " + str(e)[:200]))
        page.add_init_script("window.__wireFast = true; window.__wireAllChapters = true")
        sd = dict({k: "seen" for k in ("order_masks_cine_intro", "order_masks_howto", "order_masks_cine_outro")}, **seed)
        page.add_init_script(S.SEED_JS % json.dumps(sd))
    else:
        ctx, page, errors = S.new_page(b, seed)
        page.set_viewport_size({"width": vw, "height": vh})
    if THR > 1:
        cdp = ctx.new_cdp_session(page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": THR})
    page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.selectStageStation(40)"); page.wait_for_timeout(3000)
    if feather in ("real", "notnow"):
        for _ in range(40):
            if js("!!document.querySelector('#relic-tray.is-on')"): break
            page.wait_for_timeout(250)
        if feather == "real": page.click('#relic-tray [data-relic="gilded_feather"]')
        else:
            btn = page.locator('#relic-tray .rt-cancel')
            if btn.count(): btn.first.click()
            else: print("no Not now button:", js("document.getElementById('relic-tray').innerText")[:200])
        page.wait_for_timeout(700)
    box = page.locator("#masks-canvas").bounding_box(); k = box["width"] / js("window.__masks.size")[0]
    if drawn:   # her half, drawn with the real mouse (a little shaky)
        w_, h_ = js("window.__masks.size")
        for kk, stroke in enumerate(js("window.__masks.targets()")):
            pts = [(box["x"] + (x + 4 * ((i * 7 + kk) % 3 - 1)) * box["width"] / w_, box["y"] + (y + 4 * ((i * 5 + kk) % 3 - 1)) * box["height"] / h_) for i, (x, y) in enumerate(stroke)]
            page.mouse.move(*pts[0]); page.mouse.down()
            for q in pts[1:]: page.mouse.move(*q, steps=2)
            page.mouse.up()
        page.wait_for_timeout(300)
    m = js("window.__masks.mirror()")
    hand = lambda x, y: (box["x"] + x * k + m["reach"][0], box["y"] + y * k + m["reach"][1])
    js(SAMPLER)
    page.mouse.move(*m["screen"]); page.mouse.down(); page.wait_for_timeout(300)
    pts = [(196, 166), (153, 160), (104, 164), (150, 100), (200, 250), (148, 200), (110, 120)]
    for x, y in pts:
        page.mouse.move(*hand(x, y), steps=30); page.wait_for_timeout(120)
    page.mouse.up(); page.wait_for_timeout(600)
    out = js("window.__loupeStop()")
    drops = sum(1 for i in range(1, len(out) - 40) if out[i - 1][4] == "hand" and out[i][4] is None)
    print("  feather state:", js("window.__masks.feather()")["state"], "strokes drawn:", js("window.__masks.carved()"), "drops mid-drag:", drops, "subtitle:", js("(s => s ? s.innerText.slice(0, 60) : '')(document.querySelector('#modal-masks-gate .chasm3d-subtitle.is-on'))"))
    held = [o for o in out if o[4] == "hand"]
    gaps = [held[i + 1][0] - held[i][0] for i in range(len(held) - 1)]
    rev = 0
    for i in range(2, len(held)):
        for a in (1, 2):
            d1 = held[i - 1][a] - held[i - 2][a]; d2 = held[i][a] - held[i - 1][a]
            if d1 * d2 < 0 and abs(d1) > 0.6 and abs(d2) > 0.6: rev += 1
    jumps = sum(1 for i in range(1, len(held)) if abs(held[i][1] - held[i - 1][1]) + abs(held[i][2] - held[i - 1][2]) > 40)
    fps = 1000 / (sum(gaps) / len(gaps)) if gaps else 0
    print(f"feather={feather} drawn={drawn} {vw}x{vh} thr={THR}: frames={len(held)} fps={fps:.0f} maxgap={max(gaps) if gaps else 0:.0f}ms reversals={rev} jumps>40px={jumps} errors={[e for e in errors if 'JS' in e][:2]}")
    b.close()
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        for feather in (sys.argv[3].split(",") if len(sys.argv) > 3 else ("none", "pen", "real", "notnow")):
            run(p, feather, True, vw, vh)
