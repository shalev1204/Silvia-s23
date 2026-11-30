# Station 30 · The Burnt Chart: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, stage_page, stage_wire_seed,
# check, BASE, WEB). Paste it next to test_peaks_map and call it from main(). It opens the room through PEAK_OPENERS[50]
# (the Field Wire beats and the card on the dome are the lead's to test). Every piece the test lays by hand is laid with real
# mouse events (a drag, the wheel, a drag by the burnt edge) or real keys; the hook only reads where things are on the screen.
def test_burnt_chart(browser):
    print("\nNN. Station 30 · The Burnt Chart: eight burnt pieces, six studs, the light through the pin-hole")
    # the bearing of the next room is in none of the room's markup or styles, and in the script only inside Aurelia's line
    src = open(os.path.join(WEB, "hub/js/stations/s30-burnt-chart.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s30-burnt-chart.css"), encoding="utf-8").read()
    check(src.count("41°") == 1 and "41°" not in css and not re.search(r"\b41\b", src.replace("41°", "")), "the bearing is written once in the room's script (her line), and nowhere else")
    banned = ("ballet", "theatre", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber ", "pope" + "-e")
    check(not [b for b in banned if b in (src + css).lower().replace("'december'", "")], "the room names no city, no gift, no date of the last month and no masked man")

    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true",
            "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen"}
    # the door: shut while the watch after Station 29 runs, open once it is over
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_49=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[50]") == "function" and js("typeof window.PEAK_CARDS[50]") == "function", "Station 30 registers its door and its card on node 50")
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(50) > 0")
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(700)
    check((not watch) or (js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") == "none" and js("window.PEAK_CARDS[50]().state") == "shut"),
          "while the watch runs the chart room stays shut")
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_49=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__burntchart.state()")
    world = lambda: js("window.__burntchart.world()")
    pcs = lambda: {p["id"]: p for p in js("window.__burntchart.pieces()")}
    studs = lambda: {s["star"]: s for s in js("window.__burntchart.studs()")}
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    said = lambda: js("document.getElementById('modal-burnt-chart').innerText")
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(4200)   # the brass iris of the frame covers the first three seconds
    w3 = world()
    check(js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") != "none" and w3.get("gl") and st()["count"] == 0 and len(pcs()) == 8,
          "the chart room opens in 3D: eight loose pieces round the light table", str(w3)[:160])
    own = {n: js("([x, y]) => window.__burntchart.owner(x, y)", q["at"]) for n, q in studs().items()}
    check(own == {"Polaris": "polaris", "Vega": "vega", "Deneb": "deneb", "Altair": "altair", "Arcturus": "arcturus", "Aldebaran": "aldebaran"},
          "each of the six stars of the page lies on a piece of its own", str(own))
    check(js("document.querySelectorAll('#burntchart-table .burntchart-lines li').length") == 6 and "small slanted box of four stars" in text("burntchart-table") and "They join by their lines." in text("burntchart-table"),
          "the panel shows Hermes's whole table of six lines and the rule, as printed")
    check("41" not in said() and not any(p["placed"] for p in pcs().values()), "nothing is laid and no bearing is written before the chart is whole")
    t = st()["tol"]
    check(9 <= t["px"] <= 12 and t["deg"] == 6, "a piece settles within about ten pixels and six degrees", str(t))

    def drag(a, b, up=True, steps=14):
        page.mouse.move(a[0], a[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(28)
        page.wait_for_timeout(260)
        if up:
            page.mouse.up(); page.wait_for_timeout(300)

    def hole_to(pid, star):   # slide a piece by its vellum until its pin-hole lies on the stud of `star`
        for _ in range(3):
            p = pcs()[pid]; s = studs()[star]["screen"]; a = p["grip"]
            drag(a, [a[0] + s[0] - p["holeAt"][0], a[1] + s[1] - p["holeAt"][1]])
            if pcs()[pid]["caught"] == star:
                return True
        return False

    def wheel_true(pid):   # turn the piece under the pointer with the wheel until it lies true
        for _ in range(70):
            p = pcs()[pid]
            if p["placed"] or abs(p["want"]) < 1.5:
                break
            page.mouse.move(p["grip"][0], p["grip"][1]); page.mouse.wheel(0, max(-100, min(100, -p["want"] / 0.04))); page.wait_for_timeout(70)
        page.wait_for_timeout(800)
        return pcs()[pid]["placed"]

    # the gesture: a real drag slides Polaris on to the middle stud; the light comes up at once; the wheel turns it true
    check(hole_to("polaris", "Polaris") and js("window.__burntchart.gestureSeen()"), "a drag slides Polaris until its pin-hole drops on the middle stud", str(pcs()["polaris"])[:200])
    page.wait_for_timeout(500)
    check(studs()["Polaris"]["lit"] > 0.5 and not pcs()["polaris"]["placed"], "the pole star lights at once, before its piece is turned true")
    check(wheel_true("polaris") and st()["placed"] == ["polaris"] and get("order_burnt_chart_placed") == '["polaris"]' and "Little Bear" in text("burntchart-feedback"),
          "the wheel turns it on its stud until it settles; it is kept, and the panel says the printed line", text("burntchart-feedback"))
    # a wrong stud: the hole stays dark, one quiet count, nothing else
    check(hole_to("vega", "Deneb"), "Vega's pin-hole drops on Deneb's stud just as well")
    s = st()
    check(s["wrongRests"] == 1 and get("order_hint_s30-stars_fails") == "1" and "stays dark" in text("burntchart-feedback") and studs()["Deneb"]["lit"] < 0.1 and s["count"] == 1,
          "left on a wrong stud: dark, one quiet count for the hints, no fail screen", text("burntchart-feedback"))
    # its own stud at the wrong turn says the same and counts nothing; dragged round by its burnt edge it settles under the hand
    check(hole_to("vega", "Vega") and st()["wrongRests"] == 1 and "stays dark" in text("burntchart-feedback"), "on its own stud at the wrong turn it is dark too, and not counted")
    p = pcs()["vega"]; c = studs()["Vega"]["screen"]; a = p["rim"]
    rad = math.hypot(a[0] - c[0], a[1] - c[1]); a0 = math.atan2(a[1] - c[1], a[0] - c[0]); turn = -math.radians(p["rot"]); n = max(8, int(abs(p["rot"]) / 3))
    page.mouse.move(a[0], a[1]); page.wait_for_timeout(150); page.mouse.down(); page.wait_for_timeout(150)
    for k in range(1, n + 1):
        page.mouse.move(c[0] + rad * math.cos(a0 + turn * k / n), c[1] + rad * math.sin(a0 + turn * k / n)); page.wait_for_timeout(30)
    page.wait_for_timeout(800); page.mouse.up(); page.wait_for_timeout(1800)
    check(pcs()["vega"]["placed"] and world()["rays"] == 2 and world()["names"] == 2, "turned by its burnt edge, Vega settles: two rays, two names engraved (the path without sound)", str(pcs()["vega"])[:200])
    # the keyboard's way: Tab to a piece, Q/E to turn it, the arrows to slide it
    js("document.getElementById('burntchart3d-stage').focus()")
    for _ in range(10):
        if st()["selected"] == "deneb":
            break
        page.keyboard.press("Tab"); page.wait_for_timeout(120)
    r = pcs()["deneb"]["want"]
    for _ in range(int(abs(r) // 15)):
        page.keyboard.press("Shift+" + ("KeyQ" if r > 0 else "KeyE"))
    r = pcs()["deneb"]["want"]
    for _ in range(int(round(abs(r) / 3))):
        page.keyboard.press("KeyQ" if r > 0 else "KeyE")
    page.wait_for_timeout(200); js("window.__burntchart.settle()")
    for coarse in (True, False, False):
        p = pcs()["deneb"]
        if p["placed"]:
            break
        step = 0.1 if coarse else 0.02
        for axis, neg, pos in ((0, "ArrowLeft", "ArrowRight"), (1, "ArrowUp", "ArrowDown")):
            d = p["stud"][axis] - p["hole"][axis]
            for _ in range(int(abs(d) / step + (0 if coarse else 0.5))):
                page.keyboard.press(("Shift+" if coarse else "") + (pos if d > 0 else neg))
        page.wait_for_timeout(150); js("window.__burntchart.settle()")
    page.wait_for_timeout(800)
    check(pcs()["deneb"]["placed"], "Deneb is laid with the keys alone", str(pcs()["deneb"])[:200])
    # a piece without a star in its place before its neighbours are down: it waits
    pl = pcs()["plough"]
    check(js("([x, y]) => window.__burntchart.pose('plough', x, y, 0)", pl["target"]) is False and pcs()["plough"]["fits"] == "wait" and "nothing to join" in text("burntchart-feedback"),
          "the Plough in its place with too few neighbours waits", text("burntchart-feedback"))
    for pid, star in (("altair", "Altair"), ("arcturus", "Arcturus"), ("aldebaran", "Aldebaran")):
        check(hole_to(pid, star) and wheel_true(pid), "%s laid with a drag and the wheel" % star, str(pcs()[pid])[:200])
    page.wait_for_timeout(1500)
    check(pcs()["plough"]["placed"], "with its neighbours down, the Plough that was waiting in its place joins by itself")
    check(st()["count"] == 7 and world()["rays"] == 6 and "41" not in said(), "seven lie true, six rays, and still no bearing")
    # the last piece: the W, slid to its place and turned
    p = pcs()["cass"]; tgt = js("([x, y]) => window.__burntchart.screenOf(x, y)", p["target"]); a = p["grip"]
    drag(a, [a[0] + tgt[0] - p["at"][0], a[1] + tgt[1] - p["at"][1]])
    check(wheel_true("cass"), "the W joins by its lines", str(pcs()["cass"])[:200])
    page.wait_for_timeout(1800)
    s = st()
    check(s["done"] and get("order_burnt_chart_completed") == "true" and s["wrongRests"] == 1, "the chart is whole", str(s)[:200])
    check(js("window.__burntchart.cine()"), "the closing film plays"); js("window.__burntchart.skipCine()"); page.wait_for_timeout(600)
    wd = world()
    check(wd["drawK"] == 1 and wd["markK"] == 1 and wd["marginK"] == 1, "the figures are drawn in light, the year is marked, her line is written", str(wd)[:160])
    for _ in range(20):
        if js("window.__burntchart.rewardOpen()"):
            break
        page.wait_for_timeout(400)
    rw = js("(document.querySelector('.burntchart-reward') || {innerText: ''}).innerText")
    check(js("window.__burntchart.rewardOpen()") and "The Vow Chart" in rw and "41°" in rw and "II looks to us" in text("burntchart-margin"), "the reward: the Vow Chart, and Aurelia's line with the bearing", rw[:200])
    check(js("window.PEAK_CARDS[50]().state") == "won", "the card of the room on the dome is won")
    bad = [e for e in errors if "item_vow_chart" not in e and "the-burnt-chart.webp" not in e and "status of 404" not in e]
    check(not bad, "no page or console errors in the chart room", "; ".join(bad)[:300])
    ctx.close()

    # reduced motion: no films; the room still ends, by the hook's own way of laying a piece
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base, "order_peak_won_at_49": str(old), "order_burnt_chart_cine_intro": ""}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(1500)
    check(not js("window.__burntchart.cine()"), "with reduced motion no film plays")
    for pid in ("polaris", "vega", "deneb", "altair", "arcturus", "aldebaran", "cass", "plough"):
        js("id => window.__burntchart.lay(id)", pid); page.wait_for_timeout(150)
    page.wait_for_timeout(600)
    check(js("window.__burntchart.state().done") and not js("window.__burntchart.cine()") and js("window.__burntchart.world().marginK") == 1, "and the chart still ends whole, with her line simply there")
    ctx.close()
