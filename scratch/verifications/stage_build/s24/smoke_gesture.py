# Station 24 · The Fly Tower: the gesture of the room (THE HAUL: press and hold), for scripts/audit/web_smoke.py, written with its
# helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and
# register it in SECTIONS (for example "s24haul"). Everything is done with real mouse events on the scene. The holds wait on the
# state of the room, not on fixed times, so a slow machine only makes the section slower.
def test_fly_tower_gesture(browser):
    print("\nNN. Station 24 · The Fly Tower, the haul: press and hold on the hand-line and on the weights")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_active_map_path": "stage",
            "order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen", "order_fly_tower_calm": "true"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__flytower.state()")
    hl = lambda: js("window.__flytower.haul()")
    leg = lambda d: js("d => { const a = window.__flytower.lineAt(d); return window.__flytower.screenOf(a[0], a[1], a[2]); }", d)
    weight = lambda k: js("k => { const a = window.__flytower.weightAt(k); return a && window.__flytower.screenOf(a[0], a[1], a[2]); }", k)

    def wait_for(cond, limit=20000, step=100):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(step); t += step
        return bool(js(cond))

    def hold(pt, cond, limit=20000):
        """Press at pt, hold until the room says cond (or the limit), let go."""
        page.mouse.move(pt[0], pt[1]); page.mouse.down()
        ok = wait_for(cond, limit)
        page.mouse.up(); page.wait_for_timeout(150)
        return ok

    def tap(pt):
        page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(50); page.mouse.up(); page.wait_for_timeout(180)

    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    check(js("typeof window.__flytower.haul") == "function" and hl()["seen"] is None and hl()["line"] == 0, "the room opens with no rope in her hand, and the gesture not yet learnt", str(hl()))
    check(wait_for("window.__flytower.haul().ghost", 15000), "a ghost hand shows the hold on the hand-line")
    how = js("document.getElementById('fly3d-howto').textContent")
    check("press and hold one of its two ropes" in how and "Press and hold a sandbag" in " ".join(how.split()), "the How to play tells the haul, once for each part")
    check("38" not in js("document.getElementById('modal-fly-tower').innerText").replace("38°", ""), "the room still never prints the mark of the page")

    # I · the hand-line: a short press is one tooth; a hold runs the rope; letting go keeps what was hauled; the other leg goes the other way
    back, on = leg(-1), leg(1)
    check(on[0] - back[0] >= 40, "the two legs of the hand-line stand a thumb apart on the screen", "%s %s" % (back, on))
    tap(back)
    s = st()
    check(s["rest"] == 63 and s["started"], "a short press on the back leg is one tooth: 64 to 63, and the first pull starts the room", str(s)[:120])
    check(hold(back, "window.__flytower.state().rest <= 52") and hl()["line"] == 0, "holding the leg runs the rope, tooth after tooth")
    r1 = st()["rest"]; page.wait_for_timeout(900); r2 = st()["rest"]
    check(r1 <= 52 and r1 == r2, "letting go drops the pawl: the arc stays where she left it", "%s then %s" % (r1, r2))
    check(get("order_fly_tower_gesture_seen") == "line" and not hl()["ghost"], "she hauled by herself: the key is written and the ghost hand is gone", str(hl()))
    check(hold([on[0] + 18, on[1] + 40], "window.__flytower.state().rest >= %d" % (r2 + 3)), "the other leg hauls the other way, even a little beside the rope")
    hold(back, "window.__flytower.state().rest <= 41")
    for _ in range(14):
        r = st()["rest"]
        if r == 38:
            break
        tap(back if r > 38 else on)
    check(st()["rest"] == 38, "short presses bring the arc to its mark", str(st())[:100])
    check(wait_for("window.__flytower.state().brakeOff", 15000), "the bob hangs still on its mark and the brake lets go, as with the wheel")

    # II · the whip by the cradle: a hold hauls a weight up; let go halfway and it hangs; haul again and it lands
    page.wait_for_timeout(2500)        # the camera walks to the cradle
    pt = weight("s")
    page.mouse.move(pt[0], pt[1]); page.mouse.down()
    half = wait_for("(h => h.hoist && h.hoist.u > 0.15)(window.__flytower.haul())", 15000)
    page.mouse.up(); page.wait_for_timeout(300)
    h = hl()
    check(half and h["hoist"] and h["hoist"]["kind"] == "s" and 0.15 < h["hoist"]["u"] < 1 and not h["hoist"]["hold"] and st()["sum"] == 0,
          "a sandbag let go halfway hangs on the ratchet: nothing in the cradle yet", str(h))
    page.wait_for_timeout(700)
    check(hl()["hoist"] and hl()["hoist"]["u"] == h["hoist"]["u"] and "ratchet" in js("document.getElementById('fly-weigh-feedback').innerText"), "it does not slip, and the room says the ratchet holds it")
    check(hold(weight("s"), "window.__flytower.state().sum === 3") and hl()["hoist"] is None, "hauled again from where it hangs, it lands in the cradle: III")
    for n in (6, 9):
        hold(weight("s"), "window.__flytower.state().sum === %d" % n)
    check(st()["load"] == ["s", "s", "s"], "three sandbags by three holds", str(st()["load"]))
    check(hold(weight("i"), "window.__flytower.state().sum === 14") and wait_for("window.__flytower.state().done", 8000), "an iron ingot by a hold: XIV, and the curtain rises")
    check(get("order_fly_tower_completed") == "true" and st()["load"].count("s") == 3 and st()["load"].count("i") == 1 and get("order_fly_tower_gesture_seen") == "seen",
          "the room is won by the haul alone: three sandbags and one ingot, the same lock as before")
    check(not errors, "the haul runs without errors", "; ".join(errors[:5]))
    ctx.close()

    # the old way still wins the room: the keys alone (arrows for the wheel, 1 and 2 for the weights), with the ghost hand standing by
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    page.focus("#fly3d-stage")
    for _ in range(5):
        page.keyboard.press("Shift+ArrowLeft")
    page.keyboard.press("ArrowLeft")
    check(js("window.__flytower.state().rest") == 38, "the arrow keys still turn the arc: 64 to 38")
    ok = False
    for _ in range(150):
        if js("window.__flytower.state().brakeOff"):
            ok = True; break
        page.wait_for_timeout(100)
    check(ok, "the bob settles for the keys too")
    for k in ("1", "1", "1", "2"):
        page.keyboard.press(k); page.wait_for_timeout(120)
    page.wait_for_timeout(1200)
    check(page.evaluate("localStorage.getItem('order_fly_tower_completed')") == "true" and page.evaluate("localStorage.getItem('order_fly_tower_gesture_seen')") is None,
          "the keyboard alone still finishes the room")
    check(not errors, "the keyboard path runs without errors", "; ".join(errors[:5]))
    ctx.close()
