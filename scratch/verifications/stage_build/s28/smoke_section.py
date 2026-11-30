# Station 28 · The Stage of the Mirror Speaker: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check,
# BASE, WEB and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to the other Stage sections and call it from main().
# It opens the room through STAGE_OPENERS[48] (the Field Wire beats, the pause, the seal and the card on the map are the lead's to test once wired).
# The WHERE is checked two ways: its plain spelling is in none of the room's source files, and the room says it only once the five arches are counted.
def test_mirror_stage(browser):
    print("\nNN. Station 28 · The Stage of the Mirror Speaker: nine pieces in the order she won them, the five arches, the WHERE")
    # the room's own files never hold the plain name: it is written reversed and turned round at run time
    sources = ["hub/js/stations/s28-mirror-stage.js", "hub/css/stations/s28-mirror-stage.css", "hub/css/stations/s28b-mirror-3d.css",
               "assets/items/item_mirror_fragment_9.svg", "assets/items/item_meridian_dial.svg"]
    banned = ("staats" + "oper", "vien" + "na", "wie" + "ner")
    leaks = [f for f in sources if any(b in open(os.path.join(WEB, f), encoding="utf-8").read().lower() for b in banned)]
    check(not leaks, "the plain name of the WHERE is in none of the room's files", ", ".join(leaks))

    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_kaleidoscope_lantern_completed": "true", "order_active_map_path": "stage",
            "order_mirror_stage_cine_intro": "seen", "order_mirror_stage_howto": "seen",
            "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__mirrorstage.state()")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-mirror-stage')).display") != "none"
    said = lambda: js("document.getElementById('modal-mirror-stage').innerText").lower()

    check(js("typeof window.STAGE_OPENERS[48]") == "function" and js("typeof window.STAGE_CARDS[48]") == "function", "Station 28 registers its door and its card on node 48")
    js("window.STAGE_OPENERS[48]()"); page.wait_for_timeout(1500)
    w3 = js("window.__mirrorstage.world()")
    check(modal_open() and w3.get("gl") and w3.get("onTray") == 8 and w3.get("set") == 0, "the stage opens in 3D: eight pieces on the velvet, nine gaps open", str(w3)[:160])
    s = st()
    check(s["part"] == 1 and js("document.getElementById('mstage-ninth-step').classList.contains('is-locked')") and js("document.getElementById('mstage-arches-step').classList.contains('is-locked')"),
          "Part I is open; the ninth piece and the arches wait")
    check(js("document.querySelectorAll('#mstage-pieces .mstage-piece').length") == 8 and not any(r in text("mstage-pieces") for r in (" I ", " V ", "IX")),
          "eight pieces in the panel, each named by its drawing, none by its numeral")
    check(js("window.__mirrorstage.name()") is None and not any(b in said() for b in ("staats" + "oper", "vien" + "na", "wie" + "ner")), "the room says no name before the glass is whole")

    # I · a wrong piece slides back, no penalty but a miss; the eight in the order she won them
    check(js("window.__mirrorstage.lay(3)") is False and st()["set"] == 0 and st()["misses"] == 1 and "slides back" in text("mstage-tray-feedback"),
          "a wrong piece for Gap I slides back onto the velvet")
    check(js("window.__mirrorstage.lay(8)") is False and st()["set"] == 0, "the ninth piece cannot be laid before the eight")
    def settle(ms=12000):   # a piece in flight is busy; a slow machine flies it slowly
        for _ in range(ms // 250):
            if not st()["busy"]:
                return
            page.wait_for_timeout(250)
    page.click("#mstage-pieces .mstage-piece[aria-label*='moon']"); page.wait_for_timeout(600); settle()
    check(st()["set"] == 1 and get("order_mirror_stage_set") == "1", "the moon from the panel goes into Gap I", str(st()))
    for pi in range(1, 8):
        js("window.__mirrorstage.lay(%d)" % pi)
    check(st()["set"] == 8 and js("document.querySelectorAll('#mstage-liturgy-lines li:not(.is-veiled)').length") == 8, "eight in the frame, and eight lines of the ceremony read")

    # II · the reflection gives the ninth, laid last
    page.wait_for_timeout(4200)
    check(st()["ninth"] and not js("document.getElementById('mstage-ninth-step').classList.contains('is-locked')") and "woman in grey" in text("mstage-ninth-lead"),
          "the woman in grey in the side mirror lays the ninth piece on the velvet")
    page.click("#btn-mstage-ninth"); page.wait_for_timeout(600); settle(); page.wait_for_timeout(600)
    check(st()["set"] == 9 and st()["part"] == 3 and js("window.__mirrorstage.world().set") == 9, "the ninth piece goes in last: the mirror is whole")
    check(js("window.__mirrorstage.name()") is None, "still no name while the arches are uncounted")

    # III · a door is not an arch of the loggia; the five arches speak the name
    js("window.__mirrorstage.touchArch(7)")
    check(st()["arches"] == [] and "doors" in text("mstage-arches-feedback") and get("order_hint_s28-arches_fails") == "1", "a door touched by mistake is not counted, one slip")
    for i in range(4):
        js("window.__mirrorstage.touchArch(%d)" % i)
    js("window.__mirrorstage.touchArch(2)")
    check(st()["arches"] == [0, 1, 2, 3] and not st()["done"], "an arch counted twice counts once; four of five")
    page.click("#mstage-facade .mstage-arch:not(.is-door) >> nth=4"); page.wait_for_timeout(1200)
    check(get("order_mirror_stage_completed") == "true" and st()["done"], "the fifth arch: the mirror speaks")
    nm = js("window.__mirrorstage.name()") or ""
    check(nm and nm == nm.upper() and nm.count("·") == 1 and js("document.getElementById('mstage-name').textContent") == nm, "the name is spoken in the panel, read the right way round")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_9" in relics and "meridian_dial" in relics, "Fragment IX and the Meridian Dial are in the satchel")
    for _ in range(80):   # the closing film starts about 6 s after the name: skip it as soon as it rolls
        if js("window.__mirrorstage.rewardOpen()"):
            break
        if js("window.__mirrorstage.cine()"):
            js("window.__mirrorstage.skipCine()")
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-mirror-stage .chasm3d-reward'))")
    check("The Mirror Is Whole" in rw and "Fragment IX" in rw and "Meridian Dial" in rw and "Sheet" not in rw and "theatre" not in rw.lower() and "ballet" not in rw.lower(),
          "the reward: Fragment IX, the Meridian Dial, the name, no theatre and no ballet named", rw[:200].replace("\n", " "))
    page.wait_for_timeout(2000)
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the reward and the room")
    check(not errors, "Station 28 runs without errors", "; ".join(errors[:5]))
    ctx.close()
