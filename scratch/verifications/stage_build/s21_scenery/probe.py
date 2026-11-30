"""S21 scenery probe: every camera of the Camera Obscura (the three shots of the opening film, pinned at both ends; the play
camera blurred, sharp and zoomed; Aurelia's hand on the wall; the closing turn to the dark glass), on 1440x900 and 390x844,
then the room's own smoke logic by hand (the same calls test_camera_obscura makes), fps and draw calls.
Args: OUT [VIEWS mac,phone] [PORT 8841]. Env: S21_LOW=1 (lowPower path), S21_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8841
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
BACK_Z, WALL_Z = 4.6, -3.2
# the opening film, as openingShots() writes it (from / to of each shot)
OPENING = [([-1.2, 2.2, 1.0], [0, 2.6, BACK_Z]), ([-0.5, 2.4, 2.4], [0, 2.6, BACK_Z]),
           ([0.6, 2.7, 4.0], [0, 2.4, -1]), ([0.2, 2.5, 2.2], [0, 2.5, WALL_Z]),
           ([2.6, 1.6, 0.6], [-0.5, 2.5, WALL_Z]), ([1.4, 2.0, 1.6], [0, 2.5, WALL_Z])]
PIN = """(() => { const G = window.__camera.gfx(); if (!G || G.camera.__pin) return; const look = G.camera.lookAt.bind(G.camera);
  G.camera.__pin = true; G.camera.lookAt = function (x, y, z) { const f = window.__freeCam; if (f) { this.position.set(f.p[0], f.p[1], f.p[2]);
  if (this.fov !== 50) { this.fov = 50; this.updateProjectionMatrix(); } G.cityPlane.material.opacity = 0.55 + 0.3 * G.sharpK; if (G.cone) { const e = (v) => v * v * (3 - 2 * v), c = (v) => Math.max(0, Math.min(1, v)), u = Math.max(0.02, Math.min(1, (4.58 - f.p[2]) / 7.78)); const d = Math.max(Math.abs(f.p[0]) / (2.6 * u), Math.abs(f.p[1] - (2.6 - 0.05 * u)) / (1.3 * u)); const gz = e(c((d - 0.75) / 0.2)) * (1 - e(c((d - 1.05) / 0.3))); G.cone.material.uniforms.uK.value = (1 - gz) * (0.08 + 0.1 * G.sharpK); } look(f.l[0], f.l[1], f.l[2]); } else look(x, y, z); }; })()"""
FPS = """async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"})
        st.pop("order_camera_obscura_completed", None)
        w = H.stage_walk(p, os.path.join(OUT, tag), st, PORT, vw, vh)
        if os.environ.get("S21_LOW"): w.page.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })")
        if os.environ.get("S21_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        if os.environ.get("S21_CINE"):
            js("localStorage.removeItem('order_camera_cine_intro')"); js("window.STAGE_OPENERS[41]()"); w.wait(300)
            st_ = w.page.locator("#camera3d-stage")
            for k in range(14):
                if not js("window.__camera.cine()"): break
                st_.screenshot(path=os.path.join(w.out, "cine_%02d.png" % k)); w.wait(1100)
            js("window.closeCameraObscuraModal()"); w.wait(800)
        js("window.STAGE_OPENERS[41]()"); w.wait(3500)
        stage = w.page.locator("#camera3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        modal_open = lambda: js("getComputedStyle(document.getElementById('modal-camera-obscura')).display") != "none"
        # ---- the room's own smoke logic, by hand ----
        check(modal_open() and js("window.__camera.angle()") == 180 and not js("window.__camera.sharp()")
              and js("document.getElementById('camera-city').style.filter").startswith("blur"), "opens upside down and blurred")
        wd, wall = js("window.__camera.world()"), js("window.__camera.wallRect()")
        check(wd.get("gl") and wd.get("phase") == "wall" and wd.get("picture") and wd.get("post") and wd.get("sharpK", 1) < 0.3 and wall
              and all(abs(a - b) <= 3 for a, b in zip(wd["rect"], wall)), "drawing lies on the 3D picture", (wd, wall))
        check(js("document.querySelectorAll('#camera-city .camera-spot').length") == 11 and js("document.querySelectorAll('#camera-city .camera-smoke').length") == 9, "11 spots, 9 puffs")
        shot("play_0_blurred"); w.page.screenshot(path=os.path.join(w.out, "play_0_page.png"))
        js("window.__camera.pick('house_d')"); w.wait(200)
        check(js("localStorage.getItem('order_camera_obscura_completed')") is None and js("window.__camera.fails()") == 0, "blurred pick costs nothing")
        w.page.focus("#camera-ring"); w.page.keyboard.press("Home")
        check(js("window.__camera.angle()") == 0 and js("window.__camera.sharp()"), "Home: upright and sharp")
        for _ in range(12):
            wd = js("window.__camera.world()")
            if wd.get("sharpK", 0) > 0.8: break
            w.wait(250)
        check(wd.get("sharpK", 0) > 0.8 and abs(wd.get("lens", 1)) < 0.01, "beam brightens as the lens comes true", wd)
        w.wait(1500); shot("play_1_sharp"); w.page.screenshot(path=os.path.join(w.out, "play_1_page.png"))
        fps = js(FPS)
        info = js("(() => { const r = window.__camera.gfx().renderer; r.info.autoReset = false; r.info.reset(); window.__camera.frames(1); const o = { calls: r.info.render.calls, tris: r.info.render.triangles, geos: r.info.memory.geometries, tex: r.info.memory.textures, progs: r.info.programs.length }; r.info.autoReset = true; return o; })()")
        print(tag, "play fps:", fps, "one frame (all passes, shadows included):", info, "pixelRatio:", js("window.__camera.gfx().renderer.getPixelRatio()"))
        # zoomed in with the wheel (tDist 0.7)
        js("window.__camera.gfx().cam.tDist = 0.7"); w.wait(2500); shot("play_2_zoom")
        check(js("(() => { const a = window.__camera.world().rect, b = window.__camera.wallRect(); return a && b && a.every((v, i) => Math.abs(v - b[i]) <= 3); })()"), "zoomed: drawing still on the wall")
        js("window.__camera.gfx().cam.tDist = 1"); w.wait(1500)
        w.page.keyboard.press("End"); w.page.keyboard.press("PageDown"); w.page.keyboard.press("ArrowLeft")
        check(js("window.__camera.angle()") == 130, "End, PageDown, Left = 130")
        w.wait(1200); shot("play_3_turned")
        js("window.__camera.setAngle(0)")
        js("window.__camera.pick('windmill')"); w.wait(100)
        check("exactly as it was" in js("document.getElementById('camera-feedback').innerText") and js("window.__camera.fails()") == 1, "unchanged place refused")
        js("window.__camera.pick('tower')"); w.wait(100)
        check(js("window.__camera.found()") == ["flag"], "the flag is a change")
        # ---- the opening film, pinned ----
        js(PIN); js("document.getElementById('camera3d-picture').style.visibility = 'hidden'")
        for i, (pp, ll) in enumerate(OPENING):
            js("a => { window.__freeCam = a; }", {"p": pp, "l": ll}); w.wait(1100); shot("film_in_%d%s" % (i // 2 + 1, "ab"[i % 2]))
        js("a => { window.__freeCam = a; }", {"p": [0.2, 1.85, 1.2], "l": [1.85, 1.85, 4.54]}); w.wait(1100); shot("film_out_glass_pinned")
        js("window.__freeCam = null; document.getElementById('camera3d-picture').style.visibility = ''"); w.wait(1500)
        # ---- the find: Aurelia's hand on the wall, then the turn to the dark glass ----
        w.page.focus("#camera-city .camera-spot[data-place='house_d']"); w.page.keyboard.press("Enter"); w.wait(500)
        check(js("localStorage.getItem('order_camera_obscura_completed')") == "true" and js("window.__camera.angle()") == 0, "the narrow house: found")
        got = set()
        for _ in range(60):
            wd = js("window.__camera.world()")
            e = js("window.__camera.gfx() && (performance.now())")
            if wd.get("phase") == "wall" and not wd.get("picture") and "hand" not in got:
                w.wait(1400); shot("end_1_hand"); got.add("hand")
            if wd.get("phase") == "end" and "turn" not in got:
                w.wait(2500); shot("end_2_glass"); got.add("turn")
            if wd.get("phase") == "end" and wd.get("ghost") and "ghost" not in got:
                w.wait(2200); shot("end_3_ghost"); got.add("ghost"); break
            w.wait(300)
        check(wd.get("phase") == "end" and wd.get("ghost") and not wd.get("picture"), "camera turns to the dark glass, ghost shows", wd)
        for _ in range(40):
            if js("window.__camera.rewardOpen()"): break
            w.wait(500)
        check(js("window.__camera.rewardOpen()"), "the reward rises by itself")
        w.page.keyboard.press("Escape"); w.wait(1500); shot("end_4_after")
        print(tag, "errors:", w.errors[:6])
        check(not w.errors, "no page or console errors", w.errors[:3])
        w.close()
print("FAILS:", fails)
