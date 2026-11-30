def test_cold_dome(browser):
    print("\nNN. Station 29 · The Cold Dome, from the dark dome to Polaris in the slit, the thread carried from glass to glass, and the chart case")
    now_ms = int(time.time() * 1000)
    stage_won = {k: "true" for k in ("order_oracle_horizon_completed", "order_masks_gate_completed", "order_masks_gate_awake", "order_masks_march_bypassed",
                                     "order_camera_obscura_completed", "order_whispering_gallery_completed", "order_automaton_orchestra_completed",
                                     "order_fly_tower_completed", "order_shadow_theatre_completed", "order_hall_of_mirrors_completed",
                                     "order_kaleidoscope_lantern_completed", "order_sheet_seal_41", "order_sheet_seal_45", "order_sheet_seal_49")}
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **stage_won, "order_masks_carved": "3", "order_active_map_path": "stage",
            "order_field_wire_step": "68", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 64), **WIRE_PASSED,
            "order_journal": json.dumps({"s28": {"at": now_ms - 30 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-cold-dome')).display") != "none"
    text = lambda i: js("document.getElementById('%s').textContent" % i)
    D = "window.__colddome"
    S = lambda: js(D + ".state()")
    norm180 = lambda a: ((a + 180) % 360) - 180

    # the room is there, and its door is shut until the mirror of Tower III is whole
    check(js("typeof window.PEAK_OPENERS[49]") == "function" and js("typeof window.PEAK_CARDS[49]") == "function", "Station 29 registers its opener and its card on node 49")
    check(js("window.PEAK_CARDS[49]().state") == "shut", "before the mirror of Tower III is whole, the card of the Cold Dome says it is shut")
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(500)
    check(not modal_open(), "and its door stays shut")
    js("localStorage.setItem('order_mirror_stage_completed', 'true')")
    check(js("window.PEAK_CARDS[49]().state") == "open", "with Station 28 won (and the watch over, and the seal of the page read) the card says it is open")

    # the numbers of the room are the numbers of the printed page (scratch/verifications/tower_build/tower_data.json)
    d = js(D + ".data")
    check(d["mirrors"]["I"] == [0, 8.2] and d["mirrors"]["VII"] == [-2.6, -2.9] and d["shelf"] == [8.4, -5.2] and d["cracked"] == "III" and d["tube"] == "V",
          "seven stands, the shelf and the broken mirror stand where the page draws them")
    check(d["links"] == {"I": ["III", "IV"], "II": ["III", "IV", "VII"], "III": ["I", "II", "V", "VI"], "IV": ["I", "II", "VI", "VII"], "V": ["III", "VII"],
                         "VI": ["III", "IV", "VII"], "VII": ["II", "IV", "V", "VI"]} and d["seesShelf"] == ["V", "VI"], "the sight lines are those of the design: V and VI see the shelf", str(d["links"]))
    check({k: round(v, 1) for k, v in d["solution"].items()} == {"I": 280.8, "IV": 32.8, "VII": 182.6, "V": 16.3}, "the checked way I, IV, VII, V asks the turns the design computed", str(d["solution"]))

    # the film (skipped), the How to play, the dark dome
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(1500)
    check(modal_open() and js(D + ".cine()") and js(D + ".world().outside") is True, "the room opens on its film, outside the tower at dusk")
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(not js(D + ".cine()") and not js("document.getElementById('colddome3d-howto').hidden") and get("order_cold_dome_cine_intro") == "seen", "Escape skips it, and the How to play comes")
    for _ in range(4):
        page.click("#btn-colddome-howto-next"); page.wait_for_timeout(120)
    check(js("document.getElementById('colddome3d-howto').hidden") and get("order_cold_dome_howto") == "seen", "its four pages end on Begin")
    w3 = js(D + ".world()")
    s = S()
    check(w3.get("gl") and w3.get("phase") == "dome" and s["slit"] == -42 and not s["slitDone"] and s["order"] == [] and w3.get("thread") == 0,
          "a 3D room seen from inside: the slit to the north-west, no star, no light", str(w3)[:160])
    check(s["faces"] == d["start"] and js("getComputedStyle(document.getElementById('colddome-light-step')).display") == "none", "every mirror is turned to the wall, and Part II waits")

    # Part I · the dome, with the mouse: a short push runs on and comes to rest away from the north (one miss)
    def dome_drag(by, hold_ms):
        cur = S()["slit"]; grab = cur + (10 if by > 0 else -10)
        a = js(D + ".domePoint(%f, 38)" % grab)
        page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(80)
        held = S()["held"]
        n = max(3, int(abs(by) / 2.5))
        for i in range(1, n + 1):
            b = js(D + ".domePoint(%f, 38)" % (grab + by * i / n))
            page.mouse.move(b[0], b[1]); page.wait_for_timeout(70)
        page.wait_for_timeout(hold_ms); page.mouse.up()
        return held
    check(dome_drag(-12, 0) == "dome", "a press on the dome takes hold of it")
    page.wait_for_timeout(200)
    check(S()["slitMode"] == "free" and abs(S()["slitVel"]) > 1, "let go, it runs on: the dome has weight", str(S()["slitVel"]))
    for _ in range(40):
        if S()["slitMode"] == "rest": break
        page.wait_for_timeout(300)
    check(not S()["slitDone"] and get("order_hint_s29-dome_fails") == "1" and "not the north" in text("colddome-dome-feedback"), "it comes to rest away from the north: one miss, and the room says where the slit looks", text("colddome-dome-feedback"))
    # brought round to the north and held there, it settles: Polaris, and the thread
    for _ in range(3):
        if S()["slitDone"]: break
        dome_drag(-S()["slit"], 1500)
        for _ in range(20):
            if S()["slitDone"]: break
            page.wait_for_timeout(250)
    check(S()["slitDone"] and S()["slit"] == 0 and get("order_cold_dome_slit") == "true", "brought to the north and held, the dome settles and the slit is home", str(S()["slit"]))
    page.wait_for_timeout(1500)
    check(js(D + ".world().thread") > 0.8 and "Polaris" in text("colddome-dome-feedback") and "Mirror I" in text("colddome-dispatch-text"), "Polaris stands in the slit and her thread comes down to Mirror I")
    page.wait_for_timeout(3200)
    s = S()
    check(js(D + ".world().phase") == "room" and s["order"] == ["I"] and s["end"]["type"] == "wall" and js("getComputedStyle(document.getElementById('colddome-light-step')).display") != "none",
          "the camera rises over the room and Part II opens: Mirror I throws the light back on the wall", s["chain"])

    # Part II · the room's own gesture: a hand on the glass turns it, and the beam turns twice as fast
    def turn(name, to_deg):
        cur = S()["aims"][name]; delta = norm180(to_deg - cur)
        c = js(D + ".mirrorAt('%s')" % name)
        page.mouse.move(c[0], c[1]); page.mouse.down(); page.wait_for_timeout(70)
        held = S()["held"]
        b = js(D + ".roundMirror('%s', 180, 0.95)" % name); page.mouse.move(b[0], b[1]); page.wait_for_timeout(70)
        n = max(6, int(abs(delta) / 3))
        for i in range(1, n + 1):
            b = js(D + ".roundMirror('%s', %f, 0.95)" % (name, 180 + delta * i / n))
            page.mouse.move(b[0], b[1]); page.wait_for_timeout(45)
        page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(500)
        return held
    # (the mouse of the test moves by whole pixels, about 0.9 of a degree each at this distance from the axis)
    check(turn("I", 340) == "mirror" and abs(norm180(S()["faces"]["I"] - 340)) < 2.0, "a press on Mirror I takes hold of it, and its glass follows the hand round its axis", str(S()["faces"]["I"]))
    beam = js("(() => { const s = " + D + ".gfx().legs[0].core, q = new THREE.Vector3(0, 1, 0).applyQuaternion(s.quaternion); return Math.atan2(q.x, -q.z) * 180 / Math.PI; })()")
    check(abs(norm180(beam - 2 * S()["faces"]["I"])) < 2.5, "the beam has turned twice what the mirror turned", "%s vs %s" % (beam, 2 * S()["faces"]["I"]))
    check(js(D + ".gestureSeen()") and get("order_cold_dome_gesture_seen") == "true", "her own turn puts the ghost hand to rest")
    # the trap: the nearest mirror is the broken one
    turn("I", js(D + ".detents('I').filter(x => x.to === 'III')[0].deg"))
    s = S()
    check(s["order"] == ["I", "III"] and s["end"]["type"] == "cracked" and "dull star" in text("colddome-light-feedback") and get("order_hint_s29-light_fails") == "1",
          "sent to Mirror III, the light dies in the broken glass: one miss", s["chain"])
    # the checked way: Mirror I by hand (it is drawn onto the stand), the next two by the hook
    turn("I", d["solution"]["I"])
    s = S()
    check(s["order"][:2] == ["I", "IV"] and abs(norm180(s["aims"]["I"] - d["solution"]["I"])) < 0.05, "Mirror I is caught on Mirror IV, exactly", "%s %s" % (s["aims"]["I"], s["chain"]))
    check(js(D + ".aimAt('IV', 'VII')") and js(D + ".aimAt('VII', 'V')"), "Mirror IV sees Mirror VII, and Mirror VII sees Mirror V")
    page.wait_for_timeout(500)
    s = S()
    check(s["order"] == ["I", "IV", "VII", "V"] and s["end"]["type"] == "back", "the light crosses the room to Mirror V, which still shows it its brass back", s["chain"])
    check(js(D + ".world().lit") == ["I", "IV", "V", "VII"] and js("document.querySelectorAll('#modal-cold-dome .cd-mark.is-lit').length") == 4, "the four mirrors that hold the light glow, and so do their numerals")
    # the keyboard, the second way: 5 chooses Mirror V, an arrow turns it by two degrees, Shift by a hair
    page.focus("#colddome3d-stage"); page.keyboard.press("5"); a0 = S()["aims"]["V"]
    page.keyboard.press("ArrowLeft"); page.wait_for_timeout(120); a1 = S()["aims"]["V"]
    page.keyboard.press("Shift+ArrowRight"); page.wait_for_timeout(120)
    check(S()["sel"] == "V" and abs(norm180(a1 - a0) + 2) < 0.01 and abs(norm180(S()["aims"]["V"] - a1) - 0.5) < 0.01, "key 5 chooses Mirror V; the arrows turn it, Shift by a hair")
    # the view from above
    page.click("#btn-colddome-plan"); page.wait_for_timeout(1500)
    check(S()["plan"] and js(D + ".world().cam")[1] > 88, "Look from above lays the room out as the page draws it")
    page.keyboard.press("p"); page.wait_for_timeout(1200)
    check(not S()["plan"], "and P brings the eye back into the room")
    # the other trap: Mirror VI sees the shelf, but the burning-glass does not look at it
    js(D + ".aimAt('IV', 'VI')"); js(D + ".aimAt('VI', 'shelf')"); page.wait_for_timeout(900)
    s = S()
    check(s["end"]["type"] == "tube" and s["heat"] == 0 and "another stand" in text("colddome-light-feedback") and get("order_hint_s29-light_fails") == "2",
          "from Mirror VI the light only warms the brass of the tube: a second miss, and nothing heats", s["chain"])
    js(D + ".aimAt('IV', 'VII')"); page.wait_for_timeout(400)
    # the two finds
    for word, fid, said in (("brazier", "walnut", "eating here, not burning"), ("shelf", "lapis", "Lapis lazuli")):
        js("[...document.querySelectorAll('#modal-cold-dome .cd-find')].find(x => x.getAttribute('aria-label').includes('%s')).click()" % word)
        page.wait_for_timeout(200)
        check(fid in S()["finds"] and said in text("colddome3d-subtitle"), "the %s is found and its line is said" % fid, text("colddome3d-subtitle")[:80])
    check(json.loads(get("order_cold_dome_finds")) == ["walnut", "lapis"], "the finds are kept")
    check(js("document.getElementById('btn-colddome-lamp').hidden"), "without the founders' lamp in the satchel nothing is asked for: the lamp is an advantage, never a door")

    # the last glass: Mirror V into the burning-glass, held for two seconds
    turn("V", d["solution"]["V"])
    check(S()["end"]["type"] == "glass" or S()["done"], "Mirror V sends the light into the burning-glass", S()["chain"])
    for _ in range(30):
        if S()["done"]: break
        page.wait_for_timeout(200)
    check(S()["done"] and get("order_cold_dome_completed") == "true" and "lock ticks" in text("colddome-light-feedback"), "held there, the glass heats, the lock ticks and the shelf opens")
    check("chart case" in text("colddome-dispatch-text") and js("getComputedStyle(document.getElementById('colddome-victory')).display") != "none", "Hermes names the chart case, and the panel shows the end")
    page.wait_for_timeout(3000)
    check(js(D + ".cine()"), "the closing film runs: the case, then the lamp on the terrace stair")
    page.keyboard.press("Escape"); page.wait_for_timeout(1500)
    check(js(D + ".rewardOpen()"), "skipped, it gives way to the reward")
    rw = js("document.querySelector('#modal-cold-dome .chasm3d-reward').innerText")
    check("The Shelf Is Open" in rw and "The Chart Case" in rw and "terrace stair" in rw.lower() and "walnut" in rw, "the reward names the case, what the room kept, and the lamp up the stair", rw[:120])
    st = S()["stats"]
    check(st.get("way") == ["I", "IV", "VII", "V"] and st.get("deaths") == 1 and st.get("turns", 0) >= 4, "and it keeps how she played: the way of the light, one death in Mirror III, her turns", str(st))
    if js("!!(window.EclipseGlyphCard && window.EclipseGlyphCard.letters.indexOf('A') >= 0)"):
        check(js("window.EclipseGlyphCard.has('A')"), "the glyph A is hers")
    check(js("window.PEAK_CARDS[49]().state") == "won", "the card of the Cold Dome says it is won")
    # she comes back: the shelf stands open and the mirrors rest as she left them
    js("window.closeColdDomeModal()"); page.wait_for_timeout(500)
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(1500)
    s = S()
    check(modal_open() and s["done"] and js(D + ".world().door") == 1 and abs(norm180(s["faces"]["V"] - d["solution"]["V"])) < 0.2 and "watch" in text("colddome-dispatch-text"),
          "coming back, the shelf stands open, the mirrors rest as she left them, and Hermes keeps the watch")
    # (the photograph of the case and the printed page arrive later: until then the room asks for them once and does without)
    real = [e for e in errors if "item_chart_case.jpg" not in e and "the_cold_dome.webp" not in e and "Failed to load resource" not in e]
    check(not real, "no page or console errors in the Cold Dome", "; ".join(real[:3]))
    ctx.close()
