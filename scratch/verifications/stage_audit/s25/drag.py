"""S25 drag robustness probe (04-12-2026): drags the moon / the tower / a lamp with the real mouse, fast (few pointer events), and
checks that the figure ends under the pointer; samples its x every animation frame (reversals, jumps). Env SOFT=1 (software GL,
a few fps), THR=n (CPU throttle), DPR=2. Args: OUT [PORT 8981]."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from walk_common import W as WC  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8981
if os.environ.get("SOFT"): WC.CHROMIUM_ARGS = []
H.serve(PORT, [])
SEEN = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_gesture_seen": "seen"}
SAMPLER = """(() => { const out = []; let go = true; const f = (t) => { if (!go) return; out.push([t, window.__shadow.posOf(window.__probeId)[0]]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__probeStop = () => { go = false; return out; }; })()"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
NOTCH = "(n => n <= 0 ? -3.25 : n >= 14 ? 3.25 : -1.8 + 0.3 * (n - 1))"
HOOK = "(h => -1.8 + 0.6 * h)"
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        w = H.stage_walk(p, os.path.join(OUT, f"{vw}"), H.stage_state("s23", "s24", extra=SEEN), PORT, vw, vh)
        if os.environ.get("DPR"): pass
        w.open(); js = w.js
        if os.environ.get("THR"):
            cdp = w.ctx.new_cdp_session(w.page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(os.environ["THR"])})
        js("window.STAGE_OPENERS[45]()"); w.wait(2500)
        js("['moon','tower','mask'].forEach(f => window.__shadow.raise(f))"); w.wait(1500)
        fps = js("""async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2); }""")
        print(f"== {vw}x{vh} fps={fps} SOFT={os.environ.get('SOFT','')} THR={os.environ.get('THR','')}")
        for fid, to in (("mask", 13), ("moon", 12), ("moon", 2), ("tower", 2), ("lamp0", 0), ("tower", 13)):
            st = js("window.__shadow.state()")["stage"]
            js("window.__probeId = %s" % json.dumps(fid))
            pos = js(f"window.__shadow.posOf('{fid}')")
            a = js(f"window.__shadow.screenOf({pos[0]}, {pos[1]}, {pos[2]})")
            if fid.startswith("lamp"):
                tx = js(f"{HOOK}({to})")
            else:
                tx = js(f"{NOTCH}({to})") - (0.11 if fid == "moon" else 0)
            b = js(f"window.__shadow.screenOf({tx}, {pos[1]}, {pos[2]})")
            js(SAMPLER)
            w.page.mouse.move(a[0], a[1]); w.wait(250); w.page.mouse.down(); w.wait(120)
            w.page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, steps=2); w.page.mouse.move(b[0], b[1], steps=2); w.wait(900)
            st2 = js("window.__shadow.state()")
            w.page.mouse.up(); w.wait(500)
            out = js("window.__probeStop()")
            got = st2["stage"]["lamps"][int(fid[4])]["h"] if fid.startswith("lamp") else st2["stage"][fid]["n"]
            was = st["lamps"][int(fid[4])]["h"] if fid.startswith("lamp") else st[fid]["n"]
            rev = sum(1 for i in range(2, len(out)) if (out[i-1][1]-out[i-2][1]) * (out[i][1]-out[i-1][1]) < 0 and abs(out[i][1]-out[i-1][1]) > 0.004)
            check(got == (12 if (fid, to) == ("tower", 13) else to), f"{fid} dragged from {was} to {to}: ended at {got} (sel={st2['sel']}) reversals={rev} frames={len(out)}", st2["stage"].get(fid))
            w.page.mouse.move(5, 5)
        check(not [e for e in w.errors if "JS" in e], "no JS errors", w.errors[:3])
        w.b.close()
print("FAILS:", fails)
