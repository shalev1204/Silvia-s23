"""Camera audit of the Stage rooms S20-S24 (02-12-2026): every place the camera can stand (the films, each resting shot at the
ends of her drag and her wheel, and the glides between shots), tested against the room's own geometry by raycasts:
under the ground, inside a solid, a culled face right in front of the lens, the near plane cutting a wall, the target hidden.
Args: OUT [PORT] [W H] [rooms, e.g. s20,s22]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOMS = {
    "s20": dict(h="__masks", op=40, mode="orbit", dist=[0.6, 1, 1.6], yaw=[-0.6, 0, 0.6], pitch=[-0.3, 0, 0.4],
                seq=["gate", "open", "mask0", "mask1", "mask2", "end"],
                keys={"order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_cine_outro": "seen"},
                play={"order_masks_gate_completed": "false", "order_masks_gate_awake": "false", "order_masks_carved": "0"}),
    "s21": dict(h="__camera", op=41, mode="lerp", dist=[0.7, 1], seq=["wall", "end", "wall"],
                keys={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"}, play={"order_camera_obscura_completed": "false"}),
    "s22": dict(h="__gallery", op=42, mode="lerp", dist=[0.7, 1, 1.15], seq=["hall", "bells", "niche", "east", "niche", "hall"],
                keys={"order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"},
                play={"order_whispering_gallery_completed": "false", "order_whispering_gallery_focus": "false"}),
    "s23": dict(h="__orchestra", op=43, mode="lerp", dist=[0.72, 1, 1.18], seq=["drum", "room"],
                keys={"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}, play={}),
    "s24": dict(h="__flytower", op=44, mode="lerp", dist=[0.72, 1, 1.2], seq=["level", "weigh", "win", "slot", "win"],
                keys={"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen"}, play={}),
}
DONE_OF = {"s23": ("s23",), "s24": ("s23", "s24")}
PREV = {"s20": (), "s21": (), "s22": (), "s23": (), "s24": ("s23",)}

AUDIT = r"""(cfg) => {
  const R = window[cfg.h], G = R.gfx(), T = G.T, cam = G.camera, scene = G.scene;
  scene.updateMatrixWorld(true);
  const solid = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    for (let a = o; a; a = a.parent) if (!a.visible) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.colorWrite === false || (m.transparent && (m.opacity < 0.35 || m.depthWrite === false)) || (m.blending !== undefined && m.blending !== T.NormalBlending)) return;
    solid.push(o);
  });
  const sides = new Map();
  solid.forEach((o) => (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!sides.has(m)) sides.set(m, m.side); m.side = T.DoubleSide; }));
  const rc = new T.Raycaster();
  const name = (o) => {
    const n = []; for (let a = o; a && n.length < 3; a = a.parent) if (a.name) n.push(a.name);
    const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3());
    return (n.join('<') || (o.geometry && o.geometry.type) || 'mesh').replace('Geometry', '') + '@' + [c.x, c.y, c.z].map((v) => v.toFixed(1)).join(',') + '[' + [s.x, s.y, s.z].map((v) => v.toFixed(1)).join('x') + ']';
  };
  const hitOf = (o, d, far) => { rc.set(o, d); rc.near = 0; rc.far = far; return rc.intersectObjects(solid, false)[0] || null; };
  const matOf = (h) => Array.isArray(h.object.material) ? h.object.material[(h.face && h.face.materialIndex) || 0] : h.object.material;
  const wrong = (h, dir) => {
    if (!h || !h.face) return false;
    const side = sides.get(matOf(h));
    if (side === T.DoubleSide) return false;
    const d = h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(dir);
    return side === T.BackSide ? d < -0.02 : d > 0.02;
  };
  const f2 = (v) => v.toFixed(2);
  function check(p, l) {
    const P = new T.Vector3(p[0], p[1], p[2]), L = new T.Vector3(l[0], l[1], l[2]), out = [];
    cam.position.copy(P); cam.lookAt(L); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const UP = new T.Vector3(0, 1, 0), DN = new T.Vector3(0, -1, 0);
    const up = hitOf(P, UP, 80), down = hitOf(P, DN, 80);
    if (!down) out.push('nothing below (up: ' + (up ? name(up.object) + ' ' + f2(up.distance) : 'none') + ')');
    if (up && wrong(up, UP) && up.distance < 8) out.push('under ' + name(up.object) + ' by ' + f2(up.distance));
    [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].forEach((d) => {
      const D = new T.Vector3(d[0], d[1], d[2]), h = hitOf(P, D, 0.5);
      if (h && wrong(h, D)) out.push('inside ' + name(h.object) + ' (' + d.join(',') + ' ' + f2(h.distance) + ')');
    });
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      rc.setFromCamera(new T.Vector2(i / 2.05, j / 2.05), cam); rc.near = 0; rc.far = 80;
      const h = rc.intersectObjects(solid, false)[0];
      if (h && h.distance < cam.near + 0.15) out.push('near-clip ' + name(h.object) + ' ' + f2(h.distance));
      else if (h && wrong(h, rc.ray.direction) && h.distance < 3) out.push('sees through ' + name(h.object) + ' ' + f2(h.distance));
    }
    const D = L.clone().sub(P), dist = D.length(); D.normalize();
    const h = hitOf(P, D, dist);
    if (h && h.distance < dist - 0.4) out.push('target hidden by ' + name(h.object) + ' ' + f2(h.distance) + '/' + f2(dist));
    return [...new Set(out)];
  }
  const S = R.camShots(), poses = [];
  if (cfg.only) {
    const res = cfg.only.map((q) => ({ what: q.what, p: q.p.map((v) => +v.toFixed(2)), l: q.l.map((v) => +v.toFixed(2)), bad: check(q.p, q.l) }));
    sides.forEach((side, m) => { m.side = side; });
    return { n: res.length, solids: solid.length, near: cam.near, bad: res.filter((r) => r.bad.length) };
  }
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  const narrow = cam.aspect < 1;
  function place(s, o) {
    if (cfg.mode === 'orbit') {
      const ox = s.p[0] - s.l[0], oy = s.p[1] - s.l[1], oz = s.p[2] - s.l[2];
      const d0 = Math.hypot(ox, oy, oz), yaw0 = Math.atan2(ox, oz), pit0 = Math.asin(oy / d0);
      const yaw = yaw0 + o.yaw, pit = clampN(pit0 + o.pitch, -0.5, 1.1), d = d0 * o.dist;
      return [s.l[0] + Math.sin(yaw) * Math.cos(pit) * d, s.l[1] + Math.sin(pit) * d, s.l[2] + Math.cos(yaw) * Math.cos(pit) * d];
    }
    const k = o.dist * (cfg.h === '__flytower' && narrow ? 0.84 : 1);
    const p = s.p.map((v, i) => s.l[i] + (v - s.l[i]) * k);
    if (cfg.h === '__flytower') { p[0] = clampN(p[0], -5.6, 5.6); p[2] = Math.min(p[2], 14.8); }
    return p;
  }
  // films
  [['open', S.open], ['close', S.close]].forEach(([film, shots]) => shots.forEach((sh, i) => [0, 0.25, 0.5, 0.75, 1].forEach((k) =>
    poses.push({ what: film + ' film shot ' + (i + 1) + ' at ' + k, p: mix(sh.from.p, sh.to.p, k), l: mix(sh.from.l, sh.to.l, k) }))));
  // resting shots, at the ends of her drag and her wheel
  Object.entries(S.phases).forEach(([ph, s]) => {
    const yaws = cfg.yaw || [0], pits = cfg.pitch || [0];
    cfg.dist.forEach((dd) => yaws.forEach((y) => pits.forEach((pt) =>
      poses.push({ what: ph + ' dist ' + dd + (cfg.yaw ? ' yaw ' + y + ' pitch ' + pt : ''), p: place(s, { dist: dd, yaw: y, pitch: pt }), l: s.l }))));
  });
  // the glides from one shot to the next (both ends move in a straight line), and from the end of each film into play
  const seq = cfg.seq.map((n) => [n, S.phases[n]]);
  if (S.open.length) seq.unshift(['end of opening film', S.open[S.open.length - 1].to]);
  for (let i = 0; i + 1 < seq.length; i++) [0.25, 0.5, 0.75].forEach((k) => {
    const a = seq[i][1], b = seq[i + 1][1];
    poses.push({ what: 'glide ' + seq[i][0] + ' to ' + seq[i + 1][0] + ' at ' + k, p: mix(a.p, b.p, k), l: mix(a.l, b.l, k) });
  });
  const res = poses.map((q) => ({ what: q.what, p: q.p.map((v) => +v.toFixed(2)), l: q.l.map((v) => +v.toFixed(2)), bad: check(q.p, q.l) }));
  sides.forEach((side, m) => { m.side = side; });
  return { n: poses.length, solids: solid.length, near: cam.near, bad: res.filter((r) => r.bad.length) };
}"""

LIVE = r"""(cfg) => {
  // the real camera, driven to the ends of her drag and her wheel in the phase this room is in, and let settle
  const R = window[cfg.h], G = R.gfx(), c = G.cam, out = [];
  (cfg.yaw || [0]).forEach((y) => (cfg.pitch || [0]).forEach((pt) => cfg.dist.forEach((d) => {
    if ('tYaw' in c) { c.tYaw = y; c.tPitch = pt; }
    c.tDist = d; R.frames(150);
    const p = G.camera.position;
    out.push({ what: 'live ' + (window.__masks ? R.world().phase : '') + ' dist ' + d + ' yaw ' + y + ' pitch ' + pt, p: [p.x, p.y, p.z], l: c.l.slice() });
  })));
  if ('tYaw' in c) { c.tYaw = 0; c.tPitch = 0; } c.tDist = 1; R.frames(60);
  return out;
}"""


def main():
  OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8881
  VW, VH = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1440, 900)
  ONLY = sys.argv[5].split(",") if len(sys.argv) > 5 else None
  H.serve(PORT, [])
  report = {}
  with sync_playwright() as p:
      for key, cfg in ROOMS.items():
          if ONLY and key not in ONLY: continue
          for state_name in (("play", "mid", "done") if key == "s20" else ("play", "done")):
              extra = dict(cfg["keys"])
              if state_name == "play": extra.update(cfg["play"]); done = PREV[key]
              elif state_name == "mid": extra.update({"order_masks_gate_completed": "false", "order_masks_carved": "1"}); done = ()
              else: done = DONE_OF.get(key, ())
              w = H.stage_walk(p, os.path.join(OUT, key + "_" + state_name), H.stage_state(*done, extra=extra), PORT, VW, VH)
              w.open(); js = w.js
              js(f"window.STAGE_OPENERS[{cfg['op']}]()")
              for _ in range(60):
                  if js(f"!!(window.{cfg['h']} && window.{cfg['h']}.gfx && window.{cfg['h']}.gfx())"): break
                  w.wait(200)
              w.wait(1500)
              if js(f"window.{cfg['h']}.cine()"): js(f"window.{cfg['h']}.skipCine()"); w.wait(600)
              r = w.page.evaluate(AUDIT, {k: v for k, v in cfg.items() if k in ("h", "mode", "dist", "yaw", "pitch", "seq")})
              w.shot("rest")
              if cfg.get("live", True) and js(f"!window.{cfg['h']}.cine()"):
                  lcfg = {k: v for k, v in cfg.items() if k in ("h", "dist", "yaw", "pitch")}
                  if key == "s20" and state_name != "play": lcfg.update(yaw=[-0.08, 0, 0.26], pitch=[-0.2, 0, 0.3], dist=[0.8, 1, 1.2])
                  live = w.page.evaluate(LIVE, lcfg)
                  rl = w.page.evaluate(AUDIT, {"h": cfg["h"], "only": live})
                  ys = [round(q["p"][1], 2) for q in live]
                  print(f"   live: {len(live)} settled poses, camera y {min(ys)}..{max(ys)}, {len(rl['bad'])} flagged")
                  for b in rl["bad"]:
                      print("    *", b["what"], b["p"], "->", b["l"], "|", "; ".join(b["bad"][:4]))
              print(f"== {key} {state_name} {VW}x{VH}: {r['n']} poses, {r['solids']} solids, near {r['near']}, {len(r['bad'])} flagged")
              for b in r["bad"]:
                  print("   ", b["what"], b["p"], "->", b["l"], "|", "; ".join(b["bad"][:4]))
              if w.errors: print("   errors:", w.errors[:3])
              report[key + "_" + state_name] = r
              w.b.close()
  with open(os.path.join(OUT, f"report_{VW}x{VH}.json"), "w") as fh: json.dump(report, fh, indent=1)


if __name__ == '__main__':
    main()
