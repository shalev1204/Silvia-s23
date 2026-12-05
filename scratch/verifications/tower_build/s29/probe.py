"""Station 29 · The Cold Dome: plays every part with REAL pointer events (mouse at 1440x900, a finger at 390x844) and with the
keyboard, saves screenshots, prints what it checked and every page or console error.
usage: python3 probe.py [mac|phone|keys|flat|all] [port]     screenshots: <scratchpad>/tower/s29/<run>/"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s29"
WHICH = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].isdigit() else "all"
PORT = int([a for a in sys.argv[1:] if a.isdigit()][0]) if [a for a in sys.argv[1:] if a.isdigit()] else 8929
DATA = json.load(open(os.path.join(HERE, "..", "tower_data.json"), encoding="utf-8"))["dome"]
fails = []


def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + (("  [" + str(extra)[:220] + "]") if extra != "" else ""))
    if not ok:
        fails.append(what)


class Finger:
    """A finger, through the browser's own touch input (pointerType 'touch'), with the same calls as page.mouse."""
    def __init__(self, pg):
        self.pg = pg; self.cdp = pg.context.new_cdp_session(pg)
        self.cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 1})
        self.at = [0, 0]; self.is_down = False
    def move(self, x, y):
        self.at = [x, y]
        if self.is_down:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "id": 1}]})
    def down(self):
        self.is_down = True
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": self.at[0], "y": self.at[1], "id": 1}]})
    def up(self):
        self.is_down = False
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    def click(self, x, y):
        self.move(x, y); self.down(); self.pg.wait_for_timeout(70); self.up()


def norm180(a):
    a = (a % 360 + 360) % 360
    return a - 360 if a > 180 else a


def play(p, tag, vw, vh, touch):
    print("\n=== %s  %dx%d  %s ===" % (tag, vw, vh, "finger" if touch else "mouse"))
    extra = {"order_inventory_relics": json.dumps(["founders_lamp"])}
    for f in os.listdir(os.path.join(OUT, tag)) if os.path.isdir(os.path.join(OUT, tag)) else []:
        if f.endswith(".png"): os.remove(os.path.join(OUT, tag, f))
    w = H.walk(p, os.path.join(OUT, tag), H.peak_state(extra=extra), PORT, vw, vh)
    js = w.js; pg = w.page
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    w.recap()
    hand = Finger(pg) if touch else pg.mouse
    S = lambda: js("window.__colddome.state()")
    Wd = lambda: js("window.__colddome.world()")
    js("document.getElementById('colddome3d-canvas').addEventListener('pointerdown', e => { window.__pt = e.pointerType; }, true)")

    # ---- the numbers of the room are the numbers of the page
    d = js("window.__colddome.data")
    check(d["mirrors"] == DATA["mirrors"] and d["blocks"] == DATA["blocks"] and d["shelf"] == DATA["shelf"], "the stands, the blocks and the shelf stand where tower_data.json puts them")
    check(d["links"] == DATA["sight_lines"] and d["seesShelf"] == DATA["stands_that_see_the_shelf"], "the sight lines computed in the room are those of design_data.py", d["links"])
    sol = {k: round(v, 1) for k, v in d["solution"].items()}
    check(sol == DATA["mirror_faces_deg"], "the turn of each mirror on the checked way is the one in tower_data.json", sol)

    # ---- the door, the film, the how-to
    card = js("window.PEAK_CARDS[49]()")
    check(card["state"] == "open" and "Cold Dome" in card["title"], "the card of the room says it is open", card)
    js("window.PEAK_OPENERS[49]()"); w.wait(2600)
    check(js("getComputedStyle(document.getElementById('modal-cold-dome')).display") != "none" and js("window.__colddome.cine()"), "the room opens on its film")
    check(Wd().get("outside") is True, "the first shot is outside, at the foot of the tower")
    w.shot("film_1_the_pass"); w.wait(6500); w.shot("film_2_the_door"); w.wait(5200); w.shot("film_3_the_room")
    check(Wd().get("outside") is False, "the third shot is inside the room")
    for _ in range(30):
        if not js("window.__colddome.cine()"): break
        w.wait(400)
    # (deep pass, 4 Dec: the How to play waits behind its button; the ghost hand teaches on the scene)
    check(not js("window.__colddome.cine()") and js("document.getElementById('colddome3d-howto').hidden"), "after the film the room is hers at once: no pages in the way")
    js("document.getElementById('btn-colddome-howto').click()"); w.wait(300)
    check(not js("document.getElementById('colddome3d-howto').hidden"), "the How to play opens from its button")
    for i in range(4):
        w.wait(250); w.shot("howto_%d" % (i + 1))
        pg.click("#btn-colddome-howto-next")
    w.wait(500)
    check(js("document.getElementById('colddome3d-howto').hidden") and S()["slit"] == d["slitStart"], "Begin closes it; the slit stands where the Ashes left it", S()["slit"])

    # ---- Part I · the dome: the ghost hand, then a real push
    seen = False
    for _ in range(16):
        w.wait(400)
        if S()["hand"]:
            seen = True; break
    check(seen, "a ghost hand shows the push on the dome")
    w.wait(900); w.shot("dome_ghost_hand")
    # a short push and a release: it runs on, comes to rest away from the north, and Hermes says so
    a = js("window.__colddome.domePoint(%f, 40)" % (S()["slit"] + 4))
    hand.move(a[0], a[1]); hand.down(); w.wait(80)
    check(S()["held"] == "dome" and js("window.__pt") == ("touch" if touch else "mouse"), "a press on the dome takes hold of it (%s)" % js("window.__pt"))
    for i in range(1, 7):
        b = js("window.__colddome.domePoint(%f, 40)" % (S()["slit"] + 4 - 5))
        hand.move(b[0], b[1]); w.wait(70)
    s1 = S(); hand.up(); w.wait(250); s2 = S()
    check(abs(s1["slitVel"]) > 3 and s2["slitMode"] == "free", "it follows the hand with weight, and runs on when she lets go", [s1["slit"], s1["slitVel"], s2["slit"]])
    w.shot("dome_running")
    for _ in range(40):
        if S()["slitMode"] == "rest": break
        w.wait(300)
    s3 = S()
    check(s3["slitMode"] == "rest" and not s3["slitDone"] and js("localStorage.getItem('order_hint_s29-dome_fails')") == "1", "it comes to rest away from the north: one miss, and the dome says where it looks", s3["slit"])
    w.wait(300); w.shot("dome_rest_wrong")
    # the real thing: she takes the dome and brings the slit round to the north, following it with her hand
    for attempt in range(3):
        cur = S()["slit"]
        grab = cur + (10 if cur < 0 else -10)
        a = js("window.__colddome.domePoint(%f, 38)" % grab)
        hand.move(a[0], a[1]); hand.down(); w.wait(80)
        steps = int(abs(cur) / 2.5) + 2
        for i in range(1, steps + 1):
            want = grab - cur * i / steps             # the point she holds must end `cur` degrees further round
            b = js("window.__colddome.domePoint(%f, 38)" % want)
            hand.move(b[0], b[1]); w.wait(80)
            if i == steps // 2: w.shot("dome_turning_%d" % attempt)
        w.wait(1500)                                    # she holds it there: the star is in the slit
        hand.up()
        for _ in range(20):
            if S()["slitDone"]: break
            w.wait(250)
        if S()["slitDone"]: break
    check(S()["slitDone"] and S()["slit"] == 0, "held on the north, the dome settles and Polaris stands in the slit", S()["slit"])
    w.wait(900); w.shot("dome_polaris"); w.wait(1400); w.shot("dome_thread")
    check(Wd()["thread"] > 0.8 and "Polaris" in js("document.getElementById('colddome-dome-feedback').textContent"), "a thread of light comes down to Mirror I", Wd()["thread"])

    # ---- Part II · the mirrors
    for _ in range(40):
        if Wd()["phase"] == "room": break
        w.wait(300)
    w.wait(900)
    check(Wd()["phase"] == "room" and S()["order"] == ["I"] and S()["end"]["type"] == "frost" and S()["frost"]["I"] == 1, "the camera rises over the room; Mirror I has the light, and the rime on its glass holds it", S()["chain"])
    w.shot("room_first_light")
    seen = False
    for _ in range(90):                                   # (shown three times, then once more every quarter of a minute: a slow machine may be between two showings)
        w.wait(400)
        if S()["hand"] and S()["handSays"] == "Touch the glass":
            seen = True; break
    check(seen, "a ghost hand shows the touch on the frosted glass of Mirror I")
    w.shot("frost_ghost_hand")
    c = js("window.__colddome.mirrorAt('I')")
    if touch: hand.click(c[0], c[1])
    else: pg.mouse.click(c[0], c[1])
    w.wait(250); w.shot("frost_melting")
    for _ in range(20):
        if S()["frost"]["I"] == 0: break
        w.wait(150)
    w.wait(500)
    check(S()["frost"]["I"] == 0 and S()["end"]["type"] == "wall", "one touch clears the rime, and Mirror I throws the light back on the wall", S()["chain"])
    seen = False
    for _ in range(90):
        w.wait(400)
        if S()["hand"] and S()["handSays"] == "Turn the mirror":
            seen = True; break
    check(seen, "a ghost hand shows the turn of Mirror I")
    w.wait(1300); w.shot("mirror_ghost_hand")

    def turn(name, to_deg, shot=None, steps=None, hold_ms=0):
        """Her hand: on the glass, out to its rim, then round its axis until the glass looks at `to_deg`."""
        cur = S()["aims"][name]
        delta = norm180(to_deg - cur)
        c = js("window.__colddome.mirrorAt('%s')" % name)
        hand.move(c[0], c[1]); hand.down(); w.wait(70)
        if S()["held"] != "mirror":
            hand.up(); return False
        # the hand goes out along the bearing on which the camera gives it most room: toward the camera (south)
        start = 180
        b = js("window.__colddome.roundMirror('%s', %f, 0.95)" % (name, start)); hand.move(b[0], b[1]); w.wait(70)
        n = steps or max(6, int(abs(delta) / 3))
        for i in range(1, n + 1):
            b = js("window.__colddome.roundMirror('%s', %f, 0.95)" % (name, start + delta * i / n))
            hand.move(b[0], b[1]); w.wait(45)
            if shot and i == n // 2: w.shot(shot)
        w.wait(250 + hold_ms)
        hand.up(); w.wait(500)
        return True

    # she turns Mirror I by hand, slowly: the beam must turn twice as fast as the glass
    f0 = S()["faces"]["I"]; tr0 = js("window.__colddome.trace()")
    check(turn("I", 340, shot="mirror_I_turning"), "a press on Mirror I takes hold of it")
    f1 = S()["faces"]["I"]
    # (the probe's hand moves by whole pixels: on the Mac its circle is about 65 px from the axis, so a pixel is 0.9 of a degree; on the
    # phone about 35 px, so a pixel is over a degree and a half)
    check(abs(norm180(f1 - 340)) < (3.0 if touch else 1.8), "the glass follows her hand round its axis, one for one", [f0, f1])
    beam = js("(() => { const s = window.__colddome.gfx().legs[0].core; const q = new (window.THREE.Vector3)(0,1,0).applyQuaternion(s.quaternion); return Math.atan2(q.x, -q.z) * 180 / Math.PI; })()")
    # light arrives from the north; a glass that looks at bearing f sends it back on the bearing 2f (a mirror gives back twice what it is turned)
    check(abs(norm180(beam - 2 * f1)) < 2.5, "the beam has turned twice what the mirror turned (glass at %.1f, beam at %.1f)" % (f1, beam % 360), [round(beam, 1), round(2 * f1 % 360, 1)])
    check(js("window.__colddome.gestureSeen()"), "her own turn puts the ghost hand to rest")
    w.shot("mirror_I_turned")

    # the trap: Mirror III is the nearest, and its glass is broken
    turn("I", js("window.__colddome.detents('I').filter(x => x.to === 'III')[0].deg"))
    w.wait(700)
    s = S()
    check(s["order"] == ["I", "III"] and s["end"]["type"] == "frost", "sent to Mirror III, the light is held in its rime", s["chain"])
    c = js("window.__colddome.mirrorAt('III')")
    if touch: hand.click(c[0], c[1])
    else: pg.mouse.click(c[0], c[1])
    for _ in range(20):
        if S()["frost"]["III"] == 0: break
        w.wait(150)
    w.wait(900)
    s = S()
    check(s["order"] == ["I", "III"] and s["end"]["type"] == "cracked" and "dull star" in js("document.getElementById('colddome-light-feedback').textContent"), "her hand clears it: the glass is broken, and the light dies there", s["chain"])
    check(js("localStorage.getItem('order_hint_s29-light_fails')") == "1", "and that is one miss")
    w.shot("mirror_III_dead")

    # the checked way, by hand: I to IV, IV to VII, VII to V
    turn("I", d["solution"]["I"], shot="beam_sweeping")
    s = S(); check(s["order"][:2] == ["I", "IV"] and abs(norm180(s["aims"]["I"] - d["solution"]["I"])) < 0.05, "Mirror I caught on Mirror IV (the glass is drawn onto the stand)", [s["aims"]["I"], s["chain"]])
    w.shot("way_I_IV")
    turn("IV", d["solution"]["IV"])
    s = S(); check(s["order"][:3] == ["I", "IV", "VII"], "Mirror IV sends it to Mirror VII", s["chain"])
    turn("VII", d["solution"]["VII"])
    s = S(); check(s["order"] == ["I", "IV", "VII", "V"], "Mirror VII sends it to Mirror V", s["chain"])
    w.shot("way_to_V")
    check(Wd()["lit"] == ["I", "IV", "V", "VII"], "the four mirrors that hold the light glow", Wd()["lit"])

    # the view from above, and a mirror turned in it
    pg.click("#btn-colddome-plan")
    for _ in range(30):                                   # (the eye glides up: wait until it is there, however slow the machine)
        w.wait(300)
        if Wd()["cam"][1] > 89: break
    w.wait(900)
    check(S()["plan"] and Wd()["cam"][1] > 88, "Look from above lays the room out as the page draws it", Wd()["cam"])
    w.shot("plan_view")
    turn("II", 100)
    # (same pixel sizes as above: from above, on the phone, the probe's circle is about 30 px from the axis, so a pixel is nearly two degrees)
    check(abs(norm180(S()["aims"]["II"] - 100)) < (3.0 if touch else 1.5), "a mirror turns under the hand in the view from above too", S()["aims"]["II"])
    pg.click("#btn-colddome-plan"); w.wait(1700)

    # the other trap: Mirror VI sees the shelf, but the glass does not look at it
    js("window.__colddome.aimAt('IV','VI')"); w.wait(300); js("window.__colddome.aimAt('VI','shelf')"); w.wait(900)
    s = S()
    check(s["end"]["type"] == "tube" and s["heat"] == 0 and "another stand" in js("document.getElementById('colddome-light-feedback').textContent"), "from Mirror VI the light only warms the brass of the tube", s["chain"])
    w.shot("tube_from_VI")
    js("window.__colddome.aimAt('IV','VII')"); w.wait(600)

    # the two finds
    for fid, word in (("walnut", "eating here, not burning"), ("lapis", "Lapis lazuli")):
        b = js("(() => { const n = [...document.querySelectorAll('#modal-cold-dome .cd-find')].find(x => x.getAttribute('aria-label').includes('%s')); const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; })()" % ("brazier" if fid == "walnut" else "shelf"))
        check(b[2] >= 44, "the mark of the find is a finger wide", b[2])
        if touch: hand.click(b[0], b[1])
        else: pg.mouse.click(b[0], b[1])
        w.wait(500)
        check(fid in S()["finds"] and word in js("document.getElementById('colddome3d-subtitle').textContent"), "the %s is found, and its line is said" % fid, js("document.getElementById('colddome3d-subtitle').textContent")[:90])
        w.shot("find_" + fid); w.wait(400)

    # the founders' lamp: an advantage from the satchel
    check(not js("document.getElementById('btn-colddome-lamp').hidden"), "with the founders' lamp in the satchel, Hermes can be handed something")
    w.shot("beam_without_lamp")
    js("document.getElementById('btn-colddome-lamp').click()"); w.wait(700)
    check(js("window.RelicUse.isOpen()"), "the tray of the satchel opens")
    w.shot("lamp_tray")
    js("document.querySelector('#relic-tray [data-relic=founders_lamp]').click()"); w.wait(900)
    for _ in range(12):
        if S()["lamp"]: break
        if js("getComputedStyle(document.getElementById('modal-item-relinquished')).display") != "none":
            w.shot("lamp_left_burning"); js("document.getElementById('ir-btn-continue').click()")
        w.wait(700)
    check(S()["lamp"], "the lamp is lit on the floor by the pier", S()["lamp"])
    for _ in range(30):
        if Wd()["lampK"] > 0.8: break
        w.wait(300)
    w.shot("beam_with_lamp")
    check(Wd()["lampK"] > 0.8, "and the dust shows the whole beam", Wd()["lampK"])

    # the last glass: Mirror V, into the burning-glass, and held there
    turn("V", d["solution"]["V"], shot="mirror_V_turning", hold_ms=900)
    s = S()
    check(s["end"]["type"] == "glass" or s["done"], "Mirror V sends the light into the burning-glass", s["chain"])
    w.shot("glass_heating")
    for _ in range(20):
        if S()["done"]: break
        w.wait(200)
    check(S()["done"] and js("localStorage.getItem('order_cold_dome_completed')") == "true", "held for two seconds, the lock ticks and the shelf opens")
    w.wait(1400); w.shot("shelf_opening")
    w.wait(3200); check(js("window.__colddome.cine()"), "the closing film runs"); w.shot("film_4_the_case")
    w.wait(6400); w.shot("film_5_the_lamp")
    for _ in range(40):
        if js("window.__colddome.rewardOpen()"): break
        w.wait(400)
    check(js("window.__colddome.rewardOpen()"), "the reward rises by itself after the film")
    w.wait(5200); w.shot("reward")
    txt = js("document.querySelector('#modal-cold-dome .chasm3d-reward').innerText")
    check("The Shelf Is Open" in txt and "The Chart Case" in txt and "walnut" in txt, "the reward names the case and what the room kept", txt[:120].replace("\n", " | "))
    check(PEAK_WON(js), "the card of the room says it is won")
    # stay in the dome: the room afterwards
    js("(() => { const b = [...document.querySelectorAll('#modal-cold-dome .chasm3d-reward button')].find(x => /Stay/.test(x.textContent)); if (b) b.click(); })()"); w.wait(2500)
    w.shot("afterwards")
    js("window.__colddome.setPlan(true)"); w.wait(1800); w.shot("afterwards_plan")
    js("window.closeColdDomeModal()"); w.wait(600)
    # she comes back another day: the shelf is open, the light rests
    js("window.PEAK_OPENERS[49]()"); w.wait(3000)
    check(S()["done"] and Wd()["door"] == 1 and "watch" in js("document.getElementById('colddome-dispatch-text').textContent"), "coming back, the shelf stands open and Hermes keeps the watch")
    w.shot("revisit")
    errs = [e for e in w.errors if "item_chart_case.jpg" not in e and "the_cold_dome.webp" not in e and "Failed to load resource" not in e]
    lost = [e for e in w.errors if "404" in e]
    print("  errors:", errs or "none", "| art not yet delivered:", sorted(set(e.split("/")[-1] for e in lost if "HTTP" in e)))
    check(not errs, "no page or console errors", errs[:3])
    w.close()


def PEAK_WON(js):
    c = js("window.PEAK_CARDS[49]()")
    return c["state"] == "won"


def keys(p):
    """The second way: the whole room with the keyboard only, with reduced motion off; then once more with reduced motion."""
    for tag, rm in (("keys", False), ("keys_reduced", True)):
        print("\n=== %s ===" % tag)
        w = H.walk(p, os.path.join(OUT, tag), H.peak_state(extra={"order_cold_dome_howto": "seen"} if not rm else {}), PORT, 1440, 900)
        if rm:
            w.ctx.close(); w.ctx = w.b.new_context(viewport={"width": 1440, "height": 900}, service_workers="block", reduced_motion="reduce")
            import walk_common
            w.page = w.ctx.new_page(); pg = w.page
            pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
            pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
            pg.add_init_script(walk_common.SEED % json.dumps(H.peak_state()))
        js = w.js; pg = w.page
        pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500); w.recap()
        S = lambda: js("window.__colddome.state()")
        d = js("window.__colddome.data")
        js("window.PEAK_OPENERS[49]()"); w.wait(1500)
        if rm:
            check(not js("window.__colddome.cine()") and js("document.getElementById('colddome3d-howto').hidden"), "with reduced motion there is no film and no pages: the room at once")
        else:
            check(js("window.__colddome.cine()"), "the film runs"); pg.keyboard.press("Escape"); w.wait(600)
        check(js("document.activeElement && document.activeElement.id") == "colddome3d-stage", "the scene has the focus", js("document.activeElement && document.activeElement.id"))
        # the dome: arrow keys push it; it is heavy, so she pushes and waits
        for i in range(60):
            s = S()
            if s["slitDone"]: break
            if s["slitMode"] in ("rest",) or abs(s["slitVel"]) < 6:
                pg.keyboard.press("ArrowRight" if s["slit"] < 0 else "ArrowLeft")
            w.wait(350)
        check(S()["slitDone"], "the arrow keys bring the slit to the north", S()["slit"])
        w.wait(3200 if not rm else 600); w.shot("dome_done")
        # the mirrors: a digit chooses, the arrows turn; a turn that crosses a place where the beam would rest stops there
        def key_turn(name, digit, to):
            pg.keyboard.press(str(digit)); w.wait(120)
            check(S()["sel"] == name, "key %d chooses Mirror %s" % (digit, name))
            want = js("window.__colddome.detents('%s').filter(x => x.to === '%s')[0].deg" % (name, to))
            for i in range(140):
                cur = S()["aims"][name]
                dl = norm180(want - cur)
                if abs(dl) < 0.05: break
                pg.keyboard.press("ArrowRight" if dl > 0 else "ArrowLeft"); w.wait(40)
            w.wait(500)
            return abs(norm180(S()["aims"][name] - want)) < 0.05
        check(key_turn("I", 1, "IV") and S()["order"][:2] == ["I", "IV"], "the arrows turn Mirror I until its beam stops on Mirror IV", S()["chain"])
        check(key_turn("IV", 4, "VII") and key_turn("VII", 7, "V"), "and so on to Mirror V", S()["chain"])
        a0 = S()["aims"]["II"]; pg.keyboard.press("2"); pg.keyboard.press("Shift+ArrowRight"); w.wait(150)
        check(abs(norm180(S()["aims"]["II"] - a0) - 0.5) < 0.01, "Shift turns a mirror by a hair", S()["aims"]["II"] - a0)
        pg.keyboard.press("p"); w.wait(1200 if not rm else 300); check(S()["plan"], "P looks from above"); w.shot("plan")
        pg.keyboard.press("p"); w.wait(900 if not rm else 300)
        # the marks of the stands are buttons: Tab reaches them, and the arrows turn the one that has the focus
        js("document.querySelectorAll('#modal-cold-dome .cd-mark')[5].focus()"); w.wait(100)
        check(S()["sel"] == "VI", "a stand's numeral takes the focus and chooses its mirror", S()["sel"])
        check(key_turn("V", 5, "shelf"), "the arrows bring Mirror V onto the burning-glass", S()["chain"])
        for _ in range(30):
            if S()["done"]: break
            w.wait(200)
        check(S()["done"], "the glass heats and the shelf opens, without a pointer")
        if rm:
            w.wait(3400); check(js("window.__colddome.rewardOpen()") and not js("window.__colddome.cine()"), "with reduced motion the reward comes without the film")
            w.shot("reward_reduced")
        else:
            w.wait(3000); pg.keyboard.press("Escape"); w.wait(1500)
            check(js("window.__colddome.rewardOpen()"), "Escape skips the closing film and the reward rises")
        st = S()["stats"]
        check(st.get("turns", 0) > 10 and st.get("way") == ["I", "IV", "VII", "V"], "the room keeps how she played", st)
        errs = [e for e in w.errors if "404" not in e and "Failed to load resource" not in e]
        check(not errs, "no page or console errors", errs[:3])
        w.close()


def flat(p):
    """Without WebGL: the room cannot be drawn, and the panel alone must finish it."""
    print("\n=== flat (no WebGL) ===")
    w = H.walk(p, os.path.join(OUT, "flat"), H.peak_state(extra={"order_cold_dome_howto": "seen"}), PORT, 1440, 900)
    w.page.add_init_script("const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/i.test(t) ? null : g.apply(this, arguments); };")
    js = w.js; pg = w.page
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500); w.recap()
    S = lambda: js("window.__colddome.state()")
    js("window.PEAK_OPENERS[49]()"); w.wait(1500)
    check(js("window.__colddome.world().gl") is False and js("document.getElementById('colddome3d-stage').classList.contains('is-flat')"), "no 3D: the stage says so, and no film runs")
    w.shot("flat_part1")
    for i in range(40):
        s = S()
        if s["slitDone"]: break
        if s["slitMode"] == "rest" or abs(s["slitVel"]) < 6: pg.click("#btn-colddome-dome-right" if s["slit"] < 0 else "#btn-colddome-dome-left")
        w.wait(350)
    check(S()["slitDone"], "the two buttons of the panel bring the slit to the north", S()["slit"])
    pg.wait_for_selector("#colddome-picks [data-mirror='I']", state="visible"); w.wait(300)
    def btn_turn(name, to):
        pg.click("#colddome-picks [data-mirror='%s']" % name); w.wait(80)
        want = js("window.__colddome.detents('%s').filter(x => x.to === '%s')[0].deg" % (name, to))
        for i in range(140):
            dl = norm180(want - S()["aims"][name])
            if abs(dl) < 0.05: break
            pg.click("#btn-colddome-turn-right" if dl > 0 else "#btn-colddome-turn-left"); w.wait(30)
        w.wait(450)
    for a, b in (("I", "IV"), ("IV", "VII"), ("VII", "V"), ("V", "shelf")): btn_turn(a, b)
    check("burning-glass" in js("document.getElementById('colddome-chain').textContent") or S()["done"], "the panel writes the way of the light in words", js("document.getElementById('colddome-chain').textContent"))
    w.shot("flat_part2")
    for _ in range(30):
        if S()["done"]: break
        w.wait(200)
    check(S()["done"], "and the panel alone opens the shelf")
    w.wait(3200); check(js("window.__colddome.rewardOpen()"), "the reward comes"); w.shot("flat_reward")
    errs = [e for e in w.errors if "404" not in e and "Failed to load resource" not in e and "WebGL" not in e]
    check(not errs, "no page or console errors (beyond the browser's own word that WebGL is off)", errs[:3])
    w.close()


H.serve(PORT, [])   # the room is in web/index.html since 30 Nov: nothing to patch in
with sync_playwright() as p:
    if WHICH in ("mac", "all"): play(p, "mac", 1440, 900, False)
    if WHICH in ("phone", "all"): play(p, "phone", 390, 844, True)
    if WHICH in ("keys", "all"): keys(p)
    if WHICH in ("flat", "all"): flat(p)
print("\nFAILURES:", fails or "none")
