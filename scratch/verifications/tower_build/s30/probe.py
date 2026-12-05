"""Station 30 · The Burnt Chart: the probe. Plays every part on a Mac (1440×900) and a phone (390×844) with REAL pointer events
(mouse drag, wheel, drag by the burnt edge, keys, the panel's buttons; on the phone one finger and two fingers through the
browser's own touch input), saves pictures and prints what it finds.
python3 probe.py [mac] [phone] [reduced] [film]     (no word: everything)
Pictures: /private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s30/<part>/"""
import json, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8971
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s30"
WHAT = [a for a in sys.argv[1:]] or ["film", "mac", "phone", "reduced"]
SKIP = {"order_peak_watch_skipped_50": "true"}
SEEN = {**SKIP, "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen"}
OK_404 = ("item_vow_chart.jpg", "the-burnt-chart.webp")
results = []


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:200]) if detail and not ok else ""))


class Room:
    def __init__(self, w):
        self.w = w; self.pg = w.page
        for f in os.listdir(w.out):   # the pictures of an earlier run would only confuse
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    def st(self): return self.w.js("window.__burntchart.state()")
    def world(self): return self.w.js("window.__burntchart.world()")
    def pcs(self): return {p["id"]: p for p in self.w.js("window.__burntchart.pieces()")}
    def studs(self): return {s["star"]: s for s in self.w.js("window.__burntchart.studs()")}
    def text(self, i): return self.w.js("document.getElementById('%s').innerText" % i)
    def open(self):
        self.w.js("window.PEAK_OPENERS[50]()"); self.w.wait(4200)   # the iris of the lead's frame covers the first three seconds
    def drag(self, a, b, steps=14, hold=True, up=True):
        m = self.pg.mouse
        m.move(a[0], a[1]); self.w.wait(120)
        if hold: m.down(); self.w.wait(120)
        for k in range(1, steps + 1):
            m.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); self.w.wait(28)
        self.w.wait(260)
        if up: m.up(); self.w.wait(260)
    def hole_to(self, pid, star, release=True):
        """slide a piece by its vellum until its pin-hole lies on the stud of `star` (a real drag)"""
        for _ in range(3):
            p = self.pcs()[pid]; s = self.studs()[star]["screen"]
            a = p["grip"]; b = [a[0] + s[0] - p["holeAt"][0], a[1] + s[1] - p["holeAt"][1]]
            self.drag(a, b, up=False)
            if self.pcs()[pid]["caught"] == star:
                break
            self.pg.mouse.up(); self.w.wait(200)
        if release: self.pg.mouse.up(); self.w.wait(300)
        return self.pcs()[pid]["caught"] == star
    def middle_to(self, pid, release=True):
        """slide a piece without a star until its middle lies on its own place"""
        p = self.pcs()[pid]; t = self.w.js("window.__burntchart.screenOf(%f, %f)" % tuple(p["target"]))
        a = p["grip"]; self.drag(a, [a[0] + t[0] - p["at"][0], a[1] + t[1] - p["at"][1]], up=release)
    def wheel_true(self, pid):
        """turn the piece under the pointer with the wheel until it lies true"""
        for _ in range(60):
            p = self.pcs()[pid]
            if p["placed"]: return True
            self.pg.mouse.move(p["grip"][0], p["grip"][1])
            r = p["want"]
            if abs(r) < 1.5: break
            self.pg.mouse.wheel(0, max(-100, min(100, -r / 0.04))); self.w.wait(70)
        self.w.wait(700)
        return self.pcs()[pid]["placed"]
    def rim_true(self, pid, star):
        """turn a piece on its stud by dragging its burnt edge round"""
        p = self.pcs()[pid]; c = self.studs()[star]["screen"] if star else p["at"]; a = p["rim"]
        rad = math.hypot(a[0] - c[0], a[1] - c[1]); a0 = math.atan2(a[1] - c[1], a[0] - c[0]); turn = -math.radians(p["rot"])
        m = self.pg.mouse; m.move(a[0], a[1]); self.w.wait(150); m.down(); self.w.wait(150)
        n = max(8, int(abs(p["rot"]) / 3))
        for k in range(1, n + 1):
            ang = a0 + turn * k / n
            m.move(c[0] + rad * math.cos(ang), c[1] + rad * math.sin(ang)); self.w.wait(30)
        self.w.wait(700); held = self.world()["held"]
        m.up(); self.w.wait(400)
        return self.pcs()[pid]["placed"], held
    def keys_true(self, pid):
        """the keyboard's way: Tab to the piece, arrows to slide, Q/E to turn"""
        self.w.js("document.getElementById('burntchart3d-stage').focus()")
        for _ in range(10):
            if self.st()["selected"] == pid: break
            self.pg.keyboard.press("Tab"); self.w.wait(120)
        if self.st()["selected"] != pid: return False
        p = self.pcs()[pid]
        # the turn first (about its middle), then its pin-hole to its stud (or its middle to its place)
        r = p["want"]
        for _ in range(int(abs(r) // 15)): self.pg.keyboard.press("Shift+" + ("KeyQ" if r > 0 else "KeyE")); self.w.wait(20)
        r = self.pcs()[pid]["want"]
        for _ in range(int(round(abs(r) / 3))): self.pg.keyboard.press("KeyQ" if r > 0 else "KeyE"); self.w.wait(20)
        self.w.wait(200); self.w.js("window.__burntchart.settle()")
        for coarse in (True, False, False):
            p = self.pcs()[pid]
            if p["placed"]: return True
            src = p["hole"] or [p["x"], p["y"]]; dst = p["stud"] or p["target"]; step = 0.1 if coarse else 0.02
            for axis, neg, pos in ((0, "ArrowLeft", "ArrowRight"), (1, "ArrowUp", "ArrowDown")):
                d = dst[axis] - src[axis]
                for _ in range(int(abs(d) / step + (0 if coarse else 0.5))):
                    self.pg.keyboard.press(("Shift+" if coarse else "") + (pos if d > 0 else neg)); self.w.wait(16)
            self.w.wait(150); self.w.js("window.__burntchart.settle()")
        self.w.wait(700)
        return self.pcs()[pid]["placed"]


def with_specs(st):
    inv = json.loads(st.get("order_inventory_relics", "[]")); inv.append("servant_spectacles")
    st["order_inventory_relics"] = json.dumps(inv); return st


def errors_of(w):
    return [e for e in w.errors if not any(k in e for k in OK_404) and "status of 404" not in e]


def part_film(p):
    print("\n== The door, the opening film, How to play (Mac) ==")
    w = H.walk(p, OUT + "/film", H.peak_state(), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500)
    w.js("window.PEAK_OPENERS[50]()"); w.wait(900)
    toast = w.js("(document.querySelector('.desert-toast, .hub-toast, [class*=toast]') || {}).innerText || ''")
    check(w.js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") == "none" and w.js("window.PEAK_CARDS[50]().state") == "shut", "the door is shut before the Cold Dome is won", toast)
    w.close()
    w = H.walk(p, OUT + "/film", H.peak_state("s29"), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500)
    w.js("window.PEAK_OPENERS[50]()"); w.wait(900)
    check(w.js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") == "none", "the door waits for the watch after Station 29", w.js("window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn(50)"))
    w.close()
    w = H.walk(p, OUT + "/film", H.peak_state("s29", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500)
    w.js("window.PEAK_OPENERS[50]()"); w.wait(5200)
    check(w.js("window.__burntchart.cine()") and r.st()["film"] == "open", "the opening film plays")
    # deep pass (4 Dec): the film is shorter (dome 5 s, case 4.4 s, pieces 4.4 s); the hands are watched as the shots pass
    w.shot("film_1_dome"); hands = [False] * 3; hands2 = [False] * 3
    for k in range(60):
        h = r.world()["hands"]; hands = [a or b for a, b in zip(hands, h[:2] + [False])]; hands2[2] = hands2[2] or h[2]
        if k in (8, 20, 32): w.shot("film_%d" % k)
        if not w.js("window.__burntchart.cine()"): break
        w.wait(250)
    check(hands[0] and hands[1] and hands2[2], "Hermes's two hands on the case, then Aurelia's on the cap", str(hands) + str(hands2))
    check(not w.js("window.__burntchart.cine()") and w.js("document.getElementById('burntchart3d-howto').hidden"), "after the film no page of instructions opens by itself (deep pass)")
    w.wait(2400); w.js("window.__burntchart.frames(3)")
    check(r.world()["hand"], "the ghost hand shows the gesture once she is at the table"); w.shot("ghost_hand")
    w.page.click("#btn-burntchart-howto"); w.wait(300)
    for i in range(3):
        w.shot("howto_%d" % (i + 1)); w.page.click("#btn-burntchart-howto-next"); w.wait(350)
    check(w.js("document.getElementById('burntchart3d-howto').hidden") and w.js("localStorage.getItem('order_burnt_chart_howto')") == "seen", "How to play behind its button: three pages, then Begin")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (film)", errors_of(w))
    w.close()


def part_mac(p):
    print("\n== The table, with a mouse and the keys (Mac 1440×900) ==")
    w = H.walk(p, OUT + "/mac", with_specs(H.peak_state("s29", extra=SEEN)), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1500); r.open()
    s = r.st(); wd = r.world()
    check(wd["gl"] and s["count"] == 0 and len(r.pcs()) == 8, "the room opens in 3D with eight loose pieces", str(wd)[:160])
    own = {n: w.js("window.__burntchart.owner(%f, %f)" % tuple(q["at"])) for n, q in r.studs().items()}
    check(own == {"Polaris": "polaris", "Vega": "vega", "Deneb": "deneb", "Altair": "altair", "Arcturus": "arcturus", "Aldebaran": "aldebaran"}, "each of the six stars lies on its own piece (Vega and Deneb on different ones)", own)
    check("41" not in w.js("document.getElementById('modal-burnt-chart').innerText"), "no bearing is written anywhere before the chart is whole")
    w.shot("01_open")
    # hover shows the loupe; the burnt edge shows the turning cursor
    p0 = r.pcs()["vega"]; w.page.mouse.move(*p0["grip"]); w.wait(400); w.shot("02_hover_loupe")
    check(r.world()["loupe"], "the loupe shows the piece under the pointer")
    w.page.mouse.move(*p0["rim"]); w.wait(250)
    check(w.js("document.getElementById('burntchart3d-canvas').classList.contains('is-rim')"), "over the burnt edge the pointer becomes a turning one")
    # Polaris: its pin-hole drops on the middle stud, and the light comes up at once, before the turn is right
    check(r.hole_to("polaris", "Polaris"), "a real drag slides Polaris until its pin-hole drops on the middle stud")
    w.wait(500); w.shot("03_polaris_on_stud")
    check(r.studs()["Polaris"]["lit"] > 0.5 and not r.pcs()["polaris"]["placed"] and "pole star" in r.text("burntchart-feedback"), "Polaris: light at once, but the piece is not yet true", r.text("burntchart-feedback"))
    check(w.js("window.__burntchart.gestureSeen()"), "the gesture is marked as seen once she has slid a piece herself")
    check(r.wheel_true("polaris"), "the wheel turns it on its stud until it settles", r.pcs()["polaris"])
    w.shot("04_polaris_true")
    check(r.st()["placed"] == ["polaris"] and "Little Bear" in r.text("burntchart-feedback") and w.js("localStorage.getItem('order_burnt_chart_placed')") == '["polaris"]', "it lies true, is kept, and the panel says the printed line")
    # a piece without a star, laid in its place too early: it waits
    pl = r.pcs()["plough"]
    check(w.js("window.__burntchart.pose('plough', %f, %f, 0)" % tuple(pl["target"])) is False and "nothing to join" in r.text("burntchart-feedback") and r.pcs()["plough"]["fits"] == "wait", "the Plough in its place with one neighbour: it waits", r.text("burntchart-feedback"))
    w.js("window.__burntchart.pose('plough', 1.9, -0.2, 200)"); w.wait(300)
    # a wrong stud: dark, no fail screen, counted quietly
    check(r.hole_to("vega", "Deneb"), "Vega's pin-hole drops on Deneb's stud just as well (the brass does not know the stars)")
    w.wait(400); w.shot("05_wrong_stud_dark")
    s = r.st()
    check(s["wrongRests"] == 1 and w.js("localStorage.getItem('order_hint_s30-stars_fails')") == "1" and "stays dark" in r.text("burntchart-feedback") and r.studs()["Deneb"]["lit"] < 0.1 and s["count"] == 1,
          "left on a wrong stud: the hole stays dark, one quiet count for the hints, nothing else", r.text("burntchart-feedback"))
    w.page.mouse.move(*r.pcs()["vega"]["grip"]); w.page.mouse.wheel(0, 100); w.wait(120); w.page.mouse.wheel(0, -100); w.wait(600)
    check(not r.pcs()["vega"]["placed"], "turning it on the wrong stud never lights it")
    # the right stud, the wrong turn: dark too, and not counted; then turned true by its burnt edge
    check(r.hole_to("vega", "Vega"), "Vega slid on to its own stud")
    check(r.st()["wrongRests"] == 1 and ("stays dark" in r.text("burntchart-feedback") or "Warm" in r.text("burntchart-feedback")) and r.studs()["Vega"]["lit"] < 0.1, "its own stud at the wrong turn: no ray yet (dark, or warm within fifty degrees), and not counted")
    placed, held = r.rim_true("vega", "Vega")
    check(placed and not held, "dragged round by its burnt edge it turns on the stud and settles under the hand", r.pcs()["vega"])
    w.wait(200); w.shot("06_vega_ray")
    check(r.world()["rays"] == 2, "two rays stand over the glass")
    w.wait(1800); w.shot("07_vega_named")
    check(r.world()["names"] == 2, "each lit stud has its name engraved beside it (the path without sound)")
    # the keyboard's way
    check(r.keys_true("deneb"), "Deneb laid with the keys alone (Tab, arrows, Q and E)", r.pcs()["deneb"])
    w.shot("08_deneb_keys")
    # the panel's buttons turn; the mouse slides
    check(r.hole_to("altair", "Altair"), "Altair slid to its stud")
    for _ in range(140):
        q = r.pcs()["altair"]
        if q["placed"] or abs(q["want"]) < 2: break
        w.page.click("#btn-burntchart-cw" if q["want"] < 0 else "#btn-burntchart-ccw"); w.wait(40)
    w.wait(700)
    check(r.pcs()["altair"]["placed"], "and turned true with the Turn buttons of the panel", r.pcs()["altair"])
    for pid, star in (("arcturus", "Arcturus"), ("aldebaran", "Aldebaran")):
        ok = r.hole_to(pid, star) and r.wheel_true(pid)
        check(ok, "%s laid with drag and wheel" % star, r.pcs()[pid])
    w.wait(1200); w.shot("09_six_stars")
    check(r.st()["count"] == 6 and r.world()["rays"] == 6, "six stars, six rays")
    # the Servant's spectacles from the satchel
    has = w.js("!document.getElementById('btn-burntchart-satchel').hidden")
    if has:
        w.page.click("#btn-burntchart-satchel"); w.wait(600); w.shot("10_satchel_tray")
        w.page.click("#relic-tray .rt-item[data-relic='servant_spectacles']"); w.wait(1500)
        check(r.st()["worn"] and "twice" in r.text("burntchart-feedback"), "the spectacles are worn: every faint star twice")
        w.page.mouse.move(*r.pcs()["cass"]["grip"]); w.wait(500); w.shot("11_spectacles_loupe")
    else:
        check(False, "the spectacles are in the satchel of the seeded journey")
    # the third note of the hints: the frost outline of every place
    w.js("localStorage.setItem('order_hint_s30-edges_level', '3')"); r.middle_to("cass", release=False)
    q = r.pcs()["cass"]; w.page.mouse.move(q["at"][0] + 60, q["at"][1] - 40); w.wait(300); w.page.mouse.up(); w.wait(500)
    check(w.js("localStorage.getItem('order_hint_s30-edges_fails')") == "1" and "do not meet" in r.text("burntchart-feedback"), "a starless piece left awry on the glass: its edges do not meet (a quiet count)", r.text("burntchart-feedback"))
    w.js("window.__burntchart.frames(2)"); w.shot("12_ghost_outlines")
    check(r.world()["ghost"], "the third note shows the outline of every place, with no names")
    r.middle_to("cass"); ok = r.wheel_true("cass")
    check(ok, "the W joins by its lines", r.pcs()["cass"])
    w.shot("13_seven")
    r.middle_to("plough"); w.wait(200); w.shot("14_plough_last")
    check(r.wheel_true("plough"), "the Plough joins last", r.pcs()["plough"])
    w.wait(1800)
    s = r.st()
    check(s["done"] and w.js("localStorage.getItem('order_burnt_chart_completed')") == "true" and w.js("window.__burntchart.cine()"), "the chart is whole, and the closing film begins", s)
    # deep pass: table 3.4 s, up into the dome 7.8 s, the margin 6.2 s, the hands 5 s
    w.shot("15_close_1_table"); w.wait(7200); w.shot("16_close_2_dome"); w.wait(7000); w.shot("17_close_3_margin"); wd2 = r.world()
    w.wait(4600); w.shot("18_close_4_hands"); wd3 = r.world()
    check(wd2["drawK"] == 1 and wd2["markK"] > 0.9 and wd2["marginK"] > 0.5 and wd3["hands"][0] and wd3["hands"][1] and not wd3["hands"][2], "figures drawn, the mark on the year, her line written, his two hands on the rim", str(wd2)[:120] + str(wd3["hands"]))
    for _ in range(40):
        if w.js("window.__burntchart.rewardOpen()"): break
        w.wait(500)
    w.wait(6500); w.shot("19_reward")
    txt = w.js("(document.querySelector('.burntchart-reward') || {innerText: ''}).innerText")
    check(w.js("window.__burntchart.rewardOpen()") and "41" in txt and "Vow Chart" in txt, "the reward: the Vow Chart and her line with the bearing", txt[:200])
    w.page.keyboard.press("Escape"); w.wait(500)
    stay = w.page.query_selector(".burntchart-reward .chasm3d-reward-actions button:last-child")
    if w.js("window.__burntchart.rewardOpen()") and stay: stay.click(); w.wait(600)
    w.shot("20_whole_chart")
    check("41" in r.text("burntchart-victory"), "the panel shows the line in the margin once the chart is whole")
    w.page.click("#btn-close-burntchart"); w.wait(700); r.open(); w.shot("21_reopened_whole")
    wd = r.world()
    check(wd["rays"] == 6 and wd["names"] == 6 and wd["marginK"] == 1 and r.st()["done"], "opened again, the chart lies whole with its six lights", str(wd)[:160])
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (Mac)", errors_of(w))
    w.close()


def part_phone(p):
    print("\n== The table under two fingers (phone 390×844) ==")
    w = H.walk(p, OUT + "/phone", H.peak_state("s29", extra=SEEN), PORT, 390, 844); r = Room(w)
    cdp = w.ctx.new_cdp_session(w.page)
    cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    w.open(); w.wait(1500); r.open()
    def touch(kind, pts):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i, "radiusX": 6, "radiusY": 6, "force": 1} for i, (x, y) in pts]})
    w.shot("01_open")
    st = w.js("(() => { const r = document.getElementById('burntchart3d-stage').getBoundingClientRect(); return [r.width, r.height, document.documentElement.scrollWidth]; })()")
    check(st[2] <= 392, "nothing is wider than the phone", st)
    s = r.st(); check(s["tol"]["px"] >= 9, "the tolerance is about ten pixels of this screen", s["tol"])
    # one finger slides Polaris until its hole drops on the middle stud
    q = r.pcs()["polaris"]; c = r.studs()["Polaris"]["screen"]; a = q["grip"]; b = [a[0] + c[0] - q["holeAt"][0], a[1] + c[1] - q["holeAt"][1]]
    touch("touchStart", [(0, a)]); w.wait(150)
    for k in range(1, 15):
        touch("touchMove", [(0, (a[0] + (b[0] - a[0]) * k / 14, a[1] + (b[1] - a[1]) * k / 14))]); w.wait(30)
    w.wait(400); w.shot("02_finger_slides")
    check(r.pcs()["polaris"]["caught"] == "Polaris" and r.world()["held"] and r.world()["loupe"], "one finger slides the piece on to its stud; the loupe shows it larger", r.pcs()["polaris"])
    # a second finger turns it on the stud, the first one staying where it is
    rot = r.pcs()["polaris"]["rot"]; f2 = [b[0] + 90, b[1]]; turn = -math.radians(rot)
    touch("touchStart", [(0, b), (1, f2)]); w.wait(150)
    n = max(8, int(abs(rot) / 3))
    for k in range(1, n + 1):
        ang = turn * k / n
        touch("touchMove", [(0, b), (1, (b[0] + 90 * math.cos(ang), b[1] + 90 * math.sin(ang)))]); w.wait(30)
    w.wait(800); w.shot("03_two_fingers_turn")
    check(r.pcs()["polaris"]["placed"], "a second finger turns it until it settles under the hand", r.pcs()["polaris"])
    touch("touchEnd", []); w.wait(400)
    # a finger and the Turn buttons for Vega
    q = r.pcs()["vega"]; c = r.studs()["Vega"]["screen"]; a = q["grip"]; b = [a[0] + c[0] - q["holeAt"][0], a[1] + c[1] - q["holeAt"][1]]
    touch("touchStart", [(0, a)]); w.wait(150)
    for k in range(1, 15):
        touch("touchMove", [(0, (a[0] + (b[0] - a[0]) * k / 14, a[1] + (b[1] - a[1]) * k / 14))]); w.wait(30)
    w.wait(300); touch("touchEnd", []); w.wait(400)
    check(r.pcs()["vega"]["caught"] == "Vega", "Vega slid to its stud with one finger", r.pcs()["vega"])
    box = w.js("(() => { const r = document.getElementById('btn-burntchart-cw').getBoundingClientRect(); return [r.width, r.height]; })()")
    check(box[0] >= 44 and box[1] >= 44, "the Turn buttons are at least 44 px", box)
    for _ in range(140):
        q = r.pcs()["vega"]
        if q["placed"] or abs(q["want"]) < 2: break
        w.page.click("#btn-burntchart-cw" if q["want"] < 0 else "#btn-burntchart-ccw"); w.wait(40)
    w.wait(800)
    check(r.pcs()["vega"]["placed"], "and turned true with the Turn buttons", r.pcs()["vega"])
    w.js("document.getElementById('burntchart3d-stage').scrollIntoView({block: 'start'})"); w.wait(300); w.shot("04_two_true")
    for pid in ("deneb", "altair", "arcturus", "aldebaran", "cass"):
        w.js("window.__burntchart.lay('%s')" % pid); w.wait(350)
    w.wait(1500); w.shot("05_seven")
    check(r.st()["count"] == 7, "seven lie true (the rest laid through the hook)", r.st())
    w.js("window.__burntchart.lay('plough')"); w.wait(2500); w.shot("06_whole_film")
    w.js("window.__burntchart.skipCine()"); w.wait(2500)
    for _ in range(20):
        if w.js("window.__burntchart.rewardOpen()"): break
        w.wait(500)
    w.wait(5000); w.shot("07_reward")
    check(w.js("window.__burntchart.rewardOpen()"), "the reward opens on the phone")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (phone)", errors_of(w))
    w.close()


def part_reduced(p):
    print("\n== Reduced motion: no films, nothing that moves by itself ==")
    w = H.walk(p, OUT + "/reduced", H.peak_state("s29", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.wait(1500); r.open()
    check(not w.js("window.__burntchart.cine()") and w.js("document.getElementById('burntchart3d-howto').hidden"), "no opening film, and no page of instructions by itself (deep pass)")
    w.wait(600); w.js("window.__burntchart.frames(2)"); w.shot("01_open")
    for pid in ("polaris", "vega", "deneb", "altair", "arcturus", "aldebaran", "plough", "cass"):
        w.js("window.__burntchart.lay('%s')" % pid); w.wait(200)
    w.wait(1200)
    check(r.st()["done"] and not w.js("window.__burntchart.cine()") and r.world()["marginK"] == 1, "no closing film: the line is simply there", r.world())
    w.shot("02_whole")
    for _ in range(20):
        if w.js("window.__burntchart.rewardOpen()"): break
        w.wait(500)
    check(w.js("window.__burntchart.rewardOpen()"), "the reward follows")
    w.wait(1500); w.shot("03_reward")
    print("  errors:", errors_of(w)); check(not errors_of(w), "no page or console errors (reduced motion)", errors_of(w))
    w.close()


def main():
    # the room is in web/index.html since 30 Nov: serve the Hub as it is (putting the modal in twice would double every id)
    integrated = 'id="modal-burnt-chart"' in open(os.path.join(H._S.WEB, "index.html"), encoding="utf-8").read()
    H.serve(PORT, [] if integrated else ["s30"])
    with sync_playwright() as p:
        if "film" in WHAT: part_film(p)
        if "mac" in WHAT: part_mac(p)
        if "phone" in WHAT: part_phone(p)
        if "reduced" in WHAT: part_reduced(p)
    bad = [w for ok, w in results if not ok]
    print("\n%d checks, %d failed" % (len(results), len(bad)))
    for b in bad: print("  FAILED:", b)


if __name__ == "__main__":
    main()
