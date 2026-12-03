"""S25 audit helper (03-12-2026): a contact sheet of the PNGs in a folder, each labelled with its name, so a whole phase can be
looked at in one read. Args: DIR OUT.png [COLS 3] [WIDTH 560] [FILTER substring, comma-separated]."""
import os, sys
from PIL import Image, ImageDraw
D, OUT = sys.argv[1], sys.argv[2]
COLS = int(sys.argv[3]) if len(sys.argv) > 3 else 3
TW = int(sys.argv[4]) if len(sys.argv) > 4 else 560
FILT = sys.argv[5].split(",") if len(sys.argv) > 5 and sys.argv[5] else None
names = sorted(n for n in os.listdir(D) if n.endswith(".png") and (not FILT or any(f in n for f in FILT)))
ims = []
for n in names:
    im = Image.open(os.path.join(D, n)).convert("RGB")
    h = int(im.height * TW / im.width)
    ims.append((n, im.resize((TW, h))))
if not ims:
    sys.exit("no images")
rows = [ims[i:i + COLS] for i in range(0, len(ims), COLS)]
H = sum(max(im.height for _, im in r) + 22 for r in rows)
sheet = Image.new("RGB", (COLS * (TW + 6), H), (24, 24, 24))
d = ImageDraw.Draw(sheet)
y = 0
for r in rows:
    x = 0
    for n, im in r:
        d.text((x + 4, y + 4), n, fill=(255, 230, 120))
        sheet.paste(im, (x, y + 20))
        x += TW + 6
    y += max(im.height for _, im in r) + 22
sheet.save(OUT)
print(OUT, sheet.size, len(ims))
