"""S17 part II: the numbers of the courtyard, the target over the altar and the exact pick of a mirror.
Opens the station from Silvia's save, speaks the sigil, then checks on a Mac and a phone that the pointer gets the mirror
it is on (the bronze, then its flagstone), that the row and column plaques light for it, and saves shots. Args: SCRATCH_DIR OUT [PORT]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
SP, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8817
W.start_server(port=PORT)
save = (lambda s: s.get("data", s))(json.load(open(os.path.join(SP, "silvia_save.json"))))
M = "modal-solstice-arch"
# every mirror: the middle of its disc, its pedestal and its flagstone must all give that mirror (or one whose bronze stands in front)
SWEEP = """() => { const A = window.__cairn5, G = A.gfx(), T = G.T, c = document.getElementById('solstice3d-canvas').getBoundingClientRect();
  const scr = (x, y, z) => { const v = new T.Vector3(x, y, z).project(G.camera); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
  const out = { disc: [], foot: [], stone: [], empty: [] };
  G.mirrors.forEach((m, i) => { const p = new T.Vector3(); m.g.getWorldPosition(p);
    [['disc', 1.2], ['foot', 0.33]].forEach(([k, y]) => { const s = scr(p.x, y, p.z); const got = A.pickAt(s[0], s[1]); if (got !== i) out[k].push(i + '->' + got); });
    [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].forEach(([dx, dz]) => { const s = scr(p.x + dx * 2.2, 0.23, p.z + dz * 2.2); const got = A.pickAt(s[0], s[1]); if (got !== i) out.stone.push(i + '(' + dx + ',' + dz + ')->' + got); }); });
  // the middle of every stone with no mirror: nothing, unless a mirror's bronze really stands over that point of the screen
  const has = new Set(G.mirrors.map((m) => Math.round(m.g.position.x / 2.2 + 4) + ',' + Math.round(m.g.position.z / 2.2 + 4)));
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { if (has.has(x + ',' + y)) continue; const s = scr((x - 4) * 2.2, 0.23, (y - 4) * 2.2); const got = A.pickAt(s[0], s[1]); if (got !== null) out.empty.push(x + ',' + y + '->' + got); }
  return out; }"""
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
        w = Walk(p, os.path.join(OUT, tag), save, PORT, vw, vh)
        w.open(); w.js("window.selectDesertStation(26)"); w.wait(1200)
        if w.js("getComputedStyle(document.getElementById('%s')).display" % M) == "none":
            w.js("window.openSolsticeModal()"); w.wait(1500)
        def settle():
            for _ in range(120):
                if not w.js("window.__cairn5.cine()"): break
                w.js("window.__cairn5.skipCine()"); w.wait(400)
            for _ in range(6):
                if w.js("(h => h && !h.hidden)(document.getElementById('solstice3d-howto'))"):
                    w.js("document.getElementById('btn-solstice-howto-skip').click()"); w.wait(500)
        settle()
        print(tag, "part I, marks:", w.js("window.__cairn5.marks().on"))
        w.shot("part1")
        w.page.fill("#solstice-key-input", "DAYBREAK"); w.js("document.getElementById('btn-solstice-speak').click()"); w.wait(2500)
        settle(); w.wait(2500); settle(); w.wait(1500)
        mk = w.js("window.__cairn5.marks()")
        print(tag, "part II, marks:", json.dumps(mk, default=str)[:600])
        w.shot("part2")
        print(tag, "sweep:", json.dumps(w.js(SWEEP)))
        # hover a mirror like she would, then click it
        for i in (0, 4, 6, 11):
            at = w.js("window.__cairn5.aimAt(%d)" % i)
            w.page.mouse.move(at["x"], at["y"]); w.wait(250)
            print(tag, "hover", i, "hot:", w.js("window.__cairn5.marks().hot"), "aim:", w.js("document.getElementById('solstice3d-aim').textContent"))
        w.shot("hover")
        w.js("window.__cairn5.lamp('lit')")   # the lamp is lit, so the mirrors turn by night
        before = w.js("window.__cairn5.mirrors()")
        w.page.mouse.down(); w.page.mouse.up(); w.wait(700)
        after = w.js("window.__cairn5.mirrors()")
        print(tag, "click on mirror 11 turned:", [k for k in range(len(before)) if before[k] != after[k]])
        w.js("window.__cairn5.turn(11)"); w.page.mouse.move(5, 5)
        # a ray by moonlight, first lost and then brought to the ring (the fewest turns that do it), to see the target fill
        w.js("(b => b && b.click())(document.querySelector('#%s button[data-k=\"0\"]'))" % M); w.wait(2500)
        print(tag, "moon ray:", json.dumps(w.js("(w => ({ end: w.rayEnd, beam: w.beam }))(window.__cairn5.world())")), "lit:", w.js("window.__cairn5.marks().lit"))
        w.shot("moonray")
        found = w.js("""() => { const A = window.__cairn5, n = 12, ok = () => { A.frames(1); return A.world().rayEnd === 'altar'; };
          const sets = [[]]; for (let a = 0; a < n; a++) { sets.push([a]); for (let b = a + 1; b < n; b++) { sets.push([a, b]); for (let c = b + 1; c < n; c++) { sets.push([a, b, c]); for (let d = c + 1; d < n; d++) sets.push([a, b, c, d]); } } }
          sets.sort((x, y) => x.length - y.length);
          for (const s of sets) { s.forEach((i) => A.turn(i)); if (ok()) return s; s.forEach((i) => A.turn(i)); } return null; }""")
        w.wait(2500)
        print(tag, "ray 1 reaches the ring after turning:", found, "lit:", w.js("window.__cairn5.marks().lit"), "end:", w.js("window.__cairn5.world().rayEnd"))
        w.shot("arrived")
        # the camera turned and brought closer: the plaques follow
        w.js("(G => { G.cam.tYaw = 0.5; G.cam.tPitch = 0.6; G.cam.tDist = 22; })(window.__cairn5.gfx())"); w.wait(1500)
        w.shot("turned")
        print(tag, "turned sweep:", json.dumps(w.js(SWEEP)))
        print(tag, "errors:", [e for e in w.errors if "404" not in e][:5])
        w.b.close()
