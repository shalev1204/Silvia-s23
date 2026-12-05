"""The real iris opening: frames drawn while it opens (mac, and a phone with the CPU slowed 4x). Port 8942."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8942
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/iris"
H.serve(PORT, [])
with sync_playwright() as p:
    for vname, (vw, vh), thr in (("mac", (1440, 900), 1), ("phone", (390, 844), 4)):
        w = H.walk(p, OUT + "/fps_" + vname, H.peak_state(extra={"order_active_map_path": "peaks"}), PORT, vw, vh)
        w.open(); w.js("window.switchMapPath && window.switchMapPath('peaks')"); w.wait(4500)
        if thr > 1:
            c = w.page.context.new_cdp_session(w.page); c.send("Emulation.setCPUThrottlingRate", {"rate": thr})
        w.js("window.__f = []; (function t(now) { window.__f.push(now); if (window.__f.length < 400) requestAnimationFrame(t); })(performance.now()); window.TowerFrame.iris(document.getElementById('peaks-map-canvas-wrap'))")
        w.wait(1500)
        d = w.js("(() => { const f = window.__f, d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]); d.sort((a, b) => a - b); return { n: d.length, med: d[d.length >> 1], p95: d[Math.floor(d.length * 0.95)], max: d[d.length - 1], gone: !document.querySelector('.tower-iris') }; })()")
        print(vname, "throttle", thr, d, [e for e in w.errors if "favicon" not in e][:2]); w.ctx.close()
