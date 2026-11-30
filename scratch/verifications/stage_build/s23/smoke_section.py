def test_automaton_orchestra(browser):
    print("\n31. Station 23 · The Automaton Orchestra, from the pause to the song in the mirror, Fragment IV and Pope-E's second note")
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_orchestra_cine_intro": "seen", "order_orchestra_howto": "seen",
            "order_field_wire_step": "44", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 40), **WIRE_PASSED,
            "order_journal": json.dumps({"s21": {"at": now_ms - 9 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s22": {"at": now_ms - 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-automaton-orchestra')).display") != "none"
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    O = "window.__orchestra"

    def wait_drum():
        for _ in range(60):
            if not js(O + ".playing()"):
                return
            page.wait_for_timeout(250)

    # 1 hour into the 3-hour pause after the Whispering Gallery: the door stays shut
    check(js("typeof window.STAGE_OPENERS[43]") == "function" and js("typeof window.STAGE_CARDS[43]") == "function", "Station 23 registers its opener and its card on node 43")
    check(js("EclipseSheetSeals.SEALS[43]") is None, "the page “The Automaton Orchestra” carries no seal, so its room needs none")
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(500)
    check(not modal_open(), "during the pause the music room stays shut")

    # the pause is over
    js("localStorage.setItem('order_journal', JSON.stringify({s21: {at: %d, fails: 0, notes: 0}, s22: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 12 * 3600 * 1000, now_ms - 4 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1200)
    check(modal_open(), "after the pause the music room opens")
    w3 = js(O + ".world()")
    check(w3.get("gl") and w3.get("players") == 3 and w3.get("hermes") and w3.get("aurelia") and w3.get("door") == 0,
          "a 3D music room with three clockwork players, Hermes, Aurelia and a shut door", str(w3)[:160])
    check(js(O + ".pins()") == [3, 5, 0, 5, 1, 2] and js("document.querySelectorAll('#orchestra-drum .orch-cell.has-pin').length") == 0
          and js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"),
          "the raiders emptied the drum: no pin shows, the old song (F A C A D E) waits in its rust rings, and Part II is locked")
    check(js(O + ".setPin(0, 2)") is False and js(O + ".pins()")[0] == 3, "no pin moves before the old song is heard")
    check(js("document.querySelectorAll('#orchestra-drum .orch-cell').length") == 36
          and js("document.querySelectorAll('#orchestra-drum .orch-cell.has-rust').length") == 6, "the drum, unrolled: 36 holes and 6 rust rings")

    # Part I: the old song
    page.click("#btn-orchestra-listen"); page.wait_for_timeout(300); wait_drum()
    check(get("order_orchestra_heard") == "true" and "F · A · C · A · D · E" in text("orchestra-listen-feedback")
          and not js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"),
          "the old song plays, is written out, and unlocks Part II", text("orchestra-listen-feedback"))
    check(js(O + ".bolts()") == 0 and get("order_automaton_orchestra_completed") is None, "the old song moves no bolt")
    check(js("document.querySelectorAll('#orchestra-drum .orch-cell.has-pin.has-rust').length") == 6, "the old pins stand back in their six rust rings")

    # a pin moved by a click on the 3D drum
    pt = js("(() => { const h = %s.holeAt(0, 2); return %s.screenOf(h[0], h[1], h[2]); })()" % (O, O))
    page.mouse.click(pt[0], pt[1]); page.wait_for_timeout(500)
    check(js(O + ".pins()")[0] == 2 and json.loads(get("order_orchestra_pins"))[0] == 2, "a click on a hole of the 3D drum moves the pin of measure I onto E", str(js(O + ".pins()")))

    # the old song played as the gate's song: nothing moves
    js(O + ".reset()"); page.wait_for_timeout(200)
    page.click("#btn-orchestra-play"); page.wait_for_timeout(300); wait_drum()
    check("not one bolt stirred" in text("orchestra-pin-feedback").lower() and get("order_hint_s23-score_fails") == "1",
          "the old song as it stands opens nothing and counts as a miss", text("orchestra-pin-feedback"))

    # two right notes, then a wrong one: two bolts slide, then drop back
    js(O + ".setPin(0, 2)"); js(O + ".setPin(1, 1)")
    page.click("#btn-orchestra-play"); page.wait_for_timeout(300); wait_drum()
    fb = text("orchestra-pin-feedback")
    check("2 bolts slid" in fb and "measure III" in fb and get("order_automaton_orchestra_completed") is None and get("order_hint_s23-score_fails") == "2",
          "E and D slide two bolts, then measure III catches the drum", fb)

    # the rest on the panel grid, with the keyboard
    for m, r in [(2, 5), (3, 0), (4, 5), (5, 3)]:
        js("document.querySelector('#orchestra-drum .orch-cell[data-m=\"%d\"][data-r=\"%d\"]').focus()" % (m, r))
        page.keyboard.press("Enter")
    check(js(O + ".pins()") == [2, 1, 5, 0, 5, 3], "the grid and the keyboard set the reflection, E D A C A F", str(js(O + ".pins()")))
    page.click("#btn-orchestra-play"); page.wait_for_timeout(300); wait_drum()
    page.wait_for_timeout(600)
    check(get("order_automaton_orchestra_completed") == "true" and js(O + ".done()"), "the song in the mirror opens the door of the Orchestra")
    js(O + ".skipCine()"); page.wait_for_timeout(1500)
    for _ in range(20):
        if js(O + ".rewardOpen()"):
            break
        page.wait_for_timeout(300)
    check(js(O + ".rewardOpen()"), "the reward opens after the closing film")
    rw = js("document.querySelector('.orchestra-reward') ? document.querySelector('.orchestra-reward').innerText : ''")
    check("Fragment IV" in rw and "You were never only the seeker." in rw and "Lutenist" in rw,
          "the reward shows Fragment IV, the Lutenist's Key and Pope-E's note", rw[:160])
    check(get("order_glyph_u") is not None or js("!window.EclipseGlyphCard"), "glyph U is granted with the reward (or the glyph module is absent)")
    page.wait_for_timeout(600)
    w3 = js(O + ".world()")
    check(w3.get("door", 0) > 0.95 and w3.get("note"), "the door stands open and the note lies in the drum", str(w3)[:160])

    # back in the room: the reflection stays pinned
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the room")
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1000)
    check(modal_open() and js(O + ".pins()") == [2, 1, 5, 0, 5, 3] and js(O + ".setPin(0, 0)") is False, "revisited, the drum keeps the reflection and cannot be changed")
    ctx.close()
    check(not [e for e in errors if "automaton_orchestra_preview" not in e], "the Automaton Orchestra raises no console errors", errors[:3])
