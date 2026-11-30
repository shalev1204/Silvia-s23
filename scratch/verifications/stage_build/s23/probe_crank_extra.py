"""S23 gesture probe 2: what the first probe does not cover.
A · fresh (film and How to play as she meets them): the How to play pages that name the crank, the ghost after Begin, the sounds asked for,
    the players' arms while the crank turns, the keyboard on the wheel (Enter, six times).
B · reduced motion: no ghost hand, the arrow of light still, the crank still turns the drum, no tail when she lets go.
C · phone: the third shot of the opening film (is the crank in the way?).
Args: OUT [PORT 8904]."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8904
H.serve(PORT, [])
O = "window.__orchestra"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)
SPY = """(() => { window.__snd = []; const f = window.StageFrame, s = f.sound; f.sound = function (n, o) { const ok = s.apply(f, arguments); window.__snd.push(n + (ok ? '' : '!')); return ok; }; })()"""
ARMS = "(() => window.__orchestra.gfx().players.map((p) => p.arms.map((a) => +a.sh.rotation.x.toFixed(3) + ',' + (+a.el.rotation.x.toFixed(3))).join('|')).join(' / '))()"

def turn(w, turns, per_turn_ms=750, steps=24, hold=False):
    c = w.js(O + ".crank()")
    a = math.atan2(c["gripY"] - c["y"], c["gripX"] - c["x"]); r = max(c["r"], 24)
    w.page.mouse.move(c["x"] + math.cos(a) * r, c["y"] + math.sin(a) * r); w.page.mouse.down(); w.wait(80)
    for _ in range(int(abs(turns) * steps)):
        a += math.copysign(2 * math.pi / steps, turns)
        w.page.mouse.move(c["x"] + math.cos(a) * r, c["y"] + math.sin(a) * r); w.wait(per_turn_ms // steps)
    if not hold: w.page.mouse.up(); w.wait(120)

with sync_playwright() as p:
    print("== A fresh, mac")
    w = H.stage_walk(p, os.path.join(OUT, "extra_fresh"), H.stage_state(), PORT, 1440, 900)
    w.open(); js = w.js
    shot = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
    js("window.STAGE_OPENERS[43]()"); w.wait(2500)
    check(js(O + ".cine()") and js(O + ".crank()") is None, "during the opening film the crank is not on the scene")
    js(O + ".skipCine()"); w.wait(1200)
    check(js("!document.getElementById('orchestra3d-howto').hidden") and js(O + ".crank()") is None, "the How to play is up, and the crank waits behind it")
    js("document.getElementById('btn-orchestra-howto-next').click()"); w.wait(400); shot("howto_1")
    print("  howto 1:", js("document.querySelector('#orchestra3d-howto .chasm3d-howto-page[data-page=\"1\"]').innerText.replace(/\\s+/g, ' ')"))
    js("document.getElementById('btn-orchestra-howto-next').click()"); w.wait(300); js("document.getElementById('btn-orchestra-howto-next').click()"); w.wait(400); shot("howto_3")
    print("  howto 3:", js("document.querySelector('#orchestra3d-howto .chasm3d-howto-page[data-page=\"3\"]').innerText.replace(/\\s+/g, ' ')"))
    js("document.getElementById('btn-orchestra-howto-next').click()"); w.wait(1700)
    c = js(O + ".crank()"); check(c and c["teach"] and c["hint"], "after Begin the ghost hand shows the motion", c); shot("ghost_after_begin")
    w.page.mouse.click(700, 300); js(SPY)   # a first touch, so the browser lets the recorded sounds load
    w.wait(2500)
    arms0 = js(ARMS)
    turn(w, 1.5, hold=True); arms1 = js(ARMS); w.wait(60); turn_c = js(O + ".crank()")
    check(arms0 != arms1, "the players' arms have moved with the crank", (arms0, arms1))
    w.page.mouse.up(); w.wait(2000); arms2 = js(ARMS)
    num = lambda t: [float(x) for x in t.replace("|", ",").replace(" / ", ",").split(",")]
    check(max(abs(a - b) for a, b in zip(num(arms0), num(arms2))) < 0.01, "and rest again when she stops", (arms0, arms2))
    print("  sounds asked:", sorted(set(js("window.__snd"))))
    # the keyboard on the wheel: she tabs to it and presses Enter, one measure a press
    w.wait(4500)   # the drum rolls back
    check(not js(O + ".playing()"), "the abandoned song has rolled back")
    js("document.getElementById('orchestra-crank').focus()"); w.wait(100); shot("crank_focus")
    for i in range(6):
        w.page.keyboard.press("Enter"); w.wait(900)
    w.wait(1500)
    check(js(O + ".heard()") and "F · A · C · A · D · E" in js("document.getElementById('orchestra-listen-feedback').innerText"), "Enter on the wheel, six times, plays the old song", js("document.getElementById('orchestra-listen-feedback').innerText"))
    print("  sounds asked:", sorted(set(js("window.__snd"))))
    print("  errors:", [e for e in w.errors][:10]); w.close()

    print("== B reduced motion, mac")
    w = H.stage_walk(p, os.path.join(OUT, "extra_calm"), H.stage_state(extra={"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}), PORT, 1440, 900)
    w.page.emulate_media(reduced_motion="reduce"); w.open(); js = w.js
    js("window.STAGE_OPENERS[43]()"); w.wait(4600)
    c = js(O + ".crank()")
    check(c and c["hint"] and not c["teach"] and js("getComputedStyle(document.querySelector('#orchestra-crank .orch-crank-ghost')).display") == "none"
          and js("getComputedStyle(document.querySelector('#orchestra-crank .orch-crank-arc')).animationName") == "none",
          "reduced motion: no ghost hand, the arrow of light stands still", c)
    w.page.screenshot(path=os.path.join(w.out, "calm_hint.png"))
    turn(w, 1.4, hold=True); c1 = js(O + ".crank()"); w.page.mouse.up(); w.wait(700); c2 = js(O + ".crank()")
    check(c1["hand"] and 1.1 < c1["pos"] < 1.7 and abs(c2["pos"] - round(c2["pos"])) < 0.01, "reduced motion: the crank turns the drum, and it stands in a notch at once when she lets go", (c1, c2))
    for _ in range(3):
        turn(w, 3.2)
        if js(O + ".heard()"): break
    w.wait(900)
    check(js(O + ".heard()"), "reduced motion: the old song is heard by hand")
    print("  errors:", [e for e in w.errors][:10]); w.close()

    print("== C phone, the opening film")
    w = H.stage_walk(p, os.path.join(OUT, "extra_phone"), H.stage_state(), PORT, 390, 844)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[43]()"); w.wait(4000); w.page.screenshot(path=os.path.join(w.out, "cine_1.png"))
    w.wait(6500); w.page.screenshot(path=os.path.join(w.out, "cine_2.png")); w.wait(6200); w.page.screenshot(path=os.path.join(w.out, "cine_3.png"))
    print("  errors:", [e for e in w.errors][:10]); w.close()
print("FAILS:", fails)
