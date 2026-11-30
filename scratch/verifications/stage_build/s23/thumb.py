"""S23 card picture: the music room before she plays (the old pins, the door shut: no answer shown), without the HUD, saved as an 800x500 webp.
Args: OUT_PNG_DIR DEST_WEBP [PORT 8843]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from PIL import Image  # noqa: E402
OUT, DEST = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8843
H.serve(PORT, ["s23"])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state(extra={"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}), PORT, 1280, 800)
    w.open()
    w.js("window.STAGE_OPENERS[43]()"); w.wait(3000)
    w.js("document.querySelectorAll('#orchestra3d-stage .chasm3d-hud, #orchestra3d-stage .chasm3d-subtitle, .game-radio, .calm-toast, [class*=toast]').forEach(n => n.style.visibility = 'hidden')")
    w.wait(1500)
    png = os.path.join(OUT, "thumb_src.png")
    w.page.locator("#orchestra3d-stage").screenshot(path=png)
    print("errors:", w.errors)
    w.close()
im = Image.open(png).convert("RGB")
W0, H0 = im.size; tw = H0 * 8 / 5
if tw <= W0:
    x0 = (W0 - tw) / 2; im = im.crop((int(x0), 0, int(x0 + tw), H0))
else:
    th = W0 * 5 / 8; y0 = (H0 - th) / 2; im = im.crop((0, int(y0), W0, int(y0 + th)))
im = im.resize((800, 500), Image.LANCZOS)
for q in (80, 72, 64, 56):
    im.save(DEST, "WEBP", quality=q, method=6)
    if os.path.getsize(DEST) < 120 * 1024: break
print(DEST, os.path.getsize(DEST))
