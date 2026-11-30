"""Contact sheet of a probe's stage shots: contact.py DIR TAG [scale]"""
import glob, os, sys
from PIL import Image
d, tag = sys.argv[1], sys.argv[2]; s = float(sys.argv[3]) if len(sys.argv) > 3 else 0.4
fs = [f for f in sorted(glob.glob(os.path.join(d, tag, "*.png"))) if "page" not in f]
ims = [Image.open(f) for f in fs]; w, h = ims[0].size; tw, th = int(w * s), int(h * s); cols = 3
sheet = Image.new("RGB", (tw * cols, th * ((len(ims) + cols - 1) // cols)))
for i, im in enumerate(ims): sheet.paste(im.resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
sheet.save(os.path.join(d, tag + "_contact.png")); print([os.path.basename(f) for f in fs])
