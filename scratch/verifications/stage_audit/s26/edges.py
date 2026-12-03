"""S26 audit (03-12-2026): the edges fixed in the audit, on one view.
  1. a notice over the scene (a pane bumped) goes when Hermes takes his next pace;
  2. the first pace off the true path in the west half: a line in the panel, nothing over the scene;
  3. the silver axis reached the long way round: the panel line says the count will run out (not "every pace of it right");
  4. the silver axis reached on the twentieth pace: no raiders' beat, he goes back to the gate, the east half is open;
  5. reduced motion: the raiders' line is not cut short by the man in the glass, who follows it;
  6. the win without the film: the line is said once (subtitle), no notice over it.
Args: OUT [mac|phone] [PORT 8862]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8862
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrors"
seen = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen",
        "order_hall_of_mirrors_gesture_seen": "seen"}
TOAST = "(() => { const t = document.querySelector('#mirrors3d-stage .calm-toast'); return t ? (t.classList.contains('is-on') ? t.textContent : '') : 'none'; })()"
WEST = "document.getElementById('mirrors-west-feedback').textContent"
SUB = "(() => { const s = document.getElementById('mirrors3d-subtitle'); return s.classList.contains('is-on') ? s.textContent : ''; })()"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

def fresh(p, extra=None, calm=False, done=()):
    w = H.stage_walk(p, os.path.join(OUT, TAG), H.stage_state("s23", "s24", "s25", *done, extra={**seen, **(extra or {})}), PORT, *SIZES[TAG])
    if calm: w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.js("window.STAGE_OPENERS[46]()"); w.wait(3000)
    w.js("document.getElementById('mirrors3d-stage').focus()")
    return w

arrows = {"N": "ArrowUp", "E": "ArrowRight", "S": "ArrowDown", "W": "ArrowLeft"}
with sync_playwright() as p:
    w = fresh(p)
    route = w.js(f"{M}.route")
    # 1. a pane bumped, then a pace: the notice goes
    w.page.keyboard.press("ArrowRight"); w.wait(800)          # pace 1, (0,2)
    w.page.keyboard.press("ArrowRight"); w.wait(800)          # pace 2, (1,2): south of it is glass
    w.page.keyboard.press("ArrowDown"); w.wait(900)
    t1 = w.js(TOAST); w.page.screenshot(path=os.path.join(w.out, "edge_bump.png"))
    w.page.keyboard.press(arrows[route[2]]); w.wait(900)
    t2 = w.js(TOAST); w.page.screenshot(path=os.path.join(w.out, "edge_after_pace.png"))
    check(t1.startswith("Glass") and t2 == "", "the bump's notice shows, and goes on the next pace", (t1, t2))
    # 2. off the true path: (1,1) east is (2,1), a dead end
    w.page.keyboard.press("ArrowRight"); w.wait(900)
    check(not w.js(f"{M}.onRoute()") and "left the true path" in w.js(WEST) and w.js(TOAST) == "", "a pace off the path: a quiet line in the panel", (w.js(WEST), w.js(TOAST)))
    w.page.screenshot(path=os.path.join(w.out, "edge_offpath.png"))
    # 3. back the way he came and on to the axis: twelve paces
    w.page.keyboard.press("ArrowLeft"); w.wait(800)
    for d in route[3:10]:
        w.page.keyboard.press(arrows[d]); w.wait(800)
    w.wait(600)
    check(w.js(f"{M}.pos()") == [6, 1] and w.js(f"{M}.paces()") == 12, "the axis reached in twelve paces", (w.js(f"{M}.pos()"), w.js(f"{M}.paces()")))
    check("where ten would do" in w.js(WEST) and w.js(TOAST) == "", "the axis line says the count will run out, in the panel only", (w.js(WEST), w.js(TOAST)))
    w.page.screenshot(path=os.path.join(w.out, "edge_axis_long.png"))
    errs = [e for e in w.errors if e.startswith("JS")]
    w.b.close()

    # 4. the axis on the twentieth pace (ten paces spent between (0,2) and (0,1) first)
    w = fresh(p)
    route = w.js(f"{M}.route")
    w.js(f"{M}.step('E')")
    for _ in range(5): w.js(f"{M}.step('N')"); w.js(f"{M}.step('S')")
    for d in route[1:9]: w.js(f"{M}.step('{d}')")
    check(w.js(f"{M}.paces()") == 19 and w.js(f"{M}.pos()") == [5, 1], "nineteen paces, one bay from the axis", (w.js(f"{M}.paces()"), w.js(f"{M}.pos()")))
    w.wait(500); w.page.keyboard.press("ArrowRight"); w.wait(400)
    ph = w.js(f"{M}.world()")["phase"]; sub = w.js(SUB)
    w.wait(2200)
    check(ph != "glass" and "Ashes" not in sub, "no raiders' beat on the twentieth pace", (ph, sub))
    check(w.js(f"{M}.pos()") == [-1, 2] and w.js(f"{M}.axis()"), "he is back at the gate, and the east half is open", (w.js(f"{M}.pos()"), w.js(f"{M}.axis()")))
    w.page.screenshot(path=os.path.join(w.out, "edge_axis_20.png"))
    errs += [e for e in w.errors if e.startswith("JS")]
    w.b.close()

    # 5. reduced motion: the raiders' line, then the man in the glass, even if Hermes walks on
    w = fresh(p, calm=True)
    route = w.js(f"{M}.route")
    for d in route[:9]: w.js(f"{M}.step('{d}')")
    w.page.keyboard.press(arrows[route[9]]); w.wait(300)
    w.page.keyboard.press(arrows[route[10]]); w.wait(1500)
    s1 = w.js(SUB); w.page.screenshot(path=os.path.join(w.out, "edge_calm_axis.png"))
    w.wait(5600)
    s2 = w.js(SUB); pope = w.js(f"{M}.world()")["pope"]; w.page.screenshot(path=os.path.join(w.out, "edge_calm_pope.png"))
    check("Ashes" in s1, "reduced motion: the raiders' line holds through its beat", s1)
    check("dark cloak" in s2 and pope, "reduced motion: the man in the glass follows it", (s2, pope))
    errs += [e for e in w.errors if e.startswith("JS")]
    w.b.close()

    # 6. the win without the film: once
    w = fresh(p)
    route = w.js(f"{M}.route")
    w.js(f"{M}.settle()")
    for d in route[:19]: w.js(f"{M}.step('{d}')")
    w.js(f"{M}.settle()"); w.wait(800)
    w.page.keyboard.press(arrows[route[19]]); w.wait(1400)
    t = w.js(TOAST); s = w.js(SUB); w.page.screenshot(path=os.path.join(w.out, "edge_win.png"))
    check(w.js("localStorage.getItem('order_hall_of_mirrors_completed')") == "true" and t == "" and s, "the win: one line over the scene, no notice on it", (t, s))
    errs += [e for e in w.errors if e.startswith("JS")]
    w.b.close()
    check(not errs, "no JS errors", errs[:5])
print("FAILS:", fails if fails else "none")
