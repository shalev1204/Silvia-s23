"""Contact sheets for the S31 deep pass. python3 deep_sheet.py <folder> <out.jpg> [cols] [width] [name filter…]"""
import os, sys
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 720
filt = sys.argv[5:]
files = sorted(f for f in os.listdir(src) if f.endswith(".png") and (not filt or any(k in f for k in filt)))
ims = []
for f in files:
    im = Image.open(os.path.join(src, f)).convert("RGB"); h = int(im.height * tw / im.width); im = im.resize((tw, h), Image.LANCZOS)
    ImageDraw.Draw(im).rectangle([0, 0, tw, 20], fill=(0, 0, 0)); ImageDraw.Draw(im).text((6, 4), f, fill=(255, 230, 150)); ims.append(im)
if not ims: sys.exit("no pictures")
rows = (len(ims) + cols - 1) // cols; ch = max(i.height for i in ims)
sheet = Image.new("RGB", (cols * tw, rows * ch), (10, 10, 14))
for n, im in enumerate(ims): sheet.paste(im, ((n % cols) * tw, (n // cols) * ch))
sheet.save(out, quality=86); print(out, sheet.size, len(ims))
