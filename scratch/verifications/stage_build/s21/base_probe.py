"""S21 gesture · baseline: the play view on a Mac and a phone, and where the free room on the stage is. Args: [PORT 8902]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8902
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s21/base"
H.serve(PORT, [])
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"})
        for k in ("order_camera_obscura_completed", "order_camera_obscura_fails", "order_camera_obscura_found"): st.pop(k, None)
        w = H.stage_walk(p, os.path.join(OUT, tag), st, PORT, vw, vh)
        w.open(); w.js("window.STAGE_OPENERS[41]()"); w.wait(5000)
        r = lambda sel: w.js("s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }", sel)
        print(tag, "stage", r("#camera3d-stage"), "picture", r("#camera3d-picture"), "panel", r("#modal-camera-obscura .chasm3d-panel"), "ring", r("#camera-ring"), "status", r("#camera3d-status"), "subtitle", r("#camera3d-subtitle"))
        print(tag, "stage children:", w.js("[...document.getElementById('camera3d-stage').children].map(e => e.tagName + '.' + e.className + '#' + e.id)"))
        w.shot("play_blurred")
        w.page.focus("#camera-ring"); w.page.keyboard.press("Home"); w.wait(2500); w.shot("play_sharp")
        print(tag, "errors", w.errors[:5]); w.close()
