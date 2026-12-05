"""S31 · The Alignment · the deep pass (4–5 Dec). What was added, proved with REAL pointer events on a Mac (1440×900) and a
phone (390×844): no How to play in the way and ghost hands instead · the click that climbs and the mark that warms near a
bearing · the magnet · his glove that chooses and lifts before a move, the sand heard, the frost · a ring held against his
hand stops him (and the pin still comes) · the cards with the photographs · the three lines with the music stepping out and
each line its sound · the photographs in the reward · a reload mid-way · a half-played save from before the pass · reduced
motion · no JS errors.
python3 deep_probe.py [mac] [old] [reduced] [phone]     (no word: everything). Port 8982.
Pictures: …/scratchpad/tower/deep_s31/probe/<part>/"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8982
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s31/probe"
WHAT = sys.argv[1:] or ["mac", "old", "reduced", "phone"]
SKIP = {"order_peak_watch_skipped_51": "true"}
SEEN = {**SKIP, "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"}
A = "window.__alignment"
results = []


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:260]) if detail and not ok else ""))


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
    def pt(self, i, b): return self.w.js(A + ".ringPoint(%d, %f)" % (i, b))
    def until(self, expr, secs=20):
        t0 = time.time()
        while time.time() - t0 < secs:
            if self.w.js(expr): return True
            self.w.wait(150)
        return False
    def carry(self, i, want, start=70, release=True, hold=500):
        """a real drag of ring i along its own arc, to `want` degrees; returns with the button still down when release is False"""
        m = self.pg.mouse
        cur = self.ring(i)["asked"]; d = ang(want - cur); n = max(6, int(abs(d) / 2.5)); p = self.pt(i, start)
        m.move(p[0], p[1]); self.w.wait(120); m.down(); self.w.wait(120)
        for k in range(1, n + 1):
            q = self.pt(i, start + d * k / n); m.move(q[0], q[1]); self.w.wait(22)
        self.w.wait(hold)
        if release: m.up(); self.w.wait(450)
    def still_bob(self):
        t0 = time.time()
        while time.time() - t0 < 12:
            s = self.st()
            if s["plumb"] != "swing": return True
            if s["inWindow"]:
                b = self.at()["bob"]; self.pg.mouse.click(b[0], b[1]); self.w.wait(250)
            self.w.wait(25)
        return self.st()["plumb"] == "still"
    def tray(self, relic):
        self.w.wait(600)
        ok = self.w.js("!!document.querySelector(\"#relic-tray .rt-item[data-relic='%s']\")" % relic)
        if ok: self.pg.click("#relic-tray .rt-item[data-relic='%s']" % relic); self.w.wait(900)
        return ok
    def drag(self, a, b, steps=14, hold=300):
        m = self.pg.mouse; m.move(a[0], a[1]); self.w.wait(120); m.down(); self.w.wait(120)
        for k in range(1, steps + 1):
            m.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); self.w.wait(26)
        self.w.wait(hold); m.up(); self.w.wait(350)


def errors_of(w):
    return [e for e in w.errors if "status of 404" not in e and "HTTP 404" not in e and "favicon" not in e]


WORDS = """(() => {
  const m = document.getElementById('modal-alignment'); const vis = (e) => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const count = (t) => (t || '').replace(/\\s+/g, ' ').trim().split(' ').filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const panel = m.querySelector('.chasm3d-panel'); let pn = 0;
  const walk = (e) => { if (!vis(e)) return; if (e.tagName === 'DETAILS' && !e.open) { const s = e.querySelector('summary'); pn += count(s && s.innerText); return; } if (!e.children.length || e.tagName === 'BUTTON') { pn += count(e.innerText); return; } [...e.childNodes].forEach((c) => { if (c.nodeType === 3) pn += count(c.textContent); else if (c.nodeType === 1) walk(c); }); };
  walk(panel);
  const task = [...panel.querySelectorAll('.chasm3d-where')].filter(vis).map((e) => count(e.innerText));
  return { panel: pn, task };
})()"""
SPY = "(() => { const a = window.EclipseAmbience; window.__hush = []; if (a && a.hush && !a.__spied) { const h = a.hush; a.hush = function (on) { window.__hush.push(!!on); return h.apply(this, arguments); }; a.__spied = true; } })()"
BOXES = """(() => { const q = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 2 && getComputedStyle(e).opacity > 0.05 ? [r.left, r.top, r.right, r.bottom] : null; };
  const b = { sub: q('#alignment3d-subtitle.is-on'), read: q('#alignment-readout'), ghost: q('#alignment3d-stage .alignment-ghost svg'), status: q('#alignment3d-status'), toast: q('#modal-alignment .calm-toast.is-on'), glass: q('#alignment-glass'), card: q('#modal-alignment .alignment-card.is-on') };
  const hit = (x, y) => x && y && x[0] < y[2] - 1 && y[0] < x[2] - 1 && x[1] < y[3] - 1 && y[1] < x[3] - 1; const out = [];
  const k = Object.keys(b); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (k[i] !== 'ghost' && k[j] !== 'ghost' && hit(b[k[i]], b[k[j]])) out.push(k[i] + '×' + k[j]);
  return { labels: !!document.querySelector('#alignment3d-stage .alignment-ghost b'), over: out }; })()"""


def part_mac(p):
    print("\n== The first visit on a Mac, with the mouse: what the pass added ==")
    w = H.walk(p, OUT + "/mac", H.peak_state("s29", "s30", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[51]()"); w.wait(4300)
    check(w.js(A + ".cine()"), "the opening film plays, and its Skip button is there from the start", w.js("!!document.querySelector('#alignment3d-stage .cine-skip')"))
    film_words = w.js("(document.getElementById('alignment3d-subtitle').textContent || '').trim().split(/\\s+/).length")
    check(film_words <= 11, "a line of the film is at most eleven words (%d)" % film_words)
    r.until("!" + A + ".cine()", 16)
    check(w.js("document.getElementById('alignment3d-howto').hidden") and w.js("localStorage.getItem('order_alignment_howto')") == "seen", "after the film the terrace is hers at once: How to play stays behind its button, and its key is written")
    wd = w.js(WORDS)
    check(wd["panel"] <= 60 and wd["task"] and max(wd["task"]) <= 14, "the panel: one task line of at most 14 words (%s), %d words in all" % (wd["task"], wd["panel"]), wd)
    check(r.until(A + ".state().ghost === 'hook'", 6), "a ghost hand presses on the empty hook (no label on it)", r.st().get("ghost"))
    w.shot("01_ghost_hook")
    h = r.at()["hook"]; r.pg.mouse.click(h[0], h[1])
    check(r.tray("brass_plumb_bob") and r.st()["plumb"] == "swing", "a real press on the hook, the satchel, the bob is hung")
    check(r.until("!!document.querySelector('#modal-alignment .alignment-card.is-on img') && document.querySelector('#modal-alignment .alignment-card.is-on img').naturalWidth > 0", 4), "the card of the plumb-bob shows its photograph")
    w.shot("02_card_bob")
    check(r.until(A + ".state().ghost === 'bob'", 5), "the ghost hand waits at the centre and presses as the bob crosses")
    w.wait(600); w.shot("03_ghost_bob")
    check(r.still_bob() and r.st()["phase"] == "rings", "a real press as it crosses: still")
    check(r.until(A + ".state().ghost === 'seat'", 8), "the ghost hand taps the empty seat of the middle ring")
    w.shot("04_ghost_seat")
    bx = w.js(BOXES)
    check(not bx["labels"] and not bx["over"], "no label on the ghost hand, and no two boxes of the scene overlap", bx)
    s1 = r.at()["rings"][1]["seat"]; r.pg.mouse.click(s1[0], s1[1])
    check(r.tray("meridian_dial") and r.st()["dial"], "the Meridian Dial goes into its seat")
    check(r.until(A + ".state().ghost === 'ring'", 8), "then the ghost hand turns the middle ring round")
    w.shot("05_ghost_ring")
    # «almost»: carried to four degrees short and held there
    r.carry(1, 350, release=False, hold=700)
    s = r.st(); cls = w.js("document.getElementById('alignment-readout').className")
    check(0.2 < s["near"][1] < 0.6 and "is-near" in cls and not s["rings"][1]["lit"] and r.world()["gems"][1] > 0.08, "four degrees short, in the hand: the mark warms and the read-out says almost (near %.2f)" % s["near"][1], (s["near"], cls, r.world()["gems"]))
    w.shot("06_almost")
    # the magnet: carried on to 352.4 and let go, the ring drops onto 354 and clicks true
    m = r.pg.mouse; q0 = r.pt(1, 70 + ang(350 - 118));
    for k in range(1, 7):
        q = r.pt(1, 70 + ang(350 - 118) + 2.4 * k / 6); m.move(q[0], q[1]); w.wait(30)
    w.wait(250); before = r.ring(1)["asked"]; m.up(); w.wait(900)
    check(351.5 < before < 353.5 and r.ring(1)["asked"] == 354 and r.ring(1)["lit"], "let go at %.1f°, the ring drops onto its bearing and is true (the magnet of two degrees)" % before, r.ring(1))
    check(w.js(A + ".gestureSeen()") and r.st()["ghost"] == "", "the gesture is learnt: the ghost hand is gone")
    w.shot("07_middle_true")
    # his glove: it chooses its ring and lifts before the move; the sand is heard; the frost comes in
    w.js(A + ".setClock(2.5)")
    check(r.until(A + ".state().next === 'middle' && " + A + ".state().tele > 0.25", 4), "2.5 s before his move the glove has chosen the ring she set, and lifts over it", r.st())
    check(r.until(A + ".state().cold > 0.3", 3) and "is-low" in w.js("document.getElementById('alignment-glass').className") and float(w.js("getComputedStyle(document.getElementById('alignment3d-stage')).getPropertyValue('--cold')")) > 0.3, "his sand-glass beats and the frost creeps in", r.st()["cold"])
    w.shot("08_glove_lifts")
    # she takes hold of that very ring and keeps it: he draws back
    g = r.pt(1, 60); m.move(g[0], g[1]); w.wait(60); m.down(); moves0 = r.st()["moves"]
    ok = r.until(A + ".state().heldAgainst === 1", 6); s = r.st()
    check(ok and s["moves"] == moves0 and not s["hisHand"] and s["clock"] > 20 and r.ring(1)["lit"] and w.js("localStorage.getItem('order_alignment_held')") == "1", "held against his hand: no move, the ring stays true, the sand starts again", s)
    w.wait(500); w.shot("09_held_he_draws_back"); m.up(); w.wait(300)
    check(r.until(A + ".state().pinOut", 5), "and Aurelia still brings the pin (a hand that is always stopped cannot keep it away)")
    check(r.until("!!document.querySelector('#modal-alignment .alignment-card.is-on')", 3) and "pin" in w.js("document.querySelector('#modal-alignment .alignment-card span').textContent"), "the card of the iron pin")
    w.wait(900); w.shot("10_pin_card")
    check(r.until(A + ".state().ghost === 'pin'", 8), "the ghost hand carries the pin onto the true ring")
    w.shot("11_ghost_pin")
    # a move he does make: not held, the glove takes the chosen ring
    w.js(A + ".setClock(0.4)")
    check(r.until(A + ".state().hisHand", 5) and r.st()["hisRing"] == "middle", "not held, his hand takes the ring it had chosen")
    r.until("!" + A + ".state().hisHand", 8); w.wait(400)
    r.carry(1, 354); w.wait(500)
    check(r.ring(1)["lit"], "set again")
    # the pin, with weight; the memory (the room's stand-in here), the disc and its card
    w.js("window.BridgeMemory = null")
    a = r.at(); r.drag(a["pin"], a["rings"][1]["pinHole"])
    check(r.st()["pin"] == "middle" and r.st()["phase"] == "memory", "the pin goes in: the tremor")
    w.shot("12_pin_in")
    r.until("!!document.querySelector('.alignment-memory.is-on')", 10); w.wait(900); w.js(A + ".endMemory()")
    check(r.until(A + ".state().discs", 8) and r.until("!!document.querySelector('#modal-alignment .alignment-card.is-on')", 3), "Aurelia's disc, and its card")
    w.wait(1200); w.shot("13_disc_card")
    # a reload in the middle: the pin, the memory and the discs are kept
    w.page.reload(wait_until="load"); w.wait(2500); w.js("window.PEAK_OPENERS[51]()"); w.wait(4300)
    s = r.st()
    check(s["phase"] == "rings" and s["pin"] == "middle" and s["memory"] and s["discs"] and s["heldAgainst"] == 1 and not w.js(A + ".cine()") and w.js("document.getElementById('alignment3d-howto').hidden"), "after a reload: the pin, the memory, the discs and what she held are as she left them; no film, no card", s)
    check(r.until(A + ".state().lastDone", 16), "his last move")
    w.js(SPY)
    r.carry(2, 41, hold=600)
    check(r.until(A + ".state().phase === 'lines'", 6), "the outer ring carried to its bearing: all three true")
    w.wait(900)
    check(w.js("window.__hush").count(True) == 1 and r.st()["mark"] == 0, "the music steps out, and nothing sounds yet", w.js("window.__hush"))
    r.until(A + ".cine()", 4); w.wait(1800)
    check(not w.js("document.getElementById('alignment3d-subtitle').classList.contains('is-on')"), "his hands lift away with no word on the screen")
    w.shot("14_silence")
    check(r.until(A + ".state().mark >= 1", 12) and w.js("window.__hush")[-1] is False, "the first line runs out: its sound, and the music comes back", (r.st()["mark"], w.js("window.__hush")))
    check(r.until(A + ".state().mark === 3", 8), "then the two bearings, each with its note")
    w.wait(1500); w.shot("15_three_lines")
    r.until(A + ".world().linesK >= 1", 12); w.shot("16_lines_full")
    w.js(A + ".skipCine()"); w.wait(900)
    check(r.st()["phase"] == "lift" and r.until(A + ".state().ghost === 'lift'", 6), "the ghost hand draws the Astrolabe upward")
    w.shot("17_ghost_lift")
    wd = w.js(WORDS); check(max(wd["task"]) <= 14, "the task line of the lift: %s words" % wd["task"])
    c = r.at()["centre"]; m.move(c[0], c[1]); m.down(); w.wait(100)
    for k in range(1, 11): m.move(c[0], c[1] - 26 * k); w.wait(30)
    done = r.until(A + ".state().done", 8); m.up()
    check(done, "drawn upward and held: hers")
    w.wait(1400); w.js(A + ".skipCine()"); r.until(A + ".rewardOpen()", 8); w.wait(3200); w.shot("18_reward")
    rw = w.js("(() => { const b = document.querySelector('.alignment-reward'); const im = [...b.querySelectorAll('img')].map(i => [i.getAttribute('src').slice(-28), i.naturalWidth]); return { t: b.innerText, im, frost: !!b.querySelector('svg image') }; })()")
    check(any("item_astrolabe.png" in i[0] and i[1] > 0 for i in rw["im"]) and any("item_joined_discs.png" in i[0] and i[1] > 0 for i in rw["im"]) and rw["frost"], "the reward shows the photographs of the Astrolabe and of the Joined Discs, and the frosted window", rw["im"])
    check("held against his hand" in rw["t"] and "The Mask of Ash" in rw["t"] and "middle ring" in rw["t"], "and says what she held", rw["t"][:300])
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_old(p):
    print("\n== A save half-played before the pass (keys of 4 Dec, no new key): coherent ==")
    old = {**SEEN, "order_alignment_plumb": "still", "order_alignment_dial": "set", "order_alignment_pin_out": "true", "order_alignment_moves": "3", "order_alignment_misses": "2",
           "order_alignment_gesture_seen": "true", "order_alignment_lent": "meridian_dial", "order_alignment_lens": "used"}
    w = H.walk(p, OUT + "/old", H.peak_state("s29", "s30", extra=old), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[51]()"); w.wait(4500)
    s = r.st()
    check(s["phase"] == "rings" and s["plumb"] == "still" and s["dial"] and s["pinOut"] and s["moves"] == 3 and s["heldAgainst"] == 0 and r.world()["pinVisible"], "she finds the plumb line still, the dial in, the pin on the stone, his three moves counted", s)
    check("as we were" in r.text("alignment-dispatch-text"), "Hermes's line of the return, short", r.text("alignment-dispatch-text"))
    w.shot("01_half_played")
    # the lens she had lent still watches, now with a glint and six words
    w.js(A + ".setRing(1, 354)"); w.wait(700); w.js(A + ".setClock(4.6)")
    check(r.until(A + ".state().next !== null", 3) and "glove is lifting" in r.text("alignment-dispatch-text"), "the lens lent before the pass still names the ring, sooner than the glove shows it", r.text("alignment-dispatch-text"))
    w.wait(500); w.shot("02_lens_glint")
    fb = r.text("alignment-rings-feedback")
    check(len(fb.split()) <= 7, "its warning is short: «%s»" % fb)
    check(r.until(A + ".state().hisHand", 8) and r.st()["hisRing"] == "middle", "and the hand takes the ring that was named")
    r.until("!" + A + ".state().hisHand", 8)
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_reduced(p):
    print("\n== Reduced motion: the same room, nothing moving by itself ==")
    st = H.peak_state("s29", "s30", extra=SKIP)
    w = H.walk(p, OUT + "/reduced", st, PORT, 1440, 900)
    w.ctx.close(); w.ctx = w.b.new_context(viewport={"width": 1440, "height": 900}, service_workers="block", reduced_motion="reduce")
    import walk_common
    w.page = w.ctx.new_page(); w.errors = []
    w.page.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
    w.page.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
    w.page.add_init_script(walk_common.SEED % json.dumps(st))
    r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[51]()"); w.wait(1800)
    check(not w.js(A + ".cine()") and w.js("document.getElementById('alignment3d-howto').hidden") and r.st()["phase"] == "plumb", "no film and no card: the terrace at once")
    check(r.until(A + ".state().ghost === 'hook'", 6), "the ghost hand still shows where to press (it stands still)")
    w.shot("01_ghost_still")
    h = r.at()["hook"]; r.pg.mouse.click(h[0], h[1]); r.tray("brass_plumb_bob")
    check(r.still_bob(), "the bob is stilled with a real press")
    w.js(A + ".seatDial(false)"); w.wait(300)
    r.carry(1, 352.6); w.wait(700)
    check(r.ring(1)["asked"] == 354 and r.ring(1)["lit"], "the magnet works without motion too", r.ring(1))
    w.js(A + ".offerPin()"); w.wait(400); w.js("window.BridgeMemory = null"); w.js(A + ".pinTo('middle')"); w.wait(2600)
    w.js(A + ".endMemory()"); r.until(A + ".state().discs", 6)
    for _ in range(40):
        if r.st()["lastDone"]: break
        w.js(A + ".endHisMove()"); w.wait(300)
    w.js(SPY); w.js(A + ".setRing(2, 41)"); w.wait(2600)
    check(r.st()["phase"] == "lift" and r.world()["linesK"] == 1 and r.st()["mark"] == 3 and True not in w.js("window.__hush"), "all three true: the lines are there with their sound, and the music was never left out", (r.st()["mark"], w.js("window.__hush")))
    w.shot("02_three_lines")
    w.js(A + ".lift(1)"); r.until(A + ".state().done", 6)
    check(r.until(A + ".rewardOpen()", 8), "lifted: the reward")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


def part_phone(p):
    print("\n== The phone (390×844), one finger ==")
    w = H.walk(p, OUT + "/phone", H.peak_state("s29", "s30", extra=SKIP), PORT, 390, 844); r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[51]()"); w.wait(4300)
    r.until("!" + A + ".cine()", 20); w.wait(600)
    check(w.js("document.getElementById('alignment3d-howto').hidden"), "no How to play in the way on the phone either")
    box = w.js("(() => { const r = document.getElementById('alignment3d-stage').getBoundingClientRect(); return [r.width, r.height, innerHeight]; })()")
    check(box[1] / box[2] >= 0.55, "the scene keeps %.0f%% of the height" % (100 * box[1] / box[2]), box)
    check(r.until(A + ".state().ghost === 'hook'", 6), "the ghost hand on the hook")
    w.shot("01_ghost_hook")
    cdp = w.ctx.new_cdp_session(w.page)
    def touch(kind, pt=None):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if pt is None else [{"x": pt[0], "y": pt[1], "id": 1}]})
    hk = r.at()["hook"]; touch("touchStart", hk); w.wait(60); touch("touchEnd")
    check(r.tray("brass_plumb_bob") and r.st()["plumb"] == "swing", "a finger on the hook, the satchel, the bob")
    t0 = time.time()
    while time.time() - t0 < 12 and r.st()["plumb"] != "still":
        if r.st()["inWindow"]:
            b = r.at()["bob"]; touch("touchStart", b); touch("touchEnd"); w.wait(200)
        w.wait(25)
    check(r.st()["plumb"] == "still", "a finger stills the bob")
    w.wait(900); w.shot("02_rings")
    wd = w.js(WORDS); bx = w.js(BOXES)
    check(max(wd["task"]) <= 14 and not bx["over"], "one short task line (%s words), and nothing overlaps on the scene" % wd["task"], bx)
    seat = r.at()["rings"][1]["seat"]; touch("touchStart", seat); w.wait(80); touch("touchEnd")
    check(r.tray("meridian_dial"), "a tap on the seat, the dial")
    # one finger carries the middle ring to within two degrees and lets go: the magnet makes the degree a finger cannot
    d = ang(352.4 - r.ring(1)["asked"]); n = max(8, int(abs(d) / 2))
    touch("touchStart", r.pt(1, 70)); w.wait(120)
    for k in range(1, n + 1):
        touch("touchMove", r.pt(1, 70 + d * k / n)); w.wait(24)
    w.wait(300); near = r.st()["near"][1]; w.shot("03_almost"); touch("touchEnd"); w.wait(900)
    check(near > 0.5 and r.ring(1)["asked"] == 354 and r.ring(1)["lit"], "let go two degrees short, the ring drops onto 354° and is true", (near, r.ring(1)))
    # the glove chooses, a finger holds the ring, he draws back
    w.js(A + ".setClock(2.5)"); r.until(A + ".state().tele > 0.3", 4); w.shot("04_glove_lifts")
    touch("touchStart", r.pt(1, 60))
    ok = r.until(A + ".state().heldAgainst === 1", 6); touch("touchEnd")
    check(ok and r.ring(1)["lit"] and r.st()["moves"] == 0, "a finger on the chosen ring stops his hand", r.st())
    r.until(A + ".state().pinOut", 5); w.wait(1500); w.shot("05_pin_card")
    sizes = w.js("['btn-alignment-ring-0','btn-alignment-ring-1','btn-alignment-ring-2','btn-alignment-p1','btn-alignment-m5','btn-alignment-chart','btn-alignment-pin'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [i.slice(14), Math.round(r.width), Math.round(r.height)]; })")
    sw = w.js("(() => { const r = document.querySelector('#alignment-rings-step .alignment-switch').getBoundingClientRect(); return Math.round(r.height); })()")
    check(all(s[2] >= 44 for s in sizes) and sw >= 44, "every button of the panel is at least 44 px tall", (sizes, sw))
    w.js("document.querySelector('#modal-alignment .chasm3d-panel').scrollIntoView()"); w.wait(300); w.shot("06_panel")
    over = w.js("document.documentElement.scrollWidth > window.innerWidth + 1")
    check(not over, "nothing overflows the phone's width")
    check(not errors_of(w), "no page or console errors", errors_of(w)); w.close()


H.serve(PORT, [])
with sync_playwright() as p:
    if "mac" in WHAT: part_mac(p)
    if "old" in WHAT: part_old(p)
    if "reduced" in WHAT: part_reduced(p)
    if "phone" in WHAT: part_phone(p)
bad = [w for ok, w in results if not ok]
print("\n%d checks, %d failed" % (len(results), len(bad)))
for b in bad: print("  FAIL", b)
