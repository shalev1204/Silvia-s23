# Station 24 · The Fly Tower: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_whispering_gallery and call it from main().
# It opens the room through STAGE_OPENERS[44] (the Field Wire beats, the pause and the card on the map are the lead's to test once wired).
def test_fly_tower(browser):
    print("\nNN. Station 24 · The Fly Tower: the balance under the knives, the weight of the iron curtain, Fragment V")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_active_map_path": "stage",
            "order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen",
            "order_inventory_relics": json.dumps(["raiders_survey"])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__flytower.state()")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-fly-tower')).display") != "none"

    check(js("typeof window.STAGE_OPENERS[44]") == "function" and js("typeof window.STAGE_CARDS[44]") == "function", "Station 24 registers its door and its card on node 44")
    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    w3 = js("window.__flytower.world()")
    check(modal_open() and w3.get("gl") and w3.get("raiders") == 3 and w3.get("curtain") == 1.5, "the stage opens in 3D: the curtain hangs low and three Ashes stand on the gallery", str(w3)[:160])
    s = st()
    check(not s["started"] and s["lines"] == 6 and js("document.getElementById('fly-weigh-card').classList.contains('is-locked')"),
          "the knives wait for the first turn, and the cradle is locked while the brake holds")
    page.evaluate("document.getElementById('btn-fly-sack').click()"); page.wait_for_timeout(150)   # Part II is folded away by the calm panel
    check(st()["sum"] == 0, "no weight goes in with the brake on")
    check("38" not in text("modal-fly-tower").replace("38°", "") and "thirty-eight" not in text("modal-fly-tower").lower(), "the room never prints the mark of the page")

    # I · the clinometer: a still bob near the mark is refused; the keyboard turns the wheel; a still bob on the mark lifts the brake
    js("window.__flytower.level(43)"); js("window.__flytower.advance(5)")
    check(not st()["brakeOff"] and "43°" in text("fly-level-feedback") and get("order_hint_s24-level_fails") == "1", "the bob still on 43: the teeth hold, one slip", text("fly-level-feedback"))
    page.focus("#fly3d-stage")
    for _ in range(5):
        page.keyboard.press("ArrowLeft")
    check(st()["rest"] == 38 and st()["started"], "the arrow keys turn the levelling wheel, and the first turn starts the clock")
    js("window.__flytower.advance(4)")
    check(st()["brakeOff"] and not js("document.getElementById('fly-weigh-card').classList.contains('is-locked')"), "the bob hangs still on its mark: the brake lets go and the cradle opens")

    # the knives: a cut drops the curtain a hand and its jolt knocks the bob off; the chief and the survey
    js("window.__flytower.cutNow()"); page.wait_for_timeout(200)
    s = st()
    check(s["lines"] == 5 and s["bottom"] == 1.25 and not s["brakeOff"] and "brake" in text("fly-level-feedback"), "a cut: five lines left, the curtain lower, the brake on again", str(s)[:160])
    js("window.__flytower.level(38)"); js("window.__flytower.advance(4)")
    check(st()["brakeOff"] and js("!document.getElementById('btn-fly-chief').hidden"), "levelled again; she holds the survey, so the chief can be shown it")
    page.click("#btn-fly-chief"); page.wait_for_timeout(500)
    page.click(".relic-tray [data-relic='raiders_survey']"); page.wait_for_timeout(500)
    check(get("order_fly_tower_chief") == "shown" and "that walk" in text("fly-dispatch-text"), "the raiders' own survey slows the knives, and Hermes knows that walk")

    # II · the cradle: too heavy groans; out with it; III + III + III + V = XIV raises the curtain
    for k in ("i", "i", "s", "s"):
        js("window.__flytower.add('%s')" % k)
    check(st()["sum"] == 16 and not st()["done"] and "Too heavy" in text("fly-weigh-feedback") and get("order_hint_s24-weigh_fails") == "1", "sixteen is too heavy: a groan and a slip")
    page.click("#fly-load .fly-chip.is-ingot"); page.wait_for_timeout(150)
    check(st()["sum"] == 11, "a chip in the cradle takes its weight out")
    page.click("#btn-fly-sack"); page.wait_for_timeout(1200)
    check(get("order_fly_tower_completed") == "true" and st()["load"].count("s") == 3 and st()["load"].count("i") == 1, "three sandbags and one ingot: the curtain rises")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_5" in relics and "brass_plumb_bob" in relics, "Fragment V and the brass plumb-bob are in the satchel")
    check(js("document.getElementById('fly-fragment-svg').childNodes.length") > 2 and "Aurelia" in text("fly-victory"), "the victory card shows Fragment V and Aurelia's tally")
    for _ in range(60):
        if js("window.__flytower.rewardOpen()"):
            break
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-fly-tower .chasm3d-reward'))")
    check("The Curtain Rises" in rw and "Fragment V" in rw and "Plumb-Bob" in rw and "1970" in rw and "Sheet" not in rw, "the reward: Fragment V, the plumb-bob, the chalk of 1970", rw[:200].replace("\n", " "))
    page.wait_for_timeout(3000)
    check(js("window.EclipseGlyphCard && window.EclipseGlyphCard.has('Y')"), "the glyph Y is granted")
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the reward and the room")
    check(not errors, "Station 24 runs without errors", "; ".join(errors[:5]))
    ctx.close()
