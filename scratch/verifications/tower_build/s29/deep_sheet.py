"""Station 29 deep pass: the before / after contact sheet (Mac and phone) -> <scratchpad>/tower/deep_s29/sheet_before_after.jpg"""
import glob, os
from PIL import Image, ImageDraw, ImageFont
T = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower"
def find(folder, key):
    f = sorted(glob.glob(os.path.join(T, folder, "*%s*.png" % key)))
    return f[0] if f else None
MAC_BEFORE = [("deep_s29/before_mac", k) for k in ("dome_ghost_hand", "dome_polaris", "room_first_light", "way_to_V", "shelf_opening")]
MAC_AFTER = [("deep_s29/mac", "dome_first_look"), ("deep_s29/mac", "moment_star"), ("deep_s29/mac", "rime_ghost"), ("s29/mac", "way_to_V"), ("deep_s29/mac", "lantern")]
PH_BEFORE = [("look3/phone_s29", "room")]
PH_AFTER = [("deep_s29/phone", "dome"), ("deep_s29/phone", "moment_star"), ("deep_s29/phone", "room_rime"), ("deep_s29/phone", "to_V"), ("deep_s29/phone", "lantern")]
W, H, PW = 640, 400, 185
sheet = Image.new("RGB", (W * 5, H * 2 + 400 + 3 * 34), (8, 10, 20))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 20)
except Exception: font = ImageFont.load_default()
y = 0
for label, row, size in (("BEFORE · Mac 1440x900", MAC_BEFORE, (W, H)), ("AFTER · Mac 1440x900", MAC_AFTER, (W, H))):
    d.text((10, y + 6), label, fill=(240, 220, 160), font=font); y += 34
    for i, (folder, key) in enumerate(row):
        f = find(folder, key)
        if f: sheet.paste(Image.open(f).convert("RGB").resize(size), (i * W, y))
        else: d.text((i * W + 20, y + 40), "missing: " + key, fill=(255, 120, 120), font=font)
    y += H
d.text((10, y + 6), "PHONE 390x844 · before (first still) and after", fill=(240, 220, 160), font=font); y += 34
x = 0
for folder, key in PH_BEFORE + PH_AFTER:
    f = find(folder, key)
    if f: sheet.paste(Image.open(f).convert("RGB").resize((PW, 400)), (x, y))
    x += PW + (60 if (folder, key) == PH_BEFORE[-1] else 14)
out = os.path.join(T, "deep_s29", "sheet_before_after.jpg")
sheet.save(out, quality=86); print(out)
