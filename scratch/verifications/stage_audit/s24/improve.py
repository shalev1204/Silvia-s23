"""S24 improvements (02-12-2026): 1. the next line smoulders, the cutter walks to its pin and the clock marks it; 2. Hermes keeps his
hand on the wheel while they weigh; 3. in the last shot of the closing film he climbs a ladder and takes the plumb-bob. Args: OUT [PORT] [W H]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8879
VW, VH = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1440, 900)
H.serve(PORT, [])
ok = True
def check(cond, label, extra=""):
    global ok
    ok &= bool(cond); print(("  ok   " if cond else "  FAIL ") + label + (("  · " + str(extra)) if extra else ""))
LOOK = """(() => { const W = window.__flytower.gfx(), F = window.__flytower; const em = W.eastLines.map((m) => +m.material.emissive.r.toFixed(2));
  const hud = [...document.querySelectorAll('#fly3d-lines i')].findIndex((i) => i.classList.contains('is-next'));
  const h = W.hermes; return { cutterZ: +W.raiders[0].g.position.z.toFixed(2), em, ember: +W.nextGlow.material.opacity.toFixed(2), hud, lines: F.state().lines,
    hermes: [+h.position.x.toFixed(2), +h.position.y.toFixed(2), +h.position.z.toFixed(2)], armR: W.H && W.H.armR ? +W.H.armR.rotation.x.toFixed(2) : null,
    ladder: W.ladder.visible, bob: W.bob.visible, part: F.state().part, cine: F.cine() }; })()"""
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state("s23", extra={"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen"}), PORT, VW, VH)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[44]()"); w.wait(2500)
    a = js(LOOK); print("  at rest", a)
    check(a["hud"] == -1 and max(a["em"]) == 0 and a["ember"] < 0.05, "before her first turn nothing smoulders")
    check(a["armR"] is not None and a["hermes"][0] == 2.2, "Hermes stands at the wheel", a["hermes"])
    js("window.__flytower.level(50)"); js("window.__flytower.advance(4)"); w.wait(2500)
    b = js(LOOK); print("  started", b)
    check(b["hud"] == 5 and b["em"][5] > 0 and b["em"][:5] == [0] * 5, "the clock started: the sixth line (the next to go) smoulders, here and on the clock", b["em"])
    check(abs(b["cutterZ"] - (0.45 + 5 * 0.27 - 0.22)) < 0.2, "the cutter has walked to its pin", b["cutterZ"])
    js("window.__flytower.advance(14)"); w.wait(150)
    c = js(LOOK); print("  warn", c); n = c["lines"] - 1
    check(js("window.__flytower.state().warn") and c["hud"] == n and c["em"][n] > b["em"][5] and sum(c["em"]) == c["em"][n], "the knife is at it: the next line burns hotter, and only that one", c["em"])
    w.shot("1_warn_level")
    js("window.__flytower.cutNow()"); w.wait(2600)
    d = js(LOOK); print("  after cut", d); n = d["lines"] - 1
    check(d["hud"] == n and d["em"][n] > 0 and sum(d["em"]) == d["em"][n], "after a cut the next line along is the one that smoulders", d["em"])
    check(abs(d["cutterZ"] - (0.45 + n * 0.27 - 0.22)) < 0.12, "and the cutter has moved along the gallery to its pin", d["cutterZ"])
    w.shot("2_after_cut")
    # weighing: his hand stays on the wheel
    js("window.__flytower.calm(true); window.__flytower.level(38)"); js("window.__flytower.advance(8)"); w.wait(3500)
    e = js(LOOK); print("  weigh", e)
    check(e["part"] == "weigh" and e["hermes"][0] == 2.2 and e["hermes"][2] == 2.75, "while they weigh Hermes stays at the wheel", e["hermes"])
    hand_on_wheel = e["armR"]
    check(e["hud"] == -1 and max(e["em"]) == 0, "with no clock nothing smoulders")
    w.shot("3_weigh")
    # the closing film
    for k in ("s", "s", "s", "i"):
        js(f"window.__flytower.add('{k}')"); w.wait(250)
    def until(expr, ms):
        for _ in range(ms // 100):
            if js(expr): return True
            w.wait(100)
        return False
    check(until("window.__flytower.state().done", 8000), "the cradle balances the curtain: the room is won")
    until("window.__flytower.gfx().ladder.visible", 40000)
    f = js(LOOK); print("  climb start", f)
    check(f["cine"] and f["ladder"] and f["hermes"][1] > 1.4, "the last shot: the ladder is at the beam and Hermes is on it", f["hermes"])
    w.wait(1500); w.shot("4_climb")
    w.wait(1300); g = js(LOOK); print("  reach", g); w.shot("5_reach")
    check(g["hermes"][1] > 3.2, "he has climbed to the bob", g["hermes"])
    w.wait(900); h = js(LOOK); print("  taken", h); w.shot("6_taken")
    check(not h["bob"], "the plumb-bob is his: gone from the star")
    w.wait(2600); i = js(LOOK); print("  after film", i)
    check(hand_on_wheel > i["armR"] + 0.5, "while they weighed his right hand was out on a grip of the wheel (now at rest)", (hand_on_wheel, i["armR"]))
    check(not i["cine"] and not i["ladder"] and i["hermes"][1] < 0.1 and i["hermes"][0] == -1.75, "after the film he is back on the boards, the ladder gone", i["hermes"])
    errs = [x for x in w.errors if "favicon" not in x]
    check(not [x for x in errs if x.startswith("JS")], "no JS errors", errs[:3])
    w.close()
print("ALL OK" if ok else "SOMETHING FAILED")
