# Station 31 · The Alignment: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, stage_page, stage_wire_seed,
# check, BASE, WEB). Paste it next to test_burnt_chart and call it from main(). It opens the room through PEAK_OPENERS[51]
# (the Field Wire beats and the card on the dome are the lead's to test). The rings, the bob, the pin and the Astrolabe are
# worked with real mouse events; the hook reads where things are on the screen, and shortens the two waits (his sand-glass,
# the bridge memory: this section always plays the room's own stand-in, the memory has a section of its own).
def test_alignment(browser):
    print("\nNN. Station 31 · The Alignment: three rings true at one moment, against the hand of the man in the mask")
    src = open(os.path.join(WEB, "hub/js/stations/s31-alignment.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s31-alignment.css"), encoding="utf-8").read()
    banned = ("ballet", "theatre", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber", "pope" + "-e", "pope" + "_e", "azi" + "muth")
    check(not [b for b in banned if b in (src + css).lower()], "the room names no city, no gift, no date of the last month, and never the masked man")
    check("window.BridgeMemory.play({ onDone: done })" in src and "order_alignment_memory" in src, "the room hands over to the bridge memory, and marks it seen")

    A = "window.__alignment"
    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true",
            "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"}
    # the door: shut while the watch after Station 30 runs
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_50=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[51]") == "function" and js("typeof window.PEAK_CARDS[51]") == "function", "Station 31 registers its door and its card on node 51")
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(51) > 0")
    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(700)
    check((not watch) or (js("getComputedStyle(document.getElementById('modal-alignment')).display") == "none" and js("window.PEAK_CARDS[51]().state") == "shut"), "while the watch runs the terrace stair stays shut")
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_50=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js(A + ".state()")
    world = lambda: js(A + ".world()")
    at = lambda: js(A + ".at()")
    ring = lambda i: st()["rings"][i]
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    ang = lambda a: (a + 180) % 360 - 180
    pt = lambda i, b: js("([i, b]) => window.__alignment.ringPoint(i, b)", [i, b])
    def until(expr, secs=20):
        for _ in range(int(secs * 4)):
            if js(expr):
                return True
            page.wait_for_timeout(250)
        return False

    def turn_to(i, want, release=True):   # a real drag along the ring's own arc
        for attempt in range(4):
            d = ang(want - ring(i)["asked"])
            if abs(d) < 0.5:
                break
            b0 = 70 + attempt * 7; n = max(6, int(abs(d) / 2.5)); p = pt(i, b0)
            page.mouse.move(p[0], p[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
            for k in range(1, n + 1):
                q = pt(i, b0 + d * k / n); page.mouse.move(q[0], q[1]); page.wait_for_timeout(22)
            page.wait_for_timeout(700)
            if not release and abs(ang(want - ring(i)["asked"])) < 0.5:
                return True
            page.mouse.up(); page.wait_for_timeout(450)
        return abs(ang(want - ring(i)["asked"])) < 0.5

    def drag(a, b, steps=14):
        page.mouse.move(a[0], a[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(26)
        page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(350)

    def press_bob(crossing):
        for _ in range(480):
            s = st()
            if s["plumb"] != "swing":
                return False
            a = at()
            if s["inWindow"] == crossing and (crossing or abs(a["bob"][0] - a["centre"][0]) > 30):
                page.mouse.click(a["bob"][0], a["bob"][1]); page.wait_for_timeout(250); return True
            page.wait_for_timeout(25)
        return False

    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(4300)   # the brass iris of the frame covers the first three seconds
    s, w3 = st(), world()
    check(js("getComputedStyle(document.getElementById('modal-alignment')).display") != "none" and w3.get("gl") and s["phase"] == "plumb" and w3["masked"] and w3["maskOnFace"],
          "the terrace opens in 3D: the hook is empty and the man in the mask stands across the pedestal", str(w3)[:160])
    b = js(A + ".bearings")
    check(b["stage"] == 354 and b["sand"] == 41 and [r["want"] for r in s["rings"]] == [None, 354, 41], "the two bearings are those of the page and of the mended chart")
    said = js("document.getElementById('modal-alignment').textContent")   # the later steps of the panel are folded away until reached
    check("Set it first, or every bearing lies" in said and "354° North" in said and "its bearing is written on the mended chart" in said and "41" not in said, "the panel carries the three printed lines, and does not give the outer bearing")
    # before the plumb line a ring turns, but its number lies
    turn_to(2, 300)
    r1 = js("document.getElementById('alignment-readout').textContent"); page.wait_for_timeout(700); r2 = js("document.getElementById('alignment-readout').textContent")
    check("≈" in r1 and r1 != r2 and "plumb line first" in text("alignment-plumb-feedback") and get("order_hint_s31-plumb_fails") == "1", "before the plumb line the read-out drifts, and the page's line is said", r1 + " / " + r2)
    # the hook → the satchel → the bob; a miss; then still
    page.mouse.click(*at()["hook"]); page.wait_for_timeout(600)
    page.click("#relic-tray .rt-item[data-relic='brass_plumb_bob']"); page.wait_for_timeout(1600)
    check(st()["plumb"] == "swing", "a press on the empty hook asks the satchel, and the plumb-bob is hung")
    check(press_bob(False) and st()["misses"] == 1 and st()["window"] > 0.3 and st()["plumb"] == "swing", "a press at the end of the swing misses: nothing lost, a wider centre")
    page.wait_for_timeout(500)
    check(press_bob(True) and st()["plumb"] == "still" and st()["phase"] == "rings" and get("order_alignment_plumb") == "still", "a press as it crosses the centre stills it: the inner ring is level")
    # the dial, and the gesture: the middle ring dragged round to its bearing
    page.mouse.click(*at()["rings"][1]["seat"]); page.wait_for_timeout(600)
    page.click("#relic-tray .rt-item[data-relic='meridian_dial']"); page.wait_for_timeout(1300)
    check(st()["dial"], "a press on the empty seat of the middle ring asks the satchel, and the Meridian Dial goes in")
    ok = turn_to(1, 354, release=False); held = ring(1)
    page.mouse.up(); page.wait_for_timeout(700)
    check(ok and held["held"] and held["lit"] and ring(1)["lit"] and js(A + ".gestureSeen()") and world()["needle"] in (0, 360), "dragged round its centre to 354° the middle ring clicks true under the hand: mark and needle agree", str(held))
    # his hand (the sand-glass shortened): one slow move of the ring she set, never the inner one
    c0 = st()["clock"]; js(A + ".setClock(1.2)")
    check(0 < c0 <= 25 and until(A + ".state().hisHand", 6) and st()["hisRing"] == "middle", "when his sand-glass runs out his hand moves the ring she had set true", str(st())[:200])
    check(until("!" + A + ".state().hisHand", 8) and st()["moves"] == 1 and not ring(1)["lit"] and ring(0)["lit"], "one move; the middle ring is off its mark, the inner ring is not touched")
    check(until(A + ".state().pinOut", 6), "Aurelia lays the iron pin on the stone"); page.wait_for_timeout(2600)
    a = at(); drag(a["pin"], a["rings"][1]["pinHole"])
    check(st()["pin"] == "" and "will not bite" in text("alignment-rings-feedback"), "the pin will not bite on a ring that is off its mark")
    check(turn_to(1, 354) and ring(1)["lit"], "the middle ring is set again: nothing was lost")
    js("window.BridgeMemory = null")   # this section plays the room's own stand-in
    a = at(); drag(a["pin"], a["rings"][1]["pinHole"])
    s = st()
    check(s["pin"] == "middle" and s["phase"] == "memory" and get("order_alignment_pin") == "middle" and get("order_alignment_first_pin") == "middle", "dragged onto the true middle ring the pin goes in, and the rock trembles", str(s)[:200])
    check(until("!!document.querySelector('.alignment-memory.is-on')", 10), "the memory: the stand-in fades to white while the bridge memory is not handed over")
    page.wait_for_timeout(1200); page.click(".alignment-memory-back", force=True); page.wait_for_timeout(600)
    check(st()["memory"] and get("order_alignment_memory") == "seen" and st()["phase"] == "rings", "the memory is marked seen; the terrace again")
    check(until(A + ".state().discs", 8) and until(A + ".world().openings > 0.05", 8), "Aurelia lays her bronze disc over his in the outer ring")
    check(until(A + ".state().lastDone", 14) and st()["moves"] == 2 and ring(1)["lit"] and ring(1)["pinned"], "he moves the last free ring once; the pinned ring was not touched")
    before = ring(1)["asked"]; drag(pt(1, 70), pt(1, 110))
    check(ring(1)["asked"] == before, "the pinned ring does not turn under the hand")
    check(turn_to(2, 41), "the outer ring is carried to 41°")
    check(until(A + ".state().phase !== 'rings'", 6) and until(A + ".cine()", 6), "all three true at one moment: the film of the three lines")
    js(A + ".skipCine()"); page.wait_for_timeout(900)
    wd = world()
    check(st()["phase"] == "lift" and wd["linesK"] == 1 and wd["ruleK"] == 1 and min(wd["beams"]) > 0.5 and wd["upK"] > 0.9, "three lines of light, the rule points down, his hands are lifted away", str(wd)[:200])
    c = at()["centre"]; page.mouse.move(c[0], c[1]); page.mouse.down(); page.wait_for_timeout(100)
    for k in range(1, 11):
        page.mouse.move(c[0], c[1] - 26 * k); page.wait_for_timeout(30)
    done = until(A + ".state().done", 6); page.mouse.up()
    check(done and get("order_alignment_completed") == "true", "drawn upward and held, the Astrolabe is hers")
    page.wait_for_timeout(1200); js(A + ".skipCine()")
    check(until(A + ".rewardOpen()", 8), "the reward opens")
    rw = js("(document.querySelector('.alignment-reward') || {innerText: ''}).innerText")
    check("The Astrolabe" in rw and "The Mask of Ash" in rw and "middle ring" in rw and js("window.EclipseGlyphCard.has('O') && window.EclipseGlyphCard.has('T')"), "the reward: the Astrolabe, the Mask of Ash, glyphs O and T, how she held the rings", rw[:200])
    wd = world()
    check(wd["maskOnStone"] and not wd["maskOnFace"] and not wd["astro"] and js("window.PEAK_CARDS[51]().state") == "won", "the mask lies on the empty pedestal, and the card of the room is won", str(wd)[:160])
    bad = [e for e in errors if "status of 404" not in e and "item_astrolabe" not in e and "item_ash_mask" not in e and "the-burnt-chart.webp" not in e]
    check(not bad, "no page or console errors on the terrace", "; ".join(bad)[:300])
    ctx.close()

    # without the clock, with reduced motion, with nothing in the satchel: the same room by the hook's own ways
    lent = {"order_relics_spent": json.dumps(["brass_plumb_bob", "meridian_dial", "aurelia_iron_pin", "twin_disc"]), "order_alignment_noclock": "true", "order_alignment_cine_intro": ""}
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base, **lent, "order_peak_won_at_50": str(old)}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js(A + ".state()")
    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(1500)
    check(not js(A + ".cine()") and st()["noclock"], "with reduced motion no film plays; the sand-glass is laid down")
    js("window.BridgeMemory = null")
    page.click("#btn-alignment-plumb"); page.wait_for_timeout(500)
    check(st()["plumb"] == "swing" and "order_alignment_lent" and js("localStorage.getItem('order_alignment_lent')") == "brass_plumb_bob", "with no plumb-bob in the satchel Hermes lends his own: never a gate")
    js(A + ".still(true)"); js(A + ".seatDial(true)"); js(A + ".setRing(1, 354)"); page.wait_for_timeout(700)
    for _ in range(40):
        if st()["hisHand"]:
            break
        page.wait_for_timeout(250)
    check(st()["hisRing"] == "outer", "without the clock he answers a ring set true by moving the other free ring", str(st())[:160])
    js(A + ".endHisMove()"); page.wait_for_timeout(2200)
    check(st()["pinOut"] and js(A + ".setRing(2, 41)") and js(A + ".pinTo('outer')"), "pinning the outer ring at 41° works too")
    for _ in range(30):
        if js("!!document.querySelector('.alignment-memory')"):
            break
        page.wait_for_timeout(250)
    page.click(".alignment-memory-back", force=True); page.wait_for_timeout(1500)
    for _ in range(60):
        if st()["lastDone"]:
            break
        js(A + ".endHisMove()"); page.wait_for_timeout(250)
    js(A + ".setRing(1, 354)"); page.wait_for_timeout(2600)
    check(st()["phase"] == "lift" and not js(A + ".cine()") and js(A + ".world().linesK") == 1, "all three true: the three lines are simply there, with no film", str(st())[:160])
    js(A + ".lift(1)")
    for _ in range(30):
        if st()["done"]:
            break
        page.wait_for_timeout(250)
    check(st()["done"] and js("localStorage.getItem('order_alignment_first_pin')") == "outer", "and the room still ends with the Astrolabe lifted")
    ctx.close()
