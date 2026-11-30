def test_peaks_map(browser):
    print("\n73. Tower I, the return: the fourth path, the dome and its watches, and the brass iris")
    PEAKS = ("(() => { const t = document.getElementById('btn-tab-path-peaks'), w = document.getElementById('peaks-map-canvas-wrap');"
             " return { tab: !!t && getComputedStyle(t).display !== 'none', path: document.documentElement.dataset.mapPath, shown: !!w && getComputedStyle(w).display !== 'none',"
             " rows: [...document.querySelectorAll('.td-row')].map(r => r.innerText.replace(/\\n+/g, ' | ')), title: (document.getElementById('insp-title') || {}).innerText || '',"
             " count: (document.getElementById('path-count-peaks') || {}).innerText || '', gores: [...document.querySelectorAll('.td-gore')].map(g => g.getAttribute('class')),"
             " crown: (document.querySelector('.td-crown') || { getAttribute() { return ''; } }).getAttribute('class'), lamp: !!document.querySelector('.td-lamp') }; })()")
    now = int(time.time() * 1000)
    # before the mirror is whole there is no fourth path
    ctx, page, errors = stage_page(browser, stage_wire_seed(64, 8, [25, 33, 41, 49, 57]))
    st = page.evaluate(PEAKS)
    check(not st["tab"] and st["path"] != "peaks" and not st["shown"], "with eight fragments the return to Tower I stays hidden", str(st)[:160])
    ctx.close()
    # the mirror whole: the card of the fourth path appears, and she is still on the Stage until she opens it
    seed = stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65])
    ctx, page, errors = stage_page(browser, seed)
    st = page.evaluate(PEAKS)
    check(st["tab"] and st["path"] == "stage", "with the mirror whole its card appears beside the other three, and the map does not move by itself", str(st)[:160])
    page.click("#btn-tab-path-peaks"); page.wait_for_timeout(400)
    iris = page.evaluate("(() => { const c = document.querySelector('#peaks-map-canvas-wrap > .tower-iris'); if (!c) return null; const r = c.getBoundingClientRect(), w = c.parentNode.getBoundingClientRect();"
                         " return { first: c.classList.contains('is-first'), clicks: getComputedStyle(c).pointerEvents, covers: r.width >= w.width - 12 && r.height >= w.height - 12, frost: !!c.querySelector('.ti-frost') }; })()")
    check(bool(iris) and iris["first"] and iris["clicks"] == "none" and iris["covers"] and iris["frost"],
          "the map opens behind a brass iris over frosted glass, and the iris never takes a click", str(iris))
    st = page.evaluate(PEAKS)
    check(st["path"] == "peaks" and st["shown"] and len(st["rows"]) == 4 and st["rows"][0] == "I | The Cold Dome | Hermes is at the door" and st["rows"][3].endswith("No road down yet"),
          "the dome shows its three rooms and the last door: the first is open, the rest are dark", str(st["rows"]))
    check(st["title"] == "The Cold Dome" and st["count"].startswith("0 of 4"), "the card under the map is the room she should go to", st["title"] + " / " + st["count"])
    check(len(st["gores"]) == 3 and "is-open" in st["gores"][0] and "is-shut" in st["gores"][1] and "is-shut" in st["crown"], "three gores of copper and a crown, lit by their state", str(st["gores"]))
    page.wait_for_timeout(3300)
    check(page.evaluate("!document.querySelector('.tower-iris')"), "the iris opens and is gone")
    page.click(".td-gore[data-node='50']"); page.wait_for_timeout(500)
    toast = page.evaluate("(document.querySelector('.desert-toast-banner.show') || {}).textContent || ''")
    check("still dark" in toast and page.evaluate("document.getElementById('insp-title').innerText") == "The Burnt Chart", "a dark room says so and shows its card", toast)
    check(page.evaluate("window.TowerFrame.sound('iris_open')") is False and page.evaluate("typeof window.TowerFrame.call") == "function",
          "until the recorded sounds are installed the frame asks the server for nothing")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    check(page.evaluate(PEAKS)["path"] == "peaks", "the Hub opens again on the path she left")
    check(not errors, "no JS errors on the map of the dome", "; ".join(errors[:3]))
    ctx.close()
    # a room won 30 minutes ago: the next one keeps its watch
    ctx, page, errors = stage_page(browser, dict(seed, order_active_map_path="peaks", order_cold_dome_completed="true", order_peak_won_at_49=str(now - 30 * 60000)))
    st = page.evaluate(PEAKS)
    check("is-won" in st["gores"][0] and "is-watch" in st["gores"][1] and st["rows"][1].startswith("II | The Burnt Chart | The watch ends in 1 h 3") and st["lamp"],
          "after a room is won the next keeps a watch of its own hours, with a lamp that burns down", str(st["rows"][:2]))
    check(page.evaluate("document.getElementById('insp-btn-primary').getAttribute('aria-disabled')") == "true", "its door stays shut while the watch lasts")
    ctx.close()
    # the three rooms won: the crown opens on the last door
    ctx, page, errors = stage_page(browser, dict(seed, order_active_map_path="peaks", order_cold_dome_completed="true", order_burnt_chart_completed="true",
                                                   order_alignment_completed="true", order_peak_watch_skipped_52="true"))
    st = page.evaluate(PEAKS)
    check(all("is-won" in g for g in st["gores"]) and "is-open" in st["crown"] and st["rows"][3] == "IV | The Fourth Door | A lamp is lit below" and st["title"] == "The Fourth Door",
          "with the dome lit the crown opens on the fourth door", str(st["rows"]) + " " + st["crown"])
    check(not errors, "no JS errors with the dome lit", "; ".join(errors[:3]))
    ctx.close()
    # reduced motion: no iris
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **seed, "order_active_map_path": "peaks"}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(1500)
    check(page.evaluate("!document.querySelector('.tower-iris')") and page.evaluate(PEAKS)["shown"], "with reduced motion the map is simply there")
    ctx.close()
