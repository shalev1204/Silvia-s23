"""Photograph the real films of S20-S24 as they play (one frame every STEP ms), to see the camera inside the live scene.
Args: OUT PORT W H film (s20open s20close s21open s22open s23open s23close s24open s24close) [STEP]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from cameras import ROOMS  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT, PORT, VW, VH, FILM = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
STEP = int(sys.argv[6]) if len(sys.argv) > 6 else 1100
room, kind = FILM[:3], FILM[3:]
cfg = ROOMS[room]
howto = [k for k in cfg["keys"] if k.endswith("howto")][0]
extra = {howto: "seen"}
if kind == "close": extra.update({k: "seen" for k in cfg["keys"] if "cine_intro" in k})
if room == "s20" and kind == "open": extra.update(cfg["play"])
if room == "s21" and kind == "open": extra.update(cfg["play"])
if room == "s22" and kind == "open": extra.update(cfg["play"])
if room == "s23": extra["order_orchestra_heard"] = "true"
done = {"s23open": (), "s23close": (), "s24open": ("s23",), "s24close": ("s23",)}.get(FILM, ())
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state(*done, extra=extra), PORT, VW, VH)
    w.open(); js = w.js
    js(f"window.STAGE_OPENERS[{cfg['op']}]()")
    for _ in range(60):
        if js(f"!!(window.{cfg['h']} && window.{cfg['h']}.gfx && window.{cfg['h']}.gfx())"): break
        w.wait(200)
    if FILM == "s23close":
        w.wait(2000)
        for m, r in enumerate([2, 1, 5, 0, 5, 3]): js(f"window.__orchestra.setPin({m}, {r})")
        w.page.click("#btn-orchestra-play")
    if FILM == "s24close":
        w.wait(2000)
        js("window.__flytower.calm(true); window.__flytower.level(38)"); js("window.__flytower.advance(8)"); w.wait(3000)
        for k in ("s", "s", "s", "i"):
            js(f"window.__flytower.add('{k}')"); w.wait(250)
    for _ in range(300):
        if js(f"window.{cfg['h']}.cine()"): break
        w.wait(100)
    n = 0
    while js(f"window.{cfg['h']}.cine()") and n < 40:
        w.shot(f"{FILM}_{n:02d}"); n += 1; w.wait(STEP)
    print(FILM, "frames", n, "errors", w.errors[:3])
    w.b.close()
