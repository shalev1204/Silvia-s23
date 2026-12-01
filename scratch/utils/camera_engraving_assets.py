"""Station 21: the city of the page "The Camera Obscura" for the Hub.

The printed page carries the engraving journal/page20/assets/city_inverted_alpha.png, which is the upright
engraving city_upright_alpha.png turned half a circle. The wall of the dark room shows that same engraving upright,
so Silvia compares one drawing with itself. Two files come out, both cropped to the band of the city
(engraving rows CROP_Y0..CROP_Y1, full width), in the coordinates s21-camera-obscura.js uses (ENGRAVING):

  web/assets/stage/camera_city_light.webp  the lines as light on plaster: cream, alpha = how dark the pencil was
  web/assets/stage/camera_city_ink.webp    the lines as ink, for the small city on the reward's parchment

Run: python3 scratch/utils/camera_engraving_assets.py   (deterministic; the page itself is never touched)
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "journal", "page20", "assets", "city_upright_alpha.png")
OUT = os.path.join(ROOT, "web", "assets", "stage")
CROP_Y0, CROP_Y1 = 66, 560          # keep in step with ENGRAVING.crop in s21-camera-obscura.js
LIGHT = (255, 241, 204)
# What the new things on the wall cover, wiped out of both files (engraving pixels, before the crop): the foot of the stalls
# behind the cart, and the two open shutter leaves with the window between them (the closed leaves are drawn over it).
# Keep in step with CHANGE_ART in s21-camera-obscura.js.
WIPES = [[(842, 518), (848, 507), (876, 492), (878, 462), (958, 462), (958, 518)],
         [(1027, 379), (1096, 379), (1096, 435), (1027, 435)]]


def main():
    src = Image.open(SRC).convert("RGBA")
    band = src.crop((0, CROP_Y0, src.width, CROP_Y1))
    r, g, b, a = band.split()
    wipe = ImageDraw.Draw(a)
    for poly in WIPES:
        wipe.polygon([(x, y - CROP_Y0) for x, y in poly], fill=0)
    lum = Image.merge("RGB", (r, g, b)).convert("L")
    # light: the darker the pencil, the brighter the light; the paper (and the transparent margin) gives none
    dark = lum.point(lambda v: max(0, min(255, int(((255 - v) / 255.0) ** 0.8 * 255 * 1.3))))
    alpha = Image.composite(dark, Image.new("L", band.size, 0), a)
    light = Image.new("RGBA", band.size, LIGHT + (0,))
    light.putalpha(alpha)
    light.save(os.path.join(OUT, "camera_city_light.webp"), "WEBP", quality=82, method=6)
    # ink: the engraving as it is, on a transparent ground, a little smaller (it is shown about 420 px wide)
    ink = Image.new("RGBA", band.size, (58, 34, 30, 0))
    ink.putalpha(Image.composite(dark, Image.new("L", band.size, 0), a))
    ink = ink.resize((1032, round(band.height * 1032 / band.width)), Image.LANCZOS)
    ink.save(os.path.join(OUT, "camera_city_ink.webp"), "WEBP", quality=80, method=6)
    for n in ("camera_city_light.webp", "camera_city_ink.webp"):
        p = os.path.join(OUT, n)
        print(n, Image.open(p).size, os.path.getsize(p) // 1024, "KB")


if __name__ == "__main__":
    main()
