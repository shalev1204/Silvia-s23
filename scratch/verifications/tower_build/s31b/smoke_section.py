# The bridge memory (hub/js/stations/s31b-bridge-memory.js): a section for scripts/audit/web_smoke.py, written with its helpers
# (new_page, stage_page, stage_wire_seed, check, BASE, WEB). Paste it next to test_burnt_chart and call it from main().
# It is not a station: the test calls window.BridgeMemory.play() on the Hub as Station 31 will. The scene keeps its own clock, so
# the test moves it with the hook's frames(n) and never waits on fixed sleeps; the run and the throws are made with the real mouse.
def test_bridge_memory(browser):
    print("\nNN. The bridge memory (the scene inside Station 31): the fire, the run on the stone bridge, the one throw, the fall, four lines on a pale ground")
    src = open(os.path.join(WEB, "hub/js/stations/s31b-bridge-memory.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s31b-bridge-memory.css"), encoding="utf-8").read()
    LINES = ["I went back into the fire for his charts. I would go back again.",
             "He called my name from the edge until dark. I heard every time. I could not make a sound.",
             "The Servant found me days later, walking the dry river with the disc in my arms, and I did not know my own name. I know it now.",
             "I thought the gorge had kept you. It only kept you waiting."]
    check(all(src.count(l) == 1 for l in LINES), "the four approved lines are in the scene, each once, word for word")
    banned = ("ballet", "theatre", "theater", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber", "pope" + "-e", "blood", "scream", "death", "dead", "corpse")
    check(not [b for b in banned if re.search(r"\b" + re.escape(b), (src + css).lower())], "the scene names no city, no gift, no masked man, and never a death")
    check(not re.search(r"\b(ropes?|planks?|lantern|snow|stars|night)\b", (src + css).lower()), "the Southern Bridge is stone at noon: no rope, no plank, no lantern, no snow, no night")

    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true"}
    ctx, page, errors = stage_page(browser, base)
    js = page.evaluate
    st = lambda: js("window.__bridgememory.state()")
    world = lambda: js("window.__bridgememory.world()")
    F = lambda n: js("n => window.__bridgememory.frames(n, 1 / 30)", n)
    def run_until(cond, cap=120, n=6):   # move the scene's clock until `cond(state)`; never a fixed wait
        for _ in range(cap):
            s = st()
            if cond(s): return s
            F(n)
        return None
    check(js("['play', 'playing', 'seen', 'reset'].every(k => typeof window.BridgeMemory[k] === 'function')") and js("!window.BridgeMemory.playing() && !window.BridgeMemory.seen()"),
          "window.BridgeMemory offers play, playing, seen and reset; nothing has played yet")
    check(js("!document.getElementById('bridge-memory')") and "bridge-memory" not in open(os.path.join(WEB, "index.html"), encoding="utf-8").read().replace("s31b-bridge-memory", ""),
          "the scene has no markup in index.html: it builds its own overlay")
    canv0 = js("document.querySelectorAll('canvas').length")
    js("window.__keys = []; document.addEventListener('keydown', e => window.__keys.push(e.key)); window.__got = null")
    check(js("window.BridgeMemory.play({ from: 's31', onDone: r => { window.__got = r; } })") is True and js("window.BridgeMemory.play({})") is False, "play() starts it once; a second call while it plays is refused")
    s = st()
    check(s["playing"] and s["stage"] == "fire" and s["mode"] == "live" and s["gl"] and s["from"] == "s31" and not s["skip"], "it opens on the fire, in 3D, with no Skip the first time", str(s)[:200])
    check(js("(() => { const r = document.getElementById('bridge-memory'); return r.parentNode === document.body && +getComputedStyle(r).zIndex > 1000040 && r.getBoundingClientRect().width >= innerWidth && r.getAttribute('role') === 'dialog'; })()"),
          "the overlay is a dialog over the whole window, above every modal of the Hub")
    F(80)
    check(js("+document.querySelector('.bm-date').style.opacity") > 0.8 and js("document.querySelector('.bm-date').textContent") == "Autumn 1971.", "«Autumn 1971.» is the one line of the opening")
    page.keyboard.press("Escape"); page.keyboard.press("j")
    check(st()["playing"] and js("window.__keys.length") == 0, "Escape does not skip a first visit, and no key reaches the Hub underneath")
    s = run_until(lambda s: s["stage"] == "run" and s["ghost"] == "run")
    check(s is not None and js("+document.querySelector('.bm-date').style.opacity") < 0.05, "the bridge: the date is gone, and a ghost hand shows how to run", str(st())[:160])

    # the run, with the real mouse: let go on the first wave, run through the second, let go on the third
    page.mouse.move(640, 560); page.mouse.down()
    s = run_until(lambda s: s["wave"]["phase"] == "warn")
    check(s is not None and s["holding"] and s["u"] >= js("window.__bridgememory.data.waves[0]") and s["steps"] > 3, "press and hold makes her run across the stone deck", str(st())[:200])
    F(14); s = st()
    check(s["ghost"] == "letgo" and js("document.getElementById('bridge-memory').classList.contains('is-tremor')") and "tremor" in s["heard"], "a tremor is announced: the rumble is asked for, the edges of the picture shake, «Let go» shows once")
    page.mouse.up()
    s = run_until(lambda s: s["wave"]["n"] == 1 and not s["wave"]["phase"])
    check(s is not None and s["stumbles"] == 0, "letting go in time, she steadies herself against the parapet and the wave passes")
    page.mouse.down()
    s = run_until(lambda s: s["wave"]["n"] == 2 and not s["wave"]["phase"]); u2 = s and s["u"]
    check(s is not None and s["stumbles"] == 1 and u2 > 0.28, "running through a wave costs one stumble and a few steps, never more", str(st())[:200])
    s = run_until(lambda s: s["wave"]["n"] == 2 and s["wave"]["phase"] == "warn"); F(12); page.mouse.up()
    run_until(lambda s: s["wave"]["n"] == 3); page.mouse.down()
    s = run_until(lambda s: s["stage"] == "break")
    check(s is not None and s["stumbles"] == 1 and s["u"] >= js("window.__bridgememory.data.breakAt") - 0.001, "three steps from him the keystone of the middle arch breaks", str(st())[:160])
    page.mouse.up()
    s = run_until(lambda s: s["stage"] == "throw"); w3 = world()
    check(s is not None and s["slow"] < 0.06 and w3["hands"] and w3["caseInHands"] and not w3["her"] and "stone_break" in s["heard"] and "rope_snap" not in s["heard"] and "high_note" in s["heard"],
          "time almost stops: the case is in her hands, the stone break and the one high note were asked for", str(w3)[:200])
    hm = js("window.__bridgememory.hermesAt()")
    check(bool(hm) and 0 < hm[0] < 1280 and 0 < hm[1] < 500, "he stands in the picture, on the far edge of the broken arch", str(hm))

    # the throw: a real drag that falls short, then a real drag that reaches
    def sling(dx, dy):
        page.mouse.move(640, 430); page.mouse.down()
        for k in range(1, 9): page.mouse.move(640 + dx * k / 8, 430 + dy * k / 8)
        F(4); s1 = st(); a = world()["arc"]; page.mouse.up(); return s1, a
    s1, arc = sling(4, 100)
    check(0.2 < s1["power"] < 0.5 and arc, "a short pull back shows a short arc of light", str(s1["power"]))
    s = run_until(lambda s: s["sub"] == "steady")
    check(s is not None and s["throws"] == 1 and s["stage"] == "throw" and js("document.getElementById('bridge-memory').classList.contains('is-steady')"), "a throw that falls short is not lost: the memory steadies")
    s = run_until(lambda s: s["sub"] == "aim" and s["short"] == 1)
    check(s is not None and world()["caseInHands"] and s["need"] < 0.5 and not re.search(r"wrong|fail|missed|try again", js("document.getElementById('bridge-memory').innerText").lower()),
          "the moment comes again, kinder, and no word says she was wrong")
    s1, arc = sling(-40, 250)
    check(s1["power"] > 0.8 and s1["angle"] > 3 and arc, "a long pull, down and to the left, aims far and a little to the right", str((s1["power"], s1["angle"])))
    s = run_until(lambda s: s["stage"] == "fall")
    check(s is not None and s["throws"] == 2 and "case_throw" in s["heard"] and "case_caught" in s["heard"], "any throw that reaches lands in his arms", str(st())[:160])
    F(20); check(world()["heldByHim"], "he holds the case")
    s = run_until(lambda s: s["stage"] != "fall" or s["t"] > 4.2); w3 = world()
    check(s["stage"] == "fall" and w3["cam"][1] < -1 and not w3["her"] and not w3["hands"] and w3["sheets"] > 0 and js("+document.querySelector('.bm-name').style.opacity") > 0.5 and js("document.querySelector('.bm-name').textContent") == "Aurelia!",
          "she falls without a body ever shown: the picture tilts to the red sky, her maps whirl away, his voice calls her name once", str(w3)[:200])
    s = run_until(lambda s: s["stage"] == "lines" and s["line"] == 0)
    check(s is not None and not s["gl"] and s["white"] == 1 and s["dawn"] == 1, "the sand rises, then white and a pale ground (the 3D scene is already given back)", str(st())[:140])
    for i, line in enumerate(LINES):
        run_until(lambda s, i=i: s["line"] == i); F(60)
        got = js("[document.querySelector('.bm-line').textContent, +document.querySelector('.bm-lines').style.opacity, document.querySelector('.bm-who').textContent, document.querySelector('.bm-sr').textContent]")
        check(got[0] == line and got[1] > 0.95 and got[2].lower().startswith("hermes" if i == 3 else "aurelia") and line in got[3], "line %d stands on the pale ground, whole, and is read out" % (i + 1), str(got)[:160])
        if i == 1:
            s = run_until(lambda s: s["line"] == 2, cap=60); check(s is not None, "a line left alone goes on by itself after six seconds")
        elif i == 2: page.keyboard.press("Space")
        else: page.mouse.click(640, 500)
    s = run_until(lambda s: not s["playing"], cap=60)
    check(s is not None and js("window.__got") == {"throws": 2, "skipped": False}, "it ends and tells Station 31 { throws: 2, skipped: false }", str(js("window.__got")))
    check(js("!document.getElementById('bridge-memory')") and js("document.querySelectorAll('canvas').length") == canv0 and js("localStorage.getItem('order_bridge_memory')") == "seen" and js("window.BridgeMemory.seen()"),
          "it leaves nothing behind (no overlay, no canvas) and is marked as seen")
    js("window.__keys = []"); page.keyboard.press("j")
    check(js("window.__keys") == ["j"], "the keys are the Hub's again")

    # a second visit: Skip, and Escape
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })"); F(20)
    check(st()["replay"] and js("(() => { const b = document.querySelector('.bm-skip'); return !b.hidden && b.getBoundingClientRect().height >= 44; })()"), "on a second visit a Skip button is there")
    page.keyboard.press("Escape")
    check(js("window.__got") == {"throws": 0, "skipped": True} and not js("window.BridgeMemory.playing()") and js("!document.getElementById('bridge-memory')"), "Escape (or Skip) ends a second visit at once: { throws: 0, skipped: true }", str(js("window.__got")))
    js("window.BridgeMemory.reset()"); check(not js("window.BridgeMemory.seen()"), "reset() forgets it")
    # with the keys alone: hold Space to run, hold Space to gather, let go to throw
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })")
    run_until(lambda s: s["stage"] == "run"); page.keyboard.down("Space"); F(40)
    check(st()["speed"] > 1.2, "holding Space makes her run"); page.keyboard.up("Space")
    js("window.__bridgememory.go('throw')"); F(30); page.keyboard.down("Space")
    s = run_until(lambda s: s["power"] > 0.9, cap=40); page.keyboard.up("Space"); s = run_until(lambda s: s["stage"] == "fall", cap=60)
    check(s is not None and s["throws"] == 1, "holding Space gathers the throw, letting go sends the case to him")
    js("window.BridgeMemory.reset()")
    check(not js("window.BridgeMemory.playing()") and js("!document.getElementById('bridge-memory')") and js("document.querySelectorAll('canvas').length") == canv0, "reset() while it plays takes the scene away whole")
    check(not errors, "no errors during the bridge memory", "; ".join(errors[:3]))
    ctx.close()

    # reduced motion: four still plates, the same lines, one button for the gesture
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__bridgememory.state()")
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })")
    s = st(); check(s["stage"] == "plate1" and s["mode"] == "still", "with reduced motion the memory is four still plates", str(s)[:140])
    seen_btn = []
    for n in (1, 2):
        js("window.__bridgememory.frames(20, 1 / 30)"); seen_btn.append(js("(() => { const b = document.querySelector('.bm-go'); return !b.hidden && b.textContent === 'Go on' && document.querySelector('.bm-throw').hidden; })()")); page.click(".bm-go")
    js("window.__bridgememory.frames(20, 1 / 30)"); s = st()
    check(all(seen_btn) and s["stage"] == "plate3" and js("(() => { const b = document.querySelector('.bm-throw'); return !b.hidden && b.textContent === 'Throw the case' && b.getBoundingClientRect().height >= 44 && document.activeElement === b; })()"),
          "the third plate has one button, «Throw the case», under the fingers")
    page.keyboard.press("Enter"); js("window.__bridgememory.frames(20, 1 / 30)"); s = st()
    check(s["stage"] == "plate4" and s["throws"] == 1 and not js("document.getElementById('bridge-memory').classList.contains('is-tremor')"), "one press throws the case; nothing shakes, nothing slows", str(s)[:140])
    for i, line in enumerate(LINES):
        for _ in range(80):
            if st().get("line") == i: break
            js("window.__bridgememory.frames(10, 1 / 30)")
        js("window.__bridgememory.frames(30, 1 / 30)")
        check(js("document.querySelector('.bm-line').textContent") == line, "plate line %d" % (i + 1)); page.keyboard.press("Space")
    for _ in range(60):
        if not st()["playing"]: break
        js("window.__bridgememory.frames(10, 1 / 30)")
    check(js("window.__got") == {"throws": 1, "skipped": False}, "the plates end with { throws: 1, skipped: false }", str(js("window.__got")))
    # and without WebGL at all: the same four plates, painted
    js("window.BridgeMemory.reset(); window.__bridgememory.force('flat'); window.BridgeMemory.play({})"); s = st()
    check(s["mode"] == "flat" and not s["gl"] and js("(() => { const c = document.querySelector('.bm-plate'); return !c.hidden && c.width > 300; })()"), "without WebGL the plates are painted, and the scene still plays", str(s)[:140])
    js("window.__bridgememory.force(null); window.BridgeMemory.reset()")
    check(not errors, "no errors in the still plates", "; ".join(errors[:3]))
    ctx.close()
