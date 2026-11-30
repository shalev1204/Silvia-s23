def test_kaleidoscope_lantern(browser):
    print("\n35. Station 27 · The Kaleidoscope Lantern, from the pause to the word of the light, Fragment VIII and Pope-E's third note")
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_sheet_seal_45": "true", "order_hall_of_mirrors_completed": "true",
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_kaleidoscope_lantern_howto": "seen",
            "order_field_wire_step": "60", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 56), **WIRE_PASSED,
            "order_journal": json.dumps({"s25": {"at": now_ms - 9 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s26": {"at": now_ms - 2 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none"
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    L = "window.__lantern"

    # 2 hours into the 6-hour pause after the Hall of Mirrors: the door stays shut
    check(js("typeof window.STAGE_OPENERS[47]") == "function" and js("typeof window.STAGE_CARDS[47]") == "function", "Station 27 registers its opener and its card on node 47")
    check(js("EclipseSheetSeals.SEALS[47]") is None, "the page “The Kaleidoscope Lantern” carries no seal, so its room needs none")
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(500)
    check(not modal_open(), "during the pause the gallery of the lantern stays shut")

    # the pause is over
    js("localStorage.setItem('order_journal', JSON.stringify({s25: {at: %d, fails: 0, notes: 0}, s26: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 20 * 3600 * 1000, now_ms - 7 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1200)
    check(modal_open(), "after the pause the gallery opens")
    w3 = js(L + ".world()")
    check(w3.get("gl") and w3.get("hermes") and w3.get("aurelia") and w3.get("door") == 0 and w3.get("pinUp") == 0,
          "a 3D gallery with the lantern, Hermes, Aurelia, a shut door and the pin in the gears", str(w3)[:160])
    s = js(L + ".state()")
    check(not s["pin"] and s["ring"] == 2 and js("document.getElementById('lantern-angle-step').classList.contains('is-locked')")
          and js("document.getElementById('lantern-word-step').classList.contains('is-locked')"), "the ring is jammed on the east arch and Parts II and III wait", str(s))

    # Part I: pushing the same way twice wedges the pin; three alternating rocks free it
    page.click("#btn-lantern-rock-left"); page.click("#btn-lantern-rock-left")
    check(js(L + ".state()")["rocks"] == 0 and get("order_hint_s27-pin_fails") == "1" and "bites harder" in text("lantern-pin-feedback"),
          "the same way twice bites harder and counts as a miss", text("lantern-pin-feedback"))
    page.click("#btn-lantern-lift")
    check(not js(L + ".state()")["pin"] and get("order_hint_s27-pin_fails") == "2", "a wedged pin will not lift")
    for b in ("left", "right", "left"):
        page.click("#btn-lantern-rock-" + b); page.wait_for_timeout(120)
    check(js(L + ".state()")["loose"], "left, right, left: the pin stands loose")
    page.click("#btn-lantern-lift"); page.wait_for_timeout(300)
    s = js(L + ".state()")
    check(s["pin"] and get("order_kaleidoscope_lantern_pin") == "true" and s["ring"] == 5 and s["prisms"] == [0, 5, 1, 6, 4],
          "the pin is out, the drum whirls to the south-west, the prisms scatter", str(s))
    page.wait_for_timeout(3000)
    check(not js(L + ".state()")["whirl"] and not js("document.getElementById('lantern-angle-step').classList.contains('is-locked')"), "the whirl settles and Part II opens")

    # Part II: a star arch and the cross stay dark; the lily is north
    page.click("#btn-lantern-rest")
    check("star" in text("lantern-angle-feedback") and get("order_hint_s27-angle_fails") == "1", "an arch with a star stays dark", text("lantern-angle-feedback"))
    js(L + ".setRing(2)"); page.wait_for_timeout(900)
    page.click("#btn-lantern-rest")
    check(js(L + ".state()")["ring"] == 2 and "cross" in text("lantern-angle-feedback"), "the arch of the cross stays dark", text("lantern-angle-feedback"))
    check(js("window.RelicUse.offer('surveyor_compass')").get("used"), "the Surveyor's Compass is used here: it points at the lily")
    page.click("#btn-lantern-turn-left"); page.click("#btn-lantern-turn-left"); page.wait_for_timeout(200)
    check(js(L + ".state()")["ring"] == 0, "two turns left bring the light to the lily")
    page.click("#btn-lantern-rest"); page.wait_for_timeout(300)
    check(get("order_kaleidoscope_lantern_north") == "true" and not js("document.getElementById('lantern-word-step').classList.contains('is-locked')"),
          "the light rests on the north arch and Part III opens")

    # Part III: the prisms, a wrong word, the spectacles, NORTH
    for i, n in ((0, 3), (1, -2), (2, 2), (3, -3), (4, -1)):
        for _ in range(abs(n)):
            js(L + ".turnPrism(%d, %d)" % (i, 1 if n > 0 else -1))
    check(js(L + ".state()")["aligned"] and "five letters burn" in text("lantern-word-feedback"), "five rays on the golden band light five letters", text("lantern-word-feedback"))
    check(json.loads(get("order_kaleidoscope_lantern_prisms")) == [3, 3, 3, 3, 3], "the prisms are saved")
    page.fill("#lantern-word-input", "south"); page.click("#btn-lantern-speak")
    check(get("order_kaleidoscope_lantern_completed") is None and get("order_hint_s27-word_fails") == "1", "a wrong word is refused")
    js(L + ".lookTwice()")
    check(get("order_kaleidoscope_lantern_answer") == "seen" and "ANSWER" in text("lantern-word-feedback"), "the Servant's Spectacles show the second word, ANSWER (D-24)")
    page.fill("#lantern-word-input", "answer"); page.click("#btn-lantern-speak")
    check(get("order_kaleidoscope_lantern_completed") is None, "ANSWER does not open the door: it is for the Vault")
    page.fill("#lantern-word-input", "North"); page.click("#btn-lantern-speak"); page.wait_for_timeout(600)
    check(get("order_kaleidoscope_lantern_completed") == "true" and js(L + ".state()")["done"], "NORTH opens the door to the northern terrace")
    check(get("order_glyph_m") is not None or js("!window.EclipseGlyphCard"), "glyph M is granted (or the glyph module is absent)")
    check("note3" in (get("order_ashes_clues") or "") or js("!window.EclipseNotebook"), "Pope-E's third note is in the notebook")
    js(L + ".skipCine()"); page.wait_for_timeout(1500)
    for _ in range(20):
        if js(L + ".rewardOpen()"):
            break
        page.wait_for_timeout(300)
    check(js(L + ".rewardOpen()"), "the reward opens")
    rw = js("document.querySelector('.lantern-reward') ? document.querySelector('.lantern-reward').innerText : ''")
    check("Fragment VIII" in rw and "The last door does not need me. Walk." in rw and "Iron Pin" in rw and "ANSWER" in rw,
          "the reward shows Fragment VIII, the iron pin, Pope-E's note and the second word", rw[:160])
    page.wait_for_timeout(600)
    check(js(L + ".world()").get("door", 0) > 0.95, "the door to the terrace stands open")

    # back in the room: everything stays set
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the room")
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1000)
    s = js(L + ".state()")
    check(modal_open() and s["done"] and s["ring"] == 0 and s["aligned"], "revisited, the lantern stays on the northern angle with its word")
    js(L + ".turnRing(1)"); js(L + ".turnPrism(0, 1)")
    check(js(L + ".state()")["ring"] == 0 and js(L + ".state()")["prisms"][0] == 3, "a won lantern cannot be turned again")
    ctx.close()
    check(not [e for e in errors if "kaleidoscope_lantern_preview" not in e], "the Kaleidoscope Lantern raises no console errors", errors[:3])


def test_kaleidoscope_lantern_key(browser):
    print("\n35b. Station 27 · the Lutenist's Key frees the gear train at once")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_automaton_orchestra_completed": "true",
            "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true", "order_hall_of_mirrors_completed": "true",
            "order_stage_pause_skipped_47": "true", "order_inventory_relics": json.dumps(["lutenist_key"]),
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_howto": "seen", **WIRE_PASSED}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1200)
    check(js("getComputedStyle(document.getElementById('btn-lantern-key')).display") != "none", "with the Lutenist's Key in the satchel, the panel offers it")
    page.click("#btn-lantern-key"); page.wait_for_timeout(400)
    page.click(".rt-item[data-relic='lutenist_key']")
    for _ in range(30):  # the satchel plays its spend before the gears turn
        page.wait_for_timeout(300)
        s = js("window.__lantern.state()")
        if s["pin"] and not s["whirl"]:
            break
    check(s["pin"] and s["prisms"] == [3, 4, 3, 2, 3] and get("order_kaleidoscope_lantern_key_used") == "true"
          and "lutenist_key" in js("window.RelicUse.spent()"), "the key frees the pin at once, keeps three prisms on the band, and stays in the lantern", str(s))
    ctx.close()
    # item_lutenist_key: the satchel picture of S23's key, until its relic entry lands in hub-core
    known = [e for e in errors if e.startswith("HTTP 404") and ("item_lutenist_key" in e or "kaleidoscope_lantern_preview" in e)]
    rest = [e for e in errors if e not in known]
    echoes = [e for e in rest if "404 (File not found)" in e][:len(known)]  # the browser's own line for each known 404
    check(not [e for e in rest if e not in echoes], "the Lutenist's Key path raises no console errors", errors[:3])
