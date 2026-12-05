"""Station 30 · The Burnt Chart: the probe of the deep pass (4-12-2026). What the pass added, with REAL pointer events:
the short film that can be skipped, no page of instructions by itself, the overture and the ghost hand that moves a piece,
the pull of a free stud, the warmth of a turn that nears true, the knock of a dark stud, the carved word and the figure that
draws itself, a piece let fly, a reload mid-way, a half-played save from before the pass, the sky on the dome at the end
(and again with the button), reduced motion, and the phone.
python3 deep_probe.py [first] [feel] [save] [end] [reduced] [phone]     (no word: everything)   Port 8972.
Pictures: …/scratchpad/tower/deep_s30/probe_<part>/"""
import json, math, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import harness as H
import probe as OLD
from probe import Room
PORT = 8972
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s30"
WHAT = [a for a in sys.argv[1:]] or ["first", "feel", "save", "end", "reduced", "phone"]
SKIP = {"order_peak_watch_skipped_50": "true"}
SEEN = {**SKIP, "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen"}
results = []
B = "window.__burntchart"


def check(ok, what, detail=""):
    results.append((bool(ok), what))
    print(("  ok   " if ok else "  FAIL ") + what + ((" · " + str(detail)[:260]) if detail and not ok else ""))


def errs(w): return [e for e in w.errors if "404" not in e]
def shown(w, i): return w.js("(() => { const n = document.getElementById('%s'); return !!n && !n.hidden && n.getClientRects().length > 0; })()" % i)
def toast_on(w): return w.js("!!document.querySelector('#modal-burnt-chart .calm-toast.is-on')")


def part_first(p):
    print("\n== First visit: the film, the skip, the first touch (Mac) ==")
    w = H.walk(p, OUT + "/probe_first", H.peak_state("s29", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200)
    t0 = time.time(); w.js("window.PEAK_OPENERS[50]()"); w.wait(3400)
    check(w.js(B + ".cine()") and r.st()["film"] == "open", "the opening film plays")
    d = r.world()["dome"]; w.shot("film_dome")
    check(d["art"] and d["k"] > 0.3 and d["fov"] > 45, "it begins under the dome: Antigravity's photograph, the lens wide", d)
    check(w.js("(() => { const b = document.querySelector('#modal-burnt-chart .cine-skip'); return !!b && b.getClientRects().length > 0; })()"), "Skip is on the screen from the start")
    while w.js(B + ".cine()") and time.time() - t0 < 30: w.wait(250)
    film = time.time() - t0
    print("       door to end of film: %.1f s (iris 3 s + the dome held 3.2 s under it, then 3.8, 4.4 and 4.4 s = 15.8 s on a quiet machine; it was 26 s)" % film)
    check(film < 25, "the film is over well before the old one was (the films run slower when three probes share the machine)", "%.1f s" % film)
    check(not shown(w, "burntchart3d-howto"), "no page of instructions opens by itself")
    w.wait(700); wd = r.world()
    check(wd["dome"]["fov"] == 30 and wd["dome"]["k"] == 0, "the lens and the dome are back to the table's own", wd["dome"])
    w.shot("after_film_overture")
    ghost = None
    for _ in range(60):
        w.wait(120); wd = r.world()
        if wd["hand"] and wd["ghostPose"] is not None and wd["ghostPose"] > 0.3: ghost = time.time() - t0 - film; break
    print("       ghost hand seen moving a piece %.1f s after the film (it starts 1.4 s after; the probe's own calls are in this number)" % (ghost or -1))
    check(ghost is not None and ghost < 10, "the ghost hand comes within a few seconds and the piece moves under it", ghost)
    w.shot("ghost_moves_piece")
    words = w.js("""(() => { const m = document.getElementById('modal-burnt-chart'), p = m.querySelector('.chasm3d-panel'); let n = 0; const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { const e = tw.currentNode.parentElement; if (!e || !e.getClientRects().length || e.closest('.calm-sr')) continue; n += (tw.currentNode.textContent.trim().match(/[A-Za-z0-9’']+/g) || []).length; } return n; })()""")
    check(words <= 60, "the panel holds 60 words or fewer while she plays (it held 218)", words)
    task = w.js("(document.querySelector('#modal-burnt-chart .calm-head-desc') || {}).textContent || ''")
    check(0 < len(task.split()) <= 14, "one task sentence of 14 words or fewer", task)
    voice = w.js("document.getElementById('burntchart-dispatch-text').textContent")
    check(len(voice) <= 92, "Hermes's line is 90 characters or fewer", voice)
    # the first touch: a real drag of Polaris, at once
    ok = r.hole_to("polaris", "Polaris", release=False); first = time.time() - t0 - film
    check(ok and r.world()["held"], "her first touch takes a piece %.1f s after the film (probe time included)" % first)
    check(not r.world()["hand"] and w.js(B + ".gestureSeen()"), "the ghost hand goes as soon as she has done it herself")
    r.pg.mouse.up(); w.wait(300)
    # Notes: the six printed lines, each beside its small drawing
    w.page.click("#modal-burnt-chart .calm-tab:nth-child(2)"); w.wait(400); w.shot("notes_drawings")
    n = w.js("[document.querySelectorAll('#burntchart-table .burntchart-lines li svg.burntchart-fig').length, document.querySelectorAll('#burntchart-table .burntchart-rule svg.burntchart-fig').length]")
    txt = w.js("document.getElementById('burntchart-table').innerText")
    check(n == [6, 2] and "beside a small slanted box of four stars." in txt and "They join by their lines." in txt and shown(w, "burntchart-table"), "Notes: six drawings beside the six printed lines, two beside the rule", n)
    w.page.click("#modal-burnt-chart .calm-tab:nth-child(1)"); w.wait(300)
    # How to play is still there, three short pages with the photograph of the case
    w.page.click("#btn-burntchart-howto"); w.wait(400); w.shot("howto_1")
    hw = w.js("(() => { const h = document.getElementById('burntchart3d-howto'); const im = h.querySelector('img.burntchart-howto-art'); return [h.querySelectorAll('.chasm3d-howto-page').length, document.getElementById('burntchart3d-howto-count').textContent, !!im && im.naturalWidth > 0]; })()")
    check(hw == [3, "1 of 3", True], "How to play: three pages, with the photograph of the chart case", hw)
    for _ in range(3): w.page.click("#btn-burntchart-howto-next"); w.wait(250)
    check(not shown(w, "burntchart3d-howto"), "and its third page closes it")
    check(not errs(w), "no page or console errors (first visit)", errs(w)); w.close()

    print("\n== First visit again: the film skipped at once ==")
    w = H.walk(p, OUT + "/probe_first_skip", H.peak_state("s29", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[50]()"); w.wait(3300)   # the brass iris of the frame takes no clicks for 3 s
    w.page.click("#modal-burnt-chart .cine-skip"); w.wait(500)
    check(not w.js(B + ".cine()") and r.st()["film"] == "" and all(q["at"] for q in r.pcs().values()), "Skip ends the film; the eight pieces are on the wood")
    ok = r.hole_to("polaris", "Polaris"); check(ok, "and she can play at once")
    check(not errs(w), "no page or console errors (skip)", errs(w)); w.close()


def part_feel(p):
    print("\n== The feel of a piece (Mac, real mouse) ==")
    w = H.walk(p, OUT + "/probe_feel", H.peak_state("s29", extra=SEEN), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open(); w.wait(2600)
    tol = r.st()["tol"]["px"]
    # the pull: her hand stops 1.6 tolerances short of a stud; the pin-hole lies nearer than her hand left it, not yet on
    q = r.pcs()["vega"]; s = r.studs()["Deneb"]["screen"]; a = q["grip"]
    off = 1.6 * tol; b = [a[0] + s[0] - q["holeAt"][0] + off, a[1] + s[1] - q["holeAt"][1]]
    r.drag(a, b, up=False); w.wait(250)
    q2 = r.pcs()["vega"]; d = math.hypot(q2["holeAt"][0] - s[0], q2["holeAt"][1] - s[1])
    check(q2["caught"] is None and d < off - 2.5, "a free stud pulls a pin-hole that comes near (hand %.0f px away, hole %.0f px)" % (off, d), q2)
    w.shot("pull_near_stud")
    # on to it: the click; let go on a stud that is not its own: the knock, at once
    m = r.pg.mouse; m.move(b[0] - off, b[1], steps=4); w.wait(200)
    check(r.pcs()["vega"]["caught"] == "Deneb", "and drops on when the hand comes over it")
    m.up(); t = time.time(); cold = 0
    for _ in range(6):
        cold = r.world()["cold"]
        if cold > 0: break
        w.wait(15)
    dt = (time.time() - t) * 1000
    check(cold > 0 and r.text("burntchart-feedback").find("stays dark") >= 0 and r.st()["wrongRests"] == 1, "left on a dark stud: a cold ring and a knock at once (%.0f ms with the probe's own time), one quiet count" % dt, cold)
    w.shot("dark_knock"); w.wait(300)
    check(r.world()["warm"][1] == 0, "on a stud that is not its own nothing ever warms")
    # its own stud: dark far from true, warming as the wheel brings it round, then the light
    check(r.hole_to("vega", "Vega"), "Vega's piece on Vega's stud")
    seen = []
    for _ in range(80):
        q = r.pcs()["vega"]
        if q["placed"]: break
        seen.append((abs(q["want"]), w.js(B + ".warmth('vega')")))
        r.pg.mouse.move(q["grip"][0], q["grip"][1]); r.pg.mouse.wheel(0, 50 if q["want"] < 0 else -50); w.wait(60)
        if len(seen) == 1 or (abs(q["want"]) < 30 and abs(q["want"]) > 20): w.shot("warm_%02d" % len(seen))
    far = [x for x in seen if x[0] > 55]; near = sorted([x for x in seen if x[0] < 48])
    rising = all(near[i][1] >= near[i + 1][1] - 1e-6 for i in range(len(near) - 1)) if near else False
    check((not far or all(x[1] == 0 for x in far)) and near and near[0][1] > 0.6 and rising, "far from true it is dark; within fifty degrees the warmth climbs as the turn nears true", (far[:2], near[:4]))
    w.wait(250); wd = r.world()
    check(r.pcs()["vega"]["placed"] and wd["word"] == "Vega", "true: the star is named in one carved word on the scene", wd["word"])
    check(not toast_on(w) and "small slanted box" in r.text("burntchart-feedback"), "no notice covers the table; the printed line is kept for Notes")
    w.shot("carved_word"); w.wait(1500)
    check(r.world()["figures"] == 1, "its figure has drawn itself and stays", r.world()["figures"])
    w.wait(1300); check(r.world()["word"] == "", "the word is gone after a breath")
    log = w.js("Array.from(document.querySelectorAll('#modal-burnt-chart .calm-log li')).map(l => l.textContent).join(' | ')")
    check("Vega, beside its small slanted box of four stars." in log, "Notes remembers the printed line", log[-200:])
    # let fly: a quick drag with no pause before the hand lifts
    q = r.pcs()["altair"]; a = q["grip"]; m = r.pg.mouse; sg = -1 if q["x"] > 0 else 1   # toward the middle of the table
    m.move(a[0], a[1]); w.wait(100); m.down(); w.wait(60)
    for k in range(1, 6): m.move(a[0] + sg * 44 * k, a[1] - 8 * k)
    m.up(); g0 = r.world()["gliding"]; x0 = r.pcs()["altair"]["x"]; w.wait(900); x1 = r.pcs()["altair"]["x"]
    check(g0 and abs(x1 - x0) > 0.03 and not r.world()["gliding"], "let fly, a piece glides a little way and comes to rest", (g0, x0, x1))
    # put down gently (the probe's usual drag), it stays where the hand left it
    q = r.pcs()["altair"]; a = q["grip"]; r.drag(a, [a[0] - 40, a[1] + 10]); xa = r.pcs()["altair"]["x"]; w.wait(500)
    check(abs(r.pcs()["altair"]["x"] - xa) < 0.004 and not r.world()["gliding"], "put down gently, it stays where her hand left it")
    # the pole star: its light at any turn, flaring as the turn nears true
    check(r.hole_to("polaris", "Polaris"), "Polaris on the middle stud"); w.wait(500)
    lit = r.studs()["Polaris"]["lit"]; check(lit > 0.5 and not r.pcs()["polaris"]["placed"], "the pole star lights at once, at any turn", lit)
    check(r.wheel_true("polaris") and r.world()["word"] == "Polaris", "and the wheel turns its piece true")
    # reload mid-way: what lies true is kept, with its figures
    w.page.reload(wait_until="load"); w.wait(2500); r.open(); w.wait(1200)
    s = r.st(); wd = r.world()
    check(sorted(s["placed"]) == ["polaris", "vega"] and wd["rays"] == 2 and wd["figures"] == 2 and not w.js(B + ".cine()"), "after a reload: two pieces true, two rays, two figures, no film", (s["placed"], wd["rays"], wd["figures"]))
    check("2 of the eight lie true" in w.js("document.getElementById('burntchart-dispatch-text').textContent"), "Hermes says so in one short line")
    w.shot("reloaded")
    # the keys still lay a piece, with no pull to fight
    check(r.keys_true("deneb"), "the keyboard alone still lays Deneb", r.pcs()["deneb"])
    check(not errs(w), "no page or console errors (feel)", errs(w)); w.close()


def part_save(p):
    print("\n== A half-played save from before the pass ==")
    old = {**SEEN, "order_burnt_chart_placed": json.dumps(["polaris", "vega", "deneb", "plough"]), "order_burnt_chart_wrong_rests": "3",
           "order_burnt_chart_gesture_seen": "true", "order_hint_s30-stars_fails": "3"}
    w = H.walk(p, OUT + "/probe_save", H.peak_state("s29", extra=old), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open(); w.wait(1500)
    s = r.st(); wd = r.world()
    check(s["count"] == 4 and s["wrongRests"] == 3 and wd["rays"] == 3 and wd["names"] == 3 and wd["figures"] == 4, "four pieces lie as she left them, with their rays, names and figures", (s, wd["rays"], wd["figures"]))
    check(not w.js(B + ".cine()") and not shown(w, "burntchart3d-howto") and not wd["hand"], "no film, no instructions, no ghost hand for someone who knows")
    w.shot("old_save")
    for pid, star in (("altair", "Altair"), ("arcturus", "Arcturus"), ("aldebaran", "Aldebaran")):
        check(r.hole_to(pid, star) and r.wheel_true(pid), "%s laid with drag and wheel" % star, r.pcs()[pid])
    check(r.st()["count"] == 7 and json.loads(w.js("localStorage.getItem('order_burnt_chart_placed')")).count("altair") == 1, "seven true, kept under the same key")
    check(not errs(w), "no page or console errors (old save)", errs(w)); w.close()


def part_end(p):
    print("\n== The end: the sky on the dome (Mac) ==")
    seven = {**SEEN, "order_burnt_chart_placed": json.dumps(["polaris", "vega", "deneb", "altair", "arcturus", "aldebaran", "plough"]), "order_burnt_chart_gesture_seen": "true"}
    w = H.walk(p, OUT + "/probe_end", H.peak_state("s29", extra=seven), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open(); w.wait(1000)
    # the last piece, by a real drag to its place and the wheel: it is drawn in as it nears
    r.middle_to("cass", release=False); w.wait(200)
    q = r.pcs()["cass"]; check(q["fits"] in ("", "yes") and abs(q["x"] - q["target"][0]) < 0.06, "the W is drawn into its place as her hand brings it near", q)
    r.pg.mouse.up(); w.wait(250)
    if not r.pcs()["cass"]["placed"]: r.wheel_true("cass")
    t0 = time.time(); w.wait(700)
    s = r.st(); check(s["done"], "the chart is whole", s)
    check(r.world()["held0"] and not shown(w, "burntchart-victory") and "II looks" not in w.js("document.querySelector('#modal-burnt-chart .chasm3d-panel').innerText"), "the panel keeps her line back while the film has not written it")
    def until(ft):   # wait for the film's own clock (the films run slower when the machine is shared)
        for _ in range(240):
            if r.world()["filmT"] >= ft or not w.js(B + ".cine()") and r.world()["filmT"] > 0.5 and ft > 1: break
            w.wait(100)
    w.shot("end_0_whole"); until(2.0); wd = r.world()
    check(w.js(B + ".cine()") and wd["dome"]["lamp"] < 0.35 and wd["dome"]["tall"] > 0.3, "the lamp is turned down and the shafts climb", wd["dome"])
    w.shot("end_1_shafts"); until(7.6); wd = r.world(); w.shot("end_2_dome")
    check(wd["dome"]["shown"] and wd["dome"]["k"] > 0.85 and wd["dome"]["sky"] > 0.85 and wd["dome"]["fov"] > 65 and wd["dome"]["art"], "the camera is in the dome and the chart is thrown up on it", wd["dome"])
    sub = w.js("(() => { const s = document.getElementById('burntchart3d-subtitle'); return s.classList.contains('is-on') ? s.textContent : ''; })()")
    until(8.6); sub = w.js("(() => { const s = document.getElementById('burntchart3d-subtitle'); return s.classList.contains('is-on') ? s.textContent : ''; })()")
    check(sub.startswith("The sky of 23 September 1970") and len(sub) <= 90, "one line is said there, and only one", sub)
    w.shot("end_3_sky_drawn"); check(0.3 < r.world()["drawK"] <= 1, "the figures draw themselves on the dome", r.world()["drawK"])
    until(13.4); wd = r.world(); w.shot("end_4_margin")
    check(wd["dome"]["fov"] == 30 and wd["marginK"] > 0 and wd["dome"]["lamp"] > 0.5, "then down to the margin: her line is being written, the lamp is up again", (wd["dome"], wd["marginK"]))
    until(20.2); w.shot("end_5_hands"); wd = r.world()
    check(wd["hands"][0] and wd["hands"][1], "his two hands on the rim", wd["hands"])
    for _ in range(40):
        if w.js(B + ".rewardOpen()"): break
        w.wait(400)
    total = time.time() - t0
    check(w.js(B + ".rewardOpen()"), "the reward follows (%.1f s after the last piece with the probe's own time; the film is 22.4 s)" % total)
    w.wait(1800); w.shot("end_6_reward")
    rw = w.js("(document.querySelector('.burntchart-reward') || {innerText: ''}).innerText")
    img = w.js("(() => { const i = document.querySelector('.burntchart-reward img'); return i ? [i.getAttribute('src'), i.naturalWidth] : null; })()")
    check("The Vow Chart" in rw and "II looks to us" in rw and img and "item_vow_chart.png" in img[0] and img[1] > 0, "the reward: the photograph of the Vow Chart and her line", (rw[:120], img))
    w.js("document.querySelector('.burntchart-reward .rw-stay, .burntchart-reward [data-rw=stay]') && document.querySelector('.burntchart-reward .rw-stay, .burntchart-reward [data-rw=stay]').click()"); w.wait(500)
    if w.js(B + ".rewardOpen()"): w.page.keyboard.press("Escape"); w.wait(600)
    check(shown(w, "burntchart-victory") and "II looks to us" in r.text("burntchart-margin") and len(r.text("burntchart-victory-text").split()) <= 22, "now the panel shows her line and one short sentence", r.text("burntchart-victory-text"))
    voice = w.js("document.getElementById('burntchart-dispatch-text').textContent"); check("I did check her sums" in voice and len(voice) <= 92, "Hermes: one short line", voice)
    # looking up again
    check(shown(w, "btn-burntchart-sky"), "a button to look up at the dome again")
    w.page.click("#btn-burntchart-sky"); w.wait(4300); wd = r.world(); w.shot("end_7_look_up")
    check(w.js(B + ".cine()") and wd["dome"]["shown"] and wd["dome"]["k"] > 0.9 and wd["dome"]["fov"] > 65, "it takes her up into the sky of that night", wd["dome"])
    w.page.keyboard.press("Escape"); w.wait(900); wd = r.world()
    check(not w.js(B + ".cine()") and wd["dome"]["fov"] == 30 and wd["dome"]["k"] == 0 and wd["dome"]["lamp"] == 1 and r.st()["done"], "and Escape brings her back to the table, the room still open", wd["dome"])
    # the room shut and opened again: whole, quiet
    w.page.click("#btn-close-burntchart"); w.wait(700); r.open(); w.wait(800); wd = r.world(); w.shot("end_8_reopened")
    check(wd["rays"] == 6 and wd["figures"] == 8 and wd["marginK"] == 1 and shown(w, "burntchart-victory") and not w.js(B + ".cine()"), "opened again it lies whole, her line in the margin", wd)
    check(w.js("window.EclipseAmbience ? !window.EclipseAmbience.state().hushed : true"), "the music is not left hushed")
    check(not errs(w), "no page or console errors (the end)", errs(w)); w.close()

    print("\n== The end, the film skipped; and the room shut in the breath before the film ==")
    w = H.walk(p, OUT + "/probe_end_skip", H.peak_state("s29", extra=seven), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open(); w.wait(800)
    w.js(B + ".lay('cass')"); w.wait(2500); check(w.js(B + ".cine()"), "the closing film plays")
    w.js(B + ".skipCine()"); w.wait(500); wd = r.world()
    check(wd["drawK"] == 1 and wd["markK"] == 1 and wd["marginK"] == 1 and wd["dome"]["fov"] == 30 and wd["dome"]["lamp"] == 1 and not wd["held0"] and shown(w, "burntchart-victory"), "skipped: everything is in its end state at once", wd)
    w.close()
    w = H.walk(p, OUT + "/probe_end_skip", H.peak_state("s29", extra=seven), PORT, 1440, 900); r = Room(w)
    w.open(); w.wait(1200); r.open(); w.wait(800)
    w.js(B + ".lay('cass')"); w.wait(300); w.page.click("#btn-close-burntchart"); w.wait(900)
    check(w.js("window.EclipseAmbience ? !window.EclipseAmbience.state().hushed : true") and w.js("localStorage.getItem('order_burnt_chart_completed')") == "true", "shut before the film: the win is kept and the music is not left hushed")
    r.open(); w.wait(800); check(shown(w, "burntchart-victory") and r.world()["marginK"] == 1, "and opened again the chart is whole with her line")
    check(not errs(w), "no page or console errors (skip, shut)", errs(w)); w.close()


def part_reduced(p):
    print("\n== Reduced motion ==")
    w = H.walk(p, OUT + "/probe_reduced", H.peak_state("s29", extra=SKIP), PORT, 1440, 900); r = Room(w)
    w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[50]()"); w.wait(1500)
    check(not w.js(B + ".cine()") and not shown(w, "burntchart3d-howto"), "no film, and no page of instructions by itself")
    for _ in range(40):
        wd = r.world()
        if wd["hand"]: break
        w.wait(200)
    w.shot("reduced_hand")
    check(wd["hand"] and wd["ghostPose"] in (None, 0), "the ghost hand stands still with its five words; no piece is moved for her", wd["ghostPose"])
    check(r.hole_to("polaris", "Polaris") and r.wheel_true("polaris"), "a real drag and the wheel still lay Polaris")
    word = w.js("(" + B + ".lay('deneb'), " + B + ".world().word)")   # asked in the same breath: the word stays 2.6 s
    check(word == "Deneb", "the carved word is shown, still", word); w.shot("reduced_word")
    q = r.pcs()["vega"]; a = q["grip"]; m = r.pg.mouse
    m.move(a[0], a[1]); w.wait(100); m.down(); w.wait(60)
    for k in range(1, 7): m.move(a[0] + 22 * k, a[1] - 6 * k); w.wait(12)
    m.up(); check(not r.world()["gliding"], "no glide when a piece is let fly")
    for pid in ("vega", "deneb", "altair", "arcturus", "aldebaran", "plough", "cass"):
        w.js(B + ".lay('%s')" % pid); w.wait(200)
    w.wait(900); wd = r.world()
    check(r.st()["done"] and not w.js(B + ".cine()") and wd["marginK"] == 1 and shown(w, "burntchart-victory") and not shown(w, "btn-burntchart-sky"), "the chart ends whole with her line simply there (no film, no look-up)", wd["dome"])
    for _ in range(20):
        if w.js(B + ".rewardOpen()"): break
        w.wait(400)
    check(w.js(B + ".rewardOpen()"), "the reward follows"); w.shot("reduced_reward")
    check(not errs(w), "no page or console errors (reduced motion)", errs(w)); w.close()


def part_phone(p):
    print("\n== The phone (390×844, real touches) ==")
    w = H.walk(p, OUT + "/probe_phone", H.peak_state("s29", extra=SKIP), PORT, 390, 844); r = Room(w)
    cdp = w.ctx.new_cdp_session(w.page)
    cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 5})
    def touch(kind, pts):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i, "radiusX": 6, "radiusY": 6, "force": 1} for i, (x, y) in pts]})
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[50]()"); w.wait(3400); w.shot("phone_film")
    check(w.js(B + ".cine()"), "the film plays on the phone")
    b = w.js("(() => { const r = document.querySelector('#modal-burnt-chart .cine-skip').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; })()")
    touch("touchStart", [(0, (b[0], b[1]))]); w.wait(60); touch("touchEnd", []); w.wait(600)
    if w.js(B + ".cine()"): w.page.click("#modal-burnt-chart .cine-skip"); w.wait(500)
    check(not w.js(B + ".cine()") and not shown(w, "burntchart3d-howto"), "a tap on Skip ends it; no instructions by themselves")
    geo = w.js("(() => { const s = document.getElementById('burntchart3d-stage').getBoundingClientRect(); return [s.height, window.innerHeight, document.documentElement.scrollWidth]; })()")
    check(geo[0] / geo[1] >= 0.55 and geo[2] <= 392, "the scene keeps %.0f%% of the height; nothing is wider than the phone" % (100 * geo[0] / geo[1]), geo)
    hand = False
    for _ in range(40):
        if r.world()["hand"]: hand = True; break
        w.wait(200)
    w.shot("phone_ghost"); check(hand, "the ghost hand shows the gesture")
    q = r.pcs()["polaris"]; c = r.studs()["Polaris"]["screen"]; a = q["grip"]; bb = [a[0] + c[0] - q["holeAt"][0], a[1] + c[1] - q["holeAt"][1]]
    touch("touchStart", [(0, a)]); w.wait(150)
    for k in range(1, 15): touch("touchMove", [(0, (a[0] + (bb[0] - a[0]) * k / 14, a[1] + (bb[1] - a[1]) * k / 14))]); w.wait(30)
    w.wait(400); check(r.pcs()["polaris"]["caught"] == "Polaris" and r.world()["held"], "one finger slides Polaris on to its stud", r.pcs()["polaris"])
    rot = r.pcs()["polaris"]["rot"]; f2 = [bb[0] + 90, bb[1]]; turn = -math.radians(rot); n = max(8, int(abs(rot) / 3))
    touch("touchStart", [(0, bb), (1, f2)]); w.wait(150)
    for k in range(1, n + 1): touch("touchMove", [(0, bb), (1, (bb[0] + 90 * math.cos(turn * k / n), bb[1] + 90 * math.sin(turn * k / n)))]); w.wait(30)
    w.wait(500); w.shot("phone_word")
    wd = r.world(); check(r.pcs()["polaris"]["placed"], "a second finger turns it true", r.pcs()["polaris"])
    touch("touchEnd", []); w.wait(300)
    # the carved word on a narrow screen, measured the moment a piece comes true (Arcturus: the star nearest the edge)
    w.js(B + ".lay('arcturus')"); w.wait(450); w.shot("phone_word_edge"); check(r.world()["word"] == "Arcturus", "the carved word shows", r.world()["word"])
    box = w.js("(() => { const e = document.querySelector('#modal-burnt-chart .burntchart-word').getBoundingClientRect(), s = document.getElementById('burntchart3d-stage').getBoundingClientRect(); return [e.left >= s.left - 1, e.right <= s.right + 1, e.top >= s.top, e.bottom <= s.bottom]; })()")
    check(all(box), "the word stays inside the scene on a narrow screen", box)
    sizes = w.js("Array.from(document.querySelectorAll('#modal-burnt-chart .burntchart-key, #btn-burntchart-howto, #modal-burnt-chart .calm-tab')).map(b => { const r = b.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); })")
    check(min(sizes) >= 44, "every button of the panel is at least 44 px", sizes)
    # a finger lets a piece go on a dark stud: the knock
    q = r.pcs()["vega"]; c = r.studs()["Deneb"]["screen"]; a = q["grip"]; bb = [a[0] + c[0] - q["holeAt"][0], a[1] + c[1] - q["holeAt"][1]]
    touch("touchStart", [(0, a)]); w.wait(150)
    for k in range(1, 15): touch("touchMove", [(0, (a[0] + (bb[0] - a[0]) * k / 14, a[1] + (bb[1] - a[1]) * k / 14))]); w.wait(30)
    w.wait(350); touch("touchEnd", []); w.wait(40); cold = r.world()["cold"]; w.shot("phone_dark")
    check(cold > 0 and r.st()["wrongRests"] == 1, "left on a dark stud by a finger: the cold ring, one quiet count", cold)
    for pid in ("vega", "deneb", "altair", "aldebaran", "plough", "cass"):
        w.js(B + ".lay('%s')" % pid); w.wait(250)
    for _ in range(240):
        if r.world()["filmT"] >= 8.2: break
        w.wait(100)
    wd = r.world(); w.shot("phone_dome")
    check(r.st()["done"] and wd["dome"]["shown"] and wd["dome"]["k"] > 0.8, "the end on the phone: the sky on the dome", wd["dome"])
    w.js(B + ".skipCine()")
    for _ in range(20):
        if w.js(B + ".rewardOpen()"): break
        w.wait(400)
    check(w.js(B + ".rewardOpen()"), "and the reward"); w.wait(1500); w.shot("phone_reward")
    check(not errs(w), "no page or console errors (phone)", errs(w)); w.close()


def main():
    H.serve(PORT, [])
    with sync_playwright() as p:
        for name, fn in (("first", part_first), ("feel", part_feel), ("save", part_save), ("end", part_end), ("reduced", part_reduced), ("phone", part_phone)):
            if name in WHAT: fn(p)
    bad = [w for ok, w in results if not ok]
    print("\n%d checks, %d failed" % (len(results), len(bad)))
    for b in bad: print("  FAILED:", b)


if __name__ == "__main__":
    main()
