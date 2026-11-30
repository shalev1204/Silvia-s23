# Station 28 · The Stage of the Mirror Speaker: the gesture of the room, "set the mirror by hand". A section for scripts/audit/web_smoke.py,
# written with its helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to
# test_mirror_stage and register it (for example "s28hand": test_mirror_stage_gesture).
# Everything she does here is done with REAL mouse events on the scene: a piece is picked up from the velvet, carried and let go.
def test_mirror_stage_gesture(browser):
    print("\nNN. Station 28 · the gesture: the mirror is set by hand (pick a piece up, carry it, let it go over the gap that glows)")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_kaleidoscope_lantern_completed": "true", "order_active_map_path": "stage",
            "order_mirror_stage_cine_intro": "seen", "order_mirror_stage_howto": "seen",
            "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    M = "window.__mirrorstage"
    st = lambda: js(M + ".state()")
    hand = lambda: js(M + ".hand()")
    away = lambda: js("document.querySelector('#modal-mirror-stage .chasm3d-body').classList.contains('is-hands')")
    def until(expr, ms=12000):   # a busy machine draws slowly: wait for the thing itself, not for a number of milliseconds
        for _ in range(ms // 200):
            if js(expr):
                return True
            page.wait_for_timeout(200)
        return False
    def settle(ms=12000):
        until("(m => !m.state().busy && !(m.gfx().camera.view && m.gfx().camera.view.enabled))(%s)" % M, ms)
    def carry(pi, gap, steps=12):
        """Takes piece pi up from the velvet with the mouse and carries it over the given gap; returns what her hand holds there."""
        a = js(M + ".grabAt(%d)" % pi)
        page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(300)   # (the first time, the panel falls away under her hand)
        b = js(M + ".gapAt(%d)" % gap)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(30)
        page.wait_for_timeout(450)
        return hand(), js(M + ".heldAt()")

    js("window.STAGE_OPENERS[48]()")
    check(until(M + ".world().gl && " + M + ".world().photo", 15000) and js(M + ".world().onTray") == 8,
          "the eight pieces on the velvet are cut from the photograph of the Living Mirror, each in the shape of its own shard", str(js(M + ".world()"))[:200])
    check(js("document.querySelector('#modal-mirror-stage .mstage-fragment').getAttribute('src')").endswith("item_mirror_fragment_9.jpg")
          and js("[...document.querySelectorAll('#mstage-pieces img')].every((i) => i.dataset.photo === '1')"),
          "the panel shows the same glimpses, and Fragment IX of the victory card is its photograph")
    check(not away() and get("order_mirror_stage_gesture_seen") is None, "the room opens with its side panel, and the gesture not yet done")
    # the ghost hand shows the motion (after the curtain), and never from one of the eight pieces
    check(until(M + ".hand().ghost", 12000), "a ghost hand shows on the scene how a piece is carried to the gap that glows", str(hand()))
    check("carry it to the gap that glows" in js("document.querySelector('#modal-mirror-stage .ms-ghost-cap').textContent"), "its one line says what to do")
    check("pick it up and carry it" in js("document.querySelector('#mstage3d-howto .chasm3d-howto-page[data-page=\"1\"]').textContent"), "How to play has its line about the gesture")

    # 1 · a piece that Gap I does not want, carried there by hand: it is in her hand, large, turned to fit; the glass does not take it
    h, held = carry(3, 0)
    check(h["held"] == 3 and h["gap"] == 0 and held and held["scale"] > 0.85 and held["fit"] > 0.9,
          "a piece taken up with the mouse follows her hand to Gap I and turns to fit over it", str((h, held))[:260])
    check(away() and js("!document.querySelector('#modal-mirror-stage .mstage-panel-tab').hidden"), "while she carries it the side panel has fallen away, and a tab can bring it back")
    page.mouse.up(); page.wait_for_timeout(900); settle()
    s = st()
    check(s["set"] == 0 and s["misses"] == 1 and "slides back" in js("document.getElementById('mstage-tray-feedback').textContent") and js(M + ".world().onTray") == 8,
          "the glass does not take it: the piece slides back to the velvet, one miss, no penalty", str(s))
    check(get("order_mirror_stage_gesture_seen") == "seen" and not hand()["ghost"], "she has done it herself: the ghost hand rests for good")

    # 2 · the piece Gap I wants: it sets
    carry(0, 0); page.mouse.up(); page.wait_for_timeout(700); settle()
    check(st()["set"] == 1 and get("order_mirror_stage_set") == "1" and js(M + ".world().set") == 1, "the moon, carried to Gap I and let go, sets in the frame", str(st()))

    # 3 · a piece offered to a gap before its time goes back, and is not counted
    carry(1, 4); page.mouse.up(); page.wait_for_timeout(500); settle()
    check(st()["set"] == 1 and st()["misses"] == 1 and "Not that gap yet" in js("document.getElementById('mstage-tray-feedback').textContent"),
          "a piece let go over another open gap goes back to the velvet without a miss", str(st()))

    # 4 · a tap takes a piece up and it stays in her hand; Escape puts it down and the room stays open; a tap on the gap sets it
    a = js(M + ".grabAt(1)"); page.mouse.click(a[0], a[1]); page.wait_for_timeout(500)
    check(hand()["held"] == 1 and hand()["sticky"], "a tap takes the piece up, and it stays in her hand", str(hand()))
    page.keyboard.press("Escape"); page.wait_for_timeout(500); settle()
    check(hand()["held"] == -1 and js("getComputedStyle(document.getElementById('modal-mirror-stage')).display") != "none" and st()["misses"] == 1,
          "Escape puts the piece back on the velvet, and the room stays open")
    a = js(M + ".grabAt(1)"); page.mouse.click(a[0], a[1]); page.wait_for_timeout(400)
    b = js(M + ".gapAt(1)"); page.mouse.move(b[0], b[1], steps=6); page.wait_for_timeout(300); page.mouse.click(b[0], b[1]); page.wait_for_timeout(700); settle()
    check(st()["set"] == 2, "taken up with a tap and set down with a tap on Gap II, the piece sets", str(st()))

    # 5 · the old ways still lay the pieces: the keyboard on the stage, and the panel when she asks for it back
    page.focus("#mstage3d-stage")
    for _ in range(9):   # the arrows walk over the pieces on the velvet, in the order they lie
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(120)
        if js("document.querySelector('#modal-mirror-stage .ms-hover b') && document.querySelector('#modal-mirror-stage .ms-hover').style.display !== 'none' && /arch and the edge/i.test(document.querySelector('#modal-mirror-stage .ms-hover b').textContent)"):
            break
    page.keyboard.press("Enter"); page.wait_for_timeout(700); settle()
    check(st()["set"] == 3, "the keyboard on the stage (arrows, Enter) still lays a piece", str(st()))
    page.click("#modal-mirror-stage .mstage-panel-tab"); page.wait_for_timeout(900); settle()
    check(not away(), "the tab brings the side panel back")
    page.click("#mstage-pieces .mstage-piece[aria-label*='winged horse']"); page.wait_for_timeout(700); settle()
    a = js(M + ".grabAt(4)"); page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(700)
    check(st()["set"] == 4 and not away(), "the pieces in the panel still lay a piece, and the panel she asked for stays when she takes a piece up", str(st()))
    page.keyboard.press("Escape"); page.wait_for_timeout(400); settle()

    # 6 · the ninth piece by hand, and the healing: the nine glimpses give way, one by one, to one picture
    for pi in range(4, 8):
        js(M + ".lay(%d)" % pi)
    check(until(M + ".state().ninth", 9000), "eight in the frame: the ninth piece lies on the velvet")
    settle(); page.wait_for_timeout(2500)   # the camera comes back from the side mirror
    until(M + ".world().phase === 'frame'", 8000); page.wait_for_timeout(1200)
    carry(8, 8); page.mouse.up(); page.wait_for_timeout(700); settle()
    check(st()["set"] == 9 and st()["part"] == 3, "the ninth piece, carried to the last gap, makes the mirror whole", str(st()))
    mid = js("(() => { const W = %s.gfx(); return W.shards.map((s) => +(s.heal.visible ? s.healMat.opacity : 0).toFixed(2)); })()" % M)
    until("(() => { const W = %s.gfx(); return W.shards[0].heal.visible && W.shards[0].healMat.opacity > 0.5 && W.shards[8].healMat.opacity < 0.2; })()" % M, 6000)
    step = js("(() => { const W = %s.gfx(); return [W.shards[0].healMat.opacity, W.shards[8].healMat.opacity, %s.world().heal]; })()" % (M, M))
    check(step[0] > 0.5 and step[1] < 0.2 and step[2] < 1, "the glimpses give way one by one: the first shard already shows the whole picture while the ninth still holds its own", str((mid, step)))
    check(until(M + ".world().heal === 1", 15000) and js("(W => W.whole.material.map === W.shards[0].setMat.map && W.whole.material.opacity > 0.99)(%s.gfx())" % M),
          "then the whole glass shows one picture, the photograph of the house")
    check(until("!document.querySelector('#modal-mirror-stage .chasm3d-body').classList.contains('is-hands')", 8000), "the mirror is whole: the side panel is back")

    # 7 · the five arches are the arches of the photograph, touched in the glass
    arches = js(M + ".arches()")
    check(len(arches) == 10 and abs(arches[0][2] - 406) < 1 and abs(arches[5][2] - 542.5) < 1, "the arches to count are those of the photographed house", str(arches[:1]))
    at = lambda i: js("(() => { const m = %s, a = m.archAt(%d); return m.screenOf(a[0], a[1], a[2]); })()" % (M, i))
    until(M + ".world().phase === 'glass'", 5000); page.wait_for_timeout(2500)
    p = at(7); page.mouse.click(p[0], p[1]); page.wait_for_timeout(400)
    check(st()["arches"] == [], "a door touched in the photograph is not an arch of the loggia")
    for i in range(5):
        p = at(i); page.mouse.click(p[0], p[1]); page.wait_for_timeout(350)
    check(st()["done"] and get("order_mirror_stage_completed") == "true" and js(M + ".name()"), "the five arches touched in the glass: the mirror speaks", str(st()))
    check(not any(b in open(os.path.join(WEB, "hub/js/stations/s28-mirror-stage.js"), encoding="utf-8").read().lower() for b in ("staats" + "oper", "vien" + "na", "wie" + "ner")),
          "the plain name of the WHERE is still not written in the room's script")
    check(not errors, "the gesture runs without errors", "; ".join(errors[:5]))
    ctx.close()
