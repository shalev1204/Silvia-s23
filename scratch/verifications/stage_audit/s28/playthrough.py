"""S28 audit playthrough (03-12-2026, the integrated room; from stage_build/s28/probe.py): The Stage of the Mirror Speaker on 1440x900 and 390x844.
The opening film (three shots), the How to play (four pages), Part I (a piece hovered and a wrong piece clicked on the 3D ledge,
the right one from the panel, the rest laid), Part II (the reflection gives the ninth), the heal, Part III (a door touched by mistake,
the five arches touched in the glass), the name turning round, the closing film with the intercepted message, and the reward.
Screenshots and the console errors of each view. Args: OUT [VIEWS mac,phone] [PORT 8848]. Env: S28_CALM=1 (reduced motion)."""
import json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8848
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
CALM = bool(os.environ.get("S28_CALM"))
FPS = """async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        fresh = tag == "mac" and not CALM
        extra = {"order_inventory_relics": RELICS}
        if not fresh: extra.update({"order_mirror_stage_howto": "seen", "order_mirror_stage_cine_intro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "")), H.stage_state("s23", "s24", "s25", "s26", "s27", extra=extra), PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#mstage3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        page = lambda name: w.page.screenshot(path=os.path.join(w.out, name + ".png"))
        mouse_at = lambda pt: (w.page.mouse.move(pt[0], pt[1]), w.wait(600))
        check(js("typeof window.STAGE_OPENERS[48]") == "function" and js("typeof window.STAGE_CARDS[48]") == "function", "registered on node 48")
        js("window.STAGE_OPENERS[48]()"); w.wait(1800)
        check(js("getComputedStyle(document.getElementById('modal-mirror-stage')).display") != "none", "modal opens")
        wd = js("window.__mirrorstage.world()")
        check(wd.get("gl") and wd.get("onTray") == 8 and wd.get("set") == 0, "3D stage, eight pieces on the velvet, no gap filled", wd)
        if fresh:
            check(js("window.__mirrorstage.cine()"), "opening film plays")
            shot("cine_1"); w.wait(5800); shot("cine_2"); w.wait(5400); shot("cine_3"); w.wait(6800)
            check(not js("window.__mirrorstage.cine()") and js("!document.getElementById('mstage3d-howto').hidden"), "film ends on the How to play")
            for i in range(4):
                page(f"howto_{i}"); js("document.getElementById('btn-mstage-howto-next').click()"); w.wait(450)
            check(js("document.getElementById('mstage3d-howto').hidden"), "How to play closes on Begin")
        w.wait(1200)
        page("play_0_page"); shot("play_0_stage")
        st = js("window.__mirrorstage.state()")
        check(st["set"] == 0 and st["part"] == 1, "Part I open at Gap I", st)
        check(js("document.getElementById('mstage-ninth-step').classList.contains('is-locked') && document.getElementById('mstage-arches-step').classList.contains('is-locked')"), "Parts II and III locked")
        # hover a piece on the 3D ledge, then click a wrong one (piece III) on the ledge
        pt = js("(() => { const q = window.__mirrorstage.pieceAt(0); return window.__mirrorstage.screenOf(q[0], q[1], q[2]); })()")
        mouse_at(pt); shot("hover_piece_I")
        check(js("!!document.querySelector('.ms-hover') && document.querySelector('.ms-hover').style.display !== 'none'"), "hover label over the piece")
        # the gesture: piece III carried by hand to Gap I and let go there (it slides back)
        def carry(pi, gap, snap=None):
            a = js(f"window.__mirrorstage.grabAt({pi})"); w.page.mouse.move(a[0], a[1]); w.page.mouse.down(); w.wait(300)
            b = js(f"window.__mirrorstage.gapAt({gap})")
            for k in range(1, 13): w.page.mouse.move(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12); w.wait(30)
            w.wait(400)
            if snap: shot(snap)
        carry(2, 0, "carry_wrong"); w.page.mouse.up(); w.wait(500 if CALM else 700); shot("wrong_mid"); w.wait(2200)
        st = js("window.__mirrorstage.state()")
        check(st["set"] == 0 and st["misses"] == 1 and not st["busy"], "wrong piece slides back, one miss", st)
        page("wrong_page")
        # the right piece from the panel
        js("document.querySelector('#mstage-pieces .mstage-piece[aria-label*=\"moon\"]').click()"); w.wait(900); shot("right_mid"); w.wait(2200)
        st = js("window.__mirrorstage.state()")
        check(st["set"] == 1, "piece I laid from the panel", st)
        page("one_set_page")
        # II by a 3D click, then III..VIII
        a = js("window.__mirrorstage.grabAt(1)"); w.page.mouse.click(a[0], a[1]); w.wait(600)
        b = js("window.__mirrorstage.gapAt(1)"); w.page.mouse.move(b[0], b[1]); w.wait(500); shot("tap_held"); w.page.mouse.click(b[0], b[1]); w.wait(3000)
        check(js("window.__mirrorstage.state().set") == 2, "piece II laid by a tap on the ledge and a tap on its gap", js("window.__mirrorstage.state()"))
        for pi in range(2, 7):
            js(f"window.__mirrorstage.lay({pi}, false)"); w.wait(2600 if not CALM else 500)
        shot("seven_set"); page("seven_set_page")
        fps = js(FPS); calls = js("window.__mirrorstage.gfx().renderer.info.render.calls")
        print("  fps", fps, "draw calls", calls)
        js("window.__mirrorstage.lay(7, false)"); w.wait(1800 if not CALM else 400)
        check(js("window.__mirrorstage.state().set") == 8, "eight in the frame", js("window.__mirrorstage.state()"))
        if not CALM:
            check(js("window.__mirrorstage.world().phase") == "speaker", "camera turns to the side mirror", js("window.__mirrorstage.world()"))
            shot("speaker_1"); w.wait(1500); shot("speaker_2")
        w.wait(2600)
        check(js("window.__mirrorstage.state().ninth"), "the ninth piece is given")
        check(not js("document.getElementById('mstage-ninth-step').classList.contains('is-locked')"), "Part II unlocked")
        page("ninth_page"); shot("ninth_stage")
        js("document.getElementById('btn-mstage-ninth').click()"); w.wait(900); shot("ninth_fly"); w.wait(2000)
        check(js("window.__mirrorstage.state().set") == 9, "ninth laid", js("window.__mirrorstage.state()"))
        shot("heal_1"); w.wait(2200); shot("heal_2"); w.wait(2500); shot("glass_whole")
        page("glass_whole_page")
        check(js("window.__mirrorstage.name()") is None and not js("document.getElementById('mstage-name').textContent"), "no name before the arches")
        # a door, by mistake, in the glass
        pt = js("(() => { const a = window.__mirrorstage.archAt(7); return window.__mirrorstage.screenOf(a[0], a[1], a[2]); })()")
        w.page.mouse.click(pt[0], pt[1]); w.wait(800)
        check(js("document.getElementById('mstage-arches-feedback').classList.contains('is-error')"), "a door is not counted", js("document.getElementById('mstage-arches-feedback').textContent"))
        for i in range(4):
            pt = js(f"(() => {{ const a = window.__mirrorstage.archAt({i}); return window.__mirrorstage.screenOf(a[0], a[1], a[2]); }})()")
            if i == 0: mouse_at(pt); shot("hover_arch")
            w.page.mouse.click(pt[0], pt[1]); w.wait(700)
        check(js("window.__mirrorstage.state().arches") == [0, 1, 2, 3], "four arches counted in the glass", js("window.__mirrorstage.state()"))
        shot("four_arches"); page("four_arches_page")
        js("document.querySelectorAll('#mstage-facade .mstage-arch')[4].click()"); t_win = time.time(); w.wait(1400)
        st = js("window.__mirrorstage.state()")
        check(st["done"] and js("localStorage.getItem('order_mirror_stage_completed')") == "true", "won", st)
        nm = js("window.__mirrorstage.name()") or ""
        check(len(nm) > 5 and nm == nm.upper(), "the glass speaks a name")
        shot("name_1"); w.wait(2200); shot("name_2"); w.wait(2000); shot("name_3")
        page("won_page")
        check(js("document.getElementById('mstage-name').textContent") == nm, "name in the panel")
        if not CALM:
            # the name holds the right way round for a long breath (the closing film starts 8.4 s after the fifth arch)
            w.wait(max(0, int((7.4 - (time.time() - t_win)) * 1000))); el = time.time() - t_win; shot("name_4_hold")
            check(not js("window.__mirrorstage.cine()"), "the name holds before the closing film (%.1f s after the fifth arch)" % el)
            w.wait(max(0, int((9.6 - (time.time() - t_win)) * 1000))); shot("close_1"); w.wait(4500)
            check(js("window.__mirrorstage.cine()"), "closing film plays")
            shot("close_2"); w.wait(1500)
            check(js("document.getElementById('mstage-intercept').classList.contains('is-on')"), "the intercepted message shows on the climb shot")
            shot("close_2_intercept"); w.wait(6000); shot("close_3"); w.wait(6500); shot("close_4"); w.wait(5500)
        else:
            check(js("document.getElementById('mstage-intercept').classList.contains('is-on')"), "the intercepted message shows (reduced motion)")
            shot("intercept_calm"); w.wait(2500)
        for _ in range(16):
            if js("window.__mirrorstage.rewardOpen()"): break
            w.wait(500)
        check(js("window.__mirrorstage.rewardOpen()"), "reward opens")
        w.wait(2600); page("reward"); w.wait(5500); page("reward_lines")
        geo = js("""(() => { const r = document.querySelector('.chasm3d-reward.is-on') || document.querySelector('.chasm3d-reward');
          if (!r) return null; const q = (s) => { const n = r.querySelector(s); if (!n) return null; const b = n.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
          const hid = [...r.querySelectorAll('.drw-lines li')].filter((n) => +getComputedStyle(n).opacity < 0.5).length;
          return { box: q('.rw-grid'), map: q('.rw-map'), sub: q('.rw-sub'), next: q('.rw-next'), loot: q('.rw-loot'), hiddenLines: hid, scroll: r.scrollHeight > r.clientHeight + 2 }; })()""")
        print("   reward geometry:", geo)
        js("[...document.querySelectorAll('.chasm3d-reward *')].forEach(e => { if (e.scrollHeight > e.clientHeight + 20) e.scrollTop = e.scrollHeight; })"); w.wait(500); page("reward_end")
        w.page.keyboard.press("Escape"); w.wait(1000); shot("room_after")
        wd = js("window.__mirrorstage.world()")
        check(wd.get("set") == 9 and wd.get("heal", 0) > 0.95, "mirror whole after the reward", wd)
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:30]]
        if errs: fails.append(tag + ": console errors")
        w.close()
print("FAILS:", fails)
