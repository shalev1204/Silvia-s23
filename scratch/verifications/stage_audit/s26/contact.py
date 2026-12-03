"""Contact sheets for the S26 audit screenshots: python3 contact.py DIR OUT.jpg [NAMES comma-separated] [COLS 3] [WIDTH 620].
Each tile is labelled with its file name, so a single Read shows a whole phase."""
import os, sys
from PIL import Image, ImageDraw

d, out = sys.argv[1], sys.argv[2]
names = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] else sorted(f[:-4] for f in os.listdir(d) if f.endswith(".png"))
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3
tw = int(sys.argv[5]) if len(sys.argv) > 5 else 620
ims = []
for n in names:
    p = os.path.join(d, n + ".png")
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert("RGB")
    im = im.resize((tw, int(im.height * tw / im.width)))
    ims.append((n, im))
if not ims:
    sys.exit("no images")
rows = (len(ims) + cols - 1) // cols
th = max(i.height for _, i in ims) + 22
sheet = Image.new("RGB", (cols * (tw + 6), rows * th), (30, 30, 30))
dr = ImageDraw.Draw(sheet)
for k, (n, im) in enumerate(ims):
    x, y = (k % cols) * (tw + 6), (k // cols) * th
    sheet.paste(im, (x, y + 20))
    dr.text((x + 4, y + 4), n, fill=(255, 230, 120))
sheet.save(out, quality=85)
print(out, sheet.size)
