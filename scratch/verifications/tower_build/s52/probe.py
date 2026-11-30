"""The Fourth Door (node 52): the probe. Plays the whole room on a Mac (1440×900) and a phone (390×844) with REAL input (the mouse
held and let go on the bronze, a ring carried round by the hand, the wheel, the keys, one finger through the browser's own touch
input, a signature drawn on the pad), in reduced motion, and with the keyboard alone. Saves pictures and prints what it finds.
It never prints what a ring shows nor how far a ring is from its place (Rule 9: the values of the letters are hers to find).
python3 probe.py [film] [mac] [phone] [reduced] [keys]     (no word: everything)
Pictures: /private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s52/<part>/"""
import json, math, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8952
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s52"
WHAT = [a for a in sys.argv[1:]] or ["film", "mac", "phone", "reduced", "keys"]
SKIP = {"order_peak_watch_skipped_52": "true"}
SEEN = {**SKIP, "order_fourth_door_cine_intro": "seen", "order_fourth_door_howto": "seen"}
OK_404 = ("the-fourth-door.webp", "letter.jpg")
results = []


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:220]) if detail and not ok else ""))


def errors_of(w):
    return [e for e in w.errors if not any(k in e for k in OK_404) and "status of 404" not in e]


def with_relics(st, *ids):
    inv = json.loads(st.get("order_inventory_relics", "[]"))
    for i in ids:
        if i not in inv: inv.append(i)
    st["order_inventory_relics"] = json.dumps(inv); return st


class Room:
    def __init__(self, w):
        self.w = w; self.pg = w.page
        for f in os.listdir(w.out):
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    def st(self): return self.w.js("window.__fourthdoor.state()")
    def world(self): return self.w.js("window.__fourthdoor.world()")
    def rings(self): return self.w.js("window.__fourthdoor.rings()")
    def gap(self): return self.w.js("window.__fourthdoor.gap()")
    def text(self, i): return self.w.js("(document.getElementById('%s') || {innerText: ''}).innerText" % i)
    def shown(self): return self.w.js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none"
    def get(self, k): return self.w.js("k => localStorage.getItem(k)", k)
    def open(self, wait=4200):
        self.w.js("window.PEAK_OPENERS[52]()"); self.w.wait(wait)   # the iris of the lead's frame covers the first three seconds
    def knock(self, hold_ms, at=None, gap_ms=0):
        m = self.pg.mouse
        at = at or self.w.js("window.__fourthdoor.door()")
        m.move(at[0], at[1]); m.down(); self.w.wait(hold_ms); m.up()
        if gap_ms: self.w.wait(gap_ms)
    def call(self, at=None):
        for _ in range(3): self.knock(90, at, 190)
        self.w.wait(380)
        self.knock(560, at, 260)
        self.knock(560, at)
    def carry(self, i, notches, steps=18):
        """press ring i near its rim and carry it round by `notches` numbers (clockwise counts up), then let go"""
        q = self.rings()[i]; c, R = q["at"], q["r"]; m = self.pg.mouse
        a0 = -math.pi / 2; a1 = a0 + notches * 2 * math.pi / 26
        rr = R * 1.0
        m.move(c[0] + rr * math.cos(a0), c[1] + rr * math.sin(a0)); self.w.wait(80); m.down(); self.w.wait(80)
        for k in range(1, steps + 1):
            a = a0 + (a1 - a0) * k / steps
            m.move(c[0] + rr * math.cos(a), c[1] + rr * math.sin(a)); self.w.wait(40)
        self.w.wait(200); m.up(); self.w.wait(500)


def part_film(p):
    print("\n== The door shut, the watch, the opening film, How to play (Mac) ==")
    w = H.walk(p, OUT + "/film", H.peak_state("s29", "s30"), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500)
    check(w.js("typeof window.PEAK_OPENERS[52]") == "function" and w.js("typeof window.PEAK_CARDS[52]") == "function", "the room registers its door and its card on node 52")
    r.open(900)
    check(not r.shown() and w.js("window.PEAK_CARDS[52]().state") == "shut", "the door is shut before the Alignment is won")
    w.close()
    w = H.walk(p, OUT + "/film", H.peak_state("s29", "s30", "s31", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500)
    check(w.js("window.PEAK_CARDS[52]().state") == "open", "after the Alignment (and its watch) the card says open")
    r.open(3400)
    check(r.shown() and w.js("window.__fourthdoor.cine()") and r.st()["film"] == "open", "the opening film plays the first time", r.st())
    w.shot("01_film_bridge"); w.wait(4200); w.shot("02_film_bridge_late"); w.wait(3600); w.shot("03_film_lamp"); w.wait(5600); w.shot("04_film_door")
    for _ in range(20):
        if not w.js("window.__fourthdoor.cine()"): break
        w.wait(500)
    w.wait(600)
    check(r.st()["howto"], "How to play opens after the film the first time")
    w.shot("05_howto")
    w.page.click("#btn-fourthdoor-howto-skip"); w.wait(2600)
    check(r.st()["humming"], "then Aurelia hums her call, and the strip shows it", r.st())
    w.shot("06_aurelia_hums")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (film)", errors_of(w))
    w.close()


def part_mac(p):
    print("\n== The whole room with the mouse (Mac 1440×900) ==")
    st = with_relics(H.peak_state("s29", "s30", "s31", extra=SEEN), "servant_coin", "feather_twin", "meridian_dial")
    w = H.walk(p, OUT + "/mac", st, PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500); r.open()
    wd = r.world()
    check(r.shown() and wd.get("gl") and r.st()["phase"] == "call", "the door opens in 3D, at the call", wd)
    w.wait(2500); w.shot("01_door")
    # a wrong rhythm: two quick knocks and silence
    r.knock(90, gap_ms=200); r.knock(90); w.wait(2300)
    s = r.st()
    check(not s["called"] and r.text("fourthdoor-call-feedback") and s["hintLevel"][0] >= 0, "a wrong rhythm fades, and Aurelia hums it again", r.text("fourthdoor-call-feedback"))
    w.wait(3600)
    # the right one, with a picture while the bronze hums under a held knock
    at = w.js("window.__fourthdoor.door()"); m = w.page.mouse
    for _ in range(3): r.knock(90, at, 190)
    w.wait(380); m.move(at[0], at[1]); m.down(); w.wait(500); w.shot("02_long_knock_hums"); m.up(); w.wait(260)
    r.knock(560, at)
    w.wait(600); w.shot("03_rings_wake")
    s = r.st()
    check(s["called"] and r.get("order_fourth_door_called") == "true", "three short, a pause, two long: the bronze answers", s)
    w.wait(2600)
    check(r.st()["phase"] == "rings" and r.world()["plates"], "the six rings are awake; their numbers show under them", r.st())
    w.wait(1800); w.shot("04_rings_ghost")
    check(r.world()["ghost"], "the ghost hand carries ring I round, the first time")
    # the gesture: ring I carried round three clicks by hand
    before = [q["shows"] for q in r.rings()]
    r.carry(0, 3)
    after = [q["shows"] for q in r.rings()]
    check((after[0] - before[0]) % 26 == 3 and after[1:] == before[1:] and w.js("window.__fourthdoor.gestureSeen()"), "carried round by hand, ring I moves three numbers on, the others stay", "")
    w.shot("05_ring_carried")
    # the wheel on ring II
    q = r.rings()[1]; m.move(q["at"][0], q["at"][1]); w.wait(100)
    for _ in range(2): m.wheel(0, 100); w.wait(120)
    w.wait(500)
    check((r.rings()[1]["shows"] - after[1]) % 26 == 2, "the wheel turns the ring under the pointer, one number a notch")
    # three tries at the ◐ with the wrong name
    b = w.js("window.__fourthdoor.boss()")
    for _ in range(3): m.click(b[0], b[1]); w.wait(700)
    s = r.st()
    check(s["tries"] == 3 and s["phase"] == "rings" and "Whose?" in r.text("fourthdoor-dispatch-text"), "three tries: the door shivers; Hermes asks whose name", r.text("fourthdoor-dispatch-text"))
    check("The key is the one she answers to." in r.text("modal-fourth-door"), "Aurelia's line is there for her")
    w.shot("06_shivers")
    # the name, ring by ring, by hand (a carry for each, the shorter way round)
    for i in range(6):
        for _ in range(3):
            g = r.gap()[i]
            if g == 0: break
            r.carry(i, g, steps=max(10, abs(g) * 3))
    w.wait(300)
    check(all(g == 0 for g in r.gap()), "each ring carried by hand to its place")
    w.wait(1200)
    s = r.st()
    check(s["done"] and s["film"] == "door", "all six true: the door opens by itself, and its film plays", s)
    w.wait(2600); w.shot("07_door_swings"); w.wait(4500); w.shot("08_film_cedar"); w.wait(6000); w.shot("09_film_lamps")
    for _ in range(20):
        if not w.js("window.__fourthdoor.cine()"): break
        w.wait(500)
    w.wait(1200)
    s = r.st()
    check(s["phase"] == "vault" and s["scene"] == "in" and r.get("order_vault_opened") == "true", "inside: the Vault of the Grand Eclipse", s)
    w.shot("10_vault")
    # the clasp: a door token of the Order
    b = w.js("window.__fourthdoor.act('book')"); m.click(b[0], b[1]); w.wait(900)
    check(w.js("window.RelicUse.isOpen()"), "the clasp asks for a door token (the satchel opens)")
    w.shot("11_clasp_tray")
    w.page.click(".relic-tray .rt-item[data-relic='servant_coin']"); w.wait(1200)
    w.shot("12_coin_spent")
    for _ in range(12):
        if w.js("getComputedStyle(document.getElementById('modal-item-relinquished') || document.body).display") == "none" or not w.js("!!document.getElementById('modal-item-relinquished')"): break
        w.wait(500)
    w.wait(1500)
    check(r.st()["clasp"] == "servant_coin" and "servant_coin" in (r.get("order_relics_spent") or ""), "the Servant's coin opens the clasp, and is spent", r.st())
    w.shot("13_book_open")
    # signing: a real signature drawn on the pad
    b = w.js("window.__fourthdoor.act('book')"); m.click(b[0], b[1]); w.wait(700)
    check(r.st()["pad"] and "twin feather" in w.js("document.querySelector('.fourthdoor-pad').innerText"), "the pad opens, with the twin feather")
    box = w.js("(() => { const r = document.querySelector('.fdp-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    x0, y0, bw, bh = box
    m.move(x0 + bw * 0.12, y0 + bh * 0.6); m.down()
    for k in range(60):
        t = k / 59
        m.move(x0 + bw * (0.12 + 0.7 * t), y0 + bh * (0.55 - 0.22 * math.sin(t * math.pi * 6) * (1 - t * 0.4))); w.wait(12)
    m.up(); w.wait(300)
    w.shot("14_pad_signed")
    w.page.click(".fdp-ok"); w.wait(900)
    sig = r.get("order_vault_signature") or ""
    check(sig.startswith("data:image/png") and len(sig) < 20000, "her signature is kept small", len(sig))
    w.shot("15_book_signed")
    w.wait(6000); w.shot("16_ceiling_sky")
    check(r.st()["card"] == "is-sky" and r.get("order_vault_sky_seen") == "true", "the ceiling draws her figure; the sky card opens", r.st())
    w.wait(1200); w.shot("17_sky_card")
    w.page.keyboard.press("Escape"); w.wait(2600)   # the camera comes back down to the room
    for name, kind in (("letter", "is-letter"), ("envelope", "is-envelope"), ("glass", "is-glass")):
        b = w.js("window.__fourthdoor.act('%s')" % name)
        check(w.js("([x, y]) => (document.elementFromPoint(x, y) || {}).id", b) == "fourthdoor3d-canvas", "the %s is in sight from the middle of the room" % name, b)
        m.click(b[0], b[1]); w.wait(1500)
        check(r.st()["card"] == kind, "the %s opens from the scene" % name, r.st())
        w.shot("18_card_" + name)
        if name == "glass":
            w.page.click(".fdc-turn"); w.wait(900); w.shot("19_glass_turned")
        w.page.keyboard.press("Escape"); w.wait(2600)
    txt = r.text("modal-fourth-door")
    check("ticket" not in txt.lower().replace("none of them was ever a ticket", ""), "the one approved line is the only one with that word")
    check(not r.world()["plates"], "no ring numbers anywhere inside the Vault")
    w.page.click("#btn-fourthdoor-transmission"); w.wait(1200); w.shot("20_transmission")
    check(r.st()["card"] == "is-wire" and "Hermes, out." in w.js("document.querySelector('.fourthdoor-card').innerText"), "Hermes's last transmission")
    w.page.click(".fdc-thanks"); w.wait(5200); w.shot("21_end")
    s = r.st()
    check(s["end"] and s["finished"] and "The Order thanks its Keeper." in w.js("document.querySelector('.fourthdoor-end').innerText"), "the end: The Order thanks its Keeper", s)
    w.js("document.querySelector('.fde-scroll').scrollTop = 9999"); w.wait(500); w.shot("22_end_foot")
    w.page.click(".fde-stay"); w.wait(800); w.shot("23_vault_memory")
    w.page.click("#btn-close-fourthdoor"); w.wait(800); r.open(1500)
    s = r.st()
    check(s["phase"] == "vault" and s["scene"] == "in" and r.text("fourthdoor-victory"), "opened again, the Vault directly, as she left it", s)
    w.shot("24_reopened")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (Mac)", errors_of(w))
    w.close()


def part_phone(p):
    print("\n== One finger (phone 390×844) ==")
    w = H.walk(p, OUT + "/phone", H.peak_state("s29", "s30", "s31", extra=SEEN), PORT, 390, 844); r = Room(w)
    cdp = w.ctx.new_cdp_session(w.page)
    cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    w.open(); w.wait(1500); r.open()
    def touch(kind, pts):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i, "radiusX": 6, "radiusY": 6, "force": 1} for i, (x, y) in pts]})
    def tap(at, hold):
        touch("touchStart", [(0, at)]); w.wait(hold); touch("touchEnd", [])
    w.wait(2500); w.shot("01_door")
    wide = w.js("document.documentElement.scrollWidth")
    check(wide <= 392, "nothing is wider than the phone", wide)
    at = w.js("window.__fourthdoor.door()")
    for _ in range(3): tap(at, 90); w.wait(190)
    w.wait(380); tap(at, 560); w.wait(260); tap(at, 560)
    w.wait(3400)
    check(r.st()["called"] and r.st()["phase"] == "rings", "the call knocked with one finger", r.st())
    w.shot("02_rings")
    q = r.rings()[0]; c, R = q["at"], q["r"]; before = q["shows"]
    check(R >= 10, "a ring is big enough to take with a finger on the phone", R)
    a0 = -math.pi / 2; a1 = a0 + 2 * 2 * math.pi / 26
    touch("touchStart", [(0, (c[0], c[1] - R))]); w.wait(100)
    for k in range(1, 13):
        a = a0 + (a1 - a0) * k / 12; touch("touchMove", [(0, (c[0] + R * math.cos(a), c[1] + R * math.sin(a)))]); w.wait(40)
    touch("touchEnd", []); w.wait(600)
    check((r.rings()[0]["shows"] - before) % 26 == 2, "one finger carries ring I round two numbers")
    w.shot("03_finger_turns")
    box = w.js("(() => { const r = document.getElementById('btn-fourthdoor-up').getBoundingClientRect(); return [r.width, r.height]; })()")
    check(box[0] >= 44 and box[1] >= 44, "the turn buttons are at least 44 px", box)
    # the rest with the panel: the picker and the turn buttons
    for i in range(6):
        g = r.gap()[i]
        if not g: continue
        w.page.click(".fourthdoor-pick[data-ring='%d']" % i)
        for _ in range(abs(g)):
            w.page.click("#btn-fourthdoor-up" if g > 0 else "#btn-fourthdoor-down"); w.wait(60)
    w.wait(2200)
    w.js("window.__fourthdoor.skipCine()"); w.wait(1500)
    check(r.st()["phase"] == "vault", "the panel alone turns the rest; the door opens", r.st())
    w.shot("04_vault")
    w.page.click("#btn-fourthdoor-clasp"); w.wait(1000)
    check(r.st()["clasp"] == "hermes", "without a door token, Hermes lends his own ◐", r.st())
    w.page.click("#btn-fourthdoor-sign"); w.wait(700)
    box = w.js("(() => { const r = document.querySelector('.fdp-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    x0, y0, bw, bh = box
    pts = [(x0 + bw * (0.15 + 0.7 * k / 30), y0 + bh * (0.5 - 0.25 * math.sin(k / 30 * math.pi * 5))) for k in range(31)]
    touch("touchStart", [(0, pts[0])])
    for q in pts[1:]: touch("touchMove", [(0, q)]); w.wait(15)
    touch("touchEnd", []); w.wait(300); w.shot("05_pad")
    w.page.click(".fdp-ok"); w.wait(7000); w.shot("06_sky")
    check(r.st()["signed"] and r.st()["card"] == "is-sky", "signed with a finger; the sky card follows", r.st())
    w.page.click(".fdc-x"); w.wait(500)
    w.page.click("#btn-fourthdoor-transmission"); w.wait(1000); w.shot("07_transmission")
    w.page.click(".fdc-thanks"); w.wait(5200); w.shot("08_end")
    check(r.st()["end"], "the end screen fits the phone")
    wide = w.js("document.documentElement.scrollWidth")
    check(wide <= 392, "and nothing is wider than the phone", wide)
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (phone)", errors_of(w))
    w.close()


def part_reduced(p):
    print("\n== Reduced motion: no films, nothing that moves by itself ==")
    w = H.walk(p, OUT + "/reduced", H.peak_state("s29", "s30", "s31", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.wait(1500); r.open(1500)
    check(not w.js("window.__fourthdoor.cine()") and r.st()["howto"], "no opening film: How to play at once")
    w.page.click("#btn-fourthdoor-howto-skip"); w.wait(2500); w.shot("01_door")
    btn = w.page.locator("#btn-fourthdoor-knock")
    box = btn.bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2; m = w.page.mouse
    for _ in range(3): m.move(cx, cy); m.down(); w.wait(90); m.up(); w.wait(190)
    w.wait(380); m.down(); w.wait(560); m.up(); w.wait(260); m.down(); w.wait(560); m.up()
    w.wait(1200)
    check(r.st()["phase"] == "rings", "the call knocked with the panel's button", r.st())
    w.shot("02_rings")
    for i in range(6):
        g = r.gap()[i]
        w.page.click(".fourthdoor-pick[data-ring='%d']" % i)
        for _ in range(abs(g)): w.page.click("#btn-fourthdoor-up" if g > 0 else "#btn-fourthdoor-down"); w.wait(30)
    w.wait(2000)
    s = r.st()
    check(s["phase"] == "vault" and not w.js("window.__fourthdoor.cine()"), "no door film: a fade, and the Vault", s)
    w.shot("03_vault")
    w.page.click("#btn-fourthdoor-clasp"); w.wait(600); w.page.click("#btn-fourthdoor-sign"); w.wait(500)
    w.page.click(".fdp-type"); w.wait(200); w.page.click(".fdp-ok"); w.wait(1500)
    check(r.world()["sky"] == 1 and r.st()["card"] == "is-sky", "the figure is simply there on the ceiling", r.world())
    w.shot("04_sky")
    w.page.click(".fdc-x"); w.wait(300); w.page.click("#btn-fourthdoor-transmission"); w.wait(600); w.page.click(".fdc-thanks"); w.wait(1200)
    w.shot("05_end")
    check(r.st()["end"], "the end screen, without its slow rise")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (reduced motion)", errors_of(w))
    w.close()


def part_keys(p):
    print("\n== The keyboard alone ==")
    w = H.walk(p, OUT + "/keys", H.peak_state("s29", "s30", "s31", extra=SEEN), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500); r.open()
    kb = w.page.keyboard
    check(w.js("document.activeElement && document.activeElement.id") == "fourthdoor3d-stage", "the stage has the focus", w.js("document.activeElement && document.activeElement.id"))
    w.wait(3000)
    for _ in range(3): kb.down(" "); w.wait(90); kb.up(" "); w.wait(190)
    w.wait(380); kb.down(" "); w.wait(560); kb.up(" "); w.wait(260); kb.down(" "); w.wait(560); kb.up(" ")
    w.wait(3400)
    check(r.st()["phase"] == "rings", "Space taps and holds: the call", r.st())
    kb.press("ArrowRight"); kb.press("ArrowRight"); w.wait(200)
    check(r.st()["selected"] == 2, "← → choose a ring")
    kb.press("Enter"); w.wait(600)
    check(r.st()["tries"] == 1, "Enter tries the door")
    for i in range(6):
        kb.press(str(i + 1)); g = r.gap()[i]
        for _ in range(abs(g)): kb.press("ArrowUp" if g > 0 else "ArrowDown"); w.wait(25)
    w.wait(2000); w.js("window.__fourthdoor.skipCine()"); w.wait(1500)
    check(r.st()["phase"] == "vault", "↑ ↓ turn the rings; the door opens", r.st())
    w.js("document.getElementById('btn-fourthdoor-clasp').focus()"); kb.press("Enter"); w.wait(700)
    w.js("document.getElementById('btn-fourthdoor-sign').focus()"); kb.press("Enter"); w.wait(600)
    check(w.js("document.activeElement && document.activeElement.className") == "chasm3d-btn fdp-type", "the pad offers to write her name, with the focus on it")
    kb.press("Enter"); w.wait(200)
    check(w.js("document.activeElement && document.activeElement.className").find("fdp-ok") >= 0, "then the focus goes to Sign")
    kb.press("Enter"); w.wait(6500)
    check(r.st()["card"] == "is-sky", "signed with the keyboard; the sky card", r.st())
    kb.press("Escape"); w.wait(400)
    check(r.shown() and not r.st()["card"], "Escape closes the card, not the room")
    w.js("document.getElementById('btn-fourthdoor-transmission').focus()"); kb.press("Enter"); w.wait(800)
    check(w.js("document.activeElement && document.activeElement.className").find("fdc-thanks") >= 0, "the transmission card puts the focus on the thanks")
    kb.press("Enter"); w.wait(1500)
    check(r.st()["end"], "and Enter brings the end")
    w.shot("01_end_keys")
    kb.press("Escape"); w.wait(400); kb.press("Escape"); w.wait(500)
    check(not r.shown(), "Escape, Escape: the end, then the room, close")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (keys)", errors_of(w))
    w.close()


H.serve(PORT, ["s52"])
with sync_playwright() as p:
    if "film" in WHAT: part_film(p)
    if "mac" in WHAT: part_mac(p)
    if "phone" in WHAT: part_phone(p)
    if "reduced" in WHAT: part_reduced(p)
    if "keys" in WHAT: part_keys(p)
bad = [w for ok, w in results if not ok]
print("\n%d checks, %d failed" % (len(results), len(bad)))
for b in bad: print("  FAILED:", b)
