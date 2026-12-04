"""Robustness sweep helpers for the Stage rooms S26-S28 (04-12-2026), shared by sNN/robust.py.
walk(): a harness Walk with the knobs of the S20 loupe probe: SOFT (software GL, a few fps = the worst machine), DPR, a CPU throttle
through CDP, a phone with has_touch, reduced motion. sampler(): records one JS expression on every animation frame and reports fps,
frame gaps, reversals (back-and-forth moves larger than a threshold) and jumps."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
sys.path.insert(0, os.path.join(HERE, "..", "..", "desert_audit"))
import harness as H  # noqa: E402
import walk_common  # noqa: E402
from walk_common import Walk, W  # noqa: E402

def walk(p, out, state, port, vw=1440, vh=900, soft=False, dpr=None, touch=False, throttle=1, reduced=False):
    w = Walk.__new__(Walk)
    dpr = dpr or float(os.environ.get("DPR", "1"))
    w.out = out; os.makedirs(out, exist_ok=True); w.errors = []; w.n = 0
    w.b = p.chromium.launch(args=[] if soft else W.CHROMIUM_ARGS)
    w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block", device_scale_factor=dpr, has_touch=touch, is_mobile=False)
    w.ctx.set_default_timeout(60000); w.ctx.set_default_navigation_timeout(120000)
    w.page = w.ctx.new_page(); pg = w.page
    pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
    pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
    pg.on("response", lambda r: w.errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
    pg.add_init_script("window.__wireFast = true")
    pg.add_init_script(walk_common.SEED % json.dumps(state))
    pg.add_init_script(walk_common.LOG_JS)
    w.base = f"http://127.0.0.1:{port}"
    w.logf = open(os.path.join(out, "log.txt"), "a", encoding="utf-8")
    w.cdp = w.ctx.new_cdp_session(pg)
    if throttle > 1: w.cdp.send("Emulation.setCPUThrottlingRate", {"rate": throttle})
    if reduced: pg.emulate_media(reduced_motion="reduce")
    return w

def sample_start(w, expr):
    """expr: a JS expression giving a list of numbers (or null) for this frame"""
    w.js("""(expr) => { const f0 = new Function('return (' + expr + ')'); const out = []; let go = true;
      const f = (t) => { if (!go) return; let v = null; try { v = f0(); } catch (e) { v = null; } out.push([t, v]); requestAnimationFrame(f); };
      requestAnimationFrame(f); window.__sampStop = () => { go = false; return out; }; }""", expr)

def sample_stop(w, eps=0.6, jump=40):
    out = w.js("window.__sampStop()")
    rows = [o for o in out if o[1] is not None]
    gaps = [out[i + 1][0] - out[i][0] for i in range(len(out) - 1)]
    rev = 0; jumps = 0
    if rows:
        dims = len(rows[0][1])
        for i in range(2, len(rows)):
            for a in range(dims):
                d1 = rows[i - 1][1][a] - rows[i - 2][1][a]; d2 = rows[i][1][a] - rows[i - 1][1][a]
                if d1 * d2 < 0 and abs(d1) > eps and abs(d2) > eps: rev += 1
        for i in range(1, len(rows)):
            if sum(abs(rows[i][1][a] - rows[i - 1][1][a]) for a in range(min(2, dims))) > jump: jumps += 1
    fps = 1000 / (sum(gaps) / len(gaps)) if gaps else 0
    return {"frames": len(rows), "fps": round(fps, 1), "maxgap": round(max(gaps) if gaps else 0), "rev": rev, "jumps": jumps, "rows": rows}

def touch_ev(w, kind, pts):
    """CDP touch: kind touchStart/touchMove/touchEnd/touchCancel, pts [(x,y),...]"""
    w.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})

def js_errors(w):
    return [e for e in w.errors if "favicon" not in e]
