"""Lead probe: the Wire at step 68 with chapters up to 65 closed. Why is the last ceremony button hidden? Prints the button's ancestors."""
import json, sys, time
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/lead/wire_end"
now = int(time.time() * 1000)
journal = {k: {"at": now - (40 - i) * 3600 * 1000, "fails": 0, "notes": 0} for i, k in enumerate(["s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28"])}
state = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={"order_journal": json.dumps(journal), "order_sheet_seal_45": "true",
        "order_field_wire_step": "68", "order_field_wire_choices": json.dumps([0] * 69), "order_wire_chapters_closed": json.dumps([25, 33, 41, 49, 57, 65])})
H.serve(8852, [])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, state, 8852, 1440, 900)
    w.open(); w.wire(); w.wait(4000)
    print(w.js("""(() => { const b = document.getElementById('btn-wire-ceremony'); if (!b) return 'no button';
      const out = []; let e = b; while (e && e !== document.body) { const cs = getComputedStyle(e); out.push((e.id || e.className || e.tagName) + ' hidden=' + e.hidden + ' disp=' + cs.display + ' vis=' + cs.visibility); e = e.parentElement; }
      return out.join('\\n'); })()"""))
    print("bar:", w.js("(document.querySelector('.messenger-waypoint-title')||{}).innerText || ''"))
    w.shot("end68")
    for e in w.errors: print("  ", e)
    w.close()
