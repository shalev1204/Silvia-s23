"""Lead probe (A-61): the Stage frame and the voices of the Field Wire inside Tower III.
  python3 probe_frame.py curtain   the curtain on Station 23 and the mirror call on its reward
  python3 probe_frame.py wire      the voices in the chat, chapter by chapter (steps 48, 56, 64, 68)
Screenshots go to the scratchpad (OUT)."""
import json, os, sys, time
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8862
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/frame"
what = sys.argv[1] if len(sys.argv) > 1 else "curtain"
now = int(time.time() * 1000)
ROOMS = ["s20", "s21", "s22", "s23", "s24", "s25", "s26", "s27", "s28"]
journal = {k: {"at": now - (60 - i) * 3600 * 1000, "fails": 0, "notes": 0} for i, k in enumerate(ROOMS)}
H.serve(PORT, [])
with sync_playwright() as p:
    if what == "curtain":
        for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
            w = H.stage_walk(p, OUT, H.stage_state(extra={"order_journal": json.dumps(journal)}), PORT, vw, vh)
            w.open(); w.wait(2500)
            w.js("window.STAGE_OPENERS[43]()"); w.wait(450)
            print(tag, "curtain up:", w.js("!!document.querySelector('#modal-automaton-orchestra .stage-curtain')"),
                  "| takes clicks:", w.js("getComputedStyle(document.querySelector('.stage-curtain')).pointerEvents"))
            w.shot(tag + "_curtain_closed"); w.wait(1500); w.shot(tag + "_curtain_parting"); w.wait(2200)
            print(tag, "curtain gone:", w.js("!document.querySelector('.stage-curtain')"))
            w.js("(() => { const b = [...document.querySelectorAll('#modal-automaton-orchestra button')].find(b => b.offsetParent && /skip/i.test(b.textContent)); if (b) b.click(); })()"); w.wait(800)
            w.js("localStorage.setItem('order_automaton_orchestra_completed', 'true')")
            w.page.keyboard.press("Escape"); w.wait(500)   # the How to play, if it came up
            w.js("window.__orchestra.showReward()"); w.wait(1700); w.shot(tag + "_call_falling"); w.wait(2600)
            print(tag, "mirror call:", w.js("(() => { const m = document.querySelector('#modal-automaton-orchestra .sf-mirror'); return m ? m.innerText.replace(/\\s+/g, ' ') + ' | set ' + m.querySelectorAll('.sf-shard.is-set').length : null; })()"))
            w.js("(() => { const m = document.querySelector('.sf-mirror'); if (m) m.scrollIntoView({block: 'center'}); })()"); w.wait(400)
            w.shot(tag + "_call_set")
            for e in w.errors: print("   ", e)
            w.close()
    else:
        for step, closed in ((48, [25, 33, 41]), (56, [25, 33, 41, 49]), (64, [25, 33, 41, 49, 57]), (68, [25, 33, 41, 49, 57, 65])):
            done = [r for r in ROOMS[3:] if 45 + 4 * (ROOMS.index(r) - 3) + 3 <= step]
            state = H.stage_state(*done, extra={"order_journal": json.dumps(journal), "order_sheet_seal_45": "true", "order_wire_chapters_closed": json.dumps(closed),
                                                "order_field_wire_step": str(step), "order_field_wire_choices": json.dumps([1] * step)})
            w = H.stage_walk(p, OUT, state, PORT, 1440, 900)
            w.open(); w.wire(); w.wait(2500)
            voices = w.js("[...document.querySelectorAll('#wire-messages-stream .wire-voice')].filter(e => e.offsetParent).map(e => [...e.classList].find(c => c.startsWith('wire-voice-')).slice(11) + ': ' + e.querySelector('.chat-bubble-text').innerText.slice(0, 60).replace(/\\n/g, ' / '))")
            print("step", step, "| mood", w.js("document.querySelector('.messenger-app-window').dataset.mood"), "| tune", w.js("document.querySelectorAll('#wire-messages-stream .wire-tune').length"))
            for v in voices: print("    ", v)
            for i, sel in enumerate([".wire-voice-aurelia", ".wire-voice-live", ".wire-voice-echo", ".wire-voice-speaker", ".wire-tune", ".wire-voice-quiet"]):
                if w.js("!!([...document.querySelectorAll('#wire-messages-stream %s')].find(e => e.offsetParent))" % sel):
                    w.js("[...document.querySelectorAll('#wire-messages-stream %s')].find(e => e.offsetParent).scrollIntoView({block: 'center'})" % sel); w.wait(500)
                    w.shot("wire_%d_%s" % (step, sel.strip(".").replace("wire-", "")))
            if step == 68:
                w.js("document.querySelector('#wire-messages-stream .wire-voice-speaker .chat-bubble').click()"); w.wait(900)
                print("     turned:", w.js("document.querySelector('.wire-voice-speaker').classList.contains('is-turned')")); w.shot("wire_68_speaker_turned")
            for e in w.errors: print("   ", e)
            w.close()
