"""Contact sheets of the deep-pass pictures.  python3 deep_sheet.py <folder> [cols] [cell width] [name filter…]"""
import os, sys
from PIL import Image, ImageDraw
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s30"


def sheet(files, dest, cols=4, cw=480, labels=None):
    ims = [Image.open(f).convert("RGB") for f in files]
    if not ims: print("no pictures"); return
    cells = []
    for k, im in enumerate(ims):
        h = int(im.height * cw / im.width); c = im.resize((cw, h), Image.LANCZOS)
        d = ImageDraw.Draw(c); t = (labels[k] if labels else os.path.basename(files[k]))[:60]
        d.rectangle([0, 0, 8 + 7 * len(t), 16], fill=(0, 0, 0)); d.text((4, 2), t, fill=(255, 230, 150))
        cells.append(c)
    rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]
    W = cols * cw; H = sum(max(c.height for c in r) for r in rows)
    out = Image.new("RGB", (W, H), (10, 10, 14)); y = 0
    for r in rows:
        for i, c in enumerate(r): out.paste(c, (i * cw, y))
        y += max(c.height for c in r)
    out.save(dest, quality=88); print(dest, out.size)


if __name__ == "__main__":
    folder = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4; cw = int(sys.argv[3]) if len(sys.argv) > 3 else 480
    flt = sys.argv[4:]
    d = os.path.join(OUT, folder)
    fs = sorted(f for f in os.listdir(d) if f.endswith(".png") and (not flt or any(x in f for x in flt)))
    sheet([os.path.join(d, f) for f in fs], os.path.join(OUT, "sheet_%s%s.jpg" % (folder, ("_" + "_".join(flt)) if flt else "")), cols, cw)
