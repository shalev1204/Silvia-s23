"""S20 scenery: how the gate of Tower III and the plateau around it look in every part of the station. Opens the station from a
state file (Station 19 done), once per part (the gate shut, the wall opening, the first and the last mask, the end), and saves
shots of the stage at the camera each part uses, at the edges of what she can turn it to, and at both ends of every shot of the
two films (the camera is pinned from here, so a slow machine cannot blur which shot is which). Scenery only: the one thing it
plays is the word of the gate, to watch the wall open; the masks are never drawn by hand.
Args: STATE_JSON OUT [PORT] [VIEWS mac,phone] [PARTS gate,open,mask0,mask2,end]. Env: S20_LOW=1, S20_CALM=1."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
STATE, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8830
VIEWS = (sys.argv[4] if len(sys.argv) > 4 else "mac,phone").split(",")
PARTS = (sys.argv[5] if len(sys.argv) > 5 else "gate,open,mask0,mask2,end").split(",")
W.start_server(port=PORT)
save = dict((lambda s: s.get("data", s))(json.load(open(STATE))))
save.update({"order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_march_start": "1", "order_masks_march_bypassed": "true"})
AWAKE = {"order_masks_gate_awake": "true"}
SEEDS = {
    "gate": {},
    "open": {},
    "mask0": dict(AWAKE),
    "mask2": dict(AWAKE, order_masks_carved="2"),
    "end": dict(AWAKE, order_masks_carved="3", order_masks_gate_completed="true", order_masks_cine_outro="seen"),
}
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
# The camera pinned from outside: placeCamera sets the position and then looks, so a lookAt that overrides both wins every frame
PIN = """(() => { const G = window.__masks.gfx(); if (!G || G.camera.__pin) return; const look = G.camera.lookAt.bind(G.camera);
  G.camera.__pin = true; G.camera.lookAt = function (x, y, z) { const f = window.__freeCam; if (f) { this.position.set(f.p[0], f.p[1], f.p[2]); look(f.l[0], f.l[1], f.l[2]); } else look(x, y, z); }; })()"""
N = -15.2   # COR_END in the station
OPENING = [([-6, 6.5, 16], [0, 3, 0]), ([-2.5, 4.2, 12], [0, 3, 0]), ([-3.2, 1.4, 2.4], [-1, 2.2, 0]), ([2.6, 3.4, 2.2], [1, 3.2, 0]),
           ([2.6, 1.8, 7.5], [0, 1.5, 3.6]), ([1.8, 1.75, 6.4], [0, 1.6, 3.7])]
ENDING = [([0.9, 1.75, N + 2.9], [0, 1.45, N]), ([0.35, 1.55, N + 1.7], [0, 1.45, N]), ([0.2, 1.9, N + 1.6], [0, 1.7, -2]), ([-0.2, 1.8, N + 4.4], [0, 1.7, 0]),
          ([-2.5, 4.2, 12], [0, 3, 0]), ([-6, 6.5, 16], [0, 3, -2])]

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        for part in PARTS:
            st = dict(save); st.update(SEEDS[part])
            w = Walk(p, os.path.join(OUT, tag), st, PORT, vw, vh)
            # S20_LOW=1 plays it as a small machine would (the station's lowPower path), S20_CALM=1 with reduced motion
            if os.environ.get("S20_LOW"): w.page.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })")
            if os.environ.get("S20_CALM"): w.page.emulate_media(reduced_motion="reduce")
            w.open(); w.js("window.openMasksModal()"); w.wait(2500)
            for _ in range(40):
                if not w.js("window.__masks.cine()"): break
                w.js("window.__masks.skipCine()"); w.wait(400)
            if w.js("getComputedStyle(document.getElementById('modal-masks-gate')).display") == "none":
                print(tag, part, "DID NOT OPEN"); w.b.close(); continue
            if w.js("window.__masks.rewardOpen()"):
                w.js("document.querySelector('#modal-masks-gate .chasm3d-reward-stay').click()"); w.wait(400)
            w.js(PIN); w.wait(2500)
            stage = w.page.locator("#masks3d-stage")
            def shot(name):
                stage.screenshot(path=os.path.join(w.out, "%s_%s.png" % (part, name)))
            def free(pp, ll, name, ms=900):
                w.js("a => { window.__freeCam = a; }", {"p": pp, "l": ll}); w.wait(ms); shot(name)
            def unfree():
                w.js("window.__freeCam = null"); w.wait(300)
            def orbit(yaw, pitch, kdist, name):
                w.js("a => { const c = window.__masks.gfx().cam; c.tYaw = a[0]; c.tPitch = a[1]; c.tDist = a[2]; }", [yaw, pitch, kdist])
                w.wait(2200); shot(name)
            print(tag, part, "world:", json.dumps(w.js("window.__masks.world()"))[:260])
            if part == "open":
                # the word of the gate, typed as she would: every mask turns, then the wall parts on the corridor
                w.js("(() => { const i = document.getElementById('masks-key-input'); i.value = 'SILVER'; document.getElementById('btn-masks-speak').click(); })()")
                for k, ms in enumerate((900, 1500, 1500, 1500, 1500, 2500)):
                    w.wait(ms); shot("%d_opening" % k)
                w.page.screenshot(path=os.path.join(w.out, "open_9_page.png"))
            else:
                shot("0_view")
                w.page.screenshot(path=os.path.join(w.out, "%s_0_page.png" % part))
                # the edges of what she can turn the camera to (see bindPointer: yaw ±0.6, pitch -0.3…0.4, distance 0.6…1.6)
                orbit(0.6, 0, 1, "1_right"); orbit(-0.6, 0, 1, "2_left"); orbit(0, -0.3, 1.6, "3_low_far"); orbit(0, 0.4, 1.6, "4_high_far")
                orbit(0.6, -0.3, 0.6, "5_low_near"); orbit(-0.6, 0.4, 1.6, "6_left_high_far"); orbit(0, -0.14, 1.5, "8_look_up"); orbit(-0.6, -0.1, 1.6, "9_left_far_low"); orbit(0, 0, 1, "7_back")
            if part == "gate":
                for i, (pp, ll) in enumerate(OPENING): free(pp, ll, "film_in_%d%s" % (i // 2 + 1, "ab"[i % 2]))
                unfree()
            if part == "end":
                for i, (pp, ll) in enumerate(ENDING): free(pp, ll, "film_out_%d%s" % (i // 2 + 1, "ab"[i % 2]))
                unfree()
            fps = w.js("""async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2); }""")
            print(tag, part, "fps:", fps, "errors:", [e for e in w.errors if "404" not in e][:5])
            w.b.close()
