"""Contact sheet of screenshots: python3 sheet.py OUT.jpg COLS WIDTH file1.png file2.png ... (each labelled with its name)."""
import os, sys
from PIL import Image, ImageDraw
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = [f for f in sys.argv[4:] if os.path.exists(f)]
ims = []
for f in files:
    im = Image.open(f).convert("RGB"); k = cw / im.width; ims.append((os.path.basename(f), im.resize((cw, int(im.height * k)))))
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
H = sum(max(im.height for _, im in r) + 18 for r in rows)
sheet = Image.new("RGB", (cols * (cw + 6), H), (40, 40, 40)); d = ImageDraw.Draw(sheet); y = 0
for r in rows:
    for j, (n, im) in enumerate(r):
        sheet.paste(im, (j * (cw + 6), y + 16)); d.text((j * (cw + 6) + 4, y + 2), n, fill=(255, 230, 120))
    y += max(im.height for _, im in r) + 18
sheet.save(out, quality=86); print(out, sheet.size)
