"""S31 deep pass · one sheet, before (top row of each pair) and after (below it): Mac and phone. Reads deep_s31/before and deep_s31/after
(deep_look.py) and writes deep_s31/sheet_before_after.jpg."""
import os
from PIL import Image, ImageDraw
D = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s31"
def pick(tag, mode, key):
    d = os.path.join(D, tag, mode); f = sorted(x for x in os.listdir(d) if x.endswith(".png") and key in x)
    return os.path.join(d, f[0]) if f else None
MAC = [("after_film", "after the film"), ("plumb_none", "the empty hook"), ("rings_ghost", "the rings, 5 s in"), ("pin_offered", "the pin offered"), ("discs", "her disc"), ("reward", "the reward")]
PHONE = [("plumb_none", "hook"), ("rings_ghost", "rings"), ("dial", "dial"), ("pin_offered", "pin"), ("discs", "disc"), ("lift", "lift")]
TW, TH, PW, PH = 560, 350, 180, 390
W = max(len(MAC) * TW, len(PHONE) * PW * 2 + 0); H = 2 * (TH + 22) + (PH + 22)
sheet = Image.new("RGB", (len(MAC) * TW, H), (10, 10, 14)); dr = ImageDraw.Draw(sheet)
def put(path, x, y, w, h, label, col):
    if path and os.path.exists(path): sheet.paste(Image.open(path).convert("RGB").resize((w, h), Image.LANCZOS), (x, y + 22))
    dr.rectangle([x, y, x + w, y + 21], fill=(0, 0, 0)); dr.text((x + 6, y + 5), label, fill=col)
for n, (k, lab) in enumerate(MAC):
    put(pick("before", "mac", k), n * TW, 0, TW, TH, "BEFORE · Mac · " + lab, (255, 170, 150))
    put(pick("after", "mac", k), n * TW, TH + 22, TW, TH, "AFTER · Mac · " + lab, (170, 255, 170))
y = 2 * (TH + 22)
for n, (k, lab) in enumerate(PHONE):
    put(pick("before", "phone", k), n * 2 * PW, y, PW, PH, "BEFORE · " + lab, (255, 170, 150))
    put(pick("after", "phone", k), n * 2 * PW + PW, y, PW, PH, "AFTER · " + lab, (170, 255, 170))
out = os.path.join(D, "sheet_before_after.jpg"); sheet.save(out, quality=88); print(out, sheet.size)
