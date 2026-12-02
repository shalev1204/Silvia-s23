"""S24 audit: which text boxes overlap over the scene (and over the wheel, the hand-line and the pile she must touch), on each size,
at the moments the room talks most: the radio greeting, a wrong settle, the brake coming off, a cut, the weighing. Args: OUT [PORT]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8875
H.serve(PORT, [])
SEEN = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen"}
BOXES = """(() => { const st = document.getElementById('fly3d-stage').getBoundingClientRect();
  const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 30 && r.height > 12 && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && cs.display !== 'none'; };
  let op = (e) => { let o = 1; for (let x = e; x && x !== document.body; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
  const sel = ['.fly3d-clock', '.game-radio', '.calm-toast', '.chasm3d-subtitle', '.fm-tag', '.fm-dial', '.fm-ghost em'];
  const out = [];
  sel.forEach((s) => document.querySelectorAll('#fly3d-stage ' + s).forEach((e) => { if (vis(e) && op(e) > 0.05) out.push({ k: s, t: (e.innerText || '').trim().slice(0, 34), r: box(e) }); }));
  const F = window.__flytower, at = (p) => p && F.screenOf(p[0], p[1], p[2]);
  const pts = { wheel: at(F.wheelAt()), lineBack: at(F.lineAt(-1)), lineOn: at(F.lineAt(1)), sack: at(F.weightAt('s')), ingot: at(F.weightAt('i')) };
  return { boxes: out, pts, part: F.state().part }; })()"""
def report(tag, js):
    d = js(BOXES); bs = d["boxes"]; bad = []
    for i, a in enumerate(bs):
        for b in bs[i+1:]:
            A, B = a["r"], b["r"]
            if A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3] and not (a["k"] == ".fm-tag" and b["k"] == ".fm-tag"):
                bad.append(f'{a["k"]}「{a["t"][:20]}」 x {b["k"]}「{b["t"][:20]}」')
    for name, p in d["pts"].items():
        if not p: continue
        if (name in ("sack", "ingot")) != (d["part"] == "weigh"): continue
        for a in bs:
            A = a["r"]
            if a["k"] in (".calm-toast", ".chasm3d-subtitle", ".game-radio") and A[0] - 6 < p[0] < A[2] + 6 and A[1] - 6 < p[1] < A[3] + 6:
                bad.append(f'{a["k"]}「{a["t"][:20]}」 covers the {name}')
    print(f"  {tag:14s}", "clear" if not bad else bad)
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "laptop": (1280, 720), "phone": (390, 844)}.items():
        print("==", tag)
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", extra=SEEN), PORT, vw, vh, fast=False)
        w.page.add_init_script("window.__radioFast = false")
        w.open(); js = w.js
        js("window.STAGE_OPENERS[44]()"); w.wait(3600)
        report("greeting", js); w.page.screenshot(path=os.path.join(w.out, "1_greeting.png"))
        js("window.__flytower.level(44)"); js("window.__flytower.advance(8)"); w.wait(300)
        report("wrong settle", js); w.page.screenshot(path=os.path.join(w.out, "2_wrong.png"))
        js("window.__flytower.level(38)"); js("window.__flytower.advance(8)"); w.wait(2800)
        report("brake off", js); w.page.screenshot(path=os.path.join(w.out, "3_brake_off.png"))
        js("window.__flytower.cutNow()"); w.wait(900)
        report("cut", js); w.page.screenshot(path=os.path.join(w.out, "4_cut.png"))
        js("window.__flytower.calm(true); window.__flytower.level(38)"); js("window.__flytower.advance(8)"); w.wait(2800)
        js("window.__flytower.add('s')"); w.wait(600)
        report("weighing", js); w.page.screenshot(path=os.path.join(w.out, "5_weigh.png"))
        js("window.__flytower.add('i'); window.__flytower.add('i')"); w.wait(600)
        report("too heavy", js); w.page.screenshot(path=os.path.join(w.out, "6_over.png"))
        print("  errors", [e for e in w.errors if "favicon" not in e][:4])
        w.close()
