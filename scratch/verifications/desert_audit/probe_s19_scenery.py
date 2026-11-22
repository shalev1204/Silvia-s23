"""S19 scenery: how the inner chamber of Tower II looks in every part of the station. Opens the station from a state file
(Station 18 done), once per part (the door, the disc, the weighing, the vow, the end), and saves shots of the stage at the
camera each part uses, at the edges of what she can turn it to, and at both ends of every shot of the two films (the camera is
pinned from here, so a slow machine cannot blur which shot is which). Scenery only: it seeds the save and reads __oracle; it
never solves by hand.
Args: STATE_JSON OUT [PORT] [VIEWS mac,phone] [PARTS door,disc,weigh,vow,end]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
STATE, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8829
VIEWS = (sys.argv[4] if len(sys.argv) > 4 else "mac,phone").split(",")
PARTS = (sys.argv[5] if len(sys.argv) > 5 else "door,disc,weigh,vow,end").split(",")
W.start_server(port=PORT)
save = dict((lambda s: s.get("data", s))(json.load(open(STATE))))
# the bronze doors of the gates have opened and Hermes is down the inner stair with the founders' lamp: the chamber itself is what is looked at
save.update({"order_oracle_howto": "seen", "order_oracle_cine_intro": "seen", "order_oracle_key": "turned", "order_oracle_lamp": "lit",
             "order_gates_return": json.dumps({"sealed": True, "asked": True, "survey": True, "done": True, "ending": "trusted", "keepers": False})})
AWAKE = {"order_oracle_awake": "true"}
TRUE = dict(AWAKE, order_oracle_disc="000")
SEEDS = {
    "door": {},
    "disc": AWAKE,
    "weigh": TRUE,
    "vow": dict(TRUE, order_oracle_weigh_step="3", order_oracle_when_read="true", order_oracle_hour="dusk"),
    "end": dict(TRUE, order_oracle_weigh_step="3", order_oracle_when_read="true", order_oracle_hour="dusk",
                order_oracle_horizon_completed="true", order_oracle_cine_outro="seen"),
}
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
RAD, WALL_H, ORACLE_Z, ALTAR_Z = 6.4, 6.6, -1.0, -2.7
# The camera pinned from outside: placeCamera sets the position and then looks, so a lookAt that overrides both wins every frame
PIN = """(() => { const G = window.__oracle.gfx(); if (!G || G.camera.__pin) return; const look = G.camera.lookAt.bind(G.camera);
  G.camera.__pin = true; G.camera.lookAt = function (x, y, z) { const f = window.__freeCam; if (f) { this.position.set(f.p[0], f.p[1], f.p[2]); look(f.l[0], f.l[1], f.l[2]); } else look(x, y, z); }; })()"""
OPENING = [([0, 4.6, RAD + 7.5], [0, 1.4, RAD], [0, 2.6, RAD + 5.2], [0, 1.6, RAD]),
           ([0.6, WALL_H + 2.6, 1.2], [0, 0.6, -1.6], [0.4, WALL_H, 2.4], [0, 0.8, -1.8]),
           ([1.7, 1.7, 1.4], [0, 1.6, ORACLE_Z], [1.0, 1.65, 0.7], [0, 1.65, ORACLE_Z])]
ENDING = [([2.7, 1.9, 2.5], [0, 1.5, 0.1], [1.8, 1.75, 1.7], [0, 1.55, -0.2]),
          ([0.4, 1.4, 3.6], [0, 2.2, ALTAR_Z], [0.2, 2.5, 2.7], [0, WALL_H + 2, ALTAR_Z]),
          ([0, 2.1, -1.4], [0, 1.6, RAD], [0, 2.5, 0.5], [0, 1.5, RAD + 2])]

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        for part in PARTS:
            st = dict(save); st.update(SEEDS[part])
            w = Walk(p, os.path.join(OUT, tag), st, PORT, vw, vh)
            w.open(); w.js("window.openOracleModal()"); w.wait(2500)
            for _ in range(40):
                if not w.js("window.__oracle.cine()"): break
                w.js("window.__oracle.skipCine()"); w.wait(400)
            if w.js("getComputedStyle(document.getElementById('modal-oracle-horizon')).display") == "none":
                print(tag, part, "DID NOT OPEN"); w.b.close(); continue
            if w.js("window.__oracle.rewardOpen()"): w.js("document.querySelector('#modal-oracle-horizon .chasm3d-reward-stay').click()")
            if w.js("!!(window.RelicUse && window.RelicUse.isOpen())"): w.js("window.RelicUse.close()")
            w.js(PIN); w.wait(3500)
            stage = w.page.locator("#oracle3d-stage")
            def shot(name):
                stage.screenshot(path=os.path.join(w.out, "%s_%s.png" % (part, name)))
            def free(pp, ll, name, ms=900):
                w.js("a => { window.__freeCam = a; }", {"p": pp, "l": ll}); w.wait(ms); shot(name)
            def unfree():
                w.js("window.__freeCam = null"); w.wait(300)
            def orbit(yaw, pitch, kdist, name):
                w.js("a => { const c = window.__oracle.gfx().cam; c.tYaw = a[0]; c.tPitch = a[1]; c.tDist = a[2]; }", [yaw, pitch, kdist])
                w.wait(2200); shot(name)
            print(tag, part, "world:", json.dumps(w.js("window.__oracle.world()"))[:260],
                  "calls:", w.js("window.__oracle.gfx().renderer.info.render.calls"), "tris:", w.js("window.__oracle.gfx().renderer.info.render.triangles"))
            print(tag, part, "frames in 3 s:", w.js("new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); })"),
                  "pixel ratio:", w.js("window.__oracle.gfx().renderer.getPixelRatio()"))
            shot("0_view")
            w.page.screenshot(path=os.path.join(w.out, "%s_0_page.png" % part))
            # the edges of what she can turn the camera to (drag ±0.5, tilt -0.3 to 0.45, wheel 0.6 to 1.7)
            orbit(0.5, 0, 1, "1_right"); orbit(-0.5, 0, 1, "2_left"); orbit(0, 0.45, 1.7, "3_high_far"); orbit(0, -0.3, 0.6, "4_low_near")
            orbit(0.5, 0.2, 1.7, "5_right_far"); orbit(-0.5, 0.2, 1.7, "6_left_far"); orbit(0, 0, 1, "7_back")
            if part == "door":
                for i, (a, b, c, d) in enumerate(OPENING):
                    free(a, b, "f%da" % (i + 1)); free(c, d, "f%db" % (i + 1))
                unfree()
            if part == "disc":
                # up the shaft along the beam, and up at the dome, in the grey hour
                free([0, 1.7, ALTAR_Z + 0.2], [0, 9.72, 0], "8_shaft"); free([0.2, 2.5, 2.7], [0, WALL_H + 2, ALTAR_Z], "9_dome"); unfree()
            if part == "weigh":
                # a word on the pan, the light gone from the altar, and the moon over the opening
                w.js("window.__oracle.word('FEAR')"); w.wait(1800); shot("8_loaded")
                w.js("window.__oracle.expireLight()"); w.wait(2500); shot("9_dark")
                w.js("window.__oracle.moon()"); w.wait(2500); shot("10_moon")
                free([0.2, 2.5, 2.7], [0, WALL_H + 2, ALTAR_Z], "11_moon_up"); free([0, 1.7, ALTAR_Z + 0.2], [0, 9.72, 0], "12_moon_shaft"); unfree()
            if part == "end":
                for i, (a, b, c, d) in enumerate(ENDING):
                    free(a, b, "f%da" % (i + 1)); free(c, d, "f%db" % (i + 1))
                # round the chamber from its middle, and straight up at the opening in the roof
                for k, (dx, dz) in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0), (0.7, -0.7), (-0.7, -0.7))):
                    free([0 - dx * 1.5, 2.2, 0 - dz * 1.5], [dx * RAD, 2.6, dz * RAD], "g%d_wall" % k)
                free([0.1, 1.2, 2.0], [0, WALL_H + 3, 0], "h_up"); free([0, 1.7, ALTAR_Z + 0.2], [0, 9.72, 0], "i_shaft")
                unfree()
            print(tag, part, "errors:", [e for e in w.errors if "404" not in e][:6])
            w.b.close()
