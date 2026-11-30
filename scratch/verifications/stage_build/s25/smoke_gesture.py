# Station 25 · The Shadow Theatre, its gesture (carry the flame): a section for scripts/audit/web_smoke.py, written with its helpers
# (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_shadow_theatre and call it from main().
# Everything the taper does is done here with real mouse events on the scene; the hook window.__shadow only sets the stage and reads it back.
def test_shadow_theatre_gesture(browser):
    print("\nNN. Station 25 · the gesture: her pointer is a lit taper; held to a wick it lights the lamp, a quick press pinches it out, and its shadows write nothing")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_active_map_path": "stage",
            "order_sheet_seal_41": "true", "order_sheet_seal_45": "true",
            "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    S = "window.__shadow"
    st = lambda: js(S + ".state()")
    tp = lambda: js(S + ".taper()")
    lamp = lambda i: st()["stage"]["lamps"][i]
    wait = page.wait_for_timeout
    mouse = page.mouse

    def until(cond, ms=8000, step=150):
        for _ in range(int(ms / step)):
            if cond(): return True
            wait(step)
        return cond()

    js("window.STAGE_OPENERS[45]()"); wait(1500)
    check(js("typeof %s.taper" % S) == "function" and js("typeof %s.wickOf" % S) == "function", "the hook of the room tells where the taper burns and where each wick is")
    check("Carry the flame" in js("document.getElementById('shadow3d-howto').textContent"), "the How to play has its one line about the flame")
    check(get("order_shadow_theatre_gesture_seen") is None and not tp()["flame"], "nothing is remembered yet, and outside the scene there is no flame")

    # the ghost shows the motion once, after the curtain
    check(until(lambda: tp()["ghost"], 9000), "a ghost of the taper shows the motion by itself, once the curtain is up", str(tp()))
    check("Hold the flame to a wick" in js("document.querySelector('#shadow3d-stage .shadow-wick.is-ghost').textContent")
          and js("document.querySelector('#shadow3d-stage .shadow-taper.is-ghost').classList.contains('is-on')"), "the ghost glides to a cold wick, with four words under it")

    # her pointer is the flame, and its light throws the figures' shadows
    box = js("(() => { const r = document.getElementById('shadow3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    at = lambda fx, fy: (box[0] + box[2] * fx, box[1] + box[3] * fy)
    for f in ("moon", "tower", "mask"): js(S + ".raise('%s')" % f)
    until(lambda: not js("document.querySelector('#shadow3d-stage .calm-toast.is-on')"), 13000)   # the toast that says a figure stood up lies over the boards
    mouse.move(*at(0.5, 0.2), steps=6); wait(500)
    t = tp()
    check(t["flame"] and t["on"] > 0.8 and t["light"] > 0.5 and js("getComputedStyle(document.getElementById('shadow3d-canvas')).cursor") == "none",
          "inside the scene the arrow gives way to a small flame with a light of its own", str(t))
    check(abs(t["at"][2] + 2.0) < 0.01 and t["floor"] >= 3 and t["wall"] == 0, "pointed high, it burns in the plane of the lamps, and the figures' shadows fall forward on the boards", str(t))
    mouse.move(*at(0.35, 0.88), steps=8); wait(500)
    t = tp()
    check(t["at"][2] > 0 and t["wall"] >= 3, "carried low and forward, it throws their shadows on the back wall", str(t))
    x0 = t["at"][0]
    mouse.move(*at(0.65, 0.88), steps=8); wait(300)
    check(tp()["at"][0] > x0 + 0.5, "the light goes where her hand goes", str(tp()["at"]))

    # hold it to a wick: the lamp takes after a moment, not before
    x, y = js(S + ".wickOf(0)")
    mouse.move(x - 70, y + 60, steps=4); wait(150)
    mouse.move(x + 2, y + 3, steps=6); wait(180)
    t = tp()
    check(t["near"] == 0 and t["ring"] and not lamp(0)["lit"], "held to a wick, a ring begins to fill round it and the lamp is still cold", str(t))
    check(until(lambda: lamp(0)["lit"], 3000), "after a moment the lamp takes")
    t = tp()
    check(t["lit"] == 1 and get("order_shadow_theatre_gesture_seen") == "seen" and not t["ghost"], "she has done it herself: it is remembered, and the ghost is gone", str(t))
    wait(1300)
    check(lamp(0)["lit"], "the flame resting on a burning lamp changes nothing")
    x1, y1 = js(S + ".wickOf(1)")
    mouse.move(x1 - 220, y1 + 10, steps=3); mouse.move(x1 + 220, y1 + 10, steps=12); wait(300)
    check(not lamp(1)["lit"], "passing a wick without stopping lights nothing")

    # a quick press pinches it out
    mouse.move(x, y + 3, steps=6); wait(250); mouse.down(); wait(70); mouse.up(); wait(350)
    t = tp()
    check(not lamp(0)["lit"] and t["snuffed"] == 1, "a quick press on the burning lamp pinches it out", str(t))
    wait(1300)
    check(not lamp(0)["lit"], "and the flame still resting there does not light it again by itself")
    mouse.move(x + 160, y + 100, steps=5); wait(250); mouse.move(x + 2, y + 3, steps=6)
    check(until(lambda: lamp(0)["lit"], 3000), "gone away and come back, it lights it again")

    # nothing she could do before is taken away
    h0 = lamp(0)["h"]
    lx, ly = js(S + ".screenOf(...%s.posOf('lamp0'))" % S)
    mouse.move(lx, ly, steps=4); mouse.down(); mouse.move(lx - 200, ly, steps=12); wait(150); mouse.up(); wait(400)
    check(lamp(0)["h"] < h0 and lamp(0)["lit"], "a lamp is still dragged along the rail, burning as it goes", str(lamp(0)))
    mouse.move(*at(0.5, 0.97), steps=4)
    js("document.querySelector('#shadow-chips [data-id=\"lamp1\"]').click()"); js("document.getElementById('btn-shadow-act').click()"); wait(200)
    check(lamp(1)["lit"], "the button in the panel still lights a lamp")
    page.focus("#shadow3d-stage"); page.keyboard.press("3"); page.keyboard.press("Enter"); wait(200)
    check(lamp(2)["lit"], "and so does the keyboard")

    # the linen down: the taper's shadows fall on it, and write nothing
    for m in ["moveTo('lamp0', 1)", "moveTo('lamp1', 3)", "moveTo('lamp2', 5)", "moveTo('moon', 3)", "moveTo('tower', 7)"]:
        js(S + "." + m)
    check(until(lambda: st()["set"] and not st()["busy"], 9000), "the stage sets and the linen comes down")
    wait(1200)
    # Scene I as the book asks, but for its flame: no lamp burns, and none hangs on the first hook
    for m in ["light(0, false)", "light(1, false)", "light(2, false)", "moveTo('mask', 14)", "moveTo('moon', 4)", "level(3)", "level(4)"]:
        js(S + "." + m)
    wait(600)
    hx, hy = js(S + ".screenOf(-1.8, 2.05, 0)")          # where the flame of the first hook would stand behind the linen
    mouse.move(hx + 120, hy + 90, steps=4); wait(200); mouse.move(hx, hy, steps=8); wait(1800)
    t = tp()
    check(t["hall"] and t["flame"] and abs(t["at"][0] + 1.8) < 0.08 and abs(t["at"][1] - 2.05) < 0.08, "from the house, the taper burns straight behind the linen she points at", str(t))
    wd = js(S + ".world()")
    check(st()["scenes"] == 0 and wd["c"] == 0 and js("document.querySelectorAll('#shadow-strip .shadow-slot.is-on').length") == 0
          and not any(l["lit"] for l in st()["stage"]["lamps"]),
          "the taper held where the scene wants its lamp throws the same shadows, and no letter comes: only a real lamp writes", str(wd))
    # a real lamp there, lit by the taper through the linen, does write
    js(S + ".moveTo('lamp0', 0)"); wait(500)
    x, y = js(S + ".wickOf(0)")
    mouse.move(x + 150, y + 120, steps=4); wait(250); mouse.move(x + 1, y + 2, steps=6)
    check(until(lambda: lamp(0)["lit"], 3000), "a lamp is lit through the linen, by the flame held where it hangs")
    check(until(lambda: st()["scenes"] == 1, 3000) and get("order_shadow_theatre_scenes") == "1", "and with a real flame on the first hook the scene burns its two letters", str(st())[:200])
    check(until(lambda: not st()["busy"], 9000), "the book turns its page")
    # (Scene II begins with the lamp of the first hook still burning) pinched out through the linen
    until(lambda: js(S + ".phase()") == "hall", 6000); wait(2600)      # the camera comes back from the letters before she points
    x, y = js(S + ".wickOf(0)")
    mouse.move(x + 140, y + 110, steps=4); wait(250); mouse.move(x, y, steps=5); wait(200); mouse.down(); wait(60); mouse.up(); wait(350)
    check(not lamp(0)["lit"] and tp()["snuffed"] == 2, "a quick press on its glow in the linen pinches a lamp out", str(tp()))

    mouse.move(3, 3); wait(1200)
    t = tp()
    check(not t["flame"] and t["light"] < 0.05, "outside the scene the flame is gone, and its light with it", str(t))
    page.keyboard.press("Escape"); wait(500)
    check(not errors, "the gesture of Station 25 runs without errors", "; ".join(errors[:5]))
    ctx.close()
