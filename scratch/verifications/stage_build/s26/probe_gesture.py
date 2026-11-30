"""Probe for the gesture of Station 26 (lift the candle), port 8907. Real pointer events on a Mac (1440x900) and a phone (390x844).
    python3 probe_gesture.py [mac|phone] [base|look|teach|keys|east]
Screenshots go to the scratchpad (gestures/s26)."""
import sys, os, json
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8907
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s26"
SEEN = {"order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen"}
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrors"


def walk(p, size, extra, tag, touch=False):
    vw, vh = SIZES[size]
    st = H.stage_state("s23", "s24", "s25", extra={"order_sheet_seal_45": "true", **extra})
    w = H.stage_walk(p, os.path.join(OUT, size + "_" + tag), st, PORT, vw, vh)
    w.open()
    w.js("window.STAGE_OPENERS[46]()"); w.wait(4200)
    return w


def touch_walk(p, tag, extra):
    """The phone with a finger: the same Walk, on a context that has touch (pointer events arrive with pointerType 'touch')."""
    import walk_common
    st = H.stage_state("s23", "s24", "s25", extra={"order_sheet_seal_45": "true", **extra})
    w = H.Walk.__new__(H.Walk)
    w.out = os.path.join(OUT, "phone_" + tag); os.makedirs(w.out, exist_ok=True); w.errors = []; w.n = 0
    w.b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    w.ctx = w.b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2, service_workers="block")
    w.ctx.set_default_timeout(60000); w.ctx.set_default_navigation_timeout(120000)
    w.page = w.ctx.new_page(); pg = w.page
    pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
    pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
    pg.add_init_script("window.__wireFast = true")
    pg.add_init_script(walk_common.SEED % json.dumps(st)); pg.add_init_script(walk_common.LOG_JS)
    w.base = f"http://127.0.0.1:{PORT}"
    w.logf = open(os.path.join(w.out, "log.txt"), "a", encoding="utf-8")
    w.cdp = w.ctx.new_cdp_session(pg)
    w.open(); w.js("window.STAGE_OPENERS[46]()"); w.wait(4200)
    return w


def finger(w, kind, x=None, y=None):
    pts = [] if kind == "touchEnd" else [{"x": x, "y": y, "id": 1}]
    w.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": pts})


def touch(p, size):
    """A finger on the phone: hold on a bay (look), drag from Hermes and hold, sweep round while held, a tap (step), a flick (step)."""
    w = touch_walk(p, "touch", {**SEEN})
    w.js("window.__pt = []; document.getElementById('mirrors3d-canvas').addEventListener('pointerdown', e => window.__pt.push(e.pointerType))")
    w.wait(4500)   # the ghost hand has its turn
    r = w.js(M + ".route")
    for d in r[:2]:
        w.js(M + ".step('%s', {instant:false})" % d); w.wait(900)
    w.wait(600)
    p0, at = here(w)
    D = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
    for d in "SE":
        to = bay_xy(w, p0[0] + D[d][0], p0[1] + D[d][1])
        finger(w, "touchStart", to[0], to[1]); w.wait(1400)
        print("touch hold", d, w.js(M + ".look()"), "pointer:", w.js("window.__pt.slice(-1)[0]")); w.shot("touch_hold_" + d)
        finger(w, "touchEnd"); w.wait(500)
    print("touch: paces", w.js(M + ".paces()"), "bumps", w.get("order_hall_of_mirrors_bumps"), "seen", w.get("order_hall_of_mirrors_gesture_seen"))
    # drag from Hermes to the south, hold, then sweep round to the east without lifting the finger
    s_ = bay_xy(w, p0[0], p0[1] + 1); e_ = bay_xy(w, p0[0] + 1, p0[1])
    finger(w, "touchStart", at[0], at[1]); w.wait(80)
    for i in range(1, 7):
        finger(w, "touchMove", at[0] + (s_[0] - at[0]) * i / 6, at[1] + (s_[1] - at[1]) * i / 6); w.wait(40)
    w.wait(1200); print("touch drag S:", w.js(M + ".look()"))
    for i in range(1, 9):
        finger(w, "touchMove", s_[0] + (e_[0] - s_[0]) * i / 8, s_[1] + (e_[1] - s_[1]) * i / 8); w.wait(40)
    w.wait(900); print("touch sweep to E:", w.js(M + ".look()")); w.shot("touch_sweep_E")
    finger(w, "touchEnd"); w.wait(600); print("touch released:", w.js(M + ".look()"), "paces", w.js(M + ".paces()"))
    n_ = bay_xy(w, p0[0], p0[1] - 1)
    finger(w, "touchStart", n_[0], n_[1]); w.wait(70); finger(w, "touchEnd"); w.wait(900)
    print("touch tap N:", w.js(M + ".pos()"), w.js(M + ".paces()"))
    p1, at = here(w)
    finger(w, "touchStart", at[0] + 60, at[1] + 60)      # (each call is a round trip of some 70 ms: one move keeps it a flick)
    finger(w, "touchMove", at[0] + 60, at[1] - 10)
    finger(w, "touchEnd"); w.wait(900)
    print("touch flick N:", w.js(M + ".pos()"), w.js(M + ".paces()"))
    # the pad under a thumb: held it is a look, tapped it is a step
    b = w.page.locator("#mirrors3d-pad .is-e").bounding_box()
    finger(w, "touchStart", b["x"] + 22, b["y"] + 22); w.wait(900); print("pad held:", w.js(M + ".look()"), "size", round(b["width"]), round(b["height"]))
    finger(w, "touchEnd"); w.wait(500); print("pad released: paces", w.js(M + ".paces()"), w.js(M + ".pos()"))
    print("phone touch errors:", w.errors); w.close()


def bay_xy(w, x, y):
    """Screen point of the middle of a bay's floor."""
    return w.js("(([x, y]) => { const b = %s.bayWorld(x, y); return %s.screenOf(b[0], 0, b[1]); })" % (M, M), [x, y])


def here(w):
    p = w.js(M + ".pos()")
    return p, bay_xy(w, p[0], p[1])


def hold(w, d, ms=1400, shot=None, drag=False):
    """Press and hold toward the neighbouring bay d of Hermes with the real mouse; returns what the room says of the look while held."""
    D = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}[d]
    p, at = here(w)
    to = bay_xy(w, p[0] + D[0], p[1] + D[1])
    m = w.page.mouse
    if drag:
        m.move(at[0], at[1]); m.down(); w.wait(60)
        for i in range(1, 9):
            m.move(at[0] + (to[0] - at[0]) * i / 8, at[1] + (to[1] - at[1]) * i / 8); w.wait(30)
    else:
        m.move(to[0], to[1]); m.down()
    w.wait(ms)
    st = w.js(M + ".look ? " + M + ".look() : null")
    if shot:
        w.shot(shot)
    m.up(); w.wait(500)
    return st


def base(p, size):
    w = walk(p, size, SEEN, "base")
    w.shot("gate")
    r = w.js(M + ".route")
    for d in r[:2]:
        w.js(M + ".step('%s', {instant:false})" % d); w.wait(800)
    w.wait(600); w.shot("pace2")
    w.js("(() => { const r = %s.route; for (let i = 2; i < 13; i++) %s.step(r[i]); %s.settle(); })()" % (M, M, M)); w.wait(1500)
    w.shot("east_pace13")
    print(size, "errors:", w.errors); w.close()


def look(p, size):
    """Real mouse: hold toward each neighbour at a few bays (glass, open, stone), a drag from Hermes, a tap, a flick."""
    w = walk(p, size, {**SEEN, "order_hall_of_mirrors_gesture_seen": "seen"}, "look")
    r = w.js(M + ".route")
    print(size, "gate E hold:", hold(w, "E", 1500, "gate_E_open"))
    print("  paces after hold:", w.js(M + ".paces()"), "pos", w.js(M + ".pos()"))
    for d in r[:2]:
        w.js(M + ".step('%s', {instant:false})" % d); w.wait(900)
    w.wait(700)
    for d in "NESW":
        print(size, "(1,2)", d, w.js(M + ".kindOf('%s')" % d), hold(w, d, 1500, "b12_" + d))
    print(size, "drag S:", hold(w, "S", 1300, "b12_drag_S", drag=True))
    print("  bumps:", w.get("order_hall_of_mirrors_bumps"), "fails:", w.get("order_hint_s26-west_fails"), "paces:", w.js(M + ".paces()"))
    # a tap on the north ring is a step; a flick east from Hermes is a step (into stone/glass or a way)
    p0, at = here(w); to = bay_xy(w, p0[0], p0[1] - 1)
    w.page.mouse.move(to[0], to[1]); w.page.mouse.down(); w.wait(70); w.page.mouse.up(); w.wait(900)
    print(size, "after tap N:", w.js(M + ".pos()"), w.js(M + ".paces()"))
    p0, at = here(w)
    m = w.page.mouse; m.move(at[0], at[1] - 20); m.down(); m.move(at[0], at[1] - 50, steps=3); m.up(); w.wait(900)
    print(size, "after flick N:", w.js(M + ".pos()"), w.js(M + ".paces()"))
    for d in "NESW":
        print(size, "(1,0)", d, w.js(M + ".kindOf('%s')" % d), hold(w, d, 1400, "b10_" + d))
    print(size, "errors:", w.errors); w.close()


def east(p, size):
    """The dark east half: the lifted candle at the false door and by the black glass."""
    w = walk(p, size, {**SEEN, "order_hall_of_mirrors_gesture_seen": "seen", "order_hall_of_mirrors_axis": "true"}, "east")
    w.js("(() => { const r = %s.route; for (let i = 0; i < 13; i++) %s.step(r[i]); %s.settle(); })()" % (M, M, M)); w.wait(2500)
    w.shot("b80_idle")
    for d in "NESW":
        print(size, "(8,0)", d, w.js(M + ".kindOf('%s')" % d), hold(w, d, 1500, "b80_" + d))
    w.js("(() => { const r = %s.route; for (let i = 13; i < 18; i++) %s.step(r[i]); %s.settle(); })()" % (M, M, M)); w.wait(2500)
    for d in "NESW":
        print(size, "(11,2)", d, w.js(M + ".kindOf('%s')" % d), hold(w, d, 1500, "b112_" + d))
    print(size, "errors:", w.errors); w.close()


def teach(p, size):
    """The ghost hand at the gate (first visit), after a bump, and that it goes away for good once she lifts the candle herself."""
    w = walk(p, size, SEEN, "teach")
    for i, ms in enumerate([300, 900, 900, 900, 900]):
        w.wait(ms); w.shot("ghost_gate_%d" % i); print(size, "ghost", i, w.js(M + ".look()"))
    w.wait(2500)
    r = w.js(M + ".route")
    for d in r[:2]:
        w.js(M + ".step('%s', {instant:false})" % d); w.wait(900)
    p0, at = here(w); to = bay_xy(w, p0[0], p0[1] + 1)
    w.page.mouse.move(to[0], to[1]); w.page.mouse.down(); w.wait(60); w.page.mouse.up()
    w.wait(2600); w.shot("ghost_after_bump"); print(size, "after bump:", w.js(M + ".look()"), w.get("order_hall_of_mirrors_bumps"))
    w.wait(900); w.shot("ghost_after_bump_2")
    w.wait(2500)
    print(size, "own look:", hold(w, "N", 1200, "own_look"), "seen:", w.get("order_hall_of_mirrors_gesture_seen"))
    w.js(M + ".showGhost('E')"); w.wait(500); print(size, "ghost after seen:", w.js(M + ".look().ghost"))
    w.js("document.getElementById('btn-mirrors-howto').click()"); w.wait(500)
    w.js("document.getElementById('btn-mirrors-howto-next').click()"); w.wait(500); w.shot("howto_walking")
    print(size, "errors:", w.errors); w.close()


def keys(p, size):
    """Shift with an arrow lifts the candle; the pad held does too; the arrows alone still finish the room."""
    w = walk(p, size, {**SEEN, "order_hall_of_mirrors_gesture_seen": "seen"}, "keys")
    w.js("document.getElementById('mirrors3d-stage').focus()")
    w.page.keyboard.down("Shift"); w.page.keyboard.down("ArrowRight"); w.wait(900)
    print(size, "shift+right:", w.js(M + ".look()"), "paces", w.js(M + ".paces()")); w.shot("key_look")
    w.page.keyboard.up("ArrowRight"); w.page.keyboard.up("Shift"); w.wait(600)
    print(size, "released:", w.js(M + ".look()"))
    b = w.page.locator("#mirrors3d-pad .is-e").bounding_box()
    m = w.page.mouse; m.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); m.down(); w.wait(900)
    print(size, "pad held:", w.js(M + ".look()"), "paces", w.js(M + ".paces()")); w.shot("pad_look")
    m.up(); w.wait(500); print(size, "pad released:", w.js(M + ".look()"), "paces", w.js(M + ".paces()"))
    m.down(); w.wait(60); m.up(); w.wait(900); print(size, "pad tap:", w.js(M + ".pos()"), w.js(M + ".paces()"))
    w.js(M + ".toGate()"); w.wait(500)
    KEY = {"N": "ArrowUp", "E": "ArrowRight", "S": "ArrowDown", "W": "ArrowLeft"}
    for i, d in enumerate(w.js(M + ".route")):
        w.page.keyboard.press(KEY[d]); w.wait(750)
        if i == 9:
            w.wait(1800); w.shot("axis_beat"); w.wait(4700)
    w.wait(1500)
    print(size, "keyboard run: done =", w.get("order_hall_of_mirrors_completed"), "paces", w.js(M + ".paces()"), "pos", w.js(M + ".pos()"))
    print(size, "errors:", w.errors); w.close()


def calm(p, size):
    """Reduced motion: no ghost hand animation (a still hand), no spring, the answer at once; and a look still marks the gesture."""
    vw, vh = SIZES[size]
    st = H.stage_state("s23", "s24", "s25", extra={"order_sheet_seal_45": "true", **SEEN})
    w = H.stage_walk(p, os.path.join(OUT, size + "_calm"), st, PORT, vw, vh)
    w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.js("window.STAGE_OPENERS[46]()"); w.wait(1500)
    w.js(M + ".showGhost('E')"); w.wait(400)
    print(size, "calm ghost:", w.js(M + ".look()"), "animations:", w.js("document.querySelector('.mirrors3d-ghost').getAnimations().length"),
          "ring:", w.js("getComputedStyle(document.querySelector('.mirrors3d-ghost-ring')).animationName"))
    w.shot("calm_ghost")
    w.wait(4500); print(size, "calm ghost gone:", w.js(M + ".look()"))
    for d in w.js(M + ".route")[:2]:
        w.js(M + ".step('%s')" % d); w.wait(300)
    w.wait(500)
    p0, at = here(w); to = bay_xy(w, p0[0], p0[1] + 1)
    w.page.mouse.move(to[0], to[1]); w.page.mouse.down(); w.wait(320)
    print(size, "calm look S after 320 ms:", w.js(M + ".look()")); w.wait(500); w.shot("calm_look_S")
    w.page.mouse.up(); w.wait(120); print(size, "calm released after 120 ms:", w.js(M + ".look()"), "seen", w.get("order_hall_of_mirrors_gesture_seen"))
    print(size, "errors:", w.errors); w.close()


def north(p, size):
    """Glass seen from the front (north of bay (2,2)): the second flame in the hand of his twin; and the recorded sounds really play."""
    w = walk(p, size, {**SEEN, "order_hall_of_mirrors_gesture_seen": "seen"}, "north")
    w.js("(() => { const F = window.StageFrame, o = F.sound; window.__snd = []; F.sound = (n, a) => { const r = o(n, a); window.__snd.push([n, r]); return r; }; })()")
    w.page.mouse.move(700, 500); w.page.mouse.down(); w.page.mouse.up(); w.wait(2500)     # a first touch: the sounds load
    for d in "EEE":
        w.page.keyboard.press("ArrowRight"); w.wait(900)
    print(size, "at", w.js(M + ".pos()"), {d: w.js(M + ".kindOf('%s')" % d) for d in "NESW"})
    w.wait(500)
    p0, at = here(w); to = bay_xy(w, p0[0], p0[1] - 1)
    w.page.mouse.move(to[0], to[1]); w.page.mouse.down(); w.wait(380); w.shot("N_glass_early"); w.wait(1100)
    print(size, "N:", w.js(M + ".look()"), w.js("JSON.stringify(" + M + ".world().twins)")); w.shot("N_glass_full")
    w.page.mouse.up(); w.wait(200); w.shot("N_glass_lowering"); w.wait(500)
    w.page.mouse.down(); w.wait(60); w.page.mouse.up(); w.wait(900)
    print(size, "sounds asked:", w.js("JSON.stringify(window.__snd)"))
    print(size, "errors:", w.errors); w.close()


if __name__ == "__main__":
    H.serve(PORT, [])
    size = sys.argv[1] if len(sys.argv) > 1 else "mac"
    sec = sys.argv[2] if len(sys.argv) > 2 else "base"
    with sync_playwright() as p:
        globals()[sec](p, size)
