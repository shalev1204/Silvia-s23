# Station 26 · The Hall of Mirrors, the gesture of the room (lift the candle): a section for scripts/audit/web_smoke.py, written with its
# helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_hall_of_mirrors and call
# it from main(). Everything here is done with the real mouse and keyboard; the hook is only read (and used to walk two paces).
def test_hall_of_mirrors_gesture(browser):
    print("\nNN. Station 26 · The Hall of Mirrors, the candle: press and hold beside Hermes and he lifts it that way")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_active_map_path": "stage", "order_sheet_seal_45": "true",
            "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen", "order_mirrors_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    M = "window.__mirrors"
    look = lambda: js(M + ".look()")
    paces = lambda: js(M + ".paces()")
    pos = lambda: js(M + ".pos()")
    STEP = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
    floor = lambda x, y: js("([x, y]) => { const b = %s.bayWorld(x, y); return %s.screenOf(b[0], 0, b[1]); }" % (M, M), [x, y])

    def beside(d):
        """The screen point of the floor of the bay next to Hermes in direction d."""
        p = pos()
        return floor(p[0] + STEP[d][0], p[1] + STEP[d][1])

    def wait_for(cond, limit=12000, step=100):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(step); t += step
        return bool(js(cond))

    def hold(d, cond, limit=12000):
        """Press on the bay beside Hermes in direction d, hold until the room says cond, read the look, let go and wait until the candle is down."""
        pt = beside(d)
        page.mouse.move(pt[0], pt[1]); page.mouse.down()
        ok = wait_for(cond, limit)
        seen = look()
        page.mouse.up()
        wait_for(M + ".look().lift === 0 && " + M + ".look().d === null", 6000)
        return ok, seen

    def tap(d):
        pt = beside(d)
        page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(60); page.mouse.up()

    js("window.STAGE_OPENERS[46]()"); page.wait_for_timeout(1500)
    check(js("typeof %s.look" % M) == "function" and js(M + ".world().gl") and pos() == [-1, 2], "the hall opens in 3D at the West gate, and the room can say where the candle is")
    how = js("document.getElementById('mirrors3d-howto').innerText")
    check("press and hold" in js("document.querySelector('#mirrors3d-howto .mirrors-howto-look').textContent") and "Sheet" not in how, "the How to play has its one line about lifting the candle")

    # the ghost hand: once the curtain has parted it shows the motion on the scene, and Hermes lifts his candle with it
    check(get("order_hall_of_mirrors_gesture_seen") is None and wait_for(M + ".look().ghost && " + M + ".look().by === 'ghost' && " + M + ".look().lift > 0.9", 15000),
          "first visit: a ghost hand presses beside Hermes and he lifts his candle that way", str(look()))
    check(get("order_hall_of_mirrors_gesture_seen") is None, "the ghost hand's turn does not count as hers")

    # at the gate: the way east is open (the light runs on), and the wall to the north is stone (nothing answers)
    ok, lk = hold("E", M + ".look().by === 'hand' && " + M + ".look().run > 1.5")
    check(ok and lk["kind"] == "open" and lk["answer"] == 0 and lk["lift"] > 0.9 and not lk["ghost"], "she presses and holds east of him: the ghost hand goes, the candle lifts, the light runs on down the open way", str(lk))
    check(get("order_hall_of_mirrors_gesture_seen") == "seen" and paces() == 0 and pos() == [-1, 2], "it is marked as learnt, and it cost no pace")
    ok, lk = hold("N", M + ".look().held > 0.9")
    check(ok and lk["kind"] == "stone" and lk["answer"] == 0 and lk["run"] == 0 and lk["lift"] > 0.9, "toward stone the candle shows nothing: no second flame, no light running on", str(lk))
    check(look()["d"] is None and look()["lift"] == 0, "letting go lowers the candle")

    # two paces in: glass to the south answers slowly with a second flame; it is not a bump
    route = js(M + ".route")
    js("r => { %s.step(r[0]); %s.step(r[1]); %s.settle(); }" % (M, M, M), route); page.wait_for_timeout(900)
    glass = next((d for d in "SNEW" if js(M + ".kindOf('%s')" % d) == "glass"), None)
    way = route[2]
    check(glass is not None and js(M + ".kindOf('%s')" % way) == "open", "by the second bay there is glass on one side and the true way on another", str([glass, way]))
    pt = beside(glass)
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(450)
    early = look()
    ok = wait_for(M + ".look().answer >= 1", 8000)
    full = look()
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(early["kind"] == "glass" and early["answer"] < 1 and ok and full["by"] == "hand" and js(M + ".world().gl"),
          "toward glass a second flame answers, slowly", "after 0.45 s: %s · then: %s" % (early["answer"], full["answer"]))
    check(paces() == 2 and get("order_hall_of_mirrors_bumps") is None and get("order_hint_s26-west_fails") is None,
          "lifting the candle is not a bump: no pace, no glass touched, no slip on the hint ladder")
    check(js(M + ".showGhost('%s')" % glass) is None and not look()["ghost"], "the ghost hand does not come back once she has done it herself")

    # the candle follows the hand: press on Hermes, drag out toward the glass (it rises with the drag), sweep round to the open way
    here = js("(() => { const p = %s.pos(), b = %s.bayWorld(p[0], p[1]); return %s.screenOf(b[0], 0, b[1]); })()" % (M, M, M))
    a, b = beside(glass), beside(way)
    page.mouse.move(here[0], here[1]); page.mouse.down()
    page.mouse.move(a[0], a[1], steps=10)
    ok = wait_for(M + ".look().answer > 0.5", 8000)
    page.mouse.move(b[0], b[1], steps=10)
    ok2 = wait_for(M + ".look().d === '%s' && %s.look().run > 1" % (way, M), 8000)
    lk = look()
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(ok and ok2 and lk["answer"] < 0.5 and lk["kind"] == "open" and paces() == 2, "a drag from Hermes lifts it too, and it turns with her hand from the glass to the open way", str(lk))

    # the old ways are whole: a tap is a pace, a tap on glass is a bump, the arrows walk; Shift with an arrow is the look from the keyboard
    tap(glass); page.wait_for_timeout(900)
    check(paces() == 2 and get("order_hall_of_mirrors_bumps") == "1" and get("order_hint_s26-west_fails") == "1", "a tap on the glass is still a bump (one slip)")
    tap(way); page.wait_for_timeout(900)
    check(paces() == 3 and pos() == js(M + ".routeBays")[3], "a tap on the ring of the open way is still a pace", str(pos()))
    page.keyboard.down("Shift"); page.keyboard.down("ArrowUp")
    ok = wait_for(M + ".look().by === 'key' && " + M + ".look().lift > 0.9", 6000)
    page.keyboard.up("ArrowUp"); page.keyboard.up("Shift")
    wait_for(M + ".look().d === null", 6000)
    check(ok and paces() == 3, "Shift with an arrow lifts the candle from the keyboard, and takes no step")
    page.keyboard.press("ArrowUp"); page.wait_for_timeout(900)
    check(paces() == 4 and pos() == js(M + ".routeBays")[4], "an arrow alone is still a pace", str(pos()))
    b = page.locator("#mirrors3d-pad .is-e").bounding_box()
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down()
    ok = wait_for(M + ".look().by === 'pad' && " + M + ".look().lift > 0.9", 6000)
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(ok and paces() == 4 and b["width"] >= 44 and b["height"] >= 44, "a pad button held is the look, and no step (the buttons are 44 px or more)")
    check(not errors, "the candle of Station 26 runs without errors", "; ".join(errors[:5]))
    ctx.close()
