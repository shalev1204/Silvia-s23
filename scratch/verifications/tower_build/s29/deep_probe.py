"""Station 29 · The Cold Dome, the deep pass of 4 Dec 2026: what was added, played with REAL pointer events.
usage: python3 deep_probe.py [mac|phone|reduced|old|all] [port]      screenshots: <scratchpad>/tower/deep_s29/<run>/
  mac      1440x900, mouse: the film skipped from its first second, no pages in the way, the photograph on the dome, the star in
           the slit, the held moment, rime on the mirrors, the near miss, the rising chord, a reload half-way, the dark hold, the lantern
  phone    390x844, a finger: the size of the scene, the rime under a finger, the whole way to the reward
  reduced  prefers-reduced-motion: playable with the keys, the rime clears at once
  old      a save half played BEFORE the pass (slit home, Mirrors I and IV turned): it must open coherent and finish"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s29"
WHICH = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].isdigit() else "all"
PORT = int([a for a in sys.argv[1:] if a.isdigit()][0]) if [a for a in sys.argv[1:] if a.isdigit()] else 8963
D = "window.__colddome"
fails = []


def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + (("  [" + str(extra)[:240] + "]") if extra != "" else ""))
    if not ok:
        fails.append(what)


class Finger:
    def __init__(self, pg):
        self.pg = pg; self.cdp = pg.context.new_cdp_session(pg)
        self.cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 1})
        self.at = [0, 0]; self.is_down = False
    def move(self, x, y):
        self.at = [x, y]
        if self.is_down:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "id": 1}]})
    def down(self):
        self.is_down = True
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": self.at[0], "y": self.at[1], "id": 1}]})
    def up(self):
        self.is_down = False
        self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    def click(self, x, y):
        self.move(x, y); self.down(); self.pg.wait_for_timeout(70); self.up()


def norm180(a):
    a = (a % 360 + 360) % 360
    return a - 360 if a > 180 else a


# every line said in the room, with the place it was said in (collected in the page from the moment it loads)
SAID_JS = r"""
(() => {
  window.__said = [];
  const ids = { 'colddome-dispatch-text': 'hermes', 'colddome3d-subtitle': 'subtitle', 'colddome-dome-feedback': 'feedback', 'colddome-light-feedback': 'feedback', 'colddome3d-status': 'status' };
  const last = {};
  const rec = () => Object.keys(ids).forEach((id) => { const n = document.getElementById(id); if (!n) return; const t = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (t && last[id] !== t) { last[id] = t; window.__said.push([ids[id], t]); } });
  const start = () => { new MutationObserver(rec).observe(document.body, { subtree: true, childList: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
"""
WORDS_JS = r"""
(() => {
  const vis = (n) => { if (!n) return false; const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const m = document.getElementById('modal-cold-dome');
  const words = (t) => (t || '').replace(/\s+/g, ' ').trim().split(' ').filter((x) => /[A-Za-z]/.test(x)).length;
  const out = {};
  const now = m.querySelector('.calm-now'), panel = now && !now.hidden ? now : m.querySelector('.chasm3d-panel');
  let p = 0; const seenTxt = {}; panel.querySelectorAll('.chasm3d-where, .chasm3d-voice, .calm-bubble-body, .monolith-feedback, .colddome-chain, .laby-hint, .chasm-victory-text').forEach((n) => { const t = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (vis(n) && !seenTxt[t]) { seenTxt[t] = 1; p += words(t); (out.pieces = out.pieces || []).push(t.slice(0, 60)); } });
  out.panel = p;
  const task = [...m.querySelectorAll('.chasm3d-where')].filter(vis).map((n) => n.textContent.replace(/\s+/g, ' ').trim());
  out.task = task; out.taskWords = task.map(words);
  let sc = 0; m.querySelectorAll('#colddome3d-subtitle.is-on, #colddome3d-status, .calm-toast, .colddome-ghost b, .cd-glass b, .game-radio, .chasm3d-howto-page').forEach((n) => { if (vis(n)) sc += words(n.textContent); });
  out.scene = sc;
  return out;
})()
"""


REC_JS = "(() => { clearInterval(window.__recT); window.__rec = []; window.__recT = setInterval(() => { try { const s = window.__colddome.state(), w = window.__colddome.world(); window.__rec.push({ heat: s.heat, done: s.done, homeT: s.homeT, hand: s.hand ? s.handSays : '', phase: w.phase, hemi: w.hemi, lamp: w.caseLight, star: w.star, shows: w.starShows, sub: document.getElementById('colddome3d-subtitle').classList.contains('is-on') ? document.getElementById('colddome3d-subtitle').textContent : '' }); } catch (e) {} }, 70); })()"


def begin(p, tag, vw, vh, state, reduced=False):
    print("\n=== %s  %dx%d ===" % (tag, vw, vh))
    out = os.path.join(OUT, tag)
    for f in os.listdir(out) if os.path.isdir(out) else []:
        if f.endswith(".png"): os.remove(os.path.join(out, f))
    w = H.walk(p, out, state, PORT, vw, vh)
    if reduced:
        import walk_common
        w.ctx.close(); w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block", reduced_motion="reduce")
        w.page = w.ctx.new_page(); pg = w.page
        pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
        pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
        pg.add_init_script(walk_common.SEED % json.dumps(state))
    w.page.add_init_script(SAID_JS)
    w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3500); w.recap()
    return w


def until(w, expr, ms=12000, step=150):
    t = 0
    while t < ms:
        if w.js(expr): return True
        w.wait(step); t += step
    return False


def turn(w, hand, name, to_deg, steps=None, hold_ms=0, shot=None, watch=None):
    """Her hand on the glass, out to its rim, then round its axis until the glass looks at `to_deg`."""
    js = w.js
    cur = js(D + ".state().aims['%s']" % name); delta = norm180(to_deg - cur)
    c = js(D + ".mirrorAt('%s')" % name)
    hand.move(c[0], c[1]); hand.down(); w.wait(70)
    if js(D + ".state().held") != "mirror":
        hand.up(); return False
    b = js(D + ".roundMirror('%s', 180, 0.95)" % name); hand.move(b[0], b[1]); w.wait(70)
    n = steps or max(6, int(abs(delta) / 3))
    for i in range(1, n + 1):
        b = js(D + ".roundMirror('%s', %f, 0.95)" % (name, 180 + delta * i / n))
        hand.move(b[0], b[1]); w.wait(45)
        if watch: watch(i, n)
        if shot and i == n // 2: w.shot(shot)
    w.wait(250 + hold_ms); hand.up(); w.wait(500)
    return True


def dome_home(w, hand):
    js = w.js
    for attempt in range(4):
        cur = js(D + ".state().slit"); grab = cur + (10 if cur < 0 else -10)
        a = js(D + ".domePoint(%f, 38)" % grab); hand.move(a[0], a[1]); hand.down(); w.wait(80)
        steps = int(abs(cur) / 2.5) + 2
        for i in range(1, steps + 1):
            b = js(D + ".domePoint(%f, 38)" % (grab - cur * i / steps)); hand.move(b[0], b[1]); w.wait(80)
            if attempt == 0 and i == steps // 2: w.shot("dome_turning")
        w.wait(1500); hand.up()
        if until(w, D + ".state().slitDone", 5000): return True
    return False


def errors_of(w):
    return [e for e in w.errors if "favicon" not in e and "Failed to load resource" not in e]


def mac(p):
    w = begin(p, "mac", 1440, 900, H.peak_state())
    js = w.js; pg = w.page; hand = pg.mouse
    S = lambda: js(D + ".state()"); Wd = lambda: js(D + ".world()")
    # ---- the film can be left from its first second; then nothing stands between her and the dome
    js("window.PEAK_OPENERS[49]()")
    check(until(w, D + ".cine()", 8000), "the room opens on its film")
    w.wait(1200)
    w.wait(400); w.shot("film")
    sk = js("(() => { const b = document.querySelector('#modal-cold-dome .cine-skip'); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; })()")
    t0 = js("performance.now()")
    for _ in range(12):                                   # (the lead's iris takes no clicks for its first three seconds)
        pg.mouse.click(sk[0], sk[1]); w.wait(350)
        if not js(D + ".cine()"): break
    check(not js(D + ".cine()") and sk[3] >= 40, "Skip ends the film (a real click)", sk)
    check(js("document.getElementById('colddome3d-howto').hidden") and not S()["howtoSeen"], "no How to play in the way: it waits behind its button")
    ok = until(w, D + ".state().hand", 9000, 100)
    dt = (js("performance.now()") - t0) / 1000
    check(ok and S()["handSays"] == "Push the dome round" and dt < 8, "the ghost hand shows the push within 8 s of the film ending (%.1f s)" % dt, S()["handSays"])
    w.wait(700); w.shot("dome_first_look")
    wd = js(WORDS_JS)
    check(max(wd["taskWords"] or [99]) <= 14 and len(wd["task"]) == 1, "one sentence of task, 14 words at most", wd["task"])
    print("  words on screen, Part I: panel %d, scene %d" % (wd["panel"], wd["scene"]))
    check(wd["panel"] <= 50, "the panel of Part I carries 50 words or fewer (it carried ~115)", wd.get("pieces"))
    # ---- the photograph is the skin of the dome, and it turns with it
    until(w, D + ".world().photo", 8000)
    g = js("(() => { const W = %s.gfx(), m = W.domeIn.material, im = m.map && m.map.image; const u = W.domeIn.geometry.attributes.uv.array, q = W.domeIn.geometry.userData.photoUv; let same = u.length === q.length; for (let i = 0; same && i < q.length; i += 97) same = Math.abs(u[i] - q[i]) < 1e-6; return { w: im && im.width, same, emissive: !!m.emissiveMap, parent: W.domeIn.parent === W.dome }; })()" % D)
    check(Wd()["photo"] and g["w"] >= 1024 and g["same"] and g["parent"], "the dome wears the photograph (dome_inside.webp), laid on with its own coordinates, on the group that turns", g)
    check(not Wd()["starShows"], "with the slit to the north-west, her star does not show")
    n0 = S()["notches"]
    a = js(D + ".domePoint(%f, 38)" % (S()["slit"] + 8)); hand.move(a[0], a[1]); hand.down(); w.wait(80)
    for i in range(1, 9):
        b = js(D + ".domePoint(%f, 38)" % (S()["slit"] + 8 - 3)); hand.move(b[0], b[1]); w.wait(70)
    hand.up(); w.wait(300)
    check(S()["notches"] > n0 and abs(Wd()["dome"] - S()["slit"]) < 0.6, "the dome follows her hand, the photograph with it, and the ring clicks as it goes (%d clicks)" % (S()["notches"] - n0), [Wd()["dome"], S()["slit"]])
    until(w, D + ".state().slitMode === 'rest'", 15000)
    # ---- the mark: the dome comes home (a recorder in the page keeps what happens, 14 times a second)
    js(REC_JS)
    check(dome_home(w, hand), "brought to the north and held, the dome settles")
    w.wait(450); w.shot("moment_star"); w.wait(1100)
    check(Wd()["threadDust"] > 0.2 and Wd()["thread"] > 0.8, "her thread comes down through the dust", [Wd()["thread"], Wd()["threadDust"]])
    w.shot("moment_thread")
    check(until(w, D + ".world().phase === 'room'", 12000), "then the eye rises over the room")
    check(until(w, D + ".state().hand && " + D + ".state().handSays === 'Touch the glass'", 12000), "and the ghost hand shows the touch on the frosted glass")
    w.shot("rime_ghost")
    rec = js("window.__rec"); home = [r for r in rec if 0 < r["homeT"] < 20]
    star = [r for r in home if r["homeT"] < 1.2]
    check(bool(star) and all(r["shows"] and r["phase"] == "dome" for r in star) and max(r["star"] for r in star) > 20, "her star stands in the slit, under the brass ring of the crown, and flares (to %.0f)" % max([r["star"] for r in star] or [0]))
    subs = sorted(set(r["sub"] for r in home if r["homeT"] < 3 and r["sub"]))
    check(subs == ["Hermes: “There she is.”"], "three words from Hermes, and no more", subs)
    late = [r for r in home if 2.6 < r["homeT"] < 3.5]; first_room = [r for r in home if r["phase"] == "room"]
    check(bool(late) and all(r["phase"] == "dome" for r in late) and bool(first_room) and first_room[0]["homeT"] >= 3.6, "the eye stays on the star for 3.6 s (the room waits)", first_room[0]["homeT"] if first_room else None)
    # ---- rime on every glass
    s = S()
    check(all(v == 1 for v in s["frost"].values()) and s["end"]["type"] == "frost" and s["chain"] == "I · held in the frost", "every glass is white with rime, and the rime of Mirror I holds the light", s["chain"])
    until(w, D + ".world().rimePhoto", 6000)
    check(Wd()["rimePhoto"] and Wd()["rime"] == [0, 0, 0, 0, 0, 0, 0], "the rime is the photograph of hoarfrost (frost_glass.webp)", Wd()["rime"])
    fr = js("document.querySelectorAll('#modal-cold-dome .cd-mark.is-frost').length")
    check(fr == 7, "the seven numerals wear the rime too", fr)
    c = js(D + ".mirrorAt('I')"); hand.move(c[0], c[1]); hand.down(); w.wait(220)
    mid = S()["frost"]["I"]; w.shot("rime_melting")
    until(w, D + ".state().frost.I === 0", 3000); hand.up(); w.wait(500)
    s = S()
    check(0 < mid < 1 and s["frost"]["I"] == 0 and s["end"]["type"] == "wall" and Wd()["rime"][0] == 1, "under her hand the rime gives way in the time of a breath, and the beam leaps out", [mid, s["chain"]])
    check(until(w, D + ".state().hand && " + D + ".state().handSays === 'Turn the mirror'", 9000), "then the ghost hand shows the turn")
    # ---- the near miss: the stand her beam is about to reach warms
    near = []
    sol = js(D + ".data.solution")
    turn(w, hand, "I", sol["I"] + 9, watch=lambda i, n: near.append(js("[" + D + ".state().near, " + D + ".world().near]")))
    last = [x for x in near if x[0]]
    check(bool(last) and last[-1][0]["to"] == "IV" and 0.2 < last[-1][0]["k"] < 1 and "IV" in last[-1][1], "nine degrees short of Mirror IV, its stand warms (near %s)" % (last[-1][0] if last else None))
    w.shot("near_miss")
    check(S()["order"] == ["I"], "but the light is not there yet", S()["chain"])
    turn(w, hand, "I", sol["I"])
    s = S(); check(s["order"] == ["I", "IV"] and s["end"]["type"] == "frost" and s["note"] == 1, "Mirror IV takes the light under its rime: the first note", [s["chain"], s["note"]])
    w.shot("held_in_rime_IV")
    turn(w, hand, "IV", sol["IV"])
    s = S(); check(s["order"] == ["I", "IV", "VII"] and s["frost"]["IV"] == 0 and s["note"] == 2, "her hand on Mirror IV clears it as she turns it; Mirror VII: the second note, higher", [s["chain"], s["note"]])
    # ---- she closes the Hub half-way and comes back
    saved = js("localStorage.getItem('order_cold_dome_mirrors')"); said_before = js("window.__said")
    pg.reload(wait_until="load"); w.wait(3500); w.recap()
    js("window.PEAK_OPENERS[49]()"); w.wait(2500)
    s = S()
    check(not js(D + ".cine()") and s["slitDone"] and s["order"] == ["I", "IV", "VII"] and s["frost"]["I"] == 0 and s["frost"]["IV"] == 0 and s["frost"]["VII"] == 1 and s["frost"]["V"] == 1,
          "after a reload: no film, the star in the slit, the light where she left it, and rime only on the glasses she has not touched", [s["chain"], s["frost"]])
    check(js("localStorage.getItem('order_cold_dome_mirrors')") == saved, "the saved turns are as she left them")
    until(w, D + ".world().phase === 'room'", 6000); w.wait(1200); w.shot("after_reload")
    turn(w, hand, "VII", sol["VII"])
    s = S(); check(s["order"] == ["I", "IV", "VII", "V"] and s["note"] == 3, "Mirror VII to Mirror V: the third note", [s["chain"], s["note"]])
    # ---- the hold: the room goes dark round the thread, then the lantern
    js(REC_JS)
    turn(w, hand, "V", sol["V"], hold_ms=500)
    w.shot("holding")
    check(until(w, D + ".state().done", 8000), "held two seconds, the shelf opens")
    w.wait(1900); w.shot("lantern")
    check(until(w, D + ".cine()", 6000), "the closing film runs"); w.wait(2500); w.shot("film_case")
    rec = js("window.__rec"); mids = [r for r in rec if 0.3 < r["heat"] < 1 and not r["done"]]
    check(bool(mids) and min(r["hemi"] for r in mids) < 0.3 and rec[0]["hemi"] == 0.4, "while the glass heats, the room goes dark round the thread (its sky light from 0.4 down to %.2f)" % min([r["hemi"] for r in mids] or [9]))
    won = [r for r in rec if r["done"]]
    check(bool(won) and max(r["lamp"] for r in won) > 3 and won[-1]["lamp"] >= 1.5, "the case in the shelf floods like a lantern, then burns steady (%.1f, then %.1f)" % (max([r["lamp"] for r in won] or [0]), won[-1]["lamp"] if won else 0))
    check(not [r["sub"] for r in won[:25] if r["sub"]], "and nothing is said over the lock", sorted(set(r["sub"] for r in won[:25])))
    js("clearInterval(window.__recT)")
    check(until(w, D + ".rewardOpen()", 30000), "and gives way to the reward"); w.wait(4500); w.shot("reward")
    # ---- everything said, measured
    said = said_before + js("window.__said")
    herm = [t for k, t in said if k == "hermes"]; fb = [t for k, t in said if k == "feedback"]; subs = [t for k, t in said if k == "subtitle"]
    long_h = [t for t in herm if len(t) > 96]
    check(not long_h and len(herm) >= 5, "every line of Hermes in the panel is 90 characters or so (%d lines, longest %d)" % (len(herm), max(len(t) for t in herm)), long_h)
    long_f = [t for t in fb if len(t.split()) > 14]
    check(not long_f, "every status line is one sentence of 14 words at most (%d lines)" % len(fb), long_f)
    game_subs = [t for t in subs if not t.startswith("We came") and not t.startswith("The door") and not t.startswith("The Ashes") and not t.startswith("The shelf") and not t.startswith("Up the")]
    check(all(len(t) <= 96 for t in game_subs), "the lines said on the scene are short", game_subs)
    print("  said by Hermes:", herm)
    check(not errors_of(w), "no page or console errors", errors_of(w)[:3])
    w.close()


def phone(p):
    w = begin(p, "phone", 390, 844, H.peak_state(extra={"order_cold_dome_cine_intro": "seen"}))
    js = w.js; pg = w.page; hand = Finger(pg)
    S = lambda: js(D + ".state()"); Wd = lambda: js(D + ".world()")
    js("window.PEAK_OPENERS[49]()"); w.wait(4200)
    check(not js(D + ".cine()") and js("document.getElementById('colddome3d-howto').hidden"), "the room at once (film seen before)")
    r = js("(() => { const r = document.getElementById('colddome3d-stage').getBoundingClientRect(); return [r.height, innerHeight, r.top]; })()")
    check(r[0] / r[1] >= 0.55, "the scene keeps %.0f%% of the height of the phone" % (100 * r[0] / r[1]), r)
    check(until(w, D + ".state().hand", 8000), "the ghost hand shows the push"); w.wait(600); w.shot("dome")
    nb = js("(() => { const n = document.querySelector('#modal-cold-dome .cd-north').getBoundingClientRect(), s = document.querySelector('#modal-cold-dome .chasm3d-status').getBoundingClientRect(); return [n.left, n.top, n.right, n.bottom, s.left, s.top, s.right, s.bottom]; })()")
    check(nb[3] < nb[5] or nb[0] > nb[6] or nb[2] < nb[4], "the north mark stands clear of the status chip", nb)
    check(dome_home(w, hand), "a finger brings the slit to the north")
    w.wait(500); check(Wd()["starShows"], "her star shows in the slit on the tall screen too"); w.shot("moment_star")
    check(until(w, D + ".world().phase === 'room'", 9000), "the eye rises over the room"); w.wait(1800); w.shot("room_rime")
    c = js(D + ".mirrorAt('I')"); hand.click(c[0], c[1])
    check(until(w, D + ".state().frost.I === 0", 3000), "a tap of a finger clears the rime of Mirror I")
    sol = js(D + ".data.solution")
    for name in ("I", "IV", "VII"):
        turn(w, hand, name, sol[name])
    s = S(); check(s["order"] == ["I", "IV", "VII", "V"] and s["end"]["type"] == "frost", "three mirrors turned with a finger: the light is on Mirror V, in its rime", s["chain"])
    w.shot("to_V")
    lab = js("(() => { const a = [...document.querySelectorAll('#modal-cold-dome .cd-mark')].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0); let hit = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].left < a[j].right && a[j].left < a[i].right && a[i].top < a[j].bottom && a[j].top < a[i].bottom) hit++; return hit; })()")
    check(lab == 0, "no numeral sits on another", lab)
    turn(w, hand, "V", sol["V"], hold_ms=500)
    check(until(w, D + ".state().done", 8000), "Mirror V by hand: the glass heats and the shelf opens")
    w.wait(1800); w.shot("lantern")
    check(until(w, D + ".rewardOpen()", 40000), "the reward comes"); w.wait(4000); w.shot("reward")
    tg = js("[...document.querySelectorAll('#modal-cold-dome .colddome-pick, #modal-cold-dome .colddome-row .chasm3d-btn, #btn-colddome-plan, #btn-colddome-howto')].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => Math.round(Math.min(r.width, r.height)))")
    check(all(v >= 40 for v in tg), "the buttons of the room are a finger wide", tg)
    check(not errors_of(w), "no page or console errors", errors_of(w)[:3])
    w.close()


def reduced(p):
    w = begin(p, "reduced", 1440, 900, H.peak_state(), reduced=True)
    js = w.js; pg = w.page
    S = lambda: js(D + ".state()")
    js("window.PEAK_OPENERS[49]()"); w.wait(1800)
    check(not js(D + ".cine()") and js("document.getElementById('colddome3d-howto').hidden") and js("document.activeElement && document.activeElement.id") == "colddome3d-stage", "reduced motion: no film, no pages, the scene has the focus")
    for i in range(70):
        s = S()
        if s["slitDone"]: break
        pg.keyboard.press("ArrowRight" if s["slit"] < 0 else "ArrowLeft"); w.wait(120)
    check(S()["slitDone"], "the arrows bring the slit to the north", S()["slit"])
    w.wait(600); w.shot("star")
    check(until(w, D + ".world().phase === 'room'", 8000), "the eye is over the room"); w.wait(600)
    pg.keyboard.press("1"); pg.keyboard.press("ArrowLeft"); w.wait(150)
    check(S()["frost"]["I"] == 0, "the first turn of a key clears the rime at once", S()["frost"])
    def key_turn(name, digit, to):
        pg.keyboard.press(str(digit)); w.wait(80)
        want = js(D + ".detents('%s').filter(x => x.to === '%s')[0].deg" % (name, to))
        for i in range(160):
            dl = norm180(want - S()["aims"][name])
            if abs(dl) < 0.05: break
            pg.keyboard.press("ArrowRight" if dl > 0 else "ArrowLeft"); w.wait(30)
        w.wait(300)
    for a, d, b in (("I", 1, "IV"), ("IV", 4, "VII"), ("VII", 7, "V"), ("V", 5, "shelf")): key_turn(a, d, b)
    check(until(w, D + ".state().done", 8000), "the keys alone open the shelf", S()["chain"])
    check(until(w, D + ".rewardOpen()", 8000) and not js(D + ".cine()"), "and the reward comes without a film"); w.wait(800); w.shot("reward")
    check(not errors_of(w), "no page or console errors", errors_of(w)[:3])
    w.close()


def old_save(p):
    # as the room of 30 Nov saved it: the slit home, Mirror I on IV and Mirror IV on VII, the rest as the Ashes left them
    start = {"I": 0, "II": 295.3, "III": 55.1, "IV": 223, "V": 171, "VI": 100.7, "VII": 221.9}
    faces = dict(start); faces["I"] = 280.8; faces["IV"] = 32.8
    extra = {"order_cold_dome_cine_intro": "seen", "order_cold_dome_howto": "seen", "order_cold_dome_slit": "true", "order_cold_dome_dome_pushed": "true", "order_cold_dome_gesture_seen": "true",
             "order_cold_dome_mirrors": json.dumps(faces), "order_cold_dome_stats": json.dumps({"turns": 5, "deaths": 1}), "order_cold_dome_finds": json.dumps(["walnut"]),
             "order_hint_s29-light_fails": "1"}
    w = begin(p, "old_save", 1440, 900, H.peak_state(extra=extra))
    js = w.js; pg = w.page; hand = pg.mouse
    S = lambda: js(D + ".state()")
    js("window.PEAK_OPENERS[49]()"); w.wait(4500)
    s = S()
    check(js(D + ".data.start") == start, "the faces the Ashes left are the ones the old room saved", js(D + ".data.start"))
    check(s["slitDone"] and s["order"] == ["I", "IV", "VII"] and s["end"]["type"] == "frost" and s["frost"]["I"] == 0 and s["frost"]["IV"] == 0 and s["frost"]["VII"] == 1,
          "a save half played before the pass opens coherent: her two mirrors are clear, the light waits in the rime of Mirror VII", [s["chain"], s["frost"]])
    check(s["stats"].get("turns") == 5 and s["stats"].get("deaths") == 1 and s["finds"] == ["walnut"], "her turns, her one lost light and her find are kept", s["stats"])
    check("Polaris is still in the slit" in js("document.getElementById('colddome-dispatch-text').textContent"), "Hermes takes up where she left")
    w.wait(1500); w.shot("opens")
    sol = js(D + ".data.solution")
    turn(w, hand, "VII", sol["VII"]); turn(w, hand, "V", sol["V"], hold_ms=500)
    check(until(w, D + ".state().done", 8000), "and she finishes it by hand", S()["chain"])
    st = S()["stats"]
    check(st.get("deaths") == 1 and st.get("turns", 0) >= 7 and st.get("way") == ["I", "IV", "VII", "V"], "the room keeps the whole of how she played, before and after", st)
    check(not errors_of(w), "no page or console errors", errors_of(w)[:3])
    w.close()


H.serve(PORT, [])
with sync_playwright() as p:
    if WHICH in ("mac", "all"): mac(p)
    if WHICH in ("phone", "all"): phone(p)
    if WHICH in ("reduced", "all"): reduced(p)
    if WHICH in ("old", "all"): old_save(p)
print("\nFAILURES:", fails or "none")
