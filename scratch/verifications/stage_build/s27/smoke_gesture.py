# Station 27 · The Kaleidoscope Lantern, the gesture of the room (look through the lantern): a section for scripts/audit/web_smoke.py,
# written with its helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to
# test_kaleidoscope_lantern_key and call it from main(). Everything is done with the real mouse and keyboard; the hook is only read
# (state, and where the heart of the rose and its petals are on the page).
def test_kaleidoscope_lantern_gesture(browser):
    print("\nNN. Station 27 · The Kaleidoscope Lantern, the eye-piece: a twist of the hand turns the ring, a drag on a petal turns its prism")
    import math
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true", "order_active_map_path": "stage",
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_kaleidoscope_lantern_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    L = "window.__lantern"
    st = lambda: js(L + ".state()")
    eye = lambda: js(L + ".eye()")

    def wait_for(cond, limit=15000, step=150):
        t = 0
        while t < limit and not cond():
            page.wait_for_timeout(step); t += step
        return bool(cond())

    def arc(frac, a0, a1, hold=False):
        """The mouse, pressed, along an arc round the heart of the rose: frac of its radius, from a0 to a1 degrees (0 is up, clockwise).
        It rests before it lets go, so that no flick carries the ring on."""
        cx, cy = js(L + ".eyeXY(0, 0)")
        x0, y0 = js(L + ".eyeXY(%f, %f)" % (frac, a0))
        r = math.hypot(x0 - cx, y0 - cy)
        n = max(8, int(abs(a1 - a0) / 2.5))
        page.mouse.move(x0, y0); page.mouse.down()
        for k in range(1, n + 1):
            a = math.radians(a0 + (a1 - a0) * k / n - 90)
            page.mouse.move(cx + math.cos(a) * r, cy + math.sin(a) * r); page.wait_for_timeout(14)
        if not hold:
            page.wait_for_timeout(220); page.mouse.up()

    def click(sel):
        b = page.locator(sel).bounding_box()
        page.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        return b

    js("window.STAGE_OPENERS[47]()")
    check(wait_for(lambda: js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none" and js("!!document.getElementById('btn-lantern-eye')")),
          "the gallery opens with a way to look through the lantern")
    page.wait_for_timeout(3600)   # the curtain of the Stage Path covers the room for its first three seconds
    check(js("document.querySelector('img.lantern-fragment').getAttribute('src')") == "./assets/items/item_mirror_fragment_8.jpg", "the fragment at the end is its photograph")
    check("Look through the lantern" in js("document.querySelector('#lantern3d-howto .chasm3d-howto-page[data-page=\"0\"]').textContent"), "the How to play has its line about the eye-piece")
    b = page.locator("#btn-lantern-eye").bounding_box()
    check(b["height"] >= 44 and js("document.getElementById('btn-lantern-eye').classList.contains('is-call')") and not eye()["open"],
          "the button is 44 px tall and calls her the first time; the room opens on the gallery, as before", str(b))

    # Part I: the pin holds the ring; a twist rocks it
    click("#btn-lantern-eye")
    check(wait_for(lambda: eye()["open"]) and eye()["lesson"] == "rock" and js("document.querySelector('.lantern-eye-cap').classList.contains('is-on')"),
          "a click puts her eye to the glass, and the ghost hand shows the twist", str(eye()))
    page.wait_for_timeout(600)
    arc(0.6, 40, 62)
    check(wait_for(lambda: st()["rocks"] == 1) and get("order_kaleidoscope_lantern_gesture_seen") == "true" and eye()["lesson"] == "",
          "a twist to the right rocks the ring once; the ghost hand goes for good", str(st()))
    arc(0.6, 62, 40, hold=True)
    r2 = st()["rocks"]
    cx, cy = js(L + ".eyeXY(0, 0)")
    for dg in range(40, 63, 2):
        x, y = js(L + ".eyeXY(0.6, %d)" % dg); page.mouse.move(x, y); page.wait_for_timeout(14)
    page.wait_for_timeout(200); page.mouse.up()
    check(r2 == 2 and wait_for(lambda: st()["loose"]) and eye()["act"] == "lift", "without letting go, back to the left and to the right again: the pin stands loose, and the heart of the rose offers to lift it", str((r2, st(), eye())))
    b = click(".lantern-eye-act")
    check(b["width"] >= 56 and b["height"] >= 56 and wait_for(lambda: st()["pin"] and not st()["whirl"]) and st()["ring"] == 5, "the heart (56 px at least) lifts the pin; the drum whirls to the south-west", str(st()))

    # Part II: the glass turns with the hand, one arch for every 45 degrees
    page.wait_for_timeout(700)
    arc(0.7, 100, 145, hold=True)
    held = eye()
    page.wait_for_timeout(220); page.mouse.up()
    check(held["drag"] == "ring" and wait_for(lambda: st()["ring"] == 6), "a twist of 45 degrees turns the ring one arch, under the hand", str((held, st())))
    arc(0.7, 150, 105)
    check(wait_for(lambda: st()["ring"] == 5) and eye()["act"] == "rest", "and 45 degrees back turns it back", str(st()))
    click(".lantern-eye-act"); page.wait_for_timeout(400)
    check(not st()["north"] and get("order_hint_s27-angle_fails") == "1", "the heart lets the light rest: an arch with a star stays dark, and it counts as a miss")
    arc(0.7, 60, 195)
    check(wait_for(lambda: st()["ring"] == 0), "a twist of 135 degrees brings the light to the lily", str(st()))
    page.wait_for_timeout(500)
    click(".lantern-eye-act")
    check(wait_for(lambda: st()["north"]) and get("order_kaleidoscope_lantern_north") == "true" and wait_for(lambda: eye()["lesson"] == "petal"),
          "the heart lets the light rest on the north arch: the ring locks, and the ghost hand shows a petal", str(eye()))

    # Part III: every prism by one of its petals. A prism o notches off the band needs the clockwise half of a petal turned back by 12 degrees a notch
    page.wait_for_timeout(1200)
    arc(0.2, 20, 80)
    check(st()["prisms"] == [0, 5, 1, 6, 4] and st()["ring"] == 0, "a twist on the bare glass turns nothing now: the ring is locked", str(st()))
    for i in (4, 0, 2, 3, 1):
        o = st()["prisms"][i] - 3
        lp = js(L + ".eyePetal(%d, 2, 1)" % i)
        arc(lp["frac"], lp["deg"], lp["deg"] - o * 12)
        check(wait_for(lambda: st()["prisms"][i] == 3, 6000), "a drag on a petal of ring %s turns its prism %d notches, onto the band" % ("I II III IV V".split()[i], abs(o)), str(st()))
    check(st()["aligned"] and get("order_kaleidoscope_lantern_gesture_petal_seen") == "true" and json.loads(get("order_kaleidoscope_lantern_prisms")) == [3, 3, 3, 3, 3],
          "five prisms true: the rose is closed, and it is saved")
    check(wait_for(lambda: eye()["calm"] > 0.95) and eye()["lesson"] == "", "the glass comes to rest", str(eye()))
    check(not st()["done"] and get("order_kaleidoscope_lantern_completed") is None and "five letters burn" in js("document.getElementById('lantern-word-feedback').innerText"),
          "the closed rose does not open the door or say the word: the dial shows its letters, and the word is hers to speak")

    # she steps back when she likes, and the old way finishes the room
    page.keyboard.press("Escape")
    check(wait_for(lambda: not eye()["open"]) and js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none", "Escape steps back to the gallery; the room stays open")
    page.wait_for_timeout(500)
    click("#btn-lantern-eye")
    check(wait_for(lambda: eye()["open"]), "the button puts her eye to the glass again")
    page.fill("#lantern-word-input", "north"); page.click("#btn-lantern-speak")
    check(wait_for(lambda: st()["done"]) and get("order_kaleidoscope_lantern_completed") == "true", "NORTH, typed in the panel, opens the door")
    check(wait_for(lambda: not eye()["open"], 6000), "and she is back in the gallery for the drawer and the door")
    ctx.close()
    check(not [e for e in errors if "kaleidoscope_lantern_preview" not in e], "the eye-piece of the Kaleidoscope Lantern raises no console errors", errors[:3])
