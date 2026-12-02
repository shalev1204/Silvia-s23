"""Freeze a Stage room and photograph the camera at given poses (to judge what the camera probe flagged).
Args: OUT PORT W H room state(play|done) JSON-list-of-[name,[px,py,pz],[lx,ly,lz]]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from cameras import ROOMS, PREV, DONE_OF  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT, PORT, VW, VH, ROOM, STATE, POSES = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6], json.loads(sys.argv[7])
H.serve(PORT, [])
cfg = ROOMS[ROOM]
extra = dict(cfg["keys"])
if STATE == "play": extra.update(cfg["play"]); done = PREV[ROOM]
else: done = DONE_OF.get(ROOM, ())
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state(*done, extra=extra), PORT, VW, VH)
    w.open(); js = w.js
    js(f"window.STAGE_OPENERS[{cfg['op']}]()")
    for _ in range(60):
        if js(f"!!(window.{cfg['h']} && window.{cfg['h']}.gfx && window.{cfg['h']}.gfx())"): break
        w.wait(200)
    w.wait(2500)
    if js(f"window.{cfg['h']}.cine()"): js(f"window.{cfg['h']}.skipCine()"); w.wait(800)
    js("window.__rafKeep = window.requestAnimationFrame; window.requestAnimationFrame = () => 0"); w.wait(300)
    for name, pp, ll in POSES:
        js(f"""(() => {{ const G = window.{cfg['h']}.gfx(), c = G.camera; c.position.set({pp[0]}, {pp[1]}, {pp[2]}); c.lookAt({ll[0]}, {ll[1]}, {ll[2]});
            c.updateMatrixWorld(); if (G.fx && G.fx.render) G.fx.render(G.scene, c, 0.016); else G.renderer.render(G.scene, c); }})()""")
        w.wait(150); w.shot(name)
    w.b.close()
