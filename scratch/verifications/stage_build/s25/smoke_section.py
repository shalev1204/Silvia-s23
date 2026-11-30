# Station 25 · The Shadow Theatre: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and call it from main().
# It opens the room through STAGE_OPENERS[45] (the Field Wire beats, the pause and the seal scan are the lead's to test once wired;
# the seal of the page “The Shadow Theatre” is seeded as turned here).
def test_shadow_theatre(browser):
    print("\nNN. Station 25 · The Shadow Theatre: the stage as the engraving draws it, the play in three scenes, ALWAYS, Fragment VI")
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
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-shadow-theatre')).display") != "none"

    check(js("typeof window.STAGE_OPENERS[45]") == "function" and js("typeof window.STAGE_CARDS[45]") == "function", "Station 25 registers its door and its card on node 45")
    js("window.STAGE_OPENERS[45]()"); page.wait_for_timeout(1500)
    w3 = js(S + ".world()")
    check(modal_open() and w3.get("gl") and w3.get("figures") == 3 and w3.get("lamps") == 3 and w3.get("unroll") == 0,
          "the theatre opens in 3D: three lamps, three brass figures, the linen rolled up", str(w3)[:160])
    s = st()
    check(not s["set"] and not any(l["lit"] for l in s["stage"]["lamps"]) and not s["stage"]["tower"]["up"]
          and js("document.getElementById('shadow-play-game').classList.contains('is-locked')"),
          "the lamps are cold, the figures lie on the boards, and the play is locked")
    body = text("modal-shadow-theatre").upper()
    check("ALWAYS" not in body and "SHEET 23" not in body, "the room never prints the word before it is played, nor a sheet number")

    # Part I: a bell rung too soon, then the stage as the engraving draws it
    js("document.getElementById('btn-shadow-check').click()"); page.wait_for_timeout(200)
    check("does not stir" in text("shadow-set-feedback") and not st()["set"], "ringing for the linen too soon says how much is right, and nothing moves")
    check(js(S + ".moveBy('lamp2', 1)") is False and js(S + ".moveBy('lamp1', 1)") is False, "the lamps cannot leave the rail nor pass each other")
    js(S + ".moveTo('lamp0', 1)"); js(S + ".moveTo('lamp1', 3)"); js(S + ".moveTo('lamp2', 5)")
    for i in range(3): js(S + ".light(%d, true)" % i)
    js(S + ".moveTo('moon', 3)"); js(S + ".moveTo('tower', 7)")
    check(js(S + ".moveTo('tower', 9)") is False and st()["stage"]["tower"]["n"] == 8, "the tower and the stranger share a groove and cannot pass")
    js(S + ".moveTo('tower', 7)")
    check(not st()["set"], "with the stranger still lying down the linen stays rolled up")
    js(S + ".raise('mask')"); page.wait_for_timeout(3200)
    check(st()["set"] and get("order_shadow_theatre_set") == "true" and js(S + ".world()")["unroll"] > 0.9
          and not js("document.getElementById('shadow-play-game').classList.contains('is-locked')"),
          "lamps on hooks II, IV and VI, all lit, the moon left, the tower in the middle, the stranger right: the linen comes down")

    # Part II: the three scenes
    for k, (moves, letters) in enumerate([
        (["moveTo('lamp0', 0)", "light(1, false)", "light(2, false)", "moveTo('mask', 14)", "moveTo('moon', 4)", "level(3)", "level(4)"], "AL"),
        (["moveTo('lamp2', 6)", "light(2, true)", "light(0, false)", "moveTo('tower', 5)", "moveTo('mask', 6)", "moveTo('moon', 9)", "level(3)", "level(2)"], "WA"),
        (["light(1, true)", "light(2, false)", "moveTo('mask', 14)", "moveTo('tower', 11)", "level(1)", "level(0)"], "YS")]):
        if k == 2:
            js(S + ".light(1, true)"); js(S + ".light(2, false)")
            js("document.getElementById('btn-shadow-prompt').click()"); page.wait_for_timeout(150)
            check("stranger" in text("shadow-play-feedback") or "tower" in text("shadow-play-feedback"), "the prompter's bell names the first line that is not set", text("shadow-play-feedback"))
        for m in moves:
            js(S + "." + m); page.wait_for_timeout(60)
        check(st()["scenes"] == k + 1 and get("order_shadow_theatre_scenes") == str(k + 1), "scene %s burns two letters into the linen" % ["I", "II", "III"][k], str(st())[:200])
        page.wait_for_timeout(4000)
        check(("".join(js("[...document.querySelectorAll('#shadow-strip .shadow-slot.is-on')].map(n => n.textContent)")))[-2:] == letters,
              "the strip records %s" % letters)
    check(not js("document.getElementById('shadow-word-game').classList.contains('is-locked')"), "the word unlocks after the third scene")

    # Part III: the word
    js("document.getElementById('shadow-word-input').value = 'WAYSAL'; document.getElementById('btn-shadow-speak').click()"); page.wait_for_timeout(200)
    check(not st()["done"] and "order" in text("shadow-word-feedback"), "the right letters in the wrong order are refused, with a word on the order")
    js("document.getElementById('shadow-word-input').value = ' always '"); page.press("#shadow-word-input", "Enter"); page.wait_for_timeout(600)
    check(get("order_shadow_theatre_completed") == "true" and st()["done"], "ALWAYS opens the prompter's box")
    check(get("order_glyph_l") is not None or js("!window.EclipseGlyphCard"), "the glyph L is granted (when the glyph module is there)")
    js(S + ".skipCine()"); page.wait_for_timeout(2600)
    for _ in range(12):
        if js(S + ".rewardOpen()"): break
        page.wait_for_timeout(500)
    check(js(S + ".rewardOpen()") and "Fragment VI" in text("modal-shadow-theatre") and "Twin Disc" in text("modal-shadow-theatre"),
          "the reward shows Fragment VI and the Twin Disc")
    check(js(S + ".world()")["shard"], "Fragment VI has risen out of the prompter's box")
    card = js("window.STAGE_CARDS[45]()")
    check("VOW IS SPOKEN" in card.get("status", ""), "the card on the map says the vow is spoken", card.get("status"))

    # the door closes and reopens on the finished theatre
    page.keyboard.press("Escape"); page.wait_for_timeout(300); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    js("window.STAGE_OPENERS[45]()"); page.wait_for_timeout(1200)
    check(modal_open() and st()["done"] and js("getComputedStyle(document.getElementById('shadow-victory')).display") != "none", "revisited, the theatre stays won")
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    errors = [e for e in errors if "shadow_theatre_preview" not in e]
    check(not errors, "Station 25 runs without errors", "; ".join(errors[:5]))
    ctx.close()
