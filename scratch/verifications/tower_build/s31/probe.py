"""Station 31 · The Alignment: the probe. Plays every part on a Mac (1440×900) and a phone (390×844) with REAL pointer events
(the mouse on the Mac: the hook, the swinging bob, the rings dragged round their centre, the wheel, the pin dragged onto a
ring, the Astrolabe drawn upward; on the phone one finger through the browser's own touch input, and the panel's buttons),
saves pictures and prints what it finds.
python3 probe.py [film] [mac] [keys] [phone] [reduced]     (no word: everything)
Pictures: /private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31/<part>/"""
import json, math, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8981   # deep pass (4 Dec): the room lives in web/index.html now, so the harness adds nothing
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31"
WHAT = [a for a in sys.argv[1:]] or ["film", "mac", "keys", "phone", "reduced"]
SKIP = {"order_peak_watch_skipped_51": "true"}
SEEN = {**SKIP, "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"}
A = "window.__alignment"
results = []


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:220]) if detail and not ok else ""))


def ang(a):
    return (a + 180) % 360 - 180


class Room:
    def __init__(self, w):
        self.w = w; self.pg = w.page
        for f in os.listdir(w.out):
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
    def st(self): return self.w.js(A + ".state()")
    def world(self): return self.w.js(A + ".world()")
    def at(self): return self.w.js(A + ".at()")
    def ring(self, i): return self.st()["rings"][i]
    def text(self, i): return self.w.js("document.getElementById('%s').innerText" % i)
    def said(self): return self.w.js("document.getElementById('modal-alignment').innerText")
    def open(self):
        self.w.js("window.PEAK_OPENERS[51]()"); self.w.wait(4300)   # the iris of the lead's frame covers the first three seconds
        # the bridge memory (s31b) is in the Hub now and must be played by hand: this probe plays the room's own stand-in
        # (as the smoke does); the real memory inside the room is played by deep_memory_look.py and by s31b/probe.py
        self.w.js("window.BridgeMemory = null")
    def pt(self, i, b): return self.w.js(A + ".ringPoint(%d, %f)" % (i, b))
    def turn_to(self, i, want, start=70, hold=700, release=True):
        """a real drag: press ring i at a bearing and carry the pointer round the centre along the ring's own arc"""
        m = self.pg.mouse
        for attempt in range(4):
            cur = self.ring(i)["asked"]; d = ang(want - cur)
            if abs(d) < 0.5: break
            b0 = start + attempt * 7; n = max(6, int(abs(d) / 2.5))
            p = self.pt(i, b0); m.move(p[0], p[1]); self.w.wait(120); m.down(); self.w.wait(120)
            for k in range(1, n + 1):
                q = self.pt(i, b0 + d * k / n); m.move(q[0], q[1]); self.w.wait(22)
            self.w.wait(hold)
            if not release and abs(ang(want - self.ring(i)["asked"])) < 0.5: return True
            m.up(); self.w.wait(450)
        return abs(ang(want - self.ring(i)["asked"])) < 0.5
    def still_bob(self, wrong=False):
        """press on the bob itself: as it crosses the centre, or (wrong) at the end of its swing"""
        t0 = time.time()
        while time.time() - t0 < 12:
            s = self.st()
            if s["plumb"] != "swing": return False
            if s["inWindow"] != wrong and (not wrong or abs(self.at()["bob"][0] - self.at()["centre"][0]) > 30):
                b = self.at()["bob"]; self.pg.mouse.click(b[0], b[1]); self.w.wait(250); return True
            self.w.wait(25)
        return False
    def tray_pick(self, relic):
        self.w.wait(500)
        ok = self.w.js("!!document.querySelector(\"#relic-tray .rt-item[data-relic='%s']\")" % relic)
        if ok: self.pg.click("#relic-tray .rt-item[data-relic='%s']" % relic); self.w.wait(900)
        return ok
    def drag(self, a, b, steps=14, hold=300):
        m = self.pg.mouse; m.move(a[0], a[1]); self.w.wait(120); m.down(); self.w.wait(120)
        for k in range(1, steps + 1):
            m.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); self.w.wait(26)
        self.w.wait(hold); m.up(); self.w.wait(350)
    def wait_for(self, expr, secs=20):
        t0 = time.time()
        while time.time() - t0 < secs:
            if self.w.js(expr): return True
            self.w.wait(250)
        return False


def errors_of(w):
    return [e for e in w.errors if "status of 404" not in e and "HTTP 404" not in e]


def part_film(p):
    print("\n== The door, the opening film, How to play (Mac) ==")
    w = H.walk(p, OUT + "/film", H.peak_state("s29", "s30"), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200)
    card = w.js("window.PEAK_CARDS[51]()")
    check(card["state"] == "shut" and "watch" in card["note"].lower(), "while the watch after Station 30 runs the card says so", card)
    w.js("window.PEAK_OPENERS[51]()"); w.wait(900)
    check(w.js("getComputedStyle(document.getElementById('modal-alignment')).display") == "none", "and the terrace stair stays shut")
    w.js("localStorage.setItem('order_peak_watch_skipped_51', 'true')")
    check(w.js("window.PEAK_CARDS[51]().state") == "open", "the watch over, the card opens")
    r.open()
    check(w.js(A + ".cine()"), "the opening film plays")
    # the film is 11.2 s of the game's own clock (4.2 + 3.8 + 3.2), and a frame never counts for more than 0.05 s: a headless
    # browser that draws fewer than 20 frames a second runs it slower. So the frames are counted while it plays
    w.js("window.__n = 0; (function f() { window.__n++; if (window.__alignment.cine()) requestAnimationFrame(f); else window.__nEnd = performance.now(); })(); window.__n0 = performance.now()")
    for i in range(3):
        w.shot("open_%d" % i); w.wait(2400)
    r.wait_for("!" + A + ".cine()", 40); w.wait(200)
    meas = w.js("[window.__n, (window.__nEnd - window.__n0) / 1000]"); fps = meas[0] / max(0.1, meas[1]); secs = meas[1] + 4.3
    check(secs < 11.2 * max(1.0, 20.0 / max(1.0, fps)) + 2.5 and w.js("document.getElementById('alignment3d-howto').hidden") and w.js("localStorage.getItem('order_alignment_howto')") == "seen", "the film is short (%.1f s here at %d frames a second; 11.2 s of its own clock) and the terrace is hers at once: How to play waits behind its button" % (secs, fps))
    check(r.wait_for(A + ".state().ghost === 'hook'", 6), "a ghost hand presses on the empty hook", r.st().get("ghost"))
    w.shot("ghost_on_the_hook")
    w.page.click("#btn-alignment-howto"); w.wait(350)
    for i in range(4):
        w.shot("howto_%d" % (i + 1)); w.page.click("#btn-alignment-howto-next"); w.wait(350)
    check(w.js("document.getElementById('alignment3d-howto').hidden") and w.js("localStorage.getItem('order_alignment_howto')") == "seen", "four pages, then the terrace")
    w.wait(5200); w.shot("ghost_hand_waits_for_rings")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def play(r, w, tag, noclock=False):
    """the whole room with the real mouse"""
    s = r.st(); a = r.at()
    check(s["phase"] == "plumb" and s["plumb"] == "none" and r.world()["gl"] and r.world()["masked"] and r.world()["maskOnFace"], "the terrace opens in 3D: the hook is empty, the man in the mask stands across the pedestal", s)
    w.shot("01_terrace")
    # before the plumb line: a ring turns, and its number lies
    r.turn_to(2, 300, hold=300)
    read = [w.js("document.getElementById('alignment-readout').textContent")]
    for _ in range(6):   # the drifting number is read again until it has moved (a loaded machine may draw no frame in 700 ms)
        w.wait(700); read.append(w.js("document.getElementById('alignment-readout').textContent"))
        if read[-1] != read[0]: break
    read = [read[0], read[-1]]
    check("≈" in read[0] and read[0] != read[1] and "plumb line first" in r.text("alignment-plumb-feedback"), "before the plumb line the outer ring turns, its read-out drifts, and the page's line is said", read + [r.text("alignment-plumb-feedback")])
    w.shot("02_false_reading")
    # the hook: the tray asks for the bob; then the swing
    h = a["hook"]; r.pg.mouse.click(h[0], h[1])
    check(r.tray_pick("brass_plumb_bob") and r.st()["plumb"] == "swing", "a press on the empty hook opens the satchel; the plumb-bob of the Fly Tower is hung")
    w.wait(1400); w.shot("03_bob_swings")
    check(r.still_bob(wrong=True) and r.st()["misses"] == 1 and r.st()["plumb"] == "swing" and r.st()["window"] > 0.3, "pressed at the end of its swing: a miss, nothing lost, and the centre grows wider", r.st())
    w.wait(600)
    for _ in range(4):   # on a loaded machine the press can land late: a miss costs nothing, she presses again
        r.still_bob(); w.wait(300)
        if r.st()["plumb"] == "still": break
    check(r.st()["plumb"] == "still" and r.st()["phase"] == "rings", "pressed as it crosses the centre: still, and the inner ring is level", r.st())
    w.wait(1500); w.shot("04_plumb_still")
    # the middle ring: its seat, the dial, the turn
    seat = r.at()["rings"][1]["seat"]; r.pg.mouse.click(seat[0], seat[1])
    check(r.tray_pick("meridian_dial") and r.st()["dial"], "a press on the empty seat of the middle ring opens the satchel; the Meridian Dial goes in")
    if noclock:
        w.page.click("#alignment-noclock"); w.wait(300)
        check(r.st()["noclock"] and w.js("localStorage.getItem('order_alignment_noclock')") == "true", "the switch in the panel lays his sand-glass down")
    w.wait(900); w.shot("05_dial_seated")
    ok = r.turn_to(1, 354, release=False)
    held_true = r.ring(1)["lit"] and r.ring(1)["held"]
    r.pg.mouse.up(); w.wait(700)
    check(ok and held_true and r.ring(1)["lit"] and w.js(A + ".gestureSeen()"), "dragged round its centre to 354°, the middle ring clicks true under the hand, and stays true when let go", r.ring(1))
    check(r.world()["needle"] in (0, 360) and r.world()["gems"][1] > 0.5 and "is-true" in w.js("document.getElementById('alignment-readout').className"), "the needle and the mark agree, the mark is alight, the read-out says true", r.world())
    w.shot("06_middle_true")
    # his hand
    if noclock:
        check(r.wait_for(A + ".state().hisHand", 8) and r.st()["hisRing"] == "outer", "without the clock: after a ring is set true his hand moves the other free ring", r.st())
    else:
        t0 = time.time(); c0 = r.st()["clock"]
        check(r.wait_for(A + ".state().hisHand", 32) and 0 < c0 <= 25,   # (it stood above 15 on a quiet machine)
              "the sand-glass runs out and his hand moves a ring (after %.0f s; it stood at %.0f)" % (time.time() - t0, c0), r.st())
        check(r.st()["hisRing"] == "middle", "it is the ring she had set true that he moves", r.st())
    w.wait(1500); w.shot("07_his_hand_on_the_ring"); w.wait(2600)
    check(r.st()["moves"] == 1 and not r.st()["hisHand"], "one slow move, then his hand goes back to the frame", r.st())
    check(r.wait_for(A + ".state().pinOut", 8), "Aurelia lays the iron pin on the stone")
    w.wait(2400); w.shot("08_pin_on_the_stone")
    # the pin on a ring that is not on its mark; then the middle ring set again and pinned
    if not noclock:
        a = r.at(); r.drag(a["pin"], a["rings"][1]["pinHole"])
        check(r.st()["pin"] == "" and "will not bite" in r.text("alignment-rings-feedback"), "dropped on a ring that is off its mark, the pin will not bite, and goes back to the stone", r.text("alignment-rings-feedback"))
        check(r.turn_to(1, 354) and r.ring(1)["lit"], "the middle ring is set true again: nothing was lost")
    a = r.at(); r.drag(a["pin"], a["rings"][1]["pinHole"])
    check(r.st()["pin"] == "middle" and r.st()["phase"] == "memory" and r.world()["tremor"] > 0.3, "dragged onto the true middle ring, the pin goes in; the rock trembles", r.st())
    w.wait(1300); w.shot("09_tremor")
    # the memory (the stand-in while window.BridgeMemory is missing, or the real one)
    real = w.js("!!(window.BridgeMemory && window.BridgeMemory.play)")
    if real:
        print("    (the real bridge memory is loaded: the probe waits for it, up to 150 s)")
        r.wait_for(A + ".state().memory", 150)
    else:
        check(r.wait_for("!!document.querySelector('.alignment-memory.is-on')", 8), "the memory is missing: the room's stand-in fades to white")
        w.wait(6600); w.shot("10_memory_stand_in"); w.page.click(".alignment-memory-back"); w.wait(800)
    check(r.st()["memory"] and w.js("localStorage.getItem('order_alignment_memory')") == "seen" and r.st()["phase"] == "rings", "the memory is marked seen and the terrace comes back", r.st())
    check(r.wait_for(A + ".state().discs", 8), "Aurelia lays her disc over his")
    w.wait(3600); w.shot("11_discs_joined")
    check(r.world()["twin"] and r.wait_for(A + ".state().lastDone", 14) and r.st()["moves"] == 2, "he moves the last free ring once, and lays the sand-glass down", r.st())
    w.shot("12_last_move")
    # the pinned ring cannot be turned; the pin can be pulled and moved; the outer ring to 41 by wheel and hand
    before = r.ring(1)["asked"]; p = r.pt(1, 70); q = r.pt(1, 110); r.drag(p, q, hold=200)
    check(r.ring(1)["asked"] == before and r.ring(1)["pinned"], "the pinned ring does not turn under the hand")
    g = r.at()["rings"][2]["grip"]; r.pg.mouse.move(g[0], g[1]); w.wait(200)
    a0 = r.ring(2)["asked"]; r.pg.mouse.wheel(0, 100); w.wait(120); r.pg.mouse.wheel(0, 100); w.wait(600)
    check(abs(ang(r.ring(2)["asked"] - a0)) == 2, "two notches of the wheel turn the outer ring two degrees", (a0, r.ring(2)["asked"]))
    ok = r.turn_to(2, 41, hold=900)
    check(ok, "the outer ring is carried to 41°", r.ring(2))
    check(r.wait_for(A + ".state().phase === 'lines' || " + A + ".state().phase === 'lift'", 6) and r.world()["upK"] > 0, "all three true at one moment: he lifts his hands away", r.st())
    w.wait(2200)
    check(w.js(A + ".cine()"), "the film of the three lines plays")
    for i in range(10):   # the last shots fly out over the gorge to the broken Southern Bridge and its first arch
        w.shot("13_lines_%d" % i); w.wait(2700)
    r.wait_for("!" + A + ".cine()", 14); w.wait(800)
    wd = r.world()
    check(r.st()["phase"] == "lift" and wd["linesK"] == 1 and wd["ruleK"] == 1 and min(wd["beams"]) > 0.5 and wd["backK"] > 0.9, "three lines of light, the rule points down, he has stepped back", wd)
    w.shot("14_three_lines")
    # the lift: let go too soon and it sinks back; hold and it is hers
    c = r.at()["centre"]; m = r.pg.mouse
    m.move(c[0], c[1]); m.down(); w.wait(100)
    for k in range(1, 11): m.move(c[0], c[1] - 26 * k); w.wait(30)
    r.wait_for(A + ".state().lift > 0.25", 4); m.up(); half = r.st()["lift"]; w.shot("15_lifting"); w.wait(1500)   # let go as soon as it has risen a quarter
    check(0.15 < half < 0.9 and r.st()["lift"] < half and not r.st()["done"], "drawn upward it comes slowly (%.2f); let go, it sinks back onto the stone" % half, r.st())
    c = r.at()["centre"]; m.move(c[0], c[1]); m.down(); w.wait(100)
    for k in range(1, 11): m.move(c[0], c[1] - 26 * k); w.wait(30)
    done = r.wait_for(A + ".state().done", 6); m.up()
    check(done and w.js("localStorage.getItem('order_alignment_completed')") == "true", "held up to the end, the Astrolabe is hers")
    w.wait(1500)
    check(w.js(A + ".cine()"), "the closing film plays")
    for i in range(8):
        w.shot("16_close_%d" % i); w.wait(2700)
    r.wait_for("!" + A + ".cine()", 14)
    check(r.wait_for(A + ".rewardOpen()", 8), "the reward opens")
    w.wait(2600); w.shot("17_reward")
    rw = w.js("(document.querySelector('.alignment-reward') || {innerText: ''}).innerText")
    check("The Astrolabe" in rw and "The Mask of Ash" in rw and "middle ring" in rw and "2" in rw and w.js("document.querySelectorAll('.alignment-reward .rw-glyphbox svg, .alignment-reward .rw-glyphbox img').length") >= 2, "the reward: the Astrolabe, the Mask of Ash, two glyphs, how she held the rings", rw[:260])
    check(w.js("window.EclipseGlyphCard && window.EclipseGlyphCard.has('O') && window.EclipseGlyphCard.has('T')"), "glyphs O and T are granted")
    wd = r.world()
    check(wd["maskOnStone"] and not wd["maskOnFace"] and not wd["astro"] and wd["walkK"] == 1, "the mask lies on the empty pedestal; he has gone down the stair", wd)
    check(w.js("window.PEAK_CARDS[51]().state") == "won", "the card of the room is won")
    w.page.click(".alignment-reward .chasm3d-reward-stay"); w.wait(1200); w.shot("18_terrace_afterwards")
    w.page.click("#btn-close-alignment"); w.wait(900)
    w.js("window.PEAK_OPENERS[51]()"); w.wait(4300); w.shot("19_a_later_visit")
    check(r.st()["done"] and not r.world()["masked"] and r.world()["maskOnStone"] and "mask" in r.text("alignment-dispatch-text"), "on a later visit the pedestal holds only the mask", r.text("alignment-dispatch-text"))


def part_mac(p):
    print("\n== The whole room with the mouse, against the clock (Mac 1440×900) ==")
    w = H.walk(p, OUT + "/mac", H.peak_state("s29", "s30", extra=SEEN), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open()
    play(r, w, "mac")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_keys(p):
    print("\n== A visit broken off and taken up again; the keyboard; the panel; lent instruments (Mac) ==")
    lent = {"order_relics_spent": json.dumps(["brass_plumb_bob", "meridian_dial", "aurelia_iron_pin", "twin_disc"]), "order_alignment_noclock": "true"}
    w = H.walk(p, OUT + "/keys", H.peak_state("s29", "s30", extra={**SEEN, **lent}), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open()
    kb = w.page.keyboard
    w.js("document.getElementById('alignment3d-stage').focus()")
    check("Hermes’s" in r.text("btn-alignment-plumb"), "without the plumb-bob in the satchel the panel offers Hermes's own", r.text("btn-alignment-plumb"))
    kb.press("Space"); w.wait(1500)
    check(r.st()["plumb"] == "swing" and "Mine" in r.text("alignment-dispatch-text"), "Space hangs Hermes's bob (no tray: nothing to choose from)", r.text("alignment-dispatch-text"))
    t0 = time.time()
    while time.time() - t0 < 12 and r.st()["plumb"] != "still":
        if r.st()["inWindow"]: kb.press("Space"); w.wait(200)
        w.wait(25)
    check(r.st()["plumb"] == "still", "Space stills it as it crosses the centre")
    kb.press("2"); w.wait(150); kb.press("Enter"); w.wait(900)
    check(r.st()["dial"] and r.st()["selected"] == 1, "2 chooses the middle ring; Enter sets Hermes's needle in its seat", r.st())
    d = ang(354 - r.ring(1)["asked"])
    for _ in range(int(abs(d) // 5)): kb.press("Shift+" + ("ArrowRight" if d > 0 else "ArrowLeft")); w.wait(25)
    d = ang(354 - r.ring(1)["asked"])
    for _ in range(int(round(abs(d)))): kb.press("ArrowRight" if d > 0 else "ArrowLeft"); w.wait(25)
    w.wait(900)
    check(r.ring(1)["lit"], "the arrows turn it to 354° (Shift: five degrees), and it rests true", r.ring(1))
    check(r.wait_for(A + ".state().hisHand", 8) and r.st()["hisRing"] == "outer", "without the clock he answers a true ring by moving the other one")
    r.wait_for(A + ".state().pinOut", 10); w.wait(2800)
    check("from her hair" in w.js("document.getElementById('alignment3d-subtitle').textContent"), "without the iron pin in the satchel Aurelia takes one from her hair", w.js("document.getElementById('alignment3d-subtitle').textContent"))
    w.shot("01_hair_pin")
    # the chart, read through the rings
    kb.press("c"); w.wait(600); w.shot("02_chart_loupe")
    check(r.st()["loupe"] and w.js("!document.getElementById('alignment-loupe').hidden"), "C reads the mended chart through the rings (her line, with the bearing)")
    kb.press("c"); w.wait(200)
    # pin the OUTER ring first (it also works): set it at 41, dark, and pin it there
    kb.press("3"); w.wait(100)
    d = ang(41 - r.ring(2)["asked"])
    for _ in range(int(abs(d) // 5)): w.page.click("#btn-alignment-p5" if d > 0 else "#btn-alignment-m5"); w.wait(25)
    d = ang(41 - r.ring(2)["asked"])
    for _ in range(int(round(abs(d)))): w.page.click("#btn-alignment-p1" if d > 0 else "#btn-alignment-m1"); w.wait(25)
    w.wait(900)
    check(r.ring(2)["set"] and not r.ring(2)["lit"] and "no light" in r.text("alignment-rings-feedback"), "the panel's buttons carry the outer ring to 41°: on its mark, but dark with one disc", r.text("alignment-rings-feedback"))
    r.wait_for("!" + A + ".state().hisHand", 8); w.wait(500)
    if not r.ring(2)["set"]: w.js(A + ".setRing(2, 41)"); w.wait(600)
    w.js("document.getElementById('alignment3d-stage').focus()"); kb.press("p"); w.wait(900)
    check(r.st()["pin"] == "outer" and r.st()["phase"] == "memory", "P pins the chosen ring: the outer one this time", r.st())
    # the visit is broken off in the middle of the memory, and taken up again
    w.wait(900); w.page.click("#btn-close-alignment"); w.wait(900)
    check(w.js("localStorage.getItem('order_alignment_pin')") == "outer" and w.js("localStorage.getItem('order_alignment_memory')") != "seen", "closed during the tremor: the pin is kept, the memory is not yet seen")
    w.js("window.PEAK_OPENERS[51]()"); w.wait(4300 + 2200)
    check(r.st()["phase"] == "memory" and r.ring(2)["pinned"] and r.st()["plumb"] == "still", "opened again, the room takes the memory up where it was", r.st())
    if not w.js("!!(window.BridgeMemory && window.BridgeMemory.play)"):
        r.wait_for("!!document.querySelector('.alignment-memory.is-on')", 10); w.wait(6400); w.page.click(".alignment-memory-back"); w.wait(600)
    else: r.wait_for(A + ".state().memory", 150)
    check(r.wait_for(A + ".state().lastDone", 22) and r.ring(2)["lit"], "the discs joined, the pinned outer ring reads true, and his last move falls on the middle ring", r.st())
    w.js("document.getElementById('alignment3d-stage').focus()"); kb.press("2"); w.wait(100)
    d = ang(354 - r.ring(1)["asked"])
    for _ in range(int(abs(d) // 5)): kb.press("Shift+" + ("ArrowRight" if d > 0 else "ArrowLeft")); w.wait(25)
    d = ang(354 - r.ring(1)["asked"])
    for _ in range(int(round(abs(d)))): kb.press("ArrowRight" if d > 0 else "ArrowLeft"); w.wait(25)
    check(r.wait_for(A + ".state().phase === 'lines'", 6), "the middle ring back at 354°: all three true")
    w.wait(2000); w.js(A + ".skipCine()"); w.wait(900)
    w.js("document.getElementById('alignment3d-stage').focus()"); kb.down("ArrowUp")
    done = r.wait_for(A + ".state().done", 6); kb.up("ArrowUp")
    check(done, "holding the up arrow lifts the Astrolabe")
    w.wait(1200); w.js(A + ".skipCine()"); r.wait_for(A + ".rewardOpen()", 8); w.wait(2200); w.shot("03_reward_outer_pinned")
    rw = w.js("(document.querySelector('.alignment-reward') || {innerText: ''}).innerText")
    check("outer ring" in rw and w.js("localStorage.getItem('order_alignment_lent')").count(",") == 3, "the reward remembers the outer ring was pinned first; four lent instruments are noted", rw[:200])
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_phone(p):
    print("\n== The phone (390×844): one finger on the rings, and the whole room without the clock ==")
    w = H.walk(p, OUT + "/phone", H.peak_state("s29", "s30", extra=SEEN), PORT, 390, 844); r = Room(w)
    w.open(); w.wait(1200); r.open()
    box = w.js("(() => { const r = document.getElementById('alignment3d-stage').getBoundingClientRect(); return [r.width, r.height]; })()")
    a = r.at()
    inside = all(0 <= v[0] <= 390 and 0 <= v[1] <= 844 for v in [a["centre"], a["hook"], a["mask"], a["glass"]] + [x["grip"] for x in a["rings"]])
    check(inside and box[0] >= 300, "on the phone the rings, the hook, the sand-glass and the mask are all on the screen (stage %d×%d)" % tuple(box), a)
    w.shot("01_terrace")
    # one finger, through the browser's own touch input
    cdp = w.ctx.new_cdp_session(w.page)
    def touch(kind, pt=None):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if pt is None else [{"x": pt[0], "y": pt[1], "id": 1}]})
    w.js(A + ".hang(false)"); w.wait(1500)
    t0 = time.time()
    while time.time() - t0 < 12 and r.st()["plumb"] != "still":
        if r.st()["inWindow"]:
            b = r.at()["bob"]; touch("touchStart", b); touch("touchEnd"); w.wait(200)
        w.wait(25)
    check(r.st()["plumb"] == "still", "a finger on the bob as it crosses the centre stills it")
    seat = r.at()["rings"][1]["seat"]; touch("touchStart", seat); w.wait(80); touch("touchEnd"); w.wait(600)
    check(r.tray_pick("meridian_dial"), "a tap on the empty seat opens the satchel")
    w.js(A + ".noClock(true)")
    d = ang(354 - r.ring(1)["asked"]); n = max(8, int(abs(d) / 2))
    p0 = r.pt(1, 70); touch("touchStart", p0); w.wait(120)
    for k in range(1, n + 1):
        touch("touchMove", r.pt(1, 70 + d * k / n)); w.wait(24)
    w.wait(700); held = r.ring(1); w.shot("02_finger_on_the_middle_ring"); touch("touchEnd"); w.wait(600)
    check(held["held"] and abs(ang(held["asked"] - 354)) < 0.6 and r.ring(1)["lit"], "one finger carries the middle ring round to 354°; it clicks true", (held, r.ring(1)))
    r.wait_for(A + ".state().pinOut", 14); r.wait_for("!" + A + ".state().hisHand", 8); w.wait(2600)
    a = r.at(); pin, hole = a["pin"], a["rings"][1]["pinHole"]
    touch("touchStart", pin); w.wait(120)
    for k in range(1, 13):
        touch("touchMove", [pin[0] + (hole[0] - pin[0]) * k / 12, pin[1] + (hole[1] - pin[1]) * k / 12]); w.wait(26)
    w.wait(250); touch("touchEnd"); w.wait(700)
    check(r.st()["pin"] == "middle", "a finger drags the pin onto the middle ring", r.st())
    w.shot("03_tremor")
    if not w.js("!!(window.BridgeMemory && window.BridgeMemory.play)"):
        r.wait_for("!!document.querySelector('.alignment-memory.is-on')", 10); w.wait(6400); w.shot("04_memory_stand_in"); w.page.click(".alignment-memory-back"); w.wait(600)
    else: r.wait_for(A + ".state().memory", 150)
    check(r.wait_for(A + ".state().lastDone", 22), "the discs, and his last move")
    w.shot("05_last_move")
    # the panel's buttons: choose the outer ring and step it to 41
    w.page.click("#btn-alignment-ring-2"); w.wait(200)
    for _ in range(80):
        d = ang(41 - r.ring(2)["asked"])
        if abs(d) < 0.5: break
        w.page.click(("#btn-alignment-p" if d > 0 else "#btn-alignment-m") + ("5" if abs(d) >= 5 else "1")); w.wait(40)
    sizes = w.js("['btn-alignment-p1','btn-alignment-m5','btn-alignment-ring-2','btn-alignment-chart'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })")
    check(all(s[1] >= 44 for s in sizes), "the panel's buttons are at least 44 px tall", sizes)
    check(r.wait_for(A + ".state().phase === 'lines'", 6), "the outer ring at 41° by the buttons: all three true")
    w.wait(2500)
    for i in range(3):
        w.shot("06_lines_%d" % i); w.wait(4200)
    w.js(A + ".skipCine()"); w.wait(900); w.shot("07_three_lines")
    c = r.at()["centre"]; touch("touchStart", c); w.wait(100)
    for k in range(1, 11):
        touch("touchMove", [c[0], c[1] - 22 * k]); w.wait(30)
    done = r.wait_for(A + ".state().done", 6); touch("touchEnd")
    check(done, "a finger draws the Astrolabe upward until it is hers")
    w.wait(1500); w.js(A + ".skipCine()"); r.wait_for(A + ".rewardOpen()", 8); w.wait(2400); w.shot("08_reward")
    over = w.js("document.documentElement.scrollWidth > window.innerWidth + 1")
    check(not over, "nothing overflows the phone's width")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_reduced(p):
    print("\n== Reduced motion: no films, no tremor shake, the same room ==")
    w = H.walk(p, OUT + "/reduced", H.peak_state("s29", "s30", extra=SKIP), PORT, 1440, 900)
    w.ctx.close(); w.ctx = w.b.new_context(viewport={"width": 1440, "height": 900}, service_workers="block", reduced_motion="reduce")
    import walk_common
    w.page = w.ctx.new_page(); w.errors = []
    w.page.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
    w.page.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
    w.page.add_init_script(walk_common.SEED % json.dumps(H.peak_state("s29", "s30", extra=SKIP)))
    r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[51]()"); w.wait(1500); w.js("window.BridgeMemory = null")   # the room's stand-in, as in the other parts
    check(not w.js(A + ".cine()") and w.js("document.getElementById('alignment3d-howto').hidden") and r.st()["phase"] == "plumb", "with reduced motion no opening film and no card in the way: the terrace at once")
    w.js(A + ".hang(false)"); w.wait(300); w.js(A + ".still(true)"); w.js(A + ".seatDial(false)"); w.js(A + ".setRing(1, 354)"); w.wait(900)
    w.js(A + ".offerPin()"); w.wait(300); w.js(A + ".pinTo('middle')"); w.wait(2600)
    if not w.js("!!(window.BridgeMemory && window.BridgeMemory.play)"):
        w.shot("01_memory_stand_in"); w.page.click(".alignment-memory-back"); w.wait(500)
    else: r.wait_for(A + ".state().memory", 150)
    r.wait_for(A + ".state().discs", 6); w.js(A + ".endHisMove()")
    for _ in range(40):
        if r.st()["lastDone"]: break
        w.js(A + ".endHisMove()"); w.wait(300)
    w.js(A + ".setRing(2, 41)"); w.wait(2600)
    check(r.st()["phase"] == "lift" and not w.js(A + ".cine()") and r.world()["linesK"] == 1, "the three lines are simply there, with no film", r.st())
    w.shot("02_three_lines")
    w.js(A + ".lift(1)"); r.wait_for(A + ".state().done", 6)
    check(r.wait_for(A + ".rewardOpen()", 8) and not w.js(A + ".cine()"), "lifted: no closing film, the reward opens")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


H.serve(PORT, [])
with sync_playwright() as p:
    if "film" in WHAT: part_film(p)
    if "mac" in WHAT: part_mac(p)
    if "keys" in WHAT: part_keys(p)
    if "phone" in WHAT: part_phone(p)
    if "reduced" in WHAT: part_reduced(p)
bad = [w for ok, w in results if not ok]
print("\n%d checks, %d failed" % (len(results), len(bad)))
for b in bad: print("  FAIL", b)
