"""Station 22 · the listening horn, the other paths: the first visit (film, How to play, ghost hand), the sound that follows the horn
(the room's own audio graph, read from inside), the Hub muted, and reduced motion. usage: python3 probe2.py [port]"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8903
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s22/paths"
fails = []


def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + (("  [" + str(extra)[:260] + "]") if extra != "" else ""))
    if not ok:
        fails.append(what)


# every node the room's own script makes is kept, so the probe can read the whisper's level, band and ear
SPY = """(() => { const mine = () => /at (whisperSound|voiceInto|join) .*s22-whispering-gallery/.test(new Error().stack || ''); window.__au = { pan: [], gain: [], src: [], bq: [], ctx: [] };
  const AC = window.AudioContext; if (!AC) return;
  [['createStereoPanner', 'pan'], ['createGain', 'gain'], ['createBufferSource', 'src'], ['createBiquadFilter', 'bq']].forEach(([fn, k]) => {
    const o = AC.prototype[fn]; AC.prototype[fn] = function () { const n = o.apply(this, arguments); if (mine()) { window.__au[k].push(n); if (!window.__au.ctx.includes(this)) window.__au.ctx.push(this); } return n; }; });
  const sta = AudioParam.prototype.setTargetAtTime; AudioParam.prototype.setTargetAtTime = function (v) { this.__t = v; return sta.apply(this, arguments); };
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { this.__started = true; return st.apply(this, arguments); };
})()"""
AU = """(() => { const a = window.__au, v = (p) => +(p.__t == null ? p.value : p.__t).toFixed(3); return { state: a.ctx.map(c => c.state), time: a.ctx.map(c => +c.currentTime.toFixed(2)), pans: a.pan.map(n => v(n.pan)), srcs: a.src.map(n => [n.loop, !!n.__started, n.buffer ? +n.buffer.duration.toFixed(2) : 0, n.buffer ? n.buffer.numberOfChannels : 0]),
  gains: a.gain.map(n => v(n.gain)), bqs: a.bq.map(n => [n.type, Math.round(v(n.frequency)), v(n.Q)]) }; })()"""


def state(**extra):
    st = H.stage_state(extra=extra)
    st = {k: v for k, v in st.items() if k not in ("order_whispering_gallery_focus", "order_whispering_gallery_completed")}
    st["order_stage_pause_skipped_42"] = "true"; st["order_sheet_seal_42"] = "true"
    return st


with sync_playwright() as p:
    H.serve(PORT, [])

    # ---- 1. the first visit: the film, the How to play with its line about the horn, then the ghost hand
    print("\n1. the first visit")
    w = H.stage_walk(p, OUT + "/first", state(), PORT, 1440, 900)
    js = w.js; pg = w.page
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    js("window.STAGE_OPENERS[42]()"); w.wait(5000)
    check(js("window.__gallery.cine()") is True and not js("window.__gallery.world()").get("hand"), "the opening film plays, and no ghost hand over it")
    w.shot("film")
    js("window.__gallery.skipCine()"); w.wait(1200)
    check(js("!document.getElementById('gallery3d-howto').hidden") and not js("window.__gallery.world()").get("hand"), "then the How to play, and still no ghost hand under it")
    js("document.getElementById('btn-gallery-howto-next').click(); document.getElementById('btn-gallery-howto-next').click()"); w.wait(400)
    line = js("(n => n ? n.innerText : '')(document.querySelector('#gallery3d-howto .gallery3d-howto-horn'))")
    check("brass ear-horn" in line and js("document.querySelectorAll('#gallery3d-howto .gallery3d-howto-horn').length") == 1, "the page 'Walk and listen' has one line about the horn", line)
    w.shot("howto_horn")
    js("document.getElementById('btn-gallery-howto-skip').click()"); w.wait(600)
    hand = False
    for _ in range(20):
        if js("window.__gallery.world()").get("hand"):
            hand = True; break
        w.wait(250)
    check(hand, "with the How to play closed, the ghost hand shows the slide")
    w.wait(1300); w.shot("ghost")
    # it rests after three showings in a visit
    w.wait(11500)
    check(not js("window.__gallery.world()").get("hand") and js("window.__gallery.gestureSeen()") is False, "after three showings the ghost hand rests (she has not done it yet)")
    # the old way does not count as doing the gesture: a tap on the floor
    t = js("window.__gallery.screenOf(0, 0, 1.15)"); pg.mouse.click(t[0], t[1]); w.wait(300)
    check(js("window.__gallery.pos()") == [0, -1] and js("window.__gallery.gestureSeen()") is False, "a tap on the floor walks him and leaves the gesture untaught")
    print("  errors:", w.errors); check(not w.errors, "no errors (first visit)")
    w.close()

    # ---- 2. the sound follows the horn (read from the room's own audio graph)
    print("\n2. the sound that follows the horn")
    w = H.stage_walk(p, OUT + "/sound", state(order_gallery_howto="seen", order_gallery_cine_intro="seen", order_whispering_gallery_gesture_seen="true"), PORT, 1440, 900)
    js = w.js; pg = w.page
    pg.add_init_script(SPY)
    reqs = []
    pg.on("request", lambda r: reqs.append(r.url) if "whisper_pass" in r.url else None)
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    js("window.STAGE_OPENERS[42]()"); w.wait(4200)
    check(not js("window.__gallery.world()").get("hand"), "she has slid it before: no ghost hand")
    at = lambda x, y: js("window.__gallery.screenOf(%f, 0, %f)" % (x * 1.15, -y * 1.15))
    h0 = js("window.__gallery.hornAt()"); cur = [h0[0], h0[1] - 4]
    pg.mouse.move(cur[0], cur[1]); pg.mouse.down(); w.wait(80)

    def drag(x, y, steps=14, pause=30):
        t = at(x, y)
        for i in range(1, steps + 1):
            pg.mouse.move(cur[0] + (t[0] - cur[0]) * i / steps, cur[1] + (t[1] - 4 - cur[1]) * i / steps); w.wait(pause)
        cur[0], cur[1] = t[0], t[1] - 4
    drag(0, 0, 30); drag(-1.6, 0, 16); w.wait(600)
    a0 = js(AU)
    check(len(a0["srcs"]) == 0, "more than a vara away the room has made no whisper yet", a0)
    rows = {}
    for x in (-2.2, -2.6, -3.0, -3.4, -3.8):
        drag(x, 0, 8); w.wait(900)
        rows[x] = js(AU); r = rows[x]
        print("   %5.1f  pans %s  bands %s  gains %s  srcs %s  ctx %s t=%s" % (x, r["pans"], r["bqs"], r["gains"], r["srcs"], r["state"], r["time"]))
    r = rows[-3.0]
    check(any("whisper_pass.mp3" in u for u in reqs), "the room fetched the recorded whisper for itself", reqs[:2])
    check(any(s[0] and s[1] and 1.5 < s[2] < 2.6 for s in r["srcs"]), "the recorded whisper runs on, looped, under the breath of noise", r["srcs"])
    check(r["state"] == ["running"], "the room's audio is running", r["state"])
    lv = lambda x: rows[x]["gains"][3]   # the room's chain: master, syllables, depth, level, then the voice's two
    check(0 < lv(-2.2) < lv(-2.6) < lv(-3.0) and lv(-3.0) > lv(-3.4) > lv(-3.8) > 0, "it is loudest on the pin and thins on both sides", [lv(x) for x in sorted(rows)])
    pan = lambda x: rows[x]["pans"][0] if rows[x]["pans"] else None
    check(pan(-2.2) is not None and pan(-2.2) < -0.6 and pan(-2.6) < -0.2 and abs(pan(-3.0)) < 0.12 and pan(-3.4) > 0.2 and pan(-3.8) > 0.6,
          "east of the pin the whisper is in her left ear, on it in the middle, west of it in her right", [pan(x) for x in sorted(rows)])
    vq = lambda x: [b[2] for b in rows[x]["bqs"]][-1]
    check(vq(-2.2) > vq(-2.6) > vq(-3.0) and vq(-3.0) < 1.2 and vq(-3.8) > vq(-3.4), "thin as a reed at the edge, whole on the pin, thin again past it", [vq(x) for x in sorted(rows)])
    pg.mouse.up(); w.wait(800)
    print("  errors:", w.errors); check(not w.errors, "no errors (sound)")
    w.close()

    # ---- 3. the Hub muted: the same gesture, by the rings alone
    print("\n3. muted")
    w = H.stage_walk(p, OUT + "/muted", state(order_gallery_howto="seen", order_gallery_cine_intro="seen", order_ambience_muted="true"), PORT, 390, 844)
    js = w.js; pg = w.page
    pg.add_init_script(SPY)
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    js("window.STAGE_OPENERS[42]()"); w.wait(4200)
    check("sound is off" in js("document.getElementById('gallery-sound').innerText") and "rings of light round the horn" in js("document.getElementById('gallery-sound').innerText"),
          "muted, the panel points at the rings of light", js("document.getElementById('gallery-sound').innerText"))
    h0 = js("window.__gallery.hornAt()"); cur = [h0[0], h0[1] - 4]
    pg.mouse.move(cur[0], cur[1]); pg.mouse.down(); w.wait(80)
    drag(0, 0, 30); drag(-1.7, 0, 16); w.wait(500)
    ring_far = js("window.__gallery.world()")["ring"]
    drag(-2.5, 0.4, 8); w.wait(600); ring_near = js("window.__gallery.world()")["ring"]; w.shot("muted_near")
    drag(-3.0, 0, 8); w.wait(600); ring_on = js("window.__gallery.world()")["ring"]; w.shot("muted_on_pin")
    pg.mouse.up(); w.wait(1000)
    a = js(AU)
    check(ring_far == [0, 0] and 0 < ring_near[1] < ring_on[1] and ring_near[0] > ring_on[0], "the rings tighten and brighten all the same", (ring_far, ring_near, ring_on))
    check(len(a["srcs"]) == 0 and len(a["state"]) == 0, "and the room makes no sound at all", a)
    pg.click("#btn-gallery-horn-listen"); w.wait(500)
    check(js("window.__gallery.atFocus()"), "the chip by the horn listens: the west pin, without a sound")
    print("  errors:", w.errors); check(not w.errors, "no errors (muted)")
    w.close()

    # ---- 4. reduced motion: no ghost animation, no run-on, the rings stand still
    print("\n4. reduced motion")
    w = H.stage_walk(p, OUT + "/reduced", state(order_gallery_howto="seen", order_gallery_cine_intro="seen"), PORT, 1440, 900)
    js = w.js; pg = w.page
    pg.emulate_media(reduced_motion="reduce")
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    js("window.STAGE_OPENERS[42]()"); w.wait(4200)
    tf = []
    for _ in range(5):
        tf.append(js("(g => g.hidden ? '' : g.style.transform + '|' + g.style.opacity)(document.querySelector('.gallery3d-ghost'))")); w.wait(400)
    check(tf[0] and len(set(tf)) == 1, "the ghost hand rests on the horn and does not move", tf[:2])
    w.shot("reduced_ghost")
    w.wait(2600)
    check(not js("window.__gallery.world()").get("hand"), "and it goes after a moment")
    h0 = js("window.__gallery.hornAt()"); cur = [h0[0], h0[1] - 4]
    pg.mouse.move(cur[0], cur[1]); pg.mouse.down(); w.wait(80)
    drag(0, 0, 20); drag(-2.6, 0.2, 14, 16)
    hp = js("window.__gallery.world()")["horn"]
    pg.mouse.up(); w.wait(120)
    hp2 = js("window.__gallery.world()")["horn"]
    check(abs(hp[0] + 2.6) < 0.08 and hp2 == [-2.5, 0], "it follows the hand at once and, let go, stops in its half-vara with no run-on", (hp, hp2))
    r1 = js("(() => { const W = window.__gallery.gfx(); return W.rings.map(r => +r.scale.x.toFixed(3)); })()"); w.wait(500)
    r2 = js("(() => { const W = window.__gallery.gfx(); return W.rings.map(r => +r.scale.x.toFixed(3)); })()")
    check(r1 == r2 and r1[0] > r1[1] > r1[2] > 0, "the rings stand still", (r1, r2))
    w.shot("reduced_rings")
    print("  errors:", w.errors); check(not w.errors, "no errors (reduced motion)")
    w.close()
    print("\nFAILS:", fails)
