"""Contact sheet of a folder of screenshots: python3 sheet.py DIR [cols] [width]"""
import os, sys
from PIL import Image, ImageDraw
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 3; tw = int(sys.argv[3]) if len(sys.argv) > 3 else 640
fs = sorted(f for f in os.listdir(d) if f.endswith(".png") and not f.startswith("_sheet"))
sel = sys.argv[4].split(",") if len(sys.argv) > 4 else None
if sel: fs = [f for f in fs if any(f.startswith(s) for s in sel)]
ims = [Image.open(os.path.join(d, f)).convert("RGB") for f in fs]
th = max(int(i.height * tw / i.width) for i in ims) + 22
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * tw, rows * th), "white"); D = ImageDraw.Draw(S)
for k, (f, im) in enumerate(zip(fs, ims)):
    im = im.resize((tw, int(im.height * tw / im.width)))
    x, y = (k % cols) * tw, (k // cols) * th
    S.paste(im, (x, y + 22)); D.text((x + 4, y + 4), f, fill="black")
out = os.path.join(d, "_sheet.png"); S.save(out); print(out, S.size)
