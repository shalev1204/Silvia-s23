"""S18 scenery: how the burning atrium of Tower II looks in every part of the station. Opens the station from a state
file (Station 17 done), once per part (the stele asleep, the knocks, the fire, the end), and saves shots of the stage at the
camera each part uses, at the edges of what she can turn it to, and at both ends of every shot of the two films (the camera is
pinned from here, so a slow machine cannot blur which shot is which). Scenery only: it reads __stele and never solves by hand.
A last word picks a machine to stand in for: "lowpower" (two cores: the lighter scenery) or "reduced" (prefers-reduced-motion).
Args: STATE_JSON OUT [PORT] [VIEWS mac,phone] [PARTS stele,knocks,fire,end] [lowpower|reduced]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
STATE, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8828
VIEWS = (sys.argv[4] if len(sys.argv) > 4 else "mac,phone").split(",")
PARTS = (sys.argv[5] if len(sys.argv) > 5 else "stele,knocks,fire,end").split(",")
MODE = sys.argv[6] if len(sys.argv) > 6 else ""
W.start_server(port=PORT)
save = dict((lambda s: s.get("data", s))(json.load(open(STATE))))
save.update({"order_stele_howto": "seen", "order_stele_cine_intro": "seen", "order_stele_sound": "off"})
SEEDS = {
    "stele": {},
    "knocks": {"order_stele_awake": "true"},
    "fire": {"order_stele_awake": "true", "order_stele_knocks": "4"},
    "end": {"order_stele_awake": "true", "order_stele_knocks": "4", "order_polybius_stele_completed": "true", "order_stele_cine_outro": "seen",
            "order_stele_falcon": "no"},
}
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
# The camera pinned from outside: placeCamera sets the position and then looks, so a lookAt that overrides both wins every frame
PIN = """(() => { const G = window.__stele.gfx(); if (!G || G.camera.__pin) return; const look = G.camera.lookAt.bind(G.camera);
  G.camera.__pin = true; G.camera.lookAt = function (x, y, z) { const f = window.__freeCam; if (f) { this.position.set(f.p[0], f.p[1], f.p[2]); look(f.l[0], f.l[1], f.l[2]); } else look(x, y, z); }; })()"""

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        for part in PARTS:
            st = dict(save); st.update(SEEDS[part])
            w = Walk(p, os.path.join(OUT, tag), st, PORT, vw, vh)
            w.page.add_init_script("localStorage.setItem('order_stele_march_start', String(Date.now() - 7 * 3600 * 1000))")
            if MODE == "lowpower": w.page.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })")
            if MODE == "reduced": w.page.emulate_media(reduced_motion="reduce")
            w.open(); w.js("window.openSteleModal()"); w.wait(2500)
            for _ in range(40):
                if not w.js("window.__stele.cine()"): break
                w.js("window.__stele.skipCine()"); w.wait(400)
            if w.js("getComputedStyle(document.getElementById('modal-polybius-stele')).display") == "none":
                print(tag, part, "DID NOT OPEN"); w.b.close(); continue
            w.js(PIN); w.wait(2500)
            stage = w.page.locator("#stele3d-stage")
            def shot(name):
                stage.screenshot(path=os.path.join(w.out, "%s_%s.png" % (part, name)))
            def free(pp, ll, name, ms=900):
                w.js("a => { window.__freeCam = a; }", {"p": pp, "l": ll}); w.wait(ms); shot(name)
            def unfree():
                w.js("window.__freeCam = null"); w.wait(300)
            def orbit(dyaw, pitch, kdist, name):
                w.js("a => { const c = window.__stele.gfx().cam; c.tYaw = c.yaw0 + a[0]; if (a[1] != null) c.tPitch = a[1]; c.tDist = c.dist0 * a[2]; }", [dyaw, pitch, kdist])
                w.wait(2200); shot(name)
            print(tag, part, MODE, "world:", json.dumps(w.js("window.__stele.world()"))[:260], "lowPower:", w.js("window.__stele.gfx().lowPower"),
                  "moving scenery (6 when all of it was built):", w.js("window.__stele.gfx().live.length"))
            shot("0_view")
            w.page.screenshot(path=os.path.join(w.out, "%s_0_page.png" % part))
            orbit(0.8, None, 1, "1_right"); orbit(-0.8, None, 1, "2_left"); orbit(0, 0.15, 1.6, "3_low_far"); orbit(0, 1.35, 1.0, "4_high")
            orbit(0.8, 0.15, 0.5, "5_low_near"); orbit(0, None, 1, "6_back")
            g = w.js("(() => { const a = window.__stele.atrium, S = 2.4, wx = x => (x - 4) * S, wz = y => (y - 4) * S; return { sx: wx(a.stele[0]), sz: wz(a.stele[1]), hx: wx(a.hatch[0]), hz: wz(a.hatch[1]), wx2: wx(2), wz7: wz(7), wx0: wx(0), wz1: wz(1), wx26: wx(2.6), wz6: wz(6), wz2: wz(2) }; })()")
            if part == "stele":
                # the opening film (openingShots in the station), both ends of each shot
                free([0, 30, 26], [0, 0, -1], "f1a"); free([0, 21, 18], [0, 0, -2], "f1b")
                free([g["wx2"], 2.6, g["wz7"]], [g["wx0"], 2, g["wz1"]], "f2a"); free([g["wx26"], 3.4, g["wz6"]], [g["wx0"], 1.6, g["wz2"]], "f2b")
                free([g["sx"] + 4.6, 3, g["sz"] + 6], [g["sx"], 1.6, g["sz"]], "f3a"); free([g["sx"] + 2.7, 2.2, g["sz"] + 4.3], [g["sx"], 1.6, g["sz"]], "f3b")
                # the scenery itself, from where no part of the game looks: the great doors, the north wall, the library, the tower from outside
                free([2, 2.6, 0.6], [10.8, 2.5, 0], "d_gate"); free([3, 2.4, -2], [0.5, 2.2, -10.8], "d_north"); free([2, 3, -2], [-10.8, 3.2, -4.2], "d_west")
                free([-26, 9, 30], [0, 5, -4], "d_out"); free([15, 2.5, 22], [-8, 13, -8], "d_sky"); free([9, 1.7, 9], [-6, 4.5, -9], "d_in")
                unfree()
            if part == "fire":
                moves, _ = W.atrium_search(w.js("window.__stele.atrium"))
                for i, (dx, dy) in enumerate(moves[:-1]):
                    w.js("window.__stele.move(%d, %d)" % (dx, dy)); w.wait(700)
                    if i in (3, 7, 11):
                        w.wait(900); shot("t%02d" % (i + 1))
                        # the same turn from the camera the crossing is played with (a double click gives it back), then low again
                        w.js("document.getElementById('stele3d-canvas').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))"); w.wait(2200); shot("t%02d_top" % (i + 1))
                        w.js("(() => { const c = window.__stele.gfx().cam; c.tPitch = 0.15; })()"); w.wait(1500)
                orbit(0.5, 0.45, 0.6, "t12_low"); orbit(0, None, 1, "t12_back")
                # the last step, live: the hatch, the Servant coming up (the satchel's tray, if it asks, is closed: Hermes heaves)
                w.js("window.__stele.move(%d, %d)" % tuple(moves[-1])); w.wait(900)
                if w.js("window.__stele.state().hatchPending"): w.js("window.RelicUse.close()"); w.wait(300)
                w.wait(2500); shot("u_hatch"); w.wait(3000); shot("v_servant"); w.wait(2500); shot("w_out")
            if part == "end":
                # the closing film (endingShots in the station), both ends of each shot
                free([g["hx"] - 3.4, 2.3, g["hz"] + 4.6], [g["hx"] - 0.3, 1.1, g["hz"] + 0.9], "f1a"); free([g["hx"] - 2.3, 1.8, g["hz"] + 3.4], [g["hx"] - 0.2, 1.15, g["hz"] + 0.9], "f1b")
                free([0, 24, 20], [0, 0, -1], "f2a"); free([-2, 33, 13], [-2, 0, 0], "f2b")
                free([g["sx"] - 3.8, 2.9, g["sz"] + 5.8], [g["sx"], 1.7, g["sz"]], "f3a"); free([g["sx"] - 2.1, 2.2, g["sz"] + 4.1], [g["sx"], 1.65, g["sz"]], "f3b")
                unfree()
            fps = w.js("""(async () => { let n = 0; const t0 = performance.now(); await new Promise(r => { const f = () => { n++; if (performance.now() - t0 > 2000) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2); })()""")
            info = w.js("(() => { const i = window.__stele.gfx().renderer.info; i.autoReset = false; i.reset(); window.__stele.frames(1); const o = { calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures }; i.autoReset = true; return o; })()")
            print(tag, part, "fps:", fps, "renderer:", json.dumps(info))
            print(tag, part, "errors:", [e for e in w.errors if "404" not in e][:6])
            w.b.close()
