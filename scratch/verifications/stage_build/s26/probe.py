"""Probe for Station 26 · The Hall of Mirrors (port 8846). Plays every part on a Mac (1440×900) and a phone (390×844),
saves screenshots to the scratchpad and prints every page or console error.
    python3 probe.py            # both sizes, every part
    python3 probe.py mac look   # one size, one section (look | films | play)
"""
import sys, os, json
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8846
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s26"
PREV = {"order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true"}
SEEN = {"order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen"}
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
ROUTE = None


def walk(p, size, extra, tag):
    vw, vh = SIZES[size]
    w = H.stage_walk(p, os.path.join(OUT, size + "_" + tag), H.stage_state(extra={**PREV, **extra}), PORT, vw, vh)
    w.open()
    w.js("window.STAGE_OPENERS[46]()"); w.wait(3000)
    return w


def steps(w, dirs, ms=700):
    for d in dirs:
        w.js(f"window.__mirrors.step('{d}', {{instant: false}})"); w.wait(ms)


def look(p, size):
    """The room as she meets it at the gate, the how-to, the west half, a bump, a wrong count, the axis, the man in the glass."""
    w = walk(p, size, {"order_mirrors_cine_intro": "seen"}, "look")
    w.shot("howto_1")
    for i in range(3):
        w.js("document.getElementById('btn-mirrors-howto-next').click()"); w.wait(400); w.shot(f"howto_{i + 2}")
    w.js("document.getElementById('btn-mirrors-howto-next').click()"); w.wait(1500)
    w.shot("gate")
    route = w.js("window.__mirrors.route")
    steps(w, route[:2], 800); w.wait(800); w.shot("west_pace2")
    w.js("window.__mirrors.step('S', {instant:false})"); w.wait(300); w.shot("bump_glass_mid"); w.wait(900); w.shot("bump_glass_after")
    steps(w, route[2:7], 800); w.wait(900); w.shot("west_pace7_shadow")
    print(size, "after 7:", w.js("JSON.stringify(window.__mirrors.world())"), w.js("window.__mirrors.paces()"))
    # a dead end on purpose (pace 8 east from (4,0) is (5,0), a dead end), then back
    steps(w, ["E"], 900); w.shot("dead_end_no_lantern"); steps(w, ["W"], 900)
    w.js("window.__mirrors.toGate()"); w.wait(900)
    steps(w, route[:10], 650); w.wait(1600); w.shot("axis_glass_raiders")
    w.wait(2200); w.shot("axis_glass_raiders_late")
    w.wait(3600); w.shot("pope_walk_1")
    w.wait(2400); w.shot("pope_walk_2")
    print(size, "at axis:", w.js("JSON.stringify(window.__mirrors.world())"))
    w.shot("panel_east")
    # spend the count: wander north into the east dead end and back until pace 20
    for d in ["E", "W", "E", "W", "E", "W", "E", "W", "E", "W"]:
        if w.js("window.__mirrors.paces()") >= 20: break
        steps(w, [d], 560)
    w.wait(800); w.shot("count_spent"); w.wait(1500); w.shot("back_at_gate")
    w.js("document.getElementById('btn-mirrors-replay').click()"); w.wait(4500); w.shot("replay_done")
    print(size, "errors:", w.errors)
    w.close()
    return w.errors


def films(p, size):
    """The opening film pinned at each shot, then the win, the closing film and the reward."""
    w = walk(p, size, {}, "films")
    for i, ms in enumerate([2600, 5600, 6000]):
        w.wait(ms); w.shot(f"intro_{i + 1}")
    w.js("window.__mirrors.skipCine()"); w.wait(800)
    w.js("document.getElementById('btn-mirrors-howto-skip').click()"); w.wait(600)
    route = w.js("window.__mirrors.route")
    w.js("(() => { const r = window.__mirrors.route; for (let i = 0; i < 19; i++) window.__mirrors.step(r[i]); window.__mirrors.settle(); })()"); w.wait(1500)
    w.shot("pace19_end")
    print(size, "at 19:", w.js("window.__mirrors.pos()"), w.js("JSON.stringify(window.__mirrors.world())"))
    w.js("window.__mirrors.step('E', {instant:false})"); w.wait(2200)
    for i, ms in enumerate([2200, 5000, 3200, 2600]):
        w.wait(ms); w.shot(f"outro_{i + 1}")
    w.wait(6000); w.shot("reward")
    print(size, "won:", w.get("order_hall_of_mirrors_completed"), "reward:", w.js("window.__mirrors.rewardOpen()"))
    w.js("const sc = document.querySelector('.chasm3d-reward'); if (sc) sc.scrollTop = 9999"); w.wait(600); w.shot("reward_bottom")
    print(size, "errors:", w.errors)
    w.close()
    return w.errors


if __name__ == "__main__":
    H.serve(PORT, ["s26"])
    sizes = [sys.argv[1]] if len(sys.argv) > 1 else ["mac", "phone"]
    sections = [sys.argv[2]] if len(sys.argv) > 2 else ["look", "films"]
    errs = []
    with sync_playwright() as p:
        for s in sizes:
            for sec in sections:
                errs += [f"{s}/{sec}: {e}" for e in globals()[sec](p, s)]
    bad = [e for e in errs if not ("HTTP 404" in e and ("thumbnails/" in e or "items/" in e))]
    print("ERRORS:", len(bad))
    for e in bad: print("  ", e)
