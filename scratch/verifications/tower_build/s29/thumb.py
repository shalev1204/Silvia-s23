"""S29: makes web/assets/thumbnails/cold_dome_preview.webp (800x500) from the room itself: the light on its checked way, nothing drawn over the scene."""
import io, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H
from playwright.sync_api import sync_playwright
from PIL import Image
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s29/thumb"
DEST = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", "web", "assets", "thumbnails", "cold_dome_preview.webp"))
H.serve(8929, ["s29"])
with sync_playwright() as p:
    w = H.walk(p, OUT, H.peak_state(extra={"order_cold_dome_howto": "seen", "order_cold_dome_cine_intro": "seen", "order_cold_dome_slit": "true", "order_cold_dome_gesture_seen": "true"}), 8929, 1440, 900)
    w.open(); js = w.js
    js("window.PEAK_OPENERS[49]()"); w.wait(3500)
    for a, b in (("I", "IV"), ("IV", "VII"), ("VII", "V")):
        js("window.__colddome.aimAt('%s','%s')" % (a, b)); w.wait(400)
    js("window.__colddome.setMirror('V', 30)"); w.wait(1500)
    js("document.querySelectorAll('#modal-cold-dome .chasm3d-hud, #modal-cold-dome .calm-toast, #modal-cold-dome .chasm3d-subtitle, .tower-iris').forEach(n => n.style.visibility = 'hidden')")
    w.wait(600)
    png = w.page.locator("#colddome3d-canvas").screenshot()
    w.close()
im = Image.open(io.BytesIO(png)).convert("RGB")
W0, H0 = im.size; th = int(W0 * 500 / 800)
top = max(0, (H0 - th) // 2)
im = im.crop((0, top, W0, top + th)).resize((800, 500), Image.LANCZOS)
im.save(DEST, "WEBP", quality=78, method=6)
print(DEST, os.path.getsize(DEST), "bytes")
