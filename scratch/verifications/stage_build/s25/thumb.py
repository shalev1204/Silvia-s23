"""S25 thumbnail: the theatre with the linen down in Scene I, the crescent one notch from the tower (letters gathering), no toasts.
Writes web/assets/thumbnails/shadow_theatre_preview.webp (800x500). Args: OUT [PORT 8845]."""
import io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8845
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
H.serve(PORT, ["s25"])
stage = {"lamps": [{"h": 0, "lit": True}, {"h": 3, "lit": False}, {"h": 5, "lit": False}], "moon": {"n": 3, "up": True, "lv": 4},
         "tower": {"n": 7, "up": True}, "mask": {"n": 14, "up": True}}
extra = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen",
         "order_shadow_theatre_set": "true", "order_shadow_theatre_stage": json.dumps(stage)}
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state("s23", "s24", extra=extra), PORT, 1280, 800)
    w.open(); w.js("window.STAGE_OPENERS[45]()"); w.wait(2500)
    w.js("document.querySelectorAll('.calm-toast, .chasm3d-subtitle, #shadow3d-marks, .chasm3d-hud').forEach(n => n.style.visibility = 'hidden')")
    w.js("window.__shadow.select('moon', true)"); w.wait(2500)
    png = w.page.locator("#shadow3d-stage").screenshot()
    print("errors:", [e for e in w.errors if "shadow_theatre_preview" not in e])
    w.close()
im = Image.open(io.BytesIO(png)).convert("RGB")
W0, H0 = im.size; tw = W0; th = int(W0 * 5 / 8)
if th > H0: th = H0; tw = int(H0 * 8 / 5)
top = max(0, int((H0 - th) * 0.35)); left = (W0 - tw) // 2
im = im.crop((left, top, left + tw, top + th)).resize((800, 500), Image.LANCZOS)
dst = os.path.join(ROOT, "web", "assets", "thumbnails", "shadow_theatre_preview.webp")
im.save(dst, "WEBP", quality=80, method=6); print(dst, os.path.getsize(dst))
