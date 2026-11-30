def test_orchestra_gesture(browser):
    print("\n31b. Station 23 · the crank of the drum: turned by hand with a circular drag, forward only, at the speed of her hand")
    import math
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_orchestra_cine_intro": "seen", "order_orchestra_howto": "seen",
            "order_field_wire_step": "44", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 40), **WIRE_PASSED,
            "order_journal": json.dumps({"s21": {"at": now_ms - 12 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s22": {"at": now_ms - 4 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    O = "window.__orchestra"
    crank = lambda: js(O + ".crank()")

    def turn(turns, until=None, per_turn_ms=720, steps=24):
        """The mouse goes down on the grip of the wheel and is carried round it (clockwise when turns > 0), like a hand on a crank."""
        c = crank()
        a = math.atan2(c["gripY"] - c["y"], c["gripX"] - c["x"]); r = max(c["r"], 24)
        page.mouse.move(c["x"] + math.cos(a) * r, c["y"] + math.sin(a) * r)
        page.mouse.down(); page.wait_for_timeout(80)
        for i in range(int(abs(turns) * steps)):
            a += math.copysign(2 * math.pi / steps, turns)
            page.mouse.move(c["x"] + math.cos(a) * r, c["y"] + math.sin(a) * r)
            page.wait_for_timeout(per_turn_ms // steps)
            if until and i % 6 == 5 and until():
                break
        mid = crank()
        page.mouse.up(); page.wait_for_timeout(250)
        return mid

    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(4300)   # the curtain of the room parts in three seconds
    c = crank()
    check(bool(c) and c["free"] and c["size"] >= 44 and not c["seen"], "the crank lies on the scene, free, with a target of at least 44 px", str(c)[:200])
    check(bool(c) and c["hint"] and js("!!document.querySelector('#orchestra-crank .orch-crank-ghost')"),
          "the first time, a ghost hand turns the wheel once and an arrow of light stays round it", str(c)[:200])
    check("crank" in js("document.querySelector('#orchestra3d-howto .chasm3d-howto-page[data-page=\"1\"]').textContent"), "the How to play names the crank")
    check(js("document.querySelector('#modal-automaton-orchestra .orchestra-fragment').getAttribute('src')").endswith("item_mirror_fragment_4.jpg"),
          "the fragment at the end is the photograph")

    # backward: the pawl holds, and the drum does not play the answer for her
    mid = turn(-1.2)
    check(mid["held"] and mid["pos"] < 0.02 and not js(O + ".playing()") and get("order_orchestra_heard") is None,
          "turned backward, the wheel does not move and nothing plays", str(mid)[:200])
    check(js("document.querySelectorAll('#orchestra-drum .orch-cell.has-pin.has-rust').length") == 6, "taking the crank drops the old pins into their six rust rings")

    # forward: one turn, one measure; the old song at the speed of her hand
    mid = turn(1.6)
    sc = text("orchestra3d-score")
    check(mid["hand"] and mid["mode"] == "old" and mid["pos"] > 0.9 and "F" in sc, "a turn and a half forward rings the first bell of the old song under her hand", str(mid)[:160] + " | " + sc)
    turn(9, until=lambda: js(O + ".heard()"))
    page.wait_for_timeout(1200)
    check(get("order_orchestra_heard") == "true" and "F · A · C · A · D · E" in text("orchestra-listen-feedback")
          and not js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"),
          "six turns by hand play the old song, write it out and unlock Part II", text("orchestra-listen-feedback"))
    c = crank()
    check(get("order_orchestra_gesture_seen") == "seen" and not c["hint"] and abs(c["pos"]) < 0.02 and not js(O + ".playing()"),
          "the gesture is learnt: the arrow of light is gone and the wheel rests in its notch", str(c)[:200])

    # every pin still in its rust ring: the crank plays the old song again (no miss); let go in the middle and the drum rolls back
    mid = turn(2.4)
    check(mid["hand"] and mid["mode"] == "old" and mid["pos"] > 1.2, "with the old pins the crank plays the old song again", str(mid)[:200])
    page.wait_for_timeout(1000)
    c = crank()
    check(abs(c["pos"] - round(c["pos"])) < 0.03 and c["hand"], "let go in mid-turn, the wheel falls into a notch and the song waits", str(c)[:200])
    for _ in range(30):
        if not js(O + ".playing()"):
            break
        page.wait_for_timeout(300)
    page.wait_for_timeout(2400)
    check(not js(O + ".playing()") and abs(crank()["pos"]) < 0.02 and get("order_hint_s23-score_fails") is None and "let go" in text("orchestra-listen-feedback"),
          "left alone, the drum rolls back to the left rim, and it is not a miss", text("orchestra-listen-feedback"))

    # her own pins: two right notes slide two bolts, the third catches the drum under her hand
    js(O + ".setPin(0, 2)"); js(O + ".setPin(1, 1)"); page.wait_for_timeout(300)
    turn(8, until=lambda: "measure III" in text("orchestra-pin-feedback"))
    page.wait_for_timeout(1500)
    fb = text("orchestra-pin-feedback")
    check("2 bolts slid" in fb and "measure III" in fb and get("order_hint_s23-score_fails") == "1" and get("order_automaton_orchestra_completed") is None,
          "by hand, E and D slide two bolts, then measure III catches the drum: one miss", fb)
    check(abs(crank()["pos"]) < 0.02 and crank()["free"], "after the catch the wheel is back in its notch and free again", str(crank())[:200])

    # the song in the mirror, turned by hand, opens the door
    for m, r in [(2, 5), (3, 0), (4, 5), (5, 3)]:
        js(O + ".setPin(%d, %d)" % (m, r))
    page.wait_for_timeout(300)
    mid = turn(3.4)
    check(js(O + ".bolts()") >= 2, "the bolts slide back one by one as she turns", str(js(O + ".bolts()")))
    turn(9, until=lambda: js(O + ".done()"))
    page.wait_for_timeout(900)
    check(get("order_automaton_orchestra_completed") == "true" and js(O + ".done()"), "the song in the mirror, turned by hand, opens the door of the Orchestra")
    js(O + ".skipCine()"); page.wait_for_timeout(1500)
    for _ in range(20):
        if js(O + ".rewardOpen()"):
            break
        page.wait_for_timeout(300)
    check(js(O + ".rewardOpen()"), "the reward opens after the closing film")
    page.keyboard.press("Escape"); page.wait_for_timeout(1200)

    # the room is won: the crank stays as a toy, and plays both songs
    c = crank()
    check(bool(c) and c["free"] and not js(O + ".rewardOpen()"), "the room is won and the crank is still there to turn", str(c)[:200])
    mid = turn(3.4)
    check(bool(mid["toy"]) and mid["toy"]["dir"] == 1 and mid["toy"]["letters"][:3] == ["E", "D", "A"] and "mirror" in text("orchestra3d-status").lower(),
          "won, turned forward: the song in the mirror", str(mid["toy"]) + " | " + text("orchestra3d-status"))
    page.wait_for_timeout(400)
    mid = turn(-10, until=lambda: (crank()["toy"] or {}).get("letters") == ["F", "A", "C", "A", "D", "E"])
    check(bool(mid["toy"]) and mid["toy"]["dir"] == -1 and mid["toy"]["letters"] == ["F", "A", "C", "A", "D", "E"],
          "won, turned backward: the drum gives the old song back, F A C A D E", str(mid["toy"]))
    check(js(O + ".pins()") == [2, 1, 5, 0, 5, 3] and get("order_hint_s23-score_fails") == "1", "the toy changes nothing: the pins and the count of misses stay")
    ctx.close()
    check(not [e for e in errors if "automaton_orchestra_preview" not in e], "the crank raises no console errors", errors[:3])
