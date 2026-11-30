def test_masks_gesture(browser):
    print("\nStation 20 · the hand mirror: she drags it over the mask, its glass folds the two halves together, and it never judges")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_march_bypassed": "true",
            "order_field_wire_step": "34", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 30), **WIRE_PASSED}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    mirror = lambda: js("window.__masks.mirror()")
    near = lambda m, x, y, tol=3: abs(m["at"][0] - x) <= tol and abs(m["at"][1] - y) <= tol
    js("window.selectStageStation(40)"); page.wait_for_timeout(1500)
    m = mirror()
    check(js("getComputedStyle(document.getElementById('modal-masks-gate')).display") != "none" and js("window.__masks.world().glass") is True
          and m["at"] == m["rest"] and m["lift"] == 0 and not m["held"] and m["sees"] is None and m["tip"] and get("order_masks_gesture_seen") is None
          and js("document.querySelector('.masks-hm-tip').innerText") == "Drag the mirror over the mask",
          "the hand mirror rests on the corner of the pane, its glass clouded, with a short label the first time", m)

    def wait_mirror(ok, secs):
        for _ in range(int(secs * 4)):
            if ok(mirror()):
                return True
            page.wait_for_timeout(250)
        return False
    shown = wait_mirror(lambda m: m["by"] == "ghost" and m["lift"] > 0.9 and abs(m["at"][0] - m["look"][0]) < 3, 30)
    m = mirror()
    check(shown and m["sees"] and m["sees"]["gold"] > 0 and m["sees"]["goldFold"] > 0,
          "the first time a ghost hand lifts it and carries it to the dotted line, and the glass shows the carved half folded over", m)
    back = wait_mirror(lambda m: not m["ghost"] and m["at"] == m["rest"] and m["lift"] == 0, 12)
    check(back and get("order_masks_gesture_seen") is None and mirror()["tip"], "the ghost puts it back, and the lesson stays until she does it herself", mirror())

    # a poor half: the outline pushed out and the eye too low
    js("(() => { const t = window.__masks.targets(); window.__masks.setStrokes([t[0].map(p => [p[0] + 14 * Math.sin((p[1] - 40) / 300 * Math.PI), p[1]]), t[1].map(p => [p[0] + 3, p[1] + 16])]); })()")
    box = page.locator("#masks-canvas").bounding_box()
    k = box["width"] / js("window.__masks.size")[0]

    def hand_for(x, y):   # where the hand must be for the glass to stand on that point of the mask
        m = mirror()
        return box["x"] + x * k + m["reach"][0], box["y"] + y * k + m["reach"][1]
    m = mirror()
    page.mouse.move(*m["screen"]); page.mouse.down(); page.wait_for_timeout(350)
    m = mirror()
    check(m["by"] == "hand" and m["lift"] > 0.9 and js("document.querySelector('.masks-hm').classList.contains('is-held')"),
          "pressed with the real mouse, the mirror comes off its corner and grows to its true size", m)
    page.mouse.move(*hand_for(196, 166), steps=14); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(near(m, 196, 166) and s.get("hers", 0) > 0 and s.get("goldFold", 0) > 0 and s.get("gold") == 0 and s.get("hersFold") == 0,
          "it follows the hand: over her half, the glass shows her eye and the carved eye folded onto it", m)
    check(get("order_masks_gesture_seen") == "true" and not m["tip"] and not js("document.querySelector('.masks-hm').classList.contains('is-new')"),
          "she has done it herself: the label and the calling rim go, for good")
    page.mouse.move(*hand_for(153, 160), steps=8); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(m["snap"] and m["at"][0] == 150 and s.get("gold", 0) > 0 and s.get("gold") == s.get("goldFold") and s.get("hers", 0) > 0 and s.get("hers") == s.get("hersFold"),
          "near the dotted line the glass catches on it, and both halves stand folded in it", m)
    page.mouse.move(*hand_for(104, 164), steps=8); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(near(m, 104, 164) and s.get("gold", 0) > 0 and s.get("hersFold", 0) > 0 and s.get("hers") == 0 and s.get("goldFold") == 0,
          "over the carved half, her lines are folded onto the gold", m)
    check(get("order_masks_draw_fails") is None and get("order_masks_misses") is None and js("window.__masks.carved()") == 0
          and js("document.getElementById('masks-draw-feedback').innerText") == ""
          and not js("document.querySelector('#masks-draw-feedback.is-error, #masks-draw-feedback.is-ok')")
          and js("document.querySelector('.masks-hm').className.replace(/masks-hm|is-held|\\s/g, '')") == "",
          "looking is not answering: no try counted, no word of right or wrong, no mark on the mirror")
    page.mouse.up(); page.wait_for_timeout(1500)
    m = mirror()
    check(not m["held"] and m["at"] == m["rest"] and m["lift"] == 0 and m["sees"] is None, "let go, it glides back to its corner and its glass clouds", m)

    # the keyboard holds it too, and Escape puts it back without closing the room
    page.focus(".masks-hm"); page.keyboard.press("ArrowRight"); page.wait_for_timeout(700)
    m = mirror()
    check(m["by"] == "keys" and near(m, *m["look"]), "keyboard: an arrow key lifts it to the dotted line", m)
    for _ in range(4):
        page.keyboard.press("ArrowRight")
    page.wait_for_timeout(600)
    m = mirror()
    check(near(m, m["look"][0] + 32, m["look"][1]) and m["sees"] and m["sees"]["hers"] > 0, "keyboard: the arrows carry it over her half", m)
    page.keyboard.press("Escape"); page.wait_for_timeout(1200)
    m = mirror()
    check(not m["held"] and m["at"] == m["rest"] and js("getComputedStyle(document.getElementById('modal-masks-gate')).display") != "none",
          "keyboard: Escape puts the mirror back and the room stays open", m)

    # the old way still answers: the button judges, and a true half closes the face
    page.click("#btn-masks-hold"); page.wait_for_timeout(200)
    check(get("order_masks_draw_fails") == "1" and js("window.__masks.carved()") == 0, "the poor half is refused by the button, as before: the judgement is the room's")
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1800)
    check(js("window.__masks.carved()") == 1 and not mirror()["held"], "a true half, held to the mirror with the button, makes the first mask whole")
    check(not errors, "no JS errors with the hand mirror", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
