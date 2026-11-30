def test_gallery_gesture(browser):
    print("\nStation 22 · the listening horn: she slides it over the floor, the rings tighten and brighten near the pin, and it never finds the pin for her")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_stage_pause_skipped_42": "true", "order_sheet_seal_42": "true",
            "order_field_wire_step": "42", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 38), **WIRE_PASSED,
            "order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    world = lambda: js("window.__gallery.world()")
    pos = lambda: js("window.__gallery.pos()")
    at = lambda x, y: js("window.__gallery.screenOf(%f, 0, %f)" % (x * 1.15, -y * 1.15))   # a point of the floor, in varas, on the screen

    def until(ok, secs):
        for _ in range(int(secs * 4)):
            if ok():
                return True
            page.wait_for_timeout(250)
        return False

    js("window.selectStageStation(42)"); page.wait_for_timeout(1500)
    w0 = world()
    check(js("getComputedStyle(document.getElementById('modal-whispering-gallery')).display") != "none" and w0.get("gl") and w0.get("horn") == [0, -3.5]
          and w0.get("ring") == [0, 0] and not w0.get("held") and not w0.get("chip") and get("order_whispering_gallery_gesture_seen") is None,
          "the hall opens with the horn at Hermes's ear by the door: no ring of light, no chip, the gesture not yet taught", w0)
    check(until(lambda: world().get("hand"), 25), "the first time a ghost hand shows the slide on the scene")
    line = js("(n => n ? n.innerText : '')(document.querySelector('#gallery3d-howto .gallery3d-howto-horn'))")
    check("brass ear-horn" in line and "rings of light" in line and js("document.querySelectorAll('#gallery3d-howto .gallery3d-howto-horn').length") == 1,
          "the How to play has its one line about the horn", line)

    # a press on the horn that does not move takes hold of it and does nothing else
    h = js("window.__gallery.hornAt()")
    cur = [h[0], h[1] - 4]
    page.mouse.move(cur[0], cur[1]); page.wait_for_timeout(150)
    check(js("document.getElementById('gallery3d-canvas').classList.contains('is-grab')"), "over the horn the pointer becomes a hand")
    page.mouse.down(); page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(250)
    check(pos() == [0, -3.5] and get("order_hint_s22-focus_fails") is None and get("order_whispering_gallery_gesture_seen") is None,
          "a press on the horn alone walks nowhere, listens to nothing and does not count as the gesture", pos())

    def slide(x, y, steps=12):   # the hand, with the real mouse, to a place of the floor (varas)
        t = at(x, y)
        for i in range(1, steps + 1):
            page.mouse.move(cur[0] + (t[0] - cur[0]) * i / steps, cur[1] + (t[1] - 4 - cur[1]) * i / steps); page.wait_for_timeout(30)
        cur[0], cur[1] = t[0], t[1] - 4

    def horn_at(x, y, tol=0.12):
        return until(lambda: (lambda hp: abs(hp[0] - x) <= tol and abs(hp[1] - y) <= tol)(world()["horn"]), 6)

    # she takes it and slides it to the middle of the hall: it stays under her hand, and the ghost hand never comes back
    page.mouse.move(cur[0], cur[1]); page.mouse.down(); page.wait_for_timeout(80)
    slide(0, -1.5, 16); slide(0, 0, 16)
    came = horn_at(0, 0)
    w1 = world(); hs = js("window.__gallery.hornAt()")
    check(came and w1["held"] and abs(hs[0] - cur[0]) <= 12 and abs(hs[1] - 4 - cur[1]) <= 12 and pos() == [0, 0],
          "dragged with the real mouse, the horn follows the hand to the middle of the hall, and Hermes's half-vara follows the horn", (w1["horn"], hs, cur))
    check(get("order_whispering_gallery_gesture_seen") == "true" and not w1["hand"] and w1["ring"] == [0, 0],
          "she has slid it herself: the ghost hand is gone for good, and in the middle no ring shows")

    # toward the west: nothing until within a vara of the pin; then the rings tighten and brighten, and slacken again past it
    seen = {}
    for x in (-1.8, -2.3, -2.7, -3.0, -3.5):
        slide(x, 0); horn_at(x, 0, 0.08); page.wait_for_timeout(200)
        seen[x] = (world()["ring"], js("window.__gallery.liveClarity()"))
    r = {x: v[0] for x, v in seen.items()}
    check(r[-1.8] == [0, 0] and seen[-1.8][1] == 0, "more than a vara from the pin the horn hears nothing and shows nothing", seen[-1.8])
    check(r[-2.3][0] > r[-2.7][0] > r[-3.0][0] > 0 and 0 < r[-2.3][1] < r[-2.7][1] < r[-3.0][1] and r[-3.0][1] > 0.9,
          "nearer the pin the rings of light are tighter and brighter", r)
    check(r[-3.5][0] > r[-3.0][0] and r[-3.5][1] < r[-3.0][1], "past the pin they slacken and fade again", (r[-3.0], r[-3.5]))
    check(not js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") is None and world()["plate"] is False,
          "the horn passed over the pin and nothing marked it: no plate, no bells, the search still on")

    # she lets go by the pin: the horn drops into its half-vara, and only then the chip to listen stands by it
    slide(-3.1, 0.1, 8); horn_at(-3.1, 0.1, 0.08)
    check(not world()["chip"], "while she holds the horn there is no chip")
    page.mouse.up()
    rested = until(lambda: world()["horn"] == [-3, 0] and world()["chip"], 8)
    check(rested and pos() == [-3, 0] and js("!document.getElementById('btn-gallery-horn-listen').hidden")
          and js("document.getElementById('btn-gallery-horn-listen').getBoundingClientRect().height") >= 44,
          "let go, the horn drops into the nearest half-vara and a chip to listen (44 px tall) stands by it", (world()["horn"], pos()))
    check(not js("window.__gallery.atFocus()"), "resting on the pin is still not finding it: she decides")
    page.click("#btn-gallery-horn-listen"); page.wait_for_timeout(400)
    w2 = world()
    check(js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") == "true" and w2["plate"] is True and not w2["chip"]
          and get("order_hint_s22-focus_fails") is None,
          "she listens there: the west pin, the plate under his boots, and the chip leaves with the search", w2)
    check(not errors, "no JS errors with the listening horn", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # without sound, and with reduced motion: the same gesture by the rings alone, the horn at once under the hand and no run-on when she lets go
    ctx, page, errors2 = new_page(browser, {**seed, "order_ambience_muted": "true"}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.selectStageStation(42)"); page.wait_for_timeout(1500)
    check("rings of light round the horn" in js("document.getElementById('gallery-sound').innerText"), "with the speaker off the panel points at the rings of light")
    h = js("window.__gallery.hornAt()")
    cur = [h[0], h[1] - 4]
    page.mouse.move(cur[0], cur[1]); page.mouse.down(); page.wait_for_timeout(80)
    slide(0, 0, 16); slide(-2.2, 0, 10); page.wait_for_timeout(300)
    far = world()["ring"]
    slide(-2.9, 0.1, 8); page.wait_for_timeout(300)
    near_ring = world()["ring"]; hp = world()["horn"]
    page.mouse.up(); page.wait_for_timeout(300)
    check(0 < far[1] < near_ring[1] and far[0] > near_ring[0] and abs(hp[0] + 2.9) <= 0.08 and world()["horn"] == [-3, 0],
          "muted and with reduced motion: the rings still tighten and brighten, and the horn stops in its half-vara", (far, near_ring, hp, world()["horn"]))
    check(not errors2, "no JS errors on the silent path", "; ".join(sorted(set(errors2))[:3]))
    ctx.close()
