"""Stage Path typography (02-12-2026): every visible text on the Velvet Stage map, the Wire on Stage steps, the inventory and
the nine rooms is set in the game's own fonts (no Playfair, no Cormorant); the Cairns pill shows on the Desert Path alone;
the inventory has no collection cards. Args: OUT [PORT]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8876
H.serve(PORT, [])
FONTS = """(() => { const c = {}, bad = [];
  document.querySelectorAll('body *').forEach((e) => {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden') return;
    const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); c[f] = (c[f] || 0) + 1;
    if (/Playfair|Cormorant|IM Fell|Courier Prime/.test(cs.fontFamily)) bad.push((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 30));
  });
  return { c, bad: bad.slice(0, 6), loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i) }; })()"""
PILL = "(() => { const w = document.getElementById('satchel-wrap'); return !!w && getComputedStyle(w).display !== 'none' && w.getBoundingClientRect().width > 0; })()"
ok = True
def report(tag, js):
    global ok
    d = js(FONTS); ok &= not d["bad"]
    print(f"  {tag:18s} {'clean' if not d['bad'] else 'BAD ' + str(d['bad'])}  {dict(sorted(d['c'].items(), key=lambda kv: -kv[1])[:5])}")
    return d
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        print("==", tag)
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", "s24", "s25", "s26", "s27", extra={"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen"}), PORT, vw, vh)
        w.open(); js = w.js
        d = report("stage map", js); w.shot("stage_map")
        if tag == "mac": print("  loaded fonts:", d["loaded"])
        pills = {}
        for path in ("stage", "desert", "constellation", "peaks"):
            js(f"window.switchMapPath('{path}', true)"); w.wait(700); pills[path] = js(PILL)
            if path == "desert": w.shot("desert_map")
        js("window.switchMapPath('stage', true)"); w.wait(500)
        print("  cairns pill        ", pills); ok &= pills == {"stage": False, "desert": True, "constellation": False, "peaks": False}
        js("document.getElementById('btn-header-messenger').click()"); w.wait(2500)
        report("wire (step 44)", js); print("  cairns on wire     ", js(PILL)); ok &= not js(PILL); w.shot("wire")
        js("document.getElementById('btn-open-inventory').click()"); w.wait(1200)
        inv = js("(() => ({ sets: !!document.getElementById('si-sets-panel'), txt: document.getElementById('modal-satchel-inventory').innerText }))()")
        print("  inventory sets     ", inv["sets"], "Two Keepers Tribute" in inv["txt"] or "Silvered glass shards" in inv["txt"]); ok &= not inv["sets"]
        report("inventory", js); w.shot("inventory")
        w.page.keyboard.press("Escape"); w.wait(400); js("document.getElementById('btn-close-inventory') && document.getElementById('btn-close-inventory').click()")
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3000); w.recap()
        for node in range(40, 49):
            js(f"window.STAGE_OPENERS[{node}]()"); w.wait(2600)
            report(f"room {node}", js); print("  cairns in room     ", js(PILL)) if node == 40 else None; w.shot(f"room{node}")
            w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(2500); w.recap()
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors", errs[:4]); ok &= not [e for e in errs if e.startswith("JS")]
        w.close()
print("ALL OK" if ok else "SOMETHING FAILED")
