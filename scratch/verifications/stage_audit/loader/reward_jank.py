"""Reward jank probe (02-12-2026): S20 won, its closing film not seen. Open the room with the loading card on, let the closing film
play and the reward rise on its own; record every long task (> 50 ms) and every slow frame from the card's lift to 4 s after the
reward shows, tagged by phase. Args: OUT [PORT] [node]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8895
NODE = int(sys.argv[3]) if len(sys.argv) > 3 else 40
KEY = {40: ("masks", "order_masks_gate_completed")}[NODE]
H.serve(PORT, [])
REC = """() => { window.__jank = []; window.__phase = 'card';
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__jank.push(['task', window.__phase, Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: false });
  let last = 0; const f = (now) => { if (last && now - last > 50) window.__jank.push(['frame', window.__phase, Math.round(now), Math.round(now - last)]); last = now;
    const g = document.querySelector('.game-loader'); const cine = [...document.querySelectorAll('.chasm3d-cine')].some((c) => !c.hidden);
    const item = [...document.querySelectorAll('[id*=item-acquired], .item-acquired-modal')].some((m) => m.offsetParent || getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().width > 0);
    const rw = [...document.querySelectorAll('.chasm3d-reward')].some((r) => !r.hidden);
    window.__phase = g ? 'card' : rw ? 'reward' : item ? 'item card' : cine ? 'closing film' : 'room'; requestAnimationFrame(f); }; requestAnimationFrame(f); }"""
with sync_playwright() as p:
    st = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={f"order_{KEY[0]}_howto": "seen", f"order_{KEY[0]}_cine_intro": "seen"})
    w = H.stage_walk(p, OUT, st, PORT, 1440, 900); w.open(); pg = w.page
    pg.evaluate(REC)
    pg.evaluate(f"() => {{ window.__eclipseLoaderOn = true; window.STAGE_OPENERS[{NODE}](); }}")
    phases = []
    for i in range(400):
        ph = pg.evaluate("window.__phase")
        if not phases or phases[-1][0] != ph: phases.append((ph, i * 100)); print("phase", ph, "at", i * 100, "ms", flush=True)
        if ph == "item card":
            pg.wait_for_timeout(1500); w.shot("item"); pg.evaluate("() => { const b = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /continue|keep|take|close|ok/i.test(b.textContent) && b.closest('[id*=item], .item-acquired-modal')); if (b) b.click(); }")
        if ph == "reward": pg.wait_for_timeout(4000); w.shot("reward"); break
        pg.wait_for_timeout(100)
    for j in pg.evaluate("window.__jank"): print(*j)
    w.b.close()
