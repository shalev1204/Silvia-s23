"""Installs what Antigravity delivered in scratch/stage_assets/ into the Hub (GAME_MASTER_GUIDE A-61). Safe to run again.

  python3 scratch/utils/stage_assets_install.py            everything that has arrived
  python3 scratch/utils/stage_assets_install.py --check    only say what is there and what is missing

 · mirror/mirror_reflection.jpg  -> web/assets/stage/mirror_reflection.webp (the reflection of the Living Mirror) and the nine
   relic pictures web/assets/items/item_mirror_fragment_N.jpg, each cut from that photo along the outline of its shard
   (web/assets/js/stage-mirror-data.js), so the piece in the satchel is the piece of the map.
 · mirror/glimpse_N.jpg          -> web/assets/stage/glimpse_N.webp: fragment N's own close-up, shown by that fragment in the
   map while the mirror is broken, and the source of its relic picture.
 · objects/<id>.jpg              -> web/assets/items/item_<id>.jpg, and every "item_<id>.svg" in web/hub/js becomes ".jpg".
 · objects_png/<id>.png          -> web/assets/items/item_<id>.png (the same object cut out on transparency, as the Desert's
   satchel is, 02-12-2026); it wins over the .jpg, and every "item_<id>.svg/.jpg/.webp" in web/hub/js becomes ".png".
   The nine fragments are cut on transparency too (item_mirror_fragment_N.png).
  python3 scratch/utils/stage_assets_install.py --satchel  only the satchel: the nine fragments and the objects
The placing of the photo in the glass (PHOTO) is the same in web/assets/js/stage-mirror.js: change both together."""
import json, os, re, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "scratch/stage_assets")
WEB = os.path.join(ROOT, "web")
ITEMS = os.path.join(WEB, "assets/items")
# where the photo sits in the mirror's own coordinates (the glass is 70..530 wide and 90..750 tall): x, y, width, height
PHOTO = (52.5, 90.0, 495.0, 660.0)
# what each fragment shows while the mirror is broken: [centre x, centre y, width] of its glimpse, in fractions of the photo
GLIMPSE = [[0.79, 0.115, 0.30], [0.955, 0.585, 0.16], [0.72, 0.53, 0.24], [0.82, 0.30, 0.16], [0.17, 0.76, 0.32],
           [0.33, 0.86, 0.36], [0.50, 0.275, 0.52], [0.135, 0.665, 0.22], [0.50, 0.735, 0.22]]


def place_of(points, g):
    """Where the photo lies for a fragment (the same sum as placeOf in stage-mirror.js): x, y, width, height in the mirror's units."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    ratio = PHOTO[3] / PHOTO[2]
    w = max((x1 - x0) / g[2], x1 - x0, (y1 - y0) / ratio)
    h = w * ratio
    return (min(x0, max(x1 - w, (x0 + x1) / 2 - g[0] * w)), min(y0, max(y1 - h, (y0 + y1) / 2 - g[1] * h)), w, h)
# A close-up rebuilt from bands of itself, so that what the story says is in the fragment falls inside its shard: {N: [(from_y,
# to_y), ...]} rows of mirror/glimpse_N.jpg stacked top to bottom (1024 rows in all; each seam is blended over 24 rows).
# Fragment III is a wide triangle whose whole top edge is glass: the edge of a balcony runs along it, and the arch stands under
# it at the right, as the loggia stands over the arches of the doors (S28 draws it so). Its photo has them the other way up.
GLIMPSE_STACK = {3: [(660, 1012), (12, 708)]}


def stacked(img, bands, seam=24):
    out = Image.new("RGB", img.size)
    y = 0
    for k, (a, b) in enumerate(bands):
        band = img.crop((0, a, img.width, b))
        if k == 0:
            out.paste(band, (0, 0))
        else:   # the new band starts `seam` rows early and fades in over them
            m = Image.new("L", band.size, 255); g = Image.linear_gradient("L").resize((img.width, seam))
            m.paste(g, (0, 0))
            y -= seam
            out.paste(band, (0, y), m)
        y += b - a
    return out.crop((0, 0, img.width, min(img.height, y)))


def glimpse_place(points):
    """Where a close-up (mirror/glimpse_N.jpg, square) lies for its fragment: centred on the shard and just covering it (the
    same sum as glimpseOf in stage-mirror.js)."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    side = max(max(xs) - min(xs), max(ys) - min(ys))
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    return (cx - side / 2, cy - side / 2, side, side)
OBJECTS = {"lutenist_key": "lutenist_key", "brass_plumb_bob": "brass_plumb_bob", "twin_disc": "twin_disc", "feather_twin": "feather_twin",
           "aurelia_iron_pin": "aurelia_iron_pin", "meridian_dial_front": "meridian_dial", "watch_page": "watch_page", "servant_spectacles": "servant_spectacles",
           "chart_case": "chart_case", "servant_key": "servant_key", "vow_chart": "vow_chart",
           "astrolabe": "astrolabe", "ash_mask": "ash_mask", "joined_discs": "joined_discs"}
check_only = "--check" in sys.argv


def mirror_data():
    s = open(os.path.join(WEB, "assets/js/stage-mirror-data.js"), encoding="utf-8").read()
    return json.loads(s[s.index("window.STAGE_MIRROR = ") + len("window.STAGE_MIRROR = "):].rstrip().rstrip(";"))


def install_mirror():
    src = os.path.join(SRC, "mirror/mirror_reflection.jpg")
    if not os.path.exists(src):
        print("· mirror: mirror/mirror_reflection.jpg has not arrived"); return []
    if check_only:
        print("✓ mirror: mirror_reflection.jpg is there"); return []
    photo = Image.open(src).convert("RGB")
    os.makedirs(os.path.join(WEB, "assets/stage"), exist_ok=True)
    out = os.path.join(WEB, "assets/stage/mirror_reflection.webp")
    photo.resize((990, 1320), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
    print("✓ mirror: assets/stage/mirror_reflection.webp, %d KB" % (os.path.getsize(out) // 1024))
    D = mirror_data()
    done = []
    close = 0
    for i, sh in enumerate(D["shards"]):
        # a fragment shows its own close-up when Antigravity made one (mirror/glimpse_N.jpg), else its part of the photo
        gp = os.path.join(SRC, "mirror/glimpse_%d.jpg" % (i + 1))
        if os.path.exists(gp):
            src_img = Image.open(gp).convert("RGB")
            if i + 1 in GLIMPSE_STACK:
                src_img = stacked(src_img, GLIMPSE_STACK[i + 1])
            src_img.resize((640, 640), Image.LANCZOS).save(os.path.join(WEB, "assets/stage/glimpse_%d.webp" % (i + 1)), "WEBP", quality=80, method=6)
            px, py, pw, ph = glimpse_place(sh["points"])
            close += 1
        else:
            src_img = photo
            px, py, pw, ph = place_of(sh["points"], GLIMPSE[i])
        sx, sy = src_img.width / pw, src_img.height / ph
        pts = [((x - px) * sx, (y - py) * sy) for x, y in sh["points"]]
        x0, y0 = min(p[0] for p in pts), min(p[1] for p in pts)
        x1, y1 = max(p[0] for p in pts), max(p[1] for p in pts)
        pad = 8
        box = (int(x0) - pad, int(y0) - pad, int(x1) + pad, int(y1) + pad)
        piece = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), (10, 8, 16))
        piece.paste(src_img.crop((max(0, box[0]), max(0, box[1]), min(src_img.width, box[2]), min(src_img.height, box[3]))), (max(0, -box[0]), max(0, -box[1])))
        local = [(x - box[0], y - box[1]) for x, y in pts]
        mask = Image.new("L", piece.size, 0)
        ImageDraw.Draw(mask).polygon(local, fill=255)
        # the piece fills about 76% of a 1024 square, on black like every other relic
        k = min(780 / piece.width, 780 / piece.height)
        size = (max(1, round(piece.width * k)), max(1, round(piece.height * k)))
        piece, mask = piece.resize(size, Image.BICUBIC), mask.resize(size, Image.LANCZOS)
        local = [(x * k, y * k) for x, y in local]
        # old silvered glass: a cool cast, a bright bevel along the cut and a darker line just inside it
        cool = Image.new("RGB", size, (150, 170, 200))
        piece = Image.blend(piece, cool, 0.08)
        edge = Image.new("RGBA", size, (0, 0, 0, 0))
        d = ImageDraw.Draw(edge)
        d.line(local + [local[0]], fill=(20, 16, 30, 150), width=15, joint="curve")
        d.line(local + [local[0]], fill=(236, 240, 250, 235), width=6, joint="curve")
        piece = Image.alpha_composite(piece.convert("RGBA"), edge).convert("RGB")
        # on transparency, like every relic of the satchel: the glass, and round it a faint cool glow that fades to nothing
        ox, oy = (1024 - size[0]) // 2, (1024 - size[1]) // 2
        glow = Image.new("L", (1024, 1024), 0)
        glow.paste(mask, (ox, oy))
        canvas = Image.new("RGBA", (1024, 1024), (196, 214, 240, 0))
        canvas.putalpha(glow.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * 0.42)))
        glass = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
        glass.paste(piece.convert("RGBA"), (ox, oy), mask)
        canvas = Image.alpha_composite(canvas, glass)
        out = os.path.join(ITEMS, "item_mirror_fragment_%d.png" % (i + 1))
        canvas.save(out, "PNG", optimize=True)
        done.append("mirror_fragment_%d" % (i + 1))
    print("✓ mirror: %d relic pictures (item_mirror_fragment_N.png), %d of them from their own close-up (assets/stage/glimpse_N.webp)" % (len(done), close))
    return done


def install_objects():
    done = []
    for name, rid in OBJECTS.items():
        png = os.path.join(SRC, "objects_png", name + ".png")
        src = os.path.join(SRC, "objects", name + ".jpg")
        if os.path.exists(png):
            if check_only:
                print("✓ object: %s.png is there" % name); continue
            im = Image.open(png)
            if im.mode != "RGBA":
                print("· object: objects_png/%s.png has no transparency, left out" % name); continue
            shutil.copyfile(png, os.path.join(ITEMS, "item_%s.png" % rid))
            done.append(rid); continue
        if not os.path.exists(src):
            print("· object: objects/%s.jpg has not arrived" % name); continue
        if check_only:
            print("✓ object: %s.jpg is there" % name); continue
        shutil.copyfile(src, os.path.join(ITEMS, "item_%s.jpg" % rid))
        done.append(rid)
    if done:
        print("✓ objects: " + ", ".join(done))
    return done


def repoint(ids):
    """Every 'item_<id>.svg' (or .jpg/.webp) in the Hub's scripts points at the picture installed for it: the transparent .png when
    there is one, else the .jpg (the old files stay on disk, unused)."""
    n = 0
    for base, _, files in os.walk(os.path.join(WEB, "hub/js")):
        for f in files:
            if not f.endswith(".js"):
                continue
            p = os.path.join(base, f)
            s = open(p, encoding="utf-8").read()
            t = s
            for rid in ids:
                ext = "png" if os.path.exists(os.path.join(ITEMS, "item_%s.png" % rid)) else "jpg"
                for old in ("svg", "jpg", "webp", "png"):
                    if old != ext:
                        t = t.replace("item_%s.%s" % (rid, old), "item_%s.%s" % (rid, ext))
            if t != s:
                open(p, "w", encoding="utf-8").write(t); n += 1
    if ids:
        print("✓ %d script(s) now point at the photographs" % n)


def install_audio():
    """sfx/*.wav -> web/assets/audio/stage/sfx/*.mp3 (mono), music/*.wav -> web/assets/audio/stage/music/*.mp3 (stereo).
    Only files that are new or newer than their copy are converted. The names are the contract of hub/js/stage-frame.js."""
    made = {"sfx": 0, "music": 0}
    for kind, args in (("sfx", ["-ac", "1", "-b:a", "80k"]), ("music", ["-ac", "2", "-b:a", "104k"])):
        src_dir = os.path.join(SRC, kind)
        out_dir = os.path.join(WEB, "assets/audio/stage", kind)
        names = sorted(f for f in os.listdir(src_dir) if f.lower().endswith((".wav", ".mp3", ".m4a")))
        if not names:
            print("· %s: nothing has arrived" % kind); continue
        if check_only:
            print("✓ %s: %d files are there" % (kind, len(names))); continue
        os.makedirs(out_dir, exist_ok=True)
        for f in names:
            src, out = os.path.join(src_dir, f), os.path.join(out_dir, os.path.splitext(f)[0] + ".mp3")
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
                continue
            keep = ["-ac", "2", "-b:a", "96k"] if f.startswith("whisper_pass") else args   # the one stereo effect
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-ar", "44100"] + keep + [out], check=True)
            made[kind] += 1
        total = sum(os.path.getsize(os.path.join(out_dir, f)) for f in os.listdir(out_dir))
        print("✓ %s: %d converted, %d files in the Hub, %.1f MB" % (kind, made[kind], len(os.listdir(out_dir)), total / 1048576))


def install_pictures():
    """map/tower_cutaway.png and the textures of the frame -> web/assets/stage/*.webp (the second view of the map, the curtain)."""
    out_dir = os.path.join(WEB, "assets/stage")
    os.makedirs(out_dir, exist_ok=True)
    for src, name, size, q in (("map/tower_cutaway.png", "tower_cutaway", (1000, 1500), 82), ("textures/velvet_curtain.jpg", "velvet_curtain", (512, 1024), 80),
                               ("textures/gold_fringe.png", "gold_fringe", (1024, 128), 84), ("textures/playbill_paper.jpg", "playbill_paper", (800, 1133), 80),
                               ("textures/footlight_shell.png", "footlight_shell", (192, 192), 84)):
        path = os.path.join(SRC, src)
        if not os.path.exists(path):
            print("· picture: %s has not arrived" % src); continue
        if check_only:
            print("✓ picture: %s is there" % src); continue
        im = Image.open(path)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB").resize(size, Image.LANCZOS)
        out = os.path.join(out_dir, name + ".webp")
        im.save(out, "WEBP", quality=q, method=6)
        print("✓ picture: assets/stage/%s.webp, %d KB" % (name, os.path.getsize(out) // 1024))


def plain_masks(im):
    """The masks plate came with four marked masks (a crack on 2, a tear on 7, a feather by 9, tassels on 12) that are not the
    flaws of the printed page (2, 4, 5, 8, 10, 11). In the hall the twelve great masks are plain, the faces are only on paper:
    so every mark is covered with a clean piece of the same column, one row of masks up or down (the folds run straight down)."""
    src = im.copy()
    def face(cx, cy, from_cy, rx=62, ry=84):
        box = (cx - rx - 6, from_cy - ry - 6, cx + rx + 6, from_cy + ry + 6)
        tile = src.crop(box)
        m = Image.new("L", tile.size, 0); ImageDraw.Draw(m).ellipse((6, 6, tile.width - 7, tile.height - 7), fill=255)
        im.paste(tile, (box[0], cy - ry - 6), m.filter(ImageFilter.GaussianBlur(3)))
    def strip(x0, x1, s0, s1, d0):
        tile = src.crop((x0, s0, x1, s1))
        m = Image.new("L", tile.size, 0); ImageDraw.Draw(m).rectangle((4, 6, tile.width - 5, tile.height - 7), fill=255)
        im.paste(tile, (x0, d0), m.filter(ImageFilter.GaussianBlur(3)))
    face(625, 330, 517)                 # mask 2: the crack
    face(910, 517, 330)                 # mask 7: the tear
    strip(336, 400, 392, 612, 577)      # mask 9: the feather on the curtain at its left
    face(455, 700, 517)                 #   and where its quill touched the face
    strip(1000, 1031, 500, 640, 685)    # mask 12: the left tassel
    strip(1137, 1172, 500, 645, 685)    #   the right tassel
    face(1083, 700, 517)                #   and where the cords were tied
    strip(343, 394, 400, 437, 770)      # the tip of the quill
    strip(1028, 1046, 571, 610, 756)    # the end of the left cord
    strip(1120, 1153, 573, 634, 758)    # the end of the right tassel
    return im


def install_scenes():
    """scenes/room_s2X_*.jpg -> the picture of each room (760 x 480 on the Quest Map card and the Field Journal) and
    scenes/aurelia_note_blank.jpg -> web/assets/stage/aurelia_note.webp (the card the S22 reward writes her three words on)."""
    thumbs = os.path.join(WEB, "assets/thumbnails")
    for name, out in (("room_s20_masks_gate", "masks_gate_preview"), ("room_s21_camera_obscura", "camera_obscura_preview"),
                      ("room_s22_whispering_gallery", "whispering_gallery_preview")):
        path = os.path.join(SRC, "scenes", name + ".jpg")
        if not os.path.exists(path):
            print("· scene: scenes/%s.jpg has not arrived" % name); continue
        if check_only:
            print("✓ scene: %s.jpg is there" % name); continue
        dst = os.path.join(thumbs, out + ".webp")
        im = Image.open(path).convert("RGB")
        if name == "room_s20_masks_gate":
            im = plain_masks(im)
        im.resize((760, 480), Image.LANCZOS).save(dst, "WEBP", quality=84, method=6)
        print("✓ scene: assets/thumbnails/%s.webp, %d KB" % (out, os.path.getsize(dst) // 1024))
    path = os.path.join(SRC, "scenes/aurelia_note_blank.jpg")
    if os.path.exists(path) and not check_only:
        im = Image.open(path).convert("RGB")
        # trim the black around the card (it fills about 85% of the frame), then keep the paper's own colour out to the edges
        px = im.convert("L").point(lambda v: 255 if v > 40 else 0)
        box = px.getbbox()
        im = im.crop(box).resize((600, round(600 * (box[3] - box[1]) / (box[2] - box[0]))), Image.LANCZOS)
        dst = os.path.join(WEB, "assets/stage/aurelia_note.webp")
        im.save(dst, "WEBP", quality=84, method=6)
        print("✓ scene: assets/stage/aurelia_note.webp, %d KB, %dx%d" % (os.path.getsize(dst) // 1024, im.width, im.height))


if __name__ == "__main__" and "--satchel" in sys.argv:
    ids = install_mirror() + install_objects()
    if not check_only:
        repoint(ids)
elif __name__ == "__main__":
    install_scenes()
    install_pictures()
    install_audio()
    ids = install_mirror() + install_objects()
    if not check_only:
        repoint(ids)
