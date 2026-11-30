"""Station 20 · the hand mirror, with real pointer events on a Mac (mouse) and a phone (touch).
Usage: python3 probe_gesture.py [mac|phone|all] [port]"""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
WHICH = sys.argv[1] if len(sys.argv) > 1 else "all"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8901
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s20"
FRESH = {"order_masks_gate_completed": "", "order_masks_carved": "0", "order_masks_howto": "seen", "order_masks_cine_intro": "seen"}
H.serve(PORT, [])
M = lambda w: w.js("window.__masks.mirror()")

class Touch:
    """A finger, through the browser's own touch input (pointerType 'touch'), with the same calls as page.mouse."""
    def __init__(self, pg):
        self.pg = pg; self.cdp = pg.context.new_cdp_session(pg); self.at = (0, 0); self.on = False
        self.cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 2})
    def _send(self, kind, pts):
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": 1} for x, y in pts]})
    def move(self, x, y, steps=1):
        x0, y0 = self.at
        for i in range(1, steps + 1):
            q = (x0 + (x - x0) * i / steps, y0 + (y - y0) * i / steps)
            if self.on:
                self._send("touchMove", [q]); self.pg.wait_for_timeout(16)
        self.at = (x, y)
    def down(self):
        self.on = True; self._send("touchStart", [self.at])
    def up(self):
        self.on = False; self._send("touchEnd", [])


def run(p, name, vw, vh):
    w = H.stage_walk(p, OUT, H.stage_state(extra=FRESH), PORT, vw, vh)
    pg = w.page
    hand = Touch(pg) if name == "phone" else pg.mouse
    w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(4200)
    print(name, "at rest", M(w)); w.shot(f"{name}_rest")
    # the ghost hand
    for i in range(60):
        w.wait(400)
        m = M(w)
        if m["ghost"] and m["lift"] > 0.95 and abs(m["at"][0] - 150) < 2:
            break
    print(name, "ghost", M(w)); w.shot(f"{name}_ghost")
    w.wait(3500); print(name, "after ghost", M(w)); w.shot(f"{name}_after_ghost")
    # she draws a poor half (the outline, pushed out), then looks with the mirror
    w.js("(() => { const t = window.__masks.targets(); window.__masks.setStrokes([t[0].map(p => [p[0] + 14 * Math.sin((p[1] - 40) / 300 * Math.PI), p[1]]), t[1].map(p => [p[0] + 3, p[1] + 16])]); })()")
    w.wait(300)
    m = M(w); sx, sy = m["screen"]
    w.js("document.querySelector('.masks-hm').addEventListener('pointerdown', e => { window.__ptype = e.pointerType; }, true)")
    hand.move(sx, sy); hand.down(); w.wait(350)
    print(name, "lifted", M(w)); w.shot(f"{name}_lifted")
    box = pg.locator("#masks-canvas").bounding_box(); k = box["width"] / 300
    def carry(ux, uy, steps=14, wait=450):
        m = M(w); g = m["grip"]; import math
        tx = box["x"] + ux * k + math.sin(0.38) * g; ty = box["y"] + uy * k + math.cos(0.38) * g
        hand.move(tx, ty, steps=steps); w.wait(wait)
        return M(w)
    print(name, "on her eye", carry(196, 166)); w.shot(f"{name}_on_her_eye")
    print(name, "on the line", carry(152, 160)); w.shot(f"{name}_on_the_line")
    print(name, "on the gold", carry(104, 164)); w.shot(f"{name}_on_the_gold")
    print(name, "chin", carry(190, 320)); w.shot(f"{name}_chin")
    hand.move(box["x"] + 250 * k, box["y"] + 120 * k, steps=3); w.wait(40); w.shot(f"{name}_swing")
    hand.up(); w.wait(200); w.shot(f"{name}_going_home"); w.wait(1200)
    print(name, "home", M(w), "seen", w.get("order_masks_gesture_seen"), "pointer type", w.js("window.__ptype")); w.shot(f"{name}_home")
    # the keyboard
    pg.focus(".masks-hm"); pg.keyboard.press("ArrowLeft"); w.wait(600)
    print(name, "keys up", M(w))
    for _ in range(4):
        pg.keyboard.press("ArrowRight")
    w.wait(500); print(name, "keys moved", M(w)); w.shot(f"{name}_keys")
    pg.keyboard.press("Escape"); w.wait(900)
    print(name, "escape", M(w), "modal", w.js("document.getElementById('modal-masks-gate').style.display"))
    print(name, "errors", w.errors)
    w.close()

with sync_playwright() as p:
    if WHICH in ("mac", "all"):
        run(p, "mac", 1440, 900)
    if WHICH in ("phone", "all"):
        run(p, "phone", 390, 844)
