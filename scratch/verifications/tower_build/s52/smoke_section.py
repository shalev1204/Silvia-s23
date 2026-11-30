# The Fourth Door (Tower I, node 52): a section for scripts/audit/web_smoke.py, written with its helpers (stage_page, stage_wire_seed,
# check, BASE, WEB). Paste it next to test_burnt_chart and call it from main(). It opens the room through PEAK_OPENERS[52] (the Field
# Wire beats and the card on the dome are the lead's to test). The call is knocked with the real Space bar (taps and holds), the rings
# are turned with real keys; the hook only says where things are and how many clicks a ring is from its place, never what it should
# show (Rule 9).
def test_fourth_door(browser):
    print("\nNN. The Fourth Door: the call on the bronze, six rings to her name, the Vault, the end of the game")
    src = open(os.path.join(WEB, "hub/js/stations/s52-fourth-door.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s52-fourth-door.css"), encoding="utf-8").read()
    # the name in the Order's numbers is written once, in one constant, and nowhere else
    m = re.search(r"NAME_RINGS = \[([^\]]+)\]", src)
    check(src.count("NAME_RINGS = [") == 1 and m and src.count(m.group(1)) == 1 and m.group(1) not in css,
          "the door's six numbers live in one constant of the script, and nowhere else")
    banned = ("bal" + "let", "thea" + "tre", "ope" + "ra", "nut" + "cracker", "vien" + "na", "decem" + "ber", "pope" + "-e", "azimuth", "mucro", "stereographic", "tympan", "hermit")
    low = (src + css).lower()
    check(not [b for b in banned if b in low], "the room names no city, no gift, no date of the last month, no masked man and no banned word")
    check(low.count("ticket") == 1 and "none of them was ever a ticket. they were the way here." in low, "the one approved line of Aurelia is the only one with that word")
    check("EclipseMirrorSpeaker" not in src, "the Mirror Speaker's line is the room's own (no call to EclipseMirrorSpeaker)")

    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true",
            "order_burnt_chart_completed": "true", "order_alignment_completed": "true",
            "order_fourth_door_cine_intro": "seen", "order_fourth_door_cine_open": "seen", "order_fourth_door_howto": "seen"}
    # the door: shut before the Alignment, shut while the watch after it runs, open once it is over
    ctx, page, errors = stage_page(browser, dict(base, order_alignment_completed="false"))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[52]") == "function" and js("typeof window.PEAK_CARDS[52]") == "function", "the room registers its door and its card on node 52")
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(700)
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") == "none" and js("window.PEAK_CARDS[52]().state") == "shut",
          "before the Alignment the door stays shut")
    ctx.close()
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_51=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(52) > 0")
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(700)
    check((not watch) or js("getComputedStyle(document.getElementById('modal-fourth-door')).display") == "none", "while the watch runs the door stays shut")
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_51=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__fourthdoor.state()")
    kb = page.keyboard
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(4200)   # the brass iris of the frame covers the first three seconds
    w3 = js("window.__fourthdoor.world()")
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none" and w3.get("gl") and st()["phase"] == "call",
          "the door opens in 3D, at the call", str(w3)[:160])
    page.focus("#fourthdoor3d-stage"); page.wait_for_timeout(2600)
    # a wrong call: two taps, then silence
    for _ in range(2): kb.down(" "); page.wait_for_timeout(80); kb.up(" "); page.wait_for_timeout(200)
    page.wait_for_timeout(2300)
    check(not st()["called"] and js("document.getElementById('fourthdoor-call-feedback').innerText"), "a wrong rhythm: nothing moves, and Aurelia hums again")
    page.wait_for_timeout(3600)
    # the call: three short, a pause, two long
    for _ in range(3): kb.down(" "); page.wait_for_timeout(90); kb.up(" "); page.wait_for_timeout(190)
    page.wait_for_timeout(380); kb.down(" "); page.wait_for_timeout(560); kb.up(" "); page.wait_for_timeout(260); kb.down(" "); page.wait_for_timeout(560); kb.up(" ")
    page.wait_for_timeout(3400)
    check(st()["called"] and st()["phase"] == "rings" and get("order_fourth_door_called") == "true", "three short, a pause, two long: the six rings wake", st())
    check(len(js("window.__fourthdoor.rings()")) == 6 and all(not r["held"] for r in js("window.__fourthdoor.rings()")), "six rings, numbered 1 to 26, no letters")
    kb.press("Enter"); page.wait_for_timeout(600)
    check(st()["tries"] == 1 and st()["phase"] == "rings" and "The key is the one she answers to." in js("document.getElementById('modal-fourth-door').innerText"),
          "a wrong name: the door shivers and stays shut; Aurelia's line")
    for i in range(6):
        kb.press(str(i + 1)); g = js("window.__fourthdoor.gap()")[i]
        for _ in range(abs(g)): kb.press("ArrowUp" if g > 0 else "ArrowDown"); page.wait_for_timeout(20)
    page.wait_for_timeout(2400)
    s = st()
    check(s["done"] and s["phase"] == "vault" and get("order_fourth_door_completed") == "true" and get("order_vault_opened") == "true",
          "her name in the Order's numbers: the door opens on the Vault", s)
    check(js("[...document.querySelectorAll('.fourthdoor-pick b')].every(b => b.textContent === '·')"), "once open, the panel no longer shows the numbers of the rings")
    page.click("#btn-fourthdoor-clasp"); page.wait_for_timeout(900)
    if js("window.RelicUse && window.RelicUse.isOpen()"):
        page.click(".relic-tray .rt-cancel"); page.wait_for_timeout(900)
    check(get("order_vault_clasp"), "the clasp of the Book of Seekers opens", get("order_vault_clasp"))
    page.click("#btn-fourthdoor-sign"); page.wait_for_timeout(600); page.click(".fdp-type"); page.wait_for_timeout(200); page.click(".fdp-ok"); page.wait_for_timeout(6500)
    sig = get("order_vault_signature") or ""
    check(sig.startswith("data:image/png") and len(sig) < 20000 and st()["card"] == "is-sky", "she signs the last line; her figure of stars is drawn on the ceiling", len(sig))
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none" and not st()["card"], "Escape closes the card, not the room")
    page.click("#btn-fourthdoor-letter"); page.wait_for_timeout(600)
    check("It is waiting for you in his." in js("document.querySelector('.fourthdoor-card').innerText"), "the letter is folded and waiting (no picture asked of the server)")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    page.click("#btn-fourthdoor-envelope"); page.wait_for_timeout(600)
    check("To be opened on the day." in js("document.querySelector('.fourthdoor-card').innerText"), "the envelope stays sealed")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    page.click("#btn-fourthdoor-transmission"); page.wait_for_timeout(800)
    check("Hermes, out." in js("document.querySelector('.fourthdoor-card').innerText") and get("order_vault_transmission") == "true", "Hermes's last transmission")
    page.click(".fdc-thanks"); page.wait_for_timeout(1500)
    end = js("(document.querySelector('.fourthdoor-end') || {innerText: ''}).innerText")
    check("The Order thanks its Keeper." in end and (get("order_game_finished_at") or "").isdigit(), "the end of the game: The Order thanks its Keeper", end[:120])
    check(js("window.PEAK_CARDS[52]().state") == "won", "the card on the dome says won")
    page.click(".fde-leave"); page.wait_for_timeout(800)
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(1500)
    check(st()["phase"] == "vault" and st()["scene"] == "in" and js("getComputedStyle(document.getElementById('fourthdoor-victory')).display") != "none",
          "opened again: the Vault directly, as she left it")
    check(not [e for e in errors if "the-fourth-door.webp" not in e and "letter.jpg" not in e], "no errors in the Fourth Door", errors[:3])
    ctx.close()
