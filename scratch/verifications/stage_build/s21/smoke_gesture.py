def test_camera_gesture(browser):
    print("\nStation 21 · turn the lens: she takes hold of the brass lens under the picture and the city turns with her hand")
    import math
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true", "order_sheet_seal_41": "true",
            "order_field_wire_step": "38", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 34),
            "order_journal": json.dumps({"s20": {"at": now_ms - 30 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    lens = lambda: js("window.__camera.lens()")
    angle = lambda: js("window.__camera.angle()")

    def wait_for(ok, secs):
        for _ in range(int(secs * 4)):
            if ok():
                return True
            page.wait_for_timeout(250)
        return False

    js("window.STAGE_OPENERS[41]()")
    taught = wait_for(lambda: lens()["shown"] and lens()["teaching"], 12)   # (the curtain of the Stage Tower covers the room for 3 seconds)
    page.wait_for_timeout(900)
    L, pic = lens(), js("window.__camera.world().rect")
    check(taught and angle() == 180 and L["seat"] == 180 and L["rect"][2] >= 88 and L["rect"][1] >= pic[1] + pic[3]
          and abs(L["rect"][0] + L["rect"][2] / 2 - (pic[0] + pic[2] / 2)) <= 12 and get("order_camera_gesture_seen") is None
          and js("(t => getComputedStyle(t).opacity === '1' ? t.innerText : '')(document.querySelector('.camera3d-lens-tip'))").upper() == "TURN THE LENS",
          "the brass lens stands under the picture, at least 88 px wide, with an arrow of light and a short label the first time", (L, pic))
    check("brass lens" in js("document.querySelector('#camera3d-howto .chasm3d-howto-page[data-page=\"1\"]').innerText"), "the How to play has one line about the lens")

    cx, cy, R = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2, L["rect"][2] * 0.36
    at = lambda deg: (cx + R * math.sin(math.radians(deg)), cy - R * math.cos(math.radians(deg)))

    def turn(a0, a1, step=3, pause=12):   # the real mouse, pressed on the ring at a0 and carried round to a1 (degrees, clockwise from the top)
        page.mouse.move(*at(a0)); page.mouse.down(); page.wait_for_timeout(40)
        n = max(1, int(abs(a1 - a0) / step))
        for i in range(1, n + 1):
            page.mouse.move(*at(a0 + (a1 - a0) * i / n)); page.wait_for_timeout(pause)

    # a click is not a turn
    page.mouse.click(*at(90)); page.wait_for_timeout(150)
    check(angle() == 180 and get("order_camera_gesture_seen") is None, "a click on the lens turns nothing")

    # a quarter circle of the hand, held: a quarter turn of the picture, 1:1
    turn(180, 270); page.wait_for_timeout(250)
    a, L = angle(), lens()
    turned = lambda sel: float(js("s => (/rotate\\(([-0-9.]+)/.exec(document.querySelector(s).getAttribute('transform')) || [0, 'NaN'])[1]", sel))
    spin, ring = turned("#camera-turn"), turned(".camera-lens-turn")
    check(abs(a - 270) <= 1.5 and L["held"] and abs(spin - a) < 0.02 and abs(ring - a) < 0.02 and not js("window.__camera.sharp()")
          and abs(js("window.__camera.world().lens") + math.radians(a)) < 0.05,
          "a quarter circle of the hand turns the ring, the picture on the wall and the lens of the 3D room by the same quarter, 1:1", (a, L, spin, ring))
    check(get("order_camera_gesture_seen") == "true" and not L["teaching"] and js("getComputedStyle(document.querySelector('.camera3d-lens-tip')).opacity") != "1"
          and js("document.querySelector('.camera3d-beam').classList.contains('is-turning')"),
          "she has done it herself: the lesson goes away, and the shaft of light stands out while the ring moves", L)
    page.mouse.up(); page.wait_for_timeout(500)
    check(abs(angle() - a) < 1 and not lens()["coasting"], "let go at rest, away from a notch: it stays where she left it", angle())

    # on towards the mark, let go ten degrees short (inside the notch's reach, so the test does not depend on the speed of
    # the machine): the notch draws the ring in, and the picture comes sharp
    slides = lens()["slides"]
    turn(270, 350, step=4, pause=10); page.mouse.up()
    seated = wait_for(lambda: angle() == 0 and not lens()["coasting"], 5)
    L = lens()
    check(seated and js("window.__camera.sharp()") and L["seat"] == 0 and L["slides"] == slides + 1
          and js("document.querySelector('.camera3d-lens').classList.contains('is-seated')") and js("document.getElementById('camera-city').classList.contains('is-sharp')"),
          "let go ten degrees short of the mark: the notch draws the ring in, upright and sharp, with one slide of brass", (angle(), L, slides))

    # the notch is soft: four degrees of hand move the picture less than two, and it settles back
    turn(0, 4, step=1); page.wait_for_timeout(200)
    a = angle()
    check(0 < a < 2.2 and js("window.__camera.sharp()"), "inside the notch the ring clings: 4 degrees of hand, under 2.2 of picture", a)
    page.mouse.up()
    check(wait_for(lambda: angle() == 0 and not lens()["coasting"], 4), "and it settles back on the mark")

    # the second ways are all still there, and they share the ring's notches
    page.focus("#camera-ring"); page.keyboard.press("End")
    L = lens()
    check(angle() == 180 and L["seat"] == 180 and L["slides"] == slides + 2, "the End key turns it upside down, into the other notch (a softer slide)", L)
    page.keyboard.press("PageUp"); page.keyboard.press("ArrowRight")
    check(angle() == 230 and lens()["seat"] is None, "Page Up and the right arrow turn it by 45 and 5 degrees, as before", angle())
    box = page.locator("#camera-ring").bounding_box()
    px, py = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(px + 40, py); page.mouse.down(); page.mouse.move(px + 30, py - 30, steps=4); page.mouse.move(px, py - 46, steps=4); page.mouse.up()
    check(js("window.__camera.sharp()"), "the small ring of the panel still brings the city upright", angle())

    # the room is still won by pointing, and the lens is put away with it
    page.focus("#camera-city .camera-spot[data-place='house_d']"); page.keyboard.press("Enter"); page.wait_for_timeout(600)
    check(get("order_camera_obscura_completed") == "true" and angle() == 0 and not lens()["shown"], "pointing at the narrow house wins the room, and the lens is put away")
    check(not errors, "no JS errors with the lens", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
