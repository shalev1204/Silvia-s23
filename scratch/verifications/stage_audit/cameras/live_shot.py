"""Drive the real S20 camera to given drag/wheel ends in a state and photograph it. Args: OUT PORT W H state(play|mid|done) JSON [[name,yaw,pitch,dist],...]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from cameras import ROOMS  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT, PORT, VW, VH, STATE, POSES = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], json.loads(sys.argv[6])
cfg = ROOMS["s20"]; extra = dict(cfg["keys"])
if STATE == "play": extra.update(cfg["play"])
if STATE == "mid": extra.update({"order_masks_gate_completed": "false", "order_masks_carved": "1"})
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state(extra=extra), PORT, VW, VH)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[40]()"); w.wait(4000)
    for name, y, pt, d in POSES:
        js(f"(() => {{ const c = window.__masks.gfx().cam; c.tYaw = {y}; c.tPitch = {pt}; c.tDist = {d}; }})()"); w.wait(3500)
        print(name, js("(() => { const p = window.__masks.gfx().camera.position; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); })()"), js("window.__masks.world().phase"))
        w.shot(name)
    print("errors", w.errors[:3]); w.b.close()
