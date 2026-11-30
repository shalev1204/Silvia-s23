"""S25 · the old ways still finish the room: the whole of it played with the keyboard only (and the word typed), no pointer at all.
Then a short pass on a slow machine (hardwareConcurrency 2): the taper borrows a dark sconce for its light. Args: OUT [PORT 8906]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8906
H.serve(PORT, [])
S = "window.__shadow"
fails = []
def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)
extra = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen"}
with sync_playwright() as p:
    w = H.stage_walk(p, os.path.join(OUT, "keys"), H.stage_state("s23", "s24", extra=extra), PORT, 1440, 900)
    pg = w.page; js = w.js; st = lambda: js(S + ".state()")
    w.open(); js("window.STAGE_OPENERS[45]()"); w.wait(4200)
    pg.focus("#shadow3d-stage")
    def keys(seq, gap=70):
        for k in seq.split():
            n = 1
            if "*" in k: k, n = k.split("*"); n = int(n)
            for _ in range(n): pg.keyboard.press(k); w.wait(gap)
    L, R, U, D, E = "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"
    keys(f"1 {L}*3 {E} 2 {L}*2 {E} 3 {L} {E} 4 {L}*8 5 {R}*4 6")
    w.wait(3600)
    check(st()["set"], "Part I by the keyboard: the linen comes down", st())
    keys(f"1 {L} 2 {E} 3 {E} 6 {R}*5 4 {R} {U}*3"); w.wait(4400)
    check(st()["scenes"] == 1, "Scene I by the keyboard", st())
    pg.focus("#shadow3d-stage")
    keys(f"3 {R} {E} 1 {E} 5 {L}*2 6 {L}*8 4 {R}*5 {D}*2"); w.wait(4400)
    check(st()["scenes"] == 2, "Scene II by the keyboard", st())
    pg.focus("#shadow3d-stage")
    keys(f"2 {E} 3 {E} 6 {R}*8 5 {R}*6 4 {D}*2"); w.wait(4400)
    check(st()["scenes"] == 3, "Scene III by the keyboard", st())
    pg.focus("#shadow-word-input"); pg.keyboard.type("always"); pg.keyboard.press("Enter"); w.wait(800)
    check(st()["done"] and w.get("order_shadow_theatre_completed") == "true", "the word typed: the room is won without a pointer", st())
    t = js(S + ".taper()")
    check(t["lit"] == 0 and t["snuffed"] == 0 and not t["seen"], "and the taper was never used", t)
    js(S + ".skipCine()"); w.wait(1500)
    check(not w.errors, "no page or console errors", w.errors[:5])
    w.close()

    # a slow machine
    w = H.stage_walk(p, os.path.join(OUT, "slow"), H.stage_state("s23", "s24", extra=extra), PORT, 1440, 900)
    w.page.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })")
    pg = w.page; js = w.js; st = lambda: js(S + ".state()")
    w.open(); js("window.STAGE_OPENERS[45]()"); w.wait(4200)
    g = js("(() => { const W = window.__shadow.gfx(); return { low: W.lowPower, same: W.taperLight === W.sconce[0], lights: W.scene.children.filter(o => o.isLight).length }; })()")
    check(g["low"] and g["same"], "on a slow machine the taper's light is the dark sconce, not a new light", g)
    for f in ("moon", "tower", "mask"): js(S + ".raise('%s')" % f)
    w.wait(7000)
    bx = js("(() => { const r = document.getElementById('shadow3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    pg.mouse.move(bx[0] + bx[2] * 0.4, bx[1] + bx[3] * 0.86, steps=8); w.wait(600); w.shot("slow_wall")
    t = js(S + ".taper()"); check(t["flame"] and t["light"] > 0.5 and t["wall"] >= 3, "the flame, its light and its shadows are there", t)
    x, y = js(S + ".wickOf(0)"); pg.mouse.move(x, y + 2, steps=6); w.wait(1100)
    check(st()["stage"]["lamps"][0]["lit"], "and it lights a lamp", js(S + ".taper()"))
    fps = js("""async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }""")
    print("   frames a second while the taper burns (headless, shared machine):", fps)
    check(not w.errors, "no page or console errors", w.errors[:5])
    w.close()
print("FAILS:", fails)
