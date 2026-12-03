"""S25 deep audit probe (03-12-2026): what the first audit did not look at. On 1440x900 and 390x844 (films and How to play
seen), every phase reached through window.__shadow, and in each one: the labels over the scene (hooks, marks, wings, the tag
of what she has chosen) checked for being empty, clipped at the edge of the stage or lying on each other or on the notices
(toast, radio, subtitle, view button, letter strip, status); the taper at her pointer during the close-up of a scene; the
ticks of the prompter's book (only a line that has just become right may pop); the phone panel scrolled to the stagehand.
Screenshots of every phase. Args: OUT [VIEWS mac,phone] [PORT 8871]. Env: S25_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8871
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:600]))
    if not ok: fails.append(what)

LAYOUT = r"""() => {
  const st = document.getElementById('shadow3d-stage'), R = st.getBoundingClientRect();
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    let n = e; while (n && n !== document.body) { const c = getComputedStyle(n); if (+c.opacity < 0.2 || c.display === 'none') return false; n = n.parentElement; } const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const items = [];
  const add = (group, e, name) => { if (vis(e)) { const b = e.getBoundingClientRect(); items.push({ group, name: name || (e.textContent || '').trim().slice(0, 24) || e.className, l: b.left, t: b.top, r: b.right, b: b.bottom }); } };
  st.querySelectorAll('.shadow-marks.is-on > span').forEach((e) => add(e.className.split(' ')[0] + (e.classList.contains('sm-hook') ? '-hook' : e.classList.contains('sm-mark') ? '-mark' : ''), e));
  add('toast', st.querySelector('.calm-toast.is-on')); add('radio', document.querySelector('#modal-shadow-theatre .game-radio.is-on'));
  add('subtitle', st.querySelector('.chasm3d-subtitle.is-on')); add('viewbtn', document.getElementById('btn-shadow-view'));
  add('strip', document.querySelector('#shadow3d-strip.is-on')); add('status', st.querySelector('.chasm3d-clock'));
  add('taper', st.querySelector('.shadow-taper.is-on:not(.is-ghost)'), 'taper');
  const tag = st.querySelector('.sm-tag');
  const clipped = items.filter((i) => i.group.indexOf('sm-') === 0 && i.group !== 'sm-tick' && (i.l < R.left - 1 || i.r > R.right + 1 || i.t < R.top - 1 || i.b > R.bottom + 1)).map((i) => i.group + ':' + i.name);
  const hit = (a, b) => a.l < b.r - 2 && b.l < a.r - 2 && a.t < b.b - 2 && b.t < a.b - 2;
  const over = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.group === 'taper' || b.group === 'taper' || a.group === 'sm-tick' || b.group === 'sm-tick') continue;
    if (hit(a, b)) over.push(a.group + ':' + a.name + ' x ' + b.group + ':' + b.name);
  }
  return { clipped, over, tag: tag ? tag.textContent.trim() : null, tagShown: vis(tag), taper: items.some((i) => i.group === 'taper'),
    marksOn: !!st.querySelector('.shadow-marks.is-on'), phase: window.__shadow.phase() };
}"""

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        extra = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_radio_quiet": "true"}
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", extra=extra), PORT, vw, vh)
        if os.environ.get("S25_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open(); js = w.js; sh = "window.__shadow"
        stage = w.page.locator("#shadow3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        def layout(name, allow=()):
            L = js(LAYOUT)
            over = [o for o in L["over"] if not any(a in o for a in allow)]
            check(not L["clipped"], name + ": no label clipped at the edge of the stage", L["clipped"])
            check(not over, name + ": no label on another label or notice", over)
            return L
        js("window.STAGE_OPENERS[45]()"); w.wait(2200)
        L = js(LAYOUT)
        check(len(L["tag"] or "") > 4, "on opening the tag over what she has chosen says what it is", L["tag"])
        if not L["tagShown"]: w.wait(900); L = js(LAYOUT)
        check(L["tagShown"], "the tag is on show over the stage", L)
        shot("p1_open"); page("p1_open_page")
        layout("Part I, the stage")
        if tag == "phone":
            js("(() => { const pn = document.querySelector('#modal-shadow-theatre .chasm3d-panel'); const h = document.getElementById('shadow-hands'); h.scrollIntoView({ block: 'center' }); })()"); w.wait(500)
            page("p1_phone_pad")
            vis = js("(() => { const s = document.getElementById('shadow3d-stage').getBoundingClientRect(), h = document.getElementById('shadow-hands').getBoundingClientRect(); return { stageBottom: Math.round(s.bottom), stageTop: Math.round(s.top), padTop: Math.round(h.top), padBottom: Math.round(h.bottom), vh: innerHeight }; })()")
            print("  phone: stage and pad", vis)
            js("document.querySelector('#modal-shadow-theatre .chasm3d-panel').scrollTop = 0; document.querySelector('#modal-shadow-theatre .chasm3d-body').scrollTop = 0"); w.wait(300)
        # the pointer over the middle of the stage (the taper burns there for the rest of the walk on the Mac)
        R = js("(() => { const r = document.getElementById('shadow3d-stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; })()")
        # (the pointer rests on the panel while the hands are driven by the hook, so the taper lights nothing by itself)
        w.page.mouse.move(vw - 5, vh - 5)
        # Part I set through the hands
        js(f"{sh}.raise('moon'); {sh}.raise('tower'); {sh}.raise('mask')"); w.wait(300)
        js(f"{sh}.moveTo('lamp0', 1); {sh}.moveTo('lamp1', 3); {sh}.moveTo('lamp2', 5); {sh}.moveTo('moon', 4); {sh}.moveTo('mask', 10)"); w.wait(300)
        js(f"{sh}.light(0, true); {sh}.light(1, true)"); w.wait(300)
        js(f"{sh}.select('tower')"); w.wait(900)
        shot("p1_almost"); layout("Part I, almost set", allow=("toast",))
        js(f"{sh}.moveTo('tower', 7); {sh}.light(2, true)"); w.wait(600)
        check(js(f"{sh}.state().set"), "the stage is set")
        shot("p1_linen_falls"); w.wait(3200); shot("p2_hall"); page("p2_hall_page")
        layout("Part II, the hall", allow=("toast",))
        # scene I, line by line: a tick pops only when its own line comes right
        js(f"{sh}.light(1, false); {sh}.light(2, false)"); w.wait(200)
        js(f"{sh}.moveTo('lamp0', 0)"); w.wait(200)
        def pops():
            return js("[...document.querySelectorAll('#shadow-book .shadow-tick.is-ok')].map((t) => t.getAnimations().length > 0)")
        print("  ticks after line 1:", pops())
        w.wait(700)
        js(f"{sh}.moveTo('mask', 14)"); w.wait(150)
        a = pops()
        print("  ticks after line 3 (stranger to the wings):", a)
        check(a.count(True) <= 1, "a tick that was already right does not pop again when another line comes right", a)
        w.wait(700)
        js(f"{sh}.moveTo('moon', 3)"); w.wait(150)
        a = pops()
        check(a.count(True) == 0, "moving the moon (no line changes) pops no tick", a)
        js(f"{sh}.level(3); {sh}.level(4)"); w.wait(900)
        shot("s1_near"); layout("scene I, the moon one notch off", allow=("toast",))
        if tag == "mac":
            # the taper held at the wick of a lamp put out by the keys: the lamp must not take again by itself
            js(f"{sh}.light(1, true)"); w.wait(200)
            q = js(f"{sh}.wickOf(1)"); w.page.mouse.move(q[0], q[1] + 2); w.wait(900)
            js(f"{sh}.light(1, false)"); w.wait(1500)
            check(not js(f"{sh}.state().stage.lamps[1].lit"), "a lamp put out by the keys under the resting taper stays out", js(f"{sh}.taper()"))
            w.page.mouse.move(R[0] - 200, R[1] + 120); w.wait(300)
        js(f"{sh}.moveTo('moon', 4)"); w.wait(700)
        L = js(LAYOUT)
        check(L["phase"] == "close", "scene I: the camera closes in on the letters", L["phase"])
        if tag == "mac":
            check(not L["taper"], "the taper at her pointer steps aside while the letters burn in the close-up", L)
        shot("s1_burn"); w.wait(2000)
        # as the lock ends, the burning AL must fade out before the next scene's letters may gather (no flash of WA)
        seq = []
        for _ in range(26):
            o = js(f"{sh}.world()"); seq.append((o["k"], o["c"])); w.wait(80)
        first = next((c for k, c in seq if k == 1), None)
        print("  letters on the linen after scene I (scene, strength):", seq[::3])
        check(first is None or first <= 0.05, "the next scene's letters do not flash where the burning ones fade", seq)
        shot("s1_after"); w.wait(600)
        layout("after scene I", allow=("toast",))
        # scene II and III
        js(f"{sh}.moveTo('lamp2', 6); {sh}.light(2, true); {sh}.light(0, false); {sh}.moveTo('tower', 5); {sh}.moveTo('mask', 6); {sh}.moveTo('moon', 9); {sh}.level(3); {sh}.level(2)"); w.wait(700)
        shot("s2_burn"); w.wait(3800)
        js(f"{sh}.light(1, true); {sh}.light(2, false); {sh}.moveTo('mask', 14); {sh}.moveTo('tower', 11)"); w.wait(400)
        js(f"{sh}.view('back')"); w.wait(1800); shot("s3_behind"); layout("scene III, behind the linen", allow=("toast",))
        js(f"{sh}.view('front')"); w.wait(1200)
        js(f"{sh}.level(1); {sh}.level(0)"); w.wait(700); shot("s3_burn"); w.wait(3800)
        check(js(f"{sh}.state().scenes") == 3, "three scenes played")
        shot("p3_word"); page("p3_word_page"); layout("Part III", allow=("toast",))
        js(f"{sh}.speak('ALWAYS')"); w.wait(600)
        for i, t in enumerate((900, 2400, 4200, 5600, 7400, 9600, 11800, 14000, 15600)):
            w.wait(t - (0 if i == 0 else (900, 2400, 4200, 5600, 7400, 9600, 11800, 14000, 15600)[i - 1])); shot(f"film_{t:05d}")
        for _ in range(16):
            if js(f"{sh}.rewardOpen()"): break
            w.wait(500)
        check(js(f"{sh}.rewardOpen()"), "the reward opens")
        w.wait(8000); page("reward_8s")
        w.page.keyboard.press("Escape"); w.wait(900); shot("after_reward"); page("after_reward_page")
        # closed and opened again
        js("window.closeShadowTheatreModal()"); w.wait(700); js("window.STAGE_OPENERS[45]()"); w.wait(2200)
        shot("revisit"); page("revisit_page")
        errs = [e for e in w.errors if "favicon" not in e]
        check(not errs, "no JS errors", errs[:10])
        w.close()
print("FAILS:", fails)
