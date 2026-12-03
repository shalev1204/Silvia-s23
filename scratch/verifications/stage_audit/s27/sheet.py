"""Contact sheet of the PNGs of a folder (to look at many screenshots in one read). Args: DIR OUT [COLS 3] [WIDTH 560] [GLOB *.png]."""
import glob, os, sys
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
cw = int(sys.argv[4]) if len(sys.argv) > 4 else 560
pat = sys.argv[5] if len(sys.argv) > 5 else "*.png"
files = sorted(glob.glob(os.path.join(d, pat)))
ims = []
for f in files:
    im = Image.open(f).convert("RGB"); k = cw / im.width; ims.append((os.path.basename(f), im.resize((cw, int(im.height * k)))))
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
H = sum(max(im.height for _, im in r) + 18 for r in rows)
sheet = Image.new("RGB", (cols * cw + (cols - 1) * 4, H), (30, 30, 30)); dr = ImageDraw.Draw(sheet); y = 0
for r in rows:
    h = max(im.height for _, im in r)
    for c, (n, im) in enumerate(r):
        x = c * (cw + 4); dr.text((x + 4, y + 2), n, fill=(255, 255, 0)); sheet.paste(im, (x, y + 16))
    y += h + 18
sheet.save(out); print(out, len(files), sheet.size)
