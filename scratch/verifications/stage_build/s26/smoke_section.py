# Station 26 · The Hall of Mirrors: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and call it from main().
# It opens the room through STAGE_OPENERS[46] (the Field Wire beats, the pause and the card on the map are the lead's to test once wired).
def test_hall_of_mirrors(browser):
    print("\nNN. Station 26 · The Hall of Mirrors: twenty Venetian paces, the man in the glass, Fragment VII")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_active_map_path": "stage",
            "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen", "order_mirrors_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    M = "window.__mirrors"
    pos = lambda: js(M + ".pos()")
    paces = lambda: js(M + ".paces()")
    step = lambda d: js(M + ".step('%s')" % d)
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    locked = lambda: js("document.getElementById('mirrors-east').classList.contains('is-locked')")
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-hall-of-mirrors')).display") != "none"

    check(js("typeof window.STAGE_OPENERS[46]") == "function" and js("typeof window.STAGE_CARDS[46]") == "function", "Station 26 registers its door and its card on node 46")
    js("window.STAGE_OPENERS[46]()"); page.wait_for_timeout(2000)
    w3 = js(M + ".world()")
    check(modal_open() and w3.get("gl") and w3.get("hermes") is not None, "the hall opens in 3D with Hermes at the West gate", str(w3)[:160])
    route = js(M + ".route")
    bays = js(M + ".routeBays")
    check(len(route) == 20 and pos() == [-1, 2] and paces() == 0 and locked(), "twenty paces from the gate to the chamber; the east half is locked until the axis")
    body = text("modal-hall-of-mirrors")
    check("Sheet" not in body and "Azimuth" not in body, "the room names the page by its title, never a sheet number")

    # stone and glass: stone is a thud and no fail; glass is a bump, no pace lost, one slip on the west ladder
    check(step("N") is False and paces() == 0, "stone at the gate: Hermes turns back, no pace counted")
    step(route[0]); step(route[1])
    glass = js("(() => { const p = %s.pos(); const d = {N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}; for (const k of ['N','S','E','W']) { if (%s.edge(p, [p[0]+d[k][0], p[1]+d[k][1]]) === 'glass') return k; } return null; })()" % (M, M))
    check(glass is not None, "a pane of glass stands next to the second bay")
    if glass:
        check(step(glass) is False and paces() == 2 and get("order_hall_of_mirrors_bumps") == "1" and get("order_hint_s26-west_fails") == "1",
              "glass: his twin meets him nose to nose, no pace lost, one slip", text("mirrors-west-feedback"))

    # I · the west half: candle and shadow lead to the silver axis, and the east half opens
    for d in route[2:10]:
        step(d)
    js(M + ".settle()")
    check(pos() == bays[10] and pos()[0] == 6 and get("order_hall_of_mirrors_axis") == "true" and not locked(), "ten paces bring him onto the silver axis: the east half opens", str(pos()))

    # the count: twenty paces that do not reach the chamber send him back to the gate
    js(M + ".toGate()")
    step("E"); step("E")
    while paces() < 20:
        step("W" if pos() == [1, 2] else "E")
    for _ in range(40):
        if paces() == 0:
            break
        page.wait_for_timeout(250)
    check(paces() == 0 and pos() == [-1, 2] and get("order_hall_of_mirrors_resets") == "1", "twenty paces spent without the chamber: back to the West gate, the count begins again")

    # the compass: where the glass lies, the compass remembers
    check(js(M + ".useCompass()") and get("order_hall_of_mirrors_compass") == "true" and "one bay lower" in text("mirrors-east-feedback"),
          "the surveyor's compass names the true door one bay lower", text("mirrors-east-feedback"))

    # II · the east half: the false door is a pane; the twentieth pace is the threshold
    for d in route[:18]:
        step(d)
    js(M + ".settle()")
    check(pos() == [11, 2] and step("E") is False and "frame" in text("mirrors-east-feedback"), "the bright door at the east end is a pane in a door's frame", str(pos()))
    for d in route[18:]:
        step(d)
    check(get("order_hall_of_mirrors_completed") == "true" and paces() == 20, "the twentieth pace on the threshold: the chamber opens")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_7" in relics and "feather_twin" in relics, "Fragment VII and the feather's twin are in the satchel")
    check("Fragment VII" in text("mirrors-victory"), "the victory card shows Fragment VII")
    check("reflection" in json.loads(get("order_ashes_clues") or "{}"), "the man in the glass is noted among the clues of the Ashes (reflection)")
    for _ in range(80):
        if js(M + ".rewardOpen()"):
            break
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-hall-of-mirrors .chasm3d-reward'))")
    check("The Chamber Is Open" in rw and "Fragment VII" in rw and "feather" in rw.lower() and "Sheet" not in rw, "the reward: the twenty paces, Fragment VII, the feather's twin", rw[:200].replace("\n", " "))
    check(js("window.EclipseGlyphCard && window.EclipseGlyphCard.has('H')"), "the glyph H is granted")
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the reward and the room")
    check(not errors, "Station 26 runs without errors", "; ".join(errors[:5]))
    ctx.close()
