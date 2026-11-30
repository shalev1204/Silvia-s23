"""Lead probe: the Field Wire from step 44 to 68 with every room of Stations 23-28 marked won (pauses long past, seal 45 scanned).
Clicks through every talk (rotating her replies), the chapter ceremonies, and prints the step, the bar and any errors.
Usage: python3 probe_wire_45_68.py [pick]   pick = 0/1/2 to always take that reply (default: rotate)."""
import json, os, sys, time
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8850
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/lead/wire"
PICK = int(sys.argv[1]) if len(sys.argv) > 1 else None
now = int(time.time() * 1000)
journal = {k: {"at": now - (40 - i) * 3600 * 1000, "fails": 0, "notes": 0} for i, k in enumerate(["s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28"])}
state = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={"order_journal": json.dumps(journal), "order_sheet_seal_45": "true",
                                                                       "order_wire_chapters_closed": json.dumps([25, 33, 41] + ([49, 57] if os.environ.get("START") else [])),
        **({"order_field_wire_step": os.environ["START"], "order_field_wire_choices": json.dumps([0] * 69)} if os.environ.get("START") else {})})
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, state, PORT, 1440, 900)
    w.open(); w.wire()
    n = 0; seen = set()
    for it in range(400):
        step = w.get("order_field_wire_step")
        bar = w.js("(document.querySelector('.messenger-waypoint-title')||{}).innerText || ''")
        cer = w.js("(() => { const b = document.getElementById('btn-wire-ceremony'); return !!(b && !b.hidden && b.offsetParent); })()")
        btns = w.choices()
        nint = w.js("document.querySelectorAll('.wire-intercept').length")
        if (step, bar, tuple(btns), cer, nint) not in seen:
            print(f"step {step} · intercepts {nint} · bar «{bar}» · ceremony {cer} · choices {len(btns)}")
            seen.add((step, bar, tuple(btns), cer, nint))
        if step == "68" and bar.startswith("Chapter VIII") and not cer and "dumped" not in globals():
            dumped = 1
            print(w.js("""(() => { const b = document.getElementById('btn-wire-ceremony'); const out = []; let e = b; while (e && e !== document.body) { const cs = getComputedStyle(e); out.push((e.id || e.className || e.tagName) + ' hidden=' + e.hidden + ' disp=' + cs.display); e = e.parentElement; } return out.join(' | '); })()"""))
            w.shot("no_ceremony")
        if cer:
            w.shot(f"ceremony_{step}")
            w.js("document.getElementById('btn-wire-ceremony').click()"); w.wait(2500)
            for _ in range(20):
                if not w.js("!!document.querySelector('#wire-ceremony:not([hidden])')"): break
                w.js("(() => { const b = document.querySelector('#wire-ceremony .wcer-btn:not([hidden])'); if (b) b.click(); })()"); w.wait(1200)
            continue
        if btns:
            i = PICK if PICK is not None else n % len(btns)
            i = min(i, len(btns) - 1); n += 1
            w.answer(i, 2500)
            continue
        if step == "68" and bar.startswith("The Mirror Is Whole"):
            break
        w.wait(1500)
    w.shot("end")
    txt = w.wire_text()
    open(OUT + "/wire_text.txt", "w").write(txt)
    print("final step", w.get("order_field_wire_step"), "| closed", w.get("order_wire_chapters_closed"))
    print("intercepts:", w.js("[...document.querySelectorAll('.wire-intercept-text')].map(e => e.textContent.slice(0, 40) + ' [ch ' + e.closest('.wire-intercept').dataset.chapter + ']')"))
    print("visible choices at end:", w.js("[...document.querySelectorAll('#wire-choices-grid button')].filter(b => b.offsetParent).length"))
    print("where in plain text:", "STAATSOPER" in w.js("document.getElementById('view-field-wire').textContent"))
    w.page.reload(); w.wait(4000); w.wire(); w.wait(3000)
    print("after reload, intercepts:", w.js("[...document.querySelectorAll('.wire-intercept-text')].map(e => e.textContent.slice(0, 40) + ' [ch ' + e.closest('.wire-intercept').dataset.chapter + ']')"))
    print("after reload, bar:", w.js("(document.querySelector('.messenger-waypoint-title')||{}).innerText || ''"))
    w.shot("end_reload")
    for e in w.errors: print("  ", e)
    w.close()
