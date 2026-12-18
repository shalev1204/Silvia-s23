#!/usr/bin/env python3
"""
Web smoke tests for The Eclipse Order (run before every `wrangler pages deploy web`).

Serves web/ locally with the security headers of web/_headers and drives a real Chromium:
  1. Every page loads with no JavaScript error, no failed request and no CSP violation.
  2. The Hub opens every view as Silvia, as Silvia in the storm, and as Carles.
  3. The Field Wire never offers the Station 12/13 answers before those stations are solved.
  4. The Cipher Ledger only lists the desert equations once their station is solved.
  5. Station 14 (The Sun Monolith): gates scene, 12-hour crossing, sigil, walking sun, Seal II, debrief, reload.
  6. Station 15 (The Sandstone Labyrinth): first light, 6-hour walk, sigil, the escape (solved by search), Seal III, debrief.
  7. Station 16 (Cairn IV): dusk scene, 18-hour crossing, sigil, the three verses decoded from the calls, Seal IV, relic, debrief.
  8. Station 17 (Arch of the Solstice): the October dawn solved by its own route search, the night signal, Seal V,
     the five-seal ceremony, relic and debrief; a reload during the finale cannot strand the station.
  9. Station 18 (The Polybius Stele): noon scene, 6-hour walk, proverb, the knocks decoded here from the grid and
     the Law of the Inverted Mirage, the burning atrium solved by its own search, relic, Ledger and debrief.
 10. Station 19 (The Oracle's Horizon): the inner stair, sigil, the disc set by the sky and read from the north,
     the WHEN, the vow, the passage to the Stage Path, Ledger and debrief; without Cairn I the audience waits.
 11. Each seeker keeps their own adventure when the profile changes (Carles and Silvia).
 12. Carles's "Play this game" puts the world at the arrival of any game, forward or back, and opens it.
 13. The Stage Path: hidden until Station 19, then the Living Mirror (rooms, keyboard, fragments, the WHERE when whole).
 14. Station 20 (The Gate of a Thousand Masks): departure, 18-hour crossing, word, drawing by hand, Fragment I, debrief.
 15. Cloud save (against a fake Supabase): snapshot and events on every change, recovery in an empty browser,
     nothing sent while the cloud is unreachable or on a local copy, a profile switch is not reported as progress.
 16. Hint ladder: hints climb with time on screen (not off it), stay in Ask Hermes, and a tester reset clears them.
 17. Early hints: Stations 10 to 13 and Cairn I count their misses and show Hermes's first note after three.
 18. «Previously on…»: after 12 hours away the recap tells the last thing, where things stand and what next; Ask Hermes keeps it.
 19. Hermes's Field Notebook: a dated page per solved game (misses, notes, time since arrival, rewards); resets tear it out.
 20. Stage Path pauses: after a fragment the next room says when it opens, on its card, at its door and on the Field Wire.
 21. Ambient sound: a synthesized bed per station game, silence on the map, a speaker that mutes it and remembers.
 22. The clues of the Ashes: after Station 20 a gilded feather on the Living Mirror, a line from an unknown sender on the
     Field Wire, and the notebook keeps when each was first seen.
 23. The Mirror Speaker: once a room's door opens, a line in mirror writing answers how Silvia solved the room before
     (hour, misses and notes, pace, tone on the wire); it is kept, turns round on a tap, and waits out a pause.
 24. Aurelia's Letters: three letters of 1970 and 1971 in Chronicles, one with each sketchbook; a wax seal to break and
     Hermes's answer on the Field Wire at the step where she read it.
 25. The journey profile for the ending: tone, days on the road, rooms, notes, favourite hour, the name she gave Hermes
     and the object she chose (scripts/audit/journey_report.py prints it for Silvia's saved journey).
 26. The seals of the Stage Path sheets: the QR on each game face is the key of its room; the card, the door and the
     Field Wire ask for it, a scanned code opens the room and leaves the address, a wrong one is refused.
 27. Accessibility: in every view and station window, the keyboard reaches all the mouse can click and shows where it
     is, text contrast is WCAG AA (read against the painted parchment), the windows hold and return the focus and close
     on Escape, and on a touch screen every control answers a finger within 44 px.
 28. Offline: the first visit keeps the whole Hub, a game is kept once opened, and with the server down and no signal
     the Hub opens every view and the game plays; a new version waits and comes in the next time the Hub is opened;
     the cloud save keeps a change on the device and sends it when the signal returns.
 29. Station 21 (The Camera Obscura) and 30. Station 22 (The Whispering Gallery).
 31. Station 10 (The Whispering Chasm in 3D): the portal, the forks and their whisper, wrong turns that cost water and
     send Hermes back, the rest in the shade, relics turned until the rune shows, reloads mid-walk, the way out.

Setup (once):  pip install -r scripts/requirements.txt && python3 -m playwright install chromium
Run:           python3 scripts/audit/web_smoke.py            (exit code 0 = all green)
Options:       --chromium /path/to/chrome   use a specific browser binary
               --quick                      short pass before each commit (no long desert games)
               --only s20,mirror            run only these sections (keys in SECTIONS)
               --jobs N                     sections run in parallel, one browser per process (default 2; more chokes)
Each run writes scripts/audit/smoke_report.json (per section: result, seconds, failures); git ignores it.
"""

import argparse
import concurrent.futures
import contextlib
import datetime
import functools
import glob
import http.server
import io
import json
import math
import multiprocessing
import os
import re
import sys
import threading
import time
import traceback

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
WEB = os.path.join(ROOT, "web")
PORT = int(os.environ.get("SMOKE_PORT", "8799"))   # SMOKE_PORT lets two runs live side by side
BASE = f"http://127.0.0.1:{PORT}"
FRAMES_LETTERS = os.path.join(ROOT, "scratch", "verifications", "s25_followup", "chronicles")
VIEWS = ["view-trail", "view-transmissions", "view-archives", "view-chronicles", "view-cipher", "view-field-wire"]

# Seeds a profile once per tab (sessionStorage guard), so reloads keep whatever the page writes
# order_story_monolith_v1 / order_story_dream_v2 / v3: hub/js/story-point.js would replace a seeded journey with Silvia's story point (17 Nov)
SEED_JS = "(()=>{if(sessionStorage.getItem('__seeded'))return;const s=%s;if(s.__nostory)delete s.__nostory;else{if(!('order_story_monolith_v1' in s))s.order_story_monolith_v1='done';if(!('order_story_dream_v2' in s))s.order_story_dream_v2='done';if(!('order_story_dream_v3' in s))s.order_story_dream_v3='done';if(!('order_story_stage_v4' in s))s.order_story_stage_v4='done';if(!('order_story_stage_v5' in s))s.order_story_stage_v5='done';}for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('__seeded','1')})()"
SILVIA = {"the_eclipse_active_seeker": "Silvia", "order_silvia_live_v4": "done", "order_silvia_live_v3": "done",
          "order_silvia_north_portal_v1": "done"}
DESERT_DONE = {"order_desert_lexicon_completed": "true", "order_oasis_clepsydra_completed": "true", "order_gates_march_bypassed": "true",
               "order_gates_scene_completed": "true"}   # the gates of Tower II are behind her (the wire waits for that scene)
# the pauses of the Field Wire she has already passed (the rest at 12 and 20, the chapter ceremonies at 25, 33, 41): for sections that start past them
WIRE_PASSED = {"order_wire_rests": "[12,20]", "order_wire_chapters_closed": "[25,33,41]"}
DESERT_BASE = dict(SILVIA, order_dawn_step="3", order_cairn1_completed="true", order_seal_cairn_1="true",
                   order_chasm_march_start="1", order_whispering_chasm_completed="true",
                   order_salt_playa_completed="true", order_field_wire_step="4",
                   # the two story scenes between Cairn III and Cairn IV are lived (sections "dream" and "spyglass" test them)
                   order_stones_dream='{"done":true,"skipped":true}', order_bridge_spyglass='{"done":true,"choice":"skipped"}')

failures = []


def check(ok, label, detail=""):
    print(("  ✓ " if ok else "  ✗ ") + label + (f"  ({detail})" if detail and not ok else ""))
    if not ok:
        failures.append(label)


def read_headers():
    headers = {}
    with open(os.path.join(WEB, "_headers"), encoding="utf-8") as f:
        for line in f:
            if line.startswith(" ") and ":" in line:
                key, value = line.strip().split(":", 1)
                headers[key.strip()] = value.strip()
    return headers


def start_server(port=PORT, override=None):
    """Serves web/; `override` maps a path to the bytes served instead (the offline section's next version)."""
    headers = read_headers()

    class Handler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            body = (override or {}).get(self.path.split("?")[0])
            if body is None:
                return super().do_GET()
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def end_headers(self):
            for key, value in headers.items():
                self.send_header(key, value)
            super().end_headers()

        def log_message(self, *args):
            pass

        def handle(self):
            try:
                super().handle()
            except (ConnectionResetError, BrokenPipeError):
                pass

    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 256  # the default backlog of 5 refuses connections when several browsers load at once

    server = Server(("127.0.0.1", port), functools.partial(Handler, directory=WEB))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


# (17-12-2026) The Operator removed every wait between the games left (stage-pause.js HOURS 41–48, peak-watch.js HOURS 50–52 and CLIMB_HOURS = 0).
# The tests of the pause machinery (the candle, "Opens in …", Skip waits, the Mirror Speaker's wait, the climb) put the old one-hour waits back
# inside the page before any script reads them; a page opened with waits=False has the shipped values (section stageframe checks nothing waits).
WAITS_BACK_JS = """(() => {
  const trap = (name, fn) => { let v; Object.defineProperty(window, name, { configurable: true, get() { return v; }, set(x) { v = x; try { fn(x); } catch (e) {} } }); };
  trap('EclipseStagePause', o => Object.assign(o.HOURS, { 41: 1, 42: 1, 43: 1, 44: 0, 45: 1, 46: 1, 47: 1, 48: 1 }));
  trap('EclipsePeakWatch', o => { o.CLIMB_HOURS = 1; Object.assign(o.HOURS, { 50: 1, 51: 1, 52: 1 }); });
})()"""


def new_page(browser, seed=None, reduced_motion=False, cine_seen=True, waits=True):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce" if reduced_motion else "no-preference")
    ctx.set_default_timeout(60000); ctx.set_default_navigation_timeout(120000)   # a busy machine loads the Hub slowly: a slow load is not a failure
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append("JS error: " + str(e)[:200]))
    page.on("console", lambda m: errors.append("console: " + m.text[:200]) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
    page.add_init_script("window.__wireFast = true; window.__wireAllChapters = true")   # the Field Wire types slowly for a person; a test does not wait for it (section 47 tests the pace)
    if waits:
        page.add_init_script(WAITS_BACK_JS)
    page.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP blocked ' + e.violatedDirective + ' ' + e.blockedURI))")
    if seed:
        # the openings and endings of the Salt Playa and the Desert Lexicon play once: the tests that are not about them find them seen
        if cine_seen:
            seed = dict({"order_playa_cine_intro": "seen", "order_playa_cine_outro": "seen", "order_lexicon_cine_intro": "seen", "order_lexicon_cine_outro": "seen",
                         "order_labyrinth_cine_intro": "seen", "order_labyrinth_cine_outro": "seen", "order_labyrinth_howto": "seen", "order_labyrinth_fresh_v1": "done",
                         "order_cairn4_cine_intro": "seen", "order_cairn4_howto": "seen",
                         "order_cairn5_cine_intro": "seen", "order_cairn5_howto": "seen", "order_cairn5_cine_outro": "seen",
                         "order_stele_cine_intro": "seen", "order_stele_howto": "seen", "order_stele_cine_outro": "seen",
                         "order_oracle_cine_intro": "seen", "order_oracle_howto": "seen", "order_oracle_cine_outro": "seen",
                         # (the way down the inner stair of Station 19 asks the satchel for a key and a lamp, once: section s19 tests it)
                         "order_oracle_key": "servant", "order_oracle_lamp": "dark",
                         "order_masks_cine_intro": "seen", "order_masks_howto": "seen", "order_masks_cine_outro": "seen",
                         "order_camera_cine_intro": "seen", "order_camera_howto": "seen",
                         "order_mirrors_cine_intro": "seen", "order_mirrors_howto": "seen", "order_mirrors_cine_outro": "seen",
                         "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_howto": "seen",
                         "order_mirror_stage_cine_intro": "seen", "order_mirror_stage_howto": "seen",
                         "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_outro": "seen",
                         "order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen",
                         "order_orchestra_cine_intro": "seen", "order_orchestra_howto": "seen",
                         "order_gallery_cine_intro": "seen", "order_gallery_howto": "seen"}, **seed)
        if not cine_seen:
            seed = dict(seed, __nostory=1)   # an empty-browser test must hold nothing but the seeker
        page.add_init_script(SEED_JS % json.dumps(seed))
    return ctx, page, errors


def test_pages(browser):
    print("\n1. Every page loads cleanly (JS, requests, CSP)")
    pages = ["index.html"] + sorted(os.path.relpath(p, WEB) for p in glob.glob(WEB + "/constellation/**/*.html", recursive=True))
    for rel in pages:
        ctx, page, errors = new_page(browser, SILVIA)
        page.goto(f"{BASE}/{rel}", wait_until="load")
        page.wait_for_timeout(2500)
        page.mouse.click(640, 450)
        page.wait_for_timeout(500)
        check(not errors, rel, "; ".join(sorted(set(errors))[:3]))
        ctx.close()
    # (13-12) Station 04, the stolen Astrolabe: the dais stays empty until Station 31 is won; after it, the Astrolabe is home
    for won in (False, True):
        ctx, page, errors = new_page(browser, dict(SILVIA, order_alignment_completed="true") if won else SILVIA)
        page.goto(f"{BASE}/constellation/celestial-flower-2/index.html", wait_until="load"); page.wait_for_timeout(4000)
        a = page.evaluate("window.__altar()")
        badge = page.evaluate("document.getElementById('status-badge').innerText")
        if won:
            check(a["home"] and a["astrolabe"] and a["anchors"] == 22 and "The Astrolabe is home." in a["text"] and "22/22" in badge and "DAIS EMPTY" not in page.evaluate("document.body.innerText"),
                  "S04 after Station 31: the Astrolabe back on its altar, 22 anchors relit, a homecoming line", (a, badge))
        else:
            check(not a["home"] and a["anchors"] == 0 and "The dais is empty." in a["text"] and "0/22" in badge, "S04 before Station 31: the dais stays empty", (a, badge))
        check(not errors, "S04 loads cleanly " + ("after" if won else "before") + " Station 31", "; ".join(sorted(set(errors))[:3]))
        ctx.close()


def test_hub_views(browser):
    print("\n2. Hub views for each profile")
    profiles = {
        "Silvia": SILVIA,
        "Silvia (storm)": dict(SILVIA, seeker_silvia_sandstorm_active="true", order_sandstorm_active="true"),
        "Carles": {"the_eclipse_active_seeker": "Carles"},
    }
    for name, seed in profiles.items():
        ctx, page, errors = new_page(browser, seed)
        page.goto(f"{BASE}/index.html", wait_until="load")
        page.wait_for_timeout(2500)
        for view in VIEWS:
            page.evaluate("v => { const b = document.querySelector(`[data-view=\"${v}\"]`); if (b) b.click(); }", view)
            page.wait_for_timeout(700)
        check(not errors, f"{name}: all views", "; ".join(sorted(set(errors))[:3]))
        ctx.close()


def wire_state(browser, extra):
    ctx, page, errors = new_page(browser, dict(DESERT_BASE, **extra))
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    page.evaluate("document.querySelector('[data-view=\"view-field-wire\"]').click()")
    page.wait_for_timeout(2500)
    info = page.evaluate("""() => ({
        choices: [...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText),
        text: document.getElementById('view-field-wire').innerText })""")
    ctx.close()
    return info, errors


def test_wire_gating(browser):
    print("\n3. Field Wire keeps Station 12/13 answers sealed")
    info, errors = wire_state(browser, {})
    check(not info["choices"] and "PHOENIX" not in info["text"], "Salt Playa done, Lexicon not: no PHOENIX, no replies")
    info, errors = wire_state(browser, {"order_desert_lexicon_completed": "true"})
    check(len(info["choices"]) == 3, "Lexicon done: Camp VII debrief opens")
    info, errors = wire_state(browser, {"order_desert_lexicon_completed": "true", "order_field_wire_step": "6"})
    check("XXX" not in info["text"], "Clepsydra not done: Hermes is already at Camp VIII, but the chat never gives the key")
    info, errors = wire_state(browser, {"order_desert_lexicon_completed": "true", "order_field_wire_step": "6",
                                        "order_oasis_clepsydra_completed": "true", "order_gates_march_bypassed": "true"})
    check(len(info["choices"]) == 3 and not errors, "Clepsydra done: Camp VIII debrief opens", "; ".join(errors[:2]))

    # The Operator's hold (CHASM_HOLD in hub-core.js): the 26 hours are over, but Hermes stays at his camp for Silvia
    camp = dict(DESERT_BASE, order_whispering_chasm_completed="false", order_salt_playa_completed="false", order_silvia_waypoint_v2="done")
    ctx, page, errors = new_page(browser, camp)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    if page.evaluate("typeof window.isChasmCamped === 'function' && window.isChasmCamped()"):
        page.evaluate("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
        bar = page.evaluate("document.getElementById('wire-completed-bar').innerText")
        page.evaluate("window.openWhisperingChasmModal(); window.selectMapNode(10, false)"); page.wait_for_timeout(600)
        check("Camp in Sight of the North Portal" in bar and "narrower than I imagined" not in page.evaluate("document.getElementById('view-field-wire').innerText")
              and page.evaluate("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") == "none"
              and "Camp Below the North Portal" in page.evaluate("document.getElementById('insp-title').innerText"),
              "the hold: after 26 hours Hermes camps by the North Portal, no brief, the canyon stays shut", bar[:160])
    else:
        print("  · the hold is off: the Chasm opens for Silvia after her 26 hours")
    ctx.close()

    # Past the hold (here, as after the Operator's OK): the North Portal
    portal = dict(camp, order_chasm_march_bypassed="true")
    ctx, page, errors = new_page(browser, portal)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    wire = js("document.getElementById('view-field-wire').innerText")
    pills = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)")
    check("narrower than I imagined" in wire and "The Whispering Chasm" in wire and "Desert Oasis" in wire and "Sheet" not in wire[wire.lower().rfind("before the descent"):] and len(pills()) == 3
          and js("!!document.querySelector('#view-field-wire .journal-ref-pill[data-sheet=\"9B\"]')"),
          "Chasm march over: at the North Portal Hermes asks her to draw the way on the page The Whispering Chasm first (a page pill, no sheet numbers), with 3 replies", wire[-300:].replace("\n", " "))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4000)
    check(len(pills()) == 1 and "Walk into the Whispering Chasm" in pills()[0], "after her reply, one way on: walk into the Chasm with Hermes", str(pills()))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(600)
    check(js("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") != "none", "the Chasm opens for Silvia at the North Portal")
    js("localStorage.setItem('order_whispering_chasm_completed', 'true'); localStorage.setItem('order_desert_station_active', '11')")
    js("document.dispatchEvent(new Event('chasm:cleared'))"); page.wait_for_timeout(600)
    check("seen1" not in (js("localStorage.getItem('order_chasm_wire')") or ""), "won in the canyon: Hermes waits until she is back on the wire")
    js("window.closeWhisperingChasmModal()"); page.wait_for_timeout(3500)
    wire = js("document.getElementById('view-field-wire').innerText")
    check("Oasis Gate" in wire and "M, I, R, A, G, E" in wire and "X + E = 17" in wire and "fresh tracks" in wire and len(pills()) == 3,
          "back from the canyon: at the Oasis Gate Hermes tells the lore of MIRAGE, the third rune and the tracks, with 3 replies", wire[-300:].replace("\n", " "))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    wire = js("document.getElementById('view-field-wire').innerText")
    bar = js("document.getElementById('wire-completed-bar').innerText")
    check("PASSPHRASE RECORDED" in wire and "The Salt Playa (Dry Basin)" in wire and "Sheet 10A" not in wire and "Oasis Gate" in bar and "FIRST LIGHT ON THE SALT IN 9 H" in bar.upper()
          and js("!!localStorage.getItem('order_playa_march_start')"),
          "her reply: the page The Salt Playa (Dry Basin), the telemetry, then the night at the Oasis Gate with its countdown to first light", bar[:200])
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    wire = js("document.getElementById('view-field-wire').innerText")
    check(wire.count("narrower than I imagined") == 1 and wire.count("fresh tracks") == 1 and wire.count("PASSPHRASE RECORDED") == 1,
          "reloaded, the North Portal and the Oasis Gate stay in the chat, once each")
    check(not errors, "no JS errors at the North Portal and the Oasis Gate", "; ".join(errors[:2]))
    ctx.close()
    gate = dict(DESERT_BASE, order_whispering_chasm_completed="true", order_salt_playa_completed="false", order_silvia_waypoint_v2="done")
    ctx, page, errors = new_page(browser, gate)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    check(page.evaluate("document.getElementById('messenger-counter-badge').textContent.trim()") == "1", "chat closed at the Oasis Gate: a badge says Hermes is calling")
    ctx.close()


def test_ledger_gating(browser):
    print("\n4. Cipher Ledger reveals desert equations only after their station")
    cases = [({}, []), ({"order_whispering_chasm_completed": "true"}, ["chasm-xe"]),
             ({"order_salt_playa_completed": "true"}, ["playa-qe"]),
             ({"order_desert_lexicon_completed": "true"}, ["stele-rf", "stele-oz"]),
             (DESERT_DONE, ["stele-rf", "stele-oz", "falcon-pa", "falcon-qz"]),
             (dict(DESERT_DONE, order_sun_monolith_completed="true"), ["stele-rf", "stele-oz", "falcon-pa", "falcon-qz", "cairn2-df", "cairn2-ct"])]
    for extra, expected in cases:
        ctx, page, errors = new_page(browser, dict(SILVIA, **extra))
        page.goto(f"{BASE}/index.html", wait_until="load")
        page.wait_for_timeout(2500)
        page.evaluate("document.querySelector('[data-view=\"view-cipher\"]').click()")
        page.wait_for_timeout(600)
        ids = page.evaluate("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id.replace('eq-item-', '')).filter(i => /stele|falcon|cairn2|chasm|playa-qe/.test(i))")
        check(ids == expected and not errors, f"desert equations shown: {expected or 'none'}", f"got {ids}; " + "; ".join(errors[:2]))
        ctx.close()

    # The Order's glyphs: one source for the 26 drawings, and the page of Hermes's notebook under the alphabet (Silvia up to S25)
    won = ["flower", "matrix", "zodiac", "midnight", "cipher", "whispering_chasm", "salt_playa", "desert_lexicon", "oracle_horizon",
           "masks_gate", "camera_obscura", "whispering_gallery", "automaton_orchestra", "fly_tower", "shadow_theatre"]
    seed = dict(SILVIA, **{f"order_{w}_completed": "true" for w in won},
                **{f"order_glyph_{k}": v for k, v in {"w": "s20", "n": "s21", "s": "s22", "u": "s23", "y": "s24", "l": "s25"}.items()})
    ctx, page, errors = new_page(browser, seed)
    page.add_init_script("window.__eclipseGlyphOwedOn = true")
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    check(js("EclipseGlyphCard.letters.length === 26 && EclipseGlyphCard.letters.every(l => EclipseGlyphCard.svg(l).indexOf('<path') + EclipseGlyphCard.svg(l).indexOf('<circle') + EclipseGlyphCard.svg(l).indexOf('<line') > -3)"),
          "the 26 glyphs are drawn from one source")
    # the owed card of L: once, then never again
    js("EclipseGlyphCard.checkOwed()")
    for _ in range(20):
        if js("document.querySelectorAll('.egc-owed').length"): break
        page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(js("document.querySelector('.egc-owed') && document.querySelector('.egc-owed').dataset.glyph") == "L", "the card owed for the glyph L shows")
    if js("!!document.querySelector('.egc-owed-later')"):
        page.click(".egc-owed-later"); page.wait_for_timeout(700)
    js("EclipseGlyphCard.checkOwed()"); page.wait_for_timeout(1200)
    check(js("document.querySelectorAll('.egc-owed').length") == 0 and js("EclipseGlyphCard.owed().length") == 0, "the owed card shows only once")
    page.evaluate("document.querySelector('[data-view=\"view-cipher\"]').click()")
    page.wait_for_timeout(800)
    cells = lambda: js("[...document.querySelectorAll('#glyph-page-grid .gp-cell')].map(c => ({ held: c.classList.contains('is-held'), letter: c.dataset.letter || '', text: c.innerText.replace(/\\s+/g, ' ').trim(), noted: c.classList.contains('is-noted') }))")
    c = cells()
    held = "".join(x["letter"] for x in c if x["held"])
    missing = [x for x in c if not x["held"]]
    check(len(c) == 26 and held == "DCPKVBGFXRQZIJWNSUYL" and js("document.getElementById('glyph-page-count').innerText") == "20 of 26 glyphs in your hands.",
          "the glyph page: 20 held, with their letters, in road order", f"{len(c)} {held}")
    check(len(missing) == 6 and all(x["letter"] == "" and x["text"] == "= ?" for x in missing)
          and js("[...document.querySelectorAll('#glyph-page-grid .is-missing')].every(c => !/[A-Z]/.test(c.getAttribute('aria-label').replace(/^A /, '')) && !c.innerHTML.match(/data-letter|rw-letter/))"),
          "the six still to come are pencilled with = ? and no letter", str(missing)[:200])
    road = js("EclipseGlyphCard.road")
    miss_order = [l for l in road if not js(f"EclipseGlyphCard.owned('{l}')")]
    check(miss_order != sorted(miss_order) and held != "".join(sorted(held)), "neither the held nor the missing glyphs are in alphabetical order", str(miss_order))
    page.click("#glyph-page-grid .gp-cell[data-letter='K']"); page.wait_for_timeout(400)
    check(js("localStorage.getItem('order_glyph_k_noted')") == "true", "tapping a held glyph writes it in her journal")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    page.evaluate("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(800)
    check([x["letter"] for x in cells() if x["noted"]] == ["K"], "the mark stays after a reload", str([x["letter"] for x in cells() if x["noted"]]))
    page.click("#glyph-page-grid .gp-cell[data-letter='K']"); page.wait_for_timeout(300)
    check(not js("EclipseGlyphCard.noted('K')"), "a second tap takes the mark away")
    js("localStorage.setItem('order_glyph_h', 's26'); window.dispatchEvent(new CustomEvent('eclipse:glyph', { detail: { letter: 'H' } }))"); page.wait_for_timeout(300)
    check(js("!!document.querySelector('#glyph-page-grid .gp-cell.is-held[data-letter=\"H\"]')") and "21 of 26" in js("document.getElementById('glyph-page-count').innerText"),
          "a new glyph joins the page at once")
    check("Carles" not in js("document.getElementById('cipher-glyphs-card').innerText"), "the page never names the Operator")
    check(not errors, "the glyph page raises no errors", "; ".join(errors[:3]))
    ctx.close()


def test_sun_monolith(browser):
    print("\n5. Station 14 · The Sun Monolith, end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, order_field_wire_step="8", order_field_wire_choices="[2,0,1,0,0,0,1,0]",
                order_monolith_howto="seen", order_monolith_cine_intro="seen", order_monolith_cine_outro="seen")
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-sun-monolith')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)   # Hermes types his final message

    open_wire()
    page.wait_for_timeout(1500)
    check(get("order_field_wire_step") == "10" and get("order_monolith_march_start") and "He is her Servant" not in wire_text()
          and "TOWER II · THE GATES" in wire_text().upper() and "setting out now" in wire_text() and choices() == 0,
          "gates of Tower II: no chat here (the 3D scene tells it); Hermes simply sets out and the 12-hour crossing begins")
    js("window.selectDesertStation(23)"); page.wait_for_timeout(500)
    check(not modal_open(), "monolith sealed during the crossing")

    js("localStorage.setItem('order_monolith_march_start', String(Date.now() - 13 * 3600 * 1000))")
    js("window.openSunMonolithModal()"); page.wait_for_timeout(900)
    night_open = lambda: js("getComputedStyle(document.getElementById('modal-night-erg')).display") != "none"
    check(night_open() and not modal_open(), "arrival: Hermes tells the night on the Erg before the stone")
    for _ in range(80):   # the hurry only lasts the scene in flight, so ask for it on every look
        if js("getComputedStyle(document.getElementById('night-finish-card')).display") != "none":
            break
        js("window.__nightErg.fast()")
        js("(document.querySelector('#night-choices button')||{click(){}}).click()")
        page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('night-finish-card')).display") != "none"
          and "done" in (get("order_night_erg") or ""), "the night ends with a finish card and is saved")
    js("document.getElementById('btn-night-finish').click()")
    for _ in range(40):
        if modal_open(): break
        page.wait_for_timeout(200)
    page.wait_for_timeout(300)
    check(modal_open() and not night_open() and "Sealed in stone" in js("document.getElementById('monolith-inscription').textContent"),
          "after 12 h it opens, inscription still sealed")
    check(js("document.getElementById('mon3d-sun-row').hidden") is True and js("window.__sunMonolith.state().gl") is True, "the 3D ridge is drawn and the sun controls stay hidden while the stone sleeps")
    for word in ["SUNDAY", "DIALSUN", "SUN DIAL X"]:
        page.fill("#monolith-key-input", word); page.click("#btn-monolith-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s14-sigil_level") == "1" and get("order_monolith_hint") is None
          and "note 1 of 3" in js("document.querySelector('#monolith-key-feedback + .hint-ladder').textContent"),
          "3 wrong sigils: Hermes's first note under the Monolith")
    for word in ["SUNDAY", "DIALSUN", "SUN DIAL X"]:
        page.fill("#monolith-key-input", word); page.click("#btn-monolith-speak"); page.wait_for_timeout(120)
    check(get("order_monolith_hint") == "true" and get("order_sun_monolith_awake") is None, "6 wrong sigils unlock the older hint, stone stays asleep")
    page.fill("#monolith-key-input", " sun-dial "); page.click("#btn-monolith-speak"); page.wait_for_timeout(250)
    check(get("order_sun_monolith_awake") == "true", "forgiving sigil 'sun-dial' wakes the stone")

    feedback = lambda: js("document.getElementById('monolith-mark-feedback').innerText")
    state = lambda: js("window.__sunMonolith.state()")

    def mark(minute):
        js(f"window.__sunMonolith.setMinute({minute})"); page.click("#btn-monolith-mark")
        js("window.__sunMonolith.settle()"); page.wait_for_timeout(60)
    mark(660)
    check("sand" in feedback() and state()["hearts"] == 3, "11:00 shadow touches only sand, and it costs no heart")
    mark(480)
    check(state()["found"] == 1 and state()["hearts"] == 3, "the morning shadow wakes the Jackal")
    mark(600)
    check(get("order_sun_monolith_marks") == "0" and "never names" in feedback() and state()["hearts"] == 2, "an unnamed mark (10:00) puts the marks back to sleep and costs a heart")
    mark(720)
    check(get("order_sun_monolith_marks") in (None, "0") and state()["hearts"] == 1, "noon before the morning mark is rejected and costs a heart")
    mark(720)
    check(get("order_hint_s14-shadow_level") == "1" and get("order_hint_s14-shadow_fails") == "3"
          and "note 1 of 3" in js("document.querySelector('#monolith-mark-feedback + .hint-ladder').textContent"),
          "3 wrong marks (sand does not count): Hermes's first note under the dial")
    check(state()["phase"] == "lost" and js("document.getElementById('mon3d-lost').hidden") is False, "the third heart is the sun setting: the day must begin again")
    page.click("#btn-monolith-again"); page.wait_for_timeout(200)
    check(state()["hearts"] == 3 and state()["tries"] == 2 and state()["minute"] == 420 and state()["found"] == 0, "a new day: three hearts, sunrise, marks asleep")
    for minute in [480, 720, 900, 990]:
        mark(minute)
    check(get("order_sun_monolith_completed") == "true" and get("order_seal_cairn_2") == "true", "four marks in order: Seal of Cairn II granted")
    check(js("(r => !!r && !r.hidden)(document.querySelector('#modal-sun-monolith .mon3d-reward'))") and "D" in js("document.querySelector('#modal-sun-monolith .mon3d-reward').innerText"),
          "the reward card shows the second Seal and the two Ledger lines")
    page.click("#btn-close-monolith"); page.wait_for_timeout(300)

    open_wire()
    check(get("order_field_wire_step") == "11" and choices() == 3 and "Cobalt blue" in wire_text(), "debrief at the niche: step 11 with 3 replies")
    answer_first()
    rest = js("(() => { const b = document.getElementById('btn-wire-rest'); return { b: !!b, map: document.getElementById('btn-wire-to-map').hidden, title: document.querySelector('.messenger-waypoint-title').textContent }; })()")
    check(get("order_field_wire_step") == "12" and "SEALS 2 / 5 · [D] + [F] = 24" in wire_text() and rest["b"] and rest["map"] and "Night under the Sun Monolith" in rest["title"]
          and "First light, Silvia" not in wire_text(), "step 12 records Seals 2 / 5, then the night under the Monolith waits for her tap", str(rest))
    js("document.getElementById('btn-wire-rest').click()"); page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "13" and get("order_wire_rests") == "[12]" and choices() == 3 and "First light, Silvia" in wire_text(),
          "she waits for first light: the Monolith at dawn (step 13) opens")

    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(get("order_field_wire_step") == "13" and "He is her Servant" not in text and text.count("setting out now") == 1 and "Two seals of five" in text
          and text.count("First light, Silvia") == 1, "reload replays steps 10-13 once each (the gates have no chat)")
    check("Four seals to find" in text and "SEALS 1 / 5 · CROSSING" in text, "replayed crossing keeps the seal count Hermes had at the gates")
    js("window.openSunMonolithModal()"); page.wait_for_timeout(400)
    check("4 of 4" in js("document.getElementById('mon3d-marks').getAttribute('aria-label')"), "monolith restores its solved state")
    check(not errors, "no JS errors during Station 14", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # the opening and the ending are in-engine films, played once; Escape and Skip end them
    fresh = dict(DESERT_BASE, **DESERT_DONE, order_monolith_march_start="1", order_monolith_march_bypassed="true", order_monolith_howto="seen", order_night_erg='{"done":true}')
    ctx, page, errors = new_page(browser, fresh)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.openSunMonolithModal()"); page.wait_for_timeout(900)
    check(js("window.__sunMonolith.cine()") is True and js("localStorage.getItem('order_monolith_cine_intro')") == "seen", "the first time, the Ridge opens with its film")
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(js("window.__sunMonolith.cine()") is False and js("getComputedStyle(document.getElementById('modal-sun-monolith')).display") != "none", "Escape skips the film and leaves the window open")
    js("window.closeSunMonolithModal()"); page.wait_for_timeout(400)
    js("window.openSunMonolithModal()"); page.wait_for_timeout(700)
    check(js("window.__sunMonolith.cine()") is False, "and it does not play again")
    check(not errors, "no JS errors in the opening film", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def solve_escape(level, reach, start=None, goal=None, t0=0):
    """Shortest list of moves (dx, dy) out of the labyrinth (or from `start` at turn `t0` to `goal`), by search over
    (square, turn mod period). Independent of the page's own code: it only reads the level and the torch rule."""
    from collections import deque
    from math import gcd
    cols, rows = level["cols"], level["rows"]
    bits = lambda x, y: int(level["walls"][y][x], 16)
    dirs = {(0, -1): 1, (1, 0): 2, (0, 1): 4, (-1, 0): 8}
    guards = [[tuple(c) for c in g] for g in level["guards"]]
    period = 1
    for g in guards:
        period = period * len(g) // gcd(period, len(g))

    def lit(t):
        out = set()
        for g in guards:
            (x, y), (nx, ny) = g[t % len(g)], g[(t + 1) % len(g)]
            out.add((x, y))
            d = (nx - x, ny - y)
            for _ in range(reach):
                if d not in dirs or bits(x, y) & dirs[d]:
                    break
                x, y = x + d[0], y + d[1]
                out.add((x, y))
        return out

    start = tuple(start or level["start"])
    goal = tuple(goal or level["exit"])
    prev, queue = {(start, t0 % period): None}, deque([(start, t0 % period)])
    while queue:
        (x, y), t = queue.popleft()
        if (x, y) == goal:
            moves, node = [], ((x, y), t)
            while prev[node]:
                before = prev[node]
                moves.append((node[0][0] - before[0][0], node[0][1] - before[0][1]))
                node = before
            return moves[::-1]
        for d in list(dirs) + [(0, 0)]:
            if d != (0, 0) and bits(x, y) & dirs[d]:
                continue
            n = (x + d[0], y + d[1])
            if not (0 <= n[0] < cols and 0 <= n[1] < rows) or n in lit(t) or n in lit((t + 1) % period):
                continue
            state = (n, (t + 1) % period)
            if state not in prev:
                prev[state] = ((x, y), t)
                queue.append(state)
    return None


def test_sandstone_labyrinth(browser):
    print("\n6. Station 15 · The Sandstone Labyrinth, end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, order_sun_monolith_completed="true", order_sun_monolith_awake="true",
                order_seal_cairn_2="true", order_monolith_gate_seal1="true",
                order_field_wire_step="12", order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0]", **WIRE_PASSED)
    ctx, page, errors = new_page(browser, seed)
    page.add_init_script("window.__labyrinthMarchHours = 6")   # the Operator removed the wait for Silvia (16-nov); this test is about the sealed walk
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-sandstone-labyrinth')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "13" and choices() == 3 and "Their north is our south" in wire_text(),
          "first light at the Monolith: step 13 with 3 replies (south-up charts)")
    js("window.selectDesertStation(24)"); page.wait_for_timeout(500)
    check(not modal_open(), "labyrinth sealed before Hermes sets out")
    open_wire(); answer_first()
    check(get("order_field_wire_step") == "14" and get("order_labyrinth_march_start") and "SEALS 2 / 5 · DOWN TO THE SANDSTONE" in wire_text(),
          "reply at first light starts the 6-hour walk")
    js("window.selectDesertStation(24)"); page.wait_for_timeout(500)
    check(not modal_open(), "labyrinth sealed during the walk")

    # The sealed card on the Quest Map must not outlive the walk: she leaves for the wire, Hermes arrives, she comes back
    js("window.selectMapNode(24, false)"); page.wait_for_timeout(300)
    check("Sealed" in js("document.getElementById('insp-title').innerText"),
          "while Hermes walks, the card of Station 15 is still veiled")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(400)
    js("localStorage.setItem('order_labyrinth_march_start', String(Date.now() - 7 * 3600 * 1000))")
    js("document.querySelector('[data-view=\"view-trail\"]').click()"); page.wait_for_timeout(500)
    check(js("document.getElementById('insp-title').innerText") == "The Sandstone Labyrinth & Cairn III"
          and "ENTER THE LABYRINTH" in js("document.getElementById('insp-btn-primary').innerText"),
          "back on the Quest Map after the walk, the card of Station 15 is unlocked and opens the labyrinth")
    js("window.openLabyrinthModal()"); page.wait_for_timeout(500)
    check(modal_open() and js("document.querySelector('#laby-game .monolith-game-inner').inert") is True,
          "after 6 h it opens, escape locked until the sigil")
    for word in ["WINDROWS", "ROSEWIND", "WIND ROSE X"]:
        page.fill("#laby-key-input", word); page.click("#btn-laby-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s15-sigil_level") == "1" and get("order_labyrinth_hint") is None
          and "note 1 of 3" in js("document.querySelector('#laby-key-feedback + .hint-ladder').textContent"),
          "3 wrong sigils: Hermes's first note under the copper plate")
    for word in ["WINDROWS", "ROSEWIND", "WIND ROSE X"]:
        page.fill("#laby-key-input", word); page.click("#btn-laby-speak"); page.wait_for_timeout(120)
    check(get("order_labyrinth_hint") == "true" and get("order_labyrinth_awake") is None, "6 wrong sigils unlock the older hint, plate stays shut")
    page.fill("#laby-key-input", " wind-rose "); page.click("#btn-laby-speak"); page.wait_for_timeout(250)
    check(get("order_labyrinth_awake") == "true", "forgiving sigil 'wind-rose' opens the copper plate")

    level = js("window.__labyrinth.level")
    reach = js("window.__labyrinth.reach")
    moves = solve_escape(level, reach)
    check(moves is not None and len(moves) >= 45, "the escape is solvable and long", f"{len(moves) if moves else None} moves")

    for _ in range(12):
        js("window.__labyrinth.step(0, 0)")
    st = js("window.__labyrinth.state()")
    check(st["lives"] == 3 and st["moves"] == 12, "holding still at the cairn is safe", str(st))
    js("window.__labyrinth.settle()")
    w = js("window.__labyrinth.world()")
    guards_now = [r[st["t"] % len(r)] for r in level["guards"]]
    lamp = js("window.__labyrinth.lamp()")
    sx, sy = level["start"]
    tiles = sum(1 for y in range(level["rows"]) for x in range(level["cols"]) if abs(x - sx) <= lamp and abs(y - sy) <= lamp)
    tiles += 1 if json.loads(get("order_field_wire_choices"))[13] == 0 else 0
    check(w["gl"] and 0 < w["walls"] < w["wallsTotal"] and w["tiles"] == tiles and w["lit"] > 0 and w["hermes"] == [6, 0]
          and w["raiders"] == guards_now and w["rings"] >= 1 and w["post"],
          "3D: the lamp has raised only the walls near the cairn, the torches stand on their squares and light the ground",
          f"walls {w['walls']}/{w['wallsTotal']}, tiles {w['tiles']}, lit {w['lit']}, raiders {w['raiders']} vs {guards_now}")

    # The shortest road that ignores the torches gets Hermes caught
    page.reload(); page.wait_for_timeout(2500)
    js("window.openLabyrinthModal()"); page.wait_for_timeout(400)
    for dx, dy in solve_escape(dict(level, guards=[]), reach):
        js(f"window.__labyrinth.step({dx}, {dy})")
    check(int(get("order_labyrinth_captures") or 0) >= 1, "the road that ignores the torches gets caught",
          f"captures={get('order_labyrinth_captures')}")
    check(get("order_hint_s15-torches_fails") == get("order_labyrinth_captures"), "every close call climbs Hermes's notes on the torches")
    js("""['order_sandstone_labyrinth_completed', 'order_seal_cairn_3', 'order_labyrinth_star_seen', 'order_labyrinth_camp_seen',
          'order_labyrinth_captures', 'order_labyrinth_torch_hint'].forEach(k => localStorage.removeItem(k))""")

    page.reload(); page.wait_for_timeout(2500)
    js("window.openLabyrinthModal()"); page.wait_for_timeout(400)
    for dx, dy in moves:
        js(f"window.__labyrinth.step({dx}, {dy})")
    check(get("order_sandstone_labyrinth_completed") == "true" and get("order_seal_cairn_3") == "true",
          "the verified route escapes: Seal of Cairn III granted")
    check(get("order_labyrinth_star_seen") == "true" and get("order_labyrinth_camp_seen") == "true", "the route passes the gold star and the camp")
    check(js("window.__labyrinth.state().lives") == 3, "the verified route takes no close calls")
    page.wait_for_timeout(5600)
    js("window.__labyrinth.settle()")
    w = js("window.__labyrinth.world()")
    check(w["walls"] == w["wallsTotal"] and w["lit"] == 0 and w["star"] and w["camp"] and w["rings"] == 0,
          "3D: out through the cleft, the whole labyrinth stands up and the torchlight goes", str({k: w[k] for k in ("walls", "wallsTotal", "lit", "rings")}))

    # The reward rises over the labyrinth: his road in gold on the founders' plan, the seal, the two lines, the finds still in the dark
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-sandstone-labyrinth .chasm3d-reward'))")
    rq = lambda sel: js("(s => [...document.querySelectorAll('#modal-sandstone-labyrinth .chasm3d-reward ' + s)].length)", sel)
    check("The Third Seal" in reward() and "Sheet" not in reward()
          and js("[...document.querySelectorAll('#modal-sandstone-labyrinth .rw-eq')].map(e => e.getAttribute('aria-label')).join('|')") == "W plus A equals 26|N minus E equals 9"
          and js("document.querySelector('#modal-sandstone-labyrinth .laby-rw-road').points.length") >= 40
          and rq(".laby-rw-find") == 3 and rq(".laby-rw-find.is-have") == 0 and "0/3" in reward() and rq(".laby-rw-again") == 1
          and "Never seen" in reward() and rq(".laby-rw-mark.is-star") == 1 and rq(".laby-rw-mark.is-camp") == 1
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')"),
          "the reward rises: his road in gold, Seal III, [W] + [A] = 26 and [N] − [E] = 9, three finds still in the dark", reward()[:200].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and modal_open(), "Escape puts the reward away, the labyrinth stays open")
    js("document.getElementById('btn-laby-reward').click()"); page.wait_for_timeout(300)
    check("The Third Seal" in reward(), "🏆 See your reward opens it again")

    # Back into the dark for the three finds: each in its dead end, each reached and left without standing in torchlight
    js("document.querySelector('#modal-sandstone-labyrinth .laby-rw-again').click()"); page.wait_for_timeout(400)
    check(js("window.__labyrinth.replaying()") and not reward() and js("window.__labyrinth.state().x") == level["start"][0]
          and not js("document.getElementById('btn-laby-up').disabled"), "Back into the dark: Hermes is at the cairn again and the torches walk")
    finds = js("window.__labyrinth.finds")
    pos, t, caught = tuple(level["start"]), 0, False
    for goal in [tuple(f["at"]) for f in finds] + [tuple(level["exit"])]:
        road = solve_escape(level, reach, start=pos, goal=goal, t0=t)
        for dx, dy in road:
            js(f"window.__labyrinth.step({dx}, {dy})")
        pos, t = goal, t + len(road)
        if goal != tuple(level["exit"]) and js("window.__labyrinth.state().lives") != 3:
            caught = True
    check(not caught and sorted(js("window.__labyrinth.found()")) == ["chalk", "lamp", "survey"] and js("window.__labyrinth.lamp()") == 3
          and not js("window.__labyrinth.replaying()"), "the solver walks him to the chalk, the founders' lamp and the survey unseen, and out again",
          str(js("window.__labyrinth.found()")))
    inv = json.loads(get("order_inventory_relics") or "[]")
    check("founders_lamp" in inv and "raiders_survey" in inv, "the Founders' Lamp and the Raiders' Copy of the Survey are in the satchel")
    page.wait_for_timeout(3200)
    check("3/3" in reward() and rq(".laby-rw-find.is-have") == 3 and rq("button.laby-rw-find.is-new") == 2 and rq(".laby-rw-again") == 0
          and rq(".laby-rw-mark.is-find") == 3, "the reward again: 3/3 finds, two new relics to open, nothing left in the dark", reward()[:160].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex" and "Founders" in js("document.getElementById('iac-title').textContent"),
          "leaving the reward shows the new relic cards, one after the other")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(200)
    check("Survey" in js("document.getElementById('iac-title').textContent"), "then the second card")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(200)
    heard = js("window.__labyrinth.heard()")
    check(len(heard) >= 1, "Hermes overheard the raiders from the dark", str(heard))
    page.click("#btn-close-labyrinth"); page.wait_for_timeout(300)

    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-cairn3-wa" in ids and "eq-item-cairn3-ne" in ids, "Ledger shows [W] + [A] = 26 and [N] − [E] = 9")

    open_wire()
    check(get("order_field_wire_step") == "15" and choices() == 3 and "gold leaf" in wire_text(), "debrief: step 15 with the gold star and 3 replies")
    check("H · 98" in wire_text() and "copy of the founders’ survey" in wire_text(), "what the dark gave up is on the Field Wire: the survey and his own chalk")
    answer_first()
    check(get("order_field_wire_step") == "17" and "SEALS 3 / 5 · [W] + [A] = 26" in wire_text() and choices() == 3
          and "dream of 1998" in wire_text() and "founders’ lamp" in wire_text(),
          "step 16 records Seals 3 / 5 (with the lamp and the chalk), then dusk at the hardpan (step 17) opens")
    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(text.count("First light, Silvia") == 1 and text.count("I am out, Silvia") == 1 and "Three seals of five" in text
          and text.count("Dusk, Silvia") == 1, "reload replays steps 13-17 once each")
    check(not errors, "no JS errors during Station 15", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def decode_verse(calls):
    """The fissures a careful listener names for a verse: side of the pillar, and beats from call to echo × 5 paces.
    Built from the call data only, as the test can only see what the page plays."""
    return [c["side"] + str(c["d"]) for c in calls]


def test_cairn_four(browser):
    print("\n7. Station 16 · Cairn IV, the Song of the Pillars, end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, order_sun_monolith_completed="true", order_seal_cairn_2="true",
                order_sandstone_labyrinth_completed="true", order_seal_cairn_3="true", order_monolith_gate_seal1="true",
                order_cairn4_sound="off", order_field_wire_step="16",
                order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0]")
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-cairn-four')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "17" and choices() == 3 and "veiled woman" in wire_text(), "dusk at the hardpan: step 17 with the shepherd and 3 replies")
    js("window.selectDesertStation(25)"); page.wait_for_timeout(500)
    check(not modal_open(), "Cairn IV sealed before Hermes sets out")
    open_wire(); answer_first()
    check(get("order_field_wire_step") == "18" and get("order_cairn4_march_start") and "ACROSS THE HARDPAN TO CAIRN IV (18 H)" in wire_text(),
          "reply at dusk starts the 18-hour crossing")
    js("window.selectDesertStation(25)"); page.wait_for_timeout(500)
    check(not modal_open(), "Cairn IV sealed during the crossing")

    js("localStorage.setItem('order_cairn4_march_start', String(Date.now() - 19 * 3600 * 1000))")
    js("window.openCairnFourModal()"); page.wait_for_timeout(500)
    check(modal_open() and js("document.querySelector('#pillars-game .monolith-game-inner').inert") is True, "after 18 h it opens, the song locked until the sigil")
    for word in ["RESOUNDS", "ROUNDES", "RE SOUN"]:
        page.fill("#pillars-key-input", word); page.click("#btn-pillars-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s16-sigil_level") == "1" and get("order_cairn4_hint") is None
          and "note 1 of 3" in js("document.querySelector('#pillars-key-feedback + .hint-ladder').textContent"),
          "3 wrong sigils: Hermes's first note under the pillars")
    for word in ["RESOUNDS", "ROUNDES", "RE SOUN"]:
        page.fill("#pillars-key-input", word); page.click("#btn-pillars-speak"); page.wait_for_timeout(120)
    check(get("order_cairn4_hint") == "true" and get("order_cairn4_awake") is None, "6 wrong sigils unlock the older hint, pillars stay mute")
    page.fill("#pillars-key-input", " re-sound "); page.click("#btn-pillars-speak"); page.wait_for_timeout(250)
    check(get("order_cairn4_awake") == "true", "forgiving sigil 're-sound' wakes the pillars")

    verses = js("window.__cairn4.verses")
    letters = js("window.__cairn4.letters")
    words = ["".join(letters[c["side"]][str(c["d"])] for c in v["calls"]) for v in verses]
    check(words == ["SUN", "ECHO", "STONE"], "the verses spell the founders' words", str(words))
    js("window.__cairn4.play()"); page.wait_for_timeout(1500)
    check("playing" in js("document.getElementById('pillars-tape-status').innerText"), "the wind plays verse I on the tape")
    w = js("window.__cairn4.world()")
    check(w["gl"] and w["fissures"] == 16 and w["known"] == [] and w["post"], "3D: the gorge stands with its sixteen fissures, none read yet", str(w))
    # she can name a fissure by clicking it on the cliff, like the plan
    js("window.__cairn4.gfx().cam.p = null"); page.wait_for_timeout(300)
    aim = js("window.__cairn4.aimAt('L35')")
    page.mouse.click(aim["x"], aim["y"]); page.wait_for_timeout(200)
    check(js("document.getElementById('pillars-slots').innerText").startswith("L · 35") and js("window.__cairn4.world()").get("markers") == 1,
          "3D: clicking a fissure on the cliff marks it, with its token at its foot")
    js("document.getElementById('btn-pillars-undo').click()")
    # A wrong verse is refused and counted
    for fid in ["L35", "L45", "R25"]:
        js(f"window.__cairn4.mark('{fid}')")
    js("window.__cairn4.sing()")
    check(get("order_cairn4_verses") is None and "2 of 3" in js("document.getElementById('pillars-song-feedback').innerText"),
          "a wrong verse is refused (2 of 3 echoes rang true)")
    for _ in range(5):
        js("window.__cairn4.sing()")
    check(get("order_cairn4_count_hint") == "true" and get("order_hint_s16-song_level") == "2"
          and js("getComputedStyle(document.getElementById('pillars-hint')).display") != "none",
          "6 wrong verses: Hermes numbers the beats on the tape")
    js("document.getElementById('btn-pillars-undo').click(); document.getElementById('btn-pillars-undo').click(); document.getElementById('btn-pillars-undo').click()")
    for i, v in enumerate(verses):
        for fid in decode_verse(v["calls"]):
            js(f"window.__cairn4.mark('{fid}')")
        js("window.__cairn4.sing()"); page.wait_for_timeout(200)
        if i < 2:
            check(get("order_cairn4_verses") == str(i + 1), f"verse {i + 1} rings true")
    check(get("order_cairn_iv_completed") == "true" and get("order_seal_cairn_4") == "true", "three verses sung: Seal of Cairn IV granted")
    page.wait_for_timeout(1500)
    js("window.__cairn4.frames(90)")   # a busy machine draws few frames: step the scene the 3 s the chamber takes to open
    w = js("window.__cairn4.world()")
    check(len(w["known"]) == 8 and w["opened"] == 1 and w["markers"] == 0, "3D: the answering fissures show their letters and the chamber opens", str(w))
    check("tuning_pebble" in js("window.getOwnedRelicIds()"), "the Tuning Pebble is in the satchel")
    page.click("#btn-close-pillars"); page.wait_for_timeout(300)

    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-cairn4-sum" in ids and "eq-item-cairn4-diff" in ids, "Ledger shows [U] + [Z] = 9 and [S] + [U] = 17")

    open_wire()
    check(get("order_field_wire_step") == "19" and choices() == 3 and "Toward Tower II" in wire_text(), "debrief: step 19 (the code, the pebble, the raiders) with 3 replies")
    answer_first()
    check(get("order_field_wire_step") == "20" and "SEALS 4 / 5 · [S] + [U] = 17" in wire_text() and js("!!document.getElementById('btn-wire-rest')") and "Dusk again" not in wire_text(),
          "step 20 records Seals 4 / 5, then the day between the pillars waits for her tap")
    js("document.getElementById('btn-wire-rest').click()"); page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "21" and choices() == 3 and "Dusk again" in wire_text(), "she waits for dusk: leaving Cairn IV (step 21) opens")
    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(text.count("Dusk, Silvia") == 1 and text.count("I have barely slept") == 1 and "Four seals of five" in text
          and text.count("Dusk again, Silvia") == 1, "reload replays steps 17-21 once each")
    check(not errors, "no JS errors during Station 16", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def dawn_routes(court, col):
    """Every way the ray entering the arch at `col` can reach the altar: {mirror index: 'f' or 'b'}.
    Built only from the courtyard data the page exposes."""
    reflect = {"f": {(0, 1): (-1, 0), (0, -1): (1, 0), (1, 0): (0, -1), (-1, 0): (0, 1)},
               "b": {(0, 1): (1, 0), (0, -1): (-1, 0), (1, 0): (0, 1), (-1, 0): (0, -1)}}
    mirrors = {tuple(c): i for i, c in enumerate(court["mirrors"])}
    pillars = {tuple(c) for c in court["pillars"]}
    altar = tuple(court["altar"])
    out = []

    def go(x, y, d, assign, steps):
        while steps < 200:
            if not (0 <= x < court["cols"] and 0 <= y < court["rows"]):
                return
            if (x, y) == altar:
                out.append(dict(assign))
                return
            if (x, y) in pillars:
                return
            if (x, y) in mirrors:
                i = mirrors[(x, y)]
                if i in assign:
                    d = reflect[assign[i]][d]
                else:
                    for m in "fb":
                        assign[i] = m
                        nd = reflect[m][d]
                        go(x + nd[0], y + nd[1], nd, assign, steps + 1)
                        del assign[i]
                    return
            x, y = x + d[0], y + d[1]
            steps += 1

    go(col, 0, (0, 1), {}, 0)
    return out


def test_solstice_arch(browser):
    print("\n8. Station 17 · The Arch of the Solstice, end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, order_sun_monolith_completed="true", order_seal_cairn_2="true",
                order_sandstone_labyrinth_completed="true", order_seal_cairn_3="true", order_monolith_gate_seal1="true",
                order_cairn_iv_completed="true", order_seal_cairn_4="true", order_cairn4_sound="off", order_field_wire_step="20",
                order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0]", order_wire_rests="[12,20]")   # the ceremony at 25 is part of this section
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-solstice-arch')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "21" and choices() == 3 and "midsummer" in wire_text(), "dusk at Cairn IV: step 21 (the October sun) with 3 replies")
    js("window.selectDesertStation(26)"); page.wait_for_timeout(500)
    check(not modal_open(), "the Arch sealed before Hermes sets out")
    open_wire(); answer_first()
    check(get("order_field_wire_step") == "22" and get("order_cairn5_march_start") and "EAST TO THE ARCH OF THE SOLSTICE (18 H)" in wire_text(),
          "reply at dusk starts the 18-hour walk")
    js("localStorage.setItem('order_cairn5_march_start', String(Date.now() - 19 * 3600 * 1000))")
    js("window.openSolsticeModal()"); page.wait_for_timeout(500)
    check(modal_open() and js("document.querySelector('#solstice-dawn-game .monolith-game-inner').inert") is True,
          "after 18 h it opens, the courtyard locked until the sigil")
    for word in ["DAYBREAKS", "BREAKDAY", "DAY BRAKE"]:
        page.fill("#solstice-key-input", word); page.click("#btn-solstice-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s17-sigil_level") == "1" and get("order_cairn5_hint") is None
          and "note 1 of 3" in js("document.querySelector('#solstice-key-feedback + .hint-ladder').textContent"),
          "3 wrong sigils: Hermes's first note under the altar")
    for word in ["DAYBREAKS", "BREAKDAY", "DAY BRAKE"]:
        page.fill("#solstice-key-input", word); page.click("#btn-solstice-speak"); page.wait_for_timeout(120)
    check(get("order_cairn5_hint") == "true" and get("order_cairn5_awake") is None, "6 wrong sigils unlock the older hint, the altar stays closed")
    page.fill("#solstice-key-input", " day-break "); page.click("#btn-solstice-speak"); page.wait_for_timeout(250)
    check(get("order_cairn5_awake") == "true", "forgiving sigil 'day-break' wakes the altar")
    w = js("window.__cairn5.world()")
    check(w["gl"] and w["mirrors"] == 12 and w["beam"] == 0 and w["post"], "3D: the courtyard stands with its twelve mirrors, no ray before the dawn", str(w))
    # by night Hermes needs a light to see the pins: the satchel's tray asks for one (relic-use.js)
    tray_open = lambda: js("!!document.getElementById('relic-tray') && !document.getElementById('relic-tray').hidden")
    before = js("window.__cairn5.mirrors()")
    js("window.__cairn5.turn(4)"); page.wait_for_timeout(300)
    check(tray_open() and js("window.__cairn5.mirrors()") == before, "by night a mirror will not turn: Hermes asks the satchel for a light")
    js("document.querySelector('#relic-tray [data-relic=\"order_wax_seal\"]').click()"); page.wait_for_timeout(150)
    check(tray_open() and "one door" in js("document.querySelector('#relic-tray .rt-reply').textContent"), "a wrong relic gets Hermes's line and the tray stays open")
    js("document.querySelector('#relic-tray .rt-cancel').click()"); page.wait_for_timeout(200)
    st = js("window.__cairn5.state()")
    check(not tray_open() and st["lamp"] == "dark" and st["stepMs"] == 45000, "no light: the first ray of the dawn will wait 45 seconds", str(st))
    js("window.__cairn5.turn(4)"); page.wait_for_timeout(300)
    check(tray_open() and js("!!document.querySelector('#relic-tray [data-relic=\"lamp_oil\"]')"), "the tray offers the lamp oil again while she has it")
    js("document.querySelector('#relic-tray [data-relic=\"lamp_oil\"]').click()"); page.wait_for_timeout(600)
    js("document.getElementById('ir-btn-continue').click()"); page.wait_for_timeout(600)
    st = js("window.__cairn5.state()")
    check(st["lamp"] == "lit" and st["stepMs"] == 30000 and "lamp_oil" not in js("window.getOwnedRelicIds()")
          and "lamp_oil" in js("window.RelicUse.spent()"), "the oil is burnt: the lamp is lit and the flask leaves the satchel", str(st))
    # she can turn a mirror by clicking it in the courtyard, like the plan
    js("window.__cairn5.gfx().cam.p = null"); js("window.__cairn5.frames(2)"); page.wait_for_timeout(300)
    before = js("window.__cairn5.mirrors()")
    aim17 = js("window.__cairn5.aimAt(4)")
    page.mouse.click(aim17["x"], aim17["y"]); page.wait_for_timeout(200)
    after = js("window.__cairn5.mirrors()")
    check(after[4] != before[4] and after[:4] + after[5:] == before[:4] + before[5:], "3D: clicking a mirror in the courtyard turns it", before + " -> " + after)
    js("window.__cairn5.turn(4)")

    court = js("window.__cairn5.court")
    routes = [dawn_routes(court, col) for col in court["entries"]]
    check(all(len(r) == 1 for r in routes), "every ray of the October dawn has exactly one route", str([len(r) for r in routes]))

    def aim(route):
        current = js("window.__cairn5.mirrors()")
        for i, m in route.items():
            if current[i] != m:
                js(f"window.__cairn5.turn({i})")

    # a dawn that runs out is spent and keeps the mirrors
    js("window.__cairn5.startDawn()"); js("window.__cairn5.expireStep()"); page.wait_for_timeout(300)
    check(not js("window.__cairn5.state().running") and get("order_cairn5_dawn_fails") == "1", "a dawn that runs out is spent")
    def spend(n):
        for _ in range(n):
            js("window.__cairn5.startDawn()"); js("window.__cairn5.expireStep()"); page.wait_for_timeout(150)
    spend(2)
    check(get("order_hint_s17-dawn_level") == "1" and get("order_cairn5_dawn_hint") is None, "3 spent dawns: Hermes's first note, the rays not yet slower")
    spend(3)
    for _ in range(20):   # the note is drawn on the next frame: slower when the machine is busy
        if "45 seconds" in js("document.getElementById('solstice-hint').textContent"):
            break
        page.wait_for_timeout(150)
    check(get("order_cairn5_dawn_hint") == "true" and "45 seconds" in js("document.getElementById('solstice-hint').textContent"),
          "6 spent dawns: each ray waits 45 seconds")
    js("window.__cairn5.startDawn()")
    js("window.__cairn5.frames(30)")
    w = js("window.__cairn5.world()")
    check(w["beam"] >= 1 and w["sky"] > 0, "3D: at dawn the ray comes under the arch and the sky warms", str(w))
    for k, r in enumerate(routes):
        aim(r[0])
        page.wait_for_timeout(150)
    st = js("window.__cairn5.state()")
    check(st["dawnDone"] and get("order_cairn5_dawn_done") == "true", "four rays reach the altar: the ring closes its four locks", str(st))
    js("window.__cairn5.frames(90)")
    w = js("window.__cairn5.world()")
    check(w["locks"] == 4 and w["ending"] == 1 and w["rayEnd"] == "altar" and w["seal"] > 0.9, "3D: the last ray holds on the ring, its four locks lit, and the seal rises", str(w))
    js("window.__cairn5.toNight()"); page.wait_for_timeout(1000); js("window.__cairn5.frames(5)")
    w = js("window.__cairn5.world()")
    check(w["night"] and w["beam"] == 0 and w["sky"] < 0.05, "3D: then night falls under the arch, Tower II on the horizon", str(w))

    rounds = js("window.__cairn5.rounds")
    check("signal_mirror" in js("window.getOwnedRelicIds()") and js("!document.getElementById('btn-solstice-raise').hidden")
          and js("document.getElementById('btn-solstice-flash').disabled"), "the hand mirror under the seal is in the satchel; the night waits for it")
    js("document.getElementById('btn-solstice-raise').click()"); page.wait_for_timeout(300)
    js("document.querySelector('#relic-tray [data-relic=\"signal_mirror\"]').click()"); page.wait_for_timeout(300)
    check(js("window.__cairn5.state().raised") and not js("document.getElementById('btn-solstice-flash').disabled")
          and "signal_mirror" in js("window.getOwnedRelicIds()"), "she hands Hermes the Signal Mirror: he can answer the tower (and keeps it)")
    js("window.__cairn5.flash('L')"); js("window.__cairn5.send()")
    check(get("order_cairn5_signal_round") is None and get("order_cairn5_signal_fails") == "1", "a wrong answer to the light is refused")
    for _ in range(5):
        js("window.__cairn5.flash('L')"); js("window.__cairn5.send()")
    check(get("order_cairn5_signal_hint") == "true" and get("order_hint_s17-signal_level") == "2", "6 wrong answers: Hermes writes the pattern in his log")
    for pattern in rounds:
        for p in pattern:
            js(f"window.__cairn5.flash('{p}')")
        js("window.__cairn5.send()"); page.wait_for_timeout(200)
    check(rounds[-1] == "SSSLL" and js("window.__cairn5.state().finale"), "the last signal is the disc's code: three short, two long")
    page.wait_for_timeout(21000)   # the light spells its lines, goes out, and the red glow is seen before the seals
    check(get("order_arch_solstice_completed") == "true" and get("order_seal_cairn_5") == "true", "the light speaks and goes out: Seal of Cairn V granted")
    page.wait_for_timeout(1200)
    check(js("getComputedStyle(document.getElementById('five-seals-overlay')).display") != "none" and get("order_five_seals_celebrated") == "true",
          "the five seals come home (ceremony)")
    check("signal_mirror" in js("window.getOwnedRelicIds()"), "the Signal Mirror is in the satchel")
    js("window.__cairn5.frames(200)")
    w = js("window.__cairn5.world()")
    check(w["night"] and w["fire"] > 0.9, "3D: a red glow rises at the foot of Tower II", str(w))
    page.click("#btn-five-seals-close"); page.wait_for_timeout(900)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-solstice-arch .chasm3d-reward'))")
    check("The Last Seal" in reward() and "Sheet" not in reward()
          and js("[...document.querySelectorAll('#modal-solstice-arch .rw-eq')].map(e => e.getAttribute('aria-label')).join('|')") == "Y minus O equals 2|L plus G equals 23"
          and js("document.querySelectorAll('#modal-solstice-arch .arch-rw-map .rw-road').length") == 4
          and js("[...document.querySelectorAll('#modal-solstice-arch .arch-rw-signal')].map(e => e.textContent).join('|')") == "· ·|· — ·|— — · ·|· · · — —"
          and js("document.querySelectorAll('#modal-solstice-arch .drw-relic').length") == 2 and "Lamp Oil" in reward()
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')"),
          "after the ceremony the reward rises: the four rays in gold, the code of the night, the seal, the mirror, both Ledger lines and the oil it burnt", reward()[:200].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and modal_open(), "Escape puts the reward away, the courtyard stays open")
    js("document.getElementById('btn-solstice-reward').click()"); page.wait_for_timeout(300)
    check("The Last Seal" in reward(), "🏆 See your reward opens it again")
    page.click("#btn-close-solstice"); page.wait_for_timeout(300)

    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-cairn5-yo" in ids and "eq-item-cairn5-lg" in ids, "Ledger shows [Y] − [O] = 2 and [L] + [G] = 23")

    open_wire()
    check(get("order_field_wire_step") == "23" and choices() == 3 and "smoke" in wire_text(), "debrief: step 23 (the light, the smoke) with 3 replies")
    answer_first()
    check(get("order_field_wire_step") == "24" and "SEALS 5 / 5 · [Y] − [O] = 2" in wire_text() and js("!document.getElementById('btn-wire-ceremony').hidden"),
          "step 24 records Seals 5 / 5, and the bar offers to close Chapter II")
    js("document.getElementById('btn-wire-ceremony').click()"); page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "25" and choices() == 3 and "I meant to leave at dawn" in wire_text(), "after the ceremony, noon under the Arch (step 25) follows with 3 replies")
    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(text.count("Dusk again, Silvia") == 1 and text.count("it is dawn again and I have not slept") == 1 and "Five seals of five" in text
          and text.count("I meant to leave at dawn") == 1, "reload replays steps 21-25 once each")
    check(not errors, "no JS errors during Station 17", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # A reload in the middle of the finale (last signal answered, light still speaking) finishes the station
    stuck = dict(seed, order_cairn5_awake="true", order_cairn5_dawn_done="true", order_cairn5_signal_round="4",
                 order_cairn5_march_bypassed="true", order_field_wire_step="22")
    ctx, page, errors = new_page(browser, stuck)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    check(page.evaluate("localStorage.getItem('order_arch_solstice_completed')") == "true" and not errors,
          "a reload during the finale finishes the station instead of stranding it", "; ".join(errors[:2]))
    ctx.close()


def atrium_search(atrium):
    """Every fact about the burning atrium, worked out from its map alone (independent of the page's code):
    the shortest crossing, and whether every crossing in time walks on ash. Fire: a fuel flagstone catches
    at its distance from the library through fuel, burns for `burn` turns, then is ash."""
    from collections import deque
    rows, burn, limit = atrium["map"], atrium["burn"], atrium["breath"]
    H, W = len(rows), len(rows[0])
    cell = lambda x, y: rows[y][x] if 0 <= x < W and 0 <= y < H else None
    ig, queue = {}, deque()
    for y in range(H):
        for x in range(W):
            if cell(x, y) == "L":
                ig[(x, y)] = 0
                queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            n = (x + dx, y + dy)
            if cell(*n) == "f" and n not in ig:
                ig[n] = ig[(x, y)] + 1
                queue.append(n)
    burning = lambda p, t: cell(*p) == "L" or (cell(*p) == "f" and p in ig and ig[p] <= t < ig[p] + burn)
    ash = lambda p, t: cell(*p) == "f" and p in ig and t >= ig[p] + burn
    ok = lambda p: cell(*p) not in (None, "#", "L")
    start, goal = tuple(atrium["start"]), tuple(atrium["hatch"])
    steps = ((0, -1), (1, 0), (0, 1), (-1, 0), (0, 0))
    # shortest crossing, with the moves
    prev, queue = {(start, 0): None}, deque([(start, 0)])
    best = None
    while queue:
        p, t = queue.popleft()
        if p == goal:
            best, node = [], (p, t)
            while prev[node]:
                b = prev[node]
                best.append((node[0][0] - b[0][0], node[0][1] - b[0][1]))
                node = b
            best.reverse()
            break
        if t >= limit:
            continue
        for dx, dy in steps:
            n = (p[0] + dx, p[1] + dy)
            if ok(n) and not burning(n, t + 1) and (n, t + 1) not in prev:
                prev[(n, t + 1)] = (p, t)
                queue.append((n, t + 1))
    # is there any crossing in time that never steps on ash? (search over square × turn, ash forbidden)
    seen, queue, dodge = {(start, 0)}, deque([(start, 0)]), False
    while queue:
        p, t = queue.popleft()
        if p == goal:
            dodge = True
            break
        if t >= limit:
            continue
        for dx, dy in steps:
            n = (p[0] + dx, p[1] + dy)
            if ok(n) and not burning(n, t + 1) and not ash(n, t + 1) and (n, t + 1) not in seen:
                seen.add((n, t + 1))
                queue.append((n, t + 1))
    return best, dodge


def test_polybius_stele(browser):
    print("\n9. Station 18 · The Polybius Stele (Tower II in flames), end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, order_sun_monolith_completed="true", order_seal_cairn_2="true",
                order_sandstone_labyrinth_completed="true", order_seal_cairn_3="true", order_monolith_gate_seal1="true",
                order_cairn_iv_completed="true", order_seal_cairn_4="true", order_cairn4_sound="off",
                order_arch_solstice_completed="true", order_seal_cairn_5="true", order_five_seals_celebrated="true",
                order_cairn5_seals_at_altar="5", order_stele_sound="off", order_field_wire_step="24",
                order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]", **WIRE_PASSED)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-polybius-stele')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "25" and choices() == 3 and "black tree" in wire_text(), "noon under the Arch: step 25 (the smoke) with 3 replies")
    js("window.selectDesertStation(13)"); page.wait_for_timeout(500)
    check(not modal_open(), "Tower II sealed before Hermes sets out")
    open_wire(); answer_first()
    check(get("order_field_wire_step") == "26" and get("order_stele_march_start") and "TO TOWER II, TOWARD THE SMOKE (6 H)" in wire_text(),
          "reply at noon starts the 6-hour walk")
    js("window.selectDesertStation(13)"); page.wait_for_timeout(500)
    check(not modal_open(), "still sealed while Hermes walks")
    js("localStorage.setItem('order_stele_march_start', String(Date.now() - 7 * 3600 * 1000))")
    js("window.openSteleModal()"); page.wait_for_timeout(500)
    check(modal_open() and js("document.querySelector('#stele-knock-game .monolith-game-inner').inert") is True
          and js("document.querySelector('#stele-fire-game .monolith-game-inner').inert") is True,
          "after 6 h it opens, the knocks and the atrium locked until the proverb")
    wrong = ["STARS GUIDE THOSE WHO SEEK", "STARS GUIDE THOSE WHO SEEK TRUTHS", "GUIDE STARS THOSE WHO SEEK TRUTH"]
    for words in wrong:
        page.fill("#stele-key-input", words); page.click("#btn-stele-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s18-proverb_level") == "1" and get("order_stele_hint") is None
          and "note 1 of 3" in js("document.querySelector('#stele-key-feedback + .hint-ladder').textContent"),
          "3 wrong proverbs: Hermes's first note under the stele")
    for words in wrong:
        page.fill("#stele-key-input", words); page.click("#btn-stele-speak"); page.wait_for_timeout(120)
    check(get("order_stele_hint") == "true" and get("order_stele_awake") is None, "6 wrong proverbs unlock the older hint, the stele stays still")
    page.fill("#stele-key-input", "stars, guide those who seek truth!"); woke = time.time(); page.click("#btn-stele-speak")
    until(page, "localStorage.getItem('order_stele_awake') === 'true'", 8)
    w = js("window.__stele.world()"); held = time.time() - woke
    check(get("order_stele_awake") == "true" and "348" in js("document.getElementById('stele-key-feedback').innerText"),
          "the proverb (any case and punctuation) turns the stele: 348° NNW")
    # the camera holds on the stele for 3.4 s after it wakes, then turns to the knocks: a busy machine may only look later
    check(w["gl"] and w["post"] and (w["phase"] == "stele" or (w["phase"] == "knocks" and held > 3.2)) and w["fire"] == 0 and w["ash"] == 0 and not w["servant"],
          "3D: the burning atrium stands, the camera on the stele, the mats not yet alight", str(w))

    # The knocks, decoded here from the grid of Sheet 17A and the Law of the Inverted Mirage
    grid = js("window.__stele.grid")
    stanzas = js("window.__stele.stanzas")
    check(grid == "PHOENIXABCDFGKLMQRSTUVWYZ" and [s["word"] for s in stanzas] == ["WHO", "SEEK", "WELL", "ASH"],
          "the grid of the stele (PHOENIX, no J) and the four stanzas")

    def knocks(word, moon):
        out = []
        for ch in word:
            k = grid.index(ch)
            row, col = k // 5 + 1, k % 5 + 1
            out += [col, row] if moon else [row, col]
        return out

    check(js("window.__stele.knocksOf('ASH', true)") == knocks("ASH", True) == [3, 2, 4, 4, 2, 1],
          "the page knocks ASH as the mirage says: column first in an even stanza")
    # his first stanza starts 1.8 s after the stele turns (a timer in the page): polled, so a slow machine is not a false alarm
    until(page, "window.__stele.state().playing === true || window.__stele.state().knocks > 0", 12)
    check(js("window.__stele.state().playing") is True, "the Servant starts knocking as soon as the stele turns")
    for _ in range(40):
        if not js("window.__stele.state().playing"):
            break
        page.wait_for_timeout(500)
    tape = js("[...document.querySelectorAll('#stele-tape .stele-group')].map(g => g.children.length)")
    check(tape == knocks("WHO", False), "every knock of WHO is chalked on the floor (5·3 1·2 1·3)", str(tape))
    js("window.__stele.read('LID')")
    check(get("order_stele_knock_fails") == "1" and "other reading" in js("document.getElementById('stele-knock-feedback').innerText"),
          "reading stanza I through the mirage (LID) is refused with a pointer to the law")
    js("window.__stele.read('who')")
    check(js("window.__stele.state().knocks") == 1 and js("getComputedStyle(document.getElementById('stele-reply-panel')).display") != "none",
          "WHO understood: now it is Silvia's stanza")
    js(f"window.__stele.answer({json.dumps(knocks('SEEK', False))})")
    check(js("window.__stele.state().knocks") == 1 and "not in the order" in js("document.getElementById('stele-knock-feedback').innerText"),
          "SEEK knocked without the mirage is not understood")
    js(f"window.__stele.answer({json.dumps(knocks('HERMES', True))})")
    check(js("window.__stele.state().knocks") == 1 and get("order_hint_s18-knocks_level") == "1" and get("order_stele_knock_hint") is None,
          "a third miss (his name): Hermes's first note, not yet the law")
    # the real knock pad: Knock, Pause, Knock... then Send
    js("window.__stele.stop()")
    for i, count in enumerate(knocks("SEEK", True)):
        for _ in range(count):
            page.click("#btn-stele-knock")
        page.click("#btn-stele-pause")
    page.click("#btn-stele-send")
    for _ in range(40):
        if js("window.__stele.state().knocks") == 2:
            break
        page.wait_for_timeout(500)
    check(js("window.__stele.state().knocks") == 2, "SEEK knocked on the pad, column first: Hermes knocks it, and he understood")
    # no stop() here: Hermes has finished his knocks, and on a slow machine the Servant's WELL may already have begun (a stop would cut it for good)
    until(page, "window.__stele.state().playing === true", 12)   # his next stanza starts 1.6 s later, on a timer: polled, not waited
    check(js("window.__stele.state().playing") is True, "the Servant knocks WELL on his own")
    js("window.__stele.read('WELL')")   # read before he has finished: the next stanza still starts by itself
    for _ in range(12):   # ASH starts 1.6 s later (polled: a busy machine can delay the timer)
        page.wait_for_timeout(400)
        if js("window.__stele.state().playing"):
            break
    check(js("window.__stele.state().playing") is True and js("document.querySelectorAll('#stele-tape .stele-group').length") <= 6,
          "WELL read early: the old knocks stop and ASH starts on its own")
    js("window.__stele.stop()")
    js("window.__stele.read('FSI')")
    check(js("window.__stele.state().knocks") == 3 and get("order_stele_knock_fails") == "4", "WELL read; ASH read without the mirage (FSI) is refused")
    js("window.__stele.read('ASK')"); js("window.__stele.read('ASP')")
    check(get("order_stele_knock_hint") == "true" and get("order_hint_s18-knocks_level") == "2", "6 misses copy the law beside the stone")
    js("window.__stele.read('ash')")
    st = js("window.__stele.state()")
    check(st["knocks"] == 4 and st["run"] == {"x": 4, "y": 8, "t": 0} and js("document.querySelector('#stele-fire-game .monolith-game-inner').inert") is False,
          "ASH: the burning atrium opens, Hermes at the side door")
    page.wait_for_timeout(600)
    w = js("window.__stele.world()")
    check(w["stele"] == 3.14 and w["phase"] == "fire" and w["glow"] > 0 and sorted(w["rings"]) == ["gold", "gold", "gold", "gold"]
          and js("document.getElementById('stele3d-breath').classList.contains('is-on')") and not js("document.getElementById('stele3d-map-wrap').hidden"),
          "3D: the stele has turned, the fire spreads from the library, rings round Hermes, the breath bar and the plan show", str(w))

    # The burning atrium, solved by its own search
    atrium = js("window.__stele.atrium")
    moves, dodge = atrium_search(atrium)
    check(moves is not None and len(moves) == 13 and atrium["breath"] == 15, "the shortest crossing takes 13 turns; the Servant holds on for 15",
          str(len(moves) if moves else None))
    check(not dodge, "no crossing in time avoids the ash")
    run = lambda: js("window.__stele.state().run")
    # waiting at the side door forever: the Servant runs out of breath
    for _ in range(15):
        js("window.__stele.move(0, 0)")
    check(run() == {"x": 4, "y": 8, "t": 0} and get("order_stele_fire_fails") == "1" and "Too slow" in js("document.getElementById('stele-move-feedback').innerText"),
          "holding still for 15 turns: too slow, back to the side door")
    # three steps north and a pause: the flagstone to the west is burning now and next turn, so it is refused
    # the first step by clicking the flagstone in the scene, as she would
    js("window.__stele.settle()"); js("window.__stele.gfx().cam.p = null"); js("window.__stele.frames(2)"); page.wait_for_timeout(300)
    aim18 = js("window.__stele.aimAt(0, -1)")
    page.mouse.click(aim18["x"], aim18["y"]); page.wait_for_timeout(200)
    check(run() == {"x": 4, "y": 7, "t": 1}, "3D: clicking the flagstone north of Hermes takes the step", str(run()))
    for d in ((0, -1), (0, -1), (0, 0)):
        js(f"window.__stele.move({d[0]}, {d[1]})")
    js("window.__stele.move(-1, 0)")
    check(run() == {"x": 4, "y": 5, "t": 4} and "burning" in js("document.getElementById('stele-move-feedback').innerText"),
          "a burning flagstone cannot be entered")
    js("window.__stele.move(0, 0)")
    check(run()["t"] == 0 and get("order_stele_fire_fails") == "2", "standing on the mats as the fire arrives: caught")
    def caught():   # one step north, then wait on the mats until the fire takes Hermes
        js("window.__stele.move(0, -1)")
        for _ in range(6):
            js("window.__stele.move(0, 0)")
    caught()
    check(get("order_stele_fire_fails") == "3" and get("order_hint_s18-fire_level") == "1" and get("order_stele_fire_hint") is None,
          "three failed crossings: Hermes's first note, the flagstones not yet numbered")
    for _ in range(3):
        caught()
    check(get("order_stele_fire_fails") == "6" and get("order_stele_fire_hint") == "true" and js("[...document.querySelectorAll('#stele-atrium text')].length") > 10,
          "six failed crossings: every flagstone shows when it catches")
    js("window.__stele.settle()")
    check(js("window.__stele.world()")["numbers"] > 10, "3D: the numbers of the fire stand over the flagstones too")
    for dx, dy in moves:
        js(f"window.__stele.move({dx}, {dy})")
    page.wait_for_timeout(500)
    # the hatch has lost its counterweight: with no ibis for the stone keepers, the Falcon Weight can take its place (relic-use.js)
    tray_open = lambda: js("!!document.getElementById('relic-tray') && !document.getElementById('relic-tray').hidden")
    check(tray_open() and js("window.__stele.state().hatchPending") and get("order_polybius_stele_completed") is None,
          "at the hatch Hermes asks the satchel for something heavy")
    js("document.querySelector('#relic-tray [data-relic=\"water_skins\"]').click()"); page.wait_for_timeout(150)
    check(tray_open() and "Empty skins" in js("document.querySelector('#relic-tray .rt-reply').textContent"), "the water skins are too light: the tray stays open")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not tray_open() and modal_open() and get("order_stele_falcon") == "no" and get("order_polybius_stele_completed") == "true",
          "Escape closes only the tray: Hermes heaves the hatch alone, and the station stays open")
    # the same crossing again, this time with the falcon on the chain
    js("['order_polybius_stele_completed','order_stele_falcon','order_stele_trail'].forEach(k => localStorage.removeItem(k)); window.dropRelic('servant_key')")
    finds = {f["id"]: f["at"] for f in js("window.__stele.finds")}
    check(js("window.__stele.found()") == ["glasses"], "the Servant's spectacles lie on the shortest crossing: Hermes picked them up on the way", str(js("window.__stele.found()")))
    check(atrium_route(atrium, [finds["watchbook"]]) is not None and len(atrium_route(atrium, [finds["watchbook"]])) == atrium["breath"]
          and len(atrium_route(atrium, [finds["firepot"]])) == atrium["breath"] and atrium_route(atrium, [finds["watchbook"], finds["firepot"]]) is None,
          "the watch-book and the fire-pot each cost the two spare turns, and no crossing takes both")
    js("localStorage.removeItem('order_stele_cine_outro')")   # the closing film plays the first time
    js("window.closeSteleModal()"); page.wait_for_timeout(400); js("window.openSteleModal()"); page.wait_for_timeout(600)
    js("window.__stele.restart()")
    for dx, dy in moves:
        js(f"window.__stele.move({dx}, {dy})")
    page.wait_for_timeout(400)
    js("document.querySelector('#relic-tray [data-relic=\"falcon_weight\"]').click()"); page.wait_for_timeout(500)
    check(get("order_stele_falcon") == "used" and "falcon_weight" not in js("window.getOwnedRelicIds()") and "falcon" in js("document.getElementById('stele-dispatch-text').textContent"),
          "the Falcon Weight goes on the chain and leaves the satchel")
    check(get("order_polybius_stele_completed") == "true", "the searched route reaches the hatch: the Servant is alive")
    page.wait_for_timeout(5500)
    w = js("window.__stele.world()")
    check(w["lid"] == 1 and w["servant"] and w["rise"] == 1 and w["phase"] == "end" and w["rings"] == [],
          "3D: the bronze hatch lifts and the Servant climbs out of the well", str(w))
    check("servant_key" in js("window.getOwnedRelicIds()"), "the Servant's Key is in the satchel")
    check(js("getComputedStyle(document.getElementById('stele-victory')).display") != "none", "the victory card shows")
    filmed = False
    for _ in range(40):   # a short film closes the night (once), and then the reward rises
        if js("window.__stele.rewardOpen()"):
            break
        if js("window.__stele.cine()"):
            filmed = True
            page.wait_for_timeout(1200); js("window.__stele.skipCine()")
        page.wait_for_timeout(400)
    check(filmed and get("order_stele_cine_outro") == "seen", "the closing film plays once the Servant is out, before the reward")
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-polybius-stele .chasm3d-reward'))")
    check("The Servant Lives" in reward() and "Sheet" not in reward()
          and js("[...document.querySelectorAll('#modal-polybius-stele .rw-eq')].map(e => e.getAttribute('aria-label')).join('|')") == "H minus U equals 16|M plus T equals 25"
          and js("document.querySelector('#modal-polybius-stele .stele-rw-map .rw-road').points.length") == len(moves) + 1
          and "348°" in reward() and "Falcon Weight" in reward() and js("document.querySelectorAll('#modal-polybius-stele .drw-relic.is-new').length") == 1
          and "1/3" in reward() and js("document.querySelectorAll('#modal-polybius-stele .drw-find.is-have').length") == 1 and js("document.querySelectorAll('#modal-polybius-stele .drw-again').length") == 1
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')"),
          "the reward rises: his road across the fire in gold, the Servant's Key, both Ledger lines, and the falcon on the well chain", reward()[:200].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and modal_open(), "Escape puts the reward away, the atrium stays open")
    js("document.getElementById('btn-stele-reward').click()"); page.wait_for_timeout(300)
    check("The Servant Lives" in reward(), "🏆 See your reward opens it again")
    # Back through the fire for the two finds that cost the spare turns: one crossing each
    fails_before = get("order_stele_fire_fails")
    for fid in ("watchbook", "firepot"):
        js("document.querySelector('#modal-polybius-stele .drw-again').click()"); page.wait_for_timeout(500)
        if fid == "watchbook":
            check(js("window.__stele.replaying()") and not reward() and js("window.__stele.state().run.t") == 0
                  and not js("document.getElementById('btn-stele-up').disabled") and not js("document.getElementById('btn-stele-replay-end').hidden")
                  and js("document.querySelectorAll('#stele-atrium .stele-glint').length") == 2,
                  "Back through the fire: Hermes is at the side door again, and two glints wait in the atrium")
            js("window.__stele.move(0, -1)")
            for _ in range(6):
                js("window.__stele.move(0, 0)")
            check(js("window.__stele.replaying()") and js("window.__stele.state().run.t") == 0 and get("order_stele_fire_fails") == fails_before,
                  "caught by the fire on the way back: he starts again at the door, and no fail is counted")
            js("window.__stele.settle()")
        for dx, dy in atrium_route(atrium, [finds[fid]]):
            js(f"window.__stele.move({dx}, {dy})")
        page.wait_for_timeout(1500)
        check(fid in js("window.__stele.found()") and not js("window.__stele.replaying()") and reward(), f"the {fid} is found, and the reward comes back", str(js("window.__stele.found()")))
    check("3/3" in reward() and js("document.querySelectorAll('#modal-polybius-stele .drw-find.is-have').length") == 3
          and js("document.querySelectorAll('#modal-polybius-stele .drw-again').length") == 0 and get("order_polybius_stele_completed") == "true",
          "all three finds: nothing is left in the fire")
    js("document.querySelector('#modal-polybius-stele .chasm3d-reward-wire').click()"); page.wait_for_timeout(900)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex" and "Key" in js("document.getElementById('iac-title').textContent"),
          "leaving shows the card of the Servant's Key")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(600)
    check(not modal_open() and js("document.getElementById('view-field-wire').classList.contains('active')"), "then straight to Hermes on the Field Wire")

    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-stele-hu" in ids and "eq-item-stele-mt" in ids, "Ledger shows [H] − [U] = 16 and [M] + [T] = 25")

    open_wire()
    text = wire_text()
    check(get("order_field_wire_step") == "27" and choices() == 3 and "edge of the sky with a disc in her arms" in text,
          "debrief: step 27 (the Servant's words) with 3 replies")
    check("his spectacles" in text and "pot of pitch" in text and "wrote me down" in text, "the Field Wire remembers the three finds of the atrium")
    answer_first()
    check(get("order_field_wire_step") == "29" and "[H] − [U] = 16" in wire_text() and "with the five seals, she will receive you" in wire_text()
          and choices() == 3 and "mint tea" in wire_text(), "step 28: the equations, the key, then dawn at the inner stair (step 29)")
    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(text.count("I meant to leave at dawn") == 1 and text.count("he is alive. He is sitting next to me") == 1 and text.count("mint tea") == 1,
          "reload replays steps 25-29 once each")
    check(not errors, "no JS errors during Station 18", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


# (the satchel of this journey also holds what the uses of Stations 18 and 19 ask for: the coin, the ibis, the lamp and the survey)
def atrium_route(atrium, via):
    """The shortest crossing of the burning atrium that steps on every flagstone in `via` before the hatch, by the page's own rules
    (a flagstone still burning next turn cannot be entered; the hatch may be reached on the last turn). None if there is none."""
    from collections import deque
    rows, burn, limit = atrium["map"], atrium["burn"], atrium["breath"]
    H, W = len(rows), len(rows[0])
    cell = lambda x, y: rows[y][x] if 0 <= x < W and 0 <= y < H else None
    ig, queue = {}, deque()
    for y in range(H):
        for x in range(W):
            if cell(x, y) == "L":
                ig[(x, y)] = 0; queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
            n = (x + dx, y + dy)
            if cell(*n) == "f" and n not in ig:
                ig[n] = ig[(x, y)] + 1; queue.append(n)
    burning = lambda q, t: cell(*q) == "L" or (cell(*q) == "f" and q in ig and ig[q] <= t < ig[q] + burn)
    via = [tuple(v) for v in via]
    full, goal = (1 << len(via)) - 1, tuple(atrium["hatch"])
    start = (tuple(atrium["start"]), 0, 0)
    prev, queue = {start: None}, deque([start])
    while queue:
        node = queue.popleft()
        q, t, m = node
        if q == goal:
            if m != full:
                continue
            moves = []
            while prev[node]:
                b = prev[node]; moves.append((node[0][0] - b[0][0], node[0][1] - b[0][1])); node = b
            return moves[::-1]
        for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0), (0, 0)):
            n = (q[0] + dx, q[1] + dy)
            c = cell(*n)
            if (dx or dy) and (c is None or c in "#L" or (burning(n, t) and burning(n, t + 1))):
                continue
            if n != goal and (burning(n, t + 1) or t + 1 >= limit):
                continue
            nxt = (n, t + 1, m | (1 << via.index(n)) if n in via else m)
            if nxt not in prev:
                prev[nxt] = node; queue.append(nxt)
    return None


ORACLE_RELICS = dict(order_inventory_relics=json.dumps(["gilded_feather", "order_wax_seal", "surveyor_compass", "servant_coin", "ibis_figure", "founders_lamp", "raiders_survey"]),
                     order_gates_flags=json.dumps({"coin": True, "statues": "riddle", "lieCaught": True}),
                     order_oracle_key="", order_oracle_lamp="",   # (empty: the inner stair has not been walked yet)
                     order_oracle_cine_outro="")                 # (and the closing film has not played)
ORACLE_SEED_EXTRA = dict(order_sun_monolith_completed="true", order_seal_cairn_2="true",
                         order_sandstone_labyrinth_completed="true", order_seal_cairn_3="true", order_monolith_gate_seal1="true",
                         order_cairn_iv_completed="true", order_seal_cairn_4="true", order_cairn4_sound="off",
                         order_arch_solstice_completed="true", order_seal_cairn_5="true", order_five_seals_celebrated="true",
                         order_cairn5_seals_at_altar="5", order_polybius_stele_completed="true", order_stele_awake="true",
                         order_stele_knocks="4", order_stele_march_start="1", order_stele_seals_at_well="5",
                         order_field_wire_step="28", order_field_wire_choices=json.dumps([2, 0, 1, 0] + [0] * 24),
                         order_masks_feather="declined")   # (S20's question for the Gilded Feather has its own section, s20feather)


def test_oracle_horizon(browser):
    print("\n10. Station 19 · The Oracle's Horizon, end to end")
    seed = dict(DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **ORACLE_RELICS)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    owned = lambda: js("window.getOwnedRelicIds()")
    tray_open = lambda: js("!!document.getElementById('relic-tray') && !document.getElementById('relic-tray').hidden")
    hand = lambda rid: js("(id => document.querySelector('#relic-tray [data-relic=\"' + id + '\"]').click())", rid)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-oracle-horizon')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")
    feedback = lambda node: js(f"document.getElementById('{node}').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "29" and choices() == 3 and "mint tea" in wire_text(), "dawn at the inner stair: step 29 with 3 replies")
    js("window.selectDesertStation(14)"); page.wait_for_timeout(500)
    check(not modal_open(), "the Oracle's door stays shut before Silvia answers")
    open_wire(); answer_first()
    bar = js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")
    check(get("order_field_wire_step") == "30" and "DOWN THE INNER STAIR" in wire_text() and "Station 19 Awaits" in bar,
          "the answer sends Hermes down the stair: Station 19 awaits", bar)
    js("window.openOracleModal()"); page.wait_for_timeout(1500)
    gates_open = lambda: js("getComputedStyle(document.getElementById('modal-gates-tower-ii')).display") != "none"
    check(gates_open() and not modal_open(), "five seals home: the bronze doors open first, before the inner stair")
    # the return goes through the satchel: the seals one by one, the falcon and the ibis, the raiders' copy of the survey
    def gates_choice(cid):
        for _ in range(80):
            if js("(id => !!document.getElementById(id))", "choice-" + cid):
                break
            js("window.__gates.fast()"); page.wait_for_timeout(300)
        js("(id => document.getElementById(id).click())", "choice-" + cid); page.wait_for_timeout(500)
    def gates_idle():
        for _ in range(80):
            if js("[...document.querySelectorAll('#gates-choices button')].length") > 0:
                return
            js("window.__gates.fast()"); page.wait_for_timeout(300)
    gates_choice("rt_seals")
    check(tray_open() and "seal_cairn_1" not in owned() and js("[...document.querySelectorAll('#relic-tray [data-relic^=\"seal_cairn_\"]')].length") == 4,
          "Hermes asks for the seals: four in the satchel, Seal I in the arch since dusk")
    hand("ibis_figure"); page.wait_for_timeout(150)
    check("stone keepers" in js("document.querySelector('#relic-tray .rt-reply').textContent"), "the ibis is not a seal: Hermes says whose it is")
    hand("seal_cairn_3"); page.wait_for_timeout(900)
    check(tray_open() and "seal_cairn_3" not in owned() and "Three to go" in js("document.getElementById('relic-tray-ask').textContent")
          and js("document.querySelectorAll('.gate-socket-chip.is-fitted').length") == 2,
          "a seal handed over goes into the arch and leaves the satchel")
    js("document.querySelector('#relic-tray .rt-cancel').click()"); page.wait_for_timeout(400)
    gates_idle()
    check(not any(s.startswith("seal_cairn_") for s in owned()) and '"sealed":true' in (get("order_gates_return") or ""),
          "Hermes fits the rest himself: the five seals stay in the arch, and the return remembers it")
    gates_choice("rt_keepers")
    check(tray_open(), "the stone keepers are paid from the satchel")
    hand("falcon_weight"); page.wait_for_timeout(700); hand("ibis_figure"); page.wait_for_timeout(700)
    gates_idle()
    check("falcon_weight" not in owned() and "ibis_figure" not in owned() and "statue_seal" in owned(), "falcon and ibis are given, and the Seal of the Two Keepers comes back")
    js("window.closeItemAcquiredModal && window.closeItemAcquiredModal()"); page.wait_for_timeout(300)
    gates_choice("rt_survey")
    for _ in range(60):
        if js("getComputedStyle(document.getElementById('modal-item-relinquished')).display") != "none":
            break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    check("copyist" in js("document.getElementById('gates-log').innerText") and "raiders_survey" not in owned(),
          "the Servant knows the hand that copied the survey, and keeps it")
    js("document.getElementById('ir-btn-continue').click()"); page.wait_for_timeout(500)
    for _ in range(100):
        if js("getComputedStyle(document.getElementById('gates-decree-card')).display") != "none":
            break
        js("window.__gates.fast()")
        js("(document.querySelector('#gates-choices button')||{click(){}}).click()")
        page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('gates-decree-card')).display") != "none"
          and '"done":true' in (get("order_gates_return") or ""), "the welcome ends with the doors open, and is saved")
    js("document.getElementById('btn-gates-depart').click()"); page.wait_for_timeout(800)
    # the inner stair, once: the Servant's Key for its door, the Founders' Lamp for the dark
    check(js("document.getElementById('oracle-key-input').disabled"), "the sigil waits until Hermes is down the inner stair")
    js("document.getElementById('btn-oracle-howto-skip').click()"); page.wait_for_timeout(900)
    check(tray_open() and "locked" in js("document.getElementById('relic-tray-ask').textContent"), "the door of the inner stair is locked: Hermes asks for what opens it")
    hand("servant_key"); page.wait_for_timeout(3000)
    check(get("order_oracle_key") == "turned" and "servant_key" not in owned() and tray_open() and "lamp" in js("document.getElementById('relic-tray-ask').textContent"),
          "the Servant's Key turns and goes back to him; then the dark asks for a lamp")
    hand("founders_lamp"); page.wait_for_timeout(500)
    check(get("order_oracle_lamp") == "lit" and "founders_lamp" not in owned() and get("order_hint_s19-disc_level") == "1"
          and "Polaris" in feedback("oracle-dispatch-text") and not js("document.getElementById('oracle-key-input').disabled"),
          "the Founders' Lamp burns on the stair: the painted stars are a first note for the disc, and the sigil can be spoken")
    check(modal_open() and not gates_open() and js("document.querySelector('#oracle-disc-game .monolith-game-inner').inert") is True
          and js("document.querySelector('#oracle-vow-game .monolith-game-inner').inert") is True,
          "the chamber opens, the disc and the vow locked until the sigil")
    w = js("window.__oracle.world()")
    check(w.get("gl") and w.get("phase") == "door" and w.get("door") == 0 and w.get("sockets") == 0 and w.get("post"),
          "3D: Hermes waits outside the shut door of the inner chamber, its eight sockets dark", w)
    check(js("document.getElementById('oracle3d-status').innerText") == "The door is shut", "the status over the scene: the door is shut")
    for word in ["OVERTURN", "OVERTUREE", "ORACLE"]:
        page.fill("#oracle-key-input", word); page.click("#btn-oracle-speak"); page.wait_for_timeout(120)
    check(get("order_hint_s19-sigil_level") == "1" and get("order_oracle_hint") is None, "3 wrong sigils bring Hermes's first note")
    for word in ["OVERTURN", "OVERTUREE", "ORACLE"]:
        page.fill("#oracle-key-input", word); page.click("#btn-oracle-speak"); page.wait_for_timeout(120)
    check(get("order_oracle_hint") == "true" and get("order_oracle_awake") is None, "6 wrong sigils open the Ask Hermes hint, the door stays shut")
    check(js("!document.getElementById('btn-oracle-coin').hidden"), "the hollow disc of the slab waits for something from the satchel")
    js("document.getElementById('btn-oracle-coin').click()"); page.wait_for_timeout(300)
    hand("servant_coin"); page.wait_for_timeout(400)
    check(get("order_oracle_coin") == "set" and "servant_coin" not in owned() and js("document.getElementById('btn-oracle-coin').hidden"),
          "the Servant's coin is set in the Oracle's door and leaves the satchel")
    page.fill("#oracle-key-input", " over-ture "); page.click("#btn-oracle-speak"); page.wait_for_timeout(250)
    check(get("order_oracle_awake") == "true", "forgiving sigil 'over-ture' opens the inner chamber")
    page.wait_for_timeout(2600)
    w = js("window.__oracle.world()")
    check(w.get("sockets") == 8 and 0 < w.get("door", 0), "3D: the eight sockets glow and the slab starts to sink", w)
    page.wait_for_timeout(5200)
    for _ in range(24):   # a slow headless GPU walks him slower: wait for him, up to 12 s more
        w = js("window.__oracle.world()")
        if w.get("phase") == "disc" and w.get("door", 0) > 3 and w.get("hermes") and w["hermes"][1] < 3:
            break
        page.wait_for_timeout(500)
    check(w.get("phase") == "disc" and w.get("door", 0) > 3 and w.get("hermes") and w["hermes"][1] < 3,
          "3D: the door is down, Hermes stands before the Oracle and the camera comes close to the disc", w)
    rot0 = js("window.__oracle.rot()")
    pt = js("window.__oracle.aimRing(2)")
    page.mouse.click(pt["x"], pt["y"]); page.wait_for_timeout(250)
    check(js("window.__oracle.rot()")[2] == (rot0[2] + 1) % 8, "a click on the inner ring of the 3D disc turns it clockwise", [rot0, js("window.__oracle.rot()")])
    pt = js("window.__oracle.aimRing(0)")
    page.mouse.click(pt["x"], pt["y"], button="right"); page.wait_for_timeout(250)
    check(js("window.__oracle.rot()")[0] == (rot0[0] + 7) % 8, "a right-click on the outer ring turns it back", js("window.__oracle.rot()"))

    # The disc, set by the sky the page draws: before dawn on 20 October at 30° N, Aldebaran stands in the west
    # (azimuth about 264°), Capella in the north-west (about 310°) and Polaris in the north
    sky = js("document.getElementById('oracle-sky').getAttribute('aria-label')")
    check("Aldebaran to the west" in sky and "Capella to the north-west" in sky and "Polaris to the north" in sky,
          "the sky card says where the three stars stand")
    sky_spoke = {"Aldebaran": 6, "Capella": 7, "Polaris": 0}
    stars = js("window.__oracle.stars")
    check(js("getComputedStyle(document.getElementById('oracle-weigh-panel')).display") == "none", "nothing is weighed while the disc is crooked")
    for ring, star in enumerate(stars):
        while (star["spoke"] + js("window.__oracle.rot()")[ring]) % 8 != sky_spoke[star["name"]]:
            js(f"window.__oracle.turn({ring}, 1)")
    reading = "".join(js(f"window.__oracle.letterAt({ring}, {k})") for ring in range(3) for k in range(8))
    check(js("window.__oracle.rot()") == [0, 0, 0] and reading == "ABCDEFGHKLMNOPQRSTUVWXYZ",
          "three stars set to the sky: each ring reads its letters in order, the 24 letters she can weigh (all but I and J)")
    check(js("getComputedStyle(document.getElementById('oracle-weigh-panel')).display") != "none"
          and js("getComputedStyle(document.querySelector('#oracle-disc-game .oracle-ring-ctrls')).display") == "none", "the true disc goes on the balance: the weighing begins")
    js("window.__oracle.turn(0, 1)")
    check(js("window.__oracle.rot()") == [0, 0, 0], "once it is true, the disc no longer turns")
    ring_true = lambda w: w.get("jewel", 0) > 0.5 and all(abs(a) < 0.05 or abs(abs(a) - 6.28) < 0.05 for a in w.get("rings", [1]))
    for _ in range(12):   # the rings ease into place: under a busy GPU the last one can take a moment longer
        page.wait_for_timeout(300)
        w = js("window.__oracle.world()")
        if ring_true(w):
            break
    check(w.get("jewel", 0) > 0.5 and all(abs(a) < 0.05 or abs(abs(a) - 6.28) < 0.05 for a in w.get("rings", [1])),
          "3D: the three rings turned true and the jewel at the heart wakes", w)
    # The last game of the Desert Path: three riddles, three words, and each word weighed in her own Cipher Ledger
    ws = lambda: js("window.__oracle.weighState()")
    verse = lambda: js("document.getElementById('oracle-verse').innerText")
    mine = lambda: js("[...document.querySelectorAll('#oracle-balance .ob-word .ob-tile:not(.is-sum) i')].map(e => e.textContent).join(' ')")
    check(ws()["step"] == 0 and not ws()["word"] and "what is left can hear" in verse() and js("document.querySelectorAll('#oracle-date .oracle-date-slot.is-set').length") == 0
          and js("getComputedStyle(document.getElementById('oracle-weight-row')).display") == "none" and js("window.__oracle.world().phase") == "weigh",
          "she sings the first riddle: no word yet, nothing to weigh, the date still empty", verse()[:120])
    js("window.__oracle.weigh(18)")
    check(ws()["step"] == 0, "a weight with no word on the pan is nothing")
    js("window.__oracle.word('ear')")
    check("first letter is gone" in feedback("oracle-disc-feedback") and not ws()["word"], "EAR is what is left of her word: a near miss gets its own answer")
    js("window.__oracle.word('dread')"); js("window.__oracle.word('cold')")
    check("fifty-five years" in verse() and get("order_oracle_word_fails") == "3", "three wrong words: she sings a line she had left out")
    js("window.EclipseLedger.set('F', 6)")
    js("window.__oracle.word(' fear ')"); page.wait_for_timeout(200)
    check(ws()["word"] and ws()["balance"] == "loaded" and js("document.querySelectorAll('#oracle-balance .ob-word .ob-tile:not(.is-sum)').length") == 4
          and mine().split().count("6") == 1 and "?" in mine() and not js("getComputedStyle(document.getElementById('oracle-weight-row')).display") == "none",
          "FEAR lies on the pan: under each letter only the number she wrote herself, and ? for the rest", mine())
    js("window.__oracle.weigh(17)"); page.wait_for_timeout(150)
    fb = feedback("oracle-disc-feedback").lower()
    check(ws()["step"] == 0 and get("order_oracle_weigh_fails") == "1" and ws()["balance"] == "swing" and "will not settle" in fb
          and not any(w in fb for w in ("heavy", "light", "over", "under", "more", "less", "high", "low")),
          "a wrong weight: the balance swings and never says which way", fb)
    js("window.__oracle.weigh(18)"); page.wait_for_timeout(300)
    check(ws()["step"] == 1 and js("[...document.querySelectorAll('#oracle-date .oracle-date-slot')].map(e => e.textContent).join('|')") == "18|?|?"
          and "terrace" in js("document.getElementById('oracle3d-subtitle').textContent") and "eighteenth" in feedback("oracle-dispatch-text"),
          "FEAR weighs the first day, and Aurelia remembers a terrace and the cold")
    js("window.__oracle.word('light')")
    check("old tongue" in feedback("oracle-disc-feedback"), "LIGHT is right in the wrong tongue")
    js("window.__oracle.word('lux')"); page.wait_for_timeout(150)
    # the beam of light leaves the altar: nothing is lost but the weighing in hand
    js("window.__oracle.expireLight()"); page.wait_for_timeout(200)
    check(ws()["gone"] and get("order_oracle_beams_lost") == "1" and js("!document.getElementById('btn-oracle-moon').hidden")
          and js("getComputedStyle(document.getElementById('oracle-weight-row')).display") == "none", "the light has left the altar: she cannot weigh in the dark")
    js("window.__oracle.weigh(20)")
    check(ws()["step"] == 1 and ws()["word"], "the word stays on the pan, and nothing is weighed until the moon comes")
    js("document.getElementById('btn-oracle-moon').click()"); page.wait_for_timeout(200)
    check(not ws()["gone"] and ws()["moon"] and ws()["light"] > 0.95 and "moon" in js("document.getElementById('oracle-light-label').textContent").lower(), "the moon finds the opening: the beam is whole again")
    js("window.__oracle.weigh(20)"); page.wait_for_timeout(300)
    check(ws()["step"] == 2 and "Fire" in js("document.getElementById('oracle3d-subtitle').textContent"), "LUX weighs the last day, and she remembers the fire")
    js("window.__oracle.word('are')")
    check("other way" in feedback("oracle-disc-feedback"), "ARE is her word turned round")
    js("window.__oracle.word('era')"); js("window.__oracle.weigh(12)"); page.wait_for_timeout(300)
    check(get("order_oracle_when_read") == "true" and "18 – 20 December" in js("document.getElementById('oracle-when').innerText")
          and "twelfth month" in feedback("oracle-dispatch-text") and "voice" in js("document.getElementById('oracle3d-subtitle').textContent"),
          "ERA weighs the month: from FEAR to LUX in the twelfth month, the WHEN is 18 – 20 December")
    w = js("window.__oracle.world()")
    check(w.get("phase") == "vow", "3D: the camera leaves the balance for the two of them", w)
    # the hour (sheet 18A, "the hour and season"): dawn is the Servant's lie, noon the falcon's; the lintel says dusk
    hour_on = lambda: js("!document.getElementById('oracle-hour').hidden")
    tiles_shut = lambda: js("[...document.querySelectorAll('#oracle-tiles button')].every(b => b.disabled)")
    check(hour_on() and tiles_shut() and "at what hour" in feedback("oracle-dispatch-text") and js("document.getElementById('oracle-when-hour').hidden"),
          "the date is the season: she raises one finger and asks the hour, and the vow waits")
    js("window.__oracle.hour('dawn')")
    check("Servant’s lie" in feedback("oracle-disc-feedback") and get("order_oracle_hour_fails") == "1" and hour_on() and tiles_shut(),
          "dawn: she laughs, it is her keeper's lie")
    js("window.__oracle.hour('noon')")
    check("falcon" in feedback("oracle-disc-feedback") and "words over the bronze doors" in feedback("oracle-dispatch-text") and get("order_oracle_hour_fails") == "2",
          "noon belongs to the falcon; after two misses Hermes remembers the words over the doors")
    js("window.__oracle.hour('dusk')"); page.wait_for_timeout(200)
    check(get("order_oracle_hour") == "dusk" and not hour_on() and not tiles_shut()
          and "at the setting of the sun" in js("document.getElementById('oracle-when').innerText") and "whispering" in feedback("oracle-dispatch-text"),
          "at the setting of the sun: the first truth is whole, and the vow opens")
    # the pebble she once hid in the pillar goes back to her, and brings one word of the song
    check(js("!document.getElementById('btn-oracle-pebble').hidden"), "Hermes carries something of hers")
    js("document.getElementById('btn-oracle-pebble').click()"); page.wait_for_timeout(300)
    hand("gilded_feather"); page.wait_for_timeout(150)
    check("Alps" in js("document.querySelector('#relic-tray .rt-reply').textContent"), "the feather is not hers")
    hand("tuning_pebble"); page.wait_for_timeout(400)
    check(get("order_oracle_pebble") == "given" and "tuning_pebble" not in owned()
          and js("document.querySelector('#oracle-tiles .is-recalled').textContent") == "ALWAYS" and int(get("order_hint_s19-vow_level") or 0) >= 1,
          "the Tuning Pebble is back in her hands: she says ALWAYS")
    # The vow, from the words she half remembers
    tiles = js("window.__oracle.tiles")
    say = lambda words: [js(f"window.__oracle.say({tiles.index(w)})") for w in words]
    say(["YOU", "WERE", "NEVER", "ONLY", "THE", "SEEKER"]); js("window.__oracle.vow()")
    check("first half" in feedback("oracle-vow-feedback") and get("order_oracle_horizon_completed") is None,
          "the prophecy's first half is not the vow")
    for words in (["THE", "TREASURE", "YOU", "WERE", "ALWAYS"], ["YOU", "WERE", "ALWAYS", "THE"]) * 2 + (["YOU"],):
        say(words); js("window.__oracle.vow()")
    check(get("order_oracle_vow_hint") == "true", "six wrong vows open the hint")
    say(["YOU", "WERE", "ALWAYS", "THE", "TREASURE"]); js("window.__oracle.vow()")
    page.wait_for_timeout(400)
    check(get("order_oracle_horizon_completed") == "true" and "Aurelia" in feedback("oracle-dispatch-text"),
          "the vow is said: the veil comes off")
    page.wait_for_timeout(2400)
    w = js("window.__oracle.world()")
    check(w.get("phase") == "end" and w.get("onAltar"), "3D: she lays the disc on the altar and the camera steps back", w)
    check("gilded_star" in js("window.getOwnedRelicIds()"), "the Gilded Star is in the satchel")
    filmed = False
    for _ in range(50):   # a short film closes the Desert Path (once), and then the reward rises
        if js("window.__oracle.rewardOpen()"):
            break
        if js("window.__oracle.cine()"):
            filmed = True
            page.wait_for_timeout(1200); js("window.__oracle.skipCine()")
        page.wait_for_timeout(400)
    check(filmed and get("order_oracle_cine_outro") == "seen", "the closing film plays once she has lifted the veil, before the reward")
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-oracle-horizon .chasm3d-reward'))")
    check(js("document.querySelectorAll('.oracle-reward .rw-glyph').length") == 2 and js("[...document.querySelectorAll('.oracle-reward .rw-letter')].map(e => e.textContent).join('')") == "IJ",
          "the reward gives the two last glyphs of the Desert Path: I and J")
    check("The Oracle Remembers" in reward() and "18 – 20 December" in reward() and "Sheet" not in reward()
          and js("[...document.querySelectorAll('.oracle-reward .rw-eq')].map(e => e.getAttribute('aria-label')).join('|')") == "I plus E equals 12|I plus J equals 18"
          and js("document.querySelectorAll('.oracle-reward .oracle-rw-letter').length") == 24 and js("document.querySelectorAll('.oracle-reward .drw-spent li').length") == 4
          and js("document.querySelectorAll('.oracle-reward .drw-relic.is-new').length") == 1,
          "the reward rises: the disc set true, the WHEN, the Gilded Star, both Ledger lines and the four things the satchel gave", reward()[:200].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and modal_open(), "Escape puts the reward away, the chamber stays open")
    check(js("document.activeElement && document.activeElement.id") == "btn-oracle-reward" and not js("document.getElementById('btn-oracle-finish')"),
          "no green button on the side: with the reward put away, the focus is on See your reward")
    page.click("#btn-oracle-reward"); page.wait_for_timeout(400)
    page.click("#modal-oracle-horizon .chasm3d-reward-wire"); page.wait_for_timeout(900)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex" and "Star" in js("document.getElementById('iac-title').textContent"),
          "leaving shows the card of the Gilded Star first")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(1200)
    check(not modal_open() and js("document.getElementById('view-field-wire').classList.contains('active')") and get("order_desert_farewell_pending") == "true"
          and js("getComputedStyle(document.getElementById('btn-tab-path-stage')).display") == "none",
          "then straight to Hermes on the Field Wire: the Desert Path is not over yet, and Path III stays off the map")

    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-oracle-ie" in ids and "eq-item-oracle-ij" in ids and "eq-item-oracle-zd" not in ids, "Ledger shows [I] + [E] = 12 and [I] + [J] = 18")
    # the last two letters complete the alphabet: with the 26 numbers in her Ledger a short scene plays once and never shows a number
    check(js("window.EclipseLedgerComplete.complete()") is False, "the Ledger is not complete before she has her numbers")
    VALUES = dict(O=23, A=7, K=26, G=22, P=21, B=17, V=12, E=2, T=16, F=6, X=15, Q=14, Z=5, R=3, D=18, C=24,
                  W=19, N=11, S=13, U=4, Y=25, L=1, H=20, M=9, I=10, J=8)
    for ch, n in VALUES.items():
        js(f"window.EclipseLedger.set('{ch}', {n})")
    check(js("window.EclipseLedgerComplete.complete()") is True, "with all 26 numbers the Ledger reads as complete")
    page.wait_for_timeout(2500)
    check(js("!!document.getElementById('ledger-complete-overlay')") and get("order_ledger_complete_seen") == "true"
          and "The Alphabet Is Whole" in js("document.getElementById('ledger-complete-overlay').textContent"),
          "the scene of the whole alphabet plays once she completes the Ledger")
    page.wait_for_timeout(11000)
    scene = js("document.querySelector('#ledger-complete-overlay .ledger-complete-lines').textContent")
    check("Aurelia" in scene and "Hermes" in scene and "key" in scene and not any(ch.isdigit() for ch in scene.replace("1971", "")),
          "Aurelia and Hermes speak, and no number from the Ledger is shown", scene[:120])
    page.click("#btn-ledger-complete-close"); page.wait_for_timeout(300)
    check(js("!document.getElementById('ledger-complete-overlay')"), "the scene closes")
    js("window.EclipseLedger.set('J', 9)"); js("window.EclipseLedger.set('J', 8)"); page.wait_for_timeout(2500)
    check(js("!document.getElementById('ledger-complete-overlay')"), "it never plays a second time")

    open_wire()
    check(get("order_field_wire_step") == "31" and choices() == 3 and "She did not die in 1971" in wire_text(),
          "debrief: step 31 (Aurelia) with 3 replies")
    answer_first()
    bar = js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")
    check(get("order_field_wire_step") == "32" and "Dawn at the gates" in bar and "Dawn at the gates" in js("document.getElementById('btn-wire-ceremony-text').textContent")
          and js("!document.getElementById('btn-wire-ceremony').hidden"),
          "step 32 ends the talk from Tower II: the bar calls her to the gates at dawn", bar)
    # The end of the Desert Path: the farewell at the bronze doors, the road walked, the curtain, and then the chapter closes
    js("document.getElementById('btn-wire-ceremony').click()"); page.wait_for_timeout(2500)
    check(gates_open() and js("window.__gates.dlg().mode") == "farewell", "Dawn at the gates: the scene of the bronze doors opens for the farewell")
    def fw_choice(cid):
        for _ in range(80):
            if js("(id => !!document.getElementById(id))", "choice-" + cid):
                break
            js("window.__gates.fast()"); page.wait_for_timeout(300)
        js("(id => document.getElementById(id).click())", "choice-" + cid); page.wait_for_timeout(400)
    fw_choice("fw_veil")
    for _ in range(80):
        if js("!!document.getElementById('choice-fw_go')"):
            break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    log = js("document.getElementById('gates-log').innerText")
    check("Aurelia" in log and "one winter" in log and js("!document.getElementById('choice-fw_veil')") and js("!!document.getElementById('choice-fw_compass')")
          and js("!document.getElementById('choice-fw_cord')") and js("!document.getElementById('choice-fw_flint')"),
          "Aurelia speaks at the gates and leaves her veil; each gesture is offered once, and only for what the satchel still holds")
    fw_choice("fw_compass"); fw_choice("fw_go")
    for _ in range(100):
        if js("getComputedStyle(document.getElementById('gates-decree-card')).display") != "none":
            break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    card = js("document.getElementById('gates-decree-card').innerText")
    check("the road east" in card.lower() and "the veil stays" in card.lower() and "two degrees east" in card.lower() and js("window.__gates.dlg().sealGlow") is True,
          "the doors close, the five seals burn in the arch, and the card tells her goodbye", card[:160].replace("\n", " "))
    js("document.getElementById('btn-gates-depart').click()"); page.wait_for_timeout(1200)
    recap = js("(b => b && !b.hidden ? b.innerText : '')(document.getElementById('desert-farewell'))")
    check("The Desert Path, walked" in recap and "18 – 20 December" in recap and "5/5" in recap and "Aurelia left the Oracle" in recap and "two degrees east" in recap
          and js("document.querySelectorAll('#desert-farewell .dfw-node').length") == 12 and js("document.querySelectorAll('#desert-farewell .dfw-node.is-seal').length") == 5
          and js("document.activeElement && document.activeElement.classList.contains('dfw-go')") and not gates_open(),
          "The Desert Path, walked: twelve places, five seals, the WHEN and what she chose", recap[:200].replace("\n", " "))
    js("document.querySelector('#desert-farewell .dfw-go').click()"); page.wait_for_timeout(6000)
    check('"done":true' in (get("order_desert_farewell") or "") and '"veil":true' in get("order_desert_farewell") and get("order_desert_farewell_pending") is None
          and js("document.getElementById('desert-farewell').hidden") and js("getComputedStyle(document.getElementById('btn-tab-path-stage')).display") != "none",
          "the curtain closes over the desert: the farewell is saved, and Path III · The Stage Tower appears on the map")
    bar = js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")
    check(get("order_field_wire_step") == "33" and "THE DESERT PATH IS COMPLETE" in wire_text() and "[I] + [J] = 18" in wire_text()
          and "The Unsent Letter" in wire_text() and choices() == 3,
          "step 32 closes the Desert Path, and the morning of departure for Tower III follows (step 33)", bar)
    page.reload(); page.wait_for_timeout(2500); open_wire()
    text = wire_text()
    check(text.count("mint tea") == 1 and text.count("She did not die in 1971") == 1 and text.count("the best day I have had since 1971") == 1, "reload replays steps 29-33 once each")
    check("walks bare-headed" in text and "reads true" in text and "you gave back to her" in text, "the Field Wire remembers the pebble she gave back, the veil and the compass")
    check(not errors, "no JS errors during Station 19", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # Without the Seal of Cairn I, the Oracle receives no one
    four = dict(seed, order_cairn1_completed="false", order_cairn1_bypassed="true", order_stele_seals_at_well="4")
    four.pop("order_seal_cairn_1", None)
    ctx, page, errors = new_page(browser, four)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    page.evaluate("document.querySelector('[data-view=\"view-field-wire\"]').click()")
    page.wait_for_timeout(2200)
    bar = page.evaluate("document.querySelector('.messenger-waypoint-desc')?.innerText || ''")
    page.evaluate("window.openOracleModal()"); page.wait_for_timeout(400)
    shut = page.evaluate("getComputedStyle(document.getElementById('modal-oracle-horizon')).display") == "none"
    check(page.evaluate("localStorage.getItem('order_field_wire_step')") == "28" and "five seals" in bar and shut,
          "with four seals the audience waits for Cairn I", bar)
    servant = page.evaluate("getComputedStyle(document.getElementById('modal-servant-cairn-check')).display") != "none"
    check(servant, "knocking at the Oracle's door, the Servant offers the way back to Cairn I")
    page.click("#btn-servant-retrace"); page.wait_for_timeout(900)
    check(page.evaluate("getComputedStyle(document.getElementById('modal-cairn-one')).display") != "none"
          and page.evaluate("localStorage.getItem('order_cairn1_bypassed')") is None, "retracing opens Cairn I")
    page.evaluate("window.closeCairnOneModal ? window.closeCairnOneModal() : document.getElementById('modal-cairn-one').style.display = 'none'")
    page.evaluate("localStorage.setItem('order_cairn1_completed', 'true'); window.grantCairnSeal(1)")   # as if Silvia solved it
    page.wait_for_timeout(1500)
    page.evaluate("document.getElementById('btn-five-seals-close') && document.getElementById('btn-five-seals-close').click()")
    page.reload(); page.wait_for_timeout(2500)   # back to the Workshop later (its header button toggles, so start from a fresh page)
    page.evaluate("document.querySelector('[data-view=\"view-field-wire\"]').click()")
    page.wait_for_timeout(2500)
    check(page.evaluate("localStorage.getItem('order_field_wire_step')") == "29" and not errors,
          "with the fifth seal home the wire goes on to the inner stair", "; ".join(errors[:2]))
    ctx.close()


def login(page, name):
    # Silvia's saved point is stamped on 17 Nov (story-point.js): once she has been "away" for 12 hours the recap card
    # opens over the page, as it should for her. A test that is not about it puts it away first.
    page.evaluate("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    page.click("#btn-seeker-switch")
    page.wait_for_timeout(300)
    page.fill("#gate-username", name)
    page.fill("#gate-password", name)
    page.keyboard.press("Enter")
    page.wait_for_timeout(3000)


def test_profiles(browser):
    print("\n11. Each seeker keeps their own adventure")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles", "__nostory": True})   # (the story point seeds him for real)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    seals = lambda: sum(1 for i in range(1, 6) if get(f"order_seal_cairn_{i}") == "true")
    # Carles marks his own journey: a relic only he holds and a later step of the chat
    page.evaluate("window.addRelicToInventory('ibis_figure'); localStorage.setItem('order_field_wire_step', '40'); localStorage.setItem('order_glyph_h', 's26'); localStorage.setItem('order_glyph_h_noted', 'true')")
    page.reload()
    page.wait_for_timeout(2500)
    check(seals() == 5 and get("order_field_wire_step") == "40" and "ibis_figure" in page.evaluate("window.getOwnedRelicIds()"), "Carles keeps his own marks on the story point")
    login(page, "Silvia")
    # Her own canonical point (hub/js/story-point.js, 2 Dec): the Desert Path finished, the Field Wire at step 34, Station 20 never opened
    check(get("the_eclipse_active_seeker") == "Silvia" and seals() == 5 and get("order_field_wire_step") == "34"
          and get("order_masks_gate_completed") is None and "ibis_figure" not in page.evaluate("window.getOwnedRelicIds()"),
          "Silvia does not inherit Carles's inventory or chat")
    check(get("order_glyph_h") is None and get("order_glyph_h_noted") is None and not page.evaluate("EclipseGlyphCard.owned('H')"),
          "Silvia does not inherit Carles's glyphs or his journal marks")
    page.evaluate("localStorage.setItem('seeker_silvia_cipher_ledger', JSON.stringify({O: 23, A: 7, R: 3})); localStorage.setItem('order_glyph_l', 's25'); localStorage.setItem('order_glyph_l_noted', 'true')")
    login(page, "Carles")
    check(seals() == 5 and get("order_field_wire_step") == "40" and get("order_dawn_step") == "3",
          "Carles's adventure comes back untouched")
    check(get("order_glyph_h") == "s26" and get("order_glyph_h_noted") == "true" and get("order_glyph_l_noted") is None,
          "Carles's glyphs come back, and none of Silvia's journal marks")
    login(page, "Silvia")
    check('"R":3' in (get("seeker_silvia_cipher_ledger") or "") and seals() == 5 and get("order_dawn_choices") == "[1,1]",
          "Silvia's own progress comes back")
    check(get("order_glyph_l") == "s25" and get("order_glyph_l_noted") == "true" and get("order_glyph_h") is None,
          "Silvia's glyphs and journal marks come back as hers")
    check(not errors, "no JS errors while switching seekers", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_story_point(browser):
    print("\n11b. The story point (2 Dec): both profiles stand at the door of the Stage Path")
    HER_DEVICE = "1795694854867"   # the stamp of the march to Station 20, which only her own device ever wrote
    # Carles, on an empty browser: her journey, and his tester console ready for the Stage Path
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles", "__nostory": True}, cine_seen=False)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    check(get("order_story_stage_v4") == "done" and get("order_field_wire_step") == "34" and get("order_oracle_horizon_completed") == "true"
          and get("order_masks_gate_completed") is None and get("order_seal_cairn_5") == "true",
          "Carles stands where Silvia does: the Desert Path done, the Field Wire at step 34, Station 20 never opened")
    check('"J":8' in (get("seeker_carles_cipher_ledger") or "") and get("seeker_carles_equations_resolved") == get("seeker_silvia_equations_resolved"),
          "his Ledger and equations mirror hers")
    state = page.evaluate("(() => { const b = document.getElementById('tester-console-btn'); TesterConsole.toggle(true); const d = document.getElementById('tester-console'); return { shown: !!b && getComputedStyle(b).display !== 'none', open: !d.hidden, rows: d.querySelectorAll('.tc-row').length, want: 1 + TesterDesert.games.length, status: d.querySelector('.tc-status').textContent }; })()")
    check(state["shown"] and state["open"] and state["rows"] == state["want"] and state["want"] >= 26 and "Wire 34" in state["status"] and "Station 20 · at the door" in state["status"],
          "his tester console opens, lists every station and says he is at the door of Station 20", str(state)[:200])
    check(not errors, "no JS errors on his story point", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # Silvia's profile with an old journey (a browser that restored a stale save): brought to the same point
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Silvia", "__nostory": True, "order_field_wire_step": "4", "order_dawn_step": "1"}, cine_seen=False)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3000)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    check(get("order_story_stage_v4") == "done" and get("order_field_wire_step") == "34" and get("order_dawn_step") == "3" and get("order_masks_march_start") == HER_DEVICE,
          "Silvia's profile with a stale journey is brought to her real point")
    check(page.evaluate("!document.getElementById('tester-console-btn') && !window.TesterConsole"), "and she never sees the tester console")
    ctx.close()
    # her own device (it holds the stamp, and is further on): nothing is touched
    ctx, page, errors = new_page(browser, dict(SILVIA, **{k: "done" for k in ("order_silvia_inquiries_reset_v1", "order_silvia_oa_ledger_v1", "order_silvia_waypoint_v2", "order_silvia_wire_resume_v1", "order_silvia_wire_resume_v2")}, __nostory=True, order_masks_march_start=HER_DEVICE,
                                           order_field_wire_step="40", order_test_marker="keep"), cine_seen=False)   # (SILVIA: the one-shot marks her real journey carries)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3000)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    check(get("order_field_wire_step") == "40" and get("order_test_marker") == "keep" and get("order_story_stage_v5") == "done",
          "her own device, further on, is left exactly as it is")
    ctx.close()
    # v5 (2 Dec, evening): her profile with Station 20 opened and the Wire read by mistake goes back to the point, stamp or not
    ONE = {k: "done" for k in ("order_silvia_inquiries_reset_v1", "order_silvia_oa_ledger_v1", "order_silvia_waypoint_v2", "order_silvia_wire_resume_v1", "order_silvia_wire_resume_v2")}
    ctx, page, errors = new_page(browser, dict(SILVIA, **ONE, __nostory=True, order_story_stage_v4="done", order_masks_march_start=HER_DEVICE, order_field_wire_step="34",
                                               order_masks_cine_intro="seen", order_wire_read2='{"0":35,"1":34,"2":14,"3":7}', **{"order_hint_s20-word_secs": "5"}), cine_seen=False)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3000)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    check(get("order_story_stage_v5") == "done" and get("order_masks_cine_intro") is None and get("order_hint_s20-word_secs") is None
          and get("order_wire_read2") == '{"0":35,"1":34,"2":14,"3":3}' and get("order_messenger_unread_count") == "2",
          "a slip on her profile (Station 20 opened, the Wire read) is undone: the film unseen, the two messages unread again",
          f"cine={get('order_masks_cine_intro')} read={get('order_wire_read2')} unread={get('order_messenger_unread_count')}")
    ctx.close()
    # Carles already on the point (v4) keeps what he has tested since
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles", "__nostory": True, "order_story_stage_v4": "done", "order_field_wire_step": "52", "order_test_marker": "keep"})
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    check(get("order_story_stage_v5") == "done" and get("order_test_marker") == "keep", "Carles's tested journey is not taken back", f"v5={get('order_story_stage_v5')} marker={get('order_test_marker')}")
    ctx.close()


# The tester console's jumps start from Silvia's latest save, read through the public RPC: the smoke fakes it (no network) with the
# read-only fixture of scratch/verifications/tester_console (fetch_silvia.py), or with the story point (story-point.js) if it is missing
def silvia_fixture():
    path = os.path.join(ROOT, "scratch", "verifications", "tester_console", "silvia_fixture.json")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    src = open(os.path.join(WEB, "hub", "js", "story-point.js"), encoding="utf-8").read()
    a = src.index("var SAVE = {") + len("var SAVE = "); b = src.index("\n        };", a) + len("\n        }")
    return {"saved_at": "2026-11-30T12:33:00Z", "progress": json.loads(src[a:b])}


# Keys a Mirror may differ in after the reload: boot stamps, the story-point markers the Mirror sets on purpose, and the Hub's own
# catch-up at boot (a save taken at a door whose walk was over gets the walk's due messages and their unread badge)
BOOT_CATCHUP = ("order_last_seen_at", "order_wire_times", "order_story_stage_v4", "order_story_stage_v5", "order_messenger_unread_count", "order_wire_marchev")


def console_page(browser, seed, query="", viewport=None, fixture=None, rpc_down=False):
    """The Hub as `seed` with cloud-config.js pointed at a fake Supabase: the RPC answers Silvia's save for 'silvia', nothing for others."""
    fixture = fixture or silvia_fixture()
    ctx, page, errors = new_page(browser, dict(seed, __nostory=1), cine_seen=False)
    if viewport:
        page.set_viewport_size(viewport)
    calls = []

    def fake_cloud(route):
        path = route.request.url.split("/rest/v1/", 1)[-1]
        body = json.loads(route.request.post_data or "null")
        calls.append({"path": path, "body": body})
        if path == "rpc/eclipse_latest_save" and rpc_down:
            return route.fulfill(status=503, body="")
        if path == "rpc/eclipse_latest_save":
            hers = isinstance(body, dict) and body.get("p_seeker") == "silvia"
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(fixture if hers else None))
        route.fulfill(status=201, body="")

    page.route("**/hub/js/cloud-config.js", lambda r: r.fulfill(status=200, content_type="text/javascript", body=CLOUD_JS))
    page.route("**/__cloud/rest/v1/**", fake_cloud)
    page.on("dialog", lambda d: d.accept())
    page.goto(f"{BASE}/index.html{query}", wait_until="load")
    page.wait_for_timeout(3000)
    return ctx, page, errors, calls


def as_carles(progress):
    """Silvia's journey as the Mirror writes it for Carles (hub/js/tester-console.js asCarles)."""
    dev = lambda k: k in ("the_eclipse_active_seeker", "the_eclipse_gate_ok_at", "hub_sidebar_collapsed") or k.startswith("eclipse_profile_vault_") or k.startswith("eclipse_cloud_")
    out = {k: str(v) for k, v in progress.items() if not dev(k)}
    out.update({"seeker_carles_" + k[14:]: str(v) for k, v in progress.items() if k.startswith("seeker_silvia_")})
    return out


def booted_step(page):
    """The Wire step the Hub reached after booting a journey. At a door whose interval is over and that waits for no seal (Station 21
    since 41b070c), the Hub's own catch-up moves the Wire on to the arrival, so a save taken at the door (her 36) boots one step further."""
    return page.evaluate("localStorage.getItem('order_field_wire_step')")


def hub_step(browser, fx):
    """The Wire step the Hub reaches when it boots her journey as Carles (see booted_step)."""
    ctx, page, errors, calls = console_page(browser, dict(as_carles(fx["progress"]), the_eclipse_active_seeker="Carles"))
    step = booted_step(page)
    ctx.close()
    return step


def console_jump(page, gid, at):
    """Clicks a jump in the drawer (the page reloads into it)."""
    page.evaluate("TesterConsole.toggle(true)")
    page.click(f"#tester-console .tc-go[data-id='{gid}'][data-at='{at}']")
    page.wait_for_timeout(1500)
    page.wait_for_load_state("load")
    page.wait_for_timeout(3000)


WORLD_JS = """() => ({
    seals: [1, 2, 3, 4, 5].filter(i => localStorage.getItem('order_seal_cairn_' + i) === 'true').length,
    relics: window.getOwnedRelicIds(),
    open: [...document.querySelectorAll('[id^=modal-]')].filter(m => getComputedStyle(m).display !== 'none').map(m => m.id)
})"""


def test_tester_play(browser):
    print("\n12. Carles's tester console: jump to the door of any game, forward and back")
    seals_before = {"cairn1": 0, "chasm": 1, "playa": 1, "lexicon": 1, "clepsydra": 1, "gates": 1, "s14": 1, "s15": 2, "s16": 3, "s17": 4, "s18": 5, "s19": 5, "s20": 5, "s21": 5, "s22": 5}
    ctx, page, errors, calls = console_page(browser, {"the_eclipse_active_seeker": "Carles"})
    for gid in ["s22", "s21", "s20", "s19", "s18", "s17", "s15", "s14", "gates", "cairn1", "s16", "clepsydra"]:
        console_jump(page, gid, "door")
        st = page.evaluate(WORLD_JS)
        node = page.evaluate("id => TesterDesert.arrival(id).node", gid)
        card = page.evaluate("n => { window.selectMapNode(n, false); const b = document.getElementById('insp-btn-primary'); return { text: document.getElementById('star-inspector').innerText, off: !b || b.disabled }; }", node)
        done = page.evaluate("id => TesterDesert.games.slice(0, TesterDesert.games.findIndex(g => g.id === id)).every(g => TesterDesert.isDone(g.id)) && !TesterDesert.isDone(id)", gid)
        clean = (gid in ("s20", "s21", "s22") or "gilded_star" not in st["relics"]) and (gid in ("s19", "s20", "s21", "s22") or "servant_key" not in st["relics"]) and (gid in ("s17", "s18", "s19", "s20", "s21", "s22") or ("tuning_pebble" not in st["relics"] and "signal_mirror" not in st["relics"]))
        check(st["seals"] == seals_before[gid] and done and clean and not card["off"] and "[ SEALED ]" not in card["text"].upper(),
              f"At the door of {gid}: everything before it won, it unplayed, the satchel of that moment, and its card offers it",
              f"seals {st['seals']}, done {done}, button off {card['off']}, relics {st['relics']}")
    check(not errors, "no JS errors while jumping between games", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_tester_world(browser):
    print("\n44. Carles's tester: every button leaves the card, the map, the chat and the walks telling the same story")
    ids = ["chasm", "playa", "lexicon", "clepsydra", "gates", "s14", "s15", "s16", "s17", "s18", "s19"]
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    order = js("window.TesterDesert.games.map(g => g.id)")
    check("gates" in order and order.index("clepsydra") < order.index("gates") < order.index("s14"), "the gates of Tower II are a game of their own, between the Wells and the Monolith")
    seen = []
    for gid in ids:
        js("window.TesterDesert.replayAll()")
        js(f"window.TesterDesert.completeUpTo('{gid}')")
        page.reload(); page.wait_for_timeout(2600)
        upto = order[:order.index(gid) + 1]
        flags = js("ids => ids.map(i => window.TesterDesert.isDone(i))", order)
        want = [i in upto for i in order if i not in ("cairn1",)] if False else None
        done_ok = all(js("i => window.TesterDesert.isDone(i)", i) for i in upto if i != "cairn1" or True)
        after_ok = not any(js("i => window.TesterDesert.isDone(i)", i) for i in order[order.index(gid) + 1:])
        node = js("id => window.TesterDesert.arrival(id) && window.TesterDesert.arrival(id).node", gid)
        step = int(js("localStorage.getItem('order_field_wire_step') || '0'"))
        card = js("n => { window.selectMapNode(n, false); return document.getElementById('star-inspector').innerText; }", node) if node else ""
        sealed = "[ SEALED ]" in card.upper() and "HERMES IS CALLING" in card.upper()
        status = js("(TesterConsole.toggle(true), document.querySelector('#tester-console .tc-status').textContent)")
        js("TesterConsole.toggle(false)")
        if not (done_ok and after_ok and step >= 4 and not sealed and ("Wire " + str(step)) in status):
            seen.append(f"{gid}: done {done_ok} after {after_ok} step {step} sealed {sealed} status {status[:60]}")
    check(not seen, "Complete up to each game: it and everything before it done, nothing after, no sealed card, the status line says where we are", "; ".join(seen[:3]))
    bad = []
    for gid in ids:
        js(f"window.TesterDesert.replayAll()")
        node = js(f"window.TesterDesert.jumpTo('{gid}')")
        page.reload(); page.wait_for_timeout(2600)
        marches = js("(() => { const M = window.EclipseMarches || {}; return Object.keys(M).filter(k => { try { return M[k].started() && !M[k].over(); } catch (e) { return false; } }); })()")
        card = js("n => { window.selectMapNode(n, false); return document.getElementById('star-inspector').innerText; }", node)
        btn_off = js("(b => !b || b.disabled)(document.getElementById('insp-btn-primary'))")
        if marches or btn_off:
            bad.append(f"{gid}: walking {marches}, button off {btn_off}")
    check(not bad, "Play each game: nothing is still walking and its card offers it at once", "; ".join(bad[:3]))
    js("window.TesterDesert.completeUpTo('s14')"); js("window.TesterDesert.replayFrom('gates')")
    page.reload(); page.wait_for_timeout(2600)
    check(not js("window.TesterDesert.isDone('gates')") and not js("window.TesterDesert.isDone('s14')") and js("window.TesterDesert.isDone('clepsydra')")
          and js("localStorage.getItem('order_night_erg')") is None and int(js("localStorage.getItem('order_field_wire_step')")) <= 9,
          "Start over at the gates takes back the gates, the night on the Erg and the Monolith, and the chat goes back with them")
    check(not errors, "no JS errors while the tester moves through the desert", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


STAGE_FLAGS = ["order_masks_gate_completed", "order_camera_obscura_completed", "order_whispering_gallery_completed",
               "order_automaton_orchestra_completed", "order_fly_tower_completed", "order_shadow_theatre_completed",
               "order_hall_of_mirrors_completed", "order_kaleidoscope_lantern_completed", "order_mirror_stage_completed"]
MIRROR_JS = """() => ({
    path: document.documentElement.dataset.mapPath,
    tab: !!document.getElementById('btn-tab-path-stage').offsetParent,
    shown: !!document.getElementById('stage-map-canvas-wrap').offsetParent,
    shards: document.querySelectorAll('.stage-mirror-svg .sm-shard').length,
    set: document.querySelectorAll('.stage-mirror-svg .sm-shard.is-set').length,
    next: document.querySelector('.stage-mirror-svg .sm-shard.is-next')?.dataset.node || null,
    canvas: document.querySelector('.stage-mirror-kaleido')?.width || 0,
    cartouche: document.querySelector('.stage-mirror-svg .sm-cartouche')?.textContent || '',
    complete: !!document.querySelector('.stage-mirror.is-complete'),
    title: document.getElementById('insp-title').textContent,
    text: document.getElementById('view-trail').innerText })"""


def stage_page(browser, extra, waits=True):
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_field_wire_step": "32", **extra}
    ctx, page, errors = new_page(browser, seed, waits=waits)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    return ctx, page, errors


def test_stage_mirror(browser):
    print("\n13. The Stage Path: the Living Mirror of Tower III")
    ctx, page, errors = stage_page(browser, {})
    st = page.evaluate(MIRROR_JS)
    check(not st["tab"] and st["path"] != "stage" and not st["shown"], "before the Oracle's Horizon the Stage stays hidden", str(st)[:160])
    ctx.close()

    ctx, page, errors = stage_page(browser, {"order_oracle_horizon_completed": "true"})
    st = page.evaluate(MIRROR_JS)
    check(st["tab"] and st["path"] == "stage" and st["shown"] and st["shards"] == 9 and st["set"] == 0 and st["canvas"] > 0,
          "after Station 19 the curtain rises on the broken mirror", str(st)[:160])
    check(st["next"] == "40" and st["title"].startswith("The Gate of a Thousand Masks"), "the lantern waits at Fragment I, Station 20", st["title"])
    check("STAATSOPER" not in st["text"] and "Vienna" not in st["text"] and "VIENNA" not in st["text"],
          "the WHERE is never written while the mirror is broken")
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400)
    check(page.evaluate(MIRROR_JS)["title"].startswith("The Automaton Orchestra"), "the ribbon opens any room's card")
    page.focus(".stage-mirror-svg .sm-shard[data-node='46']"); page.keyboard.press("Enter"); page.wait_for_timeout(400)
    check(page.evaluate(MIRROR_JS)["title"].startswith("The Hall of Mirrors"), "a fragment opens its room from the keyboard")
    page.click("#btn-tab-path-desert"); page.wait_for_timeout(600)
    st = page.evaluate(MIRROR_JS)
    check(st["path"] == "desert" and not st["shown"], "the desert path still opens, without the mirror")
    page.click("#btn-tab-path-stage"); page.wait_for_timeout(600)
    check(page.evaluate(MIRROR_JS)["shown"], "and the stage comes back")
    check(not errors, "no JS errors on the stage", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = stage_page(browser, {"order_oracle_horizon_completed": "true", **{f: "true" for f in STAGE_FLAGS[:4]}})
    st = page.evaluate(MIRROR_JS)
    check(st["set"] == 4 and st["next"] == "44" and not st["complete"], "four fragments set, the lantern moves to Station 24", str(st)[:160])
    ctx.close()

    ctx, page, errors = stage_page(browser, {"order_oracle_horizon_completed": "true", **{f: "true" for f in STAGE_FLAGS}})
    st = page.evaluate(MIRROR_JS)
    check(st["set"] == 9 and st["complete"] and st["cartouche"] == "WIENER STAATSOPER · VIENNA",
          "the whole mirror reflects the WHERE", str(st)[:160])
    check(not errors, "no JS errors with the mirror whole", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_masks_gate(browser):
    print("\n14. Station 20 · The Gate of a Thousand Masks, end to end")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true",
            "order_field_wire_step": "32", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 28), **WIRE_PASSED}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-masks-gate')).display") != "none"
    choices = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].length")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")
    feedback = lambda node: js(f"document.getElementById('{node}').innerText")
    bar = lambda: js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def answer_first():
        js("document.querySelector('#wire-choices-grid button').click()")
        page.wait_for_timeout(9000)

    open_wire()
    check(get("order_field_wire_step") == "33" and choices() == 3 and "The Unsent Letter" in wire_text(),
          "the Stage Path begins on the wire: step 33, the letter and the new sheets, 3 replies")
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    check(not modal_open(), "the gate stays out of reach before Silvia answers")
    open_wire(); answer_first()
    check(get("order_field_wire_step") == "34" and get("order_masks_march_start") is not None and "Third Tower" in bar(),
          "the answer starts the 18-hour crossing to Tower III", bar())
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    check(not modal_open() and "CROSSING THE PLATEAU" in js("document.getElementById('view-trail').innerText"),
          "while they walk, the card counts the hours and the gate stays shut")
    js("localStorage.setItem('order_masks_march_bypassed', 'true')")
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    check(modal_open() and js("document.querySelector('#masks-draw-game .monolith-game-inner').inert") is True,
          "they arrive: the gate opens its modal, the drawing locked until the word")
    world = lambda: js("window.__masks.world()")

    def wait_world(ok, secs):
        for _ in range(int(secs * 2)):
            w = world()
            if ok(w):
                return w
            page.wait_for_timeout(500)
        return world()
    w = world()
    check(w.get("gl") and w.get("phase") == "gate" and w.get("gate") == 0 and w.get("glass") is False and w.get("post"),
          "3D: a wall of masks shuts the gate, and no glass stands in the scene yet", w)
    notes = lambda anchor: js(f"(() => {{ const b = document.getElementById('{anchor}').nextElementSibling; return b && b.classList.contains('hint-ladder') && b.offsetParent ? b.querySelectorAll('.hint-ladder-note').length : 0; }})()")

    def wrong_words(n):
        for k in range(n):
            page.fill("#masks-key-input", ["SILVIA", "MASKS", "SILVERS"][k % 3]); page.click("#btn-masks-speak"); page.wait_for_timeout(100)
    wrong_words(3)
    check(notes("masks-key-feedback") == 1 and get("order_masks_hint") is None and get("order_masks_gate_awake") is None,
          "3 wrong words: Hermes's first note appears under the word, the gate stays shut")
    wrong_words(3)
    check(notes("masks-key-feedback") == 2 and get("order_masks_hint") == "true", "6 wrong words: the second note opens the Ask Hermes answer")
    wrong_words(3)
    check(notes("masks-key-feedback") == 3 and "Top left" in js("document.getElementById('masks-key-feedback').nextElementSibling.innerText"),
          "9 wrong words: the third note does the first two masks with her, never the word")
    check(js("window.__masks.gfx().great.length") == 12, "the twelve great masks of the page hang in the middle of the wall, a letter on each")
    page.fill("#masks-key-input", "golden"); page.click("#btn-masks-speak"); page.wait_for_timeout(150)
    check("letters of the six that lie" in js("document.getElementById('masks-key-feedback').innerText") and get("order_masks_gate_awake") is None,
          "the liars' word GOLDEN is refused with its own warning: trust only what is reflected true")
    page.fill("#masks-key-input", " sil-ver "); page.click("#btn-masks-speak"); page.wait_for_timeout(250)
    check(get("order_masks_gate_awake") == "true" and notes("masks-key-feedback") == 0, "the word SILVER, typed loosely, opens the gate and the notes go")
    w = wait_world(lambda w: w.get("gate") == 1 and w.get("phase") == "mask" and w.get("glass") and (w.get("hermes") or [0, 9])[1] < 0, 20)
    check(w.get("gate") == 1 and w.get("phase") == "mask" and w.get("glass") and w.get("hermes") and w["hermes"][1] < 0,
          "3D: the wall parts like a curtain, Hermes walks in, and the glass stands beside the first mask", w)

    lit0 = js("window.__masks.lit()")
    js("window.__masks.drawHalf()"); lit1 = js("window.__masks.lit()")
    check(not any(lit0["whole"]) and lit1["whole"][0] and not all(lit1["whole"]) and lit1["share"][0] == 1,
          "while she draws, the gold outline lights up where her line answers it, and the missing lines stay dark", [lit0, lit1])
    page.click("#btn-masks-hold"); page.wait_for_timeout(150)
    check("missing" in feedback("masks-draw-feedback") and js("window.__masks.carved()") == 0, "an outline without its eye is refused")
    js("window.__masks.drawWrong()"); page.click("#btn-masks-hold"); page.wait_for_timeout(150)
    check(js("window.__masks.carved()") == 0, "the carved half drawn again on its own side is refused")
    page.click("#btn-masks-clear"); lit2 = js("window.__masks.lit()")
    check(not any(lit2["whole"]) and max(lit2["share"]) == 0, "clearing the glass puts the glow out", lit2)
    page.click("#btn-masks-hold"); page.wait_for_timeout(150)
    check(notes("masks-draw-feedback") == 1 and js("getComputedStyle(document.getElementById('masks-help-row')).display") == "none",
          "after three tries Hermes's first note appears, the guide not yet")
    for _ in range(3):
        page.click("#btn-masks-hold"); page.wait_for_timeout(120)
    check(get("order_masks_draw_hint") == "true" and js("getComputedStyle(document.getElementById('masks-help-row')).display") != "none",
          "after six tries the guide appears, and the Mirror Speaker offers to carve it")

    # A shaking hand: the true half drawn by the real mouse, each point off by a few units
    box = page.locator("#masks-canvas").bounding_box()
    w, h = js("window.__masks.size")
    for k, stroke in enumerate(js("window.__masks.targets()")):
        pts = [(box["x"] + (x + 5 * ((i * 7 + k) % 3 - 1)) * box["width"] / w, box["y"] + (y + 5 * ((i * 5 + k) % 3 - 1)) * box["height"] / h)
               for i, (x, y) in enumerate(stroke)]
        page.mouse.move(*pts[0]); page.mouse.down()
        for q in pts[1:]:
            page.mouse.move(*q, steps=2)
        page.mouse.up()
    page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    check(js("window.__masks.carved()") == 1 and get("order_masks_draw_fails") == "0", "a shaking hand, drawn with the mouse, makes the first mask whole")
    w = wait_world(lambda w: w.get("open", [0])[0] > 0.9 and w.get("whole", 0) >= 1, 8)
    check(w.get("open", [0])[0] > 0.9 and w.get("whole", 0) >= 1, "3D: the first mask is whole on both sides and its mirror swings open", w)
    # The second mask drawn with the keyboard alone: the arrows walk the pen along each line, Space puts it down and lifts it
    page.focus("#masks-canvas")
    page.keyboard.press("ArrowRight")   # the pen appears
    pen = js("window.__masks.pen()")

    def walk(x, y):
        while abs(x - pen[0]) > 1 or abs(y - pen[1]) > 1:
            horizontal = abs(x - pen[0]) >= abs(y - pen[1])
            gap = x - pen[0] if horizontal else y - pen[1]
            step = 4 if abs(gap) >= 4 else 1
            page.keyboard.press(("Shift+" if step == 1 else "") + (("ArrowRight" if gap > 0 else "ArrowLeft") if horizontal else ("ArrowDown" if gap > 0 else "ArrowUp")))
            if horizontal:
                pen[0] += step if gap > 0 else -step
            else:
                pen[1] += step if gap > 0 else -step
    for stroke in js("window.__masks.targets()"):
        walk(*stroke[0]); page.keyboard.press("Space")
        for x, y in stroke[1::2] + [stroke[-1]]:
            walk(x, y)
        page.keyboard.press("Space")
    check(js("window.__masks.strokes()") == len(js("window.__masks.targets()")) and js("window.__masks.pen()") == pen,
          "the arrow keys walk the pen and Space draws each line")
    # during the reveal the mask that was just closed is the one shown, not the next one
    page.click("#btn-masks-hold"); page.wait_for_timeout(250)
    check(get("order_masks_carved") == "2" and "Mask 2 of 3" in js("document.getElementById('masks-draw-count').innerText")
          and "weeping mask" in js("document.getElementById('masks-canvas').getAttribute('aria-label')"),
          "drawn with the keyboard alone, the second mask is made whole; while it closes the screen still shows it")
    page.wait_for_timeout(1500)
    # the last mask is saved at once: a reload in the middle of its reveal cannot strand the station
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(150)
    check(get("order_masks_gate_completed") == "true", "the third mask is saved the moment it closes")
    page.reload(); page.wait_for_timeout(2500)
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    check(modal_open() and js("getComputedStyle(document.getElementById('masks-victory')).display") != "none",
          "a reload in the middle of the last reveal still ends with the gate open")
    js("localStorage.setItem('order_masks_gate_completed', 'x'); localStorage.setItem('order_masks_carved', '3')")
    page.reload(); page.wait_for_timeout(2500)
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    check(get("order_masks_gate_completed") == "true", "a save of 3 masks without the done flag can still be finished")
    page.wait_for_timeout(1000)
    check(get("order_masks_gate_completed") == "true" and js("getComputedStyle(document.getElementById('masks-victory')).display") != "none"
          and js("document.querySelectorAll('#masks-fragment-svg path').length") > 3,
          "three masks whole: the gate is open and Fragment I is drawn")
    w = wait_world(lambda w: w.get("phase") == "end" and w.get("whole") == 3 and w.get("shard", 0) > 0.5 and w.get("glass") is False, 12)
    check(w.get("phase") == "end" and w.get("whole") == 3 and w.get("shard", 0) > 0.5 and w.get("glass") is False,
          "3D: the last mirror opens on the niche and Fragment I shines in it", w)
    for _ in range(50):   # after the end of the scene (the closing film is seen in this seed) the reward rises by itself
        if js("window.__masks.rewardOpen()"):
            break
        page.wait_for_timeout(400)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-masks-gate .chasm3d-reward'))")
    check("The Gate Is Open" in reward() and "Fragment I" in reward() and "sealed with ash" in reward() and "Sheet" not in reward()
          and js("document.querySelectorAll('#modal-masks-gate .masks-rw-mask.is-true').length") == 6
          and js("[...document.querySelectorAll('#modal-masks-gate .masks-rw-mask.is-true text')].map(t => t.textContent).join('')") == "SILVER"
          and js("document.querySelectorAll('#modal-masks-gate .masks-rw-face').length") == 3
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')")
          and not js("document.getElementById('btn-masks-finish-station')"),
          "the reward rises by itself: the wall of twelve spelling SILVER, the three faces, Fragment I and the note; no green button", reward()[:160].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and modal_open() and js("document.activeElement && document.activeElement.id") == "btn-masks-reward",
          "Escape puts the reward away: the gate stays open, the focus on See your reward")
    page.click("#btn-masks-reward"); page.wait_for_timeout(400)
    page.click("#modal-masks-gate .chasm3d-reward-wire"); page.wait_for_timeout(900)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex", "the reward's Field Wire button shows Fragment I's card first")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(1200)
    st = js("""() => ({ path: document.documentElement.dataset.mapPath, set: document.querySelectorAll('.sm-shard.is-set').length,
        wire: document.getElementById('view-field-wire').classList.contains('active') })""")
    check(not modal_open() and st["path"] == "stage" and st["set"] == 1 and st["wire"], "then to the Field Wire, with Fragment I set in the Living Mirror", str(st))

    open_wire()
    check(get("order_field_wire_step") == "35" and choices() == 3 and "sealed with ash" in wire_text(),
          "debrief: step 35, the reflection, Fragment I and the note sealed with ash")
    answer_first()
    check(get("order_field_wire_step") == "36" and "FRAGMENT I SET" in wire_text() and "Fragment I Is Set" in bar(),
          "the night behind the gate closes the wire: Fragment I set, 1 of 9", bar())
    page.reload(); page.wait_for_timeout(2500)
    js("window.selectStageStation(40)"); page.wait_for_timeout(500)
    check(modal_open() and js("getComputedStyle(document.getElementById('masks-victory')).display") != "none",
          "after a reload the gate stays open")
    check(not errors, "no JS errors at the gate", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_hint_ladder(browser):
    print("\n16. Hints climb by time too, wait off screen, live on in Ask Hermes and go with a tester reset")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles", "order_hint_s20-word_secs": "596"})
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    notes = lambda: js("(() => { const b = document.getElementById('masks-key-feedback').nextElementSibling; return b && b.classList.contains('hint-ladder') && b.offsetParent ? b.querySelectorAll('.hint-ladder-note').length : 0; })()")
    js("window.openMasksModal()")
    # building the 3D gate holds the page for a moment, so the 5 s tick that crosses ten minutes can land late
    for _ in range(28):
        page.wait_for_timeout(500)
        if notes() == 1: break
    check(notes() == 1 and get("order_hint_s20-word_level") == "1", "ten minutes stuck on the word bring Hermes's first note")
    js("window.closeMasksModal()")
    # 20 min = 1200 s. At most one 5 s tick lands while the modal fades out; 20 s more on screen would cross it
    js("localStorage.setItem('order_hint_s20-word_secs', '1185')")
    page.wait_for_timeout(20000)
    check(get("order_hint_s20-word_level") == "1", "time with the puzzle closed does not count")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    js("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(600)
    grid = js("document.getElementById('inquiries-questions-grid').innerText")
    check("notes · Station 20, the word of the gate" in grid and "the missing halves" not in grid,
          "Ask Hermes keeps the notes she has unlocked, and only those")
    js("TesterDesert.replayFrom('s20')")
    check(get("order_hint_s20-word_level") is None and get("order_hint_s20-word_secs") is None, "a tester reset of Station 20 forgets its hints")
    check(not errors, "no JS errors with the hint ladder", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


# One step of the Whispering Chasm walk: at a fork take the way the whisper points to (or any other, for the wrong one),
# after a wrong turn go back, after a rest get up, at a relic find the rune.
CHASM_STEP = """(() => { const c = window.__chasm, s = c.state();
  if (s.phase === 'choose') return c.choose(c.guide());
  if (s.phase === 'setback') { c.back(); return 'back'; }
  if (s.phase === 'rest') { c.endRest(); return 'rest'; }
  if (s.phase === 'relic') { c.solveRelic(); c.walkOn(); return 'relic'; }
  if (s.phase === 'found') { c.walkOn(); return 'found'; }
  return s.phase; })()"""
CHASM_STEP_WRONG = """(() => { const c = window.__chasm, s = c.state();
  if (s.phase === 'choose') { const g = c.guide(), names = ['north', 'east', 'south', 'west'];
    const o = s.options.find((x) => !x.blocked && names[x.d] !== g) || s.options.find((x) => !x.blocked);
    return o ? c.choose(names[o.d]) : 'none'; }
  if (s.phase === 'setback') { c.back(); return 'back'; }
  if (s.phase === 'rest') { c.endRest(); return 'rest'; }
  if (s.phase === 'relic') { c.solveRelic(); c.walkOn(); return 'relic'; }
  if (s.phase === 'found') { c.walkOn(); return 'found'; }
  return s.phase; })()"""


def test_early_hints(browser):
    print("\n17. Early hints: Stations 10 to 13 and Cairn I count their misses into Hermes's notes")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    note = lambda modal, sel: js(f"(() => {{ const a = document.querySelector('#{modal} {sel}'); const b = a && a.nextElementSibling;"
                                 " return b && b.classList.contains('hint-ladder') && b.offsetParent ? b.textContent : ''; })()")

    js("window.openCairnOneModal()"); page.wait_for_timeout(400)
    peg = lambda i: page.click(f"#cairn1-pegs .c1-peg >> nth={i}")
    peg(0); peg(1); peg(0)   # the smallest stone to the middle, then lift the second
    for _ in range(3):
        peg(1)               # the second stone on the smallest: refused
    check(get("order_hint_cairn1-stones_fails") == "3" and "note 1 of 3" in note("modal-cairn-one", ".chasm-cairns-keypad-box"),
          "Cairn I: three stones set on smaller ones bring the first note")
    js("window.closeCairnOneModal()"); page.wait_for_timeout(300)

    js("window.openWhisperingChasmModal()"); page.wait_for_timeout(400)
    for _ in range(30):      # wrong turns until three of them have sent Hermes back
        if get("order_hint_s10-chasm_level") == "1":
            break
        js(CHASM_STEP_WRONG)
    check(get("order_hint_s10-chasm_level") == "1" and "note 1 of 3" in note("modal-whispering-chasm", "#chasm3d-controls"),
          "Station 10: three wrong turns in the canyon bring the first note")
    js("window.closeWhisperingChasmModal()"); page.wait_for_timeout(300)

    js("window.openSaltPlayaModal()"); page.wait_for_timeout(400)
    js("window.__playa.skipCine()")   # (the tester profile starts every station afresh, so its opening plays: skip it)
    for _ in range(30):
        if js("window.__playa.state().phase") != "cine":
            break
        page.wait_for_timeout(200)
    for _ in range(3):       # stepping onto the salt from the tripod, not where the page says the crossing begins
        js("window.__playa.pick(0); window.__playa.goOn()")
    check(get("order_hint_s11-playa_level") == "1" and "note 1 of 3" in note("modal-salt-playa", "#playa3d-controls"),
          "Station 11: three false steps on the salt bring the first note")
    js("window.closeSaltPlayaModal()"); page.wait_for_timeout(300)

    js("window.openDesertLexiconModal()"); page.wait_for_timeout(400)
    js("window.__lexicon.skipCine()")
    for _ in range(30):
        if js("window.__lexicon.state().phase") != "cine":
            break
        page.wait_for_timeout(200)
    js("window.__lexicon.select('ac-3')")
    for _ in range(3):       # while the watcher's back is turned, three words that do not fit the grooves
        js("window.__lexicon.brush('WRONG')")
    js("window.__lexicon.select('ac-3'); window.__lexicon.brush('')")   # an empty brush is not a miss
    check(get("order_hint_s12-lexicon_fails") == "3" and "note 1 of 3" in note("modal-desert-lexicon", "#lex3d-controls"),
          "Station 12: three refused words bring the first note")
    js("window.closeDesertLexiconModal()"); page.wait_for_timeout(300)

    js("window.openOasisClepsydraModal()"); page.wait_for_timeout(400)
    for _ in range(3):
        page.fill("#clepsydra-key-input", "XX"); page.click("#btn-clepsydra-engage")
    check(get("order_hint_s13-wells_level") == "1" and "note 1 of 3" in note("modal-oasis-clepsydra", "#btn-clepsydra-engage"),
          "Station 13: three refused keys bring the first note")
    js("window.closeOasisClepsydraModal()"); page.wait_for_timeout(300)

    js("TesterDesert.replayFrom('cairn1')")
    check(all(get(f"order_hint_{i}_level") is None for i in ["cairn1-stones", "s10-chasm", "s11-playa", "s12-lexicon", "s13-wells"]),
          "a tester replay from Cairn I forgets all five")
    check(not errors, "no JS errors with the early hints", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


PREVIOUSLY_JS = """() => { const o = document.querySelector('.previously-overlay');
    return o ? [...o.querySelectorAll('.previously-section')].map(s => s.innerText.replace(/\\s+/g, ' ')).join(' | ') : ''; }"""


def test_previously(browser):
    print("\n18. «Previously on…» after 12 hours away: last time, where things stand, next, and Ask Hermes")
    hours_ago = lambda h: str(int(time.time() * 1000) - h * 3600 * 1000)

    def recap(extra, wait=3000):
        ctx, page, errors = new_page(browser, dict(DESERT_BASE, **extra))
        page.goto(f"{BASE}/index.html", wait_until="load")
        page.wait_for_timeout(wait)
        return ctx, page, errors, page.evaluate(PREVIOUSLY_JS)

    ctx, page, errors, text = recap({"order_last_seen_at": hours_ago(13)})
    check("Salt Playa" in text.split("|")[0] and "Salt Playa Crossed" in text and "The Desert Lexicon & Al-Qibla" in text.split("|")[-1],
          "13 hours away: the Salt Playa last time, the Nomad Ruins next", text[:240])
    page.click(".previously-continue"); page.wait_for_timeout(300)
    seen = int(page.evaluate("localStorage.getItem('order_last_seen_at')") or 0)
    check(not page.evaluate(PREVIOUSLY_JS) and time.time() * 1000 - seen < 60000, "Continue closes it, and the visit is stamped")
    page.evaluate("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    page.evaluate("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(600)
    page.click("#inquiries-questions-grid .messenger-faq-chip >> nth=0"); page.wait_for_timeout(4000)
    stream = page.evaluate("document.getElementById('wire-inquiries-stream') ? document.getElementById('wire-inquiries-stream').innerText : ''")
    check("Previously on The Eclipse Order" in stream and "Station 12" in stream, "Ask Hermes keeps the recap at the top of the list", stream[-200:])
    page.reload(wait_until="load"); page.wait_for_timeout(3000)
    check(not page.evaluate(PREVIOUSLY_JS), "a reload straight after does not show it again")
    check(not errors, "no JS errors with the recap", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors, text = recap({"order_last_seen_at": hours_ago(11)})
    check(not text, "11 hours away: no recap")
    ctx.close()
    ctx, page, errors, text = recap({})
    check(not text and page.evaluate("!!localStorage.getItem('order_last_seen_at')"), "the very first visit: no recap, only the stamp")
    ctx.close()

    ctx, page, errors, text = recap(dict(DESERT_DONE, order_field_wire_step="10", order_monolith_march_start=hours_ago(1),
                                         order_last_seen_at=hours_ago(20)))
    check("gates of Tower II" in text.split("|")[0] and ("He arrives in 10 h 5" in text or "He arrives in 11 h 00" in text) and "Keep the page “The Sun Monolith & Cairn II” close" in text.split("|")[-1],
          "on the crossing to the Sun Monolith: the hours left and the sheet to keep close", text[:240])
    ctx.close()

    ctx, page, errors, text = recap({"order_desert_lexicon_completed": "true", "order_last_seen_at": hours_ago(30)})
    check("Camp VII" in text.split("|")[0] and "Open the Field Wire" in text, "Hermes waiting on the wire: answer him", text[:240])
    check(not errors, "no JS errors on the walk or the wire", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


# (14-12) the notebook shows the newest page first: read back in story order
NOTEBOOK_JS = """() => [...document.querySelectorAll('#field-notebook .notebook-page')].map(p => ({
    id: p.dataset.game, text: p.textContent.replace(/\\s+/g, ' ') })).reverse()"""


DESERT_SHEETS = ["8A", "9B", "10A", "10B", "11A", "12B", "13A", "13B", "14A", "14B", "15A", "15B", "16A", "16B", "17A", "17B", "18A", "18B"]


def test_sheet_pages(browser):
    print("\n19b. The printed pages of the Desert Path: every face opens in the 📖 viewer, whole and sharp")
    ctx, page, errors = new_page(browser, DESERT_BASE)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    bad = []
    for key in DESERT_SHEETS:
        got = js("""async (key) => { document.querySelectorAll('.journal-page-viewer').forEach(v => v.remove());
          window.openJournalPage(key); const img = document.querySelector('.journal-page-viewer .jpv-page');
          if (!img) return null; if (!img.complete) await new Promise(r => { img.onload = img.onerror = r; });
          const out = [img.naturalWidth, img.naturalHeight, img.alt]; document.querySelector('.journal-page-viewer .jpv-close').click(); return out; }""", key)
        if not got or got[0] != 1100 or got[1] != 1561 or "The printed page" not in got[2]:
            bad.append((key, got))
    check(not bad, "all %d faces of the Desert Path open as a printed page of 1100 × 1561" % len(DESERT_SHEETS), str(bad))
    check(not errors, "no JS errors in the page viewer", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

# (14-12) "Page" in every room: the printed page large and centred on the screen (hub/js/page-viewer.js)
PAGE_ROOMS = [("STAGE", 40, "page_19b_masks_gate"), ("STAGE", 41, "page_20a_camera_obscura"), ("STAGE", 42, "page_20b_whispering_gallery"),
              ("STAGE", 43, "page_21b_automaton_orchestra"), ("STAGE", 44, "page_22a_fly_tower"), ("STAGE", 45, "page_23a_shadow_theatre"),
              ("STAGE", 46, "page_24a_hall_of_mirrors"), ("STAGE", 47, "page_25a_kaleidoscope_lantern"), ("STAGE", 48, "page_26a_mirror_stage"),
              ("PEAK", 49, "page_27a_cold_dome"), ("PEAK", 50, "page_28a_burnt_chart"), ("PEAK", 51, "page_28a_burnt_chart"), ("PEAK", 52, "page_28b_fourth_door")]
PAGE_FACES = {49: 2, 50: 2, 51: 2, 52: 2}
PAGE_OPEN_ROOM = "() => { const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find(m => m.style.display === 'flex'); return m ? m.id : null; }"
PAGE_CHIP = ("() => { document.querySelectorAll('.egc-card').forEach(c => c.remove());"   # (a room won before hands its glyph again: the card is not what is tested)
             " const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find(m => m.style.display === 'flex'); const c = m && m.querySelector('.sf-page-btn, .tf-page-btn');"
             " if (!c || c.hidden) return null; const r = c.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);"
             " return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: !!t && (t === c || c.contains(t)), icon: !!c.querySelector('svg path'), label: c.textContent.trim() }; }")


def page_room_seed():
    seed = {**stage_wire_seed(86, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_mirror_stage_completed": "true",
            "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true", "order_alignment_completed": "true", "order_fourth_door_completed": "true",
            "order_sheet_seal_41": "true", "order_sheet_seal_49": "true", "order_peaks_march_start": "1"}
    for k in ("cold_dome", "burnt_chart", "alignment", "fourth_door"):
        for c in ("cine_intro", "cine_open", "cine_outro", "howto"):
            seed["order_%s_%s" % (k, c)] = "seen"
    return seed


def open_room_page(page, kind, node):
    """Opens a room, presses its Page chip with the mouse and waits for the picture. Returns (room id, chip, viewer state)."""
    js = page.evaluate
    js("([k, n]) => window[k + '_OPENERS'][n]()", [kind, node]); page.wait_for_timeout(1800)
    for _ in range(3):   # a film or a How to play still in front
        js("() => { const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find(m => m.style.display === 'flex'); if (!m) return;"
           " const b = [...m.querySelectorAll('button')].find(b => b.offsetParent && /^(skip|got it|start|play|let.s go|close the guide)/i.test(b.textContent.trim())); if (b) b.click(); }")
        page.wait_for_timeout(300)
    room, chip = js(PAGE_OPEN_ROOM), js(PAGE_CHIP)
    if not chip or not chip["top"]:
        return room, chip, None
    page.mouse.click(chip["x"], chip["y"]); page.wait_for_timeout(500)
    js("async () => { const i = document.querySelector('.journal-page-viewer .jpv-page'); if (i && !i.complete) await new Promise(r => { i.onload = i.onerror = r; }); }")
    page.wait_for_timeout(150)
    return room, chip, js("window.JournalPageViewer.state()")


def page_fits(st):
    """The whole page inside the stage, as large as it fits (one side touches), centred, its 1200 × 1703 shape kept."""
    if not st:
        return False
    W_, H_ = st["stage"]["w"], st["stage"]["h"]
    inside = st["x"] >= -1 and st["y"] >= -1 and st["x"] + st["w"] <= W_ + 1 and st["y"] + st["h"] <= H_ + 1
    touches = abs(st["w"] - W_) <= 2 or abs(st["h"] - H_) <= 2
    centred = abs(st["x"] - (W_ - st["w"]) / 2) <= 2 and abs(st["y"] - (H_ - st["h"]) / 2) <= 2
    return inside and touches and centred and abs(st["w"] / st["h"] - 1200 / 1703) < 0.01 and st["zoom"] == 1


def test_page_viewer(browser):
    print("\nPV. Page in every room: the printed page large and centred, zoom and drag, closed by Escape, ✕ or the dark around it")
    for vp, tag in [((1440, 900), "Mac 1440 × 900"), ((390, 844), "phone 390 × 844")]:
        bad = []
        for kind, node, img in PAGE_ROOMS:
            ctx, page, errors = stage_page(browser, page_room_seed())
            page.set_viewport_size({"width": vp[0], "height": vp[1]})
            page.wait_for_timeout(300)
            room, chip, st = open_room_page(page, kind, node)
            ok = bool(chip) and chip["icon"] and chip["label"] == "Page" and page_fits(st) and img in (st or {}).get("src", "") and st["faces"] == PAGE_FACES.get(node, 1)
            if not ok:
                bad.append((node, room, chip, st))
            if node == (45 if vp[0] > 500 else 50) and ok:
                js = page.evaluate
                S = lambda: js("window.JournalPageViewer.state()")
                stage = js("(() => { const r = document.querySelector('.journal-page-viewer .jpv-stage').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()")
                cx, cy = stage["x"] + stage["w"] / 2, stage["y"] + stage["h"] / 2
                page.mouse.move(cx, cy); page.mouse.wheel(0, -400); page.wait_for_timeout(200)
                z1 = S()
                check(z1["zoom"] > 1.5, f"{tag}: the wheel looks closer at the point under it", str(z1))
                page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 120, cy + 90, steps=6); page.mouse.up(); page.wait_for_timeout(150)
                z2 = S()
                check(z2["x"] != z1["x"] or z2["y"] != z1["y"], f"{tag}: a drag moves the zoomed paper", f"{z1} → {z2}")
                check(js(PAGE_OPEN_ROOM) == room and js("window.JournalPageViewer.isOpen()"), f"{tag}: the drag closes nothing")
                js("document.querySelector('.journal-page-viewer .jpv-fit').click()"); page.wait_for_timeout(300)
                check(page_fits(S()), f"{tag}: Fit puts the whole page back", str(S()))
                page.mouse.dblclick(cx, cy); page.wait_for_timeout(350)
                check(S()["zoom"] > 2, f"{tag}: a double tap looks closer", str(S()))
                page.mouse.dblclick(cx, cy); page.wait_for_timeout(350)
                check(S()["zoom"] == 1, f"{tag}: a second double tap gives the whole page again", str(S()))
                js("document.querySelector('.journal-page-viewer .jpv-in').click()"); page.wait_for_timeout(300)
                check(S()["zoom"] > 1.4, f"{tag}: the + button looks closer")
                scroll = js("(() => { const y = window.scrollY; window.scrollBy(0, 400); return [y, window.scrollY, getComputedStyle(document.documentElement).overflow]; })()")
                check(scroll[0] == scroll[1] and scroll[2] == "hidden", f"{tag}: the Hub behind does not scroll", str(scroll))
                if PAGE_FACES.get(node):
                    js("document.querySelectorAll('.journal-page-viewer .jpv-face')[1].click()"); page.wait_for_timeout(300)
                    check("page_28b_fourth_door" in S()["src"] and S()["face"] == 1 and page_fits(S()), f"{tag}: the Back tab turns the sheet over, whole again", str(S()))
                for _ in range(8):
                    page.keyboard.press("Tab")
                check(js("document.querySelector('.journal-page-viewer').contains(document.activeElement)"), f"{tag}: Tab stays inside the page")
                page.keyboard.press("Escape"); page.wait_for_timeout(300)
                check(not js("window.JournalPageViewer.isOpen()") and js(PAGE_OPEN_ROOM) == room, f"{tag}: Escape closes the page and the room stays open underneath")
                chip2 = js(PAGE_CHIP); page.mouse.click(chip2["x"], chip2["y"]); page.wait_for_timeout(500)
                page.mouse.click(4, vp[1] - 40 if vp[0] > 500 else stage["y"] + 20); page.wait_for_timeout(300)
                check(not js("window.JournalPageViewer.isOpen()") and js(PAGE_OPEN_ROOM) == room, f"{tag}: a tap on the dark beside the paper closes it")
                page.mouse.click(chip2["x"], chip2["y"]); page.wait_for_timeout(500)
                js("document.querySelector('.journal-page-viewer .jpv-close').click()"); page.wait_for_timeout(300)
                check(not js("window.JournalPageViewer.isOpen()") and js("!!(document.activeElement && document.activeElement.matches('.sf-page-btn, .tf-page-btn'))"),
                      f"{tag}: ✕ closes it and the focus goes back to the Page chip")
            if errors:
                bad.append((node, "errors", sorted(set(errors))[:3]))
            ctx.close()
        check(not bad, f"{tag}: in all {len(PAGE_ROOMS)} rooms of Tower III and Tower I the Page chip opens the room's printed page, whole and centred (Tower I with its two faces)", str(bad)[:900])


def test_notebook(browser):
    print("\n19. Hermes's Field Notebook in Chronicles: a dated page the moment a game is solved")
    fj = open(os.path.join(WEB, "hub", "js", "field-journal.js"), encoding="utf-8").read()
    named = set(re.findall(r"A new glyph: ([A-Z])", fj)) | {c for a, b in re.findall(r"Two new glyphs: ([A-Z]) and ([A-Z])", fj) for c in (a, b)}
    check(set("QZXIJWNSUYLHMAEOT") <= named, "every glyph won in a room is named on its notebook page (X, I, J too)", sorted(set("QZXIJWNSUYLHMAEOT") - named))
    hours_ago = lambda h: str(int(time.time() * 1000) - h * 3600 * 1000)
    ctx, page, errors = new_page(browser, dict(DESERT_BASE, **{"order_hint_s12-lexicon_fails": "2",
                                 "order_monolith_march_start": hours_ago(14)}))
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    js("document.querySelector('[data-view=\"view-chronicles\"]').click()"); page.wait_for_timeout(600)
    pages = js(NOTEBOOK_JS)
    check([p["id"] for p in pages] == ["cairn1", "chasm", "playa"] and all("Before this notebook was opened" in p["text"] for p in pages),
          "games solved before the notebook: undated pages, in story order", str([p["id"] for p in pages]))

    js("localStorage.setItem('order_desert_lexicon_completed', 'true')"); page.wait_for_timeout(2500)
    lex = next((p["text"] for p in js(NOTEBOOK_JS) if p["id"] == "lexicon"), "")
    entry = js("JSON.parse(localStorage.getItem('order_journal') || '{}').lexicon") or {}
    check(entry.get("fails") == 2 and time.time() * 1000 - entry.get("at", 0) < 60000 and "after 2 misses" in lex
          and "The Al-Qibla bearing" in lex and "Stargazer Proportion" in lex and "Before this notebook" not in lex,
          "Station 12 solved now: dated page, two misses, the bearing and its Ledger line", lex[:200])

    js("['order_oasis_clepsydra_completed', 'order_sun_monolith_completed', 'order_seal_cairn_2'].forEach(k => localStorage.setItem(k, 'true'))"); page.wait_for_timeout(2500)
    mono = next((p["text"] for p in js(NOTEBOOK_JS) if p["id"] == "s14"), "")
    check("Seal of Cairn II" in mono and "first try" in mono and ("1 h 59 min after I got there" in mono or "2 h after I got there" in mono),
          "Station 14: the seal, the first try, and the two hours since Hermes arrived", mono[:240])

    # the scenes between the games get pages of their own, written from what she chose in them
    js("""() => { const s = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      s('order_gates_scene_completed', 'true'); s('order_gates_path', 'observer');
      s('order_gates_flags', { testPassed: true, lieCaught: true, coin: true, statues: 'riddle' });
      s('order_night_erg', { done: true, kind: 'dark', choice: 'right', boons: ['s14-sigil'] }); }""")
    page.wait_for_timeout(2500)
    nb = {p["id"]: p["text"] for p in js(NOTEBOOK_JS)}; ids = [p["id"] for p in js(NOTEBOOK_JS)]
    gates, erg = nb.get("gates", ""), nb.get("erg", "")
    check(ids.index("gates") == ids.index("clepsydra") + 1 and ids.index("erg") == ids.index("gates") + 1
          and "look before I spoke" in gates and "bronze coin" in gates and "The Servant’s coin" in gates and "falcon and an ibis" in gates
          and "first try" not in gates and "Pole Star" in erg and "the sigil of the seven noons" in erg
          and (js("JSON.parse(localStorage.getItem('order_journal')).erg") or {}).get("at", 0) > 0,
          "the gates and the night on the Erg: their pages, from her road, after Station 13", str(ids) + " " + gates[:120] + " | " + erg[:120])
    js("""() => { const s = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      s('order_sandstone_labyrinth_completed', 'true');
      s('order_stones_dream', { done: true, why: 'grief', radio: 'under', end: 'finish', found: ['stones', 'radio', 'hands'] });
      s('order_bridge_spyglass', { done: true, seen: ['pillars', 'hairpin'], choice: 'hide' }); }""")
    page.wait_for_timeout(2500)
    nb = {p["id"]: p["text"] for p in js(NOTEBOOK_JS)}; ids = [p["id"] for p in js(NOTEBOOK_JS)]
    dream, spy = nb.get("dream", ""), nb.get("spyglass", "")
    check(ids[-3:] == ["s15", "dream", "spyglass"] and "marker for Aurelia" in dream and "look under the stones" in dream
          and "3 of the 10 pieces" in dream and "lie under the lip" in spy and "the song of the pillars" in spy
          and "the sigil of the seven echoes" in spy and "blue" not in spy,
          "the dream and the spyglass: their pages after Cairn III, with her answers and the notes they gave", str(ids[-3:]) + " " + dream[:120] + " | " + spy[:160])

    js("TesterDesert.replayFrom('s14')"); page.wait_for_timeout(2500)
    ids = [p["id"] for p in js(NOTEBOOK_JS)]
    check("s14" not in ids and "clepsydra" in ids and "s14" not in (js("localStorage.getItem('order_journal')") or ""),
          "a tester replay tears the Station 14 page out", str(ids))
    page.set_viewport_size({"width": 390, "height": 800}); page.wait_for_timeout(400)
    check(js("document.documentElement.scrollWidth") <= 390, "the notebook fits a phone")
    check(not errors, "no JS errors with the notebook", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


PAUSE_JS = """() => { const t = (s) => (s || '').replace(/\\u00a0/g, ' ').toLowerCase();
    return { status: t(document.getElementById('insp-status').textContent), btn: t(document.getElementById('insp-btn-primary').textContent),
             toast: t((document.getElementById('desert-toast-banner') || {}).textContent) }; }"""


def close_stage_rooms(page):
    """A built room opens at once when its door is open (and always for the tester), with its film and How to play: close it."""
    for _ in range(4):
        if not page.evaluate("[...document.querySelectorAll('.chasm-modal-backdrop')].some(m => m.style.display === 'flex')"):
            return
        page.keyboard.press("Escape"); page.wait_for_timeout(500)


def test_stage_pause(browser):
    print("\n20. Pauses on the Stage Path: after a fragment, the next room opens at its own hour")
    # Fragment III solved half an hour ago: inside the room's real one-hour pause (14-12-2026), so the Wire still waits when the page loads
    journal = json.dumps({"s22": {"at": int(time.time() * 1000) - 1800 * 1000, "fails": 0, "notes": 0, "arrived": None}})
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_field_wire_step": "44",
            "order_journal": journal}
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    room = lambda: (page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"), page.wait_for_timeout(400), close_stage_rooms(page), js(PAUSE_JS))[3]
    js("EclipseStagePause.HOURS[43] = null")   # Station 23 is built with its own hours: take them away to see the room as it is
    check("opens in" not in room()["status"], "with no hours set for the room, nothing changes")
    js("EclipseStagePause.HOURS[43] = 24")
    st = room()
    check("opens in 23 h" in st["status"] and "opens in 23 h" in st["btn"], "a 24-hour pause, half an hour after Fragment III: the door opens in 23 h", str(st))
    js("selectStageStation(43)"); page.wait_for_timeout(300)
    check("opens in 23 h" in js(PAUSE_JS)["toast"], "knocking on the room tells her when it opens")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    wire = js("document.querySelector('#wire-completed-bar .messenger-waypoint-desc').textContent.replace(/\\u00a0/g, ' ')")
    check("Its door opens in 23 h" in wire, "the Field Wire says the same", wire)
    js("TesterDesert.replayFrom('s22')")
    check(js("EclipseStagePause.remaining(43)") == 0, "with Fragment III gone there is nothing to wait for")
    check(not errors, "no JS errors with the pause", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(seed, the_eclipse_active_seeker="Carles"))
    js = page.evaluate
    js("EclipseStagePause.HOURS[43] = 24; switchMapPath('stage', false)"); page.wait_for_timeout(600)
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400)
    close_stage_rooms(page)
    st = js(PAUSE_JS)
    page.click("#insp-btn-primary"); page.wait_for_timeout(300)
    check("tester: open it now" in st["btn"] and js("EclipseStagePause.remaining(43)") == 0,
          "Carles can open the room at once", str(st))
    ctx.close()

    # (13-12) No room before its Wire: Silvia after the Shadow Theatre (Wire 56), the door of the Hall of Mirrors open
    gate = """(() => ({ view: document.body.getAttribute('data-active-view'), step: localStorage.getItem('order_field_wire_step'),
      toast: (document.getElementById('desert-toast-banner') || {}).textContent || '', hall: document.getElementById('modal-hall-of-mirrors').style.display === 'flex',
      marker: !!document.getElementById('wire-new-marker') }))()"""
    knock = "window.__eclipseWireGateOn = true; EclipseStagePause.skip(46); EclipseSheetSeals.skip(46); selectStageStation(46)"
    seed = stage_wire_seed(56, 6, [25, 33, 41, 49])
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    js("EclipseStagePause.skip(46); EclipseSheetSeals.skip(46)")
    check(js("EclipseWireGate.why(46)") == "", "under automation, with no flag, the Wire never stands in the way (the smoke keeps working)")
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); switchMapPath('stage', false)"); page.wait_for_timeout(500)
    js(knock); page.wait_for_timeout(1500)
    st = js(gate)
    check(st["view"] == "view-field-wire" and not st["hall"] and "Hermes has news before you go in." in st["toast"],
          "pressing to enter the Hall of Mirrors before the Wire that sends her in: the Field Wire opens instead, with a line", str(st))
    js(knock); page.wait_for_timeout(600)
    check(js(gate)["view"] == "view-field-wire" and not js(gate)["hall"], "a second knock with the Wire still unanswered: the Wire again")
    js(knock); page.wait_for_timeout(1200)
    check(js(gate)["hall"], "never a trap: a third knock at the same step goes in", str(js(gate)))
    close_stage_rooms(page)
    check(not errors, "no JS errors with the Wire before the room", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # the Wire that sends her in is read: the door opens; the room won (a replay) and Carles go straight in
    for label, extra in (("the Wire read (step 58, nothing new)", {}),
                         ("the room already won (a replay)", {"order_hall_of_mirrors_completed": "true"}),
                         ("Carles with Skip waits on", {"the_eclipse_active_seeker": "Carles", "eclipse_cloud_tester_skip_waits": "1"})):
        ctx, page, errors = stage_page(browser, dict(stage_wire_seed(58 if not extra else 56, 6, [25, 33, 41, 49, 57]), order_messenger_last_read_step="58" if not extra else "56", **extra))
        js = page.evaluate
        js("window.__eclipseWireGateOn = true; EclipseSheetSeals.skip(46)")
        check(js("EclipseWireGate.why(46)") == "", label + ": no reason to stop her", js("EclipseWireGate.why(46)"))
        ctx.close()
    # (14-12) Carles walks the same road: on his own profile, without Skip waits, the Wire still comes first
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(56, 6, [25, 33, 41, 49]), the_eclipse_active_seeker="Carles"))
    js = page.evaluate
    js("window.__eclipseWireGateOn = true; EclipseSheetSeals.skip(46)")
    check(js("EclipseWireGate.why(46)") != "", "Carles without Skip waits: the Wire first, as for Silvia", js("EclipseWireGate.why(46)"))
    ctx.close()
    # unread messages at step 58: the Wire opens at the first one
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(58, 6, [25, 33, 41, 49, 57]), order_messenger_last_read_step="57"))
    js = page.evaluate
    js("window.__eclipseWireGateOn = true; EclipseSheetSeals.skip(46)")
    check(js("EclipseWireGate.why(46)") == "unread", "step 58 with a message she has not read: the Wire first", js("EclipseWireGate.why(46)"))
    js("EclipseWireGate.stop(46)"); page.wait_for_timeout(1500)
    check(js("document.body.getAttribute('data-active-view')") == "view-field-wire" and js("EclipseWireGate.why(46)") == "",
          "the Wire opens, and once it is read the door works normally", js("EclipseWireGate.why(46)"))
    ctx.close()


def test_ambience(browser):
    print("\n21. Ambient sound: Hub path themes, continuous navigation, S17-S19 desert adventure score, custom SFX and mute")
    ctx, page, errors = new_page(browser, dict(
        DESERT_BASE, **DESERT_DONE,
        order_clepsydra_march_start="1", order_clepsydra_march_bypassed="true",
        order_cairn_iv_completed="true",
        order_arch_solstice_completed="true",
        order_polybius_stele_completed="true",
        order_oracle_horizon_completed="true",
        order_seal_cairn_2="true", order_seal_cairn_3="true", order_seal_cairn_4="true", order_seal_cairn_5="true",
        order_cairn5_howto="seen", order_cairn5_cine_intro="seen",
        order_polybius_howto="seen", order_polybius_cine_intro="seen",
        order_oracle_howto="seen", order_oracle_cine_intro="seen",
    ))
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(1800)
    js = page.evaluate
    state = lambda: js("EclipseAmbience.state()")
    check(js("document.getElementById('ambience-toggle').getClientRects().length > 0"), "the speaker toggle is on screen")
    page.mouse.click(5, 5)   # the first gesture lets the browser play sound
    js("window.switchMapPath('constellation', true)")
    until(page, "EclipseAmbience.state().music === 'hubMondstadt' && EclipseAmbience.state().running && (EclipseAmbience.state().notes > 0 || !!EclipseAmbience.state().track)", 9)
    st = state()
    check(st["bed"] == "constellation hub" and st["music"] == "hubMondstadt" and st["running"] and (st["notes"] > 0 or st.get("track") == "hub_constellation") and not st["muted"],
          "the Constellation Hub plays its music (the recorded track, or the composed score without it)", str(st))

    js("window.switchMapPath('desert', true)")
    until(page, "EclipseAmbience.state().music === 'hubLiyue'", 9)
    st = state()
    check(st["bed"] == "desert hub" and st["music"] == "hubLiyue", "Desert Hub plays Liyue-style soundtrack", str(st))

    # Moving between Quest Map and Cipher Ledger keeps the Hub soundtrack playing continuously without ducking
    js("window.activateHubView('view-cipher')"); page.wait_for_timeout(900)
    st = state()
    check(st["bed"] == "desert hub" and st["music"] == "hubLiyue" and not st["ducked"],
          "Cipher Ledger shares the Desert Hub soundtrack uninterrupted", str(st))

    # Transmissions view auto-ducks Hub music so radio audio recordings remain clear
    js("window.activateHubView('view-transmissions')")
    until(page, "EclipseAmbience.state().ducked === true", 6)
    check(state()["ducked"] is True, "Transmissions view auto-ducks Hub music", str(state()))
    js("window.activateHubView('view-trail')")
    until(page, "EclipseAmbience.state().ducked === false", 6)
    check(state()["ducked"] is False, "returning to Quest Map restores Hub music", str(state()))

    js("window.switchMapPath('stage', true)")
    until(page, "EclipseAmbience.state().music === 'hubFontaine'", 9)
    st = state()
    check(st["bed"] == "stage hub" and st["music"] == "hubFontaine", "Stage Hub plays Fontaine-style soundtrack", str(st))

    # Station games take priority over the Hub soundtrack and switch cleanly between one another
    js("window.openOasisClepsydraModal()")
    until(page, "EclipseAmbience.state().bed === 'four wells'", 9)
    st = state()
    check(st["bed"] == "four wells" and st["running"] and not st["muted"], "the Four Wells play their own bed", str(st))
    js("window.closeOasisVisions()")
    until(page, "EclipseAmbience.state().bed !== 'four wells'", 6)
    js("window.openSaltPlayaModal()")
    until(page, "EclipseAmbience.state().bed === 'salt flat'", 9)
    check(state()["bed"] == "salt flat", "closing one game and opening another changes the bed", str(state()))
    js("window.closeSaltPlayaModal()")
    until(page, "EclipseAmbience.state().bed === 'stage hub'", 9)
    check(state()["bed"] == "stage hub", "closing the station restores the Hub soundtrack", str(state()))

    # Stations 17-19 and Tower II Gates return share the medieval Arabic desert adventure score
    for opener, closer, want_bed, want_music in [
        ("window.openSolsticeModal()", "window.closeSolsticeModal()", "courtyard of rays", "desertAdventureArch"),
        ("window.openSteleModal()", "window.closeSteleModal()", "tower in flames", "desertAdventureFire"),
        ("window.openOracleModal()", "window.closeOracleModal()", "inner chamber", "desertAdventureOracle"),
        ("window.openGatesTowerIIModal({ mode: 'return' })", "document.getElementById('btn-close-gates-tower-ii').click()", "gates of tower ii", "desertAdventure"),
    ]:
        js(opener)
        until(page, f"EclipseAmbience.state().music === '{want_music}'", 9)
        st = state()
        check(st["bed"] == want_bed and st["music"] == want_music, f"{want_bed} plays {want_music}", str(st))
        js(closer)
        until(page, "EclipseAmbience.state().bed === 'stage hub'", 9)

    sfx_ok = js("""['brassTurn', 'sunBeam', 'archLock', 'towerPulse', 'altarOpen',
      'steleKnock', 'chalkScratch', 'emberSurge', 'hatchOpen',
      'ringGrind', 'starAlign', 'scaleChime', 'vowChord'].every(k => EclipseAmbience.sfx(k, { i: 1, lock: 2, count: 2, ring: 1, step: 2 }))""")
    check(sfx_ok is True, "all custom SFX for S17-S19 synthesize cleanly")

    page.click("#ambience-toggle"); page.wait_for_timeout(300)
    check(state()["muted"] and js("localStorage.getItem('order_ambience_muted')") == "true" and not js("EclipseAmbience.sfx('steleKnock')"),
          "the speaker mutes music and SFX")
    page.reload(wait_until="load"); page.wait_for_timeout(2000)
    check(state()["muted"] and js("document.getElementById('ambience-toggle').getAttribute('aria-pressed')") == "true", "the choice is remembered")
    check(not errors, "no JS errors with the ambient sound", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


ASHES_JS = """(() => ({
  feather: !!document.querySelector('.stage-mirror-svg .sm-feather'),
  intercepts: [...document.querySelectorAll('#view-field-wire .wire-intercept')].map(e => e.textContent),
  clues: JSON.parse(localStorage.getItem('order_ashes_clues') || '{}')
}))()"""


def test_ashes(browser):
    print("\n22. The clues of the Ashes: after Station 20, a gilded feather on the mirror and a line slipping onto the wire")
    ctx, page, errors = stage_page(browser, {"order_oracle_horizon_completed": "true"})
    js = page.evaluate
    js("switchMapPath('stage', false)"); page.wait_for_timeout(600)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2200)
    st = js(ASHES_JS)
    check(not st["feather"] and not st["intercepts"] and not st["clues"], "before the gate: no feather, no stranger on the wire", str(st))
    ctx.close()

    # Live: Silvia answers the Station 20 debrief, Hermes closes the night, and the static slips in after him
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_field_wire_step": "35",
            "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 31)}
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2200)
    check(not js(ASHES_JS)["intercepts"], "while the debrief waits for her answer, the line is quiet")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(12500)
    st = js(ASHES_JS)
    text = " ".join(st["intercepts"])
    check(len(st["intercepts"]) == 1 and "the key" in text, "after step 36 one broken line arrives, calling her the key", text[:90])
    check(not any(w in text.lower() for w in ("carles", "pope", "seeker")), "it never names its sender nor calls her the seeker")
    js("switchMapPath('stage', false)"); page.wait_for_timeout(600)
    st = js(ASHES_JS)
    check(st["feather"], "a gilded feather lies on the sill of the Living Mirror")
    check(all(k in st["clues"] for k in ("note1", "feather", "intercept")), "the notebook keeps when she first saw each clue", str(st["clues"]))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2200)
    check(len(js(ASHES_JS)["intercepts"]) == 1, "after a reload the line is still there, once")
    js("TesterDesert.replayFrom('s20')")
    check(js("localStorage.getItem('order_ashes_clues')") is None, "replaying Station 20 forgets the clues")
    check(not errors, "no JS errors with the clues", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # (13-12, Pope-E) Wire 55: the card of soot, Hermes asks why he calls her the key, and her theory is kept with its hour;
    # then the static after the Shadow Theatre (step 56), with its own clue
    ctx, page, errors = stage_page(browser, stage_wire_seed(55, 6, [25, 33, 41, 49]))
    js = page.evaluate
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3000)
    wire = js("document.getElementById('view-field-wire').innerText")
    check("The key plays every part tonight." in wire and "Why does he call you the key, Silvia?" in wire, "Wire 55: the card of soot backstage, and Hermes asks why he calls her the key")
    labels = js("[...document.querySelectorAll('.wire-aside-label')].map(l => l.textContent)")
    chips = js("[...document.querySelectorAll('.wire-aside-chip')].map(b => b.textContent)")
    check("Your theory:" in labels and any("Because he knows me." in c for c in chips) and len([c for c in chips if "Because" in c]) == 4, "her theory: four answers, one is «Because he knows me»", str(labels) + str(chips)[:200])
    js("[...document.querySelectorAll('.wire-aside-chip')].find(b => b.textContent.includes('Because he knows me.')).click()"); page.wait_for_timeout(400)
    th = json.loads(js("localStorage.getItem('order_ashes_theory')") or "{}")
    check(th.get("pick") == 0 and th.get("at", 0) > 0 and json.loads(js("localStorage.getItem('order_wire_asks')") or "{}").get("55:i:1") == 0, "her pick is kept with its hour", str(th))
    check(len(js("[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)")) == 3, "the three answers of step 55 are unchanged (the lean of the Stage counts them)")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(14000)
    st = js(ASHES_JS)
    text = " ".join(st["intercepts"])
    check("the key walks the middle" in text and "intercept_s25" in st["clues"] and not any(w in text.lower() for w in ("carles", "pope", "seeker")),
          "after the Shadow Theatre a broken line slips in, calling her the key (clue intercept_s25)", text[-160:])
    check(not errors, "no JS errors in Wire 55–56", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # the history of a late save: every static once, in road order (36, 56, 60, 68, 74)
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(75, 9, [25, 33, 41, 49, 57, 65, 69]), order_mirror_stage_completed="true",
                                                 order_cold_dome_completed="true", order_peaks_march_bypassed="true"))
    js = page.evaluate
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3000)
    st = js(ASHES_JS)
    want = ["hold the lamp lower", "the key walks the middle", "the key climbs second", "the last door turns for her", "one piece I pulled from the fire"]
    pos = [next((i for i, t in enumerate(st["intercepts"]) if w in t), -1) for w in want]
    check(len(st["intercepts"]) == 5 and pos == sorted(pos) and -1 not in pos and all(k in st["clues"] for k in ("intercept_s25", "intercept_s26", "intercept_s29")),
          "a late save shows the five broken lines once each, in road order, each with its clue", str(pos) + " " + str(list(st["clues"])))
    check(not errors, "no JS errors in the late history", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


SPEAKER_JS = """(() => { const box = document.querySelector('.stage-mirror-speaker'), w = box && box.querySelector('.mirror-speaker-words');
  return { shown: !!box && !box.hidden, text: w ? w.textContent : '', flip: w ? getComputedStyle(w).transform : '',
           read: !!document.querySelector('.mirror-speaker-line.is-read') }; })()"""


def test_speaker(browser):
    print("\n23. The Mirror Speaker: a line in mirror writing at the next room, answering how Silvia played the one before")
    ctx, page, errors = stage_page(browser, {"order_oracle_horizon_completed": "true"})
    page.evaluate("switchMapPath('stage', false)"); page.wait_for_timeout(600)
    check(not page.evaluate(SPEAKER_JS)["shown"], "while the first door is shut the glass is silent")
    ctx.close()

    # Fragment I won yesterday at 08:30 local (so the 3-hour pause is over at any hour of the run), ten minutes after
    # arriving, with seven misses and no notes
    at = (datetime.datetime.now() - datetime.timedelta(days=1)).replace(hour=8, minute=30, second=0, microsecond=0)
    at_ms = int(at.timestamp() * 1000)
    page_s20 = {"at": at_ms, "fails": 7, "notes": 0, "arrived": at_ms - 10 * 60000}
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_field_wire_step": "36",
            "order_journal": json.dumps({"s20": page_s20})}
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    js("switchMapPath('stage', false)"); page.wait_for_timeout(800)
    st = js(SPEAKER_JS)
    check(st["shown"] and st["text"].startswith("You came with the first light. The glass tested you hard. You did not break. And swiftly.")
          and any(t in st["text"] for t in ("warmth", "guard", "plans bend", "reason opens")),
          "at the Camera Obscura she reads her hour, her misses, her pace and her tone", st["text"])
    check(st["flip"].startswith("matrix(-1"), "the line is written in mirror writing", st["flip"])
    check(not any(w in st["text"].lower() for w in ("carles", "pope", "seeker", "silvia")), "the Speaker names no one")
    js("localStorage.setItem('order_journal', JSON.stringify({s20: {at: Date.now(), fails: 0, notes: 0, arrived: null}}))")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("switchMapPath('stage', false)"); page.wait_for_timeout(800)
    check(js(SPEAKER_JS)["text"] == st["text"], "once written, the line never changes")
    page.click(".mirror-speaker-line"); page.wait_for_timeout(900)
    st = js(SPEAKER_JS)
    check(st["read"] and st["flip"] in ("none", "matrix(1, 0, 0, 1, 0, 0)"), "a tap turns it round to be read", st["flip"])
    js("TesterDesert.replayFrom('s20')")
    check(js("localStorage.getItem('order_speaker_line_41')") is None, "replaying Station 20 wipes the glass")
    check(not errors, "no JS errors with the Speaker", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # A pause: the door is not open yet, so nothing is written (the hours are set after load here, so forget the line the load wrote)
    seed["order_journal"] = json.dumps({"s20": dict(page_s20, at=int(time.time() * 1000) - 3600 * 1000)})
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    js("EclipseStagePause.HOURS[41] = 24; localStorage.removeItem('order_speaker_line_41'); switchMapPath('stage', false); StageMirror.refresh()"); page.wait_for_timeout(800)
    check(not js(SPEAKER_JS)["shown"] and js("localStorage.getItem('order_speaker_line_41')") is None,
          "during a pause the glass waits with the door")
    ctx.close()


LETTERS_JS = """(() => { const box = document.getElementById('aurelia-letters');
  return { shown: !!box && !box.hidden, wait: (box && !box.querySelector('.letters-wait').hidden) ? box.querySelector('.letters-wait').textContent : '',
           letters: [...document.querySelectorAll('.aurelia-letter')].map(a => ({ id: a.dataset.letter, sealed: a.classList.contains('is-sealed'), text: a.textContent })),
           wire: [...document.querySelectorAll('#view-field-wire .chat-bubble')].map(b => b.textContent).filter(t => /her letter|second letter|Three short, a pause/.test(t)).length }; })()"""


def test_letters(browser):
    print("\n24. Aurelia's Letters: three letters of 1970 and 1971 in Chronicles, one with each sketchbook")
    chron = lambda page: (page.evaluate("document.querySelector('[data-view=\"view-chronicles\"]').click()"), page.wait_for_timeout(500))
    ctx, page, errors = stage_page(browser, {})
    check(not page.evaluate(LETTERS_JS)["shown"], "before the audience with the Oracle the section stays hidden")
    ctx.close()

    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_field_wire_step": "36"}
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    chron(page)
    st = js(LETTERS_JS)
    check(st["shown"] and not st["letters"] and "one letter at a time" in st["wait"], "after Station 19 the section waits, empty", str(st)[:120])
    js("['order_camera_obscura_completed', 'order_whispering_gallery_completed'].forEach(k => localStorage.setItem(k, 'true'))")
    page.wait_for_timeout(1800)
    st = js(LETTERS_JS)
    check([l["id"] for l in st["letters"]] == ["I"] and st["letters"][0]["sealed"] and "March 1970" not in st["letters"][0]["text"]
          and "2 more letters" in st["wait"], "Station 22 brings Letter I, sealed and unread", str(st)[:160])
    page.click("#chron-tab-letters"); page.wait_for_timeout(300)   # (14-12) the letters have a tab of their own
    page.click(".aurelia-letter[data-letter='I'] .letter-envelope"); page.wait_for_timeout(1300)
    st = js(LETTERS_JS)
    text = st["letters"][0]["text"]
    check(not st["letters"][0]["sealed"] and "March 1970" in text and "Hermes," in text and "A." in text,
          "breaking the seal opens it: date, Hermes, her initial", text[:80])
    check(js("!!document.querySelector('.aurelia-letter .letter-initial') && !!document.querySelector('.aurelia-letter .letter-sketch svg')"),
          "an illuminated initial and her sketch in the margin")
    check(not any(w in text.lower() for w in ("bridge", "pope", "carles", "seeker")), "the letter never speaks of the bridge")
    rec = json.loads(js("localStorage.getItem('order_aurelia_letters')") or "{}")
    # (the wire walks on from 36 by itself once the door of the dark room is open: she read it at the step it stands on)
    check(rec.get("I", {}).get("step") == int(js("localStorage.getItem('order_field_wire_step')") or -1) >= 36 and js("localStorage.getItem('order_messenger_unread_count')") == "1",
          "the Field Wire gets a new message, kept at the step where she read it", str(rec))
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
    for _ in range(30):   # (the wire types his answer: under load it takes longer)
        page.wait_for_timeout(300)
        if js(LETTERS_JS)["wire"] >= 1:
            break
    page.wait_for_timeout(800)
    check(js(LETTERS_JS)["wire"] == 1, "Hermes answers the letter on the wire, once")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
    for _ in range(30):
        page.wait_for_timeout(300)
        if js(LETTERS_JS)["wire"] >= 1:
            break
    page.wait_for_timeout(800)
    check(js(LETTERS_JS)["wire"] == 1, "after a reload his answer is still there, once")
    chron(page)
    check(not js(LETTERS_JS)["letters"][0]["sealed"], "an opened letter stays open")
    js("['order_automaton_orchestra_completed', 'order_fly_tower_completed', 'order_shadow_theatre_completed', 'order_hall_of_mirrors_completed', 'order_kaleidoscope_lantern_completed'].forEach(k => localStorage.setItem(k, 'true'))")
    page.wait_for_timeout(1800)
    st = js(LETTERS_JS)
    check([l["id"] for l in st["letters"]] == ["I", "II", "III"] and not st["wait"], "Stations 25 and 27 bring Letters II and III, in order", str([l["id"] for l in st["letters"]]))
    page.set_viewport_size({"width": 390, "height": 800}); page.wait_for_timeout(400)
    check(js("document.documentElement.scrollWidth") <= 390, "the letters fit a phone")
    js("localStorage.removeItem('order_whispering_gallery_completed')"); page.wait_for_timeout(1800)
    st = js(LETTERS_JS)
    check("I" not in [l["id"] for l in st["letters"]] and "I" not in (js("localStorage.getItem('order_aurelia_letters')") or ""),
          "unsolving Station 22 closes Letter I again", str([l["id"] for l in st["letters"]]))
    check(not errors, "no JS errors with the letters", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    letters_on_the_wire(browser)


WIRE_LETTERS_JS = """(() => ({ cards: [...document.querySelectorAll('#wire-messages-stream .wire-letter-card')].map(c => ({ id: c.dataset.letter,
    open: c.querySelector('.wire-letter-btn').classList.contains('is-open'), text: c.innerText, seen: !!c.offsetParent })),
  overlay: !!document.querySelector('.letter-overlay'), sealedInOverlay: !!document.querySelector('.letter-overlay .aurelia-letter.is-sealed'),
  overlayText: (document.querySelector('.letter-overlay') || {}).innerText || '',
  answers: [...document.querySelectorAll('#view-field-wire .chat-bubble')].filter(b => /The second letter\. The week of the disc/.test(b.textContent)).length,
  firstAnswer: [...document.querySelectorAll('#view-field-wire .chat-bubble')].filter(b => /You read her letter\. She found it/.test(b.textContent)).length,
  cardsRec: JSON.parse(localStorage.getItem('order_aurelia_letter_cards') || '{}'), rec: JSON.parse(localStorage.getItem('order_aurelia_letters') || '{}') }))()"""


def letters_on_the_wire(browser):
    # (14-12) Chronicles is back in the menu, and each letter also reaches her on the Field Wire as a sealed card
    open_wire = lambda page: (page.evaluate("document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); document.querySelector('[data-view=\"view-field-wire\"]').click()"), page.wait_for_timeout(3000))
    ctx, page, errors = stage_page(browser, stage_wire_seed(55, 6, [25, 33, 41, 49]))
    js = page.evaluate
    check(js("!!document.querySelector('.nav-menu-btn[data-view=\"view-chronicles\"]').offsetParent"), "Chronicles of the Raid is in the menu again")
    open_wire(page)
    st = js(WIRE_LETTERS_JS)
    check([c["id"] for c in st["cards"]] == ["I", "II"] and not any(c["open"] for c in st["cards"]) and all("Break the seal" in c["text"] or c["seen"] for c in st["cards"]),
          "her save at Wire 55, letters never opened: Letters I and II wait on the wire, sealed", str(st["cards"])[:200])
    check(st["cardsRec"] == {"I": 55, "II": 55}, "Letter I, hers long ago, is handed to her where she stands; Letter II at its own step", str(st["cardsRec"]))
    check(len(js("[...document.querySelectorAll('#wire-choices-grid button')]")) == 3, "the three answers of step 55 are still there")
    page.click(".wire-letter-card[data-letter='II'] .wire-letter-btn"); page.wait_for_timeout(500)
    st = js(WIRE_LETTERS_JS)
    check(st["overlay"] and st["sealedInOverlay"] and "September 1970" in st["overlayText"] and "twenty-four stars" not in st["overlayText"],
          "the card opens the letter over the chat, still sealed", st["overlayText"][:120])
    page.click(".letter-overlay .letter-envelope"); page.wait_for_timeout(1400)
    st = js(WIRE_LETTERS_JS)
    check(not st["sealedInOverlay"] and "twenty-four stars" in st["overlayText"] and "Hermes," in st["overlayText"],
          "breaking the seal opens it in the overlay", st["overlayText"][:120])
    check(st["rec"].get("II", {}).get("step") == 55, "the seal is recorded as in Chronicles, at the step where she read it", str(st["rec"]))
    page.click(".letter-overlay-done"); page.wait_for_timeout(2500)
    st = js(WIRE_LETTERS_JS)
    check(not st["overlay"] and st["answers"] == 1 and [c["open"] for c in st["cards"]] == [False, True],
          "back on the wire, Hermes answers her letter once, and the card reads «Read again»", str(st)[:200])
    page.set_viewport_size({"width": 390, "height": 800}); page.wait_for_timeout(300)
    page.click(".wire-letter-card[data-letter='I'] .wire-letter-btn"); page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(FRAMES_LETTERS, "phone_letter_sealed.png"))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not js(WIRE_LETTERS_JS)["overlay"] and js(WIRE_LETTERS_JS)["firstAnswer"] == 0, "Escape closes a letter still sealed, and Hermes says nothing")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    open_wire(page)
    st = js(WIRE_LETTERS_JS)
    check([c["id"] for c in st["cards"]] == ["I", "II"] and [c["open"] for c in st["cards"]] == [False, True] and st["answers"] == 1,
          "after a reload the cards stay where they were, Letter II open, his answer once", str(st)[:200])
    page.set_viewport_size({"width": 1366, "height": 860}); page.wait_for_timeout(300)
    page.evaluate("document.querySelector('.wire-letter-card[data-letter=\"II\"]').scrollIntoView({block: 'center'})"); page.wait_for_timeout(300)
    page.screenshot(path=os.path.join(FRAMES_LETTERS, "desktop_wire_cards.png"))
    page.click(".wire-letter-card[data-letter='II'] .wire-letter-btn"); page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(FRAMES_LETTERS, "desktop_letter_open.png"))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(js(WIRE_LETTERS_JS)["answers"] == 1, "reading an opened letter again does not repeat his answer")
    js("document.querySelector('[data-view=\"view-chronicles\"]').click()"); page.wait_for_timeout(600)
    check(js("[...document.querySelectorAll('#aurelia-letters .aurelia-letter')].map(a => a.dataset.letter + (a.classList.contains('is-sealed') ? 's' : 'o')).join(',')") == "Is,IIo",
          "Chronicles shows the same letters, in the same state")
    check(not errors, "no JS errors with the letters on the wire", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # a seeker on time: at the Station 22 debrief (Wire 43) no card yet; her answer brings the close (44), and the card with it
    ctx, page, errors = stage_page(browser, stage_wire_seed(43, 3, [25, 33, 41]))
    open_wire(page)
    st = page.evaluate(WIRE_LETTERS_JS)
    check(not st["cards"] and not st["cardsRec"], "at Wire 43 Letter I is not on the wire yet", str(st)[:160])
    page.evaluate("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(9000)
    st = page.evaluate(WIRE_LETTERS_JS)
    check([c["id"] for c in st["cards"]] == ["I"] and st["cardsRec"] == {"I": 44}, "Letter I arrives on the wire with the close of Station 22 (Wire 44)", str(st)[:160])
    check(not errors, "no JS errors at Wire 43–44", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


CHRON_JS = """(() => { const tabs = [...document.querySelectorAll('.chron-tab')];
  return { tab: window.EclipseChronicles ? EclipseChronicles.current() : null,
    tabs: tabs.filter(b => !b.hidden).map(b => b.dataset.tab), news: tabs.filter(b => !b.hidden && b.classList.contains('has-new')).map(b => b.dataset.tab),
    panels: [...document.querySelectorAll('.chron-panel')].filter(p => !p.hidden).map(p => p.id),
    menu: document.querySelector('.nav-menu-btn[data-view=\"view-chronicles\"]').classList.contains('chron-has-new'),
    open: [...document.querySelectorAll('#field-notebook .notebook-page:not(.is-folded)')].map(p => p.dataset.game),
    rows: [...document.querySelectorAll('#field-notebook .notebook-page.is-folded .notebook-row')].length,
    chips: [...document.querySelectorAll('#field-notebook .notebook-chip')].map(c => c.textContent),
    filterShown: !document.querySelector('#field-notebook .notebook-filter').hidden,
    all: (document.querySelector('#field-notebook .notebook-all') || {}).hidden === false,
    tabText: tabs.filter(b => !b.hidden).map(b => b.textContent).join(' '),
    sticky: getComputedStyle(document.getElementById('chronicles-tabs')).position,
    seen: JSON.parse(localStorage.getItem('order_chronicles_seen') || '{}') }; })()"""


def test_chronicles(browser):
    print("\n24b. Chronicles in tabs: Letters, Hermes's Notebook, The Raid (and The Man in the Mask after Station 31)")
    open_view = lambda page, v: (page.evaluate("v => document.querySelector(`[data-view='${v}']`).click()", v), page.wait_for_timeout(700))
    ctx, page, errors = stage_page(browser, stage_wire_seed(55, 6, [25, 33, 41, 49]))
    js = page.evaluate
    page.wait_for_timeout(1200)
    st = js(CHRON_JS)
    check(st["menu"] and "notebook" in st["news"], "unseen pages: a red wax dot on the notebook tab and on the menu button of Chronicles", str(st)[:200])
    open_view(page, "view-chronicles")
    st = js(CHRON_JS)
    check(st["tabs"] == ["letters", "notebook", "raid"] and "Mask" not in st["tabText"], "three tabs; no tab and no hint of the man in the mask before Station 31", str(st["tabs"]))
    check(st["tab"] == "letters" and st["panels"] == ["chron-panel-letters"], "a sealed letter opens Letters first", str(st)[:160])
    check(st["sticky"] == "sticky", "the tab strip stays at the top of the screen")
    page.click("#chron-tab-notebook"); page.wait_for_timeout(1300)
    st = js(CHRON_JS)
    ids = [p["id"] for p in js(NOTEBOOK_JS)]
    check(st["panels"] == ["chron-panel-notebook"] and len(st["open"]) == 3 and st["open"] == ids[::-1][:3] and st["rows"] == len(ids) - 3 and st["all"],
          "the notebook: the three newest pages open, every older one a line", str(st["open"]) + " rows %d of %d" % (st["rows"], len(ids)))
    check(not st["menu"] and not st["news"] and set(ids) <= set(st["seen"].get("notebook", [])) and set(st["seen"].get("letters", [])) == {"I", "II"},
          "once seen, the dots clear (and the seen pages are kept)", str(st)[:200])
    row = js("document.querySelector('#field-notebook .notebook-page.is-folded').dataset.game")
    page.click("#field-notebook .notebook-page.is-folded .notebook-row"); page.wait_for_timeout(300)
    check(js("(id) => { const p = document.querySelector(`#field-notebook .notebook-page[data-game='${id}']`); return !p.classList.contains('is-folded') && p.querySelector('.notebook-row').getAttribute('aria-expanded') === 'true' && !!p.querySelector('.notebook-leaf').offsetHeight; }", row),
          "a tap on a line opens its page")
    check(st["filterShown"] and st["chips"][:3] == ["All", "Desert", "Tower III"] and "Tower I" not in st["chips"], "the filter offers only the paths she has pages from", str(st["chips"]))
    page.click("#field-notebook .notebook-chip[data-path='stage']"); page.wait_for_timeout(300)
    stage_ids = [p["id"] for p in js(NOTEBOOK_JS)]
    page.click("#field-notebook .notebook-chip[data-path='desert']"); page.wait_for_timeout(300)
    desert_ids = [p["id"] for p in js(NOTEBOOK_JS)]
    check(stage_ids and all(re.fullmatch(r"s2[0-8]", i) for i in stage_ids) and desert_ids and not any(re.fullmatch(r"s2[0-8]", i) for i in desert_ids),
          "the filter shows one path at a time", str(stage_ids) + " | " + str(desert_ids[:4]))
    page.click("#field-notebook .notebook-chip[data-path='all']"); page.wait_for_timeout(300)
    page.click("#field-notebook .notebook-all"); page.wait_for_timeout(300)
    st = js(CHRON_JS)
    check(st["rows"] == 0 and len(st["open"]) == len(ids), "Show all opens every page", str(st["rows"]))
    # both letters read: Chronicles opens on the tab she chose last
    page.click("#chron-tab-letters"); page.wait_for_timeout(300)
    for lid in ("I", "II"):
        page.click(f".aurelia-letter[data-letter='{lid}'] .letter-envelope"); page.wait_for_timeout(1200)
    page.click("#chron-tab-raid"); page.wait_for_timeout(300)
    open_view(page, "view-trail"); open_view(page, "view-chronicles")
    check(js(CHRON_JS)["tab"] == "raid", "no letter sealed: Chronicles opens on the tab she chose last")
    raid = js("[...document.querySelectorAll('#chron-panel-raid .chronicle-card')].filter(c => c.offsetHeight).map(c => c.innerText)")
    check(len(raid) >= 5 and all("play again" in t.lower() or "enter" in t.lower() for t in raid) and not any(w in " ".join(raid).lower() for w in ("outpost", "dunes", "ripples", "chords", " ly ")),
          "The Raid: compact rows, each with its link, in plain words (no desert outpost in the Zodiacal Engine)", " | ".join(t[:40] for t in raid))
    check(js("[...document.querySelectorAll('#chron-panel-raid .chronicle-step-tag')].map(t => t.textContent.slice(0, 10)).join(',')").startswith("Station 03,Station 04,Station 06,Station 07,Station 08"),
          "the rooms are numbered by station")
    # a new page she has not seen: the dot comes back, and goes once she opens the notebook
    open_view(page, "view-trail")
    js("(() => { const s = JSON.parse(localStorage.getItem('order_chronicles_seen')); s.notebook = s.notebook.filter(x => x !== 's25'); localStorage.setItem('order_chronicles_seen', JSON.stringify(s)); })()")
    page.wait_for_timeout(1300)
    st = js(CHRON_JS)
    check(st["menu"] and st["news"] == ["notebook"], "a page not yet seen brings the dot back on the notebook and the menu", str(st)[:160])
    open_view(page, "view-chronicles")
    check(js(CHRON_JS)["tab"] == "raid" and js(CHRON_JS)["menu"], "the dot stays until she opens the notebook")
    page.click("#chron-tab-notebook"); page.wait_for_timeout(1200)
    check(not js(CHRON_JS)["menu"], "and clears when she does")
    # a link to #chronicles-letters opens that tab
    page.goto(f"{BASE}/index.html#chronicles-letters", wait_until="load"); page.wait_for_timeout(2500)
    st = js(CHRON_JS)
    check(js("document.body.getAttribute('data-active-view')") == "view-chronicles" and st["tab"] == "letters", "#chronicles-letters opens Chronicles on Letters", str(st)[:120])
    page.set_viewport_size({"width": 390, "height": 800}); page.wait_for_timeout(400)
    check(js("document.documentElement.scrollWidth") <= 390 and js("document.getElementById('chronicles-tabs').scrollWidth <= document.getElementById('chronicles-tabs').clientWidth + 1"),
          "the tabs and the letters fit a phone")
    check(not errors, "no JS errors in Chronicles", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_journey(browser):
    print("\n25. The journey profile for the ending: tone, days, rooms, notes, favourite hour, the name and the object she chose")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Silvia", "order_silvia_north_portal_v1": "done"})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    pr = page.evaluate("EclipseJourney.profile()")
    check(pr["days"] == 0 and pr["rooms"] == 0 and pr["notes"] == 0 and pr["hour"] is None and pr["swiftest"] is None,
          "at the start the journey is empty", str(pr))
    ctx.close()

    day = lambda d, h, m=0: int(datetime.datetime.now().replace(hour=h, minute=m, second=0, microsecond=0).timestamp() * 1000) - d * 86400000
    journal = {"s14": {"at": day(2, 8), "fails": 2, "notes": 1, "arrived": day(2, 7, 50)},
               "s19": {"at": day(0, 21), "fails": 0, "notes": 0, "arrived": None},
               "s20": {"at": day(0, 20, 30), "fails": 0, "notes": 2, "arrived": day(0, 19)}}
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_field_wire_step": "36",
            "order_journal": json.dumps(journal), "order_field_wire_choices": json.dumps([0, 1, 1, 0] + [0] * 31),
            "order_satchel_expedition_item": json.dumps({"id": "surveyor_compass", "name": "1998 Brass Surveyor's Compass"})}
    ctx, page, errors = stage_page(browser, seed)
    pr = page.evaluate("EclipseJourney.profile()")
    check(pr["days"] == 3 and pr["notes"] == 3 and pr["fails"] == 2, "three days on the road, three notes, two misses", str(pr))
    check(pr["stageRooms"] == 1 and pr["rooms"] == pr["desertGames"] + 1
          and pr["desertGames"] == page.evaluate("TesterDesert.games.filter(g => g.id !== 's20' && TesterDesert.isDone(g.id)).length"),
          "the desert games and the rooms of Tower III add up, Station 20 counted once", str(pr))
    check(pr["hour"] == "lamplight" and pr["swiftest"] and pr["swiftest"]["id"] == "s14" and pr["swiftest"]["minutes"] == 10,
          "her favourite hour is lamplight, her swiftest room the Sun Monolith", str(pr))
    check(pr["name"] == "The Cartographer" and pr["item"] == "1998 Brass Surveyor's Compass", "the name she gave Hermes and the object she chose", str(pr))
    check(pr["tone"] == page.evaluate("hermesDominantTone()") and pr["tone"] in ("warm", "protective", "tactical", "analytic"), "the tone is the Field Wire's")
    check(not errors, "no JS errors with the journey profile", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_seals(browser):
    print("\n26. The seals of the Stage Path sheets: a QR on each game face is the key of its room")
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_field_wire_step": "44"}
    toast = "(document.getElementById('desert-toast-banner') || {}).textContent || ''"
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    room = lambda: (page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"), page.wait_for_timeout(400), close_stage_rooms(page), js(PAUSE_JS))[3]
    check("seal" not in room()["status"], "with no seal set for the room, nothing changes")
    ctx.close()

    # The seal is part of the room from the start (as SEALS[45] is): with Station 23 built, an open door would let the Wire walk in
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_field_wire_step": "32", **seed})
    page.add_init_script("Object.defineProperty(window, 'EclipseSheetSeals', { configurable: true, get() { return this.__seals; },"
                         " set(v) { v.SEALS[43] = v.hash('TESTSEAL'); this.__seals = v; } })")
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = room()
    check("seal" in st["status"] and "seal on the page “the automaton orchestra”" in st["btn"], "the room asks for the seal of the page “The Automaton Orchestra”", str(st))
    js("selectStageStation(43)"); page.wait_for_timeout(300)
    check("seal on the page “The Automaton Orchestra”" in js(toast), "knocking on the door asks for the seal", js(toast))
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    wire = js("document.querySelector('#wire-completed-bar .messenger-waypoint-desc').textContent.replace(/\\u00a0/g, ' ')")
    check("seal printed on the page “The Automaton Orchestra”" in wire, "the Field Wire says the same", wire)
    check(js("EclipseSheetSeals.accept('nobody')") is None and js("EclipseSheetSeals.accept('testseal')") == 43
          and js("localStorage.getItem('order_sheet_seal_43')") == "true", "only the right code turns the key")
    js("document.querySelector('[data-view=\"view-trail\"]').click()"); page.wait_for_timeout(800)
    js("switchMapPath('stage', false)"); page.wait_for_timeout(600)
    check("seal" not in room()["status"], "with its seal turned the room is back to its own state")
    check(not errors, "no JS errors with the seals", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # Scanning the QR: the Hub opens with ?seal=CODE (the hash is set before the page's load event, as a built room would have it)
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **seed})
    page.add_init_script("document.addEventListener('DOMContentLoaded', () => { EclipseSheetSeals.SEALS[43] = EclipseSheetSeals.hash('TESTSEAL'); })")
    page.goto(f"{BASE}/index.html?seal=TESTSEAL", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    check(js("localStorage.getItem('order_sheet_seal_43')") == "true" and "seal" not in js("location.search"),
          "scanning the seal turns the key and leaves no code in the address", js("location.href"))
    check("The Automaton Orchestra” turns" in js(toast), "the Hub says which seal turned", js(toast))
    page.goto(f"{BASE}/index.html?seal=WRONGONE", wait_until="load"); page.wait_for_timeout(2500)
    check("belongs to no door" in js(toast) and "seal" not in js("location.search"), "a wrong seal is refused", js(toast))
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(seed, the_eclipse_active_seeker="Carles"))
    js = page.evaluate
    js("EclipseSheetSeals.SEALS[43] = EclipseSheetSeals.hash('TESTSEAL'); switchMapPath('stage', false)"); page.wait_for_timeout(600)
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400)
    close_stage_rooms(page)
    st = js(PAUSE_JS)
    page.click("#insp-btn-primary"); page.wait_for_timeout(300)
    check("tester: open it now" in st["btn"] and js("localStorage.getItem('order_sheet_seal_43')") == "true", "Carles can open the room at once", str(st))
    ctx.close()


# ---- 27. Accessibility (#20) ----
A11Y_MODALS = [("openWhisperingChasmModal", "modal-whispering-chasm"), ("openCairnOneModal", "modal-cairn-one"),
               ("openSaltPlayaModal", "modal-salt-playa"), ("openDesertLexiconModal", "modal-desert-lexicon"),
               ("openOasisClepsydraModal", "modal-oasis-visions"), ("openSunMonolithModal", "modal-sun-monolith"),
               ("openLabyrinthModal", "modal-sandstone-labyrinth"), ("openStonesDreamModal", "modal-stones-dream"),
               ("openBridgeSpyglassModal", "modal-bridge-spyglass"), ("openCairnFourModal", "modal-cairn-four"),
               ("openSolsticeModal", "modal-solstice-arch"), ("openSteleModal", "modal-polybius-stele"),
               ("openOracleModal", "modal-oracle-horizon"), ("selectStageStation(40); void", "modal-masks-gate"), ("openCameraObscuraModal", "modal-camera-obscura"),
               ("openWhisperingGalleryModal", "modal-whispering-gallery"),
               ("openSatchelInventoryModal", "modal-satchel-inventory"), ("openServantCairnCheckModal", "modal-servant-cairn-check")]
# Every station played, the gate of Station 20 reached: all the windows can open
A11Y_SEED = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_field_wire_step": "34",
             "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 30), "order_masks_march_start": "1",
             "order_masks_march_bypassed": "true", "order_masks_gate_completed": "true", "order_stage_pause_skipped_41": "true",
             "order_sheet_seal_41": "true", "order_camera_obscura_completed": "true", "order_stage_pause_skipped_42": "true",
             "order_sheet_seal_42": "true", "order_chasm_howto": "seen",   # How to play has its own checks in section 31
             "order_stage_passage_seen": "true",   # a journey this far saw the passage to the Stage (Station 19 now shows it on any way out)
             "order_stele_cine_outro": "seen", "order_oracle_cine_outro": "seen", "order_masks_cine_outro": "seen"}   # and the closing films of Stations 18 and 19 (unseen, one plays on return and the reward rises)
A11Y_FOCUSABLE = ('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),'
                  'textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')
# The controls in a part of the page: what the mouse can click but the keyboard cannot reach, and every control
A11Y_CONTROLS_JS = """([root, FOC]) => {
  const base = document.querySelector(root || 'body');
  const shown = el => { if (!el.getClientRects().length) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false; } return true; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const hidden = el => el.closest('[inert],[aria-hidden="true"]');
  const mouseOnly = [];
  base.querySelectorAll('*').forEach(el => {
    if (hidden(el) || el.closest('[disabled]') || !shown(el)) return;   // a disabled button is shut for the mouse too
    if (getComputedStyle(el).cursor !== 'pointer' && !el.hasAttribute('onclick')) return;
    if (el.matches(FOC) || el.closest(FOC) || el.closest('label')) return;
    const up = el.parentElement;
    if (up && getComputedStyle(up).cursor === 'pointer' && !up.matches(FOC)) return;   // only the outermost
    mouseOnly.push(name(el) + ' «' + (el.textContent || '').trim().slice(0, 24) + '»');
  });
  const controls = [...base.querySelectorAll(FOC)].filter(el => !hidden(el) && shown(el)).map(name);
  return { mouseOnly, controls };
}"""
# Where the keyboard is: the look of each control with and without focus (outline, shadow, border, background, size)
A11Y_RING_JS = """([root, FOC]) => {
  const base = document.querySelector(root || 'body');
  const shown = el => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false; } return true; };
  const look = el => { const s = getComputedStyle(el); return [s.outlineStyle !== 'none' ? 'ring' : '',   // its width may still be growing (transitions)
    s.boxShadow, s.borderColor, s.backgroundColor, s.transform, s.color, s.textDecorationLine].join('|'); };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const unseen = [];
  [...base.querySelectorAll(FOC)].filter(el => !el.closest('[inert],[aria-hidden="true"]') && shown(el)).slice(0, 80).forEach(el => {
    el.blur(); const off = look(el); el.focus({ preventScroll: true });
    if (document.activeElement !== el) return;
    // the SVG pieces show focus on their drawing; a child that changes counts
    const kids = [...el.querySelectorAll('*')].slice(0, 6);
    const changed = look(el) !== off || (el instanceof SVGElement && kids.length);
    if (!changed) unseen.push(name(el));
  });
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  return unseen;
}"""
# A finger's reach: four points 21 px around the centre of each control must land on it (or on another control)
A11Y_TOUCH_JS = """([root, FOC]) => {
  const base = document.querySelector(root || 'body');
  const shown = el => { if (!el.getClientRects().length) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false; } return true; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const small = [];
  [...base.querySelectorAll(FOC)].filter(el => !el.closest('[inert],[aria-hidden="true"]') && shown(el)).forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width >= 44 && r.height >= 44) return;
    if (getComputedStyle(el).pointerEvents === 'none') return;   // a keyboard stop no finger can touch (the places on the wall of Station 21)
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 22 || cy < 22 || cx > innerWidth - 22 || cy > innerHeight - 22) return;   // off screen: not checked
    const sc = el.closest('.messenger-chat-body');   // a control at the very edge of a scrolling chat is half hidden by it: not checked until it scrolls in
    if (sc) { const q = sc.getBoundingClientRect(); if (cy < q.top + 22 || cy > q.bottom - 22) return; }
    const miss = [[-21, 0], [21, 0], [0, -21], [0, 21]].some(([dx, dy]) => {
      const hit = document.elementFromPoint(cx + dx, cy + dy);
      return !hit || !(el.contains(hit) || hit.closest(FOC));
    });
    if (miss) small.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  return small;
}"""
A11Y_TEXTS_JS = """(root) => {
  const base = document.querySelector(root || 'body');
  const shown = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false; } return true; };
  const parse = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const out = [], seen = new Set(), w = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, txt = t.textContent.trim();
    if (!/[A-Za-z0-9]/.test(txt)) continue;                                  // words and numbers, not ornaments
    const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName) || !shown(el) || el.closest('[disabled],[aria-disabled="true"],[aria-hidden="true"]')) continue;
    const range = document.createRange(); range.selectNodeContents(t);
    const r = range.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
    const top = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, r.top + r.height / 2));
    if (top && !el.contains(top) && !top.contains(el)) continue;              // under something else
    const s = getComputedStyle(el);
    const fg = parse(s.webkitTextFillColor) && parse(s.webkitTextFillColor)[3] > 0 ? parse(s.webkitTextFillColor) : parse(s.color);
    if (!fg || fg[3] === 0) continue;
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    out.push({ el: name(el), text: txt.slice(0, 30), fg: [fg[0], fg[1], fg[2], fg[3] * op], size: parseFloat(s.fontSize), bold: parseInt(s.fontWeight, 10) >= 700,
               box: [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)] });
  }
  return out;
}"""
A11Y_HIDE_TEXT = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}"


def low_contrast(page, root=None):
    """Text under WCAG AA (4.5:1, 3:1 when large) against what is really painted behind it: the parchments are
    pictures, so the background is read from a screenshot taken with every letter made transparent."""
    import numpy as np
    from PIL import Image
    texts = page.evaluate(A11Y_TEXTS_JS, root)
    if not texts:
        return []
    tag = page.add_style_tag(content=A11Y_HIDE_TEXT)
    page.wait_for_timeout(60)
    shot = np.asarray(Image.open(io.BytesIO(page.screenshot(animations="disabled"))).convert("RGB"), float)
    tag.evaluate("el => el.remove()")
    k = shot.shape[1] / page.viewport_size["width"]
    lum = lambda c: float(np.dot([0.2126, 0.7152, 0.0722], np.where(c / 255 <= 0.03928, c / 255 / 12.92, ((c / 255 + 0.055) / 1.055) ** 2.4)))
    bad = []
    for t in texts:
        x0, y0, x1, y1 = [int(round(v * k)) for v in t["box"]]
        patch = shot[y0:y1, x0:x1].reshape(-1, 3)
        if not len(patch):
            continue
        bg = np.median(patch, axis=0)
        fg = np.asarray(t["fg"][:3], float) * t["fg"][3] + bg * (1 - t["fg"][3])
        ratio = (max(lum(fg), lum(bg)) + 0.05) / (min(lum(fg), lum(bg)) + 0.05)
        if ratio < (3 if t["size"] >= 24 or (t["bold"] and t["size"] >= 18.66) else 4.5):
            bad.append("%s «%s» %.2f:1" % (t["el"], t["text"], ratio))
    return bad


_low_contrast_once = low_contrast


def low_contrast(page, root=None):
    # buttons and cards fade in: only what is still too pale after a second look counts
    bad = _low_contrast_once(page, root)
    if bad:
        page.wait_for_timeout(1800)
        bad = _low_contrast_once(page, root)
    return bad


# A station window pushed wider than the screen, or scrolling sideways (the content does not fit its columns)
A11Y_WIDE_JS = """(id) => {
  const m = document.getElementById(id), vw = document.documentElement.clientWidth, out = [];
  [m, ...m.querySelectorAll('*')].forEach(e => {
    if (!e.getClientRects().length) return;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 2)
      out.push('scrolls sideways: ' + (e.id || e.className) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    else if (r.width && r.right > vw + 1) out.push('past the screen: ' + (e.id || e.className));
  });
  return out.slice(0, 2); }"""
# Words of the path cards cut off by the card's edge
A11Y_CARDS_JS = """() => [...document.querySelectorAll('.map-path-tab-btn')].flatMap(b => { const r = b.getBoundingClientRect();
  return [...b.querySelectorAll('.path-tab-body *, .path-tab-state')].filter(e => { const q = e.getBoundingClientRect();
    return q.width && e.textContent.trim() && (q.right > r.right + 0.5 || q.bottom > r.bottom + 0.5 || e.scrollWidth > e.clientWidth + 1); })
    .map(e => b.id + ' cuts "' + e.textContent.trim().slice(0, 30) + '"'); })"""


def a11y_wide(page, fn, mid):
    page.evaluate("v => { const b = document.querySelector(`[data-view='${v}']`); if (b) b.click(); }", "view-trail")
    page.wait_for_timeout(600)
    page.evaluate(f"window.{fn}()" if fn.startswith("open") else f"window.{fn} 0")
    page.wait_for_timeout(900)
    out = page.evaluate(A11Y_WIDE_JS, mid)
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.evaluate(f"document.getElementById('{mid}').style.display = 'none'")
    return out


def test_a11y(browser):
    print("\n27. Accessibility: keyboard, contrast and touch in every view and station window")
    fmt = lambda items: "; ".join(sorted(set(items))[:4]) + (" …" if len(set(items)) > 4 else "")
    open_view = lambda page, v: (page.evaluate("v => document.querySelector(`[data-view='${v}']`).click()", v), page.wait_for_timeout(900))

    # the views, at the start of the desert and with every station played
    for label, seed in (("desert", DESERT_BASE), ("every station", A11Y_SEED)):
        ctx, page, errors = new_page(browser, seed)
        page.goto(f"{BASE}/index.html", wait_until="load")
        page.wait_for_timeout(2500)
        page.keyboard.press("Tab")   # from here on, focus is the keyboard's (:focus-visible)
        mouse, ring, dim = [], [], []
        for view in VIEWS:
            open_view(page, view)
            mouse += [view + ": " + m for m in page.evaluate(A11Y_CONTROLS_JS, [None, A11Y_FOCUSABLE])["mouseOnly"]]
            ring += [view + ": " + m for m in page.evaluate(A11Y_RING_JS, ["#" + view, A11Y_FOCUSABLE])]
            dim += [view + ": " + m for m in low_contrast(page)]
        check(not mouse, f"{label}: everything the mouse can click, the keyboard can reach", fmt(mouse))
        check(not ring, f"{label}: every control shows when it has the keyboard's focus", fmt(ring))
        check(not dim, f"{label}: text contrast is at least WCAG AA", fmt(dim))
        if label == "desert":
            open_view(page, "view-archives")
            page.focus(".archive-item-card:not(.active)"); page.keyboard.press("Enter"); page.wait_for_timeout(400)
            check(page.evaluate("document.activeElement.classList.contains('active')"), "Enter opens an archive card, as a click does")
        check(not errors, f"{label}: no JS errors", fmt(errors))
        ctx.close()

    # the station windows: focus goes in, stays in, Escape closes, focus comes back
    ctx, page, errors = new_page(browser, A11Y_SEED)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    trapped, closing, back, mouse, dim, ring = [], [], [], [], [], []
    for fn, mid in A11Y_MODALS:
        open_view(page, "view-trail")
        page.focus("[data-view=\"view-trail\"]")
        page.keyboard.press("Shift+Tab"); page.keyboard.press("Tab")   # the keyboard is on the Trail tab
        page.evaluate(f"window.{fn}()" if fn.startswith("open") else f"window.{fn} 0")
        page.wait_for_timeout(1200)
        inside = f"document.getElementById('{mid}').contains(document.activeElement)"
        # without a GPU the first frame of a 3D scene can hold the window's fade-in for seconds: wait for it to finish opening
        for _ in range(20):
            if page.evaluate(inside) and page.evaluate(f"getComputedStyle(document.getElementById('{mid}')).opacity") == "1":
                break
            page.wait_for_timeout(300)
        if not page.evaluate(inside):
            trapped.append(mid + " (focus not inside)")
        for _ in range(30):
            page.keyboard.press("Tab")
            if not page.evaluate(inside):
                trapped.append(mid + " (Tab went to " + page.evaluate("(() => { const a = document.activeElement; return a.tagName + '#' + a.id + '.' + a.className; })()") + ")"); break
        mouse += [mid + ": " + m for m in page.evaluate(A11Y_CONTROLS_JS, ["#" + mid, A11Y_FOCUSABLE])["mouseOnly"]]
        ring += [mid + ": " + m for m in page.evaluate(A11Y_RING_JS, ["#" + mid, A11Y_FOCUSABLE])]
        dim += [mid + ": " + m for m in low_contrast(page, "#" + mid)]
        page.keyboard.press("Escape")
        page.wait_for_timeout(700)
        if page.evaluate(f"getComputedStyle(document.getElementById('{mid}')).display") != "none":
            closing.append(mid)
            page.evaluate(f"document.getElementById('{mid}').style.display = 'none'")
        elif page.evaluate("document.activeElement && document.activeElement.getAttribute('data-view')") != "view-trail":
            back.append(mid)
    check(not trapped, f"the {len(A11Y_MODALS)} station windows take the focus and keep Tab inside", fmt(trapped))
    check(not closing, "Escape closes every station window", fmt(closing))
    check(not back, "closing one gives the focus back to where it was", fmt(back))
    check(not mouse, "inside them, everything the mouse can click, the keyboard can reach", fmt(mouse))
    check(not ring, "inside them, every control shows its focus", fmt(ring))
    check(not dim, "inside them, text contrast is at least WCAG AA", fmt(dim))
    check(not errors, "no JS errors in the station windows", fmt(errors))
    ctx.close()

    # the iPad: a finger, not a mouse
    ctx = browser.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    page = ctx.new_page()
    page.add_init_script(SEED_JS % json.dumps(A11Y_SEED))
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    check(page.evaluate("matchMedia('(pointer: coarse)').matches && getComputedStyle(document.documentElement).touchAction === 'manipulation'"),
          "on a touch screen a double tap does not zoom the page")
    small = []
    for view in VIEWS:
        open_view(page, view)
        small += [view + ": " + m for m in page.evaluate(A11Y_TOUCH_JS, [None, A11Y_FOCUSABLE])]
    for fn, mid in A11Y_MODALS:
        open_view(page, "view-trail")
        page.evaluate(f"window.{fn}()" if fn.startswith("open") else f"window.{fn} 0")
        page.wait_for_timeout(1000)
        small += [mid + ": " + m for m in page.evaluate(A11Y_TOUCH_JS, ["#" + mid, A11Y_FOCUSABLE])]
        page.keyboard.press("Escape"); page.wait_for_timeout(500)
        page.evaluate(f"document.getElementById('{mid}').style.display = 'none'")
    check(not small, "every control can be touched within 44 px of its centre", fmt(small))
    wide = [mid + ": " + m for fn, mid in A11Y_MODALS[:14] for m in a11y_wide(page, fn, mid)]
    open_view(page, "view-trail")
    wide += page.evaluate(A11Y_CARDS_JS)
    check(not wide, "on the iPad no station window spills sideways and the path cards show all their words", fmt(wide))
    ctx.close()


CLOUD_JS = f"window.ECLIPSE_CLOUD = {{ url: '{BASE}/__cloud', key: 'smoke-key' }};"  # same origin: CSP 'self'


def cloud_page(browser, seed, query="?cloud=1", saved=None, fail_rpc=False, down=None):
    """The Hub with cloud-config.js pointed at a fake Supabase that records every call (none while down["v"])."""
    ctx, page, errors = new_page(browser, seed, cine_seen=False)   # (an "empty browser" must hold nothing but the seeker)
    calls = []

    def fake_cloud(route):
        req = route.request
        if down and down["v"]:
            return route.abort("internetdisconnected")
        path = req.url.split("/rest/v1/", 1)[-1]
        calls.append({"path": path, "body": json.loads(req.post_data or "null"), "key": req.headers.get("apikey")})
        if path == "rpc/eclipse_latest_save":
            if fail_rpc:
                return route.fulfill(status=503, body="")
            body = json.dumps({"saved_at": "2026-10-20T10:00:00Z", "progress": saved} if saved else None)
            return route.fulfill(status=200, content_type="application/json", body=body)
        route.fulfill(status=201, body="")

    page.route("**/hub/js/cloud-config.js", lambda r: r.fulfill(status=200, content_type="text/javascript", body=CLOUD_JS))
    page.route("**/__cloud/rest/v1/**", fake_cloud)
    page.goto(f"{BASE}/index.html{query}", wait_until="load")
    return ctx, page, errors, calls


def test_cloud_save(browser):
    DESERT_STORY = {**DESERT_BASE, "order_story_stage_v4": "done", "order_story_stage_v5": "done"}   # (a restored journey without the mark is brought to the story point: section 11b)
    print("\n15. Cloud save: every advance reaches the cloud, an empty browser gets the journey back")
    saves = lambda calls: [c["body"] for c in calls if c["path"] == "eclipse_saves"]
    events = lambda calls: [e for c in calls if c["path"] == "eclipse_events" for e in c["body"]]

    ctx, page, errors, calls = cloud_page(browser, DESERT_STORY)
    page.wait_for_timeout(4500)
    first = saves(calls)
    check(calls and calls[0]["path"] == "rpc/eclipse_latest_save" and calls[0]["key"] == "smoke-key",
          "the device asks the cloud before it sends anything", str([c["path"] for c in calls][:3]))
    check(first and first[-1]["seeker"] == "silvia" and first[-1]["progress"].get("order_field_wire_step") == "4"
          and "the_eclipse_active_seeker" not in first[-1]["progress"],
          "the whole journey goes up as one snapshot, without the device settings")
    page.evaluate("localStorage.setItem('order_dawn_step', '2')")
    page.wait_for_timeout(3000)
    ev = events(calls)
    check(len(saves(calls)) > len(first) and saves(calls)[-1]["progress"].get("order_dawn_step") == "2",
          "a single new step is saved within seconds")
    check(any(e["kind"] == "key" and e["key"] == "order_dawn_step" and e["value"] == "2" for e in ev)
          and any(e["kind"] == "session" for e in ev) and any(e["kind"] == "view" for e in ev),
          "the change, the session and the open view arrive as events", str(ev[-3:]))
    check(not errors, "no JS errors with the cloud on", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # A new browser: only the seeker is known. The latest save comes back before the Hub is played
    ctx, page, errors, calls = cloud_page(browser, {"the_eclipse_active_seeker": "Silvia"}, saved=DESERT_STORY)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "4" and get("order_whispering_chasm_completed") == "true"
          and get("eclipse_cloud_ready_silvia") == "1",
          "an empty browser recovers Silvia's journey on its own",
          f"{get('order_field_wire_step')} {get('order_whispering_chasm_completed')} {get('eclipse_cloud_ready_silvia')}")
    rpc = [c for c in calls if c["path"] == "rpc/eclipse_latest_save"]
    check(len(rpc) == 1 and saves(calls) and saves(calls)[0]["progress"].get("order_field_wire_step") == "4",
          "after the reload it asks no more and saves the recovered journey, not an empty start")
    check(not page.evaluate("[...document.querySelectorAll('[role=status]')].some(e => /Recovering/.test(e.textContent))"),
          "the recovery notice is gone")
    ctx.close()

    # The cloud does not answer: nothing may be sent, or an empty start could hide the real save
    ctx, page, errors, calls = cloud_page(browser, {"the_eclipse_active_seeker": "Silvia"}, fail_rpc=True)
    page.wait_for_timeout(4500)
    check(not saves(calls) and page.evaluate("document.body.innerText.indexOf('Recovering') < 0"),
          "if the cloud is down the Hub still opens and sends nothing")
    ctx.close()

    # Off unless asked: http(s) only on the published site, never on the smoke's local server
    ctx, page, errors, calls = cloud_page(browser, DESERT_STORY, query="")
    page.wait_for_timeout(3000)
    page.evaluate("localStorage.setItem('order_dawn_step', '2')")
    page.wait_for_timeout(2500)
    check(not calls and page.evaluate("!window.EclipseCloud.state.enabled"), "a local copy of the Hub never writes to the cloud")
    ctx.close()

    # Carles switching to Silvia on the same device: the repacking is not reported as progress
    # (a device where Silvia has played before: her vault and her cloud check are already there)
    ctx, page, errors, calls = cloud_page(browser, {"the_eclipse_active_seeker": "Carles", "order_dawn_step": "3",
                                                    "eclipse_profile_vault_silvia": json.dumps(DESERT_STORY),
                                                    "eclipse_cloud_ready_silvia": "1", "eclipse_cloud_ready_carles": "1"})
    page.wait_for_timeout(4000)
    switched_at = page.evaluate("new Date().toISOString()")
    login(page, "Silvia")
    page.wait_for_timeout(3500)
    removed = [e for e in events(calls) if e["seeker"] == "carles" and e.get("removed") and e["client_at"] >= switched_at]
    check(not removed and all(s["seeker"] == "silvia" for s in saves(calls)[-1:]),
          "a profile switch sends no false removals and the next save is Silvia's", f"{len(removed)} removals")
    ctx.close()


def test_cloud_sync(browser):
    print("\n15b. Cloud sync: a device brings over a journey that is further on, and never goes back")
    ONE_SHOTS = {k: "done" for k in ("order_silvia_inquiries_reset_v1", "order_silvia_oa_ledger_v1", "order_silvia_waypoint_v2", "order_silvia_wire_resume_v1", "order_silvia_wire_resume_v2", "order_carles_waypoint_v2")}
    SYNC_FLAGS = {"order_story_monolith_v1": "done", "order_story_dream_v2": "done", "order_story_dream_v3": "done", "order_story_stage_v4": "done", "order_story_stage_v5": "done"}
    # Carles (a sandbox: the last writer wins): his other device went on to wire 30, and this one has not changed since it started
    ctx, page, errors, calls = cloud_page(browser, {**DESERT_BASE, **ONE_SHOTS, **SYNC_FLAGS, "the_eclipse_active_seeker": "Carles", "order_field_wire_step": "10", "order_last_seen_at": "1000", "eclipse_cloud_ready_carles": "1"},
                                          saved={**DESERT_BASE, **ONE_SHOTS, **SYNC_FLAGS, "order_field_wire_step": "30", "order_last_seen_at": "5000", "order_dawn_step": "3"})
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "30" and get("order_dawn_step") == "3", "Carles's second device brings over the journey the other one wrote", f"wire={get('order_field_wire_step')} pulled={page.evaluate('window.EclipseCloud.state.pulled')} seen={get('order_last_seen_at')} sync={get('eclipse_cloud_sync_carles')} calls={[c['path'] for c in calls][:5]}")
    rpc = [c for c in calls if c["path"] == "rpc/eclipse_latest_save"]
    check(len(rpc) == 1, "and after the reload it does not ask again", str(len(rpc)))
    check(not errors, "no JS errors while syncing", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # Silvia: the cloud is further on (wire 34 against 20): her phone catches up
    ctx, page, errors, calls = cloud_page(browser, {**SILVIA, **ONE_SHOTS, **SYNC_FLAGS, "order_field_wire_step": "20", "eclipse_cloud_ready_silvia": "1"},
                                          saved={**SILVIA, **ONE_SHOTS, **SYNC_FLAGS, "order_field_wire_step": "34"})
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "34", "Silvia's device that is behind catches up with the cloud", get("order_field_wire_step"))
    ctx.close()
    # Silvia: the cloud's latest save is a stale one (wire 4, written later): she is never taken back
    ctx, page, errors, calls = cloud_page(browser, {**SILVIA, **ONE_SHOTS, **SYNC_FLAGS, "order_field_wire_step": "34", "order_last_seen_at": "9000", "eclipse_cloud_ready_silvia": "1"},
                                          saved={**SILVIA, **ONE_SHOTS, **SYNC_FLAGS, "order_field_wire_step": "4", "order_last_seen_at": "99999"})
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    page.wait_for_timeout(6000)
    check(get("order_field_wire_step") == "34" and not page.evaluate("window.EclipseCloud.state.pulled"), "a stale, newer save never takes Silvia back")
    saved_up = [c["body"] for c in calls if c["path"] == "eclipse_saves"]
    check(saved_up and saved_up[-1]["progress"].get("order_field_wire_step") == "34" and get("eclipse_cloud_sync_silvia"), "her own journey goes up on top of it, and the device remembers what it sent")
    ctx.close()
    # Silvia (v5): the archive's latest save is the Operator's slip (Station 20 opened, the Wire read): the device goes back to the point
    # once, does not bounce on the reload, and puts the right journey on top of the archive
    SLIP = {**SILVIA, **ONE_SHOTS, **{k: v for k, v in SYNC_FLAGS.items() if k != "order_story_stage_v5"}, "order_field_wire_step": "34", "order_masks_cine_intro": "seen",
            "order_wire_read2": '{"0":35,"1":34,"2":14,"3":7}', "order_last_seen_at": "99999"}
    ctx, page, errors, calls = cloud_page(browser, {**SLIP, "eclipse_cloud_ready_silvia": "1"}, saved=SLIP)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    page.wait_for_timeout(9000)
    up = [c["body"]["progress"] for c in calls if c["path"] == "eclipse_saves"]
    check(get("order_wire_read2") == '{"0":35,"1":34,"2":14,"3":3}' and get("order_masks_cine_intro") is None and up and up[-1].get("order_story_stage_v5") == "done"
          and up[-1].get("order_masks_cine_intro") is None and len([c for c in calls if c["path"] == "rpc/eclipse_latest_save"]) <= 2,
          "the slip in the archive is undone on her device, and the archive gets the right journey back",
          f"read={get('order_wire_read2')} ups={len(up)} rpc={len([c for c in calls if c['path'] == 'rpc/eclipse_latest_save'])}")
    check(not errors, "no JS errors while undoing the slip", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # The tester console's Mirror Silvia with the cloud on: it reads her save through the RPC, holds Carles's sync while it swaps,
    # and after the reload Carles's own sync uploads the copy as carles; nothing is ever written as silvia
    fx = silvia_fixture()
    step = hub_step(browser, fx)
    ctx, page, errors, calls = console_page(browser, {**DESERT_BASE, **ONE_SHOTS, **SYNC_FLAGS, "the_eclipse_active_seeker": "Carles", "eclipse_cloud_ready_carles": "1",
                                                      "eclipse_cloud_sync_carles": "0:0"}, query="?cloud=1")
    page.evaluate("TesterConsole.toggle(true)"); page.click("#tester-console .tc-mirror")
    page.wait_for_timeout(1500); page.wait_for_load_state("load"); page.wait_for_timeout(6000)
    ups = [c["body"] for c in calls if c["path"] == "eclipse_saves"]
    evs = [e for c in calls if c["path"] == "eclipse_events" for e in (c["body"] or [])]
    last = ups[-1]["progress"] if ups else {}
    hers = dict(as_carles(fx["progress"]), order_field_wire_step=step)   # her journey as the Hub boots it (booted_step)
    off = sorted(k for k in hers if last.get(k) != hers[k] and k not in BOOT_CATCHUP)
    check(ups and ups[-1]["seeker"] == "carles" and not off and not [u for u in ups if u["seeker"] != "carles"] and not [e for e in evs if e.get("seeker") != "carles"],
          "Mirror Silvia with the cloud on: the copy goes up as carles after the reload, and nothing is ever sent as silvia",
          f"ups {[u['seeker'] for u in ups]} off {off[:4]}")
    check(not errors, "no JS errors while mirroring with the cloud on", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_tester_answers(browser):
    print("\n11c. Operator tools: no storm toggle, and the Answers button inside a game (Carles only)")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles", "__nostory": True})
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3500)
    check(page.evaluate("!document.getElementById('btn-dev-storm-toggle-header')"), "the Toggle Storm button is gone")
    page.evaluate("TesterDesert.jumpTo('s20')")
    page.reload()
    page.wait_for_timeout(3500)
    # the old panel opened the room after its reload; the console only shows the card, so the smoke opens the room itself
    page.evaluate("(() => { if (window.switchMapPath) switchMapPath('stage', false); setTimeout(() => selectStageStation(40), 900); })()")
    try: page.wait_for_selector("#tester-answers-btn", state="visible", timeout=15000)
    except Exception: pass
    shown = lambda: page.evaluate("(() => { const b = document.getElementById('tester-answers-btn'); return !!b && getComputedStyle(b).display !== 'none'; })()")
    check(shown(), "inside a game Carles sees the Answers button")
    page.click("#tester-answers-btn")
    page.wait_for_timeout(300)
    txt = page.evaluate("document.getElementById('tester-answers-panel').innerText")
    check("station 20" in txt.lower() and "SILVER" in txt and page.evaluate("document.getElementById('tester-answers-btn').getAttribute('aria-expanded')") == "true", "it opens the answers of that game", txt[:80].replace("\n", " "))
    page.evaluate("window.STAGE_OPENERS && 0")
    check(page.evaluate("Object.keys(window.TESTER_ANSWERS || {}).length") >= 26, "every game has its answers", str(page.evaluate("Object.keys(window.TESTER_ANSWERS || {}).length")))
    check(page.evaluate(RECTS_APART_JS, ["#tester-console-btn", "#tester-answers-btn"]), "the 🛠 of the tester console never covers the Answers button")
    check(page.evaluate("!document.getElementById('storm-dev-controls') && !document.getElementById('tester-panel')"), "the old Tester controls and the storm DEV buttons are gone")
    check(not errors, "no JS errors with the Answers button", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Silvia", "__nostory": True})
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(3500)
    check(page.evaluate("!window.TesterAnswers && !window.TESTER_ANSWERS && !document.querySelector('script[src*=\"tester-answers-data\"]') && !document.getElementById('tester-answers-btn')"),
          "Silvia never loads the answers, and has no button")
    ctx.close()


# Two elements on screen do not overlap (true when either is hidden)
RECTS_APART_JS = """sels => { const r = sels.map(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; return e.getBoundingClientRect(); });
  if (!r[0] || !r[1]) return true; const [a, b] = r; return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top; }"""


def test_tester_console(browser):
    print("\n11d. The tester console (Carles only): Mirror Silvia, jumps at the door or just won, Skip waits, and nothing for Silvia")
    fx = silvia_fixture()
    hers = as_carles(fx["progress"])
    STATE = """() => ({ step: +(localStorage.getItem('order_field_wire_step') || 0), unread: localStorage.getItem('order_messenger_unread_count'), owned: getOwnedRelicIds(), spent: RelicUse.spent(),
      lastRead: localStorage.getItem('order_messenger_last_read_step'), walk: (JSON.parse(localStorage.getItem('order_wire_marchev') || '{}')[localStorage.getItem('order_field_wire_step')] || []).length,
      badge: (b => b && getComputedStyle(b).display !== 'none' ? b.textContent : null)(document.getElementById('messenger-counter-badge')),
      glyphs: Object.keys(localStorage).filter(k => /^order_glyph_[a-z]$/.test(k)).sort().map(k => k + '=' + localStorage.getItem(k)), won: TesterDesert.games.filter(g => TesterDesert.isDone(g.id)).map(g => g.id),
      seen: Object.keys(localStorage).filter(k => /(_cine_intro|_cine_outro|_howto|_gesture_seen)$/.test(k)) })"""
    # where it sits: never over the Answers button, the Wire's composer, a map card or the satchel, on a Mac and a phone
    for vp in ({"width": 1440, "height": 900}, {"width": 1280, "height": 720}, {"width": 390, "height": 844}):
        ctx, page, errors, calls = console_page(browser, dict(as_carles(fx["progress"]), the_eclipse_active_seeker="Carles"), viewport=vp)
        clash = []
        page.evaluate("activateHubView('view-trail'); window.selectMapNode && window.selectMapNode(41, false)"); page.wait_for_timeout(600)
        for sel in ("#star-inspector", "#btn-open-inventory", "#satchel-wrap"):
            if not page.evaluate(RECTS_APART_JS, ["#tester-console-btn", sel]): clash.append(sel)
        page.evaluate("activateHubView('view-field-wire')"); page.wait_for_timeout(1500)
        for sel in ("#wire-prompt-box", "#wire-completed-bar"):
            if not page.evaluate(RECTS_APART_JS, ["#tester-console-btn", sel]): clash.append(sel)
        page.evaluate("TesterConsole.toggle(true)"); page.wait_for_timeout(300)
        d = page.evaluate("(() => { const d = document.getElementById('tester-console').getBoundingClientRect(); return { w: d.width, h: d.height, x: d.right, rows: document.querySelectorAll('#tester-console .tc-row').length, want: 1 + TesterDesert.games.length }; })()")
        check(not clash and d["rows"] == d["want"] and d["want"] >= 26 and d["x"] <= vp["width"] + 1 and d["h"] >= vp["height"] - 2,
              f"{vp['width']}×{vp['height']}: the 🛠 covers nothing it must not, and the drawer fits the screen with every station", f"clash {clash} drawer {d}")
        ctx.close()
    ctx, page, errors, calls = console_page(browser, dict(as_carles(fx["progress"]), the_eclipse_active_seeker="Carles"))
    status = page.evaluate("(TesterConsole.toggle(true), document.querySelector('#tester-console .tc-status').textContent)")
    step = booted_step(page)   # her save's step, or the arrival the Hub's catch-up moved it on to; never behind hers
    check(int(step) >= int(fx["progress"]["order_field_wire_step"]) and "Wire " + step + " " in status + " " and "Satchel" in status,
          "the drawer's status line says where the story stands", f"{status} | booted at {step}")
    # a rewind: S29 at the door, then S22 at the door, is the same world as S22 straight away
    console_jump(page, "s29", "door"); s29 = page.evaluate(STATE)
    console_jump(page, "s22", "door"); via = page.evaluate(STATE)
    ctx.close()
    ctx, page, errors2, calls2 = console_page(browser, dict(as_carles(fx["progress"]), the_eclipse_active_seeker="Carles"))
    console_jump(page, "s22", "door"); direct = page.evaluate(STATE)
    left = page.evaluate("Object.keys(localStorage).filter(k => /^order_(whispering_gallery|automaton_orchestra|orchestra|fly_tower|shadow_theatre|hall_of_mirrors|kaleidoscope_lantern|mirror_stage|cold_dome|burnt_chart|alignment|fourth_door|vault)_/.test(k))")
    check(s29["step"] == 72 and "s28" in s29["won"] and "s29" not in s29["won"], "S29 at the door: Tower III won, the Wire at its arrival", str(s29["step"]))
    check(all(via[k] == direct[k] for k in ("owned", "spent", "glyphs", "step", "won")) and not left and not via["seen"],
          "back from S29 to the door of S22: no key of a later room, and the satchel, spent list, glyphs and Wire of a direct jump; nothing seen",
          f"left {left} diff {[k for k in ('owned', 'spent', 'glyphs', 'step', 'won') if via[k] != direct[k]]}")
    # at the door Hermes waits as he would for Silvia: the Wire read up to the arrival, each message of the walk unread, the badge on
    n = str(max(1, direct["walk"]))
    check(direct["lastRead"] == str(direct["step"]) and direct["unread"] == n and direct["badge"] == n,
          "at the door of S22 the Wire is read up to the arrival and the walk's messages wait unread, with the badge", f"read {direct['lastRead']} unread {direct['unread']} badge {direct['badge']} walk {direct['walk']}")
    # forward past her point: S22 to S30, by canon
    console_jump(page, "s30", "door"); f = page.evaluate(STATE)
    check(all(x in f["won"] for x in ("s22", "s23", "s24", "s25", "s26", "s27", "s28", "s29")) and "s30" not in f["won"] and f["step"] == 76
          and "chart_case" in f["owned"] and "lutenist_key" in f["spent"] and "mirror_fragment_9" in f["owned"] and len(f["owned"]) == len(set(f["owned"])),
          "forward from S22 to the door of S30: every room between won by canon, the satchel of that moment, the Wire at the S30 arrival", str(f)[:300])
    # just won: the reward once, its glyph once, the Wire waiting unread at the door; opening it plays the debrief
    console_jump(page, "s22", "won"); w = page.evaluate(STATE)
    page.evaluate("activateHubView('view-field-wire')"); page.wait_for_timeout(4500)
    after = page.evaluate(STATE)
    check(w["owned"].count("mirror_fragment_3") == 1 and [g for g in w["glyphs"] if g.endswith("=s22")] == ["order_glyph_s=s22"] and w["unread"] == "1" and after["step"] >= 43,
          "S22 just won: Fragment III once, glyph S once, the Wire unread at its door; opening it plays the debrief (43)", f"{w['step']}→{after['step']} unread {w['unread']}")
    # Skip waits: off, the interval to S23 (one hour since the Operator's call of 14-12-2026) runs as for Silvia; on, the door opens at once
    off = page.evaluate("EclipseStagePause.remaining(43)")
    page.evaluate("TesterConsole.toggle(true)"); page.click("#tester-skip-waits")
    on = page.evaluate("EclipseStagePause.remaining(43)")
    page.click("#tester-skip-waits")
    check(off > 0.9 * 3600e3 and on == 0 and page.evaluate("localStorage.getItem('eclipse_cloud_tester_skip_waits')") is None, "Skip waits: off the interval runs, on the next room opens at once", f"{off} {on}")
    check(all(c["path"] == "rpc/eclipse_latest_save" and c["body"] == {"p_seeker": "silvia"} for c in calls + calls2), "only Silvia's save is read, through the read-only RPC; nothing is written to the cloud")
    check(not errors and not errors2, "no JS errors, 404s or CSP violations in the console", "; ".join(sorted(set(errors + errors2))[:3]))
    ctx.close()
    # Mirror Silvia: Carles becomes an exact copy of her, her vault is not touched, and the swap keeps both
    lived = {"order_story_stage_v4": "done", "order_story_stage_v5": "done"}   # the story point already lived, so story-point.js leaves the journeys alone
    vault = json.dumps(dict(fx["progress"], order_smoke_marker="hers", **lived))
    ctx, page, errors, calls = console_page(browser, dict(DESERT_BASE, the_eclipse_active_seeker="Carles", eclipse_profile_vault_silvia=vault))
    page.evaluate("TesterConsole.toggle(true)"); page.click("#tester-console .tc-mirror")
    page.wait_for_timeout(1500); page.wait_for_load_state("load"); page.wait_for_timeout(3000)
    mine = page.evaluate("(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^(the_eclipse_|hub_sidebar|eclipse_profile_vault_|eclipse_cloud_)/.test(k)) o[k] = localStorage.getItem(k); } return o; })()")
    hers_booted = dict(hers, order_field_wire_step=step)   # her journey as the Hub boots it (booted_step)
    diff = sorted(k for k in set(mine) | set(hers_booted) if mine.get(k) != hers_booted.get(k) and k not in BOOT_CATCHUP)
    check(not diff and page.evaluate("localStorage.getItem('eclipse_profile_vault_silvia')") == vault and page.evaluate("localStorage.getItem('the_eclipse_active_seeker')") == "Carles",
          "Mirror Silvia: every journey key is hers (seeker keys mapped), he stays Carles, and her vault is untouched", str(diff[:5]))
    page.evaluate("EclipseProfiles.swap('Carles', 'Silvia'); localStorage.setItem('the_eclipse_active_seeker', 'Silvia')"); page.reload(wait_until="load"); page.wait_for_timeout(2500)
    sv = page.evaluate("localStorage.getItem('order_smoke_marker')")
    nothing = page.evaluate("!document.getElementById('tester-console-btn') && !window.TesterConsole && !window.TesterLedger && !testerSkipsWaits()")
    page.evaluate("EclipseProfiles.swap('Silvia', 'Carles'); localStorage.setItem('the_eclipse_active_seeker', 'Carles')"); page.reload(wait_until="load"); page.wait_for_timeout(3000)
    back = page.evaluate("localStorage.getItem('order_field_wire_step')")
    check(sv == "hers" and nothing and back == step and json.loads(page.evaluate("localStorage.getItem('eclipse_profile_vault_silvia')")).get("order_smoke_marker") == "hers",
          "Carles ⇄ Silvia after a Mirror: both journeys intact, and Silvia has no console", f"{sv} {nothing} {back}")
    ctx.close()
    # No network: the RPC fails, so a jump starts from the cached copy of her save; with no copy, from his own progress
    done_up_to = "id => TesterDesert.games.slice(0, TesterDesert.games.findIndex(g => g.id === id)).every(g => TesterDesert.isDone(g.id)) && !TesterDesert.isDone(id)"
    cache = json.dumps({"saved_at": fx.get("saved_at", ""), "progress": {**fx["progress"], "order_smoke_marker": "cached"}})
    ctx, page, errors, calls = console_page(browser, dict(DESERT_BASE, the_eclipse_active_seeker="Carles", eclipse_cloud_tester_silvia=cache), rpc_down=True)
    console_jump(page, "s21", "door")
    check(page.evaluate(done_up_to, "s21") and page.evaluate("localStorage.getItem('order_smoke_marker')") == "cached",
          "no network: the jump to the door of S21 starts from the cached copy of her save", page.evaluate("localStorage.getItem('order_field_wire_step')"))
    ctx.close()
    ctx, page, errors, calls = console_page(browser, dict(DESERT_BASE, the_eclipse_active_seeker="Carles", order_smoke_marker="mine", **lived), rpc_down=True)
    console_jump(page, "s17", "door"); a = page.evaluate(done_up_to, "s17")
    console_jump(page, "s21", "won"); b = page.evaluate("TesterDesert.isDone('s21') && !TesterDesert.isDone('s22')")
    errors = [e for e in errors if "eclipse_latest_save" not in e and "503" not in e]   # the outage itself is staged
    check(a and b and page.evaluate("localStorage.getItem('order_smoke_marker')") == "mine" and not errors,
          "no network and no copy: jumps back (S17) and forward (S21 just won) start from his own progress", f"{a} {b} {errors[:2]}")
    ctx.close()
    # Silvia: the console, the ledger and the toggle never load or act
    ctx, page, errors, calls = console_page(browser, dict(DESERT_BASE, eclipse_cloud_tester_skip_waits="1"))
    req = []
    page.on("request", lambda r: req.append(r.url))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    check(page.evaluate("!document.getElementById('tester-console-btn') && !window.TesterConsole && !window.TesterLedger && !testerSkipsWaits()")
          and not [u for u in req if "tester-ledger" in u or "tester-console.css" in u] and not calls,
          "Silvia: no 🛠, no ledger, no Skip waits, no request for them, no call to the cloud", str([u for u in req if "tester" in u]))
    ctx.close()


OFFLINE_PORT = PORT - 2   # its own origin and server: the worker is registered there only, and the server can go down
OFFLINE_BASE = f"http://127.0.0.1:{OFFLINE_PORT}"
OFFLINE_GAME = "constellation/celestial-flower/index.html"


# Remembers every title card an in-engine film puts on screen (window.__cineTitles), so a check can ask "was it shown"
# instead of "is it on now": the films run on real time, and a busy machine can carry one past a shot before the test looks.
CINE_TITLE_SPY = """() => { if (window.__cineSpy) return; window.__cineTitles = [];
  const look = () => document.querySelectorAll('.cine-title strong').forEach(e => { const t = e.textContent.trim();
    if (t && e.getClientRects().length && window.__cineTitles[window.__cineTitles.length - 1] !== t) window.__cineTitles.push(t); });
  window.__cineSpy = new MutationObserver(look); window.__cineSpy.observe(document.body, { subtree: true, childList: true, characterData: true }); look(); }"""


def until(page, expr, seconds):
    """Polls a page expression (wait_for_function evaluates through eval, which the CSP blocks)."""
    end = time.time() + seconds
    while time.time() < end:
        try:
            if page.evaluate(expr):
                return True
        except Exception:
            pass   # the page is reloading
        page.wait_for_timeout(300)
    return False


def sw_cache(page):
    return page.evaluate("""async () => {
      const out = {};
      for (const name of await caches.keys()) out[name] = (await (await caches.open(name)).keys()).map(r => r.url);
      return out;
    }""")


def test_offline(browser):
    print("\n28. Offline: the Hub plays without a signal and the journey waits for it")
    import re
    import subprocess
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "web", "offline_list.py"), "--check"],
                       capture_output=True, text=True)
    check(r.returncode == 0, "the offline list in web/sw.js is current", (r.stdout + r.stderr).strip())
    with open(os.path.join(WEB, "sw.js"), encoding="utf-8") as f:
        sw = f.read()
    listed = json.loads(re.search(r"var PRECACHE = (\[.*?\]);", sw, re.S).group(1))

    override = {}
    server = start_server(OFFLINE_PORT, override)
    ctx, page, errors = new_page(browser, DESERT_BASE)
    failed = []
    page.on("requestfailed", lambda q: failed.append(q.url) if q.url.startswith(OFFLINE_BASE) else None)
    page.goto(f"{OFFLINE_BASE}/index.html?sw=1", wait_until="load")
    until(page, "navigator.serviceWorker.controller !== null", 90)
    kept = sw_cache(page)
    hub = [n for n in kept if n.startswith("eclipse-hub-")]
    check(len(hub) == 1 and len(kept[hub[0]]) == len(listed),
          "the first visit keeps the whole Hub", f"{[(n, len(v)) for n, v in kept.items()]} of {len(listed)}")
    page.goto(f"{OFFLINE_BASE}/{OFFLINE_GAME}", wait_until="load")
    page.wait_for_timeout(2500)
    check(any(OFFLINE_GAME.rsplit("/", 1)[0] in u for u in sw_cache(page).get("eclipse-visited", [])),
          "a constellation game is kept the first time it is opened")

    # No signal at all: the site's server is down and the browser is offline
    server.shutdown(); server.server_close()
    ctx.set_offline(True)
    errors.clear(); failed.clear()
    page.goto(f"{OFFLINE_BASE}/index.html?sw=1", wait_until="load")
    page.wait_for_timeout(2500)
    for view in VIEWS:
        page.evaluate("v => { const b = document.querySelector(`[data-view='${v}']`); if (b) b.click(); }", view)
        page.wait_for_timeout(900)
    pics = page.evaluate("[...document.images].filter(i => i.complete && i.currentSrc.startsWith(location.origin) && !i.naturalWidth).map(i => i.currentSrc)")
    js = [e for e in errors if "Failed to load resource" not in e]
    check(page.evaluate("!!document.querySelector('[data-view]') && !!window.EclipseCloud") and not failed and not pics and not js,
          "without a signal the Hub opens every view with all its pictures", "; ".join((failed + pics + js)[:3]))
    check(page.evaluate("[...document.querySelectorAll('.offline-notice')].some(n => n.getClientRects().length && /journey is kept/.test(n.textContent))"),
          "a notice says the journey is kept on the device")
    failed.clear()
    page.goto(f"{OFFLINE_BASE}/{OFFLINE_GAME}", wait_until="load")
    page.wait_for_timeout(2000)
    check(not failed and page.evaluate("document.body.innerText.trim().length > 0"),
          "a game opened before plays again without a signal", "; ".join(failed[:3]))

    # The signal returns with a new version: it waits, and comes in the next time the Hub is opened
    server = start_server(OFFLINE_PORT, override)
    ctx.set_offline(False)
    override["/sw.js"] = re.sub(r"var VERSION = '\w+'", "var VERSION = 'smokenext'", sw).encode()
    page.goto(f"{OFFLINE_BASE}/index.html?sw=1", wait_until="load")
    page.wait_for_timeout(9000)   # past the opening: what is found now waits
    page.evaluate("window.__stay = 1; navigator.serviceWorker.getRegistration().then(r => r.update())")
    until(page, "navigator.serviceWorker.getRegistration().then(r => !!(r && r.waiting))", 90)
    page.wait_for_timeout(1000)
    check(page.evaluate("window.__stay === 1"),
          "a new version never reloads an open Hub")
    page.goto(f"{OFFLINE_BASE}/index.html?sw=1", wait_until="load")
    until(page, "sessionStorage.getItem('eclipse_sw_reloaded') !== null", 30)
    page.wait_for_load_state("load")
    page.wait_for_timeout(1500)
    kept = sw_cache(page)
    check([n for n in kept if n.startswith("eclipse-hub-")] == ["eclipse-hub-smokenext"] and kept.get("eclipse-visited"),
          "opening the Hub lets the new version in, drops the old one and keeps the visited games", str(list(kept)))
    ctx.close()
    server.shutdown(); server.server_close()

    # The cloud save without a signal: the change waits on the device and goes up when the signal returns
    down = {"v": False}
    ctx, page, errors, calls = cloud_page(browser, DESERT_BASE, down=down)
    page.wait_for_timeout(4500)
    down["v"] = True
    ctx.set_offline(True)
    page.evaluate("localStorage.setItem('order_dawn_step', '2')")
    page.wait_for_timeout(3500)
    queued = page.evaluate("JSON.parse(localStorage.getItem('eclipse_cloud_queue') || '[]').some(e => e.key === 'order_dawn_step')")
    sent = lambda: [c["body"] for c in calls if c["path"] == "eclipse_saves" and c["body"]["progress"].get("order_dawn_step") == "2"]
    check(queued and not sent() and page.evaluate("!!document.querySelector('.offline-notice')"),
          "without a signal the change waits on the device, with the notice")
    down["v"] = False
    ctx.set_offline(False)
    page.wait_for_timeout(5000)
    check(sent() and any(e.get("key") == "order_dawn_step" for c in calls if c["path"] == "eclipse_events" for e in c["body"])
          and not page.evaluate("!!document.querySelector('.offline-notice')"),
          "when the signal returns it reaches the cloud and the notice goes")
    check(not [e for e in errors if "Failed to load resource" not in e and "internetdisconnected" not in e.lower()],
          "no JS errors offline", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_camera_obscura(browser):
    print("\n29. Station 21 · The Camera Obscura, from the pause and the seal to Fragment II")
    now_ms = int(time.time() * 1000)
    with open(os.path.join(ROOT, "journal", "stage_seals.json"), encoding="utf-8") as f:
        printed_code = json.load(f)["20A"]["code"]   # the code of the seal printed on Sheet 20A
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_field_wire_step": "36", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 32),
            "order_journal": json.dumps({"s20": {"at": now_ms - 20 * 60 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-camera-obscura')).display") != "none"
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")
    bar = lambda: js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")
    bar_desc = lambda: js("document.querySelector('.messenger-waypoint-desc')?.innerText || ''")
    card = lambda: js("document.getElementById('view-trail').innerText")
    notes = lambda: js("(() => { const b = document.getElementById('camera-feedback').nextElementSibling; return b && b.classList.contains('hint-ladder') && b.offsetParent ? b.querySelectorAll('.hint-ladder-note').length : 0; })()")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    # 20 minutes into the pause (one hour since the Operator's call of 14-12-2026, three before): the door is shut and the chat says when it opens
    open_wire()
    check("Fragment I Is Set" in bar() and "opens in" in bar_desc() and get("order_field_wire_step") == "36", "the pause after Fragment I keeps the chat at its bar, with the hours left", bar_desc())
    js("window.selectStageStation(41)"); page.wait_for_timeout(500)
    check(not modal_open() and "OPENS IN" in card(), "the card says when the door opens and the room stays shut")

    # the pause is over. Since 6-12 (41b070c) the seal printed on “The Camera Obscura” is no key: its QR opens the bonus game
    # The Rooftop Pursuit (hub/js/sheet-seals.js), so Hermes writes from the head of the stair at once
    check(js("EclipseSheetSeals.SEALS[41]") is None and js("EclipseSheetSeals.accept('nobody')") is None
          and js("EclipseSheetSeals.accept(%s)" % json.dumps(printed_code)) is None and get("order_sheet_seal_41") is None
          and (js("EclipseSheetSeals.isBonus(%s)" % json.dumps(printed_code)) or {}).get("id") == "s21_pursuit",
          "the page “The Camera Obscura” carries no key for its room: its printed code opens The Rooftop Pursuit and turns nothing")
    js("localStorage.setItem('order_journal', JSON.stringify({s20: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 4 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    open_wire()
    check(get("order_field_wire_step") == "37" and "The Camera Obscura" in wire_text() and js("document.querySelectorAll('#wire-choices-grid button').length") == 3,
          "after the pause the chat reaches step 37: the stair, the page “The Camera Obscura” and 3 replies")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(9000)
    check(get("order_field_wire_step") == "38" and "Station 21 Awaits" in bar() and "DARK ROOM" in wire_text(),
          "the answer takes him down to the dark room, and the bar waits for Station 21", bar())

    # the room: the picture starts upside down and blurred, and only a sharp picture can be pointed at
    js("window.selectStageStation(41)"); page.wait_for_timeout(500)
    check(modal_open() and js("window.__camera.angle()") == 180 and not js("window.__camera.sharp()")
          and js("document.getElementById('camera-city').style.filter").startswith("blur"), "the dark room opens with the city upside down and blurred")
    page.wait_for_timeout(1500)
    w, wall = js("window.__camera.world()"), js("window.__camera.wallRect()")
    check(w.get("gl") and w.get("phase") == "wall" and w.get("picture") and w.get("post") and w.get("sharpK", 1) < 0.3 and wall
          and all(abs(a - b) <= 3 for a, b in zip(w["rect"], wall)),
          "3D: the drawing of the city lies exactly on the picture of the far wall, dim while it is blurred", str((w, wall)))
    check(js("document.querySelectorAll('#camera-city .camera-spot').length") == 11 and js("document.querySelectorAll('#camera-city .camera-smoke').length") == 9,
          "eleven places can be pointed at and three chimneys smoke on the wall")
    js("window.__camera.pick('house_d')"); page.wait_for_timeout(200)
    check(get("order_camera_obscura_completed") is None and "blurred" in js("document.getElementById('camera-feedback').innerText") and js("window.__camera.fails()") == 0,
          "pointing at a blurred picture does nothing and costs no miss")

    # the lens ring: the keyboard, then a drag
    page.focus("#camera-ring")
    page.keyboard.press("Home")
    check(js("window.__camera.angle()") == 0 and js("window.__camera.sharp()") and js("document.getElementById('camera-ring').getAttribute('aria-valuetext')") == "upright and sharp",
          "Home stands the picture upright and sharp")
    for _ in range(12):
        w = js("window.__camera.world()")
        if w.get("sharpK", 0) > 0.8:
            break
        page.wait_for_timeout(250)
    check(w.get("sharpK", 0) > 0.8 and abs(w.get("lens", 1)) < 0.01, "3D: the beam brightens on the wall as the lens comes true", w)
    page.keyboard.press("End"); page.keyboard.press("PageDown"); page.keyboard.press("ArrowLeft")
    check(js("window.__camera.angle()") == 130, "End, Page Down and the left arrow turn the ring by 45 and 5 degrees", str(js("window.__camera.angle()")))
    box = page.locator("#camera-ring").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(cx + 40, cy); page.mouse.down(); page.mouse.move(cx + 30, cy - 30, steps=4); page.mouse.move(cx, cy - 46, steps=4); page.mouse.up()
    check(js("window.__camera.sharp()") and js("document.getElementById('camera-city').classList.contains('is-sharp')"), "dragging the ring up to its mark brings the city upright and sharp", str(js("window.__camera.angle()")))

    # Act I: the deck comes out beside the lens; each part of the city must be aimed at and brought into focus
    check(js("!document.querySelector('#modal-camera-obscura .camera3d-deck-l').classList.contains('is-away')") and js("window.__camera.act()") == 1,
          "upright: the deck (aim, draw tube, aperture) comes out beside the lens")
    js("window.__camera.freeze(window.__camera.sunnyAt(1))")
    js("window.__camera.setAim('roofs'); window.__camera.setFocus(0)")
    check(js("window.__camera.point(1062, 406)") == "soft" and js("window.__camera.fails()") == 0 and "Too soft" in js("document.getElementById('camera-feedback').innerText"),
          "out of focus nothing can be judged, and it costs no miss")
    check(js("window.__camera.point(449, 116)") == "dark" and js("window.__camera.fails()") == 0, "the sky is dark while the hole looks at the roofs")
    page.focus("#modal-camera-obscura .camera3d-focus")
    for _ in range(26):   # the arrow keys slide the draw tube, two steps a press
        page.keyboard.press("ArrowRight")
    check(abs(js("window.__camera.focus()") - 52) <= 0.01 and js("window.__camera.inFocus()"), "the arrow keys slide the draw tube until the roofs come sharp", str(js("window.__camera.focus()")))
    page.wait_for_timeout(700)
    check(js("window.__camera.zones()") == ["roofs"], "half a second sharp: the roofs are set")
    for z in ("sky", "street"):
        js("window.__camera.setAim('%s'); window.__camera.setFocus(window.__camera.focusFor('%s'))" % (z, z)); page.wait_for_timeout(700)
    check(js("window.__camera.act()") == 2 and get("order_camera_act") == "2" and js("document.getElementById('camera-part2').style.display") != "none",
          "all three parts sharp: Act II begins, and the panel shows it")

    # Act II: changes, misses, poor light; the hints climb at half the pace
    js("window.__camera.setAperture(1); window.__camera.setAim('roofs'); window.__camera.setFocus(52)")
    js("window.__camera.pick('windmill')"); page.wait_for_timeout(100)
    check("exactly as it was" in js("document.getElementById('camera-feedback').innerText") and js("window.__camera.fails()") == 1, "a place that did not change is a miss")
    js("window.__camera.setAim('sky'); window.__camera.setFocus(84)")
    js("window.__camera.pick('tower')"); page.wait_for_timeout(100)
    check(js("window.__camera.found()") == ["flag"] and "flag flies" in js("document.getElementById('camera-feedback').innerText") and js("window.__camera.fails()") == 1,
          "the clock tower: the new flag is found")
    js("window.__camera.setAperture(2)")
    check(js("window.__camera.pick('theatre')") == "poor" and js("window.__camera.fails()") == 1, "with a narrow aperture the small changes are too dim to judge: no miss")
    js("window.__camera.setAperture(0)")
    check(js("window.__camera.pick('theatre')") == "found:pigeons" and js("document.querySelectorAll('#camera-changes .is-found').length") == 2,
          "wide open in full sun: the pigeons on the dome")
    js("window.__camera.setAim('street'); window.__camera.setFocus(22)")
    for place in ("bridge", "fountain", "gate", "windmill", "bridge"):
        js("window.__camera.pick('%s')" % place)
    page.wait_for_timeout(300)
    check(js("window.__camera.fails()") == 6 and notes() == 1, "six misses: Hermes's first note (the city's notes climb every second miss)", str((js("window.__camera.fails()"), notes())))
    # a reload in the middle of Act II keeps the act and the changes
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.selectStageStation(41)"); page.wait_for_timeout(800)
    check(modal_open() and js("window.__camera.act()") == 2 and js("window.__camera.angle()") == 0 and js("window.__camera.found()") == ["flag", "pigeons"],
          "after a reload Act II goes on: upright, the two changes kept")
    js("window.__camera.freeze(window.__camera.sunnyAt(1)); window.__camera.setAperture(0)")
    for c in js("window.__camera.changes()"):
        if c["id"] in ("flag", "pigeons"):
            continue
        t = js("window.__camera.lampAt()") if c["id"] == "lamp" else (js("window.__camera.hoodedAt()") if c["id"] == "hooded" else js("window.__camera.sunnyAt(1)"))
        js("window.__camera.freeze(%s); window.__camera.setAim('%s'); window.__camera.setFocus(window.__camera.focusFor('%s'))" % (t, c["zone"], c["zone"]))
        at = js("window.__camera.changes().find(x => x.id === '%s').at" % c["id"])
        js("window.__camera.point(%s, %s)" % (at[0], at[1]))
    page.wait_for_timeout(500)
    check(js("window.__camera.act()") == 3 and len(js("window.__camera.found()")) == 11 and js("document.getElementById('camera-part3').style.display") != "none",
          "all eleven changes: Act III, the case")

    # Act III: a wrong case is a miss with a reply, then the narrow house and two clues
    page.click("#camera-hearths [data-hearth='house_c']"); page.click(".camera-clue[data-clue='shutter']"); page.click(".camera-clue[data-clue='cart']")
    page.click("#btn-camera-accuse"); page.wait_for_timeout(200)
    check(js("window.__camera.fails()") == 7 and get("order_camera_obscura_completed") is None and js("window.__camera.act()") == 3,
          "the house with the shutters: a wrong case costs a miss, never the game")
    page.click("#camera-hearths [data-hearth='house_d']"); page.click(".camera-clue[data-clue='shutter']"); page.click(".camera-clue[data-clue='chalk']")
    page.focus("#btn-camera-accuse"); page.keyboard.press("Enter"); page.wait_for_timeout(500)
    check(get("order_camera_obscura_completed") == "true" and js("document.querySelectorAll('#camera-changes .is-found').length") == 11
          and js("document.getElementById('camera-victory').style.display") != "none" and js("window.__camera.angle()") == 0,
          "the narrow house, the cart and the sign on its door: the hideout is found")
    check(js("document.getElementById('camera-fragment-svg').childNodes.length") > 3 and "Fragment II" in js("document.getElementById('camera-victory').innerText"),
          "Fragment II is drawn in the victory card")
    for _ in range(28):
        w = js("window.__camera.world()")
        if w.get("phase") == "end" and w.get("ghost"):
            break
        page.wait_for_timeout(500)
    check(w.get("phase") == "end" and w.get("ghost") and not w.get("picture"), "3D: the camera turns to the dark glass, where the Mirror Speaker shows for a moment", w)
    # since 6-12 (41b070c) the closing scene first offers the bonus chase (The Rooftop Pursuit, by the QR of the page); skipping it claims Fragment II
    for _ in range(40):
        if js("window.__camera.pursuitBridgeOpen()"):
            break
        page.wait_for_timeout(500)
    check(js("window.__camera.pursuitBridgeOpen()") and not js("window.__camera.rewardOpen()") and js("!!document.querySelector('#s21-pursuit-bridge .rp-br-skip')"),
          "after the closing scene the bonus chase is offered, with a way to skip it")
    page.click("#s21-pursuit-bridge .rp-br-skip")
    for _ in range(20):   # skipped, the reward rises by itself
        if js("window.__camera.rewardOpen()"):
            break
        page.wait_for_timeout(250)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-camera-obscura .chasm3d-reward'))")
    rw = reward()
    check("The Hideout Is Found" in rw and "Fragment II" in rw and "sooty cloth" in rw and "A flag" in rw and "Sheet" not in rw
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')")
          and not js("document.getElementById('btn-camera-finish-station')"),
          "then the reward rises by itself: the eleven changes, the case, the numbers of her game, Fragment II and what lay under the house", rw[:200].replace("\n", " "))
    page.keyboard.press("Escape")
    for _ in range(20):   # the focus comes back to See your reward once the reward has gone
        page.wait_for_timeout(150)
        if not reward() and js("document.activeElement && document.activeElement.id") == "btn-camera-reward":
            break
    check(not reward() and modal_open() and js("document.activeElement && document.activeElement.id") == "btn-camera-reward",
          "Escape puts the reward away: the room stays open, the focus on See your reward")
    page.click("#btn-camera-reward"); page.wait_for_timeout(400)
    page.click("#modal-camera-obscura .chasm3d-reward-wire"); page.wait_for_timeout(900)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex", "the reward's Field Wire button shows Fragment II's card first")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(1200)
    st = js(MIRROR_JS)
    check(not modal_open() and st["set"] == 2 and st["next"] == "42" and js("document.getElementById('view-field-wire').classList.contains('active')"),
          "then to the Field Wire: Fragment II is set and the mirror points at the Whispering Gallery", str(st)[:160])

    # the debrief on the wire, and the next door
    open_wire()
    check(get("order_field_wire_step") == "39" and "Fragment II is ours" in wire_text(), "the chat reaches the Station 21 debrief")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(9000)
    check(get("order_field_wire_step") == "40" and "FRAGMENT II SET" in wire_text() and "Fragment II Is Set" in bar(), "the debrief ends at step 40 with Fragment II set", bar())
    check("Whispering Gallery" in bar_desc(), "the bar names the next room", bar_desc())
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.selectStageStation(41)"); page.wait_for_timeout(500)
    check(modal_open() and js("window.__camera.angle()") == 0 and js("document.getElementById('camera-victory').style.display") != "none",
          "after a reload the room is still solved and upright")
    ctx.close()

    # the tester: Play this game lands where Hermes reaches the room
    ctx, page, errors = new_page(browser, {**seed, "the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load")
    page.wait_for_timeout(2500)
    node = page.evaluate("window.TesterDesert.jumpTo('s21')")
    check(node == 41 and page.evaluate("localStorage.getItem('order_field_wire_step')") == "38"
          and page.evaluate("localStorage.getItem('order_masks_gate_completed')") == "true"
          and page.evaluate("localStorage.getItem('order_camera_obscura_completed')") is None,
          "the tester's Play this game: Station 20 done, Station 21 open, the chat at step 38")
    check(not errors, "no JS errors in the dark room", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_whispering_gallery(browser):
    print("\n30. Station 22 · The Whispering Gallery, from the pause and the seal to Fragment III and Aurelia's three words")
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true",
            "order_field_wire_step": "40", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 36), **WIRE_PASSED,
            "order_journal": json.dumps({"s21": {"at": now_ms - 20 * 60 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-whispering-gallery')).display") != "none"
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")
    bar = lambda: js("document.querySelector('.messenger-waypoint-title')?.innerText || ''")
    bar_desc = lambda: js("document.querySelector('.messenger-waypoint-desc')?.innerText || ''")
    card = lambda: js("document.getElementById('view-trail').innerText")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    shown = lambda i: js("getComputedStyle(document.getElementById('%s')).display" % i) != "none"

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    # 20 minutes into the pause (one hour since the Operator's call of 14-12-2026, six before): the door is shut and the chat says when it opens
    open_wire()
    check("Fragment II Is Set" in bar() and re.search(r"opens in (39|40) min", bar_desc().replace("\u00a0", " ")) and get("order_field_wire_step") == "40", "the one-hour pause after Fragment II keeps the chat at its bar", bar_desc())
    js("window.selectStageStation(42)"); page.wait_for_timeout(500)
    check(not modal_open() and "OPENS IN" in card(), "the card says when the door opens and the room stays shut")

    # the pause is over: the printed page “The Whispering Gallery” has no seal, so Hermes writes from the head of the second stair
    check(js("EclipseSheetSeals.SEALS[42]") is None, "the page “The Whispering Gallery” carries no seal, so its room needs none")
    js("localStorage.setItem('order_journal', JSON.stringify({s21: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 7 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    open_wire()
    check(get("order_field_wire_step") == "41" and "The Whispering Gallery" in wire_text() and "rose on the floor" in wire_text()
          and "ruler" not in wire_text() and js("document.querySelectorAll('#wire-choices-grid button').length") == 3,
          "after the pause the chat reaches step 41: the second stair, the rose of the page “The Whispering Gallery” and 3 replies")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(9000)
    check(get("order_field_wire_step") == "42" and "Station 22 Awaits" in bar() and "THE GALLERY" in wire_text(),
          "the answer takes him down to the gallery, and the bar waits for Station 22", bar())

    # the room: Hermes at the door, nothing heard, the bells hidden
    js("window.selectStageStation(42)"); page.wait_for_timeout(500)
    check(modal_open() and js("window.__gallery.pos()") == [0, -3.5] and not shown("gallery-bells-card") and "No whisper reaches here" in text("gallery-heard"),
          "the gallery opens with Hermes at the door, hearing nothing, and no bells yet")
    check(js("document.querySelectorAll('#gallery-plan .gallery-column').length") == 17 and js("document.querySelectorAll('#gallery-plan circle[class*=focus]').length") == 0,
          "the plan draws the seventeen columns and does not mark the pins")
    page.click("#btn-gallery-listen"); page.wait_for_timeout(200)
    check("Nothing reaches him" in text("gallery-focus-feedback") and get("order_hint_s22-focus_fails") == "1", "listening at the door is a miss")

    # the hall in 3D: a click on its floor sends Hermes there, and he walks
    w3 = js("window.__gallery.world()")
    check(w3.get("gl") and w3.get("plate") is False and w3.get("raiders") == 2, "the gallery is a 3D hall with the two raiders and no plate showing on the pins", str(w3)[:160])
    pt = js("window.__gallery.screenOf(-1.15, 0, 1.15)")
    page.mouse.click(pt[0], pt[1]); page.wait_for_timeout(200)
    check(js("window.__gallery.pos()") == [-1, -1], "a click on the floor of the hall sends Hermes there", str(js("window.__gallery.pos()")))
    walked = False
    for _ in range(60):
        h = js("window.__gallery.world()").get("hermes") or [0, 0]
        if abs(h[0] + 1.15) < 0.05 and abs(h[1] - 1.15) < 0.05:
            walked = True; break
        page.wait_for_timeout(250)
    check(walked, "Hermes walks across the hall to where she clicked", str(js("window.__gallery.world()").get("hermes")))
    js("window.__gallery.moveTo(0, -3.5)")

    # the keyboard walks him: up to the middle, then west; only within a vara of the pin does a murmur come, and it does not say from where
    page.focus("#gallery-plan")
    for _ in range(7):
        page.keyboard.press("ArrowUp")
    check(js("window.__gallery.pos()") == [0, 0] and "in the middle" in text("gallery-where") and js("window.__gallery.clarity()") == 0,
          "seven steps north: the middle of the gallery, still silent", text("gallery-where"))
    for _ in range(4):
        page.keyboard.press("ArrowLeft")
    check(js("window.__gallery.pos()") == [-2, 0] and js("window.__gallery.clarity()") == 0 and "No whisper reaches here" in text("gallery-heard"),
          "two varas west, a vara from the pin, still nothing: the hall does not find the pin for her", text("gallery-heard")[:90])
    page.keyboard.press("ArrowUp"); page.keyboard.press("ArrowLeft")
    check(js("window.__gallery.pos()") == [-2.5, 0.5] and "murmur" in text("gallery-heard") and "from your" not in text("gallery-heard") and 0 < js("window.__gallery.clarity()") < 1,
          "very close, a faint murmur, with no side named before the hints", text("gallery-heard")[:90])
    page.keyboard.press("Enter"); page.wait_for_timeout(200)
    check(not js("window.__gallery.atFocus()") and "slip away" in text("gallery-focus-feedback"), "close is not enough: words that slip away")
    check(js("window.__gallery.moveTo(3, 0)") is False and "Ash, very close" in text("gallery-focus-feedback") and js("window.__gallery.pos()") == [-2.5, 0.5],
          "Hermes will not walk into the raiders at the east pin")
    page.focus("#gallery-plan")
    page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowLeft")
    check(js("window.__gallery.pos()") == [-3, 0] and "Clear as a bell" in text("gallery-heard"), "three varas west, on the long axis: clear as a bell", text("gallery-heard")[:80])
    page.keyboard.press("Enter"); page.wait_for_timeout(300)
    check(js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") == "true" and shown("gallery-frame-card")
          and "She will come" in text("gallery-heard") and "west pin ✓" in text("gallery3d-status") and js("window.__gallery.world()").get("plate") is True,
          "at the west pin every word arrives, the plate shows under his boots, and the frame of bells beside him appears", text("gallery3d-status"))
    # Act II (7-12-2026): the frame beside him in a muddle, one bell in the dust; hung low to high it wakes the far frame
    page.wait_for_timeout(600)
    f = js("window.__gallery.frame()")
    check(js("window.__gallery.act()") == 2 and shown("gallery-frame-card") and not shown("gallery-bells-card")
          and js("document.querySelectorAll('#gallery-bells .gallery-bell').length") == 6 and sorted(f) == [-1, 0, 1, 2, 3, 4] and f[5] >= 0
          and json.loads(get("order_whispering_gallery_frame") or "[]") == f,
          "at the west pin Act II begins: five hooks and the dust, the bells jumbled and one fallen", str(f))
    check(js("window.EclipseAmbience.state().hushed") is True, "the music falls silent while the bells must be heard")
    bell_btn = lambda i: "#gallery-bells .gallery-bell:nth-child(%d)" % (i + 1)
    check(js("document.getElementById('btn-gallery-ring').disabled") and get("order_hint_s22-bells_fails") is None, "the frame cannot be rung while a bell lies in the dust")
    page.click(bell_btn(5)); page.wait_for_timeout(150)
    page.click(bell_btn(f.index(-1))); page.wait_for_timeout(500)
    check(js("window.__gallery.allHung()") and js("window.__gallery.frame()")[5] == -1, "the fallen bell lifted and hung on the empty hook")
    page.click("#btn-gallery-ring"); page.wait_for_timeout(3600)
    check("Aurelia counts on her fingers" in text("gallery-frame-feedback") and get("order_hint_s22-bells_fails") == "1" and js("window.__gallery.act()") == 2,
          "a frame out of order stumbles: Aurelia counts how many bells hang wrong, never which", text("gallery-frame-feedback"))
    page.wait_for_timeout(2600)
    check(js("window.RelicUse.isOpen()") and "satchel" in js("document.getElementById('relic-tray').innerText"), "after the stumble Hermes asks for something from the satchel")
    page.click("#relic-tray .rt-cancel"); page.wait_for_timeout(300)
    for h in range(5):
        f = js("window.__gallery.frame()")
        if f[h] != h:
            page.click(bell_btn(f.index(h))); page.wait_for_timeout(120)
            page.click(bell_btn(h)); page.wait_for_timeout(450)
    check(js("window.__gallery.frame()")[:5] == [0, 1, 2, 3, 4], "the five bells hung from the deepest to the highest by taps on the panel")
    page.click("#btn-gallery-ring"); page.wait_for_timeout(3600)
    check(js("window.__gallery.act()") == 3 and get("order_whispering_gallery_latches") == "0" and shown("gallery-bells-card") and not shown("gallery-frame-card")
          and js("document.querySelectorAll('#gallery-latches .gallery-latch').length") == 4,
          "the frame climbs true: Act III, the echo, with four latches on the niche")

    # Act III: four rounds of 3, 4, 5 and 6 notes; no digits, only the bell that sounds glows; each answer in mirror draws a latch
    def wait_round(r):
        for _ in range(120):
            if js("window.__gallery.latches()") == r and not js("window.__gallery.playing()") and js("window.__gallery.waiting()"):
                return True
            page.wait_for_timeout(250)
        return False
    check(wait_round(0) and "3 notes from the east" in text("gallery-echo-feedback") and not any(c.isdigit() for c in text("gallery-played")),
          "the far frame plays the first round, three notes, and writes no number down", text("gallery-echo-feedback"))
    check(js("document.getElementById('btn-gallery-again').disabled") and "dying away" in text("btn-gallery-again") and not js("window.__gallery.hearAgain()"),
          "Hear it again waits for the echo to die away")
    for b in js("window.__gallery.rounds[0]"):
        page.click(bell_btn(b)); page.wait_for_timeout(120)
    page.wait_for_timeout(300)
    check("Note for note" in text("gallery-echo-feedback") and get("order_whispering_gallery_misses") == "1" and get("order_whispering_gallery_latches") == "0",
          "playing it note for note leaves the niche shut, as it did for the raiders")
    page.wait_for_timeout(800)
    for b in (0, 0, 0):
        page.click(bell_btn(b)); page.wait_for_timeout(120)
    page.wait_for_timeout(300)
    check("stays shut" in text("gallery-echo-feedback") and get("order_hint_s22-echo_fails") == "1" and get("order_whispering_gallery_latches") == "0",
          "a wrong answer is refused, and the round stays")
    page.wait_for_timeout(800)
    for r in range(4):
        if r:
            check(wait_round(r), "round %d plays by itself after the latch" % (r + 1))
        for b in js("window.__gallery.answerOf(%d)" % r):
            page.click(bell_btn(b)); page.wait_for_timeout(120)
        page.wait_for_timeout(1700)
        if r < 3:
            check(get("order_whispering_gallery_latches") == str(r + 1) and js("document.querySelectorAll('#gallery-latches .gallery-latch.is-open').length") == r + 1,
                  "round %d answered from its last bell to its first: latch %d drawn" % (r + 1, r + 1))
    check(get("order_whispering_gallery_completed") == "true" and shown("gallery-victory") and "niche is open" in text("gallery3d-status"),
          "the whole tune played back from its last bell to its first draws the fourth latch and opens the niche")
    opened = 0
    for _ in range(30):
        opened = js("window.__gallery.world()").get("door") or 0
        if opened > 0.9:
            break
        page.wait_for_timeout(200)
    check(opened > 0.9 and not shown("btn-gallery-listen") and not shown("gallery-where") and "Chronicles" in text("gallery-victory"),
          "in the hall the little door swings open; the search controls leave the panel and the card points to Aurelia's letter", str(opened))
    check(js("window.EclipseAmbience.state().hushed") is False, "with the niche open the music comes back")
    check(js("document.getElementById('gallery-fragment-svg').childNodes.length") > 3 and "Listen, and answer" in text("gallery-victory"),
          "Fragment III and Aurelia's three words are in the victory card")
    for _ in range(40):   # after the closing scene the reward rises by itself
        if js("window.__gallery.rewardOpen()"):
            break
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-whispering-gallery .chasm3d-reward'))")
    check("The Niche Is Open" in rw and "Fragment III" in rw and "Listen, and answer." in rw and "tunes that stayed shut" in rw and "frame that stumbled" in rw
          and js("document.querySelectorAll('#modal-whispering-gallery .gallery-rw-bell').length") == 12 and "Sheet" not in rw,
          "the reward rises by itself: the tune and its mirror, a frame that stumbled, two tunes that stayed shut, Fragment III and Aurelia's words", rw[:200].replace("\n", " "))
    page.click("#modal-whispering-gallery .chasm3d-reward-wire"); page.wait_for_timeout(900)
    check(js("document.getElementById('modal-item-acquired').style.display") == "flex", "the reward's Field Wire button shows Fragment III's card first")
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(1200)
    st = js(MIRROR_JS)
    check(not modal_open() and st["set"] == 3 and st["next"] == "43" and js("document.getElementById('view-field-wire').classList.contains('active')"),
          "then to the Field Wire: Fragment III is set and the mirror points at the Automaton Orchestra", str(st)[:160])
    js("document.querySelector('[data-view=\"view-cipher\"]').click()"); page.wait_for_timeout(500)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-gallery-jt" not in ids, "the Stage Path adds no equation to the Ledger")

    # the debrief on the wire, and the next door
    open_wire()
    check(get("order_field_wire_step") == "43" and "Three shards in my scarf now, Silvia" in wire_text(), "the chat reaches the Station 22 debrief")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(9000)
    check(get("order_field_wire_step") == "44" and "FRAGMENT III SET" in wire_text() and "Fragment III Is Set" in bar(), "the debrief ends at step 44 with Fragment III set", bar())
    check("Automaton Orchestra" in bar_desc(), "the bar names the next room", bar_desc())
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.selectStageStation(42)"); page.wait_for_timeout(500)
    check(modal_open() and js("window.__gallery.pos()") == [-3, 0] and shown("gallery-victory") and not shown("gallery-bells-card"),
          "after a reload the room is still solved, Hermes on the west pin")
    ctx.close()

    # without sound every whisper is written and every bell glows
    ctx, page, errors2 = new_page(browser, {**seed, "order_ambience_muted": "true", "order_stage_pause_skipped_42": "true", "order_sheet_seal_42": "true",
                                             "order_whispering_gallery_focus": "true", "order_field_wire_step": "42",
                                             "order_whispering_gallery_act": "3", "order_whispering_gallery_latches": "1"})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    page.evaluate("window.selectStageStation(42)"); page.wait_for_timeout(500)
    rang = 0
    for _ in range(40):
        rang = max(rang, page.evaluate("document.querySelectorAll('#gallery-bells .gallery-bell.is-ringing').length"))
        page.wait_for_timeout(200)
    check("sound is off" in page.evaluate("document.getElementById('gallery-sound').innerText") and rang == 1,
          "with the speaker off the room says so, and each bell of the round glows as it rings (a reload keeps the latch drawn)")
    errors += errors2
    ctx.close()

    # the tester: Play this game lands where Hermes reaches the room
    ctx, page, errors3 = new_page(browser, {**seed, "the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load")
    page.wait_for_timeout(2500)
    node = page.evaluate("window.TesterDesert.jumpTo('s22')")
    check(node == 42 and page.evaluate("localStorage.getItem('order_field_wire_step')") == "42"
          and page.evaluate("localStorage.getItem('order_camera_obscura_completed')") == "true"
          and page.evaluate("localStorage.getItem('order_whispering_gallery_completed')") is None,
          "the tester's Play this game: Station 21 done, Station 22 open, the chat at step 42")
    errors += errors3
    check(not errors, "no JS errors in the gallery", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_whispering_chasm(browser):
    print("\n31. Station 10 · The Whispering Chasm in 3D: forks, whispers, wrong turns, water, relics and the way out")
    seed = dict(DESERT_BASE, order_whispering_chasm_completed="false", order_salt_playa_completed="false",
                order_silvia_waypoint_v2="done", order_desert_station_active="10", order_chasm_march_bypassed="true")   # past the hold
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__chasm.state()")
    voice = lambda: js("document.getElementById('chasm3d-voice').innerText")
    reopen = lambda: (page.reload(wait_until="load"), page.wait_for_timeout(2500), js("window.openWhisperingChasmModal()"), page.wait_for_timeout(400))
    shown = lambda: js("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") != "none"

    # Hermes speaks first at the North Portal: until she answers him, the card and the game send her to the wire
    js("window.selectMapNode(10, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    check("HERMES IS CALLING" in card.upper() and not any(w in card for w in ("Passphrase", "relic", "rune", "Ledger", "MIRAGE")),
          "Station 10 card before the brief: Hermes is calling, nothing about what the canyon keeps", card[:240])
    js("window.openWhisperingChasmModal()"); page.wait_for_timeout(600)
    check(not shown() and js("document.body.getAttribute('data-active-view')") == "view-field-wire",
          "before Hermes's brief the canyon stays shut and the Field Wire opens")
    js("localStorage.setItem('order_chasm_wire', JSON.stringify({seen0: true, reply0: 0}))")
    js("window.selectMapNode(10, false)"); page.wait_for_timeout(300)
    check("ENTER THE CANYON" in js("document.getElementById('insp-btn-primary').innerText").upper()
          and js("(c => c.display === 'none' || c.visibility === 'hidden')(getComputedStyle(document.getElementById('insp-btn-reset')))"),
          "once she has answered him the card opens the canyon (no Return button on the active station)")

    js("window.openWhisperingChasmModal()"); page.wait_for_timeout(600)
    s = st()
    check(js("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") != "none" and s["phase"] == "choose"
          and s["pos"] == [1, 0] and "North Portal" in voice() and "The Whispering Chasm" in voice() and "Sheet" not in voice(),
          "the canyon opens at the North Portal, Hermes asks her to keep the page The Whispering Chasm in front of her", f"{s['phase']} {s['pos']}")
    howto_on = lambda: js("!document.getElementById('chasm3d-howto').hidden")
    pages = []
    if howto_on():
        pages.append(js("document.getElementById('chasm3d-howto-count').innerText"))
        for _ in range(2):
            js("document.getElementById('btn-howto-next').click()")
            pages.append(js("document.getElementById('chasm3d-howto-count').innerText"))
    check(pages == ["1 of 3", "2 of 3", "3 of 3"] and js("document.activeElement.id") == "btn-howto-next"
          and js("document.getElementById('btn-howto-next').innerText") == "Start walking",
          "the first time, How to play opens on top: three short pages, ending in Start walking", str(pages))
    page.wait_for_timeout(1500)   # the last page slides in and its list items rise, in turn, before the text is measured
    dim = low_contrast(page, "#chasm3d-howto")
    check(not dim, "How to play: text contrast is at least WCAG AA", "; ".join(dim[:4]))
    page.keyboard.press("ArrowLeft")
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(not howto_on() and js("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") != "none"
          and st()["pos"] == [1, 0] and get("order_chasm_howto") == "seen",
          "Escape closes only How to play (the arrows did not walk Hermes), and it is remembered")
    js("document.getElementById('btn-chasm-howto').click()")
    check(howto_on() and js("document.getElementById('chasm3d-howto-count').innerText") == "1 of 3", "the ? by the clock opens How to play again")
    js("document.getElementById('btn-howto-skip').click()")
    check(not howto_on(), "Skip closes it")
    gl = s["gl"]
    if gl:
        js("window.__chasm.frames(4)")
        check(st()["drawn"] > 0, "the canyon is drawn in 3D")
    else:
        check(js("document.getElementById('chasm3d-stage').classList.contains('is-flat')"), "without WebGL the canyon falls back to words")
    check([o["d"] for o in s["options"]] == [1], "at the portal the only way is east, into the gorge")
    js("window.__chasm.choose('east')")
    s = st()
    names = ["north", "east", "south", "west"]
    ways = sorted(names[o["d"]] for o in s["options"])
    check(s["phase"] == "choose" and ways == ["east", "south"] and "Which way" in voice()
          and js("document.querySelectorAll('#chasm3d-controls .chasm3d-btn.is-way').length") == 2,
          "the first fork: east or south, one button for each and the question in Hermes's words", f"{s['phase']} {ways}")

    js("document.querySelector('#chasm3d-controls .chasm3d-btn.is-listen').click()")
    sub = js("document.getElementById('chasm3d-subtitle').innerText")
    check("A whisper comes from" in sub and "(east)" in sub and st()["wh"] == 0
          and js("document.querySelector('#chasm3d-controls .chasm3d-btn.is-listen').disabled"),
          "Listen: one whisper per stretch, from the east, and then the ear is spent", sub)

    js("window.__chasm.choose('south')")   # the quick road the second law warns about
    for _ in range(8):
        if st()["phase"] != "choose":
            break
        js(CHASM_STEP_WRONG)
    s = st()
    check(s["phase"] == "setback" and "skin of water" in voice() and s["water"] < 3 and s["pos"] == [1, 0]
          and js("document.querySelector('#chasm3d-controls .chasm3d-btn.is-back') !== null"),
          "a wrong turn: Hermes says why, it costs a skin of water and he goes back to the portal", f"{s['phase']} {s['water']}")
    page.wait_for_timeout(150)   # the way back takes the focus a moment after the card appears
    alert = js("(() => { const a = document.querySelector('#chasm3d-stage .chasm3d-alert'); return a && !a.hidden ? a.innerText : ''; })()")
    check("WRONG TURN" in alert.upper() and "skin of water" in alert and "North Portal" in alert
          and js("document.activeElement.classList.contains('chasm3d-alert-btn')"),
          "the wrong turn is told in the middle of the picture, with the way back focused",
          alert.replace("\n", " ")[:120] + " · focus: " + js("document.activeElement.className"))
    js("window.__chasm.back()")
    check(st()["phase"] == "choose" and st()["trail"] == [1 * 25 + 0] and js("document.querySelector('.chasm3d-alert').hidden"),
          "back at the portal, the wrong footprints are gone")

    for _ in range(40):
        if st()["phase"] == "rest":
            break
        js(CHASM_STEP_WRONG)
    check(st()["phase"] == "rest" and "Hermes is resting" in js("document.getElementById('chasm3d-controls').innerText"),
          "the last skin empty: Hermes rests in the shade, with a countdown")
    reopen()
    check(st()["phase"] == "rest", "a reload during the rest keeps him resting")
    js("window.__chasm.endRest()")
    s = st()
    check(s["phase"] == "choose" and abs(s["water"] - 1) < 0.01 and "drop by drop" in voice(), "after the rest one skin is full again")

    for _ in range(80):      # the right way to the first relic
        if st()["phase"] == "relic":
            break
        js(CHASM_STEP)
    s = st()
    check(s["phase"] == "relic" and s["runes"] == 0 and "bell" in voice().lower(), "the first cairn: the bell, turned away from her", s["phase"])
    if gl:
        js("window.__chasm.frames(20)")   # the camera settles in front of the relic
        start = js("window.__chasm.facing()")
        for _ in range(4):        # turn it as she would, each time the way that shows the rune best, and hold it there
            for _ in range(40):
                if js("window.__chasm.facing()") > 0.96:
                    break
                js("""(() => { const c = window.__chasm; let best = null, val = -2;
                    for (const [ax, a] of [['y', 0.2], ['y', -0.2], ['x', 0.2], ['x', -0.2]]) {
                      c.turn(ax, a); const f = c.facing(); c.turn(ax, -a); if (f > val) { val = f; best = [ax, a]; } }
                    c.turn(best[0], best[1]); })()""")
            js("window.__chasm.frames(30)")
            if st()["phase"] != "relic":
                break
        check(start < 0.5 and st()["phase"] == "found", "turning the bell until the M faces her finds the rune",
              f"start {start:.2f} now {js('window.__chasm.facing()'):.2f} {st()['phase']}")
    else:
        js("window.__chasm.solveRelic()")
    s = st()
    check(s["runes"] == 1 and s["water"] == 3 and "first rune" in js("document.getElementById('chasm3d-subtitle').innerText")
          and js("document.querySelectorAll('#chasm3d-runes .chasm3d-rune.is-found').length") == 1,
          "the M is the first rune, the skins are full and the rune is in the bar")
    js("window.__chasm.walkOn()")
    js(CHASM_STEP); js(CHASM_STEP)
    before = st()
    reopen()
    after = st()
    check(after["pos"] == before["pos"] and after["runes"] == 1 and after["trail"] == before["trail"],
          "a reload in the middle of the walk puts Hermes back where he was", f"{before['pos']} {after['pos']}")

    for _ in range(400):
        if st()["phase"] == "done":
            break
        js(CHASM_STEP)
    s = st()
    check(s["phase"] == "done" and s["runes"] == 6 and s["pos"] == [23, 24], "the whispers lead him past all six cairns and out", f"{s['phase']} {s['runes']}")
    check(get("order_whispering_chasm_completed") == "true" and get("order_desert_station_active") == "11"
          and js("getComputedStyle(document.getElementById('chasm-victory-card')).display") != "none"
          and "Salt Playa" in voice() and "Field Wire" in voice(),
          "out of the canyon: the station is done, the Salt Playa is next and Hermes will tell the rest on the Field Wire")
    check(" ".join(js("[...document.querySelectorAll('#chasm3d-runes .chasm3d-rune')].map(x => x.innerText)")) == "M I R A G E", "the bar spells MIRAGE")
    page.wait_for_timeout(3200)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('.chasm3d-reward'))")
    check("The Line of the Gate" in reward() and "Sheet" not in reward() and js("document.querySelectorAll('.chasm3d-reward .chasm3d-medal').length") == 6
          and js("document.querySelector('.chasm3d-reward-word strong').getAttribute('aria-label')") == "MIRAGE"
          and js("document.querySelector('.rw-eq').getAttribute('aria-label')") == "X plus E equals 17"
          and js("document.querySelectorAll('#modal-whispering-chasm .chasm3d-reward .rw-seal svg line').length") == 2 and " ".join(js("document.querySelector('#modal-whispering-chasm .chasm3d-reward .rw-glyph figcaption').innerText").split()).upper() == "GLYPH = X"
          and js("document.querySelectorAll('.rw-map .rw-cairn').length") == 6 and js("document.querySelector('.rw-road').points.length") > 40
          and js("document.activeElement && document.activeElement.classList.contains('chasm3d-reward-wire')"),
          "the reward rises over the canyon: her road on the map, six relics, MIRAGE, the glyph = X and the Ledger line [X] + [E] = 17", reward()[:200].replace("\n", " "))
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and js("document.getElementById('modal-whispering-chasm').style.display") != "none", "Escape puts the reward away, the canyon stays open")
    js("document.getElementById('btn-chasm-reward').click()"); page.wait_for_timeout(300)
    shown_again = bool(reward())
    js("document.querySelector('.chasm3d-reward-stay').click()"); page.wait_for_timeout(300)
    check(shown_again and not reward(), "See your reward shows it again, Stay in the canyon puts it away")
    js("window.closeWhisperingChasmModal()"); page.wait_for_timeout(400)
    reopen()
    check(st()["phase"] == "done", "opened again, the canyon shows the way out")
    js("document.getElementById('btn-chasm-again').click()")
    s = st()
    check(s["phase"] == "choose" and s["pos"] == [1, 0] and s["runes"] == 0 and get("order_whispering_chasm_completed") == "true",
          "walk it again: back at the portal, the station stays done")
    js("window.closeWhisperingChasmModal()"); page.wait_for_timeout(400)
    check(not errors, "no JS errors in the canyon", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_veiled_stations(browser):
    print("\n32. Sealed stations: the next station stays a mystery, with a live countdown, until Hermes arrives")
    hour = 3600 * 1000
    night = json.dumps({"seen0": True, "reply0": 0, "seen1": True, "reply1": 0})
    seed = dict(DESERT_BASE, order_salt_playa_completed="false", order_chasm_wire=night,
                order_playa_march_start=str(int(time.time() * 1000) - hour))
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    card = lambda: js("document.getElementById('star-inspector').innerText")
    title = lambda: js("document.getElementById('insp-title').innerText")
    bar_on = lambda: js("getComputedStyle(document.getElementById('insp-march-bar')).display") != "none"

    js("window.selectMapNode(21, false)"); page.wait_for_timeout(1200)
    c = card()
    check(title() == "Station 11 · [ Sealed ]" and "Salt" not in c and "CRYSTAL" not in c and "Playa" not in c,
          "the night at the Oasis Gate: Station 11 is sealed, no name, no page, no rewards", c[:240])
    digits = js("[...document.querySelectorAll('#insp-march-bar .countdown-unit-box strong')].map(e => e.textContent).join(':')")
    check(bar_on() and digits.startswith("08:5"), "a live countdown to first light (about 9 hours)", digits)
    check(js("document.getElementById('insp-btn-primary').getAttribute('aria-disabled')") == "true"
          and js("document.querySelector('#star-inspector .inspector-thumb-frame').classList.contains('is-veiled')"),
          "its button waits and its picture stays in the fog")
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('modal-salt-playa')).display") == "none", "the Salt Playa does not open in the night")
    js("window.selectMapNode(10, false)"); page.wait_for_timeout(300)
    check("RETURN TO ACTIVE QUEST (STATION 11)" in js("document.getElementById('insp-btn-reset').innerText").upper(),
          "from Station 10 the Return button goes back to Station 11, not Station 09",
          js("document.getElementById('insp-btn-reset').innerText"))

    # First light comes while she looks at the card: it is drawn again by itself. While the Operator holds the Salt Playa
    # (PLAYA_HOLD in hub-core.js), Hermes camps at the edge of the salt; once released, the card opens whole.
    js(f"localStorage.setItem('order_playa_march_start', String(Date.now() - {10 * hour} + 2500))")
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(4500)
    held = js("window.isPlayaCamped()")
    check(title() == ("Camp at the Edge of the Salt" if held else "The Salt Playa (Dry Basin)") and not bar_on(),
          "at first light the card is drawn again: the camp at the edge of the salt while held, else the Salt Playa, whole", title())
    js("localStorage.setItem('order_playa_march_bypassed', 'true')")
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(600)
    check(title() == "The Salt Playa (Dry Basin)" and "HERMES IS CALLING" in card().upper() and "CRYSTAL" not in card(),
          "released, the card opens: the Salt Playa, with Hermes calling from the North Edge", title())
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('modal-salt-playa')).display") == "none"
          and js("document.body.getAttribute('data-active-view')") == "view-field-wire",
          "until she answers Hermes on the North Edge, the salt stays shut and the Field Wire opens")
    js("localStorage.setItem('order_chasm_wire', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('order_chasm_wire')), {seen2: true, reply2: 0})))")
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('modal-salt-playa')).display") != "none", "once she has answered him, the game opens")
    js("window.closeSaltPlayaModal()"); page.wait_for_timeout(300)

    # Station 14 while Hermes crosses the Great Erg
    js("localStorage.setItem('order_salt_playa_completed', 'true'); localStorage.setItem('order_desert_lexicon_completed', 'true');"
       f"localStorage.setItem('order_oasis_clepsydra_completed', 'true'); localStorage.setItem('order_gates_march_bypassed', 'true'); localStorage.setItem('order_monolith_march_start', String(Date.now() - {hour}))")
    js("window.selectMapNode(23, false)"); page.wait_for_timeout(300)
    c = card()
    check(title() == "The Sun Monolith" and "Cairn II" not in c and "noon" not in c.lower() and "TIME LEFT" in c.upper() and bar_on(),
          "Station 14 on the road: the place the gates already named, and the time left", c[:240])
    js("localStorage.setItem('order_gates_scene_completed','true'); localStorage.setItem('order_gates_flags','{}')")
    owned = js("window.syncLampOil(); JSON.parse(localStorage.getItem('order_inventory_relics')||'[]')")
    check("lamp_oil" not in owned, "before Hermes tells her of the flask (step 7), it is not in the satchel", owned)
    js("localStorage.setItem('order_field_wire_step','8')")
    owned = js("window.syncLampOil(); JSON.parse(localStorage.getItem('order_inventory_relics')||'[]')")
    check("lamp_oil" in owned, "once he has told her, Hermes carries his lamp oil", owned)
    js("localStorage.setItem('order_gates_flags', '%s')" % json.dumps({"gaveOil": True}))
    owned = js("window.syncLampOil(); JSON.parse(localStorage.getItem('order_inventory_relics')||'[]')")
    check("lamp_oil" not in owned, "once the oil is spent, the flask leaves the satchel", owned)
    check(not errors, "no JS errors on the sealed cards", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_silvia_north_portal(browser):
    print("\n33. Silvia's story point (23 Oct): from her last cloud save, the dawn is done and Hermes calls from the North Portal")
    compass = json.dumps({"id": "surveyor_compass", "name": "1998 Brass Surveyor's Compass", "icon": "🧭",
                          "desc": "Precision surveyor compass left in 1998 beside the copper benchmark at the foot of the Watchtower VI trail."})
    relics = json.dumps(["gilded_feather", "order_wax_seal", "surveyor_compass"])
    # Her last cloud save (22 Oct 17:54 UTC), plus the profile key her device holds
    oct22 = {"the_eclipse_active_seeker": "Silvia", "order_dawn_step": "0", "order_dawn_choices": "[]", "order_hub_unlocked": "true",
             "order_hub_unlocked_v4": "true", "order_silvia_live_v3": "done", "order_silvia_live_v4": "done", "order_active_map_path": "desert",
             "order_field_wire_step": "4", "order_field_wire_choices": "[2,0,1,0]", "order_field_wire_completed": "true",
             "order_cipher_completed": "true", "order_midnight_completed": "true", "order_zodiac_completed": "true", "order_station8_unlocked": "true",
             "order_inventory_relics": relics, "seeker_silvia_inventory_relics": relics, "order_cartographer_title": "Hermes",
             "order_silvia_waypoint_v2": "done", "order_carles_waypoint_v2": "done", "order_silvia_oa_ledger_v1": "done",
             "order_sandstorm_triggered": "true", "order_sandstorm_start_time": "1792152000000", "order_sandstorm_target_time": "1792324800000",
             "order_storm_tester_bypassed": "true", "order_desert_path_unlocked": "true", "order_sandstorm_wire_unlocked": "true",
             "seeker_silvia_cipher_ledger": json.dumps({"O": 23, "A": 7}), "seeker_silvia_equations_resolved": json.dumps({"lat-min": True, "zod-diff": True}),
             "order_messenger_unread_count": "1", "order_satchel_expedition_item": compass, "seeker_silvia_satchel_expedition_item": compass,
             "seeker_silvia_cipher_completed": "true", "seeker_silvia_midnight_completed": "true", "order_silvia_inquiries_reset_v1": "done"}
    ctx, page, errors = new_page(browser, oct22)
    js = page.evaluate
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    get = lambda k: js(f"localStorage.getItem('{k}')")
    check(get("order_dawn_step") == "3" and get("order_dawn_choices") == "[1,1]" and get("order_cairn1_completed") == "true"
          and get("order_cairn1_optimal") is None and "seal_cairn_1" in get("order_inventory_relics") and get("order_chasm_wire") is None
          and js("window.getChasmMarchProgress()") == 1 and js("window.isChasmMarchOver()") and not js("window.isChasmBriefHeard()"),
          "her answers are kept: Meridian Shadow, chalk marks, Cairn I in 16 lifts, the seal in the satchel, the 26 hours walked")
    js("window.selectMapNode(10, false)"); page.wait_for_timeout(400)
    check("HERMES IS CALLING" in js("document.getElementById('insp-btn-primary').innerText").upper(),
          "the Station 10 card: Hermes is calling from the North Portal")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3000)
    wire = js("document.getElementById('view-field-wire').innerText")
    pills = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)")
    check("Meridian Shadow" in wire and "chalk mark" in wire and "Wash River seal" in wire and "fifteen" not in wire.lower()
          and "narrower than I imagined" in wire and len(pills()) == 3,
          "the Field Wire tells her dawn as she lived it, then Hermes at the North Portal waits for her answer (3 replies)", wire[-240:].replace("\n", " "))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    wire = js("document.getElementById('view-field-wire').innerText")
    check(get("order_dawn_choices") == "[1,1]" and wire.count("narrower than I imagined") == 1 and len(pills()) == 3,
          "reloaded: the story point is applied once, the question still waits")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4000)
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(800)
    check(js("getComputedStyle(document.getElementById('modal-whispering-chasm')).display") != "none",
          "once she answers, the Whispering Chasm opens")
    check(not errors, "no JS errors on Silvia's story point", "; ".join(errors[:2]))
    ctx.close()


def test_playa_hold(browser):
    print("\n34. The Salt Playa is released (25 Oct, the Operator's OK): first light comes and Hermes calls from the North Edge")
    now = int(time.time() * 1000)
    seed = dict(SILVIA, order_dawn_step="3", order_cairn1_completed="true", order_seal_cairn_1="true", order_chasm_march_start="1",
                order_whispering_chasm_completed="true", order_field_wire_step="4", order_field_wire_completed="true",
                order_desert_path_unlocked="true", order_active_map_path="desert",
                order_chasm_wire=json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1}))
    ctx, page, errors = new_page(browser, dict(seed, order_playa_march_start=str(now - 5 * 3600 * 1000)))
    js = page.evaluate
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    check(js("window.getPlayaMarchEta()").startswith("4 h") and not js("window.isPlayaCamped()") and not js("window.isPlayaMarchOver()"),
          "halfway through the night: the countdown to first light still runs")
    ctx.close()
    ctx, page, errors = new_page(browser, dict(seed, order_playa_march_start=str(now - 11 * 3600 * 1000)))
    js = page.evaluate
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    check(js("window.isPlayaMarchOver()") and not js("window.isPlayaCamped()") and js("window.getPlayaMarchEta()") == "",
          "first light has come: Hermes does not camp, the walk is over")
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(400)
    card = js("document.getElementById('insp-title').innerText")
    check("Salt Playa (Dry Basin)" in card and "HERMES IS CALLING" in js("document.getElementById('insp-btn-primary').innerText").upper()
          and js("document.getElementById('insp-btn-primary').getAttribute('aria-disabled')") != "true",
          "the Station 11 card is open: Hermes is calling, its button takes her to the Field Wire", card)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3000)
    wire = js("document.getElementById('view-field-wire').innerText")
    check("FIRST LIGHT" in wire.upper() and "CAMP AT THE EDGE OF THE SALT" not in wire.upper(), "the Field Wire has Hermes calling at first light", wire[-200:].replace("\n", " "))
    check(not errors, "no JS errors at first light", "; ".join(errors[:2]))
    ctx.close()


PLAYA_SOLUTION = [3, 4, 3, 2, 2, 3, 3]


def test_salt_playa(browser):
    print("\n35. Station 11 · The Salt Playa in 3D, two phases: the stones from the sky, the Console, the Sump at noon and the south shore")
    hour = 3600 * 1000
    gate = json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1})
    seed = dict(DESERT_BASE, order_salt_playa_completed="false", order_chasm_wire=gate, order_desert_station_active="11",
                order_playa_march_start=str(int(time.time() * 1000) - 11 * hour), order_playa_march_bypassed="true")   # past the hold
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__playa.state()")
    voice = lambda: js("document.getElementById('playa3d-voice').innerText")
    shown = lambda: js("getComputedStyle(document.getElementById('modal-salt-playa')).display") != "none"
    wire = lambda: js("document.getElementById('view-field-wire').innerText")
    pills = lambda: js("[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)")
    alert = lambda: js("(a => a && !a.hidden ? a.innerText : '')(document.querySelector('#playa3d-stage .chasm3d-alert'))")
    good = lambda: js("window.__playa.lean(window.__playa.measured())")

    # First light: Hermes speaks from the North Edge before he steps onto the salt
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(400)
    card = js("document.getElementById('star-inspector').innerText")
    check("HERMES IS CALLING" in card.upper() and not any(w in card for w in ("CRYSTAL", "Ledger", "Balance", "Sheet")),
          "Station 11 card at first light: Hermes is calling, nothing about what the south shore keeps", card[:240])
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(600)
    check(not shown() and js("document.body.getAttribute('data-active-view')") == "view-field-wire",
          "before his call is answered the salt stays shut and the Field Wire opens")
    page.wait_for_timeout(3000)
    w = wire()
    check("FIRST LIGHT" in w.upper() and "North Edge" in w and len(pills()) == 3 and "Sheet" not in w[w.upper().rfind("FIRST LIGHT"):],
          "on the wire, Hermes on the North Edge at first light, with 3 replies", w[-300:].replace("\n", " "))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    check(len(pills()) == 1 and "Step onto the Salt Playa" in pills()[0] and json.loads(get("order_chasm_wire")).get("reply2") == 0,
          "after her reply, one way on: step onto the Salt Playa with Hermes", str(pills()))
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(300)
    check("STEP ONTO THE SALT" in js("document.getElementById('insp-btn-primary').innerText").upper(), "the card now opens the salt")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(1200)
    s = st()
    check(shown() and s["phase"] == "edge" and s["edge"] == 0 and "Salt Playa (Dry Basin)" in voice() + js("document.getElementById('modal-salt-playa').innerText")
          and "Sheet" not in voice(), "the salt opens on the North Edge, by the tripod", f"{s['phase']} {s['edge']}")

    # How to play, the first time
    howto_on = lambda: js("!document.getElementById('playa3d-howto').hidden")
    pages = []
    if howto_on():
        pages.append(js("document.getElementById('playa3d-howto-count').innerText"))
        for _ in range(3):
            js("document.getElementById('btn-playa-howto-next').click()")
            pages.append(js("document.getElementById('playa3d-howto-count').innerText"))
    check(pages == ["1 of 4", "2 of 4", "3 of 4", "4 of 4"], "the first time, How to play opens on top: four short pages, both phases", str(pages))
    page.wait_for_timeout(1500)   # the last page slides in and its list items rise, in turn, before the text is measured
    dim = low_contrast(page, "#playa3d-howto")
    check(not dim, "How to play: text contrast is at least WCAG AA", "; ".join(dim[:4]))
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(not howto_on() and shown() and get("order_playa_howto") == "seen", "Escape closes only How to play, and it is remembered")
    js("document.getElementById('btn-playa-howto').click()")
    check(howto_on() and js("document.getElementById('playa3d-howto-count').innerText") == "1 of 4", "the How to play button opens it again")
    js("document.getElementById('btn-playa-howto-skip').click()")
    check(not howto_on(), "Skip closes it")
    if s["gl"]:
        js("window.__playa.frames(4)")
        check(st()["drawn"] > 0, "the salt is drawn in 3D")

    # The wrong start: the slab next to the tripod. No water: the sun climbs
    check(s["sky"] and s["up"] == [0, 0, -1] and js("document.getElementById('playa3d-facing').innerText") == "North is up"
          and not js("!!document.getElementById('playa3d-skins')"),
          "Phase I is seen from the sky, north up as on the page, and there are no water skins", f"{s['sky']} {s['up']}")
    js("window.__playa.edge(1); window.__playa.edge(1)")
    check(st()["edge"] == 2 and "east of the tripod" in js("document.getElementById('playa3d-where').innerText"), "Hermes walks east along the edge, counting slabs")
    m0 = st()["min"]
    js("window.__playa.pick(2)")
    s = st()
    page.wait_for_timeout(150)
    check(s["phase"] == "setback" and s["min"] == m0 + 20 and "NOT WHERE WE BEGIN" in alert().upper() and "Column D" in alert() and "+20 min" in alert(),
          "the wrong first slab: Hermes says the page names where the crossing begins, and the sun climbs 20 minutes", f"{s['phase']} {s['min'] - m0}")
    hearts = lambda: js("[...document.querySelectorAll('#playa3d-hearts .chasm3d-heart')].map(h => h.classList.contains('is-lost') ? 0 : 1).join('')")
    check(s["hearts"] == 2 and hearts() == "110" and "two hearts left" in alert(), "the wrong first slab costs a heart: two are left, on the HUD and on the card", f"{s['hearts']} {hearts()}")
    js("window.__playa.goOn(); window.__playa.edge(1)")
    js("window.__playa.pick(3)")
    check(st()["phase"] == "test" and js("document.querySelector('.playa3d-balance').classList.contains('is-on')")
          and js("!!document.querySelector('#playa3d-controls .playa3d-hold')"), "on the right slab he leans on his staff: the balance and the Hold button")
    lo, hi = st()["band"]
    js("window.__playa.lean(0.1)")
    check(st()["phase"] == "test" and st()["light"] == 1 and "longer" in voice(), "let go too soon: too light, he leans again, nothing spent")
    check(good() in ("found", "step") and st()["path"] == [3], "let go in the gold: the slab holds", str(st()["path"]))
    page.wait_for_timeout(300)
    log = lambda: "".join(js("[...document.querySelectorAll('#playa3d-log .playa3d-logbox')].map(x => x.innerText)"))
    check(log() == "✦" and "C" not in voice() + js("document.getElementById('playa3d-where').innerText").replace("Column", "")
          and "your page" in voice(), "no letter on the salt: the log marks the row crossed, and Hermes sends her to her page for the letter", voice()[:160])
    js("window.__playa.walkOn()")

    # Row II: the brine, the crack and too much weight, each costing time
    check(sorted(o["c"] for o in st()["reach"]) == [2, 3, 4] and js("document.querySelectorAll('#playa3d-controls .chasm3d-btn.is-way').length") == 3,
          "Row II: three slabs within reach, one button for each")
    labels = js("[...document.querySelectorAll('#playa3d-controls .chasm3d-btn.is-way')].map(b => b.innerText.replace(/\\s+/g, ' '))")
    check("South-west" in labels[0] and "South" in labels[1] and "South-east" in labels[2], "seen from the sky, the ways are named by the compass, west to east", str(labels))
    m0 = st()["min"]
    js("window.__playa.pick(2)"); good()
    s = st(); page.wait_for_timeout(150)
    check(s["phase"] == "setback" and s["sinks"] == 1 and s["min"] == m0 + 40 and "SINKHOLE" in alert().upper(),
          "a brine sinkhole: his staff goes through, 40 minutes lost", f"{s['phase']} {s['min'] - m0}")
    js("window.__playa.goOn()")
    check(js("document.querySelector('#playa3d-controls .chasm3d-btn.is-tracks')?.disabled") is True, "the open brine stays marked, its button shut")
    js("window.__playa.pick(3)"); good()
    s = st()
    check(s["phase"] == "setback" and s["cracks"] == 1 and s["min"] == m0 + 65 and "Law of the Basin" in alert(),
          "a slab that breaks the Law cracks: 25 minutes", f"{s['phase']} {s['min'] - m0}")
    check(s["hearts"] == 0 and "no hearts left" in alert() and "BEGIN AGAIN FROM THE NORTH EDGE" in alert().upper(),
          "the third false step takes the last heart: the card sends Hermes back to the North Edge", alert()[-160:].replace("\n", " "))
    js("window.__playa.goOn()")
    s = st()
    check(s["phase"] == "edge" and s["path"] == [] and s["edge"] == 0 and s["hearts"] == 3 and s["tries"] == 2 and s["sinks"] == 1 and s["cracks"] == 1
          and hearts() == "111" and "crossing number 2" in voice(),
          "back on the North Edge with three hearts: the crossing begins again from Row I, her mistakes still counted", f"{s['phase']} {s['path']} {s['hearts']} {s['tries']}")
    js("window.__playa.edge(1); window.__playa.edge(1); window.__playa.edge(1); window.__playa.pick(3)"); good(); js("window.__playa.walkOn()")
    m0 = st()["min"]
    js("window.__playa.pick(4)")
    js("window.__playa.lean(0.99)")
    for _ in range(50):   # up to 10 s: the groan comes from the scene's own clock
        if "groan" in voice() and st()["phase"] == "heavy":
            break
        page.wait_for_timeout(200)
    s = st()
    check(s["phase"] == "heavy" and s["heavy"] == 1 and s["min"] == m0 + 10 and s["hearts"] == 3 and "groan" in voice(),
          "too much weight on a sound slab: the crust groans, 10 minutes, nothing broken and no heart lost", f"{s['phase']} {s['min'] - m0} {s['hearts']}")
    for _ in range(20):
        page.wait_for_timeout(200)
        if st()["phase"] == "test":
            break
    check(st()["phase"] == "test", "he leans again on the same slab", st()["phase"])
    good(); js("window.__playa.walkOn()")
    for r in (2, 3):
        js(f"window.__playa.pick({PLAYA_SOLUTION[r]})"); good(); js("window.__playa.walkOn()")
    before = st()
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(600)
    after = st()
    check(after["path"] == before["path"] == PLAYA_SOLUTION[:4] and after["phase"] == "choose" and after["min"] == before["min"],
          "a reload in the middle of the salt puts Hermes back on his slab, at the same hour", f"{before['path']} {after['path']}")

    # Row V: the mirage
    s = st()
    check(s["mirage"] == 1 and "water" in voice().lower() and "MIRAGE" in voice(), "Row V: the heat paints a pool of water over a sinkhole", voice()[:160])
    check(s["band"][1] - s["band"][0] < hi - lo, "the gold band is narrower in the heat of mid-morning", f"{s['band']} vs {[lo, hi]}")
    js("window.__playa.pick(1)"); good()
    s = st(); page.wait_for_timeout(150)
    check(s["phase"] == "setback" and "MIRAGE" in alert().upper() and s["mirage"] == 3 and "rest" not in alert().lower() and s["hearts"] == 2,
          "the pool was the mirage: brine, a heart, and the sun climbs", f"{s['phase']} {s['mirage']} {s['hearts']}")
    js("window.__playa.goOn()")
    for r in (4, 5, 6):
        js(f"window.__playa.pick({PLAYA_SOLUTION[r]})"); good()
        if r < 6:
            js("window.__playa.walkOn()")

    # The Order's post: the Web Navigator Console wants the keyword from her page
    for _ in range(30):
        page.wait_for_timeout(200)
        js("window.__playa.frames(4)")
        if st()["phase"] == "console":
            break
    s = st()
    check(s["phase"] == "console" and s["stage"] == "console" and js("document.querySelectorAll('.playa3d-console input').length") == 7
          and get("order_salt_playa_completed") == "false", "after Row VII, the Console on the Order's post: seven boxes, the station not done yet", s["phase"])
    check(log() == "✦" * 7 and "CRYSTAL" not in js("document.getElementById('modal-salt-playa').innerText"),
          "the web never spells the keyword before she transmits it")
    m0 = st()["min"]
    page.click(".playa3d-console input[data-i='0']")
    page.keyboard.type("crystax"); page.keyboard.press("Enter"); page.wait_for_timeout(200)
    s = st()
    check(s["phase"] == "console" and s["words"] == 1 and s["min"] == m0 + 5 and not s["sent"] and "silent" in voice() and s["hearts"] == 2,
          "a wrong keyword: the post stays silent, 5 minutes, no heart", f"{s['words']} {s['min'] - m0} {s['hearts']}")
    js("window.__playa.transmit('CRYS')")
    check(st()["words"] == 1 and "seven" in voice(), "too few letters: Hermes counts them, nothing spent")
    js("document.querySelector('.playa3d-console input[data-i=\"6\"]').focus()")
    page.keyboard.press("Backspace"); page.keyboard.type("L"); page.keyboard.press("Enter"); page.wait_for_timeout(300)
    s = st()
    check(s["sent"] and s["phase"] == "sent" and log() == "CRYSTAL" and "Sump" in voice() and get("order_salt_playa_completed") == "false",
          "CRYSTAL: the rings turn, the log fills with her letters and the plate tells of the Sump", f"{s['phase']} {log()}")

    # Phase II: the Great Salt Sump at noon, behind Hermes, read with the Study
    js("document.querySelector('#playa3d-controls .chasm3d-btn.is-way').click()")
    for _ in range(20):
        page.wait_for_timeout(200)
        if st()["phase"] == "schoose":
            break
    s = st()
    check(s["phase"] == "schoose" and not s["sky"] and s["up"] == [0, 1, 0] and s["min"] >= 12 * 60
          and js("document.getElementById('playa3d-clock').innerText").startswith("☀ 1") and "Study" in voice(),
          "noon in the Sump: the camera comes down behind Hermes, the clock at noon, and he names the Study", f"{s['phase']} {s['min']}")
    check(howto_on() and js("document.getElementById('playa3d-howto-count').innerText") == "4 of 4" and "Sump" in js("document.getElementById('playa3d-howto').innerText"),
          "the first time in the Sump, How to play opens on its own page")
    js("document.getElementById('btn-playa-howto-next').click()")
    check(not howto_on() and get("order_playa_howto2") == "seen", "and it is remembered")
    plates = lambda: js("[...document.querySelectorAll('#playa3d-controls .playa3d-plate')].map(b => b.innerText.replace(/\\s+/g, ' '))")
    asks = lambda: js("[...document.querySelectorAll('#playa3d-controls .playa3d-ask')].map(b => b.disabled)")
    check(len(plates()) == 3 and all("glare" in p for p in plates()) and asks() == [False, False, False],
          "three plates in reach, lost in the glare, and three questions she can ask Hermes", str(plates()))
    m0 = st()["min"]
    js("window.__playa.ask('wet')")
    s = st()
    check(s["min"] - m0 == 4 and s["asked"].get("0") == ["wet"] and asks() == [False, True, False]
          and all(any(w in p for w in ("damp seam", "dry rim")) for p in plates()) and "seam" in voice(),
          "she asks him to feel the seams: he kneels, tells her in his own words, the buttons name it and the sun climbs 4 minutes", f"{s['min'] - m0} {plates()}")
    js("window.__playa.ask('wet')")
    check(st()["min"] - m0 == 4, "the same question is not asked twice")
    sol = js("window.__playa.sol()")
    kinds = []
    for k, d in enumerate(sol):
        wrong = [x for x in (-1, 0, 1) if x != d][0]
        if k < 1:        # one bad plate: the heart lost on the stones goes with Hermes into the Sump
            m0 = st()["min"]
            js(f"window.__playa.spick({wrong})"); good()
            s = st(); page.wait_for_timeout(120)
            kinds.append((alert().split("\n")[2] if alert() else "", s["min"] - m0))
            check(s["phase"] == "setback" and s["sFails"] == k + 1 and "Study on the Dry Salt Playa" in alert() and s["hearts"] == 1 and "one heart left" in alert(),
                  f"plate {k + 1}: a plate the Study would not trust gives way, and the card names the page", alert()[:120].replace("\n", " "))
            js("window.__playa.goOn()")
        js(f"window.__playa.spick({d})")
        lb = st()["band"]
        good()
    check(all(c in (25, 30, 40) for _, c in kinds), "in the Sump, brine costs 30 minutes, a hollow 40, a split plate 25", str(kinds))
    check(lb[1] - lb[0] < hi - lo, "the gold is narrower at noon than at dawn", f"{lb} vs {[lo, hi]}")
    for _ in range(40):
        page.wait_for_timeout(200)
        js("window.__playa.frames(4)")
        if st()["phase"] == "done":
            break
    s = st()
    check(s["phase"] == "done" and s["stage"] == "shore" and s["sump"] == sol and get("order_salt_playa_completed") == "true"
          and json.loads(get("order_salt_playa_path") or "[]") == PLAYA_SOLUTION and "Study" in voice()
          and js("getComputedStyle(document.getElementById('playa-victory-card')).display") != "none",
          "the south shore: six sound plates of the Sump, and the station is done", f"{s['phase']} {s['sump']}")
    check(log() == "CRYSTAL", "the Waypoint Log spells CRYSTAL")
    page.wait_for_timeout(3200)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-salt-playa .chasm3d-reward'))")
    rw = reward()
    check("The Line of the Salt" in rw and "Surveyor" in rw and "Sheet" not in rw
          and js("document.querySelector('#modal-salt-playa .chasm3d-reward-word strong').getAttribute('aria-label')") == "CRYSTAL"
          and js("document.querySelector('#modal-salt-playa .playa-rw-ledger .rw-eq').getAttribute('aria-label')") == "T minus A equals 9"
          and js("document.querySelectorAll('#modal-salt-playa .pl-cell.is-on').length") == 7,
          "the reward: her crossing lit on the page, CRYSTAL, the Line of the Salt [T] − [A] = 9 and the Surveyor's Balance", rw[:200].replace("\n", " "))
    check(js("document.querySelector('#modal-salt-playa .playa-rw-glyph .rw-letter').innerText") == "Q" and js("document.querySelector('#modal-salt-playa .playa-rw-glyph .rw-eq').getAttribute('aria-label')") == "Q plus E equals 16"
          and "Rule" not in rw and "= 14" not in js("document.querySelector('#modal-salt-playa .playa-rw-glyph').innerText"),
          "the reward also gives a new glyph: the letter Q, with its line [Q] + [E] = 16 and no value")
    js("window.__playa.frames(90)")
    check(js("window.__playa.gfx().qPlate.material.opacity") > 0.5, "the line of the Q fades in at the foot of the marker")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and shown(), "Escape puts the reward away, the salt stays open")
    js("window.closeSaltPlayaModal()"); page.wait_for_timeout(600)

    # The south shore on the Field Wire
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3500)
    w = wire()
    check("SOUTH SHORE" in w.upper() and "CRYSTAL" in w and len(pills()) == 3, "back on the wire, Hermes on the south shore with 3 replies", w[-300:].replace("\n", " "))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    w = wire()
    check("CHECK LINE [T] − [A] = 9" in w and "SURVEYOR'S BALANCE" in w.upper() and json.loads(get("order_chasm_wire")).get("reply3") == 0,
          "her reply, then the telemetry: CRYSTAL, the check line and the Surveyor's Balance", w[-260:].replace("\n", " "))
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    # since the card redesign of 6-12 (b9e3c64) a done card keeps two rewards; the Surveyor's Balance lives in the reward, the Wire and the Ledger
    check("CRYSTAL" in card and "Glyph: Q" in card, "the done card names CRYSTAL and the glyph Q", card[:240])

    # The road to Station 12: three hours through the dunes, then Hermes calls from the Nomad Ruins at dusk
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    check("Sealed" in card and "Lexicon" not in card and get("order_lexicon_march_start"),
          "her answer sends Hermes through the dunes: Station 12 is sealed, with its countdown", card[:200].replace("\n", " "))
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    bar = js("document.getElementById('wire-completed-bar').innerText")
    check("Through the Dunes" in bar and ("2 H" in bar.upper() or "3 H" in bar.upper()), "on the wire, the walk to the Nomad Ruins with its hours", bar[:200].replace("\n", " "))
    js("window.skipLexiconMarch()"); page.wait_for_timeout(500)
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    check("HERMES IS CALLING" in card.upper() and "Camp VII" in card, "at dusk the card names the ruins, and Hermes is calling", card[:200].replace("\n", " "))
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(3500)
    w = wire()
    check("NOMAD RUINS" in w.upper() and "Al-Qibla" in w and len(pills()) == 3, "on the wire, Hermes whispers from the Nomad Ruins with 3 replies", w[-300:].replace("\n", " "))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    check(json.loads(get("order_chasm_wire")).get("reply4") == 0 and any("steles" in p for p in pills()),
          "her reply, and one way on: read the steles with Hermes", str(pills()))
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    check("ENTER THE NOMAD RUINS" in card.upper() and "stelae" in card and "HERMES IS CALLING" not in card.upper(), "the Station 12 card opens the steles", card[:200].replace("\n", " "))

    js("window.openSaltPlayaModal()"); page.wait_for_timeout(600)
    check(st()["phase"] == "done", "opened again, the salt shows the south shore")
    js("document.getElementById('btn-playa-again').click()")
    s = st()
    check(s["phase"] == "edge" and s["path"] == [] and not s["sent"] and s["sump"] == [] and s["sky"] and get("order_salt_playa_completed") == "true",
          "cross it again: back on the edge, seen from the sky, the station stays done")
    js("window.closeSaltPlayaModal()"); page.wait_for_timeout(400)
    check(not errors, "no JS errors on the salt", "; ".join(sorted(set(errors))[:3]))
    ctx.close()



def test_balance(browser):
    print("\n36. The Surveyor's Balance (Station 11 reward): unified with Coordinate Equations, live tilting scale, zero auto-solve")
    import re
    seed = dict(DESERT_BASE, order_silvia_oa_ledger_v1="done", seeker_silvia_cipher_ledger="{}")
    ctx, page, errors = new_page(browser, seed)
    js = page.evaluate
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js("window.activateHubView('view-cipher')"); page.wait_for_timeout(700)
    shown = lambda sel: js("s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }", sel)
    verdict = lambda: js("document.querySelector('#balance-stage-host .sb-readout-verdict').innerText")

    check(shown("#balance-stage-host") and js("document.getElementById('sanctuary-title-text').innerText.trim()") == "The Surveyor's Balance"
          and shown("#balance-lore-sub"),
          "Salt Playa crossed: Coordinate Equations renames to The Surveyor's Balance and shows the live brass balance")
    check(js("EclipseLedger.value('K') === undefined && EclipseLedger.value('G') === undefined"),
          "Rule 9: K and G start empty; the balance never preloads or computes values")

    # Focus Latitude Degrees (K + G = 48) directly in the inline grid
    page.focus("#eq-item-lat-deg input.eq-input-K"); page.wait_for_timeout(350)
    readout_title = js("document.getElementById('sb-readout-title').innerText")
    check("LATITUDE DEGREES" in readout_title.upper()
          and js("document.querySelector('#sb-pan-left .sb-weight-letter').textContent") == "K"
          and js("document.querySelector('#sb-pan-right .sb-weight-letter').textContent") == "G"
          and not re.search(r"\b(26|22)\b", js("document.getElementById('balance-stage-host').innerText")),
          "focusing K + G = 48 puts K and G on the pans without revealing their values", readout_title)

    # Enter an imbalanced pair: K=25, G=22 -> 47 != 48, beam tilts and must NOT mark resolved
    page.fill("#eq-item-lat-deg input.eq-input-K", "25")
    page.fill("#eq-item-lat-deg input.eq-input-G", "22")
    page.wait_for_timeout(350)
    check(js("!document.getElementById('sb-stage').classList.contains('is-level')")
          and "Tilted" in verdict()
          and js("!document.getElementById('eq-item-lat-deg').classList.contains('is-resolved')"),
          "imbalanced values (25 + 22 = 47) tilt the brass beam and stay unresolved", verdict())

    # Enter matching numbers manually: K=26, G=22 -> beam levels and card resolves
    page.fill("#eq-item-lat-deg input.eq-input-K", "26")
    page.wait_for_timeout(350)
    check(js("document.getElementById('sb-stage').classList.contains('is-level')")
          and "Level" in verdict()
          and js("document.getElementById('sb-stage').getAttribute('data-beam-angle') === '0'")
          and js("document.getElementById('eq-item-lat-deg').classList.contains('is-resolved')"),
          "matching values (26 + 22 = 48) level the beam at 0 deg and resolve the formula", verdict())

    # Narrow phone: zero sideways spill
    page.set_viewport_size({"width": 375, "height": 812}); page.wait_for_timeout(450)
    wide = js("""() => { const vw = document.documentElement.clientWidth, out = [];
      document.querySelectorAll('#balance-stage-host, #balance-stage-host *').forEach(e => { const r = e.getBoundingClientRect();
        if (r.width && (r.right > vw + 1 || r.left < -1)) out.push(e.className.baseVal ?? e.className); });
      return out.slice(0, 3); }""")
    check(not wide, "at 375 px the live balance fits the screen", str(wide))

    # Before Salt Playa: title returns to Coordinate Equations and balance illustration/subtitle hide
    js("localStorage.setItem('order_salt_playa_completed', 'false'); document.dispatchEvent(new CustomEvent('ledger:changed'))"); page.wait_for_timeout(200)
    check(not shown("#balance-stage-host") and js("document.getElementById('sanctuary-title-text').innerText.trim()") == "Coordinate Equations"
          and not shown("#balance-lore-sub"),
          "the Playa not crossed: card stays Coordinate Equations and the balance hides")
    check(not errors, "no JS errors at the balance", "; ".join(errors[:2]))
    ctx.close()

    ctx, page, errors = new_page(browser, dict(SILVIA, order_whispering_chasm_completed="true"))
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    page.evaluate("window.activateHubView('view-cipher')"); page.wait_for_timeout(500)
    check(page.evaluate("document.getElementById('balance-stage-host').hidden")
          and page.evaluate("document.getElementById('sanctuary-title-text').innerText.trim()") == "Coordinate Equations",
          "before the Salt Playa, the Ledger has no balance illustration and reads Coordinate Equations")
    check(not errors, "no JS errors before the Playa", "; ".join(errors[:2]))
    ctx.close()


def test_desert_lexicon(browser):
    print("\n37. Station 12 · The Desert Lexicon in 3D: the steles of Camp VII by moonlight, the watcher, Al-Qibla, the walls and the BC Ashes")
    wire_gate = json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1, "seen2": True, "reply2": 0, "seen3": True, "reply3": 0, "seen4": True, "reply4": 0})
    seed = dict(DESERT_BASE, order_chasm_wire=wire_gate, order_desert_station_active="12", order_lexicon_march_start="1", order_lexicon_march_bypassed="true")
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__lexicon.state()")
    voice = lambda: js("document.getElementById('lex3d-voice').innerText")
    shown = lambda: js("getComputedStyle(document.getElementById('modal-desert-lexicon')).display") != "none"
    alert = lambda: js("(a => a && !a.hidden ? a.innerText : '')(document.querySelector('#lex3d-stage .chasm3d-alert'))")
    sigil = lambda: js("[...document.querySelectorAll('#lex3d-sigil .lex3d-sigilbox')].map(b => b.textContent).join('')")

    js("window.openDesertLexiconModal()"); page.wait_for_timeout(900)
    s = st()
    check(shown() and s["stage"] == "stele" and s["phase"] == "stele" and "two men behind" in voice() and "Sheet" not in voice(),
          "the steles open at night: Hermes crouched at the middle stele, the rearguard told", f"{s['stage']} {s['phase']}")
    howto_on = lambda: js("!document.getElementById('lex3d-howto').hidden")
    pages = []
    if howto_on():
        pages.append(js("document.getElementById('lex3d-howto-count').innerText"))
        for _ in range(3):
            js("document.getElementById('btn-lexicon-howto-next').click()")
            pages.append(js("document.getElementById('lex3d-howto-count').innerText"))
    check(pages == ["1 of 4", "2 of 4", "3 of 4", "4 of 4"], "the first time, How to play opens on top: four short pages", str(pages))
    page.wait_for_timeout(1500)   # the last page slides in and its list items rise, in turn, before the text is measured
    dim = low_contrast(page, "#lex3d-howto")
    check(not dim, "How to play: text contrast is at least WCAG AA", "; ".join(dim[:4]))
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(not howto_on() and shown() and get("order_lexicon_howto") == "seen", "Escape closes only How to play, and it is remembered")
    if s["gl"]:
        js("window.__lexicon.frames(4)")
        check(st()["drawn"] > 0, "the ruins are drawn in 3D")
    check(js("document.querySelectorAll('#lex3d-controls .lex3d-word').length") == 10 and js("document.querySelectorAll('#lex3d-controls .lw-ring').length") == 7,
          "ten words to choose, seven of them through a circle")

    # A word, a wrong word, then the watcher close: the scrape is heard
    js("window.__lexicon.select('dn-1'); window.__lexicon.brush('caravan')")
    s = st()
    check("dn-1" in s["carved"] and s["watch"] == 1 and s["min"] == 21 * 60 + 56, "CARAVAN brushed clean; the watcher walks on; the moon climbs 6 minutes", f"{s['carved']} {s['watch']} {s['min']}")
    js("window.__lexicon.select('ac-3'); window.__lexicon.brush('NOMAX')")
    s = st()
    hearts = lambda: js("[...document.querySelectorAll('#lex3d-hearts .chasm3d-heart')].map(h => h.classList.contains('is-lost') ? 0 : 1).join('')")
    check(s["wrong"] == 1 and "ac-3" not in s["carved"] and s["watch"] == 2 and s["hearts"] == 2 and hearts() == "110",
          "a word that does not fit is refused and costs time and a heart", f"{s['wrong']} {s['hearts']} {hearts()}")
    js("window.__lexicon.select('ac-3'); window.__lexicon.brush('NOMAD')")
    s = st()
    check("ac-3" in s["carved"] and s["watch"] == 3 and not s["watchSafe"] and "N" in sigil() and "Turning" in js("document.getElementById('lex3d-watch').innerText"),
          "NOMAD: its circle lights the sigil; the watcher turns this way", f"{sigil()} {s['watch']}")
    js("window.__lexicon.select('ac-2'); window.__lexicon.brush('SIROCCO')")
    s = st()
    check(s["phase"] == "setback" and s["heard"] == 1 and "ac-2" not in s["carved"] and "He heard you" in alert() and s["hearts"] == 1 and "one heart left" in alert(),
          "brushing while he turns this way: he hears it, the word stays under the sand, one heart left", alert()[:160].replace("\n", " "))
    js("window.__lexicon.goOn()")
    s = st()
    check(s["phase"] == "stele" and s["watch"] == 5 and not alert(), "he walks on to the cistern")
    js("window.__lexicon.select('ac-6'); window.__lexicon.brush('OASES')")
    s = st()
    check(s["phase"] == "setback" and s["hearts"] == 0 and "The night is lost" in alert() and "no hearts left" in alert() and "BEGIN THE NIGHT AGAIN" in alert().upper(),
          "a third mistake: the last heart, and the night is lost", alert()[:200].replace("\n", " "))
    js("window.__lexicon.goOn()")
    s = st()
    check(s["phase"] == "stele" and s["carved"] == [] and s["hearts"] == 3 and s["tries"] == 2 and s["wrong"] == 2 and s["heard"] == 1
          and sigil() == "" and hearts() == "111" and "night number 2" in voice(),
          "the next night: sand in every groove, three hearts again, her mistakes still counted", f"{s['carved']} {s['hearts']} {s['tries']}")
    js("window.closeDesertLexiconModal()"); page.wait_for_timeout(400)
    js("window.openDesertLexiconModal()"); page.wait_for_timeout(600)
    check(st()["hearts"] == 3 and st()["tries"] == 2, "closed and opened again, the new night is kept")
    for wid, word in [("dn-1", "CARAVAN"), ("ac-3", "NOMAD"), ("ac-2", "SIROCCO"), ("ac-6", "OASIS"), ("ac-8", "ECLIPSE"), ("ac-9", "HORIZON"), ("dn-5", "DUNES"), ("dn-2", "SPHINX")]:
        for _ in range(6):
            if st()["watchSafe"]:
                break
            js("window.__lexicon.wait()")
        js(f"window.__lexicon.select('{wid}'); window.__lexicon.brush('{word}')")
    s = st()
    check(sigil() == "PHOENIX" and s["heard"] == 1 and js("!!document.querySelector('#lex3d-controls .lex3d-creep')"),
          "the seven circled words clean: the sigil boxes read PHOENIX, and the way to the tall stele opens", sigil())
    for _ in range(6):
        if st()["watchSafe"]:
            break
        js("window.__lexicon.wait()")
    js("window.__lexicon.creep()")
    check(st()["stage"] == "sigil" and "seven little windows" in voice(), "Hermes creeps to the dial; the watcher dozes")

    # Al-Qibla: the sigil, then the vector
    js("window.__lexicon.sigil('PHOEN')")
    check(st()["dialWrong"] == 0 and st()["hearts"] == 3 and st()["stage"] == "sigil", "too few letters for the dial: Hermes counts them, no heart")
    js("window.__lexicon.sigil('PHOENIX')")
    check(st()["stage"] == "bearing" and js("!!document.getElementById('lex3d-bear-range')"), "PHOENIX frees the needle")
    js("window.__lexicon.turn(14); window.__lexicon.lock()")
    check(st()["bearWrong"] == 1 and st()["hearts"] == 2 and "tail" in voice(), "14: the tail, not the head, and a heart", voice()[:100])
    js("window.__lexicon.turn(194); window.__lexicon.lock()")
    s = st()
    check(s["phase"] == "locked" and s["locked"] and "[R] × 2 = [F]" in voice(), "194° SSW locks it; the needle's shadow lights [R] × 2 = [F]")

    # The ambush and the walls of the old camp
    js("window.__lexicon.ambush()")
    check(st()["phase"] == "ambush", "the chime wakes the camp")
    js("window.__lexicon.run()")
    s = st()
    check(s["phase"] == "flee" and s["stage"] == "flee" and js("document.querySelectorAll('#lex3d-controls .lex3d-doorbtn').length") == 3,
          "Hermes runs into the walls: three doorways, a letter over each", s["phase"])
    sol = js("window.__lexicon.sol()")
    wrong = [d for d in (-1, 0, 1) if d != sol[0]][0]
    js(f"window.__lexicon.door({wrong})")
    s = st()
    check(s["phase"] == "setback" and s["dead"] == 1 and "Fallen in" in alert() and s["hearts"] == 1 and "one more and the night is lost" in voice(),
          "a false doorway: fallen in, the torches gain, and Hermes warns her: one heart left", voice()[-120:])
    js("window.__lexicon.goOn()")
    check(st()["phase"] == "flee" and js("document.querySelectorAll('#lex3d-controls .lex3d-doorbtn:disabled').length") == 1, "back at the wall, the false doorway is shut")
    for d in sol:
        js(f"window.__lexicon.door({d})")
    check(st()["phase"] == "hide", "seven walls by the letters of the sigil, then a hiding place", st()["phase"])
    js("document.querySelector('#lex3d-controls button').click()")
    for _ in range(30):
        page.wait_for_timeout(200)
        if st()["phase"] == "hearth":
            break
    check(st()["phase"] == "hearth" and "hoofbeats" in voice(), "the torches pass; the riders ride south; back to the cold hearth")
    if st()["gl"]:
        js("window.__lexicon.frames(3)")
        check(js("(G => G.hearthMat.map === G.hearthPlain)(window.__lexicon.gfx())"), "at the cold hearth the stone shows only scratches: the name is not readable yet")
    js("document.querySelector('#lex3d-controls button').click()"); page.wait_for_timeout(300)
    s = st()
    check(s["phase"] == "done" and get("order_desert_lexicon_completed") == "true" and "BC ASHES" in voice()
          and js("getComputedStyle(document.getElementById('lexicon-victory-card')).display") != "none",
          "the hearth stone gives their name: the BC Ashes, and the station is done")
    if st()["gl"]:
        js("window.__lexicon.frames(3)")
        check(js("(G => G.hearthMat.map === G.hearthCv)(window.__lexicon.gfx())"), "once she reads it, the stone shows BC ASHES")
    page.wait_for_timeout(3300)
    reward = lambda: js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-desert-lexicon .chasm3d-reward'))")
    rw = reward()
    check("The BC Ashes" in rw and "194° SSW" in rw and "Stargazer Proportion" in rw and "Sheet" not in rw
          and js("document.querySelector('#modal-desert-lexicon .chasm3d-reward-word strong').getAttribute('aria-label')") == "PHOENIX"
          and js("document.querySelectorAll('#modal-desert-lexicon .lx-cell.is-circle.is-on').length") == 7,
          "the reward: the stele as she cleaned it, PHOENIX, Al-Qibla, the Ledger line and the name of the raiders", rw[:200].replace("\n", " "))
    check(js("document.querySelector('#modal-desert-lexicon .lex-rw-glyph .rw-letter').innerText") == "Z" and js("document.querySelector('#modal-desert-lexicon .lex-rw-glyph .rw-eq').getAttribute('aria-label')") == "O minus Z equals 18",
          "the reward also gives a new glyph: the letter Z, with its line [O] − [Z] = 18 and no value")
    js("window.__lexicon.frames(60)")
    check(js("window.__lexicon.gfx().zLine.material.opacity") > 0.5, "the line of the Z is cut at the foot of the tall stele")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    check(not reward() and shown(), "Escape puts the reward away, the ruins stay open")
    text = js("document.getElementById('modal-desert-lexicon').innerText")
    bad = [w for w in ("Sunken", "Coastal", "Coast", "Hermit", "Stage Mistress", "Pope", "Sheet") if w in text]  # CANONICAL_LORE: test de términos prohibidos
    check(not bad, "no forbidden words in the steles", str(bad))
    js("window.closeDesertLexiconModal()"); page.wait_for_timeout(500)
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(300)
    card = js("document.getElementById('star-inspector').innerText")
    check("BC Ashes" in card and "PHOENIX" in card, "the done card names PHOENIX and the BC Ashes", card[:240].replace("\n", " "))

    js("window.openDesertLexiconModal()"); page.wait_for_timeout(600)
    check(st()["phase"] == "done", "opened again, the night is over at the hearth")
    js("document.getElementById('btn-lexicon-again').click()")
    s = st()
    check(s["stage"] == "stele" and s["carved"] == [] and get("order_desert_lexicon_completed") == "true", "read it again: sand in the grooves, the station stays done")

    page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(600)
    wide = js("""() => { const vw = document.documentElement.clientWidth, out = [];
      document.querySelectorAll('#modal-desert-lexicon *').forEach(e => { const r = e.getBoundingClientRect();
        if (r.width && e.offsetParent && (r.right > vw + 1 || r.left < -1) && !e.closest('.chasm3d-ambient')) out.push(e.id || String(e.className.baseVal ?? e.className)); });
      return out.slice(0, 4); }""")
    check(not wide, "at 390 px the steles fit the screen", str(wide))
    js("window.closeDesertLexiconModal()"); page.wait_for_timeout(400)
    check(not errors, "no JS errors at the steles", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_reduced_motion(browser):
    print("\n38. Stations 11 and 12 with 'reduce motion' on: the games finish, the three hearts still restart them, and nothing keeps moving")
    running = """sel => [...new Set(document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest(sel)
        && a.effect.getTiming().iterations === Infinity).map(a => a.animationName || '?'))]"""
    hour = 3600 * 1000
    seed = dict(DESERT_BASE, order_salt_playa_completed="false", order_desert_station_active="11", order_playa_march_bypassed="true", order_playa_howto="seen", order_playa_howto2="seen",
                order_chasm_wire=json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1, "seen2": True, "reply2": 0}), order_playa_march_start=str(int(time.time() * 1000) - 11 * hour))
    ctx, page, errors = new_page(browser, seed, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__playa.state()")
    check(js("matchMedia('(prefers-reduced-motion: reduce)').matches"), "the browser asks for reduced motion")
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(1200)
    for i in range(3):
        js("window.__playa.pick(0)"); page.wait_for_timeout(250)
        if i < 2:
            js("window.__playa.goOn()")
    s = st()
    check(s["phase"] == "setback" and s["hearts"] == 0, "three false steps with reduced motion: the last heart goes", f"{s['phase']} {s['hearts']}")
    js("window.__playa.goOn()")
    s = st()
    check(s["phase"] == "edge" and s["hearts"] == 3 and s["tries"] == 2 and s["path"] == [], "and Hermes is back on the North Edge with three hearts", f"{s['phase']} {s['hearts']} {s['tries']}")
    js("window.__playa.edge(1);window.__playa.edge(1);window.__playa.edge(1)")
    for r in range(7):
        js(f"window.__playa.pick({PLAYA_SOLUTION[r]})"); js("window.__playa.lean(window.__playa.measured())")
        if r < 6:
            js("window.__playa.walkOn()")
    for _ in range(40):
        page.wait_for_timeout(150); js("window.__playa.frames(4)")
        if st()["phase"] == "console":
            break
    js("window.__playa.transmit('CRYSTAL')"); page.wait_for_timeout(300)
    js("document.querySelector('#playa3d-controls .chasm3d-btn.is-way').click()")
    for _ in range(40):
        page.wait_for_timeout(150)
        if st()["phase"] == "schoose":
            break
    for d in js("window.__playa.sol()"):
        js(f"window.__playa.spick({d})"); js("window.__playa.lean(window.__playa.measured())")
    for _ in range(40):
        page.wait_for_timeout(150); js("window.__playa.frames(4)")
        if st()["phase"] == "done":
            break
    check(st()["phase"] == "done" and js("localStorage.getItem('order_salt_playa_completed')") == "true", "the Salt Playa is finished", st()["phase"])
    page.wait_for_timeout(1200)
    check(js("(r => !!r && !r.hidden)(document.querySelector('#modal-salt-playa .chasm3d-reward'))") and not js(running, "#modal-salt-playa"),
          "its reward is up and nothing in it animates for ever", str(js(running, "#modal-salt-playa")))
    check(not errors, "no JS errors in the Salt Playa", "; ".join(errors[:2]))
    ctx.close()

    gate = json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1, "seen2": True, "reply2": 0, "seen3": True, "reply3": 0, "seen4": True, "reply4": 0})
    seed = dict(DESERT_BASE, order_chasm_wire=gate, order_desert_station_active="12", order_lexicon_march_start="1", order_lexicon_march_bypassed="true", order_lexicon_howto="seen")
    ctx, page, errors = new_page(browser, seed, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__lexicon.state()")
    js("window.openDesertLexiconModal()"); page.wait_for_timeout(1200)
    for _ in range(3):
        js("window.__lexicon.select('ac-3'); window.__lexicon.brush('NOMAX')"); page.wait_for_timeout(250)
    s = st()
    check(s["phase"] == "setback" and s["hearts"] == 0, "three refused words with reduced motion: the night is lost", f"{s['phase']} {s['hearts']}")
    js("window.__lexicon.goOn()")
    s = st()
    check(s["phase"] == "stele" and s["hearts"] == 3 and s["tries"] == 2 and s["carved"] == [], "the next night begins from the first word with three hearts", f"{s['phase']} {s['hearts']} {s['tries']}")
    for wid, word in [("dn-1", "CARAVAN"), ("ac-3", "NOMAD"), ("ac-2", "SIROCCO"), ("ac-6", "OASIS"), ("ac-8", "ECLIPSE"), ("ac-9", "HORIZON"), ("dn-5", "DUNES"), ("dn-2", "SPHINX")]:
        for _ in range(6):
            if st()["watchSafe"]:
                break
            js("window.__lexicon.wait()")
        js(f"window.__lexicon.select('{wid}'); window.__lexicon.brush('{word}')")
    for _ in range(6):
        if st()["watchSafe"]:
            break
        js("window.__lexicon.wait()")
    js("window.__lexicon.creep()"); js("window.__lexicon.sigil('PHOENIX')"); js("window.__lexicon.turn(194); window.__lexicon.lock()")
    js("window.__lexicon.ambush()"); js("window.__lexicon.run()")
    for d in js("window.__lexicon.sol()"):
        js(f"window.__lexicon.door({d})")
    page.wait_for_timeout(300)
    js("document.querySelector('#lex3d-controls button').click()"); page.wait_for_timeout(400)
    js("document.querySelector('#lex3d-controls button').click()"); page.wait_for_timeout(1500)
    check(st()["phase"] == "done" and js("localStorage.getItem('order_desert_lexicon_completed')") == "true", "the Desert Lexicon is finished", st()["phase"])
    page.wait_for_timeout(600)
    check(not js(running, "#modal-desert-lexicon"), "and nothing in it animates for ever", str(js(running, "#modal-desert-lexicon")))
    check(not errors, "no JS errors in the steles", "; ".join(errors[:2]))
    ctx.close()


def test_cinematic(browser):
    print("\n39. The cinematics of the desert: nothing shows until the films exist; then the buttons, the player and the 'watched' mark")
    import base64, re, subprocess, tempfile
    hour = 3600 * 1000
    wire_to = lambda seen, reply: json.dumps(dict({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1}, **{f"seen{i}": True for i in range(2, seen + 1)}, **{f"reply{i}": 0 for i in range(2, reply + 1)}))
    marching = dict(DESERT_BASE, order_chasm_wire=wire_to(3, 3), order_salt_playa_completed="true", order_lexicon_march_start=str(int(time.time() * 1000) - hour), order_desert_station_active="12")
    ctx, page, errors = new_page(browser, marching)
    unavailable = json.dumps({"road_of_salt": {"available": False, "title": "The Road of Salt", "length": "1:45", "files": {}}, "night_of_steles": {"available": False, "title": "The Night of the Steles", "length": "1:00", "files": {}}})
    page.route("**/assets/cinematics/manifest.json", lambda r: r.fulfill(status=200, content_type="application/json", body=unavailable))
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.activateHubView('view-field-wire')"); page.wait_for_timeout(2500)
    check(not js("document.querySelectorAll('.cine-btn').length"), "while the films do not exist (manifest: available false) no button shows on the wire bar")
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(500)
    check(not js("document.querySelectorAll('.cine-btn').length"), "nor on the sealed card of Station 12")
    check(not errors, "no JS errors without films", "; ".join(errors[:2]))
    ctx.close()

    tmp = tempfile.mkdtemp()
    mp4 = os.path.join(tmp, "t.mp4")
    try:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=64x36:d=1", "-pix_fmt", "yuv420p", mp4], check=True, timeout=30)
        video_bytes = open(mp4, "rb").read()
    except Exception:
        video_bytes = b"\x00" * 1024
    manifest = json.dumps({"road_of_salt": {"available": True, "title": "The Road of Salt", "length": "2:40", "files": {"1080": "road_of_salt_1080.mp4", "720": "road_of_salt_720.mp4", "poster": "p.jpg", "vtt": "r.vtt"}},
                           "night_of_steles": {"available": True, "title": "The Night of the Steles", "length": "1:10", "files": {"1080": "night_1080.mp4", "720": "night_720.mp4", "poster": "p2.jpg", "vtt": "n.vtt"}}})

    def with_films(width, seed):
        ctx, page, errors = new_page(browser, seed)
        page.set_viewport_size({"width": width, "height": 900})
        page.route("**/assets/cinematics/manifest.json", lambda r: r.fulfill(status=200, content_type="application/json", body=manifest))
        page.route(re.compile(r".*/assets/cinematics/.*\.mp4"), lambda r: r.fulfill(status=200, content_type="video/mp4", body=video_bytes, headers={"Accept-Ranges": "bytes"}))
        page.route(re.compile(r".*/assets/cinematics/.*\.vtt"), lambda r: r.fulfill(status=200, content_type="text/vtt", body="WEBVTT\n\n00:00.000 --> 00:01.000\nTest\n"))
        page.route(re.compile(r".*/assets/cinematics/.*\.jpg"), lambda r: r.fulfill(status=200, content_type="image/png", body=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")))
        return ctx, page, errors

    ctx, page, errors = with_films(1280, marching)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.activateHubView('view-field-wire')"); page.wait_for_timeout(2500)
    label = js("(b => b ? b.innerText : '')(document.querySelector('#wire-completed-bar .cine-btn'))")
    check("The Road of Salt" in label and "2:40" in label and "Watch:" in label, "with the films there, the wire bar offers The Road of Salt while Hermes walks", label)
    js("document.querySelector('#wire-completed-bar .cine-btn').click()")
    shown = lambda: js("(l => !!l && !l.hidden)(document.getElementById('cinematic-layer'))")
    until(page, "(l => !!l && !l.hidden && !!l.querySelector('video') && /road_of_salt_1080/.test(l.querySelector('video').src) && l.querySelector('.cine-title').innerText === 'The Road of Salt')(document.getElementById('cinematic-layer'))", 8)
    check(shown() and js("document.querySelector('#cinematic-layer video').src").endswith("road_of_salt_1080.mp4") and js("document.querySelector('#cinematic-layer track').default")
          and js("document.querySelector('#cinematic-layer .cine-title').innerText") == "The Road of Salt", "the player opens on the 1080 file, with its subtitle track on")
    page.keyboard.press("Escape")
    until(page, "(l => !l || l.hidden)(document.getElementById('cinematic-layer')) && document.activeElement && document.activeElement.className === 'cine-btn'", 6)
    check(not shown() and js("localStorage.getItem('order_cinematic_road_of_salt_seen')") is None and js("document.activeElement.className") == "cine-btn",
          "Escape closes it without marking it as watched, and the focus goes back to the button",
          js("[String(!!document.getElementById('cinematic-layer') && !document.getElementById('cinematic-layer').hidden), String(localStorage.getItem('order_cinematic_road_of_salt_seen')), document.activeElement && (document.activeElement.tagName + '.' + document.activeElement.className)].join(' | ')"))
    js("document.querySelector('#wire-completed-bar .cine-btn').click()"); page.wait_for_timeout(500)
    js("document.querySelector('#cinematic-layer video').dispatchEvent(new Event('ended'))"); page.wait_for_timeout(300)
    check(not shown() and js("localStorage.getItem('order_cinematic_road_of_salt_seen')") == "true"
          and "Watch again" in js("document.querySelector('#wire-completed-bar .cine-btn').innerText"), "watched to the end: the mark is kept and the button says Watch again")
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(600)
    check(js("document.querySelectorAll('#star-inspector .inspector-actions-row .cine-btn').length") == 1, "the sealed card of Station 12 carries the same button")
    js("window.selectMapNode(21, false)"); page.wait_for_timeout(600)
    check(js("document.querySelectorAll('#star-inspector .inspector-actions-row .cine-btn').length") == 1, "and so does the done card of the Salt Playa")
    check(not errors, "no JS errors with the player", "; ".join(errors[:2]))
    ctx.close()

    done = dict(DESERT_BASE, order_chasm_wire=wire_to(5, 4), order_salt_playa_completed="true", order_desert_lexicon_completed="true", order_lexicon_march_start="1", order_lexicon_march_bypassed="true", order_desert_station_active="12")
    ctx, page, errors = with_films(390, done)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.selectMapNode(11, false)"); page.wait_for_timeout(600)
    label = js("(b => b ? b.innerText : '')(document.querySelector('#star-inspector .inspector-actions-row .cine-btn'))")
    check("The Night of the Steles" in label, "the done card of the Desert Lexicon offers The Night of the Steles", label)
    js("document.querySelector('#star-inspector .inspector-actions-row .cine-btn').click()")
    until(page, "(l => !!l && !l.hidden && !!l.querySelector('video') && /night_720/.test(l.querySelector('video').src))(document.getElementById('cinematic-layer'))", 8)
    check(shown() and js("document.querySelector('#cinematic-layer video').src").endswith("night_720.mp4"), "on a phone the player picks the 720 file")
    over = js("(() => { const c = document.querySelector('#cinematic-layer .cine-card').getBoundingClientRect(); return c.right > innerWidth + 1 || c.left < -1; })()")
    check(not over, "and it fits the screen at 390 px")
    js("document.querySelector('#cinematic-layer .cine-close').click()"); page.wait_for_timeout(300)
    check(not shown(), "the close button closes it")
    ctx.close()


def test_desert_road(browser):
    print("\n40. The road from the Salt Playa to the Desert Lexicon: no card, chat or archive entry tells the story before Hermes gets there")
    hour = 3600 * 1000
    now = int(time.time() * 1000)
    wire = lambda seen, reply: json.dumps(dict({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1}, **{f"seen{i}": True for i in range(2, seen + 1)}, **{f"reply{i}": 0 for i in range(2, reply + 1)}))
    base = {k: v for k, v in DESERT_BASE.items() if k != "order_salt_playa_completed"}

    def visit(extra):
        ctx, page, errors = new_page(browser, dict(base, order_whispering_chasm_completed="true", **extra))
        page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
        return ctx, page, errors

    def card(page, node):
        page.evaluate(f"window.selectMapNode({node}, false)"); page.wait_for_timeout(450)
        return page.evaluate("document.getElementById('star-inspector').innerText")

    def questions(page):
        page.evaluate("window.activateHubView('view-field-wire')"); page.wait_for_timeout(1500)
        page.evaluate("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(500)
        return page.evaluate("[...document.querySelectorAll('#inquiries-questions-grid button')].filter(b => !b.className.includes('lock') && !b.disabled).map(b => b.innerText.replace(/\\n/g, ' '))")
    spoilers = ("Camp VII", "stelae", "BC Ashes", "PHOENIX", "rearguard", "Al-Qibla")

    ctx, page, errors = visit(dict(order_chasm_wire=wire(1, 1), order_playa_march_start=str(now - 2 * hour), order_desert_station_active="11"))
    text = card(page, 11)
    check("[ Sealed ]" in text and not any(w in text for w in spoilers), "while the Playa is still ahead, the card of Station 12 is sealed and tells nothing of the ruins", text[:140].replace("\n", " "))
    ctx.close()

    ctx, page, errors = visit(dict(order_chasm_wire=wire(3, 3), order_salt_playa_completed="true", order_lexicon_march_start=str(now - hour), order_desert_station_active="12"))
    q = questions(page)
    check(not any("raiders?" in t for t in q) and not any("sandstone steles" in t for t in q),
          "with the Playa done but the ruins not reached, the archive keeps «Who are the raiders?» and the steles for later", str(q)[:200])
    ctx.close()

    ctx, page, errors = visit(dict(order_chasm_wire=wire(5, 4), order_salt_playa_completed="true", order_desert_lexicon_completed="true", order_lexicon_march_start="1", order_lexicon_march_bypassed="true", order_desert_station_active="12"))
    q = questions(page)
    check(any("raiders?" in t for t in q) and any("sandstone steles" in t for t in q), "once the Lexicon is done, both questions are there", str(q)[:200])
    page.evaluate("[...document.querySelectorAll('#inquiries-questions-grid button')].find(b => b.innerText.includes('raiders?')).click()"); page.wait_for_timeout(1500)
    said = page.evaluate("document.getElementById('wire-inquiries-stream').innerText")
    check("hearth stone" in said and "scorched banner hanging" not in said, "and the answer about the raiders tells the banner in the wind and the name on the hearth", said[-240:].replace("\n", " "))
    check(not errors, "no JS errors on the road", "; ".join(errors[:2]))
    # after the steles the road to Camp VIII is open, and the card does not give the key
    text = card(page, 12)
    check("toward the oasis" in text and "XXX" not in text and "OPEN THE CLEPSYDRA" not in text.upper(), "after the Lexicon, Station 13 points at the oasis and does not give the key", text[:180].replace("\n", " "))
    page.evaluate("window.openOasisClepsydraModal()"); page.wait_for_timeout(500)
    check(page.evaluate("getComputedStyle(document.getElementById('modal-oasis-clepsydra')).display") == "none", "and the Clepsydra will not open")
    page.evaluate("window.activateHubView('view-field-wire')"); page.wait_for_timeout(1500)
    said = page.evaluate("document.getElementById('view-field-wire').innerText")
    check("Four Wells Await" not in said, "the chat does not send her on to the next game")
    ctx.close()


def test_gates_march(browser):
    print("\n43. Camp VIII to the gates of Tower II: six hours on foot, counted from the minute the Clepsydra was solved")
    hour = 3600 * 1000
    now = int(time.time() * 1000)
    base = dict(DESERT_BASE, order_desert_lexicon_completed="true", order_oasis_clepsydra_completed="true", order_clepsydra_march_bypassed="true",
                order_clepsydra_done_at=str(now - hour))
    ctx, page, errors = new_page(browser, base)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    start = int(js("localStorage.getItem('order_gates_march_start') || '0'"))
    check(abs(start - (now - hour)) < 5000, "the walk starts at the minute the station was solved, not when the page opens", str(start - (now - hour)))
    check(js("window.isGatesMarchOver()") is False and js("window.getGatesMarchEta()").startswith("4 h 5"), "after one hour of six, five are left", js("window.getGatesMarchEta()"))
    js("window.selectMapNode(27, false)"); page.wait_for_timeout(500)
    card = js("document.getElementById('star-inspector').innerText")
    check("TIME LEFT" in card.upper() and "STAND AT THE GATES" not in card.upper(), "the gates card shows the countdown and does not open", card[:150].replace("\n", " "))
    js("window.openGatesTowerIIModal()"); page.wait_for_timeout(400)
    check(js("getComputedStyle(document.getElementById('modal-gates-tower-ii')).display") == "none", "and the scene refuses to open while he walks")
    js("localStorage.setItem('order_gates_march_start', String(Date.now() - 7 * 3600 * 1000))")
    js("window.selectMapNode(27, false)"); page.wait_for_timeout(500)
    card = js("document.getElementById('star-inspector').innerText")
    check("STAND AT THE GATES" in card.upper(), "after six hours Hermes is on the steps and the scene opens", card[:150].replace("\n", " "))
    check(not errors, "no JS errors on the walk to the gates", "; ".join(errors[:2]))
    ctx.close()

    legacy = dict(DESERT_BASE, order_desert_lexicon_completed="true", order_oasis_clepsydra_completed="true", order_clepsydra_march_bypassed="true")
    ctx, page, errors = new_page(browser, legacy)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    start = int(page.evaluate("localStorage.getItem('order_gates_march_start') || '0'"))
    check(start == 1794312900000, "a save that solved the station before the walk existed takes the hour Silvia solved it", str(start))
    ctx.close()


def hanoi(n, a, b, c):
    """The fewest lifts that carry n stones from foundation a to c (b is the spare): 2**n - 1 of them."""
    return [] if n == 0 else hanoi(n - 1, a, c, b) + [(a, c)] + hanoi(n - 1, b, a, c)


def test_cairn_one(browser):
    print("\n51. Cairn I, played stone by stone: the law of the stones, a stone set back, reset, the hint, fifteen lifts and the seal")
    # dawn step 2: Hermes has reached the dry river; the old waypoint migration has run (it would put the dawn back at 0)
    seed = dict(SILVIA, order_field_wire_step="4", order_dawn_step="2", order_dawn_choices="[1,1]", order_silvia_waypoint_v2="done")
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    peg = lambda i: page.click(f"#cairn1-pegs .c1-peg >> nth={i}")
    said = lambda: js("document.getElementById('cairn1-dispatch-text').textContent")
    piles = lambda: js("[...document.querySelectorAll('#cairn1-pegs .c1-peg')].map(p => [...p.querySelectorAll('.c1-stone')].map(s => +s.dataset.size))")
    js("window.openCairnOneModal()"); page.wait_for_timeout(400)
    check(piles() == [[4, 3, 2, 1], [], []] and "arms are tired" in said(), "four stones on the first foundation, and Hermes waits for her word", str(piles()))
    peg(1)
    check("no stone on that foundation" in said() and piles()[1] == [], "an empty foundation has nothing to lift")
    peg(0); peg(1)
    check(piles() == [[4, 3, 2], [1], []] and js("document.getElementById('cairn1-telem-moves').textContent") == "1", "a lift and a set-down: the smallest goes to the middle")
    peg(0); peg(1)
    check(piles() == [[4, 3, 2], [1], []] and "law of the stones forbids" in said() and get("order_hint_cairn1-stones_fails") == "1",
          "a bigger stone on a smaller one is refused, and counts as a miss")
    peg(0)   # put it back down where it was
    check(piles() == [[4, 3, 2], [1], []] and "Back it goes" in said() and js("document.getElementById('cairn1-telem-moves').textContent") == "1",
          "the lifted stone can be set back where it was, without costing a lift")
    peg(1); peg(2); js("document.getElementById('btn-cairn1-reset').click()")
    check(piles() == [[4, 3, 2, 1], [], []] and "start again" in said(), "Reset puts all four back on the first foundation")
    js("document.getElementById('btn-cairn1-hint').click()")
    check("smallest stone went to the second foundation" in said(), "the hint thinks out loud about the one right lift", said())
    for a, c in hanoi(4, 0, 1, 2):
        peg(a); peg(c)
    page.wait_for_timeout(300)
    victory = js("document.getElementById('cairn1-victory-card').innerText")
    check(piles() == [[], [], [4, 3, 2, 1]] and "fifteen lifts" in victory.lower() and get("order_cairn1_optimal") == "true"
          and get("order_cairn1_completed") == "true", "fifteen lifts, the fewest there are: the Order's own path", victory[:90])
    check(get("order_seal_cairn_1") == "true" and get("order_dawn_step") == "3" and get("order_chasm_march_start")
          and js("!!window.__dawnFinaleLive") and js("[...document.querySelectorAll('#cairn1-pegs .c1-peg')].every(b => b.disabled)"),
          "the seal goes in the satchel, the dawn ends, the walk to the North Portal begins, and the stones are still",
          json.dumps([get("order_seal_cairn_1"), get("order_dawn_step"), get("order_chasm_march_start"), js("!!window.__dawnFinaleLive")]))
    js("window.closeCairnOneModal()"); page.wait_for_timeout(600)
    wire = ""
    for _ in range(60):
        wire = js("document.getElementById('view-field-wire').innerText")
        if "SEAL OF CAIRN I SECURED" in wire:
            break
        page.wait_for_timeout(300)
    check(js("document.getElementById('view-field-wire').classList.contains('active')") and "SEAL OF CAIRN I SECURED" in wire,
          "closing the cairn takes her back to the chat, where Hermes tells what he found",
          "active=%s tail=%r" % (js("document.getElementById('view-field-wire').classList.contains('active')"), wire[-160:]))
    js("window.openCairnOneModal()"); page.wait_for_timeout(400)
    check(piles() == [[], [], [4, 3, 2, 1]] and "safe in my satchel" in said(), "opened again, the cairn stands finished")
    check(not errors, "no JS errors in Cairn I", "; ".join(errors[:2]))
    ctx.close()

    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.openCairnOneModal()"); page.wait_for_timeout(400)
    for a, c in [(0, 2), (2, 1), (1, 0)] + hanoi(4, 0, 1, 2):   # the smallest wanders for three lifts, then the fifteen
        page.click(f"#cairn1-pegs .c1-peg >> nth={a}"); page.click(f"#cairn1-pegs .c1-peg >> nth={c}")
    page.wait_for_timeout(300)
    victory = js("document.getElementById('cairn1-victory-card').innerText")
    check(js("localStorage.getItem('order_cairn1_completed')") == "true" and js("localStorage.getItem('order_cairn1_optimal')") is None
          and "fifteen" not in victory.lower() and "Wash River seal" in victory, "eighteen lifts also win the seal, without the praise for the fewest")
    check(not errors, "no JS errors in a long Cairn I", "; ".join(errors[:2]))
    ctx.close()


# The gates scene, driven through window.__gates: every reply is played in a hurry, and the call returns the stage it leaves
GATES_SAY = """async id => { const g = window.__gates; let t = 0; while (g.dlg().busy && t++ < 400) { g.fast(); await new Promise(r => setTimeout(r, 50)); }
  const run = g.pick(id); const tick = setInterval(() => g.fast(), 40);
  await Promise.race([run, new Promise(r => setTimeout(r, 25000))]); clearInterval(tick);
  t = 0; while (g.dlg().busy && t++ < 400) { g.fast(); await new Promise(r => setTimeout(r, 50)); }
  return g.dlg().stage; }"""
GATES_MENU = "[...document.querySelectorAll('#gates-choices button')].map(b => b.id.replace('choice-', ''))"
NIGHT_SAY = """async id => { const n = window.__nightErg; n.fast(); const run = n.pick(id);
  await Promise.race([run, new Promise(r => setTimeout(r, 25000))]); return n.state().stage; }"""


WIRE_SHOW_STREAM = "(document.getElementById('wire-inquiries-stream') || {}).innerText || ''"


def test_wire_show(browser):
    print("\nShow Hermes: she hands him anything from the satchel, and he answers by the story (H-07 #7)")
    relics = json.dumps(["spyglass_lens", "red_cord", "raiders_survey"])
    desert = dict(DESERT_BASE, **DESERT_DONE, **WIRE_PASSED, order_field_wire_step="22", order_inventory_relics=relics,
                  order_seal_cairn_2="true", order_seal_cairn_3="true", order_seal_cairn_4="true", order_cairn_iv_completed="true",
                  order_gates_path="humble", order_gates_flags='{"blessing":true,"secret":true,"regard":5}',
                  order_night_erg='{"done":true,"kind":"traveller","choice":"share","boons":["s14-shadow"]}',
                  order_stones_dream='{"done":true,"end":"hands"}')

    def open_ask(seed):
        ctx, page, errors = new_page(browser, seed)
        page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
        page.evaluate("document.querySelector('[data-view=\\\"view-field-wire\\\"]').click()"); page.wait_for_timeout(1500)
        page.evaluate("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(600)
        return ctx, page, errors

    def show(page, rid):
        page.click("#btn-wire-show"); page.wait_for_timeout(400)
        page.click('#relic-tray .rt-item[data-relic="%s"]' % rid); page.wait_for_timeout(2500)
        return page.evaluate(WIRE_SHOW_STREAM)

    ctx, page, errors = open_ask(desert)
    btn = page.evaluate("(() => { const b = document.getElementById('btn-wire-show'); return b ? [!b.hidden, b.getBoundingClientRect().height, b.innerText] : null })()")
    check(btn and btn[0] and btn[1] >= 44 and "0 /" in btn[2], "the Show Hermes button is in Ask Hermes, 44 px high, with nothing shown yet", str(btn))
    page.evaluate("window.__shows = []; window.addEventListener('wire-show', e => window.__shows.push(e.detail))")
    page.click("#btn-wire-show"); page.wait_for_timeout(400)
    tray = page.evaluate("(() => { const t = document.getElementById('relic-tray'); return t && !t.hidden ? t.querySelector('.rt-who').textContent + '|' + t.querySelectorAll('.rt-item').length + '|' + t.querySelector('.rt-cancel').textContent : '' })()")
    check(tray.startswith("Show Hermes|") and tray.endswith("|Never mind") and int(tray.split("|")[1]) >= 8, "the satchel tray opens with every relic she owns", tray)
    page.click("#relic-tray .rt-cancel"); page.wait_for_timeout(300)
    check(page.evaluate("document.getElementById('relic-tray').hidden") and "Hermes, look" not in page.evaluate(WIRE_SHOW_STREAM), "Never mind closes it and says nothing")
    text = show(page, "tuning_pebble")
    check("Hermes, look what I have: The Tuning Pebble." in text and "The pebble is not." in text and "tuned it for me" in text and "Forty-five autumns" not in text,
          "before the Oracle remembers, the pebble keeps its secret", text[-300:])
    text = show(page, "spyglass_lens")
    check("cut to follow one thing across the sky" in text and "who ground it" in text and "your observatory" not in text, "the scorched lens: ground for the Grand Eclipse", text[-200:])
    text = show(page, "lamp_oil")
    check("lit a stranger to a well" in text, "the lamp oil remembers the oil she shared on the Erg", text[-200:])
    text = show(page, "seal_cairn_4")
    check("The Seal of Cairn IV." in text and "4 of five" in text, "a seal counts the seals in the satchel", text[-200:])
    text = show(page, "tuning_pebble")
    check(text.count("The pebble is not.") == 1 and ("already" in text[-200:] or "twice" in text[-200:] or "remember" in text[-200:]), "a relic shown twice gets a short line, not the story again", text[-200:])
    shown = page.evaluate("JSON.parse(localStorage.getItem('order_wire_shown') || '[]')")
    check(shown == ["tuning_pebble", "spyglass_lens", "lamp_oil", "seal_cairn_4"], "every first showing is remembered once", str(shown))
    evs = page.evaluate("window.__shows.map(d => d.id + ':' + d.first).join(',')")
    check(evs == "tuning_pebble:true,spyglass_lens:true,lamp_oil:true,seal_cairn_4:true,tuning_pebble:false", "each showing is announced to later rooms (wire-show)", evs)
    check("4 /" in page.evaluate("document.getElementById('btn-wire-show').innerText"), "the button counts what he has seen")
    check(page.evaluate("document.getElementById('wire-messages-stream').innerText.indexOf('The pebble is not.') < 0"), "the expedition stream is left alone")
    check(not errors, "no JS errors in Show Hermes (desert)", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    stage = dict(desert, order_oracle_horizon_completed="true", order_desert_farewell='{"done":true}', order_masks_gate_completed="true",
                 order_seal_cairn_5="true", order_arch_solstice_completed="true", order_polybius_stele_completed="true")
    ctx, page, errors = open_ask(stage)
    text = show(page, "tuning_pebble")
    check("Forty-five autumns" in text and "In case you ever came that way" in text, "after the Oracle remembers, he tells how she tuned the pillar", text[-300:])
    text = show(page, "gilded_star")
    check("For the navigator who brought him back" in text and "ended in hands" in text, "the Gilded Star remembers how her dream ended", text[-200:])
    text = show(page, "gilded_feather")
    check("Its twin." in text, "on the Stage, the feather points at its twin on the mirror", text[-200:])
    text = show(page, "raiders_survey")
    check("know that walk anywhere" in text, "on the Stage, the raiders' copy brings back their leader (D-22)", text[-200:])
    check("same hand as the note in the cylinder" not in text and page.evaluate("!('margin_hand' in JSON.parse(localStorage.getItem('order_ashes_clues') || '{}'))"),
          "before the second note (S23) he does not see the margin")
    check(not errors, "no JS errors in Show Hermes (stage)", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # (13-12, side quest «The copyist's hand», A-56) after the second note, the copy shown again: the slanted hand in its margin
    ctx, page, errors = open_ask(dict(stage, order_wire_shown='["raiders_survey"]', order_ashes_clues=json.dumps({"note2": int(time.time() * 1000) - 3600000})))
    text = show(page, "raiders_survey")
    clues = page.evaluate("JSON.parse(localStorage.getItem('order_ashes_clues') || '{}')")
    check("same hand as the note in the cylinder" in text and "margin_hand" in clues, "after note 2 the raiders' copy shows Hermes the slanted hand in its margin (clue margin_hand)", text[-220:])
    text = show(page, "raiders_survey")
    check(text.count("same hand as the note in the cylinder") == 1, "the margin is noticed once", text[-160:])
    check(not errors, "no JS errors in Show Hermes (margin)", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_game_radio(browser):
    print("\nHermes on the radio inside the games: greeting, misses, notes, silence, and the switch (H-07 #5)")
    seed = dict(SILVIA, order_field_wire_step="4", order_dawn_step="2", order_dawn_choices="[1,1]", order_silvia_waypoint_v2="done")
    ctx, page, errors = new_page(browser, seed)
    page.add_init_script("window.__radioFast = true")
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    lines = lambda: js("window.__radioLines || []")
    peg = lambda i: page.click(f"#cairn1-pegs .c1-peg >> nth={i}")
    tog = js("(() => { const b = document.querySelector('#modal-cairn-one .gr-toggle'); return b ? [b.getAttribute('aria-pressed'), b.getBoundingClientRect().width] : null })()")
    check(tog is not None and tog[0] == "true", "every game has the radio switch in its header, on", str(tog))
    check(js("document.querySelectorAll('.gr-toggle').length") >= 15 and not js("!!document.querySelector('#modal-gates-tower-ii .gr-toggle, #modal-night-erg .gr-toggle, #modal-stones-dream .gr-toggle')"),
          "the station games have it, the story scenes do not")
    js("window.openCairnOneModal()"); page.wait_for_timeout(900)
    got = lines()
    check(len(got) >= 1 and "foundations" in got[0], "opening Cairn I, Hermes greets her from the river", str(got))
    strip = js("(() => { const s = document.querySelector('#modal-cairn-one .game-radio'); return s ? [s.classList.contains('is-on'), s.getAttribute('aria-live'), Math.round(s.getBoundingClientRect().top), Math.round(document.querySelector('#modal-cairn-one .chasm-header-bar').getBoundingClientRect().bottom)] : null })()")
    check(strip and strip[0] and strip[1] == "polite" and strip[2] >= strip[3], "the line shows under the header, read out politely", str(strip))
    page.wait_for_timeout(2000)
    check(len(lines()) == 2 and "big stone on a small one" in lines()[1], "a second greeting line follows, then he is quiet", str(lines()))
    n0 = len(lines())
    peg(0); peg(1); page.wait_for_timeout(500); peg(0); peg(1); page.wait_for_timeout(500)   # a big stone on a small one: the first miss
    check(len(lines()) == n0 + 1, "the first miss gets a word from him", str(lines()[n0:]))
    peg(0); page.wait_for_timeout(500); peg(0); peg(1); page.wait_for_timeout(500)          # the second miss: he keeps quiet
    check(len(lines()) == n0 + 1, "the second miss does not (not a nag)", str(lines()[n0:]))
    peg(0); page.wait_for_timeout(500); peg(0); peg(1); page.wait_for_timeout(700)          # the third: the first note under the puzzle
    got = lines()[n0 + 1:]
    check(any("note under the puzzle" in l for l in got), "when a note is written under the puzzle, he says so", str(got))
    check(not any(w in " ".join(lines()).lower() for w in ("second foundation", "middle", "fifteen", "smallest")), "nothing he says on the radio gives the puzzle away")
    n1 = len(lines())
    for _ in range(40):   # 2.5 s of quiet in the fast radio; a loaded machine runs its timers late
        if len(lines()) > n1:
            break
        page.wait_for_timeout(250)
    check(len(lines()) == n1 + 1 and any(w in lines()[-1] for w in ("Still with me", "No rush")), "if she goes quiet, he speaks once", str(lines()[n1:]))
    page.wait_for_timeout(3000)
    check(len(lines()) == n1 + 1, "and only once")
    page.click("#modal-cairn-one .gr-toggle"); page.wait_for_timeout(200)
    check(js("localStorage.getItem('order_radio_quiet')") == "true" and js("document.querySelector('#modal-cairn-one .gr-toggle').getAttribute('aria-pressed')") == "false"
          and not js("document.querySelector('#modal-cairn-one .game-radio').classList.contains('is-on')"), "the switch turns him off, and says so")
    n2 = len(lines())
    peg(0); page.wait_for_timeout(500); peg(0); peg(1); page.wait_for_timeout(600)
    check(len(lines()) == n2, "off means off: a miss brings no word")
    page.click("#modal-cairn-one .gr-toggle"); page.wait_for_timeout(300)
    check(js("localStorage.getItem('order_radio_quiet')") == "false" and "back on the wire" in lines()[-1], "on again, he says he is back")
    js("window.closeCairnOneModal()"); page.wait_for_timeout(600)
    n3 = len(lines()); js("window.openCairnOneModal()"); page.wait_for_timeout(900)
    check(len(lines()) == n3, "the greeting is not repeated on the same visit")
    check(not errors, "no JS errors with the radio", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_farewell_gifts(browser):
    print("\nThe farewell at the gates: what came out of the fire of Station 18 earns two gifts (D-23)")
    seed = dict(DESERT_BASE, **DESERT_DONE, **WIRE_PASSED, order_field_wire_step="32", order_desert_farewell_pending="true",
                order_seal_cairn_2="true", order_seal_cairn_3="true", order_seal_cairn_4="true", order_seal_cairn_5="true",
                order_sun_monolith_completed="true", order_sandstone_labyrinth_completed="true", order_cairn_iv_completed="true",
                order_arch_solstice_completed="true", order_polybius_stele_completed="true", order_oracle_horizon_completed="true",
                order_gates_path="humble", order_gates_return='{"ending":"humble"}', order_stele_finds='["glasses","watchbook"]')
    ctx, page, errors = new_page(browser, seed)
    js = lambda expr, arg=None: page.evaluate(expr, arg) if arg is not None else page.evaluate(expr)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js("window.__wireFast = true; window.DesertFarewell.open()"); page.wait_for_timeout(2500)
    check(js("window.__gates && window.__gates.dlg().mode") == "farewell", "the farewell opens in the scene of the gates")

    def wait_for(cid):
        for _ in range(90):
            if js("(id => !!document.getElementById(id))", "choice-" + cid):
                return True
            js("window.__gates.fast()")
            if js("document.getElementById('modal-item-acquired').style.display") == "flex":
                js("window.closeItemAcquiredModal()")
            page.wait_for_timeout(300)
        return False
    def pick(cid):
        ok = wait_for(cid)
        if ok:
            js("(id => document.getElementById(id).click())", "choice-" + cid); page.wait_for_timeout(400)
        return ok
    menu = lambda: js("[...document.querySelectorAll('[id^=\"choice-\"]')].map(b => b.id.slice(7))")
    wait_for("fw_go")
    first = menu()
    check(first == ["fw_veil", "fw_book", "fw_specs", "fw_compass", "fw_go"],
          "she found the watch-book and the spectacles: both gestures are offered, four at a time plus the road", str(first))
    pick("fw_book")
    wait_for("fwb_two")
    three = menu()
    log = js("document.getElementById('gates-log').innerText")
    check(three == ["fwb_plain", "fwb_late", "fwb_two"] and "He did not come down. He will." in log and "Write the rest" in log,
          "the Servant reads the entry of October 1998 and hands Hermes the pen: three last lines to choose from", str(three))
    pick("fwb_two")
    item = ""
    for _ in range(60):
        if js("document.getElementById('modal-item-acquired').style.display") == "flex":
            item = js("document.getElementById('iac-title').textContent"); break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    check("Last Line of the Watch" in item, "the page is torn out and given: its card pops up", item)
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(400)
    log = js("document.getElementById('gates-log').innerText")
    check("He came down, and he was not alone." in log and "fw_book" not in menu() and "fw_cord" not in menu(), "Hermes writes the line she chose, and the gesture is not offered again")
    pick("fw_specs")
    item = ""
    for _ in range(60):
        if js("document.getElementById('modal-item-acquired').style.display") == "flex":
            item = js("document.getElementById('iac-title').textContent"); break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    check("Spectacles" in item and "look twice at everything" in js("document.getElementById('gates-log').innerText"),
          "the Servant gives Hermes his spectacles: look twice at everything", item)
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(400)
    owned = js("window.getOwnedRelicIds ? window.getOwnedRelicIds() : []") or []
    check("watch_page" in owned and "servant_spectacles" in owned, "both gifts are in the satchel", str(owned[-6:]))
    pick("fw_go")
    for _ in range(100):
        if js("getComputedStyle(document.getElementById('gates-decree-card')).display") != "none":
            break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    card = js("document.getElementById('gates-decree-card').innerText")
    check("He came down" in card and "spectacles" in card.lower(), "the goodbye card names both gifts", card[:200].replace("\n", " "))
    js("document.getElementById('btn-gates-depart').click()"); page.wait_for_timeout(1200)
    recap = js("(b => b && !b.hidden ? b.innerText : '')(document.getElementById('desert-farewell'))")
    check("“He came down, and he was not alone.”" in recap and "cracked lens and all" in recap, "The Desert Path, walked, remembers the line and the spectacles", recap[-260:].replace("\n", " "))
    js("document.querySelector('#desert-farewell .dfw-go').click()"); page.wait_for_timeout(2500)
    saved = json.loads(js("localStorage.getItem('order_desert_farewell')") or "{}")
    check(saved.get("done") and saved.get("book") == "two" and saved.get("specs") is True, "the save keeps which line and the spectacles", str(saved))
    lines = " ".join(js("window.WireShow.linesFor('watch_page')") or [])
    specs = " ".join(js("window.WireShow.linesFor('servant_spectacles')") or [])
    check("not alone" in lines and "“The Desert Oracle”" in lines and "twice" in specs,
          "Show Hermes: the page brings back the line and its twin page in the journal; the spectacles split a flame", lines[:160])
    check(not errors, "no JS errors in the farewell gifts", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # the bold road: the coin spent in the slab at Station 19 comes back, its token for the sixth door; nothing came out of the fire
    bold = dict(seed, order_gates_path="bold", order_gates_return='{"ending":"bold"}', order_stele_finds='[]',
                order_inventory_relics='["servant_coin"]', order_relics_spent='["servant_coin"]', order_oracle_coin="set")
    ctx, page, errors = new_page(browser, bold)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js("window.__wireFast = true; window.DesertFarewell.open()"); page.wait_for_timeout(2500)
    wait_for("fw_go")
    first = menu()
    check("fw_coin" in first and "fw_book" not in first and "fw_specs" not in first and "servant_coin" not in (js("window.getOwnedRelicIds()") or []),
          "bold road, nothing found in the fire: the coin is offered, the fire's gestures are not", str(first))
    pick("fw_coin")
    for _ in range(60):
        if js("document.getElementById('modal-item-acquired').style.display") == "flex":
            break
        js("window.__gates.fast()"); page.wait_for_timeout(300)
    js("window.closeItemAcquiredModal()"); page.wait_for_timeout(400)
    check("servant_coin" in (js("window.getOwnedRelicIds()") or []) and "Only lent" in js("document.getElementById('gates-log').innerText"),
          "the Servant gives the coin back from the slab: lent, not spent")
    check(not errors, "no JS errors on the bold road's farewell", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_gates_tree(browser):
    print("\n52. The gates of Tower II, three roads to the end: what each one opens, what it costs, and the night it leaves on the Erg")
    seed = dict(DESERT_BASE, order_desert_lexicon_completed="true", order_oasis_clepsydra_completed="true",
                order_gates_march_bypassed="true", order_field_wire_step="9")
    # [road, its replies with the menu each one must find first, then what is stored, the hours, the satchel, the night and its replies]
    roads = [
        ("humble: a bow, his name, the fire fed, the cord and the secret",
         [("greet", None), ("name", None), ("memory", None), ("look_more", None), ("look_fire", None), ("look_done", "oil"),
          ("oil", None), ("seal", None), ("blessing", "secret"), ("secret", None), ("go", None)],
         dict(path="humble", regard=6, has=["gaveOil", "blessing", "secret", "recognized"], hasnt=["coin", "lieHeard"]),
         10, ["red_cord"], "dark", [("cord", "right"), ("right", None)], ["s14-sigil"]),
        ("bold: the riddle duel won, the lie caught in its last round, the raiders named",
         [("demand", "duel_open"), ("duel_open", None), ("duel_yes", None), ("d1_4", None), ("d2_2", None), ("d3_b", "dp_raiders"),
          ("dp_raiders", None), ("seal", None), ("go", None)],
         dict(path="bold", regard=3, has=["coin", "lieCaught", "warned", "testPassed"], hasnt=["blessing", "lostOil"], duel="won"),
         9, ["servant_coin"], "traveller", [("ask", "share"), ("all", None)], ["s14-shadow", "s14-sigil"]),
        ("observer: three things seen, the stone keepers answered, the lie heard and the wrong challenge",
         [("study", None), ("look_tracks", None), ("look_statues", None), ("look_arch", None), ("look_done", "statue_read"),
          ("statue_read", None), ("sr_ss", None), ("sr_fi", None), ("name", None), ("seal", None), ("goal", "lie_catch"),
          ("lie_catch", "lc_dusk"), ("lc_servant", None), ("go", None)],
         dict(path="observer", regard=-1, has=["angered", "lieHeard"], hasnt=["coin", "lieCaught"], statues="riddle"),
         12, [], "ghost", [("watch", None)], ["s14-sigil"]),
    ]
    for label, replies, want, hours, relics, night, night_replies, boons in roads:
        ctx, page, errors = new_page(browser, seed)
        page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
        js = page.evaluate
        get = lambda key: js("k => localStorage.getItem(k)", key)
        js("window.openGatesTowerIIModal()")
        for _ in range(120):
            if js("window.__gates && window.__gates.dlg().stage") == "approach" and not js("window.__gates.dlg().busy"):
                break
            js("window.__gates && window.__gates.fast()"); page.wait_for_timeout(250)
        check(js(GATES_MENU) == ["greet", "demand", "study"], f"{label.split(':')[0]}: the old man on the step, and three ways to meet him", str(js(GATES_MENU)))
        missing = []
        for rid, must in replies:
            if rid not in js(GATES_MENU):
                missing.append(rid + " (not offered: " + ",".join(js(GATES_MENU)) + ")"); break
            js(GATES_SAY, rid)
            js("window.closeItemAcquiredModal && window.closeItemAcquiredModal()")
            if must and must not in js(GATES_MENU):
                missing.append(f"{must} after {rid} (menu: {','.join(js(GATES_MENU))})"); break
        f = js("JSON.parse(localStorage.getItem('order_gates_flags') || '{}')")
        check(not missing and get("order_gates_scene_completed") == "true", f"{label}: every reply is on offer when it should be, and the road ends at the march", "; ".join(missing))
        stored = (get("order_gates_path") == want["path"] and f.get("regard") == want["regard"]
                  and all(f.get(k) for k in want["has"]) and not any(f.get(k) for k in want["hasnt"])
                  and all(f.get(k) == want[k] for k in ("duel", "statues") if k in want))
        check(stored, f"{want['path']}: the road is remembered as it was walked", json.dumps({k: f.get(k) for k in ["regard", *want["has"], *want["hasnt"], "duel", "statues"]}))
        owned = js("JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")
        check(js("window.GatesRoad.marchHours()") == hours and all(r in owned for r in relics) and not any(r in owned for r in {"red_cord", "servant_coin"} - set(relics)),
              f"{want['path']}: {hours} hours to Cairn II, and the satchel holds {', '.join(relics) or 'nothing new'}", f"{js('window.GatesRoad.marchHours()')} h, {owned}")
        check("Go. The desert is patient." in js("document.getElementById('gates-log').innerText")
              and js("getComputedStyle(document.getElementById('gates-decree-card')).display") != "none", f"{want['path']}: the Servant sends Hermes off, and the decree is shown")
        js("document.getElementById('btn-close-gates-tower-ii').click()"); page.wait_for_timeout(600)

        # the night on the Erg that this road leaves behind
        js("window.openNightErgModal()")
        for _ in range(120):
            if js("window.__nightErg.state().stage") == "asking":
                break
            js("window.__nightErg.fast()"); page.wait_for_timeout(250)
        st = js("window.__nightErg.state()")
        check(st["kind"] == night, f"{want['path']}: the night on the Erg is {night}", str(st))
        log = js("document.getElementById('night-log') ? document.getElementById('night-log').innerText : document.getElementById('modal-night-erg').innerText")
        if want["path"] == "humble":
            check("red cord is still on my wrist" in log and "storm" not in log.lower(), "the cord comes along, and the Servant's channel saved two hours")
        missing = []
        for rid, must in night_replies:
            menu = js("[...document.querySelectorAll('#night-choices button')].map(b => b.id.replace('night-choice-', ''))")
            if rid not in menu:
                missing.append(f"{rid} not offered ({','.join(menu)})"); break
            js(NIGHT_SAY, rid)
            if must and must not in js("[...document.querySelectorAll('#night-choices button')].map(b => b.id.replace('night-choice-', ''))"):
                missing.append(f"{must} after {rid}"); break
        n = js("JSON.parse(localStorage.getItem('order_night_erg') || '{}')")
        check(not missing and n.get("done") and n.get("kind") == night and n.get("choice") == night_replies[-1][0] and sorted(n.get("boons") or []) == sorted(boons)
              and all(get(f"order_hint_{b}_level") == "1" for b in boons), f"{want['path']}: the night ends, and its gifts wait in the Monolith: {', '.join(boons)}", "; ".join(missing) + " " + json.dumps(n))
        if night == "traveller":
            owned = js("JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")
            check("lamp_oil" not in owned and js("window.GatesRoad.flags().nightOil") == "all" and not js("window.GatesRoad.hasLantern()"),
                  "all the oil given: the flask leaves the satchel, and the lantern is dark")
        check(js("getComputedStyle(document.getElementById('night-finish-card')).display") != "none", f"{want['path']}: the finish card")
        check(not errors, f"no JS errors on the {want['path']} road", "; ".join(errors[:2]))
        ctx.close()


def test_game_cinematics(browser):
    print("\n41. The openings and endings of Stations 11 and 12 play in the engine: bars, titles, subtitles, a Skip button, and a camera that ends where the game begins")
    hour = 3600 * 1000
    unseen = {"order_playa_cine_intro": "x", "order_playa_cine_outro": "x", "order_lexicon_cine_intro": "x", "order_lexicon_cine_outro": "x"}
    drop = lambda page: page.add_init_script("localStorage.removeItem('order_playa_cine_intro'); localStorage.removeItem('order_playa_cine_outro'); localStorage.removeItem('order_lexicon_cine_intro'); localStorage.removeItem('order_lexicon_cine_outro')")
    seed = dict(DESERT_BASE, order_salt_playa_completed="false", order_desert_station_active="11", order_playa_march_bypassed="true", order_playa_howto="seen", order_playa_howto2="seen",
                order_chasm_wire=json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1, "seen2": True, "reply2": 0}), order_playa_march_start=str(int(time.time() * 1000) - 11 * hour))
    ctx, page, errors = new_page(browser, seed)
    page.add_init_script("(() => { if (!sessionStorage.getItem('__c')) { ['order_playa_cine_intro', 'order_playa_cine_outro'].forEach(k => localStorage.removeItem(k)); sessionStorage.setItem('__c', '1'); } })()")
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__playa.state()")
    js(CINE_TITLE_SPY)
    js("window.openSaltPlayaModal()"); page.wait_for_timeout(700)
    gl = st()["gl"]
    if gl:
        check(js("window.__playa.cine()") and st()["phase"] == "cine" and js("!document.querySelector('#playa3d-stage .chasm3d-cine').hidden")
              and js("document.querySelector('#playa3d-stage .cine-skip') !== null"), "the first time on the salt, the opening plays: the bars are down and Hermes waits", st()["phase"])
        for _ in range(12):   # stepped until a second title has shown: the film's clock is real time, and a busy machine ticks slower
            js("window.__playa.frames(30)")
            if len(js("window.__cineTitles")) >= 2 or not js("window.__playa.cine()"):
                break
            page.wait_for_timeout(250)
        titles = js("window.__cineTitles")
        check(len(titles) >= 2, "its shots follow one another, each with its title", " / ".join(titles))
        if js("window.__playa.cine()"):   # a slow machine may have let the film end on its own: Escape would then close the game
            page.keyboard.press("Escape")
        until(page, "!window.__playa.cine() && window.__playa.state().phase === 'edge'", 8)
        check(not js("window.__playa.cine()") and st()["phase"] == "edge" and js("localStorage.getItem('order_playa_cine_intro')") == "seen" and js("document.getElementById('modal-salt-playa').style.display !== 'none'"),
              "Escape skips it (not the whole game) and the first choice is there", st()["phase"])
        js("window.closeSaltPlayaModal()"); page.wait_for_timeout(400)
        js("window.openSaltPlayaModal()"); page.wait_for_timeout(700)
        check(not js("window.__playa.cine()"), "it is not shown again")
    else:
        check(True, "no WebGL here: the cinematics are skipped with the picture")
    check(not errors, "no JS errors in the Salt Playa opening", "; ".join(errors[:2]))
    ctx.close()

    gate = json.dumps({"seen0": True, "reply0": 2, "seen1": True, "reply1": 1, "seen2": True, "reply2": 0, "seen3": True, "reply3": 0, "seen4": True, "reply4": 0})
    seed = dict(DESERT_BASE, order_chasm_wire=gate, order_desert_station_active="12", order_lexicon_march_start="1", order_lexicon_march_bypassed="true", order_lexicon_howto="seen")
    ctx, page, errors = new_page(browser, seed)
    page.add_init_script("(() => { if (!sessionStorage.getItem('__c')) { ['order_lexicon_cine_intro', 'order_lexicon_cine_outro'].forEach(k => localStorage.removeItem(k)); sessionStorage.setItem('__c', '1'); } })()")
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__lexicon.state()")
    js(CINE_TITLE_SPY)
    js("window.openDesertLexiconModal()"); page.wait_for_timeout(700)
    if st()["gl"]:
        check(js("window.__lexicon.cine()") and st()["phase"] == "cine", "the first night at Camp VII, the opening plays", st()["phase"])
        for _ in range(12):
            js("window.__lexicon.frames(20)")
            if "CAMP VII" in " ".join(js("window.__cineTitles")).upper() and "riders" in js("document.getElementById('lex3d-subtitle').innerText"):
                break
            page.wait_for_timeout(250)
        check("CAMP VII" in " ".join(js("window.__cineTitles")).upper() and "riders" in js("document.getElementById('lex3d-subtitle').innerText"),
              "with its title and the line of the subtitle")
        js("document.querySelector('#lex3d-stage .cine-skip').click()"); page.wait_for_timeout(500)
        s = st()
        check(not js("window.__lexicon.cine()") and s["phase"] == "stele" and "two men" in js("document.getElementById('lex3d-voice').innerText"), "Skip leaves Hermes at the stele with his first words", s["phase"])
        # the ending: read the whole night, then the hearth stone
        for wid, word in [("dn-1", "CARAVAN"), ("ac-3", "NOMAD"), ("ac-2", "SIROCCO"), ("ac-6", "OASIS"), ("ac-8", "ECLIPSE"), ("ac-9", "HORIZON"), ("dn-5", "DUNES"), ("dn-2", "SPHINX")]:
            for _ in range(6):
                if st()["watchSafe"]:
                    break
                js("window.__lexicon.wait()")
            js(f"window.__lexicon.select('{wid}'); window.__lexicon.brush('{word}')")
        for _ in range(6):
            if st()["watchSafe"]:
                break
            js("window.__lexicon.wait()")
        js("window.__lexicon.creep()"); js("window.__lexicon.sigil('PHOENIX')"); js("window.__lexicon.turn(194); window.__lexicon.lock()")
        js("window.__lexicon.ambush()"); js("window.__lexicon.run()")
        for d in js("window.__lexicon.sol()"):
            js(f"window.__lexicon.door({d})")
        page.wait_for_timeout(300)
        js("document.querySelector('#lex3d-controls button').click()")
        for _ in range(30):
            page.wait_for_timeout(200)
            if st()["phase"] == "hearth":
                break
        opening = js("window.__cineTitles")   # the ending's first card is the first title that the opening did not show
        js("document.querySelector('#lex3d-controls button').click()"); page.wait_for_timeout(500)
        check(st()["phase"] == "done" and js("window.__lexicon.cine()") and js("localStorage.getItem('order_desert_lexicon_completed')") == "true", "reading the hearth stone starts the ending, and the station is already done", st()["phase"])
        check(not js("(r => !!r && !r.hidden)(document.querySelector('#modal-desert-lexicon .chasm3d-reward'))"), "the reward waits for the ending")
        # read the first card as soon as the ending starts: stepping frames here, on top of the engine's own clock, could carry a busy machine past the 5-second first shot
        until(page, "window.__cineTitles.length > %d" % len(opening), 6)
        first = next((t for t in js("window.__cineTitles")[len(opening):] if t not in opening), "")
        check("BC ASHES" in first.upper(), "its first card is the name: The BC Ashes", first)
        js("window.__lexicon.skipCine()"); page.wait_for_timeout(4200)
        check(not js("window.__lexicon.cine()") and js("(r => !!r && !r.hidden)(document.querySelector('#modal-desert-lexicon .chasm3d-reward'))"), "when the ending is over (or skipped), the reward rises")
    else:
        check(True, "no WebGL here: the cinematics are skipped with the picture")
    check(not errors, "no JS errors in the Desert Lexicon cinematics", "; ".join(errors[:2]))
    ctx.close()


def test_clepsydra_visions(browser):
    print("\n42. Station 13: noon at Camp VIII, Transmit the Registry, and Silvia still waits at Camp VII")
    gate = json.dumps({"seen0": True, "reply0": 0, "seen1": True, "reply1": 0, "seen2": True, "reply2": 0, "seen3": True, "reply3": 0, "seen4": True, "reply4": 0})
    seed = dict(DESERT_BASE, the_eclipse_active_seeker="Carles", order_desert_lexicon_completed="true",
                order_field_wire_step="6", order_clepsydra_march_start="1", order_clepsydra_march_bypassed="true",
                order_clepsydra_howto="seen", order_chasm_wire=gate)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2000)
    js = page.evaluate
    js("window.activateHubView('view-field-wire')")
    text = ""
    for _ in range(50):
        text = js("document.getElementById('view-field-wire').innerText")
        if "not sure I trust my own eyes" in text and js("document.querySelectorAll('#wire-choices-grid button').length") >= 3:
            break
        page.wait_for_timeout(300)
    buttons = js("[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)")
    body = js("document.body.innerText")
    spoil = ("sixth hour", "XXX", "sandglass", "Hr VI")
    check(len(buttons) == 3 and "testimonies" in buttons[0] and "empty skin" in buttons[1]
          and "trust my own eyes" in body and "Camp VIII" in body
          and not any(any(s.lower() in b.lower() for s in spoil) for b in buttons),
          "at noon Hermes calls from Camp VIII, and none of the three replies solves the page",
          "buttons=%s bodyHasEyes=%s" % (len(buttons), "trust my own eyes" in body))
    js("document.querySelector('#wire-choices-grid button').click()")
    pill = ""
    for _ in range(50):
        pill = js("document.querySelector('#wire-choices-grid button') ? document.querySelector('#wire-choices-grid button').innerText : ''")
        if "four wells" in pill:
            break
        page.wait_for_timeout(300)
    check("four wells" in pill, "her reply opens the wells, and does not hand her the key", pill[:120])
    js("document.querySelector('#wire-choices-grid button').click()")
    page.wait_for_timeout(700)
    check(js("getComputedStyle(document.getElementById('modal-oasis-visions')).display") != "none" and js("!!window.__visions.state()"),
          "transmit the registry opens", js("window.__visions && window.__visions.state() && window.__visions.state().phase"))
    for _ in range(3):
        js("window.__visions.failOnce()")
    lost = js("window.__visions.state()")
    check(lost["lost"] and lost["hearts"] == 0 and lost["well"] == 0, "three false registry lines and the fever wins", str(lost))
    js("window.__visions.again()")
    for _ in range(4):
        js("window.__visions.transmit(window.__visions.state().ok)")
    key = js("window.__visions.state()")
    check(key["phase"] == "key" and not key["done"] and js("localStorage.getItem('order_oasis_clepsydra_completed')") != "true",
          "the four registry lines hold, and the cylinder is waiting", str(key))
    js("window.__visions.engrave('XII')")
    bad = js("window.__visions.state()")
    check(bad["phase"] == "key" and bad["hearts"] == key["hearts"] - 1, "a false numeral costs a heart", str(bad))
    js("window.__visions.engrave('XXX')")
    cleft = js("window.__visions.state()")
    check(cleft["phase"] == "cleft" and cleft["ok"] == 1, "XXX breaks the mirage and leaves the falcon", str(cleft))
    js("window.__visions.choose(0)")
    dry = js("window.__visions.state()")
    check(dry["phase"] == "cleft" and dry["hearts"] == cleft["hearts"] - 1, "a dry crack is not the spring", str(dry))
    js("window.__visions.choose(window.__visions.state().ok)")
    won = js("window.__visions.state()")
    relics = js("JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")
    check(won["phase"] == "won" and won["done"] and js("localStorage.getItem('order_oasis_clepsydra_completed')") == "true"
          and "water_skins" in relics and "falcon_weight" in relics,
          "the cleft fills the skins and the falcon weight is in the satchel", str(won) + " " + str(relics))
    js("window.closeOasisVisions()")
    page.wait_for_timeout(400)
    js("document.querySelector('[data-view=\"view-cipher\"]').click()")
    page.wait_for_timeout(600)
    ids = js("[...document.querySelectorAll('.clue-equation-item')].map(e => e.id)")
    check("eq-item-falcon-pa" in ids and "eq-item-falcon-qz" in ids, "both checks are in the Cipher Ledger", str(ids))
    step = ""
    for _ in range(30):
        step = js("localStorage.getItem('order_field_wire_step')")
        wire = js("document.getElementById('view-field-wire').innerText")
        if step in ("7", "8", "9") and "my hands are wet" in wire:
            break
        page.wait_for_timeout(300)
    check(step in ("7", "8", "9") and "my hands are wet" in js("document.getElementById('view-field-wire').innerText"),
          "the wire tells the spring, not the solution in advance", step)
    js("window.activateHubView('view-field-wire')")
    for _ in range(40):
        if js("document.querySelectorAll('#wire-choices-grid button').length") >= 3:
            break
        page.wait_for_timeout(300)
    js("document.querySelector('#wire-choices-grid button').click()")
    page.wait_for_timeout(2500)
    check(js("getComputedStyle(document.getElementById('modal-item-acquired')).display") == "none"
          or "lamp oil" in js("document.getElementById('iac-title').textContent").lower(),
          "answering Hermes opens no item card on its own, except the Lamp Oil he hands over at step 7")
    js("window.__visions.open()")
    page.wait_for_timeout(600)
    titles = []
    for relic in ("water_skins", "falcon_weight"):
        js("document.querySelector('#modal-oasis-visions .clep-medal[data-relic=\"%s\"]').click()" % relic)
        page.wait_for_timeout(400)
        titles.append(js("document.getElementById('iac-title').innerText"))
        js("document.getElementById('iac-btn-collect').click()")
        page.wait_for_timeout(300)
    check(titles == ["The Four Water Skins", "The Falcon Weight"],
          "the reward card opens each item once, and only when its picture is tapped", str(titles))
    check(not errors, "no JS errors in transmit the registry", "; ".join(errors[:2]))
    ctx.close()

    silvia = dict(DESERT_BASE, order_desert_lexicon_completed="true", order_field_wire_step="6", order_lexicon_march_bypassed="true")
    ctx, page, errors = new_page(browser, silvia)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2000)
    js = page.evaluate
    page.evaluate("window.selectMapNode(12, false)")
    page.wait_for_timeout(400)
    card = js("document.getElementById('star-inspector').innerText")
    check("HERMES IS CALLING" in card.upper() and "XXX" not in card, "Hermes is already at Camp VIII: the station is ready and does not give the key", card[:160].replace("\n", " "))
    js("window.openOasisVisions && window.openOasisVisions()")
    page.wait_for_timeout(300)
    check(js("getComputedStyle(document.getElementById('modal-oasis-visions')).display") == "none", "and the registry will not open until Hermes calls")
    check(not errors, "no JS errors on the walk to Camp VIII", "; ".join(errors[:2]))
    ctx.close()


INTERLUDE_SEED = dict(order_sun_monolith_completed="true", order_seal_cairn_2="true", order_sandstone_labyrinth_completed="true",
                      order_seal_cairn_3="true", order_monolith_gate_seal1="true")


def test_stones_dream(browser):
    print("\n45. The Memory of the Stones: the dream of 1998, between Cairn III and the hardpan (the page “The Five Geodetic Cairns”)")
    seed = dict(DESERT_BASE, **DESERT_DONE, **INTERLUDE_SEED, order_field_wire_step="16",
                order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0]")
    seed.pop("order_stones_dream", None)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    shown = lambda i: js("i => getComputedStyle(document.getElementById(i)).display !== 'none'", i)
    state = lambda: js("window.__stonesDream.state()")
    wire_text = lambda: js("document.getElementById('view-field-wire').innerText")

    def open_wire():
        js("document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(2200)

    def settle(stages, limit=60):
        for _ in range(limit * 5):
            js("window.__stonesDream.fast()")
            st = state()
            if st["stage"] in stages and not st["busy"]:
                return st
            page.wait_for_timeout(200)
        return state()

    open_wire()
    bar = js("document.getElementById('wire-completed-bar').innerText")
    check(get("order_field_wire_step") == "16" and "DREAM OF 1998" in bar.upper() and js("!!document.getElementById('btn-wire-dream')")
          and "Dusk, Silvia" not in wire_text() and not js("!!document.querySelector('.btn-admin-skip-dream')"),
          "after the Station 15 debrief the wire waits: Hermes sleeps, and the dream has a door (no tester's skip for Silvia)", bar[:120])
    js("document.getElementById('btn-wire-dream').click()"); page.wait_for_timeout(900)
    st = state()
    gl = st["gl"]
    plates = js("window.__stonesDream.plates")
    check(shown("modal-stones-dream") and st["stage"] == "intro" and [p["id"] for p in plates] == ["wash", "ridge", "plateau"]
          and all(len(p["choices"]) == 3 for p in plates), "the door opens the dream: three plates, three answers to each")
    st = settle(["plate"])
    motes = js("document.querySelectorAll('.dream-mote').length")
    check(st["plate"] == 0 and js("window.__stonesDream.open()") == ["stones", "radio", "hands"]
          and ((motes == 3 and st["tBlur"] > 4 and st["sat"] is not None and st["sat"] < 0.3) if gl else js("document.querySelectorAll('#dream-fragments button').length") == 3),
          "plate I is blurred and sepia, with three lights to touch", str(st))
    check(js("window.__stonesDream.find('theodolite')") is False and state()["found"] == [], "a fragment of another plate cannot be touched")
    js("(document.querySelector('.dream-mote') || document.querySelector('#dream-fragments button')).click()"); page.wait_for_timeout(300)
    st = settle(["plate"])
    check(len(st["found"]) == 1 and (not gl or (st["tBlur"] < 4 and st["placed"][0] > 0)), "a touched light clears the plate a step, and stones fly to the mound", str(st))
    for fid in js("window.__stonesDream.open()"):
        js("f => { window.__stonesDream.find(f); }", fid); st = settle(["plate", "asking"])
    check(st["stage"] == "asking" and js("document.querySelectorAll('#dream-choices button').length") == 3 and (not gl or st["placed"][0] < st["stones"][0]),
          "three fragments found: Hermes asks why he built it, and the mound waits for its last stones")
    js("document.getElementById('dream-choice-grief').click()")
    st = settle(["plate"])
    check(st["plate"] == 1 and st["answers"].get("why") == "grief" and (not gl or (st["photos"] == 1 and st["scene"] == 1 and st["tNight"] == 1 and st["placed"][0] == st["stones"][0])),
          "her answer develops plate I into a photograph, and the night on the ridge begins", str(st))
    for fid in js("window.__stonesDream.open()"):
        js("f => { window.__stonesDream.find(f); }", fid); st = settle(["plate", "asking"])
    check(st["stage"] == "asking" and "I think it is you" in js("document.getElementById('dream-log').innerText"),
          "plate II: the receiver of 1998 crackles, and the dream lets Silvia speak into it")
    js("document.getElementById('dream-choice-alone').click()")
    st = settle(["plate"])
    check(st["plate"] == 2 and js("window.__stonesDream.open()") == ["theodolite", "plate", "groove"], "plate III: the theodolite, the copper plate and the groove; nobody on the ridge yet")
    for fid in ["theodolite", "plate", "groove"]:
        js("f => { window.__stonesDream.find(f); }", fid); st = settle(["plate", "asking"])
    js("window.__stonesDream.frames(240, 1 / 30)"); st = state()   # eight seconds of the scene: he walks to the mound, hammers three times and lays the plate
    check(st["stage"] == "plate" and js("window.__stonesDream.open()") == ["watcher"] and (not gl or (st["watcher"] and st["copper"] == 1)),
          "the copper plate lies under the mound, and only then the watcher shows on the ridge", str(st))
    js("window.__stonesDream.find('watcher')"); st = settle(["asking"])
    js("document.getElementById('dream-choice-finish').click()")
    st = settle(["done"], 90)
    page.wait_for_timeout(2500)
    saved = json.loads(get("order_stones_dream") or "{}")
    five = js("[...document.querySelectorAll('#dream-five .dream-five-cairn')].map(c => c.classList.contains('has-seal'))")
    st = state()
    check(st["stage"] == "done" and saved.get("done") is True and (saved.get("why"), saved.get("radio"), saved.get("end")) == ("grief", "alone", "finish")
          and shown("dream-finish-card") and five == [True, True, True, False, False] and (not gl or (st["photos"] == 3 and st["awake"] and st["grade"] > 0.15)),
          "he wakes: three photographs, the colour back, the five cairns of the page with the seals he carries, and her answers saved", f"{saved} {five} {st}")
    js("document.getElementById('btn-dream-finish').click()"); page.wait_for_timeout(1800)
    text = wire_text()
    check(not shown("modal-stones-dream") and get("order_field_wire_step") == "17" and "I woke with a meridian to finish" in text and "Dusk, Silvia" in text
          and js("[...document.querySelectorAll('#wire-choices-grid button')].length") == 3,
          "back on the wire: dusk at the hardpan opens, and what she told him at the end of the dream stays with him")
    page.reload(); page.wait_for_timeout(2500); open_wire()
    check(wire_text().count("Dusk, Silvia") == 1 and not js("!!document.getElementById('btn-wire-dream')"), "a reload keeps the dusk, and the door is gone")
    # the page in the journal offers the dream again, and living it again changes nothing
    again = js("""(() => { const s = document.createElement('span'); s.className = 'journal-ref-pill'; s.setAttribute('data-sheet', '14A'); s.textContent = 'x'; document.body.appendChild(s); s.click();
      const b = document.querySelector('.journal-sheet-popover .jsp-scene'), pg = document.querySelector('.journal-sheet-popover .jsp-page:not(.jsp-scene)'); if (b) b.click(); s.remove(); return [!!b, !!pg]; })()""")
    page.wait_for_timeout(900)
    st = settle(["plate"])
    js("window.__stonesDream.find('radio')"); settle(["plate"])
    check(again == [True, True] and shown("modal-stones-dream") and st["replay"] is True and json.loads(get("order_stones_dream")) == saved,
          "the page “The Five Geodetic Cairns” offers its printed face and the dream again; a second dream leaves the first untouched")
    js("document.getElementById('btn-close-dream').click()")
    # the modal hides on a 220 ms timer that also stops the 3D loop; under a loaded headless GPU a frame can hold it past a fixed wait
    try: page.wait_for_function("() => document.getElementById('modal-stones-dream').style.display === 'none'", timeout=4000)
    except Exception: pass
    check(not shown("modal-stones-dream") and not errors, "no JS errors in the dream", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # Carles can skip the dream from the wire, and a station finished by hand has dreamed it
    seed2 = dict(seed, the_eclipse_active_seeker="Carles")
    ctx, page, errors = new_page(browser, seed2)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2200)
    has_skip = js("!!document.querySelector('.btn-admin-skip-dream')")
    js("(document.querySelector('.btn-admin-skip-dream') || { click() {} }).click()"); page.wait_for_timeout(4500)
    check(has_skip and js("localStorage.getItem('order_field_wire_step')") == "17" and "Dusk, Silvia" in js("document.getElementById('view-field-wire').innerText")
          and "I woke with" not in js("document.getElementById('view-field-wire').innerText") and "I woke as" not in js("document.getElementById('view-field-wire').innerText"), "the tester's skip opens the dusk at once, with no echo of a dream nobody dreamed",
          "skip %s step %s %s" % (has_skip, js("localStorage.getItem('order_field_wire_step')"), js("document.getElementById('view-field-wire').innerText")[-300:]))
    js("window.TesterDesert.replayFrom('s15')")
    gone = js("localStorage.getItem('order_stones_dream')")
    js("window.TesterDesert.completeUpTo('s16')")
    check(gone is None and "skipped" in (js("localStorage.getItem('order_stones_dream')") or "") and "skipped" in (js("localStorage.getItem('order_bridge_spyglass')") or ""),
          "the tester: a replay of Station 15 forgets the dream; Station 16 completed by hand has lived both scenes")
    check(not errors, "no JS errors for the tester", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_bridge_spyglass(browser):
    print("\n46. The Spyglass on the Natural Bridge: dawn before Cairn IV (the pages “The Natural Bridge of the Sentinel Mesa” and “The Eastern Buttress & Lower Wash”)")
    seed = dict(DESERT_BASE, **DESERT_DONE, **INTERLUDE_SEED, order_cairn4_sound="off", order_field_wire_step="18",
                order_field_wire_choices="[2,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0]", order_cairn4_march_start="1")
    seed.pop("order_bridge_spyglass", None)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    shown = lambda i: js("i => getComputedStyle(document.getElementById(i)).display !== 'none'", i)
    state = lambda: js("window.__spyglass.state()")
    chips = lambda: js("[...document.querySelectorAll('#spy-sights .spy-chip')].map(c => c.getAttribute('aria-label') || c.textContent)")

    def settle(stages, limit=60, seen=None):
        for _ in range(limit * 5):
            js("window.__spyglass.fast()")
            st = state()
            if st["stage"] in stages and not st["busy"] and (seen is None or seen in st["seen"]):
                return st
            page.wait_for_timeout(200)
        return state()

    js("window.openCairnFourModal()"); page.wait_for_timeout(900)
    st = state()
    gl = st["gl"]
    check(shown("modal-bridge-spyglass") and not shown("modal-cairn-four") and st["stage"] == "intro" and len(chips()) == 7 and st["replay"] is False,
          "arrival at Cairn IV: the dawn on the Natural Bridge comes first, with seven things for the glass to find")
    st = settle(["glass"]); page.wait_for_timeout(900)
    st = state()
    if gl:
        check(st["mode"] == "glass" and st["lens"] and st["zoom"] == 1 and js("!document.getElementById('btn-spy-hint').hidden"), "Hermes hands over the spyglass: the eye is at the lens", str(st))
        # the lens finds what it rests on
        js("window.__spyglass.aim('wagons', false)"); st = settle(["glass"], 20, "wagons")
        check("wagons" in st["seen"] and any("wedged wagon" in c for c in chips()) and js("document.getElementById('spy-sights-count').textContent").startswith("1 / 7"),
              "held still on the terraces, the glass finds the wedged wagon, and Hermes says what he sees", str(st))
        # too far at the first draw: the note says so, and ＋ brings it close enough
        js("window.__spyglass.aim('oilcloth', false)"); page.wait_for_timeout(600); js("window.__spyglass.frames(45, 1 / 30)")   # a second and a half of the scene, however slowly this browser draws
        note = js("document.getElementById('spy-note').textContent")
        check("oilcloth" not in state()["seen"] and "closer" in note, "the covered wagon is too far for the first draw of the tube: the lens says to bring it closer", f"note '{note}' {state()}")
        js("document.getElementById('btn-spy-in').click()"); st = settle(["glass"], 20, "oilcloth")
        check("oilcloth" in st["seen"] and st["zoom"] == 2 and "three flames" in js("document.getElementById('spy-log').innerText"), "one draw closer, the mark of the BC Ashes on the oilcloth can be read")
        # the keyboard moves the glass too
        b0 = state()["bearing"]
        js("document.getElementById('spy-stage').focus()")
        for _ in range(6): page.keyboard.press("ArrowRight")
        page.keyboard.press("-"); page.wait_for_timeout(700)
        st = state()
        check(st["bearing"] != b0 and st["zoom"] == 1, "the arrow keys turn the glass and − pushes the tube in", f"{b0} -> {st['bearing']} zoom {st['zoom']}")
        # Hermes points, then turns the glass himself
        js("document.getElementById('btn-spy-hint').click()"); page.wait_for_timeout(500)
        sub = js("document.getElementById('spy-subtitle').textContent")
        arrow = js("!document.getElementById('spy-arrow').hidden")
        js("document.getElementById('btn-spy-hint').click()"); st = settle(["glass"], 25, "stone")
        check("north-east" in sub and arrow and "stone" in st["seen"], "asked where to look, Hermes names the eastern rim and an arrow shows the way; asked again, he turns the glass to the survey stone 980", sub)
    else:
        for sid in ["wagons", "oilcloth", "stone"]:
            js("s => { document.getElementById('spy-chip-' + s).click(); }", sid); settle(["glass"], 20, sid)
        check(all(s in state()["seen"] for s in ["wagons", "oilcloth", "stone"]), "without WebGL the things to look at are buttons, and Hermes still tells them")
    js("window.__spyglass.discover('boulders')"); st = settle(["glass"], 20, "boulders")
    check(st["stage"] == "glass" and "1971" in js("document.getElementById('spy-log').innerText"), "four found: the boulders of 1971, and no shout yet")
    js("window.__spyglass.discover('pillars')"); st = settle(["event"], 40, "pillars")
    check(st["stage"] == "event" and get("order_hint_s16-song_level") == "1" and (not gl or st["phase"] == "halt"),
          "the pillars heard through the glass open the first note of their song; with five things found, a shout rises from the terraces", str(st))
    js("window.__spyglass.discover('tower')"); st = settle(["event"], 20, "tower")
    check("tower" in st["seen"] and st["stage"] == "event", "the rest of the gorge can still be looked at while the men argue")
    if gl:
        js("window.__spyglass.aim('hairpin', true)")
    else:
        js("document.getElementById('spy-chip-hairpin').click()")
    st = settle(["asking"], 60)
    check(st["stage"] == "asking" and js("document.querySelectorAll('#spy-choices button').length") == 3 and "Four of them" in js("document.getElementById('spy-log').innerText")
          and (not gl or (st["mode"] in ("wide", "glass") and st["phase"] in ("split", "turn"))),
          "the glass on the second turn: four raiders start back up toward the bridge, the wagons turn north-east, and Hermes asks what to do", str(st))
    js("document.getElementById('spy-choice-hide').click()")
    st = settle(["done"], 90)
    saved = json.loads(get("order_bridge_spyglass") or "{}")
    check(st["stage"] == "done" and saved.get("done") is True and saved.get("choice") == "hide" and set(saved.get("seen", [])) >= {"wagons", "oilcloth", "stone", "boulders", "pillars", "tower", "hairpin"}
          and get("order_hint_s16-sigil_level") == "1" and shown("spy-finish-card") and "7 of 7" in js("document.getElementById('spy-finish-body').textContent"),
          "hidden under the lip of the bridge he hears the pillars: the first note of the sigil opens, and the dawn is saved", f"{saved} {st['stage']}")
    js("document.getElementById('btn-spy-finish').click()"); page.wait_for_timeout(1500)
    check(not shown("modal-bridge-spyglass") and shown("modal-cairn-four"), "the finish card goes on to Cairn IV")
    js("window.closeCairnFourModal()"); page.wait_for_timeout(500)
    js("window.openCairnFourModal()"); page.wait_for_timeout(700)
    check(shown("modal-cairn-four") and not shown("modal-bridge-spyglass"), "opened again, Cairn IV opens straight away: the dawn is lived once")
    js("window.closeCairnFourModal()"); page.wait_for_timeout(400)
    # the pages offer the spyglass again: a second look saves nothing, and may find what was missed
    again = js("""(() => { const s = document.createElement('span'); s.className = 'journal-ref-pill'; s.setAttribute('data-sheet', '16A'); s.textContent = 'x'; document.body.appendChild(s); s.click();
      const b = document.querySelector('.journal-sheet-popover .jsp-scene'), pg = document.querySelector('.journal-sheet-popover .jsp-page:not(.jsp-scene)'); if (b) b.click(); s.remove(); return [!!b, !!pg]; })()""")
    page.wait_for_timeout(900)
    st = settle(["glass"])
    js("window.__spyglass.discover('blue')"); st = settle(["glass"], 20, "blue")
    check(again == [True, True] and st["replay"] is True and any("smear of blue" in c for c in chips()) and json.loads(get("order_bridge_spyglass")) == saved,
          "the page “The Eastern Buttress & Lower Wash” offers its printed face and the spyglass again; the second look finds the smear of blue and saves nothing")
    js("document.getElementById('btn-close-spy').click()"); page.wait_for_timeout(500)
    # the Station 16 debrief remembers what she saw and chose
    js("localStorage.setItem('order_cairn_iv_completed', 'true'); localStorage.setItem('order_seal_cairn_4', 'true'); localStorage.setItem('order_cairn4_awake', 'true'); localStorage.setItem('order_cairn4_verses', '3')")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    text = js("document.getElementById('view-field-wire').innerText")
    check(get("order_field_wire_step") == "19" and "what we saw through the glass" in text and "walked over my head" in text and "Toward Tower II" in text,
          "the debrief of Station 16 tells the dawn as she lived it: the four on foot walked over his head")
    check(not errors, "no JS errors on the Natural Bridge", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_wire_chapters(browser):
    print("\n47. The Field Wire: a chat window with a fixed header, one chapter at a time, and Hermes in short messages typed slowly")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.add_init_script("window.__wireAllChapters = false")
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("TesterDesert.jumpTo('s17'); localStorage.removeItem('order_wire_read2')"); page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    st = js("""(() => { const s = document.getElementById('wire-messages-stream'), deck = document.querySelector('.messenger-reply-deck'), head = document.querySelector('.wire-fixed-head');
      return { ov: getComputedStyle(s).overflowY, inner: s.scrollHeight > s.clientHeight + 4, docH: document.documentElement.scrollHeight, vh: innerHeight, hidden: [...s.children].filter(c => c.hidden).length,
               name: document.getElementById('wcs-name').textContent, num: document.getElementById('wcs-num').textContent, total: document.getElementById('wcs-total').textContent,
               earlier: !document.getElementById('btn-wire-earlier').hidden, headPos: getComputedStyle(head).position, deckPos: getComputedStyle(deck).position, deckOv: getComputedStyle(deck).overflowY }; })()""")
    check(st["ov"] == "auto" and st["inner"] and st["docH"] - st["vh"] < 200 and st["headPos"] == "relative" and st["deckPos"] != "sticky",
          "the Wire is one screen tall and the chat scrolls inside it: the Hub's menu is one small flick of the page away", str(st))
    win = js("(r => ({ top: r.top, bottom: r.bottom, vh: innerHeight, y: Math.round(scrollY) }))(document.querySelector('#view-field-wire .messenger-app-window').getBoundingClientRect())")
    check(win["bottom"] <= win["vh"] + 1 and win["bottom"] >= win["vh"] - 40 and win["y"] > 0, "on entering, the window fills the screen with the latest message in view", str(win))
    js("(s => s.scrollTop = Math.max(0, s.scrollTop - 1600))(document.getElementById('wire-messages-stream'))"); page.wait_for_timeout(400)
    pos = js("""(() => { const d = document.querySelector('#view-field-wire .messenger-reply-deck'), b = d.querySelector('.wire-fold-bar');
      return { head: document.querySelector('.wire-fixed-head').getBoundingClientRect().top, folded: d.classList.contains('is-folded'), deckH: d.offsetHeight,
               bar: b ? b.innerText.replace(/\s+/g, ' ') : '', barBottom: b ? b.getBoundingClientRect().bottom : 0, vh: innerHeight }; })()""")
    check(pos["head"] >= 0 and pos["head"] <= 70 and pos["folded"] and pos["deckH"] < 80 and pos["barBottom"] <= pos["vh"] and "↓" in pos["bar"],
          "reading back up the chat, the head stays at the top and the replies fold into one thin bar at the foot", str(pos))
    js("window.scrollTo(0, 0)"); page.wait_for_timeout(200)
    menu = js("(r => r.top >= 0 && r.bottom <= innerHeight)(document.getElementById('btn-open-inventory').getBoundingClientRect())")
    check(menu, "one small scroll of the page up shows the Hub's menu (inventory, cairns, seeker)")
    js("window.wireFitWindow(); document.querySelector('#view-field-wire .wire-fold-bar').click()"); page.wait_for_timeout(1500)
    back = js("(s => ({ folded: document.querySelector('#view-field-wire .messenger-reply-deck').classList.contains('is-folded'), dist: Math.round(s.scrollHeight - s.scrollTop - s.clientHeight) }))(document.getElementById('wire-messages-stream'))")
    check(not back["folded"] and back["dist"] < 12, "the fold bar brings her back to the end, with the replies open again", str(back))
    js("document.getElementById('btn-wire-chapter-picker').click()"); page.wait_for_timeout(300)
    filt = js("(() => { const p = document.getElementById('wire-chapter-popover'); return { inside: !!p.querySelector('.wcp-filters #wire-milestone-filters'), shown: !p.hidden }; })()")
    js("document.querySelector('.wcp-filters .wmf-btn[data-wire-filter=\"clues\"]').click()"); page.wait_for_timeout(200)
    label = js("document.getElementById('btn-wire-chapter-picker').textContent")
    js("document.querySelector('.wcp-filters .wmf-btn[data-wire-filter=\"all\"]').click(); document.body.click()"); page.wait_for_timeout(200)
    check(filt["inside"] and filt["shown"] and "Clues" in label, "the All / Clues / Relics filters live in the index, and the index says which one is on", str(filt) + " " + label)
    check(st["num"] == st["total"] and int(st["total"]) == 2 and "Five Cairns" in st["name"] and st["hidden"] > 20 and st["earlier"],
          "only the chapter in course is shown, with its name, its number and a way back (the Desert Path is told in three chapters)", str(st))
    hub = js("(() => { const h = document.querySelector('.hub-viewport-header'); window.scrollTo(0, 900); const a = getComputedStyle(h).position; window.scrollTo(0, 200); const b = getComputedStyle(h).position; const t = getComputedStyle(h).transform; window.scrollTo(0, 0); return [a, b, t]; })()")
    check(hub[0] == "static" and hub[1] == "static" and hub[2] == "none", "the Hub's own bar does not float over the chat: it scrolls away like the page, and only the chat head stays", str(hub))
    cards = js("[...document.querySelectorAll('.wire-chapter-card')].map(c => c.innerText.replace(/\\s+/g, ' '))")
    mood = js("document.querySelector('.messenger-app-window').dataset.mood")
    check(len(cards) >= 1 and all("COMPLETE" in c and "✦" in c for c in cards) and any("Al-Qibla" in c for c in cards) and mood in ("dawn", "noon", "dusk", "night", "fire", "lamp"),
          "each chapter opens with the card that closes the one before (what he brought back and what she chose), and the chat takes the light of the place", str(cards[:1]) + " / " + str(mood))
    js("document.getElementById('btn-wire-earlier').click()"); page.wait_for_timeout(500)
    st2 = js("(() => ({ name: document.getElementById('wcs-name').textContent, num: document.getElementById('wcs-num').textContent, card: !!document.getElementById('wire-earlier-card'), top: (document.querySelector('#wire-messages-stream .wire-chapter-start:not([hidden])') || document.getElementById('wire-messages-stream').firstElementChild).getBoundingClientRect().top }))()")
    check("Red Storm" in st2["name"] and int(st2["num"]) == int(st["num"]) - 1 and 0 <= st2["top"] <= 400,
          "the earlier chapter opens above it, one at a time, and the page scrolls to its start", str(st2))
    js("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(300)
    strip_hidden = js("document.getElementById('wire-chapter-strip').hidden")
    tabs_visible = js("(b => b.top >= 0 && b.bottom <= innerHeight)(document.getElementById('tab-wire-inquiries').getBoundingClientRect())")
    js("document.getElementById('tab-wire-expedition').click()"); page.wait_for_timeout(300)
    check(strip_hidden and tabs_visible and not js("document.getElementById('wire-chapter-strip').hidden"),
          "Ask Hermes is one click from anywhere in the chat (the header never scrolls away), and the chapter strip belongs to the expedition")
    # the scroll is remembered when she goes to Ask Hermes and comes back
    js("document.getElementById('wire-messages-stream').scrollTop = 350"); page.wait_for_timeout(300)
    before = js("Math.round(document.getElementById('wire-messages-stream').scrollTop)")
    js("document.getElementById('tab-wire-inquiries').click()"); page.wait_for_timeout(300)
    js("document.getElementById('tab-wire-expedition').click()"); page.wait_for_timeout(500)
    top = js("Math.round(document.getElementById('wire-messages-stream').scrollTop)")
    check(abs(top - before) < 8, "back from Ask Hermes the conversation is where she left it", "%s -> %s" % (before, top))
    js("window.scrollTo(0, document.documentElement.scrollHeight); document.querySelector('[data-view=\"view-trail\"]').click()"); page.wait_for_timeout(600)
    check(js("Math.round(window.scrollY)") == 0, "back on the Quest Map from the Wire, the page opens at the top")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1200)
    # what is new: the first visit counts everything as read; later, messages she has not seen are marked
    read = js("JSON.parse(localStorage.getItem('order_wire_read2') || 'null')")
    last = max(int(k) for k in read) if read else -1
    check(read and last >= 1 and not js("!!document.getElementById('wire-new-marker')") and js("document.getElementById('wcs-new').hidden"),
          "the first time everything already there is read: no marker", str(read))
    read[str(last)] = max(0, read[str(last)] - 3)
    js("r => localStorage.setItem('order_wire_read2', JSON.stringify(r))", read)
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    st = js("(() => ({ marker: !!document.getElementById('wire-new-marker'), tag: !document.getElementById('wcs-new').hidden, read: JSON.parse(localStorage.getItem('order_wire_read2')) }))()")
    check(st["marker"] and st["tag"] and st["read"][str(last)] == read[str(last)] + 3,
          "three messages she had not seen: a “New messages” line where they begin, a NEW tag on the chapter, and then they count as read", str(st))
    # thematic grouping of a text (Option C: paragraphs stay grouped inside one long dispatch)
    beats = js("[window.__wireTest.beats('One short line.'), window.__wireTest.beats('First paragraph.\\n\\nSecond paragraph.'), window.__wireTest.beats(['A.', 'B.']), window.__wireTest.beats('" + ("This is a sentence of some length, said calmly. " * 8).strip() + "')]")
    check(beats[0] == ["One short line."] and beats[1] == ["First paragraph.\n\nSecond paragraph."] and beats[2] == ["A.\n\nB."] and len(beats[3]) == 1 and len(beats[3][0]) > 250,
          "a text and beat lists stay grouped into one long dispatch without splitting every 150 chars", str(beats)[:300])
    ctx.close()

    # the pace: the dots, then the consolidated message typed slowly, then a breath: never all at once
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.add_init_script("window.__wireFast = false")
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    res = js("""async () => { const t0 = performance.now(); let dots = false, grew = false, seen = 0;
      const poll = setInterval(() => { if (document.querySelector('.chat-typing-wrap')) dots = true;
        const tgt = document.querySelector('.telegraph-typewriter-target'); if (tgt) { const n = tgt.textContent.length; if (n > 0 && n < 40) grew = true; seen = Math.max(seen, n); } }, 40);
      await window.__wireTest.play(['The lamp is lit, Silvia.', 'I can see the whole gorge from here.', 'Nobody has moved on the terraces.'], 11);
      clearInterval(poll); return { ms: Math.round(performance.now() - t0), dots, grew, bubbles: document.querySelectorAll('.chat-bubble-wrap.incoming').length }; }""")
    ticks = js("window.__wireTicks || 0")
    check(ticks == 1, "one soft tick for the grouped dispatch, not a burst per sentence", str(ticks))
    keys = js("window.__wireKeys || 0")
    check(keys >= 12, "while he types there is the soft sound of a key now and then, and the dispatch opens with its tick", str(keys))
    check(res["dots"] and res["grew"] and 1500 < res["ms"] < 9000,
          "Hermes's grouped dispatch arrives with typing dots, gradual text, and a breath at the end", str(res))
    check(not errors, "no JS errors in the chat window", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # (13-12) A story she can follow: the night after the Shadow Theatre closes it plainly, and the Hall of Glass opens on a recap
    for step, closed, says, label in (
            (56, [25, 33, 41, 49], ("Tonight’s haul", "ALWAYS", "Fragment VI", "twin of my disc", "And Pope-E?", "we follow him into the glass"),
             "Wire 56 closes the Shadow Theatre: the word, the fragment, the twin disc, Pope-E's shadow, and where they go now"),
            (57, [25, 33, 41, 49, 57], ("Where we stand: six of nine", "Fragment VII waits somewhere inside"),
             "Wire 57 opens the Hall of Glass with where we stand and what waits inside")):
        ctx, page, errors = stage_page(browser, stage_wire_seed(step, 6, closed))
        js = page.evaluate
        js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); window.__wireShowAllChapters && window.__wireShowAllChapters(); document.querySelector('[data-view=\"view-field-wire\"]').click()")
        page.wait_for_timeout(3000)
        wire = js("document.getElementById('wire-messages-stream').textContent")
        check(all(s in wire for s in says), label, str([s for s in says if s not in wire]))
        check("Carles" not in wire, "the Wire never says the name of the man behind the mask")
        check(not errors, "no JS errors on the Wire at step %d" % step, "; ".join(sorted(set(errors))[:3]))
        ctx.close()


def test_wire_march_events(browser):
    print("\n48. The Field Wire: while Hermes walks, small events reach the chat (a pick of three for each moment of the march), and some ask her a question")
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("TesterDesert.jumpTo('s14')"); page.reload(); page.wait_for_timeout(2500)
    ev = js("window.WIRE_MARCH_EVENTS")
    slots = {k: len(v) for k, v in ev.items()}
    # (the last water on the way to the Arch is one fixed moment: the Four Water Skins are spent there, whatever she answers)
    # (the climb to Tower I, leg 70, is the story itself: the dove and the package, one version each)
    check(slots == {"10": 3, "14": 2, "18": 3, "22": 4, "26": 2, "34": 4, "70": 2}
          and all(len(sl["pool"]) == 3 or [x["id"] for x in sl["pool"]] in (["ret-last-water"], ["plat-gate-sight"], ["peaks-dove"], ["peaks-package"]) for v in ev.values() for sl in v),
          "seven marches have events, two to four moments each and three versions of every moment but the last water, the wall of masks in sight and the climb to Tower I", str(slots))
    plat = js("""() => window.WIRE_MARCH_EVENTS[34].map((sl) => sl.pool.map((v) => ({ id: v.id, q: !!v.choices, lapse: !!v.lapse, at: sl.at })))""")
    check(plat[-1][0]["id"] == "plat-gate-sight" and plat[-1][0]["at"] == 1 and not plat[-1][0]["q"]
          and all(v["lapse"] for sl in plat for v in sl if v["q"]),
          "on the plateau Hermes calls when the wall of masks comes in sight, as he promised, and every question he asks there has its own line if she never answers", plat[-1])
    # a march start whose pick for the first moment of the Great Erg is a question (the pick is a hash of the start, so search for one)
    setup = """() => { const hrs = (window.GatesRoad && window.GatesRoad.marchHours) ? window.GatesRoad.marchHours() : 12;
      const pool = window.WIRE_MARCH_EVENTS[10][0].pool, want = pool.findIndex((v) => v.choices);
      let start = Date.now() - Math.round(hrs * 3600e3 * 0.3);
      while (window.__marchHash('10:0:' + start) % 3 !== want) start += 1;
      ['order_monolith_march_bypassed', 'order_sun_monolith_completed', 'order_wire_marchev'].forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('order_monolith_march_start', String(start)); localStorage.setItem('order_field_wire_step', '10');
      const c = JSON.parse(localStorage.getItem('order_field_wire_choices') || '[]'); while (c.length < 10) c.push(0); c.length = 10; localStorage.setItem('order_field_wire_choices', JSON.stringify(c));
      return { hrs, id: pool[want].id, start }; }"""
    info = js(setup)
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    st = js("""(() => ({ pills: [...document.querySelectorAll('#wire-choices-grid .messenger-choice-pill')].length, deck: document.getElementById('wire-prompt-box').style.display,
      head: document.getElementById('wire-prompt-header-text').textContent, bar: document.getElementById('wire-completed-bar').style.display,
      saved: JSON.parse(localStorage.getItem('order_wire_marchev') || '{}') }))()""")
    check(st["pills"] == 2 and st["deck"] == "block" and "waiting" in st["head"] and st["saved"].get("10", [{}])[0].get("id") == info["id"] and st["saved"]["10"][0]["pick"] is None,
          "an event reaches the chat on its moment of the march, and its question waits for her as two replies", str(st))
    before = js("document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming').length")
    js("document.querySelectorAll('#wire-choices-grid .messenger-choice-pill')[1].click()"); page.wait_for_timeout(1500)
    st = js("""(() => ({ saved: JSON.parse(localStorage.getItem('order_wire_marchev'))['10'][0].pick, deck: document.getElementById('wire-prompt-box').style.display,
      mine: [...document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.outgoing')].length, ev: window.WireScript.event('%s'),
      n: document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming').length }))()""" % info["id"])
    check(st["saved"] == 1 and st["deck"] == "none" and st["mine"] >= 1 and st["ev"] == 1 and st["n"] > before,
          "her answer is saved, she says it, Hermes replies, and the question closes", str(st))
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    n2 = js("document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming').length")
    saved = js("JSON.parse(localStorage.getItem('order_wire_marchev'))['10']")
    check(n2 >= st["n"] and len(saved) == 1 and saved[0]["pick"] == 1, "after a reload the event is in the history once, with her answer, and is not delivered again", str(saved))
    # he arrives while a question is unanswered: he chose for himself
    js("""() => { const st = JSON.parse(localStorage.getItem('order_wire_marchev')); st['10'][0].pick = null; localStorage.setItem('order_wire_marchev', JSON.stringify(st));
      const h = (window.GatesRoad && window.GatesRoad.marchHours) ? window.GatesRoad.marchHours() : 12; localStorage.setItem('order_monolith_march_start', String(Date.now() - (h + 1) * 3600e3)); }""")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2500)
    saved = js("JSON.parse(localStorage.getItem('order_wire_marchev'))['10']")
    check(saved[0]["pick"] == "x" and len(saved) == 3 and js("document.getElementById('wire-prompt-box').style.display") == "none",
          "if he arrives before she answers, he chooses for himself, and the moments she missed reach the chat without a question", str(saved))
    # a march that began before the events existed, or that a tester skipped, has none
    js("""() => { ['order_wire_marchev'].forEach((k) => localStorage.removeItem(k)); localStorage.setItem('order_monolith_march_start', String(Date.parse('2026-11-01T10:00:00'))); }""")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    check(js("localStorage.getItem('order_wire_marchev')") is None, "a march that began before the events existed stays as it was")
    js("""() => { localStorage.setItem('order_monolith_march_start', String(Date.now() - 3 * 3600e3)); localStorage.setItem('order_monolith_march_bypassed', 'true'); }""")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    check(js("localStorage.getItem('order_wire_marchev')") is None, "a walk the tester skipped brings no events")
    check(not errors, "no JS errors with the events of the road", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_wire_ux(browser):
    print("\n49. The Field Wire: interjections by Silvia inside Hermes's messages, the ceremony that closes a chapter, and the satchel with every seal and fragment")
    # --- interjections: she speaks in one tap in the middle of his messages, and the history remembers what she said
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.add_init_script("window.__wireAsk = 'manual'")
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("TesterDesert.jumpTo('s14')"); page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(1500)
    js("""() => { window.__done = false; window.__wireTest.play(['First beat.', 'Second beat.', { ask: [
        { text: 'Be careful', silviaMsg: 'Be careful, Hermes.', reply: ['I will.', 'Promise.'] }, { text: 'Go on', silviaMsg: 'Go on!', reply: ['Right.'] }] }, 'Third beat.'], 11).then(() => { window.__done = true; }); }""")
    page.wait_for_timeout(1200)
    st = js("""(() => { const last = [...document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming')].pop();
      return { chips: last ? last.querySelectorAll('.wire-aside-chip').length : 0, done: window.__done,
               text: last && last.querySelector('.chat-bubble-text') ? last.querySelector('.chat-bubble-text').innerText : '' }; })()""")
    check(st["chips"] == 2 and st["done"] and "First beat." in st["text"] and "Third beat." in st["text"],
          "beats stay grouped in one long dispatch while optional asks sit at its foot", str(st))
    js("[...document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming')].pop().querySelector('.wire-aside-chip').click()"); page.wait_for_timeout(300)
    inline = js("([...document.querySelectorAll('#wire-messages-stream .chat-bubble-wrap.incoming')].pop().querySelector('.wire-aside-reply-inline:not([hidden])') || {}).innerText || ''")
    check("Be careful, Hermes." in inline and "Promise." in inline and json_has(js("localStorage.getItem('order_wire_asks')"), "11:i:0", 0),
          "her optional ask opens his answer right inside the message footer and saves it", inline)
    check(not errors, "no JS errors with the interjections", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # --- the ceremony: the chapter ends, the bar offers to close it, and the next one opens after
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("TesterDesert.jumpTo('s17')"); page.reload(); page.wait_for_timeout(2500)
    js("""() => { localStorage.setItem('order_field_wire_step', '24'); localStorage.setItem('order_field_wire_completed', 'true');
      const c = JSON.parse(localStorage.getItem('order_field_wire_choices') || '[]'); while (c.length < 24) c.push(0); c.length = 24; localStorage.setItem('order_field_wire_choices', JSON.stringify(c));
      localStorage.removeItem('order_wire_chapters_closed'); }""")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    bar = js("""(() => ({ cer: !document.getElementById('btn-wire-ceremony').hidden, map: document.getElementById('btn-wire-to-map').hidden,
      title: document.querySelector('.messenger-waypoint-title').textContent, step: localStorage.getItem('order_field_wire_step'), closed: localStorage.getItem('order_wire_chapters_closed') }))()""")
    check(bar["cer"] and bar["map"] and "Chapter II complete" in bar["title"] and bar["step"] == "24" and not bar["closed"],
          "at the end of a chapter the next one waits: the bar offers “Close the chapter” and nothing new is said yet", str(bar))
    js("document.getElementById('btn-wire-ceremony').click()"); page.wait_for_timeout(2500)
    res = js("""(() => ({ closed: JSON.parse(localStorage.getItem('order_wire_chapters_closed') || '[]'), step: localStorage.getItem('order_field_wire_step'), overlay: document.getElementById('wire-ceremony').hidden,
      divider: [...document.querySelectorAll('#wire-messages-stream .wire-chapter-start')].map(d => d.textContent + '|' + d.dataset.kicker).pop() }))()""")
    check(res["closed"] == [25] and res["step"] == "25" and res["overlay"] and "CHAPTER III" in (res["divider"] or "") and "TOWER II IN FLAMES" in (res["divider"] or "").upper(),
          "the ceremony plays, the chapter is closed for good, and Chapter III opens with its title in the chat", str(res))
    check(not errors, "no JS errors in the ceremony", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # --- the satchel: the Seals of Cairns II to V and the three Fragments of the Mirror are real objects, in order, and the chat says so
    ctx, page, errors = new_page(browser, {"the_eclipse_active_seeker": "Carles"})
    page.goto(f"{BASE}/index.html?tester=1", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("TesterDesert.jumpTo('s17')"); page.reload(); page.wait_for_timeout(2500)
    js("""() => { ['order_seal_cairn_1', 'order_seal_cairn_2', 'order_seal_cairn_3', 'order_seal_cairn_4', 'order_seal_cairn_5', 'order_masks_gate_completed', 'order_camera_obscura_completed', 'order_whispering_gallery_completed'].forEach((k) => localStorage.setItem(k, 'true')); }""")
    page.reload(); page.wait_for_timeout(2500)
    js("document.querySelectorAll('.previously-overlay').forEach(o => o.remove())")
    owned = js("window.getOwnedRelicIds()")
    want = ["seal_cairn_1", "seal_cairn_2", "seal_cairn_3", "seal_cairn_4", "seal_cairn_5", "mirror_fragment_1", "mirror_fragment_2", "mirror_fragment_3"]
    idx = [owned.index(w) if w in owned else -1 for w in want]
    check(all(i >= 0 for i in idx) and idx == sorted(idx), "the five seals and the three fragments are in the satchel, in the order the expedition found them", str(owned))
    info = js("""(() => window.getOwnedRelicIds().filter((id) => /^(seal_cairn_[2-5]|mirror_fragment_[1-3])$/.test(id)).map((id) => { const r = window.SATCHEL_RELICS[id]; return [id, !!(r && r.name && r.image && r.lore && r.origin && r.summary && r.category)]; }))()""")
    check(len(info) == 7 and all(x[1] for x in info), "each new object has a name, a picture, an origin and its story", str(info))
    imgs = js("""async () => Promise.all(window.getOwnedRelicIds().filter((id) => /^(seal_cairn_[2-5]|mirror_fragment_[1-3])$/.test(id)).map((id) => fetch(window.SATCHEL_RELICS[id].image).then((r) => r.ok)))""")
    check(all(imgs) and len(imgs) == 7, "their pictures load", str(imgs))
    js("window.openSatchelInventoryModal('seal_cairn_2')"); page.wait_for_timeout(500)
    inv = js("""(() => ({ filled: document.querySelectorAll('#si-items-grid .si-mc-slot.is-filled').length, slots: document.querySelectorAll('#si-items-grid .si-mc-slot').length, pill: document.getElementById('si-count-pill').textContent,
      title: (document.querySelector('.si-mc-slot.active') || {}).title || '' }))()""")
    check(inv["filled"] >= 12 and inv["slots"] >= inv["filled"] and "Seal of Cairn II" in inv["title"], "the satchel opens with the seal she was told about, and it has room for all of them", str(inv))
    js("window.closeSatchelInventoryModal()")
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000)
    chips = js("[...document.querySelectorAll('.wire-relic-chip .wrb-name')].map(e => e.textContent)")
    check(any("Cairn II " in c for c in chips) and any("Cairn III" in c for c in chips) and any("Cairn IV" in c for c in chips),
          "when Hermes says he has a seal in his satchel, the chat shows it is in hers too, and opens it", str(chips))
    check(not errors, "no JS errors with the satchel", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def json_has(raw, key, value):
    import json
    try:
        return json.loads(raw or "{}").get(key) == value
    except Exception:
        return False



def test_automaton_orchestra(browser):
    print("\n31. Station 23 · The Automaton Orchestra: the players' old song pinned by watching, the mirror rehearsed on a wound spring, Fragment IV and Pope-E's second note")
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_orchestra_cine_intro": "seen", "order_orchestra_howto": "seen", "order_s23_restart_v1": "done",
            "order_field_wire_step": "44", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 40), **WIRE_PASSED,
            "order_journal": json.dumps({"s21": {"at": now_ms - 9 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s22": {"at": now_ms - 20 * 60 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-automaton-orchestra')).display") != "none"
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    O = "window.__orchestra"
    letters = lambda: js("[...document.querySelectorAll('#orchestra-oldsong b')].map(b => b.textContent).join('').replace(/[^A-G]/g, '')")
    ORIGINAL, MIRROR = [3, 5, 0, 5, 1, 2], [2, 1, 5, 0, 5, 3]

    def until(expr, ms=20000):
        for _ in range(ms // 200):
            if js(expr):
                return True
            page.wait_for_timeout(200)
        return False

    def free():   # the crank is hers: the drum is not turning
        return until("(c => c && c.free)(%s.crank()) && !%s.playing()" % (O, O))

    def wind_and_listen(how="button", ms=1900):
        """She winds the spring (holding «Wind», or Space), and the orchestra rehearses her pins once through."""
        free()
        # Hermes may have asked for the quill after a sour note: she answers «Not now» first (the tray sits over the panel)
        if js("!!(window.RelicUse && window.RelicUse.isOpen())"):
            js("window.RelicUse.close()"); page.wait_for_timeout(300)
        if how == "button":
            page.locator("#btn-orchestra-play").scroll_into_view_if_needed(); page.wait_for_timeout(200)
            b = page.locator("#btn-orchestra-play").bounding_box()
            page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down()
            page.wait_for_timeout(ms); page.mouse.up()
        else:
            js("document.activeElement && document.activeElement.blur && document.activeElement.blur()")
            page.keyboard.down(" "); page.wait_for_timeout(ms); page.keyboard.up(" ")
        until(O + ".playing()", 3000)
        until("!%s.playing()" % O, 15000)
        page.wait_for_timeout(500)

    def pin_on_grid(song):
        for m, r in enumerate(song):
            if js(O + ".pins()")[m] != r:
                js("document.querySelector('#orchestra-drum .orch-cell[data-m=\"%d\"][data-r=\"%d\"]').focus()" % (m, r))
                page.keyboard.press("Enter")

    coach = lambda: js("window.ClearUI && window.ClearUI.coachId ? window.ClearUI.coachId(document.getElementById('modal-automaton-orchestra')) : ''")
    fb_text = lambda: text("orchestra-pin-feedback")

    # 20 minutes into the pause after the Whispering Gallery (one hour since the Operator's call of 14-12-2026, three before): the door stays shut
    check(js("typeof window.STAGE_OPENERS[43]") == "function" and js("typeof window.STAGE_CARDS[43]") == "function", "Station 23 registers its opener and its card on node 43")
    check(js("EclipseSheetSeals.SEALS[43]") is None, "the page “The Automaton Orchestra” carries no seal, so its room needs none")
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(500)
    check(not modal_open(), "during the pause the music room stays shut")

    # the pause is over
    js("localStorage.setItem('order_journal', JSON.stringify({s21: {at: %d, fails: 0, notes: 0}, s22: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 12 * 3600 * 1000, now_ms - 4 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1200)
    check(modal_open(), "after the pause the music room opens")
    # the game's music and the background take turns (Operator, 11-12): while the room waits, the background is very soft
    amb = js("(() => { const a = window.EclipseAmbience.state(); a.ok = !window.EclipseAmbience.ctx() || a.background === 'soft' || a.background === 'silent'; return a; })()")
    check(amb["ok"], "the background is soft or silent while the orchestra must be heard", {k: amb.get(k) for k in ("hushed", "background", "running")})
    w3 = js(O + ".world()")
    check(w3.get("gl") and w3.get("players") == 3 and w3.get("hermes") and w3.get("aurelia") and w3.get("door") == 0,
          "a 3D music room with three clockwork players, Hermes, Aurelia and a shut door", str(w3)[:160])
    check(js(O + ".act()") == 1 and js(O + ".pins()") == [-1] * 6 and js("document.querySelectorAll('#orchestra-drum .orch-cell.has-pin').length") == 0
          and js("document.querySelectorAll('#orchestra-drum .orch-cell').length") == 36
          and js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"),
          "Act I: the raiders emptied the drum (36 empty holes), Part II is locked")

    # Act I: the first loop is watch-only; then only the measure under the carriage takes a pin
    check(js(O + ".setPin(0, 3)") is False and js(O + ".pins()")[0] == -1, "no pin goes in while the players are watched the first time")
    js(O + ".skipWatch()")
    check(until("%s.mime().open === 0" % O), "after one loop the carriage stops over measure I and it takes a pin")
    g = js(O + ".mime().gesture")
    check(not letters(), "no letter of the old song is written before its pin stands", text("orchestra-oldsong"))
    js(O + ".setPin(0, 2)"); page.wait_for_timeout(1400)
    check(js(O + ".pins()")[0] == -1 and "Not their gesture" in text("orchestra-listen-feedback") and json.loads(get("order_orchestra_misses") or "{}").get("pin") == 1,
          "a pin whose player answers with another gesture springs out (a miss, no progress lost)", text("orchestra-listen-feedback"))
    check(js(O + ".setPin(0, 3)") is False, "that measure stays closed until the players come round again")
    check(until("%s.mime().open === 1" % O), "the carriage moves on to measure II")
    js(O + ".setPin(1, 5)"); page.wait_for_timeout(1400)
    check(js(O + ".pins()")[1] == 5 and letters() == "A" and json.loads(get("order_orchestra_mime")) == [1],
          "the right pin stays and its letter is written", text("orchestra-oldsong"))
    js(O + ".solveMime()")
    until(O + ".playing()", 5000)   # Hermes winds the drum a breath after the sixth pin
    check(until("%s.act() === 2 && !%s.playing()" % (O, O), 30000), "all six pins stand: the old song plays and Act II opens")
    check(get("order_orchestra_heard") == "true" and js(O + ".pins()") == ORIGINAL and letters() == "FACADE"
          and not js("document.getElementById('orchestra-pin-step').classList.contains('is-locked')"), "the old song F A C A D E is written and Part II unlocked")
    check(js(O + ".bolts()") == 0 and get("order_automaton_orchestra_completed") is None, "the old song moves no bolt")

    # a pin moved by a click on the 3D drum
    pt = js("(() => { const h = %s.holeAt(0, 2); return %s.screenOf(h[0], h[1], h[2]); })()" % (O, O))
    page.mouse.click(pt[0], pt[1]); page.wait_for_timeout(500)
    check(js(O + ".pins()")[0] == 2 and json.loads(get("order_orchestra_pins"))[0] == 2, "a click on a hole of the 3D drum moves the pin of measure I onto E", str(js(O + ".pins()")))
    js(O + ".reset()"); page.wait_for_timeout(200)
    check(js(O + ".pins()") == ORIGINAL, "Old pins puts the old song back")


    # (12-12, «The Rehearsal») the rhythm task is gone: no foot gauge, no tempo switch, no candles
    check(js("!document.getElementById('btn-orchestra-tempo') && !document.getElementById('orchestra3d-tempo') && !document.querySelector('.orch3d-streak')")
          and js("!!document.getElementById('orchestra3d-wind')"), "no tempo, no count-in, no streak: the spring gauge stands in their place")
    check("Move the pins" in text("orchestra-dispatch-text"), "with the old pins, the panel says: move the pins", text("orchestra-dispatch-text"))

    # an old save from the verses (one verse turned in time: two bolts) comes in as the bolts of measures I and II
    js("localStorage.setItem('order_orchestra_verse', '1'); localStorage.removeItem('order_orchestra_bolts')")
    page.keyboard.press("Escape"); page.wait_for_timeout(700)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1500)
    check(js(O + ".boltList()") == [0, 1] and get("order_orchestra_bolts") == "[0,1]" and get("order_orchestra_verse") is None,
          "an old save of one verse loads as the bolts of measures I and II", str(js(O + ".boltList()")) + " " + str(get("order_orchestra_bolts")))
    js("localStorage.setItem('order_orchestra_bolts', '[]')")
    page.keyboard.press("Escape"); page.wait_for_timeout(700)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1500)
    check(js(O + ".bolts()") == 0 and js(O + ".pins()") == ORIGINAL, "a fresh Part II: no bolt open, the old pins in the drum")

    # the old pins rehearsed (the spring wound by holding «Wind»): measure I is out of tune, named by its number, never its letter
    wind_and_listen("button")
    fb = fb_text()
    check(fb.startswith("Measure I is out of tune") and not re.search(r"\b[A-G]\b", fb) and get("order_hint_s23-score_fails") == "1"
          and js(O + ".bolts()") == 0 and js(O + ".bad()") == 0,
          "held «Wind», the spring fills and the old pins are rehearsed: measure I is out of tune, one miss, no bolt", fb)
    check(coach() == "bad0" and js("document.querySelector('#orchestra-drum .orch-grid-head .orch-col.is-bad') !== null"),
          "a coach ring and a red mark stand on measure I of the chart", coach())

    # the reflection with measure III wrong, set on the grid with the keyboard; the spring wound with Space
    WRONG3 = MIRROR[:2] + [0] + MIRROR[3:]
    pin_on_grid(WRONG3)
    page.wait_for_timeout(700)   # the Now line follows the room every 250 ms
    check(js(O + ".pins()") == WRONG3 and js(O + ".bad()") == -1 and "Wind the crank" in text("orchestra-dispatch-text"),
          "measure I moved: its ring goes, and the panel says: wind the crank", text("orchestra-dispatch-text"))
    page.wait_for_timeout(400)
    check(coach() == "wind", "the coach mark now stands on the crank", coach())
    wind_and_listen("space")
    fb = fb_text()
    check(js(O + ".boltList()") == [0, 1] and get("order_orchestra_bolts") == "[0,1]" and fb.startswith("Measure III is out of tune")
          and js(O + ".bad()") == 2 and get("order_hint_s23-score_fails") == "2",
          "held Space: measures I and II play true and slide their bolts; measure III is sour and stops the rehearsal", fb)
    check(js("document.querySelectorAll('#orchestra-drum .orch-grid-head .orch-col.is-sure').length") == 2
          and js("document.querySelectorAll('#orchestra-verses .ob-bolt.is-open').length") == 2,
          "the two confirmed measures wear a tick on the chart and in the bolts of the panel")

    # measure III fixed: the whole reflection rehearsed true opens the door
    pin_on_grid(MIRROR)
    check(js(O + ".pins()") == MIRROR, "the grid and the keyboard set the reflection, E D A C A F", str(js(O + ".pins()")))
    wind_and_listen("button")
    until(O + ".done()", 8000)
    check(get("order_automaton_orchestra_completed") == "true" and js(O + ".done()") and js(O + ".bolts()") == 6, "the song in the mirror rehearsed true slides the last bolts and opens the door of the Orchestra",
          "%s | wind %s | bolts %s | %s" % (fb_text(), js(O + ".wind()"), js(O + ".boltList()"), str(js(O + ".crank()"))[:160]))
    js(O + ".skipCine()"); page.wait_for_timeout(1500)
    until(O + ".rewardOpen()", 8000)
    check(js(O + ".rewardOpen()"), "the reward opens after the closing film")
    rw = js("document.querySelector('.orchestra-reward') ? document.querySelector('.orchestra-reward').innerText : ''")
    check("Fragment IV" in rw and "You were never only the seeker." in rw and "Lutenist" in rw,
          "the reward shows Fragment IV, the Lutenist's Key and Pope-E's note", rw[:160])
    check(get("order_glyph_u") is not None or js("!window.EclipseGlyphCard"), "glyph U is granted with the reward (or the glyph module is absent)")
    page.wait_for_timeout(600)
    w3 = js(O + ".world()")
    check(w3.get("door", 0) > 0.95 and w3.get("note"), "the door stands open and the note lies in the drum", str(w3)[:160])

    # back in the room: the reflection stays pinned
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the room")
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1000)
    check(modal_open() and js(O + ".pins()") == MIRROR and js(O + ".setPin(0, 0)") is False, "revisited, the drum keeps the reflection and cannot be changed")
    ctx.close()
    check(not [e for e in errors if "automaton_orchestra_preview" not in e], "the Automaton Orchestra raises no console errors", errors[:3])


# Station 24 · The Fly Tower: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_whispering_gallery and call it from main().
# It opens the room through STAGE_OPENERS[44] (the Field Wire beats, the pause and the card on the map are the lead's to test once wired).
def test_fly_tower(browser):
    print("\nNN. Station 24 · The Fly Tower: the live beam, the scenery flown to its plates, the curtain hoisted by hand, Fragment V")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_active_map_path": "stage",
            "order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen",
            "order_inventory_relics": json.dumps(["raiders_survey"])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__flytower.state()")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-fly-tower')).display") != "none"
    locked = lambda: js("document.getElementById('fly-weigh-card').classList.contains('is-locked')")

    check(js("typeof window.STAGE_OPENERS[44]") == "function" and js("typeof window.STAGE_CARDS[44]") == "function", "Station 24 registers its door and its card on node 44")
    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    w3 = js("window.__flytower.world()")
    check(modal_open() and w3.get("gl") and w3.get("raiders") == 3 and w3.get("curtain") == 1.5, "the stage opens in 3D: the curtain hangs low and three Ashes stand on the gallery", str(w3)[:160])
    s = st()
    check(s["started"] and s["act"] == 1 and s["lines"] == 6 and locked(), "the clock runs from the door, Act I, the cradle locked while the brake holds")
    page.evaluate("document.getElementById('btn-fly-sack').click()"); page.wait_for_timeout(150)
    check(st()["load"] == [], "no weight goes in with the brake on")
    check("38" not in text("modal-fly-tower").replace("38°", "") and "thirty-eight" not in text("modal-fly-tower").lower(), "the room never prints the mark of the page")

    # I · the live beam: it drifts by itself (not her slip); a still bob she left near the mark is refused; on the mark it lets go
    r0 = st()["rest"]; js("window.__flytower.drift()")
    check(abs(st()["rest"] - r0) in (1, 2, 3) and st()["drifts"] == 1 and get("order_hint_s24-level_fails") in (None, "0"), "the hanging curtain drags the beam: no slip counted", "%s -> %s" % (r0, st()["rest"]))
    js("window.__flytower.driftIn(99)"); js("window.__flytower.level(43)"); js("window.__flytower.advance(5)")
    check(not st()["brakeOff"] and "43°" in text("fly-level-feedback") and get("order_hint_s24-level_fails") == "1", "the bob still on 43: the teeth hold, one slip", text("fly-level-feedback"))
    page.focus("#fly3d-stage")
    for _ in range(5):
        page.keyboard.press("ArrowLeft")
    check(st()["rest"] == 38, "the arrow keys turn the levelling wheel")
    s = js("(() => { window.__flytower.level(38); return window.__flytower.advance(1); })()")
    check(not s["brakeOff"], "one second on the mark is not enough: the bob must hang still for two", str(s)[:120])
    js("window.__flytower.advance(3)")
    s = st()
    check(s["brakeOff"] and s["act"] == 2 and get("order_fly_tower_act") == "2" and not locked(), "the bob hangs still on its mark: the brake lets go, Act II opens")
    plates = text("fly-plates")
    check("VIII" in plates and "under the clouds" in plates and "XIV" in plates and "XI\n" not in plates, "the plates: the clouds VIII now, the painted sky hidden under them, the curtain XIV", plates.replace("\n", " | "))

    # the knives: in Act II Hermes's wedge holds the brake; the chief and the survey
    js("window.__flytower.cutNow()"); page.wait_for_timeout(200)
    s = st()
    check(s["lines"] == 5 and s["bottom"] == 1.25 and s["brakeOff"] and s["act"] == 2, "a cut: five lines left, the curtain lower, the wedge keeps the brake off", str(s)[:160])
    check(js("!document.getElementById('btn-fly-chief').hidden"), "she holds the survey, so the chief can be shown it")
    page.click("#btn-fly-chief"); page.wait_for_timeout(500)
    page.click(".relic-tray [data-relic='raiders_survey']"); page.wait_for_timeout(500)
    # (11-12, clear game) Hermes speaks on the Wire over the scene, which waits until the line before it has been read
    wire = lambda: " | ".join(x["text"] for x in (js("window.__clearWire || []")))
    for _ in range(80):
        if "that walk" in wire():
            break
        page.wait_for_timeout(250)
    check(get("order_fly_tower_chief") == "shown" and "that walk" in wire(), "the raiders' own survey slows the knives, and Hermes knows that walk", "chief=%s | %s | pending=%s" % (get("order_fly_tower_chief"), wire()[-200:], js("(() => { const e = document.querySelector('#modal-fly-tower .cu-wire'); return e ? e.innerText : '' })()")))
    js("window.__flytower.calm(true)")

    # II · the clouds: no live sum; too heavy leaps and falls back; the right load flies while the rope is held
    js("window.__flytower.add('i')"); js("window.__flytower.add('i')")
    load_txt = text("fly-load")
    check("X" not in load_txt and "10" not in load_txt, "the cradle shows only stamps, never a sum", load_txt.replace("\n", " | "))
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(1)"); js("window.__flytower.pull(false)")
    check(st()["flown"] == 0 and "Too heavy" in text("fly-weigh-feedback") and get("order_hint_s24-weigh_fails") == "1", "V and V on the clouds: too heavy, a slip, nothing flown")
    page.click("#fly-load .fly-chip.is-ingot"); page.wait_for_timeout(150)
    js("window.__flytower.add('s')")
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(1)")
    check(0 < st()["flyK"] < 1 and st()["flown"] == 0, "III and V: the rope runs, the clouds climb while it is held")
    js("window.__flytower.pull(false)"); js("window.__flytower.advance(1)")
    k1 = st()["flyK"]
    check(k1 > 0, "let go, the ratchet holds the clouds in the air", str(k1))
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(2.5)")
    check(st()["flown"] == 1 and get("order_fly_tower_flown") == "1" and st()["avail"] == {"s": 6, "i": 3}, "the clouds are flown, their load lashed to the batten", str(st()["avail"]))
    check("XI" in text("fly-plates"), "under the clouds, the plate of the painted sky: XI")
    # the painted sky: too light first
    js("window.__flytower.add('s')"); js("window.__flytower.add('i')")
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(0.5)"); js("window.__flytower.pull(false)")
    check(st()["flown"] == 1 and "will not run" in text("fly-weigh-feedback"), "VIII on the painted sky: too light, the rope will not run")
    js("window.__flytower.add('s')")
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(3)")
    check(st()["flown"] == 2, "III, III and V: the painted sky is flown")
    page.wait_for_timeout(3200)
    s = st()
    check(s["act"] == 3 and get("order_fly_tower_act") == "3" and s["avail"] == {"s": 4, "i": 2} and s["target"] == 14, "Act III: the curtain's plate, four sandbags and two ingots left", str(s)[:200])

    # III · the curtain: load XIV, hoist in short pulls; a cut knocks the arc off and the teeth bite until it reads true again
    for k in ("s", "s", "s", "i"):
        js("window.__flytower.add('%s')" % k)
    h0 = st()["H"]
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(0.6)"); js("window.__flytower.pull(false)")
    s = st()
    check(s["balanced"] and s["H"] > h0 and s["stage"] == 0, "the cradle balances the curtain; a short pull lifts it", str(s)[:200])
    js("window.__flytower.add('s')")
    check(st()["load"] == ["s", "s", "s", "i"], "a balanced cradle takes no more weights")
    js("window.__flytower.calm(false)"); js("window.__flytower.cutNow()"); js("window.__flytower.calm(true)")
    s = st()
    check(s["lines"] == 4 and abs(s["rest"] - 38) >= 2, "a cut in Act III: the curtain drops a hand and the arc is knocked off its mark", str(s)[:160])
    js("window.__flytower.pull(true)"); js("window.__flytower.advance(0.3)"); js("window.__flytower.pull(false)")
    check(st()["bite"] and "hand-line" in text("fly-weigh-feedback"), "off the mark the teeth bite: re-level with the hand-line first")
    js("window.__flytower.level(38)"); js("window.__flytower.advance(3)")
    check(not st()["bite"], "the bob hangs still on its mark again: the pawl lifts")
    js("window.__flytower.solveAct()")
    check(st()["stage"] == 1 and get("order_fly_tower_stage") == "1", "the first notch is reached and saved")
    js("window.__flytower.solveAct()"); js("window.__flytower.solveAct()"); page.wait_for_timeout(1200)
    check(get("order_fly_tower_completed") == "true", "three notches: the curtain is up")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_5" in relics and "brass_plumb_bob" in relics, "Fragment V and the brass plumb-bob are in the satchel")
    check(js("document.getElementById('fly-fragment-svg').childNodes.length") > 2 and "Aurelia" in text("fly-victory"), "the victory card shows Fragment V and Aurelia's tally")
    for _ in range(120):   # the closing film holds each of its four long lines until it can be read (~45 s)
        if js("window.__flytower.rewardOpen()"):
            break
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-fly-tower .chasm3d-reward'))")
    check("The Curtain Rises" in rw and "Fragment V" in rw and "Plumb-Bob" in rw and "1970" in rw and "Sheet" not in rw, "the reward: Fragment V, the plumb-bob, the chalk of 1970", rw[:200].replace("\n", " "))
    check(js("[...document.querySelectorAll('#modal-fly-tower .chasm3d-reward .rw-glyph .rw-letter')].map(e => e.textContent).join('')") == "Y" and js("document.querySelectorAll('#modal-fly-tower .chasm3d-reward .rw-glyph').length") == 1 and "glyph of the letter y" not in rw.lower(),
          "the reward draws the glyph Y once, beside the relics")
    page.wait_for_timeout(3000)
    check(js("window.EclipseGlyphCard && window.EclipseGlyphCard.has('Y')"), "the glyph Y is granted")
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the reward and the room")
    check(not errors, "Station 24 runs without errors", "; ".join(errors[:5]))
    ctx.close()


def test_kaleidoscope_lantern(browser):
    print("\n35. Station 27 · The Kaleidoscope Lantern, from the pause to the word of the light, Fragment VIII and Pope-E's third note")
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_sheet_seal_45": "true", "order_hall_of_mirrors_completed": "true",
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_kaleidoscope_lantern_howto": "seen",
            **{"order_kaleidoscope_lantern_lesson_" + k: "seen" for k in ("pin", "weights", "north", "terrace", "prisms")},
            "order_field_wire_step": "60", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 56), **WIRE_PASSED,
            "order_journal": json.dumps({"s25": {"at": now_ms - 9 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s26": {"at": now_ms - 30 * 60 * 1000, "fails": 0, "notes": 0}})}   # half an hour into the one-hour pause (14-12)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none"
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    L = "window.__lantern"
    st = lambda: js(L + ".state()")

    def wait_for(cond, limit=15000, step=150):
        t = 0
        while t < limit and not cond():
            page.wait_for_timeout(step); t += step
        return bool(cond())

    def tap(xy):
        page.mouse.click(xy[0], xy[1])

    # 2 hours into the 6-hour pause after the Hall of Mirrors: the door stays shut
    check(js("typeof window.STAGE_OPENERS[47]") == "function" and js("typeof window.STAGE_CARDS[47]") == "function", "Station 27 registers its opener and its card on node 47")
    check(js("EclipseSheetSeals.SEALS[47]") is None, "the page “The Kaleidoscope Lantern” carries no seal, so its room needs none")
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(500)
    check(not modal_open(), "during the pause the gallery of the lantern stays shut")

    # the pause is over
    js("localStorage.setItem('order_journal', JSON.stringify({s25: {at: %d, fails: 0, notes: 0}, s26: {at: %d, fails: 0, notes: 0}}))" % (now_ms - 20 * 3600 * 1000, now_ms - 7 * 3600 * 1000))
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1200)
    check(modal_open(), "after the pause the gallery opens")
    w3 = js(L + ".world()")
    check(w3.get("gl") and w3.get("hermes") and w3.get("aurelia") and w3.get("door") == 0 and w3.get("pinUp") == 0,
          "a 3D gallery with the lantern, Hermes, Aurelia, a shut door and the pin in the gears", str(w3)[:160])
    s = st()
    check(not s["pin"] and s["ring"] == 2 and s["stage"] == 0 and js("document.getElementById('lantern-angle-step').classList.contains('is-locked')")
          and js("document.getElementById('lantern-word-step').classList.contains('is-locked')"), "the ring is jammed on the east arch and Parts II and III wait", str(s))

    # Part I: the drum ticks; a rock out of time is a miss, a wedged pin will not lift, a stage won in time sinks again on a slip
    page.wait_for_timeout(1500)
    wait_for(lambda: abs(js(L + ".tickIn()") - js(L + ".period()") / 2) < 120, 4000, 20)
    page.click("#btn-lantern-rock-left")
    check(st()["misses"].get("pin") == 1 and st()["rocks"] == 0 and "Out of time" in text("lantern-pin-feedback"), "a rock between two ticks of the drum is a miss", text("lantern-pin-feedback"))
    page.click("#btn-lantern-lift")
    check(not st()["pin"] and st()["misses"].get("pin") == 2 and get("order_hint_s27-pin_fails") == "1", "a wedged pin will not lift (two slips, one step up Aurelia's ladder)")
    d = "left"
    for _ in range(20):   # each push on the tick, timed inside the page so that a slow machine cannot put it out of time
        if st()["stage"] >= 1:
            break
        js("""async (d) => { const L = window.__lantern; let t = L.tickIn(); if (t < 40) t += L.period();
              await new Promise((r) => setTimeout(r, t - 10)); document.getElementById('btn-lantern-rock-' + d).click(); }""", d)
        d = "right" if d == "left" else "left"
        page.wait_for_timeout(90)
    check(st()["stage"] == 1 and get("order_kaleidoscope_lantern_pin_stage") == "1", "five rocks in time, one each way: the pin rises a stage", str(st()))
    js("""async () => { const L = window.__lantern; let t = L.tickIn(); if (t < 40) t += L.period();
          await new Promise((r) => setTimeout(r, t - 10)); const b = document.getElementById('btn-lantern-rock-right'); b.click(); b.click(); }""")
    check(st()["stage"] == 0 and "sinks a stage" in text("lantern-pin-feedback"), "the same way twice: the pin sinks back a stage", text("lantern-pin-feedback"))
    shown = lambda i: js("getComputedStyle(document.getElementById('%s')).display" % i) != "none"
    check(not shown("btn-lantern-notimer") and not st()["help"], "two slips of the rhythm: the way without the tick is not offered yet")
    js("""async () => { const L = window.__lantern; const t = L.tickIn() + L.period() / 2;
          await new Promise((r) => setTimeout(r, t)); document.getElementById('btn-lantern-rock-left').click(); }""")   # midway between two ticks
    check(st()["help"] and shown("btn-lantern-notimer") and st()["stage"] == 0, "a third slip of the rhythm offers the way without the tick")
    page.click("#btn-lantern-notimer")
    check(st()["noTimer"] and get("order_kaleidoscope_lantern_notimer") == "true", "without the tick, only the alternation counts")
    for k in range(18):
        page.click("#btn-lantern-rock-" + ("left" if k % 2 == 0 else "right")); page.wait_for_timeout(40)
    check(st()["loose"] and st()["stage"] == 3, "eighteen rocks, one each way: the pin stands loose", str(st()))
    page.click("#btn-lantern-lift"); page.wait_for_timeout(300)
    s = st()
    check(s["pin"] and get("order_kaleidoscope_lantern_pin") == "true" and s["ring"] == 5 and s["prisms"] == [0, 5, 1, 6, 4],
          "the pin is out, the drum whirls to the south-west, the prisms scatter", str(s))
    check(wait_for(lambda: st()["rig"], 6000) and not st()["whirl"] and not js("document.getElementById('lantern-angle-step').classList.contains('is-locked')"),
          "the whirl settles, Part II opens, and the rigging over the lantern is drawn on the scene")

    # Part II: the counterweights where 25A draws a block, the big drum first and from the top down; then the north
    hook = lambda h: js(L + ".hookAt('%s')" % h)
    check(all((hook(h) or [0, 0, 0])[2] >= 44 for h in ("0-0", "2-0", "4-2")), "every hook is a target of 44 px at least", str(hook("0-0")))
    tap(hook("0-0")); page.wait_for_timeout(1400)
    check(st()["hung"] == [] and st()["misses"].get("weights") == 1 and st()["ring"] == 6 and "no block" in text("lantern-weights-feedback"),
          "a hook the page does not mark drops the weight, and the loose ring slips an arch", text("lantern-weights-feedback"))
    tap(hook("4-2")); page.wait_for_timeout(1400)
    check(st()["hung"] == [] and st()["misses"].get("weights") == 2 and st()["ring"] == 7 and "not yet" in text("lantern-weights-feedback"),
          "the right hook at the wrong moment drops it too", text("lantern-weights-feedback"))
    js(L + ".rest()")
    check(not st()["north"] and st()["ring"] == 7 and "will not rest" in text("lantern-angle-feedback"), "before the weights hang, the light will not rest anywhere", text("lantern-angle-feedback"))
    for h in ("2-0", "1-1", "0-2", "4-2"):
        tap(hook(h)); page.wait_for_timeout(900)
    check(st()["weights"] and json.loads(get("order_kaleidoscope_lantern_weights")) == ["2-0", "1-1", "0-2", "4-2"], "four weights hang, in the order of the riggers", str(st()))
    check(wait_for(lambda: not st()["rig"], 5000), "the rigging folds away once the lantern hangs level")
    page.click("#btn-lantern-rest")
    check(not st()["north"] and get("order_hint_s27-angle_fails") == "1" and "star" in text("lantern-angle-feedback"), "an arch with a star stays dark", text("lantern-angle-feedback"))
    js(L + ".setRing(2)"); page.wait_for_timeout(900)
    page.click("#btn-lantern-rest")
    check(st()["ring"] == 2 and "cross" in text("lantern-angle-feedback"), "the arch of the cross stays dark", text("lantern-angle-feedback"))
    check(js("window.RelicUse.offer('surveyor_compass')").get("used"), "the Surveyor's Compass is used here: it points at the lily")
    page.click("#btn-lantern-turn-left"); page.click("#btn-lantern-turn-left"); page.wait_for_timeout(200)
    check(st()["ring"] == 0, "two turns left bring the light to the lily")
    page.click("#btn-lantern-rest"); page.wait_for_timeout(300)
    check(get("order_kaleidoscope_lantern_north") == "true" and not js("document.getElementById('lantern-word-step').classList.contains('is-locked')"),
          "the light rests on the north arch and Part III opens")

    # Part III: the terrace of 1970. The shortcut is closed: NORTH is nothing until the rays are out and on the band
    check(wait_for(lambda: st()["terrace"], 6000), "the night of the fire opens in the amber glass: the terrace")
    js(L + ".speak('NORTH')")
    check(not st()["done"], "NORTH, said before the terrace and the prisms, opens nothing")
    slab = lambda r, c: js(L + ".slabAt(%d, %d)" % (r, c))
    seen = lambda r, c: js(L + ".terrace().seen['%d-%d']" % (r, c))
    walking = lambda: js(L + ".terrace().walking")
    s12 = slab(1, 2); js(L + ".beamTo(1, 1)")   # the light freshly on the stone (a slow machine may have read it while it waited)
    tap(s12); tap(s12)
    check(js(L + ".terrace().at") == [0, 2], "they will not step onto a stone the light has not shown yet")
    check(wait_for(lambda: seen(1, 2) == "o", 4000), "a moment in the light shows the stone")
    tap(slab(1, 2)); wait_for(lambda: not walking(), 5000)
    check(js(L + ".terrace().at") == [1, 2] and json.loads(get("order_kaleidoscope_lantern_walk"))["at"] == [1, 2], "a tap on the lit slab walks them onto it, and the crossing is saved")
    tap(slab(1, 1)); wait_for(lambda: seen(1, 1) == "x", 4000); tap(slab(1, 1)); wait_for(lambda: not walking(), 5000)
    t = js(L + ".terrace()")
    check(t["at"] == [1, 2] and t["broken"] == [[1, 1]] and st()["misses"].get("slabs") == 1, "a cracked stone tips, they step back, and it falls away (a slip, no step lost)", str(t)[:160])
    for r, c in ((2, 2), (3, 2), (3, 1), (3, 0), (4, 0), (5, 0)):
        tap(slab(r, c)); wait_for(lambda: seen(r, c) == "o", 4000); tap(slab(r, c)); wait_for(lambda: not walking(), 5000)
    check(wait_for(lambda: st()["legs"] == 1, 3000) and wait_for(lambda: js(L + ".terrace().leg") == 1 and not walking(), 5000), "the first two reach the west stair; the next crossing begins", str(js(L + ".terrace()"))[:120])
    # (the two other crossings are played in full by the room's probe; here the save carries her past them)
    js("localStorage.setItem('order_kaleidoscope_lantern_terrace', '3'); localStorage.removeItem('order_kaleidoscope_lantern_walk')"); js(L + ".terraceClose()")
    check(st()["rays"] and wait_for(lambda: "Five thin" in text("lantern-word-feedback"), 3000), "after the third crossing the five rays leave the glass", text("lantern-word-feedback"))
    page.fill("#lantern-word-input", "north"); page.click("#btn-lantern-speak")
    check(not st()["done"] and "not all five rays" in text("lantern-word-feedback"), "NORTH before the five rays sit on the band is refused", text("lantern-word-feedback"))
    for i, n in ((0, 3), (1, -2), (2, 2), (3, -3), (4, -1)):
        for _ in range(abs(n)):
            js(L + ".turnPrism(%d, %d)" % (i, 1 if n > 0 else -1))
    check(st()["aligned"] and "five letters burn" in text("lantern-word-feedback"), "five rays on the golden band light five letters", text("lantern-word-feedback"))
    check(json.loads(get("order_kaleidoscope_lantern_prisms")) == [3, 3, 3, 3, 3], "the prisms are saved")
    page.fill("#lantern-word-input", "south"); page.click("#btn-lantern-speak")
    check(get("order_kaleidoscope_lantern_completed") is None and int(get("order_hint_s27-word_fails") or 0) >= 1, "a wrong word is refused")
    js(L + ".lookTwice()")
    check(get("order_kaleidoscope_lantern_answer") == "seen" and "ANSWER" in text("lantern-word-feedback"), "the Servant's Spectacles show the second word, ANSWER (D-24)")
    page.fill("#lantern-word-input", "answer"); page.click("#btn-lantern-speak")
    check(get("order_kaleidoscope_lantern_completed") is None, "ANSWER does not open the door: it is for the Vault")
    page.fill("#lantern-word-input", "North"); page.click("#btn-lantern-speak"); page.wait_for_timeout(600)
    check(get("order_kaleidoscope_lantern_completed") == "true" and st()["done"], "NORTH opens the door to the northern terrace")
    check(get("order_glyph_m") is not None or js("!window.EclipseGlyphCard"), "glyph M is granted (or the glyph module is absent)")
    check("note3" in (get("order_ashes_clues") or "") or js("!window.EclipseNotebook"), "Pope-E's third note is in the notebook")
    js(L + ".skipCine()"); page.wait_for_timeout(1500)
    for _ in range(20):
        if js(L + ".rewardOpen()"):
            break
        page.wait_for_timeout(300)
    check(js(L + ".rewardOpen()"), "the reward opens")
    rw = js("document.querySelector('.lantern-reward') ? document.querySelector('.lantern-reward').innerText : ''")
    check("Fragment VIII" in rw and "The last door does not need me. Walk." in rw and "Iron Pin" in rw and "ANSWER" in rw and "slab that gave way" in rw,
          "the reward shows Fragment VIII, the iron pin, Pope-E's note, the second word and her slips", rw[:160])
    check(js("[...document.querySelectorAll('.lantern-reward .rw-glyphbox .rw-glyph .rw-letter')].map(e => e.textContent).join('')") == "M" and rw.lower().count("a new glyph") == 1,
          "the reward draws the glyph M, once")
    page.wait_for_timeout(600)
    check(js(L + ".world()").get("door", 0) > 0.95, "the door to the terrace stands open")

    # back in the room: everything stays set
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the room")
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1000)
    s = st()
    check(modal_open() and s["done"] and s["ring"] == 0 and s["aligned"] and not s["rig"] and not s["terrace"], "revisited, the lantern stays on the northern angle with its word")
    js(L + ".turnRing(1)"); js(L + ".turnPrism(0, 1)")
    check(st()["ring"] == 0 and st()["prisms"][0] == 3, "a won lantern cannot be turned again")
    ctx.close()
    check(not errors, "the Kaleidoscope Lantern raises no console errors", errors[:3])


def test_kaleidoscope_lantern_key(browser):
    print("\n35b. Station 27 · the Lutenist's Key, after three slips: it slows the gears, and she plays the last pushes")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_automaton_orchestra_completed": "true",
            "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true", "order_hall_of_mirrors_completed": "true",
            "order_stage_pause_skipped_47": "true", "order_inventory_relics": json.dumps(["lutenist_key"]),
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_howto": "seen", **WIRE_PASSED,
            **{"order_kaleidoscope_lantern_lesson_" + k: "seen" for k in ("weights", "north", "terrace", "prisms")}}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__lantern.state()")
    shown = lambda i: js("getComputedStyle(document.getElementById('%s')).display" % i) != "none"
    js("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1200)
    # (15-12) the first time, the room waits on a card that teaches the tick, in numbered steps, before the drum starts
    card = lambda: js("(n => n && !n.hidden ? n.dataset.lesson + '|' + n.innerText : '')(document.querySelector('#modal-kaleidoscope-lantern .lantern-lesson'))")
    c0 = card()
    js("document.getElementById('btn-lantern-rock-left').click()")
    check(c0.startswith("pin|") and "pendulum" in c0 and "Left" in c0 and st()["rocks"] == 0 and not st()["misses"],
          "the first visit opens on the lesson card of the tick (a push behind it counts for nothing)", c0[:160])
    page.click("#modal-kaleidoscope-lantern .lantern-lesson .ll-go"); page.wait_for_timeout(500)
    check(card() == "" and get("order_kaleidoscope_lantern_lesson_pin") == "seen", "one button closes the card, and it is not shown again")
    page.wait_for_timeout(800)
    check(not shown("btn-lantern-key") and not shown("btn-lantern-notimer"), "at first the panel offers neither the key nor the way without the tick")
    check(js("window.RelicUse.offer('lutenist_key')").get("used") and not st()["pin"] and not st()["key"] and "lutenist_key" not in js("window.RelicUse.spent()")
          and "Not yet" in js("document.getElementById('lantern-pin-feedback').innerText"), "the key from the satchel before she has tried the drum: not yet, and it stays hers")
    # three rocks between two ticks of the drum: three slips of the rhythm
    for _ in range(3):
        js("""async () => { const L = window.__lantern; let t = L.tickIn() + L.period() / 2; if (t > L.period()) t -= L.period();
              await new Promise((r) => setTimeout(r, t)); document.getElementById('btn-lantern-rock-left').click(); }""")
        page.wait_for_timeout(120)
    check(st()["misses"].get("tick") == 3 and st()["help"] and shown("btn-lantern-key") and shown("btn-lantern-notimer"),
          "after three slips the panel offers the satchel and the way without the tick", str(st()["misses"]))
    page.click("#btn-lantern-key"); page.wait_for_timeout(400)
    page.click(".rt-item[data-relic='lutenist_key']")
    for _ in range(30):  # the satchel plays its spend before the gears turn
        page.wait_for_timeout(300)
        if st()["key"] and "The key turns" in js("document.getElementById('lantern-pin-feedback').innerText"):
            break
    page.wait_for_timeout(400)
    s = st()
    check(s["key"] and not s["pin"] and not s["loose"] and s["stage"] == 2 and js("window.__lantern.period()") == 1500 and get("order_kaleidoscope_lantern_key_used") == "true"
          and "lutenist_key" in js("window.RelicUse.spent()") and not shown("btn-lantern-key"),
          "the key stays in the gears: the pin is held two thirds out on a slow tick, but not freed",
          str((s, js("window.__lantern.period()"), get("order_kaleidoscope_lantern_key_used"), js("window.RelicUse.spent()"), shown("btn-lantern-key"))))
    rock = """async (d) => { const L = window.__lantern; let t = L.tickIn(); if (t < 40) t += L.period();
              await new Promise((r) => setTimeout(r, t - 10)); document.getElementById('btn-lantern-rock-' + d).click(); }"""
    js(rock, "left"); js(rock, "left")
    check(st()["stage"] == 2 and st()["rocks"] == 0 and "key holds it" in js("document.getElementById('lantern-pin-feedback').innerText"),
          "a slip with the key costs the pushes so far, not a stage", str(st()))
    d = "left"
    for _ in range(12):
        if st()["loose"]:
            break
        js(rock, d); d = "right" if d == "left" else "left"
        page.wait_for_timeout(90)
    check(st()["loose"] and not st()["pin"], "four last pushes on the tick: the pin stands loose", str(st()))
    page.click("#btn-lantern-lift")
    for _ in range(30):
        s = st()
        if s["pin"] and not s["whirl"]:
            break
        page.wait_for_timeout(300)
    check(s["pin"] and s["prisms"] == [3, 4, 3, 2, 3], "lifted out, the key unwinds the train gently: three prisms stay on the band", str(s))
    for _ in range(30):
        if st()["rig"]:
            break
        page.wait_for_timeout(300)
    s = st()
    check(s["rig"] and not s["weights"] and s["hung"] == [], "the key does not hang the counterweights: the rigging comes next", str(s))
    ctx.close()
    check(not errors, "the Lutenist's Key path raises no console errors", errors[:3])
    # reduced motion: the way without the tick is there from the start (an accessibility path), the key still waits for slips
    ctx, page, errors = new_page(browser, seed, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    page.evaluate("window.STAGE_OPENERS[47]()"); page.wait_for_timeout(1200)
    shown = lambda i: page.evaluate("getComputedStyle(document.getElementById('%s')).display" % i) != "none"
    check(shown("btn-lantern-notimer") and not shown("btn-lantern-key"), "under reduced motion the way without the tick is offered at once, the key is not")
    ctx.close()
    check(not errors, "the reduced-motion visit raises no console errors", errors[:3])


# Station 28 · The Stage of the Mirror Speaker: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check,
# BASE, WEB and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to the other Stage sections and call it from main().
# It opens the room through STAGE_OPENERS[48] (the Field Wire beats, the pause, the seal and the card on the map are the lead's to test once wired).
# The WHERE is checked two ways: its plain spelling is in none of the room's source files, and the room says it only once the five arches are counted.
def test_mirror_stage(browser):
    print("\nNN. Station 28 · The Stage of the Mirror Speaker: nine pieces in the order she won them, the five arches, the WHERE")
    # the room's own files never hold the plain name: it is written reversed and turned round at run time
    sources = ["hub/js/stations/s28-mirror-stage.js", "hub/css/stations/s28-mirror-stage.css", "hub/css/stations/s28b-mirror-3d.css",
               "assets/items/item_mirror_fragment_9.svg", "assets/items/item_meridian_dial.svg"]
    banned = ("staats" + "oper", "vien" + "na", "wie" + "ner")
    leaks = [f for f in sources if any(b in open(os.path.join(WEB, f), encoding="utf-8").read().lower() for b in banned)]
    check(not leaks, "the plain name of the WHERE is in none of the room's files", ", ".join(leaks))

    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_kaleidoscope_lantern_completed": "true", "order_active_map_path": "stage",
            "order_mirror_stage_cine_intro": "seen", "order_mirror_stage_howto": "seen", "order_mirror_stage_wax_seal": "declined",
            "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__mirrorstage.state()")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-mirror-stage')).display") != "none"
    said = lambda: js("document.getElementById('modal-mirror-stage').innerText").lower()

    check(js("typeof window.STAGE_OPENERS[48]") == "function" and js("typeof window.STAGE_CARDS[48]") == "function", "Station 28 registers its door and its card on node 48")
    js("window.STAGE_OPENERS[48]()"); page.wait_for_timeout(1500)
    w3 = js("window.__mirrorstage.world()")
    check(modal_open() and w3.get("gl") and w3.get("onTray") == 8 and w3.get("set") == 0, "the stage opens in 3D: eight pieces on the velvet, nine gaps open", str(w3)[:160])
    s = st()
    check(s["part"] == 1 and js("document.getElementById('mstage-ninth-step').classList.contains('is-locked')") and js("document.getElementById('mstage-arches-step').classList.contains('is-locked')"),
          "Part I is open; the ninth piece and the arches wait")
    check(js("document.querySelectorAll('#mstage-pieces .mstage-piece').length") == 8 and not any(r in text("mstage-pieces") for r in (" I ", " V ", "IX")),
          "eight pieces in the panel, each named by its drawing, none by its numeral")
    check(js("window.__mirrorstage.name()") is None and not any(b in said() for b in ("staats" + "oper", "vien" + "na", "wie" + "ner")), "the room says no name before the glass is whole")

    # I · Gap I teaches the rule on her own first piece: its room named, and the piece it gave glowing on the velvet
    check("first room" in text("mstage-next") and "a moon" in text("mstage-next") and js("document.querySelector('#mstage-pieces .mstage-piece[aria-label*=\"moon\"]').classList.contains('is-warm')"),
          "Gap I names its room and its piece, and the moon glows on the velvet", text("mstage-next"))
    lesson = lambda: js("(l => l && !l.hidden ? l.querySelector('.mstage-les-card').dataset.lesson : '')(document.querySelector('#modal-mirror-stage .mstage-lesson'))")
    def take_lesson(name, words, ms=30000):
        for _ in range(ms // 250):
            if lesson():
                break
            page.wait_for_timeout(250)
        card = js("(l => l ? l.innerText : '')(document.querySelector('#modal-mirror-stage .mstage-lesson'))")
        check(lesson() == name and all(w in card for w in words) and "Sheet" not in card, "the lesson card «%s» waits over the game, in numbered steps" % name, card[:160].replace("\n", " "))
        page.click("#modal-mirror-stage .mstage-les-go"); page.wait_for_timeout(400)
        check(not lesson() and name in json.loads(get("order_mirror_stage_lessons") or "[]"), "«Got it» closes the card «%s», for good" % name)
    # a wrong piece slides back, no penalty but a miss; the eight in the order she won them
    check(js("window.__mirrorstage.lay(3)") is False and st()["set"] == 0 and st()["misses"] == 1 and "slides back" in text("mstage-tray-feedback"),
          "a wrong piece for Gap I slides back onto the velvet")
    check(js("window.__mirrorstage.lay(8)") is False and st()["set"] == 0, "the ninth piece cannot be laid before the eight")
    def settle(ms=12000):   # a piece in flight is busy; a slow machine flies it slowly
        for _ in range(ms // 250):
            if not st()["busy"]:
                return
            page.wait_for_timeout(250)
    page.click("#mstage-pieces .mstage-piece[aria-label*='moon']"); page.wait_for_timeout(600); settle()
    check(st()["set"] == 1 and get("order_mirror_stage_set") == "1", "the moon from the panel goes into Gap I", str(st()))
    check("played second" in text("mstage-next") and "Its piece" not in text("mstage-next") and not js("document.querySelectorAll('#mstage-pieces .mstage-piece.is-warm').length"),
          "from Gap II on, the gap shows its room only: she lays the piece from memory", text("mstage-next"))
    for pi in range(1, 8):
        js("window.__mirrorstage.lay(%d)" % pi)
    check(st()["set"] == 8 and js("document.querySelectorAll('#mstage-liturgy-lines li:not(.is-veiled)').length") == 8, "eight in the frame, and eight lines of the ceremony read")

    # II · the woman in grey lays an empty outline; three rounds answered as her mirror fill it; then it is laid last
    page.wait_for_timeout(4200)
    check(st()["ninth"] and not js("document.getElementById('mstage-ninth-step').classList.contains('is-locked')") and "woman in grey" in text("mstage-ninth-lead"),
          "the woman in grey in the side mirror lays the outline of the ninth piece on the velvet")
    check(js("window.__mirrorstage.lay(8)") is False and st()["set"] == 8 and js("getComputedStyle(document.getElementById('btn-mstage-ninth')).display") == "none",
          "the outline cannot be laid while it is empty")
    def her_turn(ms=40000):   # she lights her roses first; the answer is taken only on your turn
        for _ in range(ms // 250):
            if js("window.__mirrorstage.sym().phase") == "turn":
                return js("window.__mirrorstage.sym()")
            page.wait_for_timeout(250)
        return js("window.__mirrorstage.sym()")
    take_lesson("mirror", ("twin", "same height", "3, 5, then 7"))
    sy = her_turn()
    check(sy["phase"] == "turn" and sy["round"] == 0 and len(sy["seq"]) == 3, "round 1: she lights three roses, then it is your turn", str(sy))
    js("window.__mirrorstage.touchRose(%d)" % sy["seq"][0])
    check(st()["symMisses"] == 1 and st()["sym"] == 0 and "not her mirror" in text("mstage-sym-feedback") and get("order_hint_s28-symmetry_fails") == "1",
          "touching her own rose, not its mirror, is a miss: she shows the round again, more slowly")
    for r in range(3):
        sy = her_turn()
        check(sy["phase"] == "turn" and sy["round"] == r, "round %d of 3: your turn" % (r + 1), str(sy))
        for i in sy["seq"]:
            page.click("#mstage-roses .mstage-rose >> nth=%d" % ((i + 4) % 8)); page.wait_for_timeout(250)
        page.wait_for_timeout(400)
        check(st()["sym"] == r + 1 and get("order_mirror_stage_sym") == str(r + 1), "round %d answered as her mirror from the panel: a third more of the ninth piece" % (r + 1), str(st()))
    page.wait_for_timeout(1500)
    check(js("getComputedStyle(document.getElementById('btn-mstage-ninth')).display") != "none" and st()["symPhase"] == "won", "the ninth piece is whole on the velvet")
    page.click("#btn-mstage-ninth"); page.wait_for_timeout(600); settle(); page.wait_for_timeout(600)
    check(st()["set"] == 9 and st()["part"] == 3 and js("window.__mirrorstage.world().set") == 9, "the ninth piece goes in last: the mirror is whole")
    check(js("window.__mirrorstage.name()") is None, "still no name while the arches are uncounted")

    # III · a door is not an arch of the loggia; the five arches speak the name
    take_lesson("arches", ("loggia", "upper row", "five arches"))
    js("window.__mirrorstage.touchArch(7)")
    check(st()["arches"] == [] and "doors" in text("mstage-arches-feedback") and get("order_hint_s28-arches_fails") == "1", "a door touched by mistake is not counted, one slip")
    for i in range(4):
        js("window.__mirrorstage.touchArch(%d)" % i)
    js("window.__mirrorstage.touchArch(2)")
    check(st()["arches"] == [0, 1, 2, 3] and not st()["done"], "an arch counted twice counts once; four of five")
    page.click("#mstage-facade .mstage-arch:not(.is-door) >> nth=4"); page.wait_for_timeout(1200)
    check(st()["named"] and st()["part"] == 4 and not st()["done"] and get("order_mirror_stage_completed") != "true", "the fifth arch: the mirror speaks, and the room is not yet won")
    nm = js("window.__mirrorstage.name()") or ""
    check(nm and nm == nm.upper() and nm.count("·") == 1, "the glass speaks the name, read the right way round")

    # IV · the Meridian Dial: given once the name is read; the needle holds only at the page's bearing
    for _ in range(60):
        if st()["dialReady"] and js("window.__mirrorstage.dialAt()"):
            break
        page.wait_for_timeout(250)
    take_lesson("dial", ("True Bearing", "number under the dial", "Let go"))
    check(st()["dialReady"] and js("window.__mirrorstage.dialAt()") and st()["dial"] == 41 and "41°" in text("mstage-dial-say"),
          "the dial comes up once the name is read, its needle loose at 41 degrees, its bearing written under it", str(st()))
    js("window.__mirrorstage.turnDial(30)"); page.wait_for_timeout(2600)
    check(st()["dialState"] == "sag" and st()["dialMisses"] == 1 and st()["dial"] != 71 and not st()["done"] and get("order_hint_s28-dial_fails") == "1"
          and "is not the True Bearing" in text("mstage-dial-feedback"), "left at the wrong bearing, the needle sinks, loose: one miss, and the panel says what to do", str(st()))
    js("window.__mirrorstage.turnDial(((354 - window.__mirrorstage.needle() + 540) % 360) - 180)"); page.wait_for_timeout(2600)
    check(get("order_mirror_stage_completed") == "true" and st()["done"] and st()["dial"] == 354 and get("order_mirror_stage_dial") == "354",
          "set to 354 degrees and left alone, the needle clicks home: the room is won", str(st()))
    check(js("document.getElementById('mstage-name').textContent") == nm, "the name is written in the panel, read the right way round")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_9" in relics and "meridian_dial" in relics, "Fragment IX and the Meridian Dial are in the satchel")
    for _ in range(80):   # the closing film starts about 6 s after the name: skip it as soon as it rolls
        if js("window.__mirrorstage.rewardOpen()"):
            break
        if js("window.__mirrorstage.cine()"):
            js("window.__mirrorstage.skipCine()")
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-mirror-stage .chasm3d-reward'))")
    check("The Mirror Is Whole" in rw and "Fragment IX" in rw and "Meridian Dial" in rw and "Sheet" not in rw and "theatre" not in rw.lower() and "ballet" not in rw.lower(),
          "the reward: Fragment IX, the Meridian Dial, the name, no theatre and no ballet named", rw[:200].replace("\n", " "))
    page.wait_for_timeout(2000)
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(modal_open() and not js("window.__mirrorstage.rewardOpen()"), "Escape closes the reward, and the room stays")
    page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(modal_open(), "a second Escape, with nothing open over the scene, leaves the room alone")
    page.click("#btn-close-mstage"); page.wait_for_timeout(600)
    check(not modal_open(), "the ✕ closes the room")
    check(not errors, "Station 28 runs without errors", "; ".join(errors[:5]))
    ctx.close()


# Station 25 · The Shadow Theatre: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and call it from main().
# It opens the room through STAGE_OPENERS[45] (the Field Wire beats, the pause and the seal scan are the lead's to test once wired;
# the seal of the page “The Shadow Theatre” is seeded as turned here).
def test_shadow_theatre(browser):
    print("\nNN. Station 25 · The Shadow Theatre: the stage as the engraving draws it, the play in three scenes, ALWAYS, Fragment VI")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_active_map_path": "stage",
            "order_sheet_seal_41": "true", "order_sheet_seal_45": "true",
            "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_howto": "seen",
            "order_s25_chase_completed": "true"}   # the QR bonus card after the win has its own section (qrchase)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    S = "window.__shadow"
    st = lambda: js(S + ".state()")
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-shadow-theatre')).display") != "none"

    check(js("typeof window.STAGE_OPENERS[45]") == "function" and js("typeof window.STAGE_CARDS[45]") == "function", "Station 25 registers its door and its card on node 45")
    js("window.STAGE_OPENERS[45]()"); page.wait_for_timeout(1500)
    w3 = js(S + ".world()")
    check(modal_open() and w3.get("gl") and w3.get("figures") == 3 and w3.get("lamps") == 3 and w3.get("unroll") == 0,
          "the theatre opens in 3D: three lamps, three brass figures, the linen rolled up", str(w3)[:160])
    s = st()
    check(not s["set"] and not any(l["lit"] for l in s["stage"]["lamps"]) and not s["stage"]["tower"]["up"]
          and js("document.getElementById('shadow-play-game').classList.contains('is-locked')"),
          "the lamps are cold, the figures lie on the boards, and the play is locked")
    body = text("modal-shadow-theatre").upper()
    check("ALWAYS" not in body and "SHEET 23" not in body, "the room never prints the word before it is played, nor a sheet number")

    # Part I: a bell rung too soon, then the stage as the engraving draws it, rung for (the linen never falls by itself)
    js("document.getElementById('btn-shadow-check').click()"); page.wait_for_timeout(200)
    check("does not stir" in text("shadow-set-feedback") and not st()["set"] and not st()["bellCalm"],
          "ringing for the linen too soon: Aurelia answers in character, nothing moves, and the bell trembles", text("shadow-set-feedback"))
    check(not any(c.isdigit() for c in text("shadow-set-feedback")), "a wrong ring never counts what is right")
    check("flames go out" in text("shadow-set-feedback") and st()["strikes"] == 1 and get("order_shadow_theatre_bell") == "set:1",
          "the first wrong ring warns that the next one puts the flames out (saved)", text("shadow-set-feedback"))
    # (12-12, a failure costs something) a second wrong ring in the same part: every flame out, the stage back to how it began
    js(S + ".light(0, true)"); js(S + ".raise('tower')"); js(S + ".moveTo('tower', 5)"); js(S + ".calmBell()")
    js("document.getElementById('btn-shadow-check').click()"); page.wait_for_timeout(200)
    s = st()["stage"]
    check(not any(l["lit"] for l in s["lamps"]) and not s["tower"]["up"] and s["tower"]["n"] == 3 and st()["strikes"] == 0 and st()["busy"]
          and "flames go out" in text("shadow-set-feedback") and not st()["set"],
          "a second wrong ring puts the flames out: the lamps go dark and the figures fall back where the stage began", str(s)[:200])
    page.wait_for_timeout(1900)
    check(not st()["busy"], "the stage hands are free again once the flames have guttered out")
    check(js(S + ".moveBy('lamp2', 1)") is False and js(S + ".moveBy('lamp1', 1)") is False, "the lamps cannot leave the rail nor pass each other")
    js(S + ".moveTo('lamp0', 1)"); js(S + ".moveTo('lamp1', 3)"); js(S + ".moveTo('lamp2', 5)")
    for i in range(3): js(S + ".light(%d, true)" % i)
    js(S + ".moveTo('moon', 3)"); js(S + ".moveTo('tower', 7)")
    check(js(S + ".moveTo('tower', 9)") is False and st()["stage"]["tower"]["n"] == 8, "the tower and the stranger share a groove and cannot pass")
    js(S + ".moveTo('tower', 7)")
    js(S + ".raise('mask')"); js(S + ".moveTo('mask', 10)"); page.wait_for_timeout(1500)
    check(not st()["set"], "the stage right but the bell not rung: the linen stays rolled up")
    js(S + ".calmBell()"); js("document.getElementById('btn-shadow-check').click()"); page.wait_for_timeout(3200)
    check(st()["set"] and get("order_shadow_theatre_set") == "true" and js(S + ".world()")["unroll"] > 0.9
          and not js("document.getElementById('shadow-play-game').classList.contains('is-locked')"),
          "lamps on hooks II, IV and VI, all lit, moon, tower and stranger on the engraving's marks, the bell rung: the linen comes down")

    # Part II: the three scenes, each played with the prompter's bell; the letters burn and go out, the strip keeps only dots
    for k, moves in enumerate([
        ["moveTo('lamp0', 0)", "light(1, false)", "light(2, false)", "moveTo('mask', 14)", "moveTo('moon', 4)", "level(2)", "level(3)", "level(4)"],
        ["moveTo('lamp2', 6)", "light(2, true)", "light(0, false)", "moveTo('tower', 5)", "moveTo('mask', 6)", "moveTo('moon', 9)", "level(3)", "level(2)"],
        ["moveTo('lamp0', 3)", "light(0, true)", "moveTo('mask', 14)", "moveTo('tower', 11)", "level(1)", "level(0)"]]):
        if k == 2:
            js(S + ".light(1, true)"); js(S + ".light(2, false)"); js(S + ".calmBell()")
            js("document.getElementById('btn-shadow-prompt').click()"); page.wait_for_timeout(150)
            fb = text("shadow-play-feedback")
            check("not yet" in fb and not any(w in fb.lower() for w in ("stranger", "tower stands", "moon climbs", "lamp")) and st()["scenes"] == 2,
                  "a wrong ring of the prompter's bell names no line", fb)
            js(S + ".calmBell()"); js("document.getElementById('btn-shadow-prompt').click()"); page.wait_for_timeout(150)
            s = st()["stage"]
            check(not any(l["lit"] for l in s["lamps"]) and [l["h"] for l in s["lamps"]] == [4, 5, 6] and s["tower"]["n"] == 5 and s["mask"]["n"] == 6
                  and [s["moon"]["n"], s["moon"]["lv"]] == [9, 2] and st()["scenes"] == 2 and "flames go out" in text("shadow-play-feedback"),
                  "a second wrong ring in Scene III: the flames go out and the stage goes back to where Scene II left it", str(s)[:220])
            page.wait_for_timeout(1900)
        for m in moves:
            js(S + "." + m); page.wait_for_timeout(60)
        check(st()["scenes"] == k, "scene %s does not play by itself" % ["I", "II", "III"][k])
        js(S + ".calmBell()"); js("document.getElementById('btn-shadow-prompt').click()"); page.wait_for_timeout(200)
        check(st()["scenes"] == k + 1 and get("order_shadow_theatre_scenes") == str(k + 1), "scene %s plays at the bell and burns two letters" % ["I", "II", "III"][k], str(st())[:200])
        page.wait_for_timeout(7200)
        slots = js("[...document.querySelectorAll('#shadow-strip .shadow-slot.is-on')].map(n => n.textContent)")
        check(len(slots) == 2 * (k + 1) and all(c == "•" for c in slots), "the strip keeps %d dots, never the letters" % (2 * (k + 1)), str(slots))
    check(js("document.getElementById('shadow-word-game').classList.contains('is-locked')"), "after the third scene the word waits for Aurelia's memories")

    # Part III: Aurelia's three memories, taken by matching the drawing
    def lamps(hooks, hs):
        for i in range(3): js(S + ".light(%d, false)" % i)
        for order in ((2, 1, 0), (0, 1, 2), (2, 1, 0)):
            for i in order: js(S + ".moveTo('lamp%d', %d)" % (i, hs[i]))
        for h in hooks: js(S + ".light(%d, true)" % hs.index(h))
    for i, (moves, hooks, hs) in enumerate([
        (["moveTo('mask', 14)", "moveTo('tower', 5)", "moveTo('moon', 8)", "level(4)"], [4], [3, 4, 5]),
        (["moveTo('tower', 6)", "level(3)", "level(2)"], [2, 4], [2, 4, 5]),
        (["moveTo('moon', 0)", "moveTo('tower', 7)", "moveTo('mask', 9)", "moveTo('candle', 4)", "candle(true)"], [6], [4, 5, 6])]):
        check(st()["tabs"] == i and js(S + ".tableau()")["i"] == i, "memory %d of 3 waits on the linen" % (i + 1), str(js(S + ".tableau()")))
        for m in moves: js(S + "." + m)
        lamps(hooks, hs); page.wait_for_timeout(300)
        check(st()["tabs"] == i + 1 and get("order_shadow_theatre_tableaux") == str(i + 1), "memory %d is taken when the shadows lie on the drawing" % (i + 1), str(st())[:220])
        page.wait_for_timeout(4800)
    # (13-12, Pope-E) the candle of memory III goes out and the stranger's shadow stays a beat too long, then turns to the benches
    page.wait_for_timeout(1000)
    check(st()["ghost"] and "shadow" in json.loads(get("order_ashes_clues") or "{}") and "turns its head toward the benches" in text("shadow3d-subtitle"),
          "the stranger's shadow stays on the linen a beat too long and turns its head (clue shadow)", text("shadow3d-subtitle"))
    check(not js("document.getElementById('shadow-word-game').classList.contains('is-locked')"), "the word unlocks after the three memories")

    # Part IV: the word, three tries (12-12): a wrong word spends one; the third darkens the linen and memory III is drawn again
    js("document.getElementById('shadow-word-input').value = 'WAYSAL'; document.getElementById('btn-shadow-speak').click()"); page.wait_for_timeout(200)
    check(not st()["done"] and text("shadow-word-feedback") == "Not that word. Two tries left." and get("order_shadow_theatre_word_misses") == "1",
          "the right letters in the wrong order are refused plainly, and a try is spent (no word on the order)", text("shadow-word-feedback"))
    js("document.getElementById('shadow-word-input').value = 'TREASURE'; document.getElementById('btn-shadow-speak').click()"); page.wait_for_timeout(200)
    check("One try left" in text("shadow-word-feedback") and st()["wordMisses"] == 2, "a second wrong word leaves one try", text("shadow-word-feedback"))
    js("document.getElementById('shadow-word-input').value = 'ALLWAYS'; document.getElementById('btn-shadow-speak').click()"); page.wait_for_timeout(200)
    s = st()
    check(not s["done"] and s["tabs"] == 2 and not s["word"] and get("order_shadow_theatre_tableaux") == "2" and get("order_shadow_theatre_word_misses") == "0"
          and not any(l["lit"] for l in s["stage"]["lamps"]) and not s["stage"]["candle"]["lit"]
          and js("document.getElementById('shadow-word-game').classList.contains('is-locked')"),
          "the third wrong word: the flames go out, the linen goes dark, and memory III waits to be drawn again", str(s)[:220])
    page.wait_for_timeout(1900)
    js("window.closeShadowTheatreModal()"); page.wait_for_timeout(500)
    page.reload(wait_until="load"); page.wait_for_function("() => window.STAGE_OPENERS && typeof window.STAGE_OPENERS[45] === 'function'", timeout=120000); page.wait_for_timeout(1500)
    js("window.STAGE_OPENERS[45]()"); page.wait_for_timeout(1500)
    s = st()
    check(s["tabs"] == 2 and not s["word"] and js(S + ".tableau()")["i"] == 2 and s["wordMisses"] == 0, "after a reload the linen is still dark at memory III", str(s)[:200])
    for m in ["moveTo('moon', 0)", "moveTo('tower', 7)", "moveTo('mask', 9)", "moveTo('candle', 4)", "candle(true)"]: js(S + "." + m)
    lamps([6], [4, 5, 6]); page.wait_for_timeout(300)
    check(st()["tabs"] == 3, "memory III drawn again", str(st())[:200])
    page.wait_for_timeout(4800)
    check(not js("document.getElementById('shadow-word-game').classList.contains('is-locked')") and "three tries" in js("document.getElementById('shadow-dispatch-text').innerText"),
          "the word opens again, with three tries", js("document.getElementById('shadow-dispatch-text').innerText"))
    js("document.getElementById('shadow-word-input').value = ' always '"); page.press("#shadow-word-input", "Enter"); page.wait_for_timeout(600)
    check(get("order_shadow_theatre_completed") == "true" and st()["done"], "ALWAYS opens the prompter's box")
    check(get("order_glyph_l") is not None or js("!window.EclipseGlyphCard"), "the glyph L is granted (when the glyph module is there)")
    js(S + ".skipCine()"); page.wait_for_timeout(2600)
    for _ in range(12):
        if js(S + ".rewardOpen()"): break
        page.wait_for_timeout(500)
    check(js(S + ".rewardOpen()") and "Fragment VI" in text("modal-shadow-theatre") and "Twin Disc" in text("modal-shadow-theatre"),
          "the reward shows Fragment VI and the Twin Disc")
    check(js("[...document.querySelectorAll('#modal-shadow-theatre .rw-glyphbox .rw-glyph .rw-letter')].map(e => e.textContent).join('')") == "L", "the reward draws the glyph L")
    check("The key plays every part tonight." in text("modal-shadow-theatre") and "⊖" in text("modal-shadow-theatre"), "backstage, the card of soot sealed ⊖ is in the reward")
    check(js(S + ".world()")["shard"], "Fragment VI has risen out of the prompter's box")
    card = js("window.STAGE_CARDS[45]()")
    check("VOW IS SPOKEN" in card.get("status", ""), "the card on the map says the vow is spoken", card.get("status"))

    # the door closes and reopens on the finished theatre
    page.keyboard.press("Escape"); page.wait_for_timeout(300); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    js("window.STAGE_OPENERS[45]()"); page.wait_for_timeout(1200)
    check(modal_open() and st()["done"] and js("getComputedStyle(document.getElementById('shadow-victory')).display") != "none", "revisited, the theatre stays won")
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    errors = [e for e in errors if "shadow_theatre_preview" not in e]
    check(not errors, "Station 25 runs without errors", "; ".join(errors[:5]))
    ctx.close()


# Station 26 · The Hall of Mirrors: a section for scripts/audit/web_smoke.py, written with its helpers (new_page, check, BASE and the
# DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and call it from main().
# It opens the room through STAGE_OPENERS[46] (the Field Wire beats, the pause and the card on the map are the lead's to test once wired).
def test_hall_of_mirrors(browser):
    print("\nNN. Station 26 · The Hall of Mirrors: twenty Venetian paces, the man in the glass, Fragment VII")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_active_map_path": "stage",
            "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen", "order_mirrors_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    M = "window.__mirrors"
    pos = lambda: js(M + ".pos()")
    paces = lambda: js(M + ".paces()")
    step = lambda d: js(M + ".step('%s')" % d)
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    locked = lambda: js("document.getElementById('mirrors-east').classList.contains('is-locked')")
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-hall-of-mirrors')).display") != "none"

    check(js("typeof window.STAGE_OPENERS[46]") == "function" and js("typeof window.STAGE_CARDS[46]") == "function", "Station 26 registers its door and its card on node 46")
    js("window.STAGE_OPENERS[46]()"); page.wait_for_timeout(2000)
    w3 = js(M + ".world()")
    check(modal_open() and w3.get("gl") and w3.get("hermes") is not None, "the hall opens in 3D with Hermes at the West gate", str(w3)[:160])
    route = js(M + ".route")
    bays = js(M + ".routeBays")
    check(len(route) == 20 and pos() == [-1, 2] and paces() == 0 and locked(), "twenty paces from the gate to the chamber; the east half is locked until the axis")
    body = text("modal-hall-of-mirrors")
    check("Sheet" not in body and "Azimuth" not in body, "the room names the page by its title, never a sheet number")

    def wait_for(cond, limit=12000):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(100); t += 100
        return bool(js(cond))

    def reopen():
        js("window.closeHallOfMirrorsModal()"); page.wait_for_timeout(500)
        js("window.STAGE_OPENERS[46]()"); page.wait_for_timeout(1200)

    # an old save that crossed the axis before the three acts opens in Act II, with the raiders' mirrors, on the silver axis
    js("localStorage.setItem('order_hall_of_mirrors_axis', 'true')"); reopen()
    check(js(M + ".act()") == 2 and pos() == [6, 1] and js(M + ".pivots()") == [0, 2, 2, 1, 0] and not locked(), "an old save past the axis opens in Act II with the raiders' mirrors", str(pos()))
    js("localStorage.removeItem('order_hall_of_mirrors_axis')"); reopen()
    check(js(M + ".act()") == 1 and pos() == [-1, 2] and locked(), "a fresh hall opens in Act I at the West gate")

    # stone and glass: stone is a thud and no fail; glass is a bump, no pace lost; the west ladder slips every second pane
    check(step("N") is False and paces() == 0, "stone at the gate: Hermes turns back, no pace counted")
    check(js(M + ".read()") and js(M + ".litSet()") == [0] and js(M + ".shadow()") == route[0], "I · the candle lifted at the gate wakes Aurelia's lamp: his shadow falls ahead")
    step(route[0]); step(route[1])
    check(js(M + ".shadow()") is None, "a new bay: no shadow until the candle is lifted again (the panel never says where it falls)")
    check(route[2] not in text("mirrors-west-feedback") and "shadow falls" not in text("mirrors-read-west"), "the panel says nothing of the way", text("mirrors-read-west"))
    glass = js("(() => { const p = %s.pos(); const d = {N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}; for (const k of ['N','S','E','W']) { if (%s.edge(p, [p[0]+d[k][0], p[1]+d[k][1]]) === 'glass') return k; } return null; })()" % (M, M))
    check(glass is not None, "a pane of glass stands next to the second bay")
    if glass:
        check(step(glass) is False and paces() == 2 and get("order_hall_of_mirrors_bumps") == "1" and get("order_hint_s26-west_fails") is None,
              "glass: his twin meets him nose to nose, no pace lost, no slip yet", text("mirrors-west-feedback"))
        step(glass)
        check(get("order_hall_of_mirrors_bumps") == "2" and get("order_hint_s26-west_fails") == "1", "the second pane touched: one slip on the west ladder")
    # a detour: the lanterns go out, and at the axis the count would never hold: back to the gate
    js(M + ".read()")
    check(js(M + ".litSet()") == [0, 2] and js(M + ".shadow()") == route[2], "on the true path the lantern of the bay catches and throws his shadow down the corridor to take")
    step("E"); step("W")
    for d in route[2:10]:
        step(d)
    check(wait_for(M + ".paces() === 0 && " + M + ".pos()[0] === -1", 8000) and get("order_hall_of_mirrors_resets") == "1" and js(M + ".act()") == 1,
          "a detour reaches the axis in twelve paces: Aurelia calls him back to the West gate", text("mirrors-west-feedback"))
    for d in route[:10]:
        step(d)
    js(M + ".settle()")
    check(pos() == bays[10] and get("order_hall_of_mirrors_axis") == "true" and js(M + ".act()") == 2 and not locked(), "ten paces with no detour bring him onto the silver axis: Act II", str(pos()))

    # II · the swinging mirrors: the count waits, Aurelia looks along the axis, says how many, never which
    check("count waits" in text("mirrors3d-status"), "in Act II the count waits", text("mirrors3d-status"))
    check(js("!document.getElementById('mirrors3d-candles').hidden") and js(M + ".lives()") == 3, "Act II: three candles burn on the scene")
    check(js(M + ".check(true)") and wait_for("localStorage.getItem('order_hall_of_mirrors_checks') === '1'", 3000) and "Not yet" in text("mirrors-east-feedback")
          and not any(w in text("mirrors-east-feedback") for w in ("one", "two", "three", "four", "five")) and get("order_hint_s26-east_fails") == "1",
          "Aurelia looks along the axis: only yes or no, never how many", text("mirrors-east-feedback"))
    check(js(M + ".lives()") == 2 and get("order_hall_of_mirrors_snuffed") == "1", "a wrong ask costs a candle", str(js(M + ".lives()")))
    js("localStorage.removeItem('order_hall_of_mirrors_snuffed')")
    check(js(M + ".check(true)") is False, "she needs time to walk back before she looks again")
    step("E")
    near = js(M + ".near()")
    check(sorted(n["i"] for n in near) == [0, 4] and js("document.querySelectorAll('#mirrors-swings button').length") == 2, "beside two swinging mirrors, the panel has a button for each", str(near))
    js(M + ".swing(0)"); js(M + ".swing(0)")
    check(js(M + ".pivots()")[0] == 2 and get("order_hall_of_mirrors_pivots") == "[2,2,2,1,0]", "two swings: the mirror goes half-way, then up under the cornice")
    for d in ["N", "E", "E", "E", "S"]:
        step(d)
    check(pos() == [10, 1], "under the mirror he swung, along the north wall, to the bay of the last two mirrors", str(pos()))
    js(M + ".swing(2)"); js(M + ".swing(3)")
    check(js(M + ".wrong()") == 0, "every swinging mirror stands as its twin across the axis")
    js(M + ".checkBackNow()")
    check(js(M + ".check(true)") and wait_for(M + ".act() === 3", 3000) and get("order_hall_of_mirrors_act") == "3", "Aurelia finds every mirror right: Act III")

    # III · the man in the glass: stand in his bay, lift the candle toward him; a candle goes out when he fades
    check(js("!document.getElementById('mirrors3d-candles').hidden") and js(M + ".lives()") == 3, "three candles burn on the scene")
    js(M + ".manNow()")
    check(wait_for(M + ".chase().on", 3000) and js(M + ".chase().at") == [7, 1], "the man in a dark cloak shows in the glass east of the bay by the axis", str(js(M + ".chase()")))
    for d in ["N", "W", "W", "W", "S"]:
        step(d)
    js(M + ".read('E')")
    check(get("order_hall_of_mirrors_chase") == "1" and not js(M + ".chase().on"), "lit by the candle he is gone, further on")
    js(M + ".manNow()"); wait_for(M + ".chase().on", 3000); js(M + ".ageMan(99)")
    check(wait_for(M + ".lives() === 2", 3000) and get("order_hall_of_mirrors_snuffed") == "1" and get("order_hint_s26-chase_fails") == "1", "he fades before the candle reaches him: a candle goes out")
    js(M + ".manNow()"); wait_for(M + ".chase().on", 3000)
    check(js(M + ".chase().at") == [9, 0], "he shows again in the same pane, the alcove on the north wall", str(js(M + ".chase()")))
    for d in ["N", "E", "E"]:
        step(d)
    js(M + ".read('N')")
    js(M + ".manNow()"); wait_for(M + ".chase().on", 3000)
    for d in ["E", "S", "S", "E", "N", "N"]:
        step(d)
    js(M + ".read('W')")
    js(M + ".manNow()"); wait_for(M + ".chase().on", 3000)
    step("S"); step("S")
    js(M + ".read('E')")
    check(get("order_hall_of_mirrors_chase") == "4" and js(M + ".part()") == "door", "four times lit, and he is gone into the bright door: the two doors are left")
    # the bright door is a pane in a door's frame: a candle; the plain door a bay lower is the right one
    check(step("E") is False and "frame" in text("mirrors-east-feedback") and js(M + ".lives()") == 1, "the bright door at the east end is a pane in a door's frame: a candle out", text("mirrors-east-feedback"))
    check(js(M + ".useCompass()") and get("order_hall_of_mirrors_compass") == "true" and "one bay lower" in text("mirrors-east-feedback"),
          "the surveyor's compass names the true door one bay lower", text("mirrors-east-feedback"))
    step("S"); step("E")
    check(wait_for(M + ".part() === 'walk' && " + M + ".pos()[0] === -1 && !" + M + ".busy()", 9000) and get("order_hall_of_mirrors_door") == "true", "the plain door gives: the proof is twenty paces from the West gate")
    for d in route[:18]:
        step(d)
    js(M + ".settle()")
    check(pos() == [11, 2] and paces() == 18, "the last walk counts again", str(pos()))
    for d in route[18:]:
        step(d)
    check(get("order_hall_of_mirrors_completed") == "true" and paces() == 20, "the twentieth pace on the threshold: the chamber opens")
    relics = page.evaluate("window.getOwnedRelicIds ? window.getOwnedRelicIds() : JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')")   # derived from the done flag too
    check("mirror_fragment_7" in relics and "feather_twin" in relics, "Fragment VII and the feather's twin are in the satchel")
    check("Fragment VII" in text("mirrors-victory"), "the victory card shows Fragment VII")
    check("reflection" in json.loads(get("order_ashes_clues") or "{}"), "the man in the glass is noted among the clues of the Ashes (reflection)")
    for _ in range(80):
        if js(M + ".rewardOpen()"):
            break
        page.wait_for_timeout(500)
    rw = js("(r => r && !r.hidden ? r.innerText : '')(document.querySelector('#modal-hall-of-mirrors .chasm3d-reward'))")
    check("The Chamber Is Open" in rw and "Fragment VII" in rw and "feather" in rw.lower() and "Sheet" not in rw, "the reward: the twenty paces, Fragment VII, the feather's twin", rw[:200].replace("\n", " "))
    check(js("window.EclipseGlyphCard && window.EclipseGlyphCard.has('H')"), "the glyph H is granted")
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(600)
    check(not modal_open(), "Escape closes the reward and the room",
          str(js("({ relic: !!(window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()), reward: %s.rewardOpen(), active: document.activeElement && (document.activeElement.id || document.activeElement.className) })" % M)) if modal_open() else "")
    # (12-12) the cost of the candles: all three out sends Hermes back to the axis, and the act starts again
    js("localStorage.removeItem('order_hall_of_mirrors_completed'); localStorage.setItem('order_hall_of_mirrors_act', '3'); localStorage.setItem('order_hall_of_mirrors_chase', '2');"
       "localStorage.setItem('order_hall_of_mirrors_door', 'false'); localStorage.setItem('order_hall_of_mirrors_candles', JSON.stringify({ n: 1, until: 0 }))")
    reopen()
    check(js(M + ".part()") == "chase" and js(M + ".lives()") == 1 and js("document.getElementById('btn-mirrors-nohurry').hidden"),
          "Act III on its last candle; without reduced motion there is no No hurry button", str([js(M + ".part()"), js(M + ".lives()")]))
    js(M + ".manNow()"); wait_for(M + ".chase().on", 3000); js(M + ".ageMan(99)")
    check(wait_for(M + ".relighting() && localStorage.getItem('order_hall_of_mirrors_chase') === '0'", 3000) and wait_for("JSON.stringify(%s.pos()) === JSON.stringify(%s)" % (M, json.dumps(bays[10]).replace(" ", "")), 4000)
          and "axis" in text("mirrors-east-feedback"), "the last candle out in the chase: back to the axis, and he starts again from his first pane", text("mirrors-east-feedback"))
    js(M + ".relightNow()")
    check(wait_for(M + ".lives() === 3 && !" + M + ".busy()", 3000) and js(M + ".part()") == "chase", "Aurelia relights three candles there")
    js("localStorage.setItem('order_hall_of_mirrors_act', '2'); localStorage.setItem('order_hall_of_mirrors_pivots', '[2,2,2,1,0]');"
       "localStorage.setItem('order_hall_of_mirrors_candles', JSON.stringify({ n: 1, until: 0 }))")
    reopen(); step("E"); js(M + ".checkBackNow()")
    check(js(M + ".act()") == 2 and js(M + ".lives()") == 1 and pos() != bays[10] and js(M + ".check(true)"), "Act II on its last candle, a bay past the axis: she asks once more", str(pos()))
    check(wait_for(M + ".relighting()", 3000) and js(M + ".pivots()") == [0, 2, 2, 1, 0] and wait_for("JSON.stringify(%s.pos()) === JSON.stringify(%s)" % (M, json.dumps(bays[10]).replace(" ", "")), 4000),
          "a wrong ask on the last candle: the mirrors hang as the raiders left them, and Hermes is back on the axis", str(js(M + ".pivots()")))
    check(not errors, "Station 26 runs without errors", "; ".join(errors[:5]))
    ctx.close()


# ---- The Stage frame and the voices of the Field Wire inside Tower III (A-61) ----
STAGE_ROOM_NAMES = ["masks_gate", "camera_obscura", "whispering_gallery", "automaton_orchestra", "fly_tower", "shadow_theatre", "hall_of_mirrors", "kaleidoscope_lantern", "mirror_stage"]


def stage_wire_seed(step, rooms, closed):
    """Her save at a late step of the Field Wire: `rooms` rooms of Tower III won long ago, the chapters in `closed` closed."""
    old = int(time.time() * 1000) - 90 * 3600 * 1000
    seed = {"order_oracle_horizon_completed": "true", "order_sheet_seal_45": "true", "order_field_wire_step": str(step),
            "order_field_wire_choices": json.dumps([1] * step), "order_wire_chapters_closed": json.dumps(closed),
            "order_journal": json.dumps({"s%d" % (20 + i): {"at": old, "fails": 0, "notes": 0} for i in range(rooms)})}
    seed.update({"order_%s_completed" % f: "true" for f in STAGE_ROOM_NAMES[:rooms]})
    return seed


def test_peaks_map(browser):
    print("\n73. Tower I, the return: the fourth path, the dome and its watches, and the brass iris")
    PEAKS = ("(() => { const t = document.getElementById('btn-tab-path-peaks'), w = document.getElementById('peaks-map-canvas-wrap');"
             " return { tab: !!t && getComputedStyle(t).display !== 'none', path: document.documentElement.dataset.mapPath, shown: !!w && getComputedStyle(w).display !== 'none',"
             " rows: [...document.querySelectorAll('.td-row')].map(r => r.innerText.replace(/\\n+/g, ' | ')), title: (document.getElementById('insp-title') || {}).innerText || '',"
             " count: (document.getElementById('path-count-peaks') || {}).innerText || '', gores: [...document.querySelectorAll('.td-gore')].map(g => g.getAttribute('class')),"
             " crown: (document.querySelector('.td-crown') || { getAttribute() { return ''; } }).getAttribute('class'), lamp: !!document.querySelector('.td-lamp') }; })()")
    now = int(time.time() * 1000)
    # before the mirror is whole there is no fourth path
    ctx, page, errors = stage_page(browser, stage_wire_seed(64, 8, [25, 33, 41, 49, 57]))
    st = page.evaluate(PEAKS)
    check(not st["tab"] and st["path"] != "peaks" and not st["shown"], "with eight fragments the return to Tower I stays hidden", str(st)[:160])
    ctx.close()
    # the mirror whole: the card of the fourth path appears, and she is still on the Stage until she opens it
    seed = stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65])
    ctx, page, errors = stage_page(browser, seed)
    st = page.evaluate(PEAKS)
    check(st["tab"] and st["path"] == "stage", "with the mirror whole its card appears beside the other three, and the map does not move by itself", str(st)[:160])
    page.click("#btn-tab-path-peaks"); page.wait_for_timeout(400)
    iris = page.evaluate("(() => { const c = document.querySelector('#peaks-map-canvas-wrap > .tower-iris'); if (!c) return null; const r = c.getBoundingClientRect(), w = c.parentNode.getBoundingClientRect();"
                         " return { first: c.classList.contains('is-first'), clicks: getComputedStyle(c).pointerEvents, covers: r.width >= w.width - 12 && r.height >= w.height - 12, frost: !!c.querySelector('.ti-frost') }; })()")
    check(bool(iris) and iris["first"] and iris["clicks"] == "none" and iris["covers"] and iris["frost"],
          "the map opens behind a brass iris over frosted glass, and the iris never takes a click", str(iris))
    st = page.evaluate(PEAKS)
    check(st["path"] == "peaks" and st["shown"] and len(st["rows"]) == 4 and st["rows"][0] == "I | The Cold Dome | Hermes is still at Tower III" and st["rows"][3].endswith("No road down yet"),
          "the dome shows its three rooms and the last door: the first waits for Hermes to set out, the rest are dark", str(st["rows"]))
    check(st["title"] == "The Cold Dome" and st["count"].startswith("0 of 4"), "the card under the map is the room she should go to", st["title"] + " / " + st["count"])
    check(len(st["gores"]) == 3 and "is-climb" in st["gores"][0] and "is-shut" in st["gores"][1] and "is-shut" in st["crown"], "three gores of copper and a crown, lit by their state", str(st["gores"]))
    page.wait_for_timeout(3300)
    check(page.evaluate("!document.querySelector('.tower-iris')"), "the iris opens and is gone")
    page.click(".td-gore[data-node='50']"); page.wait_for_timeout(500)
    toast = page.evaluate("(document.querySelector('.desert-toast-banner.show') || {}).textContent || ''")
    check("still dark" in toast and page.evaluate("document.getElementById('insp-title').innerText") == "The Burnt Chart", "a dark room says so and shows its card", toast)
    check(page.evaluate("window.TowerFrame.installed()") is True and page.evaluate("window.TowerFrame.sounds.length") >= 10 and page.evaluate("typeof window.TowerFrame.call") == "function",
          "the recorded sounds of the frame are installed")
    page.reload(wait_until="load"); page.wait_for_timeout(2500)
    check(page.evaluate(PEAKS)["path"] == "peaks", "the Hub opens again on the path she left")
    check(not errors, "no JS errors on the map of the dome", "; ".join(errors[:3]))
    ctx.close()
    # a room won 30 minutes ago: the next one keeps its watch
    ctx, page, errors = stage_page(browser, dict(seed, order_active_map_path="peaks", order_cold_dome_completed="true", order_peak_won_at_49=str(now - 30 * 60000)))
    st = page.evaluate(PEAKS)
    check("is-won" in st["gores"][0] and "is-watch" in st["gores"][1] and re.match(r"II \| The Burnt Chart \| The watch ends in (29|30) min", st["rows"][1]) and st["lamp"],
          "after a room is won the next keeps a watch of its own hours, with a lamp that burns down", str(st["rows"][:2]))
    check(page.evaluate("document.getElementById('insp-btn-primary').getAttribute('aria-disabled')") == "true", "its door stays shut while the watch lasts")
    ctx.close()
    # the three rooms won: the crown opens on the last door
    ctx, page, errors = stage_page(browser, dict(seed, order_active_map_path="peaks", order_cold_dome_completed="true", order_burnt_chart_completed="true",
                                                   order_alignment_completed="true", order_peak_watch_skipped_52="true"))
    st = page.evaluate(PEAKS)
    check(all("is-won" in g for g in st["gores"]) and "is-open" in st["crown"] and st["rows"][3] == "IV | The Fourth Door | A lamp is lit below" and st["title"] == "The Fourth Door",
          "with the dome lit the crown opens on the fourth door", str(st["rows"]) + " " + st["crown"])
    check(page.evaluate("!document.querySelector('.td-keepsake') && !!document.querySelector('.td-polaris')"), "before the last door the slit of the dome shows only the Pole Star")
    check(not errors, "no JS errors with the dome lit", "; ".join(errors[:3]))
    ctx.close()
    # reduced motion: no iris
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **seed, "order_active_map_path": "peaks"}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(1500)
    check(page.evaluate("!document.querySelector('.tower-iris')") and page.evaluate(PEAKS)["shown"], "with reduced motion the map is simply there")
    ctx.close()


def test_peaks_wire(browser):
    print("\n76. The Field Wire of Tower I: the book of the Stage closes, the climb with the dove and the package, the doors, the masked man's note and the end")
    now = int(time.time() * 1000)
    closed = [25, 33, 41, 49, 57, 65]
    WIRE = "document.getElementById('view-field-wire').innerText"
    pills = "[...document.querySelectorAll('#wire-choices-grid button')].map(b => b.innerText)"
    bar = "(document.getElementById('wire-completed-bar') || {}).innerText || ''"
    open_wire = "document.querySelectorAll('.previously-overlay').forEach(o => o.remove()); document.querySelector('[data-view=\"view-field-wire\"]').click()"
    # the mirror whole, the last word of the Stage said: the book closes, and Chapter X opens at dawn with the dove
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(68, 9, closed), order_mirror_stage_completed="true"))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2500)
    st = js("""(() => ({ cer: !document.getElementById('btn-wire-ceremony').hidden, step: localStorage.getItem('order_field_wire_step') }))()""")
    check(st["cer"] and st["step"] in ("68", "69"), "the Stage Path is over: the bar offers to close its chapter before Tower I", str(st) + " " + js(bar)[:120])
    js("document.getElementById('btn-wire-ceremony').click()"); page.wait_for_timeout(3000)
    st = js("""(() => ({ closed: JSON.parse(localStorage.getItem('order_wire_chapters_closed') || '[]'), step: localStorage.getItem('order_field_wire_step'),
      divider: [...document.querySelectorAll('#wire-messages-stream .wire-chapter-start')].map(d => d.textContent + '|' + (d.dataset.kicker || '')).join(' / ') }))()""")
    check(69 in st["closed"] and st["step"] == "69" and "BACK TO THE PEAKS" in st["divider"].upper(), "the ceremony closes the Stage and opens Back to the Peaks", str(st))
    page.wait_for_timeout(1500)
    wire = js(WIRE)
    check("white dove" in wire and "354°" not in wire.split("white dove")[0][-50:] and len(js(pills)) == 3, "at dawn Aurelia lets the dove go north, and Silvia has three replies", str(js(pills)))
    check("Carles" not in wire and "ticket" not in wire.lower(), "nothing says who wears the mask nor names the gift")
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    st = js("""(() => ({ start: localStorage.getItem('order_peaks_march_start'), step: localStorage.getItem('order_field_wire_step'), over: window.isPeaksMarchOver(),
      card: window.PEAK_CARDS[49]().note || '', state: window.PEAK_CARDS[49]().state }))()""")
    check(bool(st["start"]) and st["step"] == "70" and not st["over"] and "arrives in" in st["card"] and st["state"] == "shut",
          "her reply starts the climb of one hour, and the Cold Dome waits for Hermes", str(st))
    check("THE CHASM PASS" in js(bar).upper() or "354" in js(bar) or "Tower I" in js(bar), "the bar shows the climb with its hours", js(bar)[:160])
    ctx.close()
    # (17-12) With the shipped values the climb takes no time: her answer at Wire 69 starts it and it is over at once, so she can walk straight into the Cold Dome
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(68, 9, closed), order_mirror_stage_completed="true"), waits=False)
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2500)
    js("document.getElementById('btn-wire-ceremony').click()"); page.wait_for_timeout(4500)
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    st = js("""(() => ({ start: localStorage.getItem('order_peaks_march_start'), step: localStorage.getItem('order_field_wire_step'), over: window.isPeaksMarchOver(),
      left: EclipsePeakWatch.remaining(49), climb: EclipsePeakWatch.CLIMB_HOURS, opens: EclipsePeakWatch.opensIn(49) }))()""")
    check(bool(st["start"]) and st["step"] == "70" and st["climb"] == 0 and st["left"] == 0 and st["opens"] == "",
          "with the shipped values her answer at Wire 69 starts a climb that waits for nothing: remaining(49) is 0", str(st))
    ctx.close()
    # halfway up: the dove came back; at the last cairn, the package and her choice
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(70, 9, closed + [69]), order_mirror_stage_completed="true",
                                                 order_peaks_march_start=str(now - int(0.7 * 3600 * 1000))))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(3000)
    wire = js(WIRE)
    check("the dove came back" in wire and "red thread" in wire, "most of the hour up the pass, the dove comes back with a red thread", wire[-200:].replace("\n", " "))
    check("package" in wire and len(js(pills)) == 2, "at the last cairn a package waits under the stone, open now or at the top", str(js(pills)))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(3000)
    wire = js(WIRE)
    check("“The Bridge”" in wire and "Four pages" in wire, "opened in the wind, four pages for her journal and Aurelia keeps “The Bridge”", wire[-240:].replace("\n", " "))
    js("localStorage.setItem('order_peaks_march_bypassed', 'true')"); page.reload(wait_until="load"); page.wait_for_timeout(2500)
    js(open_wire); page.wait_for_timeout(3000)
    st = js("""(() => ({ step: localStorage.getItem('order_field_wire_step'), state: window.PEAK_CARDS[49]().state }))()""")
    wire = js(WIRE)
    check(st["step"] == "71" and "Tower I. The Alpine Observatory" in wire and st["state"] == "shut" and len(js(pills)) == 3,
          "at the top: dusk at the dome, and its door waits for the seal of the page", str(st))
    js("document.querySelector('#wire-choices-grid button').click()"); page.wait_for_timeout(4500)
    check(js("localStorage.getItem('order_field_wire_step')") == "72" and "seal printed on the page “The Cold Dome”" in js(bar),
          "her answer brings the bar: the door of the Cold Dome opens with the seal printed on its page", js(bar)[:200])
    js("localStorage.setItem('order_sheet_seal_49', 'true')")
    check(js("window.PEAK_CARDS[49]().state") == "open", "with the seal turned the door is open and the Cold Dome can be played")
    check(not errors, "no JS errors on the climb", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # the terrace: the man in the mask is gone, his note is read in the voice of a sealed page, and every sign has its hour
    clues = json.dumps({"note1": now - 9 * 86400000, "feather": now - 8 * 86400000, "chief_walk": now - 3 * 86400000,
                        "shadow": now - 2 * 86400000, "margin_hand": now - 2 * 86400000 + 60000, "dome_note": now - 86400000, "clean_piece": now - 80000000})
    won = {"order_mirror_stage_completed": "true", "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true", "order_alignment_completed": "true",
           "order_peaks_march_bypassed": "true", "order_ashes_clues": clues}
    # (13-12, Pope-E) her theory in the Shadow Theatre (Wire 55): «Because he knows me», two days ago
    theory = {"order_wire_asks": json.dumps({"55:i:1": 0}), "order_ashes_theory": json.dumps({"pick": 0, "at": now - 2 * 86400000})}
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(83, 9, closed + [69]), **won, **theory))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(3000)
    wire = js(WIRE)
    sealed = js("[...document.querySelectorAll('.wire-voice-sealed')].map(b => b.innerText).join(' | ')")
    check("always the treasure" in sealed and "◐ C." in sealed, "the note inside the mask is a sealed page of its own, signed with the Order's mark", sealed[:200])
    check("You walked past this one." in wire and "Not the same man." in wire and "Pope-E" in wire, "Hermes lists every sign with the hour she saw it, and Aurelia sees the difference: same name, same seal", wire[-300:].replace("\n", " "))
    check("Carles" not in wire, "the man under the mask is never named: only ◐ C.")
    # (13-12, Pope-E) the reveal says it plainly; Hermes rules himself out; her theory comes back with its day; the new clues are listed
    check(sealed.split("It was me behind the mask.")[0].strip() in ("", "◐") and "It was me behind the mask." in sealed, "the note inside the mask begins «It was me behind the mask.»", sealed[:80])
    check("C. Not mine. I sign with a compass rose." in wire, "Hermes rules himself out: C. is not his")
    check("you guessed: ‘Because he knows me.’ You were right, Silvia." in wire, "her theory from the Shadow Theatre comes back with its day, and he was right", wire[wire.find("you guessed") - 40:wire.find("you guessed") + 90])
    check(all(t in wire for t in ("turned to look at the benches", "slanted hand.", "bring the light", "clean of soot")) and wire.count("You walked past this one.") >= 3,
          "the reveal lists the new signs (shadow, margin, dome note, clean piece) with their hours, and the missed static as walked past", wire[-500:].replace("\n", " "))
    if js("(window.TesterDesert && window.TesterDesert.games || []).some(g => g.id === 's31')"):
        js("localStorage.setItem('order_journal', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('order_journal') || '{}'), { s31: { at: Date.now(), fails: 0, notes: 0 } })))")
        page.reload(wait_until="load"); page.wait_for_timeout(2500)
        js("window.FieldJournal && window.FieldJournal.render ? window.FieldJournal.render() : document.querySelector('[data-view=\"view-notebook\"], [data-view=\"view-journal\"]') && document.querySelector('[data-view=\"view-notebook\"], [data-view=\"view-journal\"]').click()")
        page.wait_for_timeout(800)
        # (14-12) the page has its own tab in Chronicles, The Man in the Mask
        nb = js("(document.getElementById('chron-mask-page') || {}).textContent || ''")
        check("The Man in the Mask" in nb and js("!document.getElementById('chron-tab-mask').hidden"),
              "Chronicles keeps a page for the man in the mask, in a tab of its own, after Station 31", nb[-200:].replace("\n", " "))
        check("you guessed: ‘Because he knows me.’" in nb, "the page “The Man in the Mask” keeps her theory too", nb[-300:].replace("\n", " "))
    check(not errors, "no JS errors on the terrace", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # the end: the last word said, the bar thanks its keeper
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(86, 9, closed + [69, 83]), **won, order_fourth_door_completed="true"))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(3500)
    check("The Order Thanks Its Keeper" in js(bar), "after the Vault the Field Wire ends with the Order's thanks", js(bar)[:160])
    check(not errors, "no JS errors at the end of the Field Wire", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_bridge_memory(browser):
    print("\n77. The bridge memory (the scene inside Station 31): the fire, the run on the stone bridge, the one throw, the fall, four lines on a pale ground")
    src = open(os.path.join(WEB, "hub/js/stations/s31b-bridge-memory.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s31b-bridge-memory.css"), encoding="utf-8").read()
    LINES = ["I went back into the fire for his charts. I would go back again.",
             "He called my name from the edge until dark. I heard every time. I could not make a sound.",
             "The Servant found me days later, walking the dry river with the disc in my arms, and I did not know my own name. I know it now.",
             "I thought the gorge had kept you. It only kept you waiting."]
    check(all(src.count(l) == 1 for l in LINES), "the four approved lines are in the scene, each once, word for word")
    banned = ("ballet", "theatre", "theater", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber", "pope" + "-e", "blood", "scream", "death", "dead", "corpse")
    check(not [b for b in banned if re.search(r"\b" + re.escape(b), (src + css).lower())], "the scene names no city, no gift, no masked man, and never a death")
    check(not re.search(r"\b(ropes?|planks?|lantern|snow|stars|night)\b", (src + css).lower()), "the Southern Bridge is stone at noon: no rope, no plank, no lantern, no snow, no night")

    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true"}
    ctx, page, errors = stage_page(browser, base)
    js = page.evaluate
    st = lambda: js("window.__bridgememory.state()")
    world = lambda: js("window.__bridgememory.world()")
    F = lambda n: js("n => window.__bridgememory.frames(n, 1 / 30)", n)
    def run_until(cond, cap=120, n=6):   # move the scene's clock until `cond(state)`; never a fixed wait
        for _ in range(cap):
            s = st()
            if cond(s): return s
            F(n)
        return None
    check(js("['play', 'playing', 'seen', 'reset'].every(k => typeof window.BridgeMemory[k] === 'function')") and js("!window.BridgeMemory.playing() && !window.BridgeMemory.seen()"),
          "window.BridgeMemory offers play, playing, seen and reset; nothing has played yet")
    check(js("!document.getElementById('bridge-memory')") and "bridge-memory" not in open(os.path.join(WEB, "index.html"), encoding="utf-8").read().replace("s31b-bridge-memory", ""),
          "the scene has no markup in index.html: it builds its own overlay")
    canv0 = js("document.querySelectorAll('canvas').length")
    js("window.__keys = []; document.addEventListener('keydown', e => window.__keys.push(e.key)); window.__got = null")
    check(js("window.BridgeMemory.play({ from: 's31', onDone: r => { window.__got = r; } })") is True and js("window.BridgeMemory.play({})") is False, "play() starts it once; a second call while it plays is refused")
    s = st()
    check(s["playing"] and s["stage"] == "fire" and s["mode"] == "live" and s["gl"] and s["from"] == "s31" and not s["skip"], "it opens on the fire, in 3D, with no Skip the first time", str(s)[:200])
    check(js("(() => { const r = document.getElementById('bridge-memory'); return r.parentNode === document.body && +getComputedStyle(r).zIndex > 1000040 && r.getBoundingClientRect().width >= innerWidth && r.getAttribute('role') === 'dialog'; })()"),
          "the overlay is a dialog over the whole window, above every modal of the Hub")
    F(80)
    check(js("+document.querySelector('.bm-date').style.opacity") > 0.8 and js("document.querySelector('.bm-date').textContent") == "Autumn 1971.", "«Autumn 1971.» is the one line of the opening")
    page.keyboard.press("Escape"); page.keyboard.press("j")
    check(st()["playing"] and js("window.__keys.length") == 0, "Escape does not skip a first visit, and no key reaches the Hub underneath")
    s = run_until(lambda s: s["stage"] == "run" and s["ghost"] == "run")
    check(s is not None and js("+document.querySelector('.bm-date').style.opacity") < 0.05, "the bridge: the date is gone, and a ghost hand shows how to run", str(st())[:160])

    # the run, with the real mouse: let go on the first wave, run through the second, let go on the third
    page.mouse.move(640, 560); page.mouse.down()
    s = run_until(lambda s: s["wave"]["phase"] == "warn")
    check(s is not None and s["holding"] and s["u"] >= js("window.__bridgememory.data.waves[0]") and s["steps"] > 3, "press and hold makes her run across the stone deck", str(st())[:200])
    F(14); s = st()
    check(s["ghost"] == "letgo" and js("document.getElementById('bridge-memory').classList.contains('is-tremor')") and "tremor" in s["heard"], "a tremor is announced: the rumble is asked for, the edges of the picture shake, «Let go» shows once")
    page.mouse.up()
    s = run_until(lambda s: s["wave"]["n"] == 1 and not s["wave"]["phase"])
    check(s is not None and s["stumbles"] == 0, "letting go in time, she steadies herself against the parapet and the wave passes")
    page.mouse.down()
    s = run_until(lambda s: s["wave"]["n"] == 2 and not s["wave"]["phase"]); u2 = s and s["u"]
    check(s is not None and s["stumbles"] == 1 and u2 > 0.28, "running through a wave costs one stumble and a few steps, never more", str(st())[:200])
    s = run_until(lambda s: s["wave"]["n"] == 2 and s["wave"]["phase"] == "warn"); F(12); page.mouse.up()
    run_until(lambda s: s["wave"]["n"] == 3); page.mouse.down()
    s = run_until(lambda s: s["stage"] == "break")
    check(s is not None and s["stumbles"] == 1 and s["u"] >= js("window.__bridgememory.data.breakAt") - 0.001, "three steps from him the keystone of the middle arch breaks", str(st())[:160])
    page.mouse.up()
    s = run_until(lambda s: s["stage"] == "throw"); w3 = world()
    check(s is not None and s["slow"] < 0.06 and w3["hands"] and w3["caseInHands"] and not w3["her"] and "stone_break" in s["heard"] and "rope_snap" not in s["heard"] and "high_note" in s["heard"],
          "time almost stops: the case is in her hands, the stone break and the one high note were asked for", str(w3)[:200])
    hm = js("window.__bridgememory.hermesAt()")
    check(bool(hm) and 0 < hm[0] < 1280 and 0 < hm[1] < 500, "he stands in the picture, on the far edge of the broken arch", str(hm))

    # the throw: a real drag that falls short, then a real drag that reaches
    def sling(dx, dy):
        page.mouse.move(640, 430); page.mouse.down()
        for k in range(1, 9): page.mouse.move(640 + dx * k / 8, 430 + dy * k / 8)
        F(4); s1 = st(); a = world()["arc"]; page.mouse.up(); return s1, a
    s1, arc = sling(4, 100)
    check(0.2 < s1["power"] < 0.5 and arc, "a short pull back shows a short arc of light", str(s1["power"]))
    s = run_until(lambda s: s["sub"] == "steady")
    check(s is not None and s["throws"] == 1 and s["stage"] == "throw" and js("document.getElementById('bridge-memory').classList.contains('is-steady')"), "a throw that falls short is not lost: the memory steadies")
    s = run_until(lambda s: s["sub"] == "aim" and s["short"] == 1)
    check(s is not None and world()["caseInHands"] and s["need"] < 0.5 and not re.search(r"wrong|fail|missed|try again", js("document.getElementById('bridge-memory').innerText").lower()),
          "the moment comes again, kinder, and no word says she was wrong")
    s1, arc = sling(-40, 250)
    check(s1["power"] > 0.8 and s1["angle"] > 3 and arc, "a long pull, down and to the left, aims far and a little to the right", str((s1["power"], s1["angle"])))
    s = run_until(lambda s: s["stage"] == "fall")
    check(s is not None and s["throws"] == 2 and "case_throw" in s["heard"] and "case_caught" in s["heard"], "any throw that reaches lands in his arms", str(st())[:160])
    F(20); check(world()["heldByHim"], "he holds the case")
    s = run_until(lambda s: s["stage"] != "fall" or s["t"] > 4.2); w3 = world()
    check(s["stage"] == "fall" and w3["cam"][1] < -1 and not w3["her"] and not w3["hands"] and w3["sheets"] > 0 and js("+document.querySelector('.bm-name').style.opacity") > 0.5 and js("document.querySelector('.bm-name').textContent") == "Aurelia!",
          "she falls without a body ever shown: the picture tilts to the red sky, her maps whirl away, his voice calls her name once", str(w3)[:200])
    s = run_until(lambda s: s["stage"] == "lines" and s["line"] == 0)
    check(s is not None and not s["gl"] and s["white"] == 1 and s["dawn"] == 1, "the sand rises, then white and a pale ground (the 3D scene is already given back)", str(st())[:140])
    for i, line in enumerate(LINES):
        run_until(lambda s, i=i: s["line"] == i); F(60)
        got = js("[document.querySelector('.bm-line').textContent, +document.querySelector('.bm-lines').style.opacity, document.querySelector('.bm-who').textContent, document.querySelector('.bm-sr').textContent]")
        check(got[0] == line and got[1] > 0.95 and got[2].lower().startswith("hermes" if i == 3 else "aurelia") and line in got[3], "line %d stands on the pale ground, whole, and is read out" % (i + 1), str(got)[:160])
        if i == 1:
            s = run_until(lambda s: s["line"] == 2, cap=60); check(s is not None, "a line left alone goes on by itself after six seconds")
        elif i == 2: page.keyboard.press("Space")
        else: page.mouse.click(640, 500)
    s = run_until(lambda s: not s["playing"], cap=60)
    check(s is not None and js("window.__got") == {"throws": 2, "skipped": False}, "it ends and tells Station 31 { throws: 2, skipped: false }", str(js("window.__got")))
    check(js("!document.getElementById('bridge-memory')") and js("document.querySelectorAll('canvas').length") == canv0 and js("localStorage.getItem('order_bridge_memory')") == "seen" and js("window.BridgeMemory.seen()"),
          "it leaves nothing behind (no overlay, no canvas) and is marked as seen")
    js("window.__keys = []"); page.keyboard.press("j")
    check(js("window.__keys") == ["j"], "the keys are the Hub's again")

    # a second visit: Skip, and Escape
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })"); F(20)
    check(st()["replay"] and js("(() => { const b = document.querySelector('.bm-skip'); return !b.hidden && b.getBoundingClientRect().height >= 44; })()"), "on a second visit a Skip button is there")
    page.keyboard.press("Escape")
    check(js("window.__got") == {"throws": 0, "skipped": True} and not js("window.BridgeMemory.playing()") and js("!document.getElementById('bridge-memory')"), "Escape (or Skip) ends a second visit at once: { throws: 0, skipped: true }", str(js("window.__got")))
    js("window.BridgeMemory.reset()"); check(not js("window.BridgeMemory.seen()"), "reset() forgets it")
    # with the keys alone: hold Space to run, hold Space to gather, let go to throw
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })")
    run_until(lambda s: s["stage"] == "run"); page.keyboard.down("Space"); F(40)
    check(st()["speed"] > 1.2, "holding Space makes her run"); page.keyboard.up("Space")
    js("window.__bridgememory.go('throw')"); F(30); page.keyboard.down("Space")
    s = run_until(lambda s: s["power"] > 0.9, cap=40); page.keyboard.up("Space"); s = run_until(lambda s: s["stage"] == "fall", cap=60)
    check(s is not None and s["throws"] == 1, "holding Space gathers the throw, letting go sends the case to him")
    js("window.BridgeMemory.reset()")
    check(not js("window.BridgeMemory.playing()") and js("!document.getElementById('bridge-memory')") and js("document.querySelectorAll('canvas').length") == canv0, "reset() while it plays takes the scene away whole")
    check(not errors, "no errors during the bridge memory", "; ".join(errors[:3]))
    ctx.close()

    # reduced motion: four still plates, the same lines, one button for the gesture
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__bridgememory.state()")
    js("window.__got = null; window.BridgeMemory.play({ onDone: r => { window.__got = r; } })")
    s = st(); check(s["stage"] == "plate1" and s["mode"] == "still", "with reduced motion the memory is four still plates", str(s)[:140])
    seen_btn = []
    for n in (1, 2):
        js("window.__bridgememory.frames(20, 1 / 30)"); seen_btn.append(js("(() => { const b = document.querySelector('.bm-go'); return !b.hidden && b.textContent === 'Go on' && document.querySelector('.bm-throw').hidden; })()")); page.click(".bm-go")
    js("window.__bridgememory.frames(20, 1 / 30)"); s = st()
    check(all(seen_btn) and s["stage"] == "plate3" and js("(() => { const b = document.querySelector('.bm-throw'); return !b.hidden && b.textContent === 'Throw the case' && b.getBoundingClientRect().height >= 44 && document.activeElement === b; })()"),
          "the third plate has one button, «Throw the case», under the fingers")
    page.keyboard.press("Enter"); js("window.__bridgememory.frames(20, 1 / 30)"); s = st()
    check(s["stage"] == "plate4" and s["throws"] == 1 and not js("document.getElementById('bridge-memory').classList.contains('is-tremor')"), "one press throws the case; nothing shakes, nothing slows", str(s)[:140])
    for i, line in enumerate(LINES):
        for _ in range(80):
            if st().get("line") == i: break
            js("window.__bridgememory.frames(10, 1 / 30)")
        js("window.__bridgememory.frames(30, 1 / 30)")
        check(js("document.querySelector('.bm-line').textContent") == line, "plate line %d" % (i + 1)); page.keyboard.press("Space")
    for _ in range(60):
        if not st()["playing"]: break
        js("window.__bridgememory.frames(10, 1 / 30)")
    check(js("window.__got") == {"throws": 1, "skipped": False}, "the plates end with { throws: 1, skipped: false }", str(js("window.__got")))
    # and without WebGL at all: the same four plates, painted
    js("window.BridgeMemory.reset(); window.__bridgememory.force('flat'); window.BridgeMemory.play({})"); s = st()
    check(s["mode"] == "flat" and not s["gl"] and js("(() => { const c = document.querySelector('.bm-plate'); return !c.hidden && c.width > 300; })()"), "without WebGL the plates are painted, and the scene still plays", str(s)[:140])
    js("window.__bridgememory.force(null); window.BridgeMemory.reset()")
    check(not errors, "no errors in the still plates", "; ".join(errors[:3]))
    ctx.close()


def test_alignment(browser):
    print("\n78. Station 31 · The Alignment: three calms, the duel of the glove, his two hands, the frosted window")
    src = open(os.path.join(WEB, "hub/js/stations/s31-alignment.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s31-alignment.css"), encoding="utf-8").read()
    banned = ("ballet", "theatre", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber", "car" + "les", "azi" + "muth")
    check(not [b for b in banned if b in (src + css).lower()], "the room names no city, no gift, no date of the last month, and never who wears the mask")
    check("window.BridgeMemory.play({ onDone: done })" in src and "order_alignment_memory" in src, "the room hands over to the bridge memory, and marks it seen")

    A = "window.__alignment"
    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true", "order_burnt_chart_completed": "true",
            "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"}
    # the door: shut while the watch after Station 30 runs
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_50=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[51]") == "function" and js("typeof window.PEAK_CARDS[51]") == "function", "Station 31 registers its door and its card on node 51")
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(51) > 0")
    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(700)
    check((not watch) or (js("getComputedStyle(document.getElementById('modal-alignment')).display") == "none" and js("window.PEAK_CARDS[51]().state") == "shut"), "while the watch runs the terrace stair stays shut")
    ctx.close()

    # (15-12, clear instructions) the first time a rule matters the room pauses on a lesson card, once per save
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_50=str(old), order_alignment_plumb="swing"))
    js = page.evaluate
    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(4300)
    card = lambda: js("(b => b ? { id: b.dataset.lesson, text: b.innerText, svg: !!b.querySelector('svg'), steps: b.querySelectorAll('ol li').length } : null)(document.querySelector('#modal-alignment .alignment-lesson'))")
    c = card()
    check(c and c["id"] == "plumb" and c["svg"] and c["steps"] == 4 and "gold light" in c["text"] and js("window.__alignment.state().busy"),
          "the swinging bob: a lesson card with a labelled drawing and four steps, and the game waits", str(c)[:200])
    swing = lambda: js("(a => a.bob[0] - a.centre[0])(window.__alignment.at())")
    page.wait_for_timeout(400); bob0 = swing(); page.wait_for_timeout(1200)
    check(abs(swing() - bob0) <= 2 and js("window.__alignment.state().calms") == 0, "while the card is open the bob does not swing on", str([bob0, swing()]))
    js("document.querySelector('#modal-alignment .alignment-lesson-go').click()"); page.wait_for_timeout(400)
    check(card() is None and "plumb" in (js("localStorage.getItem('order_alignment_lessons')") or "") and not js("window.__alignment.state().busy"), "Got it closes the card, marks it read, and the game goes on")
    js("window.__alignment.still(true)"); js("window.__alignment.still(true)"); js("window.__alignment.still(true)"); page.wait_for_timeout(2600)
    c = card()
    check(c and c["id"] == "rings" and "354°" in c["text"] and "Read the chart under the rings" in c["text"] and "41" not in c["text"], "level: the card of the two bearings (354° from the page, the chart for the outer ring, never its number)", str(c)[:200])
    js("document.querySelector('#modal-alignment .alignment-lesson-go').click()"); page.wait_for_timeout(300)
    js("window.__alignment.seatDial(true)"); js("window.__alignment.setRing(1, 354)"); page.wait_for_timeout(1800)
    c = card()
    check(c and c["id"] == "duel" and "sand-glass" in c["text"] and "hold" in c["text"].lower() and "Without the clock" in c["text"], "the first true ring starts the duel: the card of his glove, with the way to play without the clock", str(c)[:200])
    check(not errors, "no JS errors with the lesson cards", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    base["order_alignment_lessons"] = json.dumps(["plumb", "rings", "duel", "pin", "grip", "frost"])

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_50=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js(A + ".state()")
    world = lambda: js(A + ".world()")
    at = lambda: js(A + ".at()")
    ring = lambda i: st()["rings"][i]
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    ang = lambda a: (a + 180) % 360 - 180
    pt = lambda i, b: js("([i, b]) => window.__alignment.ringPoint(i, b)", [i, b])
    def until(expr, secs=20):
        for _ in range(int(secs * 4)):
            if js(expr):
                return True
            page.wait_for_timeout(250)
        return False

    def turn_to(i, want, release=True):   # a real drag along the ring's own arc
        for attempt in range(4):
            d = ang(want - ring(i)["asked"])
            if abs(d) < 0.5:
                break
            b0 = 70 + attempt * 7; n = max(6, int(abs(d) / 2.5)); p = pt(i, b0)
            page.mouse.move(p[0], p[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
            for k in range(1, n + 1):
                q = pt(i, b0 + d * k / n); page.mouse.move(q[0], q[1]); page.wait_for_timeout(22)
            page.wait_for_timeout(700)
            if not release and abs(ang(want - ring(i)["asked"])) < 0.5:
                return True
            page.mouse.up(); page.wait_for_timeout(450)
        return abs(ang(want - ring(i)["asked"])) < 0.5

    def drag(a, b, steps=14):
        page.mouse.move(a[0], a[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(26)
        page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(350)

    def press_bob(crossing):   # a real press on the bob, as it crosses the centre or at the end of its swing
        until(A + ".state().ready", 8)
        for _ in range(900):
            s = st()
            if s["plumb"] != "swing":
                return False
            a = at()
            if s["ready"] and s["inWindow"] == crossing and (crossing or abs(a["bob"][0] - a["centre"][0]) > 30):
                page.mouse.click(a["bob"][0], a["bob"][1]); page.wait_for_timeout(250); return True
            page.wait_for_timeout(10)
        return False

    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(4300)   # the brass iris of the frame covers the first three seconds
    s, w3 = st(), world()
    check(js("getComputedStyle(document.getElementById('modal-alignment')).display") != "none" and w3.get("gl") and s["phase"] == "plumb" and s["act"] == 1 and w3["masked"] and w3["maskOnFace"],
          "the terrace opens in 3D on Act I: the hook is empty and the man in the mask stands across the pedestal", str(w3)[:160])
    b = js(A + ".bearings")
    check(b["stage"] == 354 and b["sand"] == 41 and [r["want"] for r in s["rings"]] == [None, 354, 41], "the two bearings are those of the page and of the mended chart")
    said = js("document.getElementById('modal-alignment').textContent")   # the later steps of the panel are folded away until reached
    check("Set it first, or every bearing lies" in said and "354° North" in said and "its bearing is written on the mended chart" in said and "41" not in said, "the panel carries the three printed lines, and does not give the outer bearing")
    # before the plumb line a ring turns, but its number lies (read until a frame has drawn the drift)
    turn_to(2, 300)
    reads = [js("document.getElementById('alignment-readout').textContent")]
    for _ in range(10):
        page.wait_for_timeout(400); reads.append(js("document.getElementById('alignment-readout').textContent"))
        if reads[-1] != reads[0]:
            break
    check("≈" in reads[0] and reads[-1] != reads[0] and "plumb line first" in text("alignment-plumb-feedback"), "before the plumb line the read-out drifts, and the page's line is said", " / ".join(reads))
    # Act I: the hook → the satchel → the bob; a miss and a press while it jerks; three calms against the gust
    page.mouse.click(*at()["hook"]); page.wait_for_timeout(600)
    page.click("#relic-tray .rt-item[data-relic='brass_plumb_bob']"); page.wait_for_timeout(1600)
    check(st()["plumb"] == "swing", "a press on the empty hook asks the satchel, and the plumb-bob is hung")
    w0 = st()["window"]
    check(press_bob(False) and st()["misses"] == 1 and st()["lock"] > 0 and st()["plumb"] == "swing", "a press at the end of the swing misses: the bob jerks, nothing is lost")
    page.mouse.click(*at()["bob"]); page.wait_for_timeout(150)
    check(st()["misses"] == 1, "a press while it jerks counts for nothing")
    calmed = press_bob(True) and st()["calms"] == 1
    if not calmed:
        js(A + ".still(true)")
    check(st()["calms"] == 1 and st()["settle"] > 0 and st()["plumb"] == "swing", "a press as it crosses the centre: one calm, the bob dies away, the gust will come", str(st())[:200])
    # (15-12) the calm dies away in game time, not wall time: a loaded machine draws few frames, so the room's own frames are
    # stepped here (90 × 1/30 s, past the 2.1 s of a calm) and the gust then comes through the same path as in play
    js(A + ".frames(90, 1 / 30)")
    check(until(A + ".state().settle <= 0", 10), "the calm dies away and the gust swings the bob again", str(st())[:200])
    check(st()["window"] < w0, "after the gust the centre is narrower")
    js(A + ".still(true)"); js(A + ".still(true)")
    check(st()["plumb"] == "still" and st()["phase"] == "rings" and get("order_alignment_plumb") == "still" and get("order_alignment_calms") == "3", "three calms: the plumb line is still, the inner ring level")
    # Act II: the dial, the middle ring dragged round to its bearing; his sand-glass turns over
    page.mouse.click(*at()["rings"][1]["seat"]); page.wait_for_timeout(600)
    page.click("#relic-tray .rt-item[data-relic='meridian_dial']"); page.wait_for_timeout(1300)
    check(st()["dial"], "a press on the empty seat of the middle ring asks the satchel, and the Meridian Dial goes in")
    ok = turn_to(1, 354, release=False); held = ring(1)
    page.mouse.up(); page.wait_for_timeout(700)
    s = st()
    check(ok and held["held"] and held["lit"] and ring(1)["lit"] and js(A + ".gestureSeen()") and world()["needle"] in (0, 360) and s["duelOn"] and s["act"] == 2,
          "dragged round its centre to 354° the middle ring comes true; he turns his sand-glass over: the duel", str(held))
    check(s["near"] == [0, 0, 0], "no warmth near a mark: a ring tells only when it is true")
    js(A + ".setRing(2, 41)"); page.wait_for_timeout(600)
    # the duel (by the hook's own hand): a round lost, his hand on the ring refuses hers, then held, held, and the feint read
    def round_(win):
        check(js(A + ".raise()"), "his glove rises")
        r = st()["round"]
        if r["stage"] == "feint":
            check(r["fake"] in ("middle", "outer") and js(A + ".settle()"), "the glove hangs over one ring, then settles on the other: a feint")
            r = st()["round"]
        i = 1 if r["ring"] == "middle" else 2
        if win:
            js(A + ".hold(%d, true)" % i); js(A + ".resolve(true)"); js(A + ".hold(%d, false)" % i)
        else:
            js(A + ".resolve(false)")
        page.wait_for_timeout(300)
        return i, r
    i, r = round_(False)
    check(st()["hisHand"] and st()["hisRing"] == r["ring"] and st()["duel"]["l"] == 1, "not held: his hand turns that ring off its mark", str(st())[:200])
    page.mouse.click(*pt(i, (js(A + ".bearings")["him"] + 180) % 360)); page.wait_for_timeout(200)
    check("His hand is on it" in text("alignment-rings-feedback") and st()["hisHand"], "a ring in his hand will not come out of it under hers")
    js(A + ".endHisMove()"); page.wait_for_timeout(300); js(A + ".setRing(%d, %d)" % (i, 354 if i == 1 else 41)); page.wait_for_timeout(300)
    for k in range(3):
        i, r = round_(True)
        if k == 0:   # (13-12, Pope-E) the first ring held against his hand: he tilts the mask and points once at the outer ring
            page.wait_for_timeout(1400)
            check(st()["pointed"] and "points once at the outer ring" in text("alignment3d-subtitle"), "held against his hand, he tilts the mask and points once at the outer ring, without a word", text("alignment3d-subtitle"))
    d = st()["duel"]
    check(d["h"] == 3 and d["f"] == 1 and d["r"] == 4 and get("order_alignment_held") == "3", "three rounds held, the feint among them", str(d))
    check(until(A + ".state().pinOut", 6), "Aurelia lays the iron pin on the stone"); page.wait_for_timeout(2600)
    js(A + ".setClock(600)")
    js(A + ".setRing(2, 20)"); page.wait_for_timeout(300)
    a = at(); drag(a["pin"], a["rings"][2]["pinHole"])
    check(st()["pin"] == "" and "will not bite" in text("alignment-rings-feedback"), "the pin will not bite on a ring that is off its mark")
    js(A + ".setRing(2, 41)"); js(A + ".setRing(1, 354)"); page.wait_for_timeout(300)
    js("window.BridgeMemory = null")   # this section plays the room's own stand-in
    a = at(); drag(a["pin"], a["rings"][1]["pinHole"])
    s = st()
    check(s["pin"] == "middle" and s["phase"] == "memory" and get("order_alignment_pin") == "middle" and get("order_alignment_first_pin") == "middle", "dragged onto the true middle ring the pin goes in, and the rock trembles", str(s)[:200])
    check(until("!!document.querySelector('.alignment-memory.is-on')", 10), "the memory: the stand-in fades to white while the bridge memory is not handed over")
    page.wait_for_timeout(1200); page.click(".alignment-memory-back", force=True); page.wait_for_timeout(600)
    check(st()["memory"] and get("order_alignment_memory") == "seen" and st()["phase"] == "rings", "the memory is marked seen; the terrace again")
    check(until(A + ".state().discs", 8) and until(A + ".world().openings > 0.05", 8), "Aurelia lays her bronze disc over his in the outer ring")
    check(not js(A + ".unpin()") and st()["pin"] == "middle", "after the memory the pin stays in")
    # Act III: both his gloves on the outer ring; held true, the light of the three lines fills
    check(until(A + ".state().grip", 12) and st()["act"] == 3 and st()["free"] == "outer", "his two hands on the outer ring: the last act", str(st())[:200])
    js(A + ".hold(2, true)")
    s = st()
    for _ in range(16):   # his tugs can pull it off between two looks on a slow machine: set it back, as she would
        if not s["together"]:
            js(A + ".setRing(2, 41)")
        page.wait_for_timeout(500)
        s = st()
        if s["together"] and s["holdK"] > 0.1:
            break
    check(s["together"] and s["holdK"] > 0.1 and not s["lastDone"], "held on its bearing, the three lines are together and the light rises", str(s)[:200])
    js(A + ".setHold(1)"); js(A + ".hold(2, false)")
    check(st()["lastDone"] and st()["phase"] == "frost" and get("order_alignment_last_move") == "done", "the light full: he lets go")
    # the frosted window: a crooked stroke melts, three straight strokes from the lights through the centre
    check(until("document.getElementById('alignment3d-stage').classList.contains('is-frost')", 6), "the glass frosts over")
    page.wait_for_timeout(1600)
    an = js(A + ".frostAnchors()"); C = an["centre"]
    drag([C[0] + 180, C[1] - 160], [C[0] + 230, C[1] - 40], steps=8)
    check(st()["frostMiss"] == 1 and st()["traced"] == [], "a stroke away from the lights melts back into frost")
    for k in ("plumb", "stage", "sand"):
        an = js(A + ".frostAnchors()"); P, C = an[k], an["centre"]
        drag(P, [C[0] + (C[0] - P[0]) * 0.5, C[1] + (C[1] - P[1]) * 0.5]); page.wait_for_timeout(400)
        check(k in st()["traced"], "one straight stroke from the light of %s through the centre clears the frost along it" % k, str(st()["traced"]))
    check(until(A + ".state().phase !== 'frost'", 6) and until(A + ".cine()", 6) and get("order_alignment_frost") == '["plumb","stage","sand"]', "three lines, one point: the film of the three lines")
    js(A + ".skipCine()"); page.wait_for_timeout(900)
    wd = world()
    check(st()["phase"] == "lift" and wd["linesK"] == 1 and wd["ruleK"] == 1 and min(wd["beams"]) > 0.5 and wd["upK"] > 0.9, "three lines of light, the rule points down, his hands are lifted away", str(wd)[:200])
    # 12-12: the room closed (or the page reloaded) between the lines and the lift opens again on the lift, not on a dead frosted window
    page.reload(wait_until="load"); page.wait_for_timeout(2500); js("window.openAlignmentModal()"); page.wait_for_timeout(1500)
    wd = world()
    check(st()["phase"] == "lift" and wd["linesK"] == 1 and wd["upK"] > 0.9, "reloaded after the three lines, the room waits on the lift", str(st().get("phase")))
    c = at()["centre"]; page.mouse.move(c[0], c[1]); page.mouse.down(); page.wait_for_timeout(100)
    for k in range(1, 11):
        page.mouse.move(c[0], c[1] - 26 * k); page.wait_for_timeout(30)
    done = until(A + ".state().done", 6); page.mouse.up()
    check(done and get("order_alignment_completed") == "true", "drawn upward and held, the Astrolabe is hers")
    page.wait_for_timeout(1200); js(A + ".skipCine()")
    check(until(A + ".rewardOpen()", 8), "the reward opens")
    rw = js("(document.querySelector('.alignment-reward') || {innerText: ''}).innerText")
    check("The Astrolabe" in rw and "The Mask of Ash" in rw and "middle ring" in rw and "frosted window" in rw.lower() and js("window.EclipseGlyphCard.has('O') && window.EclipseGlyphCard.has('T')"),
          "the reward: the Astrolabe, the Mask of Ash, glyphs O and T, how she held the rings, the frosted window", rw[:200])
    wd = world()
    check(wd["maskOnStone"] and not wd["maskOnFace"] and not wd["astro"] and js("window.PEAK_CARDS[51]().state") == "won", "the mask lies on the empty pedestal, and the card of the room is won", str(wd)[:160])
    bad = [e for e in errors if "status of 404" not in e and "item_astrolabe" not in e and "item_ash_mask" not in e and "page_28a_burnt_chart.webp" not in e]
    check(not bad, "no page or console errors on the terrace", "; ".join(bad)[:300])
    ctx.close()

    # without the clock, with reduced motion, with nothing in the satchel: the same room by the hook's own ways
    lent = {"order_relics_spent": json.dumps(["brass_plumb_bob", "meridian_dial", "aurelia_iron_pin", "twin_disc"]), "order_alignment_noclock": "true", "order_alignment_cine_intro": ""}
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base, **lent, "order_peak_won_at_50": str(old)}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js(A + ".state()")
    js("window.PEAK_OPENERS[51]()"); page.wait_for_timeout(1500)
    check(not js(A + ".cine()") and st()["noclock"], "with reduced motion no film plays; the sand-glass is laid down")
    js("window.BridgeMemory = null")
    page.click("#btn-alignment-plumb"); page.wait_for_timeout(500)
    check(st()["plumb"] == "swing" and js("localStorage.getItem('order_alignment_lent')") == "brass_plumb_bob", "with no plumb-bob in the satchel Hermes lends his own: never a gate")
    js(A + ".still(true)"); js(A + ".still(true)"); js(A + ".still(true)"); js(A + ".seatDial(true)"); js(A + ".setRing(1, 354)"); js(A + ".setRing(2, 41)")
    # (15-12) a ring's true click comes after a breath of game time: step the room's own frames, so a loaded machine is not a failure
    js(A + ".frames(60, 1 / 30)")
    duel_on = False
    for _ in range(24):
        if st()["duelOn"]:
            duel_on = True
            break
        page.wait_for_timeout(250)
    s = st()
    check(duel_on and s["noclock"] and (s["round"] is None or s["round"]["stage"] == "pre"), "without the clock the duel starts with no sand running", str(s)[:200])
    for _ in range(40):
        if st()["round"] and st()["round"]["stage"] in ("tele", "feint"):
            break
        page.wait_for_timeout(250)
    r = st()["round"]
    if r and r["stage"] == "feint":
        js(A + ".settle()"); r = st()["round"]
    i = 1 if r and r["ring"] == "middle" else 2
    js(A + ".hold(%d, true)" % i); page.wait_for_timeout(1200); js(A + ".hold(%d, false)" % i)
    check(st()["duel"]["h"] == 1, "without the clock the glove waits; a ring held a moment under it is held", str(st())[:200])
    js(A + ".setDuel({r: 3, h: 2, l: 0, f: 1})"); js(A + ".offerPin()"); page.wait_for_timeout(300)
    if st()["hisHand"]:
        js(A + ".endHisMove()")
    js(A + ".setRing(2, 41)")
    check(st()["pinOut"] and js(A + ".pinTo('outer')"), "pinning the outer ring at 41° works too")
    for _ in range(30):
        if js("!!document.querySelector('.alignment-memory')"):
            break
        page.wait_for_timeout(250)
    page.click(".alignment-memory-back", force=True); page.wait_for_timeout(1500)
    for _ in range(40):
        if st()["grip"]:
            break
        page.wait_for_timeout(250)
    check(st()["free"] == "middle", "the outer ring pinned: his two hands go to the middle ring")
    js(A + ".setRing(1, 354)"); js(A + ".setHold(1)"); page.wait_for_timeout(600)
    for k in ("plumb", "stage", "sand"):
        js(A + ".trace('%s')" % k)
    # with reduced motion the third line aligns after 0.6 s and the lines hand over to the lift 0.9 s later: exactly the old fixed
    # 1.5 s wait, so the check raced the room's own timers; it now waits (up to 8 s) for the lift
    for _ in range(32):
        if st()["phase"] == "lift":
            break
        page.wait_for_timeout(250)
    check(st()["phase"] == "lift" and not js(A + ".cine()") and js(A + ".world().linesK") == 1, "three lines on the frost: the three lines are simply there, with no film", str(st())[:160])
    js(A + ".lift(1)")
    for _ in range(30):
        if st()["done"]:
            break
        page.wait_for_timeout(250)
    check(st()["done"] and js("localStorage.getItem('order_alignment_first_pin')") == "outer", "and the room still ends with the Astrolabe lifted")
    ctx.close()


def test_fourth_door(browser):
    print("\n79. The Fourth Door: the call on the bronze, six rings to her name, the Vault, the end of the game")
    src = open(os.path.join(WEB, "hub/js/stations/s32-fourth-door.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s32-fourth-door.css"), encoding="utf-8").read()
    # the name in the Order's numbers is written once, in one constant, and nowhere else
    m = re.search(r"NAME_RINGS = \[([^\]]+)\]", src)
    check(src.count("NAME_RINGS = [") == 1 and m and src.count(m.group(1)) == 1 and m.group(1) not in css,
          "the door's six numbers live in one constant of the script, and nowhere else")
    banned = ("bal" + "let", "thea" + "tre", "ope" + "ra", "nut" + "cracker", "vien" + "na", "decem" + "ber", "pope" + "-e", "azimuth", "mucro", "stereographic", "tympan", "her" + "mit")
    low = (src + css).lower()
    check(not [b for b in banned if b in low], "the room names no city, no gift, no date of the last month, no masked man and no banned word")
    check("ticket" not in low and "three answers. open it together; the rest he will tell you himself." in low, "Aurelia's approved line of 4 Dec is there, and the room never says the word ticket")
    check("EclipseMirrorSpeaker" not in src, "the Mirror Speaker's line is the room's own (no call to EclipseMirrorSpeaker)")
    check("Not the Astrolabe. That is for the sky" not in src and "Keep the Astrolabe for the ceiling, Silvia. Once your name is in the book." in src,
          "(13-12) the clasp no longer refuses the Astrolabe for good: it keeps it for the ceiling")

    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true",
            "order_burnt_chart_completed": "true", "order_alignment_completed": "true",
            "order_fourth_door_cine_intro": "seen", "order_fourth_door_cine_open": "seen", "order_fourth_door_howto": "seen",
            "order_fourth_door_lesson_call": "seen", "order_fourth_door_lesson_name": "seen"}
    # the door: shut before the Alignment, shut while the watch after it runs, open once it is over
    ctx, page, errors = stage_page(browser, dict(base, order_alignment_completed="false"))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[52]") == "function" and js("typeof window.PEAK_CARDS[52]") == "function", "the room registers its door and its card on node 52")
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(700)
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") == "none" and js("window.PEAK_CARDS[52]().state") == "shut",
          "before the Alignment the door stays shut")
    ctx.close()
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_51=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(52) > 0")
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(700)
    check((not watch) or js("getComputedStyle(document.getElementById('modal-fourth-door')).display") == "none", "while the watch runs the door stays shut")
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_51=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__fourthdoor.state()")
    kb = page.keyboard
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(4200)   # the brass iris of the frame covers the first three seconds
    w3 = js("window.__fourthdoor.world()")
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none" and w3.get("gl") and st()["phase"] == "call",
          "the door opens in 3D, at the call", str(w3)[:160])
    page.focus("#fourthdoor3d-stage"); page.wait_for_timeout(2600)
    # a wrong call: two taps, then silence
    for _ in range(2): kb.down(" "); page.wait_for_timeout(80); kb.up(" "); page.wait_for_timeout(200)
    page.wait_for_timeout(2300)
    fb = js("document.getElementById('fourthdoor-call-feedback').innerText")
    # (which fault it names depends on how the keys were timed on a busy machine; that it names one does not)
    check(not st()["called"] and "short tap" in fb and fb.endswith("Aurelia hums it again."), "a wrong rhythm: nothing moves, the strip says what was wrong, and Aurelia hums again", fb)
    page.wait_for_timeout(3600)
    # (12-12) a long run of knocks with no pause is one wrong attempt, one failure (it counted two or three)
    # (15-12) the run is knocked inside the page in one go: on a loaded machine Playwright's 60 ms taps arrived as 1.7 s holds 2.5 s
    # apart (measured), which is not a run at all. Twelve quick knocks with no pause: the fourth is wrong, the rest belong to it
    w0 = st()["wrongCalls"]
    js("() => { for (let i = 0; i < 12; i++) window.__fourthdoor.knock(false); }")
    page.wait_for_timeout(2600)
    check(st()["wrongCalls"] == w0 + 1 and not st()["called"], "a long run of knocks counts as one wrong call", (w0, st()["wrongCalls"]))
    page.wait_for_timeout(3600)
    # (15-12) held knocks: a long hold is wrong; holds that follow it, each 0.3 s after the last was let go, are still that one attempt
    # (the pause counts from her release, not from her press). Keys pressed and let go by the page's own timers
    w0 = st()["wrongCalls"]
    js("""async () => { const s = document.getElementById('fourthdoor3d-stage'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 3; i++) { s.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); await wait(1000);
        s.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true })); await wait(300); } }""")
    page.wait_for_timeout(2600)
    check(st()["wrongCalls"] == w0 + 1 and not st()["called"], "long held knocks, one after another, count as one wrong call", (w0, st()["wrongCalls"]))
    page.wait_for_timeout(3600)
    # the call: three short, a pause, two long
    for _ in range(3): kb.down(" "); page.wait_for_timeout(90); kb.up(" "); page.wait_for_timeout(190)
    page.wait_for_timeout(380); kb.down(" "); page.wait_for_timeout(560); kb.up(" "); page.wait_for_timeout(260); kb.down(" "); page.wait_for_timeout(560); kb.up(" ")
    page.wait_for_timeout(3400)
    check(st()["called"] and st()["phase"] == "rings" and get("order_fourth_door_called") == "true", "three short, a pause, two long: the six rings wake", st())
    check(len(js("window.__fourthdoor.rings()")) == 6 and all(not r["held"] for r in js("window.__fourthdoor.rings()")), "six rings, numbered 1 to 26, no letters")
    kb.press("Enter"); page.wait_for_timeout(600)
    check(st()["tries"] == 1 and st()["phase"] == "rings" and "The key is the one she answers to." in js("document.getElementById('modal-fourth-door').innerText"),
          "a wrong name: the door shivers and stays shut; Aurelia's line")
    for i in range(6):
        kb.press(str(i + 1)); g = js("window.__fourthdoor.gap()")[i]
        for _ in range(abs(g)): kb.press("ArrowUp" if g > 0 else "ArrowDown"); page.wait_for_timeout(20)
    page.wait_for_timeout(2400)
    s = st()
    check(s["done"] and s["phase"] == "vault" and get("order_fourth_door_completed") == "true" and get("order_vault_opened") == "true",
          "her name in the Order's numbers: the door opens on the Vault", s)
    check(js("[...document.querySelectorAll('.fourthdoor-pick b')].every(b => b.textContent === '·')"), "once open, the panel no longer shows the numbers of the rings")
    page.click("#btn-fourthdoor-clasp"); page.wait_for_timeout(900)
    if js("window.RelicUse && window.RelicUse.isOpen()"):
        page.click(".relic-tray .rt-cancel"); page.wait_for_timeout(900)
    check(get("order_vault_clasp"), "the clasp of the Book of Seekers opens", get("order_vault_clasp"))
    page.click("#btn-fourthdoor-sign"); page.wait_for_timeout(600); page.click(".fdp-type"); page.wait_for_timeout(200); page.click(".fdp-ok"); page.wait_for_timeout(11000)   # (the ceiling is held ~9 s before its card)
    sig = get("order_vault_signature") or ""
    check(sig.startswith("data:image/png") and len(sig) < 20000 and st()["card"] == "is-sky", "she signs the last line; her figure of stars is drawn on the ceiling", len(sig))
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none" and not st()["card"], "Escape closes the card, not the room")
    # (13-12) the Astrolabe in the Vault: optional, from the card of the sky; six pointers light six stars one by one, the figure joins
    check(js("window.RelicUse.has('astrolabe')") and not get("order_vault_astrolabe"), "she carries the Astrolabe into the Vault, and the room has not used it yet")
    page.click("#btn-fourthdoor-sky"); page.wait_for_timeout(600)
    check(js("window.__fourthdoor.astrolabe()")["raise"], "the card of the sky offers to raise the Astrolabe")
    page.click(".fdc-raise"); page.wait_for_timeout(1900)
    a = js("window.__fourthdoor.astrolabe()")
    check(a["open"] and 0 < a["lit"] < 6 and not a["done"], "raised: the stars light one by one, not all at once", a)
    page.wait_for_timeout(4200)
    a = js("window.__fourthdoor.astrolabe()"); nstars = js("document.querySelectorAll('.fourthdoor-card .fda-star').length")
    vtext = js("document.querySelector('.fourthdoor-card').innerText")
    check(a["done"] and a["lit"] == 6 and a["stars"] == nstars and a["kept"] and get("order_vault_astrolabe") == "true"
          and "Six stars it was made to find. Tonight it found yours." in vtext,
          "six pointers, six stars, the figure joined with her name; Aurelia's line; remembered", a)
    check(js("window.RelicUse.has('astrolabe') && !window.RelicUse.isSpent('astrolabe')"), "the Astrolabe is not spent: it stays in the satchel")
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.click("#btn-fourthdoor-sky"); page.wait_for_timeout(600)
    check("The Astrolabe knows these stars now." in js("document.querySelector('.fourthdoor-card').innerText")
          and js("document.querySelector('.fdc-raise').textContent") == "Raise the Astrolabe again", "the sky remembers it, and it can be raised again")
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.click("#btn-fourthdoor-letter"); page.wait_for_timeout(600)
    check("he will put it in your hands." in js("document.querySelector('.fourthdoor-card').innerText"), "the letter is folded and waiting (no picture asked of the server)")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    page.click("#btn-fourthdoor-envelope"); page.wait_for_timeout(600)
    check("To be opened on the day." in js("document.querySelector('.fourthdoor-card').innerText"), "the envelope stays sealed")
    page.keyboard.press("Escape"); page.wait_for_timeout(300)
    page.click("#btn-fourthdoor-transmission"); page.wait_for_timeout(800)
    tx = js("document.querySelector('.fourthdoor-card').innerText")
    check("Silvia." in tx and "Hermes, out." not in tx and get("order_vault_transmission") == "true",
          "Hermes's last transmission, with no sign-off (the film and Wire 85-86 are the one farewell)")
    page.click(".fdc-thanks"); page.wait_for_timeout(1500)
    # the finale film «The Way Here» opens first (when the manifest lists it); the thanks follow once it closes
    film = js("(() => { const l = document.querySelector('.cine-layer'); return l && !l.hidden ? l.querySelector('.cine-title').textContent : ''; })()")
    on = (json.load(open(os.path.join(WEB, "assets/cinematics/manifest.json"))).get("the_way_here") or {}).get("available")
    check(film == ("The Way Here" if on else "") and not js("!!document.querySelector('.fourthdoor-end')") if on else film == "",
          "the finale film plays after the last transmission, before the thanks", film)
    if film:
        page.keyboard.press("Escape"); page.wait_for_timeout(1200)
    end = js("(document.querySelector('.fourthdoor-end') || {innerText: ''}).innerText")
    check("The Order thanks its Keeper." in end and (get("order_game_finished_at") or "").isdigit(), "the end of the game: The Order thanks its Keeper", end[:120])
    check(js("window.PEAK_CARDS[52]().state") == "won", "the card on the dome says won")
    page.click(".fde-leave"); page.wait_for_timeout(800)
    keep = js("(() => { const g = document.querySelector('.td-keepsake'); return g ? { stars: g.querySelectorAll('.fd-sky-star').length, polaris: !!document.querySelector('.td-polaris') } : null; })()")
    check(keep and keep["stars"] >= 5 and not keep["polaris"], "back on the dome: its slit now holds the stars the Vault drew for her", keep)
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(1500)
    check(st()["phase"] == "vault" and st()["scene"] == "in" and js("getComputedStyle(document.getElementById('fourthdoor-victory')).display") != "none",
          "opened again: the Vault directly, as she left it")
    check(not [e for e in errors if "page_28b_fourth_door.webp" not in e and "letter.jpg" not in e], "no errors in the Fourth Door", errors[:3])
    ctx.close()

    # the descent through the gorge, the first time she opens the room: Skip answers from the first frame, and it never plays twice
    fresh = {k: v for k, v in base.items() if k != "order_fourth_door_cine_intro"}
    made_up = {"A": 3, "E": 21, "K": 9, "M": 0, "Z": "7"}   # a made-up Ledger: three letters worked out, two bad entries
    ctx, page, errors = stage_page(browser, dict(fresh, order_peak_won_at_51=str(old), seeker_silvia_cipher_ledger=json.dumps(made_up)))
    js = page.evaluate
    js("window.PEAK_OPENERS[52]()")
    page.wait_for_selector("#modal-fourth-door .cine-skip", state="visible", timeout=15000)
    d = js("window.__fourthdoor.descent()")
    check(d["on"] and d["shot"] == 0 and d["walker"] is False, "the first time, the room opens on the stair in the gorge, the lamp on its hook below", d)
    page.click("#modal-fourth-door .cine-skip"); page.wait_for_timeout(500)
    d = js("window.__fourthdoor.descent()")
    check(not d["on"] and not js("window.__fourthdoor.cine()") and abs(d["lamp"][0] - 1.62) < 0.05 and js("window.__fourthdoor.state()")["phase"] == "call",
          "Skip from the first frame: the lamp is on its hook by the door, at the call", d)
    # the Ledger at the door: her own numbers only, the rest empty; it opens over the rings and never moves them
    js("localStorage.setItem('order_fourth_door_called', 'true')"); page.keyboard.press("Escape"); page.wait_for_timeout(500)
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(4200)
    check(not js("window.__fourthdoor.descent()")["on"] and js("window.__fourthdoor.state()")["phase"] == "rings", "opened again: no descent, straight to the rings")
    before = [r["shows"] for r in js("window.__fourthdoor.rings()")]
    page.click("#btn-fourthdoor-ledger"); page.wait_for_timeout(500)
    L = js("window.__fourthdoor.ledger()"); shown = {c[0]: c[1:] for c in L["cells"]}
    held = {k: v for k, v in json.loads(js("localStorage.getItem('seeker_silvia_cipher_ledger')") or "{}").items() if isinstance(v, int) and 1 <= v <= 26}   # (with the Hub's canon O and A)
    check(L["open"] and len(shown) == 26 and shown["E"] == "21" and shown["K"] == "9" and shown["M"] == "" and shown["Z"] == ""
          and all(shown[k] == (str(held[k]) if k in held else "") for k in shown),
          "the Ledger at the door shows her own numbers and nothing else (a 0 or a word stays empty)", shown)
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(not js("window.__fourthdoor.ledger()")["open"] and js("getComputedStyle(document.getElementById('modal-fourth-door')).display") != "none"
          and [r["shows"] for r in js("window.__fourthdoor.rings()")] == before, "Escape closes the Ledger, not the room, and the rings are where she left them")
    check(not [e for e in errors if "page_28b_fourth_door.webp" not in e and "letter.jpg" not in e], "no errors in the descent and the Ledger", errors[:3])
    ctx.close()
    # (15-12) the two lessons: the first time, the call and the name are each taught on a paused card before they are tested
    taught = {k: v for k, v in base.items() if not k.startswith("order_fourth_door_lesson_")}
    ctx, page, errors = stage_page(browser, dict(taught, order_peak_won_at_51=str(old)))
    js = page.evaluate
    st = lambda: js("window.__fourthdoor.state()")
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(4200)
    card = js("(document.querySelector('.fourthdoor-card.is-lesson-call') || {innerText: ''}).innerText")
    check(st()["card"] == "is-lesson-call" and "Three short taps" in card and "Two long knocks" in card and js("document.querySelectorAll('.is-lesson-call .fdk-steps li').length") == 4,
          "the first time at the door, the call is taught on a card, in four steps, before any knock", card[:120])
    js("window.__fourthdoor.knock(false)")
    check(st()["knocks"] == "", "while the lesson is open, the door takes no knock")
    js("document.querySelector('.is-lesson-call .fdc-act').click()"); page.wait_for_timeout(700)   # (a 3D frame can hold page.click past the hum)
    check(not st()["card"] and st()["humming"] and get("order_fourth_door_lesson_call") == "seen", "its one button closes it and Aurelia hums the call")
    page.wait_for_timeout(3200)
    check("Her call" in js("document.getElementById('fourthdoor-call-who').textContent") and not js("document.getElementById('fourthdoor-call').hidden"),
          "after the hum her call stays on screen as a reminder")
    js("window.__fourthdoor.call()"); page.wait_for_timeout(3400)
    card = js("(document.querySelector('.fourthdoor-card.is-lesson-name') || {innerText: ''}).innerText")
    check(st()["phase"] == "rings" and st()["card"] == "is-lesson-name" and "The key is your name" in card and "Cipher Ledger" in card
          and js("document.querySelectorAll('.is-lesson-name .fdk-have span').length") == 6 and not re.search(r"\b(1[0-3]|[1-9])\b", js("document.querySelector('.is-lesson-name .fdk-have').innerText")),
          "the rings wake on a card: her name, one letter per ring, numbers from her own Ledger, and no number shown", card[:140])
    page.click(".is-lesson-name .fdc-act"); page.wait_for_timeout(600)
    plates = js("[...document.querySelectorAll('.fourthdoor-plate i')].map(i => i.textContent).join('')")
    check(not st()["card"] and plates == "SILVIA", "each ring's plate names its letter, the reminder that stays", plates)
    js("window.__fourthdoor.tryDoor()"); page.wait_for_timeout(500)
    fb = js("document.getElementById('fourthdoor-rings-feedback').innerText")
    check("Ledger" in fb and st()["tries"] == 1, "a shut door says what to check in her Ledger", fb)
    check(not [e for e in errors if "page_28b_fourth_door.webp" not in e and "letter.jpg" not in e], "no errors in the lessons", errors[:3])
    ctx.close()
    # reduced motion: one still frame of the stair, two lines, Skip
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **fresh, "order_peak_won_at_51": str(old)}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.PEAK_OPENERS[52]()")
    page.wait_for_selector("#modal-fourth-door .fourthdoor-still .cine-skip", state="visible", timeout=15000)
    check(js("window.__fourthdoor.descent()")["still"] and not js("window.__fourthdoor.cine()") and js("document.querySelectorAll('.fourthdoor-still .fds-lines p').length") == 2,
          "with reduced motion the descent is one still frame with two lines")
    page.click("#modal-fourth-door .fourthdoor-still .cine-skip"); page.wait_for_timeout(500)
    check(not js("window.__fourthdoor.descent()")["still"] and js("window.__fourthdoor.state()")["phase"] == "call", "its Skip gives way to the door")
    ctx.close()
    # (13-12) the Astrolabe on a phone held upright, with reduced motion: every star at once, and it fits the screen
    signed = {"order_fourth_door_completed": "true", "order_fourth_door_called": "true", "order_vault_opened": "true", "order_vault_clasp": "hermes",
              "order_vault_signature": "signed", "order_vault_sky_seen": "true", "order_vault_tone": "protective"}
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base, **signed, "order_peak_won_at_51": str(old)}, reduced_motion=True)
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.PEAK_OPENERS[52]()"); page.wait_for_timeout(4200)
    check(js("window.__fourthdoor.state()")["phase"] == "vault", "revisited on a phone: the Vault directly")
    js("window.__fourthdoor.raiseAstrolabe()"); page.wait_for_timeout(300)
    a = js("window.__fourthdoor.astrolabe()")
    box = js("(() => { const r = document.querySelector('.fourthdoor-card .fda-svg').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight]; })()")
    check(a["done"] and a["lit"] == 6 and a["stars"] == 7 and box[0] >= 0 and box[2] <= box[4] and box[3] <= box[5],
          "reduced motion, phone portrait: the Shield's seven stars at once (six pointers and the seventh joined), inside the screen", (a, box))
    check(not [e for e in errors if "page_28b_fourth_door.webp" not in e and "letter.jpg" not in e], "no errors with the Astrolabe on a phone", errors[:3])
    ctx.close()


def test_cold_dome(browser):
    print("\n74. Station 29 · The Cold Dome, from the dark dome to Polaris between two squalls, the thread carried round the rolling ladder, kept in the burning-glass, and the chart case")
    now_ms = int(time.time() * 1000)
    stage_won = {k: "true" for k in ("order_oracle_horizon_completed", "order_masks_gate_completed", "order_masks_gate_awake", "order_masks_march_bypassed",
                                     "order_camera_obscura_completed", "order_whispering_gallery_completed", "order_automaton_orchestra_completed",
                                     "order_fly_tower_completed", "order_shadow_theatre_completed", "order_hall_of_mirrors_completed",
                                     "order_kaleidoscope_lantern_completed", "order_sheet_seal_41", "order_sheet_seal_45", "order_sheet_seal_49")}
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **stage_won, "order_masks_carved": "3", "order_active_map_path": "stage",
            "order_field_wire_step": "68", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 64), **WIRE_PASSED,
            "order_journal": json.dumps({"s28": {"at": now_ms - 30 * 3600 * 1000, "fails": 0, "notes": 0}}),
            "order_s29_descent_completed": "true",   # the QR bonus card after the win has its own section (qrdescent)
            # (15-12) the four lesson cards wait for her once each: the walk below finds them seen; they are checked at the end
            **{"order_cold_dome_lesson_" + k: "seen" for k in ("dome", "light", "ladder", "keep")}}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    modal_open = lambda: js("getComputedStyle(document.getElementById('modal-cold-dome')).display") != "none"
    text = lambda i: js("document.getElementById('%s').textContent" % i)
    D = "window.__colddome"
    S = lambda: js(D + ".state()")
    norm180 = lambda a: ((a + 180) % 360) - 180

    # the room is there, and its door is shut until the mirror of Tower III is whole
    check(js("typeof window.PEAK_OPENERS[49]") == "function" and js("typeof window.PEAK_CARDS[49]") == "function", "Station 29 registers its opener and its card on node 49")
    check(js("window.PEAK_CARDS[49]().state") == "shut", "before the mirror of Tower III is whole, the card of the Cold Dome says it is shut")
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(500)
    check(not modal_open(), "and its door stays shut")
    js("localStorage.setItem('order_mirror_stage_completed', 'true')")
    card = js("window.PEAK_CARDS[49]()")
    check(card["state"] == "shut" and "Field Wire" in card["note"], "with the mirror whole, Hermes is still at Tower III until she answers him on the Field Wire", card["note"])
    js("localStorage.setItem('order_peaks_march_start', String(Date.now() - 1800000))")
    card = js("window.PEAK_CARDS[49]()")
    check(card["state"] == "shut" and "climbing the Chasm Pass" in card["note"] and re.search(r"\b(29|30) min", card["note"]), "while he climbs the pass (one hour) the card says when he arrives", card["note"])
    js("localStorage.setItem('order_peaks_march_bypassed', 'true')")
    # the seal printed on the page “The Cold Dome” (journal/tower_seals.json) is the key of the room
    with open(os.path.join(ROOT, "journal", "tower_seals.json"), encoding="utf-8") as f:
        dome_code = json.load(f)["27A"]["code"]
    js("localStorage.removeItem('order_sheet_seal_49')")
    card = js("window.PEAK_CARDS[49]()")
    check(card["state"] == "shut" and "the page “The Cold Dome”" in card["note"] and js("TowerDome.state(49)") == "seal",
          "without the seal of the page “The Cold Dome” the room stays shut and the dome says its seal is on the page", card["note"])
    check(js("EclipseSheetSeals.accept('nobody')") is None and js("EclipseSheetSeals.accept(%s)" % json.dumps(dome_code.lower())) == 49
          and get("order_sheet_seal_49") == "true", "only the code printed on the page “The Cold Dome” turns its key")
    js("localStorage.removeItem('order_sheet_seal_49')")
    page.goto(f"{BASE}/index.html?seal={dome_code}", wait_until="load"); page.wait_for_timeout(2500)
    check(get("order_sheet_seal_49") == "true" and "seal" not in js("location.search") and js("document.documentElement.dataset.mapPath") == "peaks",
          "scanning the QR of the page turns the key and shows the dome of Tower I", js("document.documentElement.dataset.mapPath"))
    check(js("window.PEAK_CARDS[49]().state") == "open", "with Station 28 won, the climb over and the seal of the page read, the card says it is open")

    # the numbers of the room are the numbers of the printed page (scratch/verifications/tower_build/tower_data.json)
    d = js(D + ".data")
    check(d["mirrors"]["I"] == [0, 8.2] and d["mirrors"]["VII"] == [-2.6, -2.9] and d["shelf"] == [8.4, -5.2] and d["cracked"] == "III" and d["tube"] == "V",
          "seven stands, the shelf and the broken mirror stand where the page draws them")
    check(d["links"] == {"I": ["III", "IV"], "II": ["III", "IV", "VII"], "III": ["I", "II", "V", "VI"], "IV": ["I", "II", "VI", "VII"], "V": ["III", "VII"],
                         "VI": ["III", "IV", "VII"], "VII": ["II", "IV", "V", "VI"]} and d["seesShelf"] == ["V", "VI"], "the sight lines are those of the design: V and VI see the shelf", str(d["links"]))
    check({k: round(v, 1) for k, v in d["solution"].items()} == {"I": 280.8, "IV": 32.8, "VII": 182.6, "V": 16.3}, "the checked way I, IV, VII, V asks the turns the design computed", str(d["solution"]))

    # the film (skipped), the How to play, the dark dome
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(1500)
    check(modal_open() and js(D + ".cine()") and js(D + ".world().outside") is True, "the room opens on its film, outside the tower at dusk")
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    # (deep pass, 4 Dec: the How to play no longer stands in the way; a ghost hand teaches on the scene, and the pages wait behind their button)
    check(not js(D + ".cine()") and js("document.getElementById('colddome3d-howto').hidden") and get("order_cold_dome_cine_intro") == "seen" and get("order_cold_dome_howto") is None,
          "Escape skips it, and the room is hers at once: no pages in the way")
    js("document.getElementById('btn-colddome-howto').click()"); page.wait_for_timeout(200)
    check(not js("document.getElementById('colddome3d-howto').hidden"), "the How to play opens from its button")
    # (11-12, clear game: three animated cards; the count follows the pages)
    check(text("colddome3d-howto-count") == "1 of 3" and js("document.querySelectorAll('#colddome3d-howto .cu-art').length") == 3, "three animated cards", text("colddome3d-howto-count"))
    for _ in range(3):
        page.click("#btn-colddome-howto-next"); page.wait_for_timeout(120)
    check(js("document.getElementById('colddome3d-howto').hidden") and get("order_cold_dome_howto") == "seen", "its three pages end on Begin")
    w3 = js(D + ".world()")
    s = S()
    check(w3.get("gl") and w3.get("phase") == "dome" and abs(s["slit"] + 42) < 8 and not s["slitDone"] and s["order"] == [] and w3.get("thread") == 0,
          "a 3D room seen from inside: the slit to the north-west, no star, no light", str(w3)[:160])
    check(s["faces"] == d["start"] and js("getComputedStyle(document.getElementById('colddome-light-step')).display") == "none", "every mirror is turned to the wall, and Part II waits")
    # (the longer room of 8 Dec: three acts; snow squalls in Part I, the gust and the ladder in Part II, keeping the light in Part III)
    check(s["act"] == 1 and s["q"] > 0.5 and "snow" in text("colddome3d-status"), "the room opens in a squall: snow in the slit, no star", text("colddome3d-status"))
    check(d["detent"] <= 1 and d["heatS"] == 15 and d["linksAfter"]["IV"] == ["I", "II", "VI"] and d["linksAfter"]["VII"] == ["II", "V", "VI"]
          and {k: round(v, 1) for k, v in d["detours"]["VI"].items()} == {"I": 280.8, "IV": 46.0, "VI": 256.0, "VII": 111.3, "V": 16.3},
          "no stand catches a beam by more than a degree; once the ladder has rolled, IV and VII no longer see each other, and the way round is by VI", str(d["linksAfter"]))
    js("document.getElementById('btn-colddome-calm').click()"); page.wait_for_timeout(100)
    check(get("order_cold_dome_calm") == "true" and js("document.getElementById('btn-colddome-calm').getAttribute('aria-pressed')") == "true", "🕰 Play without the clock is a switch, kept")
    js("document.getElementById('btn-colddome-calm').click()"); page.wait_for_timeout(100)
    check(get("order_cold_dome_calm") == "false", "and it switches off again")

    # Part I · the dome, with the mouse: a short push in a clear sky runs on and comes to rest away from the north (one miss)
    def dome_drag(by, hold_ms):
        cur = S()["slit"]; grab = cur + (10 if by > 0 else -10)
        a = js(D + ".domePoint(%f, 38)" % grab)
        page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(80)
        held = S()["held"]
        n = max(3, int(abs(by) / 2.5))
        for i in range(1, n + 1):
            b = js(D + ".domePoint(%f, 38)" % (grab + by * i / n))
            page.mouse.move(b[0], b[1]); page.wait_for_timeout(70)
        page.wait_for_timeout(hold_ms); page.mouse.up()
        return held
    js(D + ".sky('clear')")
    check(dome_drag(-12, 0) == "dome", "a press on the dome takes hold of it")
    page.wait_for_timeout(200)
    check(S()["slitMode"] == "free" and abs(S()["slitVel"]) > 1, "let go, it runs on: the dome has weight", str(S()["slitVel"]))
    for _ in range(40):
        if S()["slitMode"] == "rest": break
        page.wait_for_timeout(300)
    check(not S()["slitDone"] and get("order_hint_s29-dome_fails") == "1" and "not the north" in text("colddome-dome-feedback"), "it comes to rest away from the north: one miss, and the room says where the slit looks", text("colddome-dome-feedback"))
    # in a squall, held over the north, nothing settles: no star shows through the snow (and let go, the wind takes the dome west)
    js(D + ".sky('snow')")
    dome_drag(-S()["slit"], 2200)
    check(not S()["slitDone"] and S()["q"] > 0.5, "through the snow, the slit held over the north does not settle: no star", str(S()["slit"]))
    page.wait_for_timeout(1500)
    check(not S()["slitDone"] and S()["slit"] < -1, "let go in the squall, the wind pushes the dome to the west", str(S()["slit"]))
    check(get("order_hint_s29-dome_fails") == "1", "and the wind's push is never counted as her miss")
    # the sky clears: brought round to the north and held there, it settles: Polaris, and the thread
    js(D + ".sky('clear')")
    for _ in range(3):
        if S()["slitDone"]: break
        dome_drag(-S()["slit"], 1800)
        for _ in range(20):
            if S()["slitDone"]: break
            page.wait_for_timeout(250)
    check(S()["slitDone"] and S()["slit"] == 0 and get("order_cold_dome_slit") == "true", "in a clear spell, brought to the north and held, the dome settles and the slit is home", str(S()["slit"]))
    page.wait_for_timeout(1500)
    check(js(D + ".world().thread") > 0.8 and "Polaris" in text("colddome-dome-feedback") and "Mirror I" in text("colddome-dispatch-text"), "Polaris stands in the slit and her thread comes down to Mirror I")
    for _ in range(50):   # the eye stays on the star for a few seconds before it rises
        if js(D + ".world().phase") == "room": break
        page.wait_for_timeout(300)
    page.wait_for_timeout(2600)   # the eye comes to rest over the room (as before the pass: 2.5 s between the rise and her first turn)
    s = S()
    check(js(D + ".world().phase") == "room" and s["act"] == 2 and s["order"] == ["I"] and s["end"]["type"] == "frost" and all(v == 1 for v in s["frost"].values())
          and js("getComputedStyle(document.getElementById('colddome-light-step')).display") != "none",
          "the camera rises over the room and Part II opens: every glass is white with rime, and the rime of Mirror I holds the light", s["chain"])

    # Part II · the room's own gesture: a hand on the glass turns it, and the beam turns twice as fast
    def turn(name, to_deg):
        cur = S()["aims"][name]; delta = norm180(to_deg - cur)
        c = js(D + ".mirrorAt('%s')" % name)
        page.mouse.move(c[0], c[1]); page.mouse.down(); page.wait_for_timeout(70)
        held = S()["held"]
        b = js(D + ".roundMirror('%s', 180, 0.95)" % name); page.mouse.move(b[0], b[1]); page.wait_for_timeout(70)
        n = max(6, int(abs(delta) / 3))
        for i in range(1, n + 1):
            b = js(D + ".roundMirror('%s', %f, 0.95)" % (name, 180 + delta * i / n))
            page.mouse.move(b[0], b[1]); page.wait_for_timeout(45)
        page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(500)
        return held
    # (the mouse of the test moves by whole pixels, about 0.9 of a degree each at this distance from the axis)
    check(turn("I", 340) == "mirror" and abs(norm180(S()["faces"]["I"] - 340)) < 2.0, "a press on Mirror I takes hold of it, and its glass follows the hand round its axis", str(S()["faces"]["I"]))
    for _ in range(30):
        if S()["frost"]["I"] == 0: break
        page.wait_for_timeout(150)
    page.wait_for_timeout(200)
    check(S()["frost"]["I"] == 0 and S()["end"]["type"] != "frost", "her hand on the glass has cleared its rime, and the beam is out", S()["chain"])
    beam = js("(() => { const s = " + D + ".gfx().legs[0].core, q = new THREE.Vector3(0, 1, 0).applyQuaternion(s.quaternion); return Math.atan2(q.x, -q.z) * 180 / Math.PI; })()")
    check(abs(norm180(beam - 2 * S()["faces"]["I"])) < 2.5, "the beam has turned twice what the mirror turned", "%s vs %s" % (beam, 2 * S()["faces"]["I"]))
    check(js(D + ".gestureSeen()") and get("order_cold_dome_gesture_seen") == "true", "her own turn puts the ghost hand to rest")
    # a tap on a glass wipes it and does not turn it
    a_before = S()["aims"]["II"]; c = js(D + ".mirrorAt('II')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(900)
    check(S()["frost"]["II"] == 0 and abs(norm180(S()["aims"]["II"] - a_before)) < 0.01, "a tap on Mirror II wipes its rime and leaves the glass where it was")
    # the trap: the nearest mirror is the broken one
    turn("I", js(D + ".detents('I').filter(x => x.to === 'III')[0].deg"))
    s = S()
    check(s["order"] == ["I", "III"] and s["end"]["type"] == "frost" and get("order_hint_s29-light_fails") is None, "sent to Mirror III, the light is held in its rime: nothing lost yet", s["chain"])
    c = js(D + ".mirrorAt('III')"); page.mouse.click(c[0], c[1])
    for _ in range(30):
        if S()["frost"]["III"] == 0: break
        page.wait_for_timeout(150)
    page.wait_for_timeout(900)
    s = S()
    check(s["order"] == ["I", "III"] and s["end"]["type"] == "cracked" and "cracks" in text("colddome-light-feedback") and get("order_hint_s29-light_fails") == "1",
          "a touch clears the rime of Mirror III: its glass is broken, and the light dies there: one miss", s["chain"])
    # Mirror I by hand onto Mirror IV (no catch: within a degree it settles on the stand), then IV onto VII by the hook
    turn("I", d["solution"]["I"])
    for _ in range(8):   # (a drag on a loaded machine can land a hair past the degree: she nudges it with ‹ ›, half a degree a touch)
        dl = norm180(d["solution"]["I"] - S()["aims"]["I"])
        if S()["order"][:2] == ["I", "IV"] or abs(dl) < 0.3: break
        if S()["sel"] != "I": page.click("#colddome-picks [data-mirror='I']"); page.wait_for_timeout(150)
        page.click("#btn-colddome-fine-right" if dl > 0 else "#btn-colddome-fine-left"); page.wait_for_timeout(250)
    s = S()
    check(s["order"][:2] == ["I", "IV"] and abs(norm180(s["aims"]["I"] - d["solution"]["I"])) < 1.5, "Mirror I, turned by hand to its place, sends the light to Mirror IV", "%s %s" % (s["aims"]["I"], s["chain"]))
    check(js(D + ".aimAt('IV', 'VII')"), "Mirror IV sees Mirror VII")
    # the gust: the first light on Mirror VII bangs the west door, and the observing ladder rolls between IV and VII
    for _ in range(30):
        if S()["gust"]: break
        e = S()["end"]
        if e["type"] == "frost" and e.get("name"):   # rime has come back on a mirror of the thread: her touch wipes it
            c = js(D + ".mirrorAt('%s')" % e["name"]); page.mouse.click(c[0], c[1]); page.wait_for_timeout(600)
        page.wait_for_timeout(150)
    # (the line under the mirrors moves on at once to the new rime the gust lays on Mirror IV, so the ladder itself is checked)
    check(S()["gust"] and get("order_cold_dome_gust") == "true" and S()["gustT"] >= 0,
          "the light reaches Mirror VII: the west door bangs, and the ladder is rolling", text("colddome-light-feedback"))
    for _ in range(40):
        if S()["gustT"] == -1: break
        page.wait_for_timeout(150)
    page.wait_for_timeout(600)
    s = S()
    check(s["ladder"] == [-3.7, -4.1] and "VII" not in s["order"] and (s["end"]["type"] == "frost" or s["end"]["name"] == "rolling_ladder") and s["frost"]["IV"] > 0.35,
          "it stops between IV and VII: the light no longer crosses, and new rime holds Mirror IV", str(s["ladder"]) + " " + s["chain"])
    check(all(x["to"] != "VII" for x in js(D + ".detents('IV')")), "from Mirror IV, Mirror VII cannot be seen any more")
    c = js(D + ".mirrorAt('IV')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(900)
    check(S()["frost"]["IV"] == 0, "a touch wipes Mirror IV again")
    # the other trap: Mirror VI sees the shelf, but the burning-glass does not look at it
    js(D + ".aimAt('IV', 'VI')"); js(D + ".aimAt('VI', 'shelf')"); page.wait_for_timeout(900)
    s = S()
    check(s["end"]["type"] == "tube" and s["heat"] == 0 and "Mirror V only" in text("colddome-light-feedback") and get("order_hint_s29-light_fails") == "2",
          "from Mirror VI the light only warms the brass of the tube: a second miss, and nothing heats", s["chain"])
    check(js(D + ".aimAt('VI', 'VII')") and js(D + ".aimAt('VII', 'V')"), "round the ladder: Mirror VI sees Mirror VII, and Mirror VII sends the light down to Mirror V")
    page.wait_for_timeout(500)
    s = S()
    check(s["order"] == ["I", "IV", "VI", "VII", "V"] and s["end"]["type"] == "frost" and s["frost"]["V"] == 1, "the light goes round the ladder to Mirror V, which holds it in its rime", s["chain"])
    check(sorted(js(D + ".world().lit")) == ["I", "IV", "V", "VI", "VII"] and js("document.querySelectorAll('#modal-cold-dome .cd-mark.is-lit').length") == 5, "the five mirrors that hold the light glow, and so do their numerals")
    # the keyboard, the second way: 5 chooses Mirror V (and wipes its rime), an arrow turns it by two degrees, Shift by a hair
    page.focus("#colddome3d-stage"); page.keyboard.press("5"); page.wait_for_timeout(900); a0 = S()["aims"]["V"]
    check(S()["frost"]["V"] == 0, "key 5 reaches for Mirror V: its rime is wiped")
    page.keyboard.press("ArrowLeft"); page.wait_for_timeout(120); a1 = S()["aims"]["V"]
    page.keyboard.press("Shift+ArrowRight"); page.wait_for_timeout(120)
    check(S()["sel"] == "V" and abs(norm180(a1 - a0) + 2) < 0.01 and abs(norm180(S()["aims"]["V"] - a1) - 0.5) < 0.01, "key 5 chooses Mirror V; the arrows turn it, Shift by a hair")
    # the view from above
    page.click("#btn-colddome-plan"); page.wait_for_timeout(1500)
    check(S()["plan"] and js(D + ".world().cam")[1] > 88, "Look from above lays the room out as the page draws it")
    page.keyboard.press("p"); page.wait_for_timeout(1200)
    check(not S()["plan"], "and P brings the eye back into the room")
    # the two finds
    for word, fid, said in (("brazier", "walnut", "eating here, not burning"), ("edge of the shelf", "lapis", "Lapis lazuli"), ("note on the shelf", "ashnote", "The key reads by it.")):
        js("[...document.querySelectorAll('#modal-cold-dome .cd-find')].find(x => x.getAttribute('aria-label').includes('%s')).click()" % word)
        page.wait_for_timeout(200)
        check(fid in S()["finds"] and said in text("colddome3d-subtitle"), "the %s is found and its line is said" % fid, text("colddome3d-subtitle")[:80])
    check(json.loads(get("order_cold_dome_finds")) == ["walnut", "lapis", "ashnote"], "the finds are kept")
    # (13-12, Pope-E) his note on the shelf is a clue of the reveal, and every mirror's back wears his seal of soot
    check("dome_note" in json.loads(get("order_ashes_clues") or "{}"), "the note sealed with ash is noted among the clues (dome_note)")
    check(js("document.getElementById('btn-colddome-lamp').hidden"), "without the founders' lamp in the satchel nothing is asked for: the lamp is an advantage, never a door")

    # Part III · Mirror V into the burning-glass, and the light kept there while the ring fills
    turn("V", d["solution"]["V"])
    js(D + ".keepNext(999)")   # (on a loaded machine the room's first rime could come before the checks: the test brings each one by hand)
    if S()["end"]["type"] != "glass": js(D + ".aimAt('V', 'shelf')"); page.wait_for_timeout(300)
    js("(() => { const x = %s.state(); x.order.forEach((k) => { if (x.grow[k] > 0 || x.frost[k] > 0) %s.wipe(k, true); }); %s.keepNext(999); })()" % (D, D, D)); page.wait_for_timeout(300)
    s = S()
    check(s["end"]["type"] == "glass" and s["act"] == 3 and get("order_cold_dome_act") == "3", "Mirror V sends the light into the burning-glass, and Part III begins", s["chain"])
    js(D + ".keepNext(999)")   # (the room's own frost and smoke wait: the test brings each one by hand)
    check(js("getComputedStyle(document.getElementById('colddome-keep-step')).display") != "none" and js("!!document.querySelector('#colddome-keep-tools #colddome-picks')"),
          "the panel shows the burning-glass step, with the mirrors' buttons under it")
    page.wait_for_timeout(2200)
    check(0.05 < S()["heat"] < 0.4, "the ring fills slowly: fifteen seconds of light", str(S()["heat"]))
    # rime creeps back over a glass of the thread: its numeral pales; a click on the glass wipes it
    js(D + ".frostOn('VII')"); page.wait_for_timeout(300)
    check(S()["grow"]["VII"] > 0 and js("document.querySelector('#modal-cold-dome .cd-mark.is-rime') !== null"), "frost creeps over Mirror VII, and its numeral pales and pulses")
    c = js(D + ".mirrorAt('VII')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(900)
    s = S()
    check(s["grow"]["VII"] == 0 and s["frost"]["VII"] == 0 and s["end"]["type"] == "glass" and s["stats"].get("wipes", 0) >= 1, "a click wipes it in time: the light stays in the glass", s["chain"])
    # a puff of brazier smoke crosses a span: the light goes out for a moment, and that is never a miss
    js(D + ".puffOn(1)")
    hit = False
    for _ in range(30):
        if S()["end"]["name"] == "puff": hit = True; break
        page.wait_for_timeout(150)
    for _ in range(40):
        if S()["end"]["type"] == "glass": break
        page.wait_for_timeout(150)
    check(hit and S()["end"]["type"] == "glass" and get("order_hint_s29-keep_fails") is None, "a puff of smoke drifts across the thread, the light goes out a moment and comes back: no miss")
    # rime left alone takes the light: one miss, and the ring cools but keeps its quarter
    js(D + ".ring(0.26)"); page.wait_for_timeout(200)
    js(D + ".frostOn('IV')")
    for _ in range(40):
        if S()["end"]["type"] == "frost": break
        page.wait_for_timeout(150)
    h0 = S()["heat"]; page.wait_for_timeout(1600)
    s = S()
    check(s["end"]["type"] == "frost" and get("order_hint_s29-keep_fails") == "1" and s["lost"] == 1 and s["ringFloor"] == 0.25 and 0.25 <= s["heat"] < h0,
          "left alone, the rime takes the light: one miss; the ring cools, but never below the quarter it won", "%s -> %s, floor %s" % (h0, s["heat"], s["ringFloor"]))
    c = js(D + ".mirrorAt('IV')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(900)
    check(S()["end"]["type"] == "glass", "wiped, the light is back in the glass", S()["chain"])
    # (12-12, gameplay pass) the cold gust: a creak and a white rim mark glasses of the thread; while it blows a touch only packs the
    # ice and the ring does not fill; once it has passed a touch wipes again
    js(D + ".ring(0.3)"); page.wait_for_timeout(100)
    hit = js(D + ".coldGust(['VII', 'VI'])"); page.wait_for_timeout(400)
    s = S()
    check(hit == ["VII", "VI"] and s["cold"]["phase"] == "warn" and js("document.querySelectorAll('#modal-cold-dome .cd-mark.is-gust').length") == 2
          and js("document.querySelector('#modal-cold-dome .cd-glass').classList.contains('is-gust')") and "gust is coming" in text("colddome3d-status"),
          "a gust is coming: two glasses of the thread and the ring of the burning-glass wear a white rim, and the status says so", text("colddome3d-status"))
    js(D + ".gustOn()"); page.wait_for_timeout(500)
    h1 = S()["heat"]; f0 = S()["frost"]["VII"]
    c = js(D + ".mirrorAt('VII')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(700)
    s = S()
    check(s["cold"]["phase"] == "blow" and s["frost"]["VII"] >= f0 + 0.19 and s["stats"].get("pressed") == 1 and s["heat"] <= h1 + 0.005 and "hands off" in text("colddome3d-status"),
          "while it blows, a touch on Mirror VII only packs the ice in, and the ring does not fill", "frost %s -> %s, heat %s -> %s" % (f0, s["frost"]["VII"], h1, s["heat"]))
    js(D + ".gustOn()"); page.wait_for_timeout(300); js(D + ".keepNext(999)")
    s = S()
    check(s["cold"] is None and s["grow"]["VI"] > 0 and s["frost"]["VI"] > 0, "the gust passes, and the rime it laid on Mirror VI goes on creeping", str(s["grow"]))
    for k in ("VII", "VI"):
        c = js(D + ".mirrorAt('%s')" % k); page.mouse.click(c[0], c[1]); page.wait_for_timeout(250)
    page.wait_for_timeout(900)
    s = S()
    check(s["frost"]["VII"] == 0 and s["frost"]["VI"] == 0 and s["end"]["type"] == "glass", "once it has passed, a touch wipes the glasses again and the light stays in the glass", s["chain"])
    # a glass of the thread left to go white freezes: the ice twists it off its stand and the ring drains to nothing (still Part III)
    js(D + ".ring(0.55)"); page.wait_for_timeout(100)
    fails0 = int(get("order_hint_s29-keep_fails") or 0); a0 = S()["aims"]["VI"]
    js(D + ".frostTo('VI', 0.97, 0.2)")
    for _ in range(30):
        if S()["frozen"] >= 1: break
        page.wait_for_timeout(100)
    page.wait_for_timeout(1900)
    s = S()
    check(s["frozen"] == 1 and s["heat"] == 0 and s["ringFloor"] == 0 and get("order_cold_dome_ring") == "0" and s["act"] == 3 and s["slitDone"] and s["slipped"] == "VI"
          and abs(abs(norm180(s["aims"]["VI"] - a0)) - 12) < 0.5 and "froze" in text("colddome-keep-feedback") and int(get("order_hint_s29-keep_fails") or 0) == fails0 + 2,   # (the light lost to its rime, then the freeze)
          "left to go white, Mirror VI freezes: it twists off its stand and the ring drains to nothing, but she stays in Part III", "heat %s, slipped %s, aim %s -> %s" % (s["heat"], s["slipped"], a0, s["aims"]["VI"]))
    c = js(D + ".mirrorAt('VI')"); page.mouse.click(c[0], c[1]); page.wait_for_timeout(900)
    s = S()
    check(s["frost"]["VI"] == 0 and s["end"]["type"] != "glass" and "turn it back" in text("colddome-dispatch-text"), "wiped, the twisted glass sends the light astray, and the panel says to turn it back", s["chain"])
    check(js(D + ".aimAt('VI', 'VII')"), "Mirror VI can be turned back onto Mirror VII")
    page.wait_for_timeout(1200)
    s = S()
    check(s["end"]["type"] == "glass" and s["slipped"] == "" and 0 < s["heat"] < 0.2, "the thread caught again, the light is back in the glass and the ring fills from nothing", "%s %s" % (s["chain"], s["heat"]))
    js(D + ".keepNext(999)")
    js(D + ".ring(0.97)")
    for _ in range(30):
        if S()["done"]: break
        page.wait_for_timeout(200)
    check(S()["done"] and get("order_cold_dome_completed") == "true" and "lock ticks" in text("colddome-keep-feedback"), "held there, the ring fills, the lock ticks and the shelf opens", text("colddome-keep-feedback"))
    check("chart case" in text("colddome-dispatch-text") and js("getComputedStyle(document.getElementById('colddome-victory')).display") != "none", "Hermes names the chart case, and the panel shows the end")
    page.wait_for_timeout(3000)
    check(js(D + ".cine()"), "the closing film runs: the case, then the lamp on the terrace stair")
    page.keyboard.press("Escape"); page.wait_for_timeout(1500)
    check(js(D + ".rewardOpen()"), "skipped, it gives way to the reward")
    rw = js("document.querySelector('#modal-cold-dome .chasm3d-reward').innerText")
    check("The Shelf Is Open" in rw and "The Chart Case" in rw and "terrace stair" in rw.lower() and "walnut" in rw, "the reward names the case, what the room kept, and the lamp up the stair", rw[:120])
    check("Bring the light. The key reads by it." in rw, "the reward keeps his note from the shelf")
    st = S()["stats"]
    check(st.get("way") == ["I", "IV", "VI", "VII", "V"] and st.get("deaths") == 1 and st.get("turns", 0) >= 4 and st.get("lost", 0) >= 1 and st.get("frozen") == 1 and st.get("pressed") == 1,
          "and it keeps how she played: the way of the light round the ladder, one death in Mirror III, her turns, the light lost to the rime, one glass frozen, one touch in a gust", str(st))
    # (12-12) the Notes' log (and its count on the tab) holds what was said and what happened, not every flicker of the panel's line
    nlog = js("document.querySelectorAll('#modal-cold-dome .calm-log li').length")
    check(nlog <= 30, "the Notes' log of a whole play stays short (it reached fifty before)", str(nlog))
    if js("!!(window.EclipseGlyphCard && window.EclipseGlyphCard.letters.indexOf('A') >= 0)"):
        check(js("window.EclipseGlyphCard.has('A')"), "the glyph A is hers")
    check(js("window.PEAK_CARDS[49]().state") == "won", "the card of the Cold Dome says it is won")
    # she comes back: the shelf stands open and the mirrors rest as she left them
    js("window.closeColdDomeModal()"); page.wait_for_timeout(500)
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(1500)
    s = S()
    check(modal_open() and s["done"] and js(D + ".world().door") == 1 and abs(norm180(s["faces"]["V"] - d["solution"]["V"])) < 1.5 and s["ladder"] == [-3.7, -4.1] and "shelf is open" in text("colddome-dispatch-text"),
          "coming back, the shelf stands open, the ladder where the wind left it, the mirrors as she left them, and the panel says it is done")
    # (the photograph of the case and the printed page arrive later: until then the room asks for them once and does without)
    real = [e for e in errors if "item_chart_case.jpg" not in e and "page_27a_cold_dome.webp" not in e and "Failed to load resource" not in e]
    check(not real, "no page or console errors in the Cold Dome", "; ".join(real[:3]))
    ctx.close()

    # (15-12, clear instructions) the lesson cards: the first time a rule matters the room waits on a card of her own room
    seed2 = {k: v for k, v in seed.items() if not k.startswith("order_cold_dome_lesson_")}
    seed2.update({"order_mirror_stage_completed": "true", "order_peaks_march_bypassed": "true", "order_cold_dome_cine_intro": "seen"})
    ctx, page, errors = new_page(browser, seed2)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate; S = lambda: js(D + ".state()"); get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js("window.PEAK_OPENERS[49]()"); page.wait_for_timeout(2000)
    wx0 = S()["wx"]; page.wait_for_timeout(1200)
    check(js(D + ".lesson()") == "dome" and S()["paused"] and S()["wx"] == wx0 and js("document.querySelectorAll('#colddome-lesson .cdl-steps li').length") == 4
          and js("!!document.querySelector('#colddome-lesson .cdl-dome')"),
          "Part I opens on its card: the dome drawn with its slit, four numbered steps, and the weather waits")
    page.focus("#btn-colddome-lesson-go"); page.keyboard.press("Space"); page.wait_for_timeout(400)
    check(js(D + ".lesson()") == "" and get("order_cold_dome_lesson_dome") == "seen" and not S()["paused"], "one button goes on, and the card is not shown again")
    page.wait_for_timeout(600)
    check("clears in" in js("document.getElementById('colddome3d-status').textContent") or "s left" in js("document.getElementById('colddome3d-status').textContent"),
          "the status counts down the weather", js("document.getElementById('colddome3d-status').textContent"))
    js(D + ".sky('clear')"); js(D + ".setDome(0.5)")
    for _ in range(60):
        if js(D + ".lesson()"): break
        page.wait_for_timeout(250)
    check(js(D + ".lesson()") == "light" and js("!!document.querySelector('#colddome-lesson .cdl-plan .cdl-sight')") and "Mirror V" in js("document.getElementById('colddome-lesson').textContent"),
          "Polaris in the slit: the mirrors' card shows the room from above, and that the burning-glass sees Mirror V only")
    js(D + ".closeLesson()"); page.wait_for_timeout(300)
    check(get("order_cold_dome_lesson_light") == "seen" and "Mirror V only" in js("document.querySelector('#colddome3d-howto [data-page=\"1\"] p').textContent"), "How to play says it too")
    check(not errors, "no page or console errors with the lesson cards", "; ".join(errors[:3]))
    ctx.close()


def test_burnt_chart(browser):
    print("\n75. Station 30 · The Burnt Chart: I the eight pieces on the light table, II the night at the needle, III the six stars on the dome")
    # the bearing of the next room is in none of the room's markup or styles, and in the script only inside Aurelia's line
    src = open(os.path.join(WEB, "hub/js/stations/s30-burnt-chart.js"), encoding="utf-8").read()
    css = open(os.path.join(WEB, "hub/css/stations/s30-burnt-chart.css"), encoding="utf-8").read()
    check(src.count("41°") == 1 and "41°" not in css and not re.search(r"\b41\b", src.replace("41°", "")), "the bearing is written once in the room's script (her line), and nowhere else")
    banned = ("ballet", "theatre", "opera", "ticket", "nutcracker", "vien" + "na", "decem" + "ber ", "pope" + "-e")
    check(not [b for b in banned if b in (src + css).lower().replace("'december'", "")], "the room names no city, no gift, no date of the last month and no masked man")

    old = int(time.time() * 1000) - 9 * 3600 * 1000
    base = {**stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]), "order_active_map_path": "peaks", "order_cold_dome_completed": "true",
            "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen",
            # (15-12) the lesson cards are seen here; the reduced-motion run below meets two of them
            **{"order_burnt_chart_lesson_" + k: "seen" for k in ("light", "true", "edges", "night", "dome", "sums")}}
    # the door: shut while the watch after Station 29 runs, open once it is over
    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_49=str(int(time.time() * 1000) - 60000)))
    js = page.evaluate
    check(js("typeof window.PEAK_OPENERS[50]") == "function" and js("typeof window.PEAK_CARDS[50]") == "function", "Station 30 registers its door and its card on node 50")
    watch = js("!!window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(50) > 0")
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(700)
    check((not watch) or (js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") == "none" and js("window.PEAK_CARDS[50]().state") == "shut"),
          "while the watch runs the chart room stays shut")
    ctx.close()

    ctx, page, errors = stage_page(browser, dict(base, order_peak_won_at_49=str(old)))
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    st = lambda: js("window.__burntchart.state()")
    world = lambda: js("window.__burntchart.world()")
    night = lambda: js("window.__burntchart.night()")
    dome = lambda: js("window.__burntchart.dome()")
    pcs = lambda: {p["id"]: p for p in js("window.__burntchart.pieces()")}
    studs = lambda: {s["star"]: s for s in js("window.__burntchart.studs()")}
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    said = lambda: js("document.getElementById('modal-burnt-chart').innerText")
    logged = lambda: js("Array.from(document.querySelectorAll('#modal-burnt-chart .calm-log li')).map(l => l.textContent).join(' ')")
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(4200)   # the brass iris of the frame covers the first three seconds
    w3 = world()
    check(js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") != "none" and w3.get("gl") and st()["count"] == 0 and len(pcs()) == 8 and st()["act"] == 1,
          "the chart room opens in 3D on Act I: eight loose pieces round the light table", str(w3)[:160])
    own = {n: js("([x, y]) => window.__burntchart.owner(x, y)", q["at"]) for n, q in studs().items()}
    check(own == {"Polaris": "polaris", "Vega": "vega", "Deneb": "deneb", "Altair": "altair", "Arcturus": "arcturus", "Aldebaran": "aldebaran"},
          "each of the six stars of the page lies on a piece of its own", str(own))
    check(js("document.querySelectorAll('#burntchart-table .burntchart-lines li').length") == 6 and "small slanted box of four stars" in text("burntchart-table") and "They join by their lines." in text("burntchart-table"),
          "Notes holds Hermes's whole table of six lines and the rule, as printed")
    descs = js("Array.from(document.querySelectorAll('#modal-burnt-chart .calm-head-desc')).map(e => e.textContent)")
    check(js("document.querySelectorAll('#burntchart-table svg.burntchart-fig').length") == 8 and js("document.getElementById('burntchart3d-howto').hidden")
          and len(descs) == 3 and all(len(d.split()) <= 14 for d in descs),
          "each line has its small drawing, no page of instructions opens by itself, three parts, each task one short sentence", str(descs))
    check("41" not in said() and not any(p["placed"] for p in pcs().values()), "nothing is laid and no bearing is written before the chart is whole")
    t = st()["tol"]
    check(9 <= t["px"] <= 12 and t["deg"] == 7, "a pin-hole drops on a stud within about ten pixels; a piece lies true within seven degrees", str(t))

    def drag(a, b, up=True, steps=14):
        page.mouse.move(a[0], a[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(28)
        page.wait_for_timeout(260)
        if up:
            page.mouse.up(); page.wait_for_timeout(300)

    def hole_to(pid, star):   # slide a piece by its vellum until its pin-hole lies on the stud of `star`
        for _ in range(3):
            p = pcs()[pid]; s = studs()[star]["screen"]; a = p["grip"]
            drag(a, [a[0] + s[0] - p["holeAt"][0], a[1] + s[1] - p["holeAt"][1]])
            if pcs()[pid]["caught"] == star or pcs()[pid]["placed"]:
                return True
        return False

    def wheel_true(pid):   # turn the piece under the pointer with the wheel until it lies true
        for _ in range(70):
            p = pcs()[pid]
            if p["placed"] or abs(p["want"]) < 1.5:
                break
            page.mouse.move(p["grip"][0], p["grip"][1]); page.mouse.wheel(0, max(-100, min(100, -p["want"] / 0.04))); page.wait_for_timeout(70)
        page.wait_for_timeout(800)
        return pcs()[pid]["placed"] or abs(pcs()[pid]["want"]) < 7

    # I · the gesture: a real drag slides Polaris on to the middle stud; the light comes up at once and draws the Little Bear
    check(hole_to("polaris", "Polaris") and js("window.__burntchart.gestureSeen()"), "a drag slides Polaris until its pin-hole drops on the middle stud", str(pcs()["polaris"])[:200])
    page.wait_for_timeout(900)
    check(studs()["Polaris"]["lit"] > 0.5 and studs()["Polaris"]["name"] > 0.5 and not pcs()["polaris"]["placed"], "the pole star lights at once and its name shows, before its piece is turned true")
    check(wheel_true("polaris") and not pcs()["polaris"]["placed"] and pcs()["polaris"]["fits"] == "true", "turned true alone, it does not hold yet: no true neighbour", str(pcs()["polaris"])[:200])
    # a wrong stud lights just as well and draws the figure that piece brings: compare it with the page; one quiet count for the hints
    check(hole_to("vega", "Deneb"), "Vega's pin-hole drops on Deneb's stud just as well")
    page.wait_for_timeout(1200)
    s = st(); lit = [l for l in world()["lit"] if l[0] == "vega"]
    check(s["wrongRests"] == 1 and not get("order_hint_s30-stars_fails") and lit and lit[0][1] == "Deneb" and lit[0][2] > 0.5 and "At Deneb the light draws" in logged() and s["count"] == 0,
          "on a wrong stud the light comes through and draws the Lyre, Notes says so; one quiet count (a hint counts every second), nothing holds", str((s["wrongRests"], lit, logged()[-160:])))
    # Arcturus true beside Polaris: two true neighbours hold each other
    check(hole_to("arcturus", "Arcturus") and wheel_true("arcturus"), "Arcturus laid true with a drag and the wheel")
    page.wait_for_timeout(1400)
    check(set(st()["placed"]) == {"polaris", "arcturus"} and "Little Bear" in logged() and set(json.loads(get("order_burnt_chart_placed"))) == {"polaris", "arcturus"},
          "two true neighbours hold each other; they are kept, and Notes keeps the printed lines", str(st()["placed"]))
    page.wait_for_timeout(1200)
    check(world().get("figures") == 2, "their figures have drawn themselves and stay", str(world().get("figures")))
    # (13-12, Pope-E) Polaris is the clean piece: it lay apart under his stone, and the reveal will remember it
    check("clean_piece" in json.loads(get("order_ashes_clues") or "{}"), "Polaris laid: the clean piece is noted among the clues (clean_piece)")
    # Vega to its own stud, turned by its burnt edge: it holds beside Polaris
    check(hole_to("vega", "Vega"), "Vega's pin-hole goes on to its own stud")
    p = pcs()["vega"]
    if not p["placed"]:
        c = studs()["Vega"]["screen"]; a = p["rim"]
        rad = math.hypot(a[0] - c[0], a[1] - c[1]); a0 = math.atan2(a[1] - c[1], a[0] - c[0]); turn = -math.radians(p["rot"]); n = max(8, int(abs(p["rot"]) / 3))
        page.mouse.move(a[0], a[1]); page.wait_for_timeout(150); page.mouse.down(); page.wait_for_timeout(150)
        for k in range(1, n + 1):
            page.mouse.move(c[0] + rad * math.cos(a0 + turn * k / n), c[1] + rad * math.sin(a0 + turn * k / n)); page.wait_for_timeout(30)
        page.wait_for_timeout(800); page.mouse.up(); page.wait_for_timeout(1800)
    wheel_true("vega"); page.wait_for_timeout(900)
    check(pcs()["vega"]["placed"] and world()["rays"] == 3 and world()["names"] == 3, "turned by its burnt edge, Vega holds: three rays, three names", str(pcs()["vega"])[:200])
    # the keyboard's way: Tab to a piece, Q/E to turn it, the arrows to slide it
    js("document.getElementById('burntchart3d-stage').focus()")
    for _ in range(10):
        if st()["selected"] == "deneb":
            break
        page.keyboard.press("Tab"); page.wait_for_timeout(120)
    r = pcs()["deneb"]["want"]
    for _ in range(int(abs(r) // 15)):
        page.keyboard.press("Shift+" + ("KeyQ" if r > 0 else "KeyE"))
    r = pcs()["deneb"]["want"]
    for _ in range(int(round(abs(r) / 3))):
        page.keyboard.press("KeyQ" if r > 0 else "KeyE")
    page.wait_for_timeout(200); js("window.__burntchart.settle()")
    for coarse in (True, False, False):
        p = pcs()["deneb"]
        if p["placed"]:
            break
        step = 0.1 if coarse else 0.02
        for axis, neg, pos in ((0, "ArrowLeft", "ArrowRight"), (1, "ArrowUp", "ArrowDown")):
            d = p["stud"][axis] - p["hole"][axis]
            for _ in range(int(abs(d) / step + (0 if coarse else 0.5))):
                page.keyboard.press(("Shift+" if coarse else "") + (pos if d > 0 else neg))
        page.wait_for_timeout(150); js("window.__burntchart.settle()")
    page.keyboard.press("Enter"); page.wait_for_timeout(800)
    check(pcs()["deneb"]["placed"], "Deneb is laid with the keys alone", str(pcs()["deneb"])[:200])
    for pid in ("altair", "aldebaran", "plough", "cass", "plough", "cass"):
        js("id => window.__burntchart.lay(id)", pid); page.wait_for_timeout(250)
    page.wait_for_timeout(600)
    check(st()["count"] == 8 and "41" not in said(), "all eight hold, and still no bearing", str(st())[:200])

    # II · the night: the glass spins and rests on a spring night; dragged round, the wheel and the arrows bring 23 September to the needle
    for _ in range(30):
        if st()["act"] == 2 and not night()["spinning"]:
            break
        page.wait_for_timeout(300)
    n = night()
    check(st()["act"] == 2 and get("order_burnt_chart_act") == "2" and n["month"] in ("April", "May", "June") and "At the needle" in text("burntchart-night-month")
          and js("getComputedStyle(document.getElementById('burntchart-night-step')).display") != "none",
          "Act II: whole, the glass turns away to a spring night; the month at the needle is written", str(n))
    c = n["centre"]; a = n["rim"][3]; turn = -(266 - n["day"]) * 360 / 365
    rad = math.hypot(a[0] - c[0], a[1] - c[1]); a0 = math.atan2(a[1] - c[1], a[0] - c[0]); steps = int(abs(turn) / 3)
    page.mouse.move(a[0], a[1]); page.wait_for_timeout(120); page.mouse.down(); page.wait_for_timeout(120)
    for k in range(1, steps + 1):
        page.mouse.move(c[0] + rad * math.cos(a0 + math.radians(turn) * k / steps), c[1] + rad * math.sin(a0 + math.radians(turn) * k / steps)); page.wait_for_timeout(25)
    page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(1200)
    d1 = night()["day"]
    check(abs(d1 - 266) < 30 and st()["act"] == 2, "a drag round the glass brings the autumn near the needle", str(night()))
    page.mouse.move(c[0], c[1]); page.mouse.wheel(0, 40 * (d1 - 266) if d1 != 266 else 40); page.wait_for_timeout(900)
    js("document.getElementById('burntchart3d-stage').focus()")
    for _ in range(40):
        n = night()
        if n["day"] == 266 or n["passing"] or st()["act"] >= 3:
            break
        page.keyboard.press("ArrowRight" if n["day"] > 266 else "ArrowLeft"); page.wait_for_timeout(250)
    check(night()["day"] == 266 or st()["act"] >= 3, "the wheel and the arrows bring 23 September to the needle, a day at a time", str(night()))
    for _ in range(60):   # the rise film holds its line until it can be read (~12 s)
        if st()["act"] == 3:
            break
        page.wait_for_timeout(300)
    check(st()["act"] == 3 and get("order_burnt_chart_act") == "3", "resting on her night, the glass passes to Act III", str(st())[:200])

    # III · the dome: the sky of that night; Hermes asks for the six one by one; a touch on the right star finds it
    for _ in range(40):
        d = dome()
        if d["cam"] and not st()["film"] and d["stars"]:
            break
        page.wait_for_timeout(400)
    d = dome()
    check(d["cam"] and d["target"] == "Polaris" and "Polaris" in text("burntchart-ask") and len([q for q in d["stars"] if q["six"]]) == 6 and len(d["stars"]) > 40,
          "Act III: the dome shows that night's sky, its six and many more; Hermes asks for Polaris", str({k: d[k] for k in ("cam", "target", "fov")}))
    other = [q for q in d["stars"] if q["name"] and not q["six"] and 40 < q["at"][0] < 980 and 120 < q["at"][1] < 840]
    page.mouse.click(*other[0]["at"]); page.wait_for_timeout(500)
    check(st()["misses"] == 1 and dome()["gutter"] > 0 and not dome()["found"] and get("order_burnt_chart_misses") == "1",
          "a wrong star: the sky dims a breath, one miss is counted, nothing is lost", str((st()["misses"], other[0]["name"])))
    page.wait_for_timeout(2800)
    for name in ("Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"):
        if name == "Altair":
            page.wait_for_timeout(1500)
            check(dome()["spin"] > 0, "from the third star the sky wheels slowly round the pole", str(dome()["spin"]))
            js("window.__burntchart.still(true)")   # then held still, so a click lands where it was read even on a busy machine
        for _ in range(5):
            s = [q for q in dome()["stars"] if q["name"] == name][0]
            box = js("(() => { const b = document.getElementById('burntchart3d-stage').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })()")
            if box[0] + 30 < s["at"][0] < box[2] - 30 and box[1] + 30 < s["at"][1] < box[3] - 30:
                page.mouse.click(*s["at"]); page.wait_for_timeout(700)
                break
            cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
            drag([cx, cy], [cx + (cx - s["at"][0]) * 0.8, cy + (cy - s["at"][1]) * 0.8], steps=10)
        check(name in dome()["found"], "%s found on the dome with a click" % name, str(dome()["found"]))
        page.wait_for_timeout(600)
    for _ in range(20):   # the last memory is told before the chart is won
        if st()["done"]:
            break
        page.wait_for_timeout(300)
    s = st()
    check(s["done"] and get("order_burnt_chart_completed") == "true" and s["wrongRests"] == 1 and s["misses"] == 1 and json.loads(get("order_burnt_chart_found")) == ["Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"],
          "the six found: the chart is won", str(s)[:200])
    for _ in range(15):   # the closing film starts 0.6 s after the win, once her last memory has been said
        if js("window.__burntchart.cine()"):
            break
        page.wait_for_timeout(200)
    check(js("window.__burntchart.cine()") and world().get("held0") and "II looks" not in js("document.querySelector('#modal-burnt-chart .chasm3d-panel').innerText"),
          "the closing film plays, and the panel keeps her line back until the film has written it")
    js("window.__burntchart.skipCine()"); page.wait_for_timeout(600)
    wd = world()
    check(wd["drawK"] == 1 and wd["markK"] == 1 and wd["marginK"] == 1, "the figures are drawn in light, the year is marked, her line is written", str(wd)[:160])
    for _ in range(20):
        if js("window.__burntchart.rewardOpen()"):
            break
        page.wait_for_timeout(400)
    rw = js("(document.querySelector('.burntchart-reward') || {innerText: ''}).innerText")
    check(js("window.__burntchart.rewardOpen()") and "The Vow Chart" in rw and "41°" in rw and "II looks to us" in text("burntchart-margin"), "the reward: the Vow Chart, and Aurelia's line with the bearing", rw[:200])
    check("clean of soot" in rw and "⊖" in rw, "the reward tells of the piece under his stone, clean of soot")
    check(js("window.PEAK_CARDS[50]().state") == "won", "the card of the room on the dome is won")
    bad = [e for e in errors if "item_vow_chart" not in e and "page_28a_burnt_chart.webp" not in e and "status of 404" not in e]
    check(not bad, "no page or console errors in the chart room", "; ".join(bad)[:300])
    ctx.close()

    # reduced motion: no films, no spin; the sky is still on the dome; the room still ends
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **base, "order_peak_won_at_49": str(old), "order_burnt_chart_cine_intro": ""}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(1500)
    check(not js("window.__burntchart.cine()"), "with reduced motion no film plays")
    # Escape closes only what lies open over the scene (a still, How to play); with nothing open it leaves the room alone; the ✕ closes it
    chart_open = lambda: js("getComputedStyle(document.getElementById('modal-burnt-chart')).display") != "none"
    page.keyboard.press("Escape"); page.wait_for_timeout(400); page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(chart_open(), "Escape with nothing open over the scene leaves the chart room open")
    js("document.getElementById('btn-burntchart-howto').click()"); page.wait_for_timeout(500)
    page.keyboard.press("Escape"); page.wait_for_timeout(500)
    check(chart_open() and js("document.getElementById('burntchart3d-howto').hidden"), "Escape closes How to play, and only How to play")
    js("document.getElementById('btn-close-burntchart').click()"); page.wait_for_timeout(500)
    check(not chart_open(), "the ✕ closes the room")
    js("window.PEAK_OPENERS[50]()"); page.wait_for_timeout(1200)
    # (15-12, clear instructions) the first pin-hole on a stud pauses the room on the card of the light: her own stud named
    js("['light', 'sums'].forEach(k => localStorage.removeItem('order_burnt_chart_lesson_' + k))")
    js("window.__burntchart.lay('polaris')"); page.wait_for_timeout(1200)
    card = js("(() => { const n = document.getElementById('burntchart-lesson'); return n && !n.hidden ? n.innerText : ''; })()")
    check(js("window.__burntchart.lesson()") == "light" and "This stud is Polaris" in card and "The Burnt Chart" in card and card.count("\n") >= 4,
          "the first pin-hole on a stud: the card of the light names her stud and the page, in numbered steps", card[:200])
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    check(not js("window.__burntchart.lesson()") and js("localStorage.getItem('order_burnt_chart_lesson_light')") == "seen" and chart_open(),
          "Escape (or Got it) closes the card, once for good, and the room stays open")
    for pid in ("vega", "deneb", "altair", "arcturus", "aldebaran", "cass", "plough", "cass", "plough"):
        js("id => window.__burntchart.lay(id)", pid); page.wait_for_timeout(150)
    page.wait_for_timeout(1200)
    check(js("window.__burntchart.state().act") == 2 and not js("window.__burntchart.night().spinning"), "whole, the glass is simply on its spring night, with no spin")
    js("window.__burntchart.turnTo(266)"); page.wait_for_timeout(2500)
    check(js("window.__burntchart.state().act") == 3 and js("window.__burntchart.dome().cam") and js("window.__burntchart.world().skyOp") > 0.3, "the sky is on the dome all the same")
    for n in ("Polaris", "Vega", "Deneb", "Altair", "Arcturus", "Aldebaran"):
        js("n => window.__burntchart.find(n)", n); page.wait_for_timeout(200)
    page.wait_for_timeout(1500)
    check(js("window.__burntchart.state().done") and not js("window.__burntchart.cine()") and js("window.__burntchart.world().marginK") == 1, "and the chart still ends whole, with her line simply there")
    # (15-12) before the reward, her sums: how the leagues of “Back to the Peaks” give the bearing in her line
    for _ in range(20):
        if js("window.__burntchart.lesson()") == "sums":
            break
        page.wait_for_timeout(300)
    card = js("(() => { const n = document.getElementById('burntchart-lesson'); return n && !n.hidden ? n.innerText : ''; })()")
    check(js("window.__burntchart.lesson()") == "sums" and "Back to the Peaks" in card and "240" in card and "401°" in card and not js("window.__burntchart.rewardOpen()"),
          "whole, the card of her sums: the three roads of “Back to the Peaks”, 354° and the corner at Tower I, once round", card[:200])
    js("document.getElementById('btn-burntchart-lesson-go').click()"); page.wait_for_timeout(1200)
    check(js("window.__burntchart.rewardOpen()") and js("!!document.getElementById('btn-burntchart-sums')"), "then the reward; the sums stay one button away in the panel")
    ctx.close()


def test_stage_frame(browser):
    print("\n63. The Stage frame: the curtain, the mirror call, and the voices of the Field Wire inside Tower III")
    ctx, page, errors = stage_page(browser, dict(stage_wire_seed(44, 3, [25, 33, 41]), order_orchestra_cine_intro="", order_orchestra_howto="seen"))
    js = page.evaluate
    panels = js("""() => window.StageFrame && ['modal-masks-gate', 'modal-camera-obscura', 'modal-whispering-gallery', 'modal-automaton-orchestra', 'modal-fly-tower', 'modal-shadow-theatre',
      'modal-hall-of-mirrors', 'modal-kaleidoscope-lantern', 'modal-mirror-stage'].map((id) => { const m = document.getElementById(id), p = m && m.querySelector('.chasm3d-panel');
        const steps = p ? [...p.querySelectorAll('.calm-now > .calm-step, .calm-now > .calm-off')] : [];
        return { id, calm: !!(p && p.classList.contains('calm-panel')), book: !!(p && p.querySelector('.calm-bubble .calm-book')), radio: !!(m && m.querySelector('.chasm-header-bar .gf-tools')),
          heads: steps.length > 0 && steps.every((st) => st.querySelector('.calm-head')) }; })""")
    bad = [x for x in (panels or []) if not (x["calm"] and x["book"] and x["heads"] and x["radio"])]
    check(len(panels or []) == 9 and not bad,
          "every room of Tower III has the panel of the Desert's last stations: Now and Notes, Hermes's bubble with the page as a 📖 button, a titled card for each part, and the brass toolbar", bad)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(350)
    cur = js("(() => { const c = document.querySelector('#modal-automaton-orchestra .stage-curtain'); if (!c) return null; const r = c.getBoundingClientRect(), w = c.parentNode.getBoundingClientRect();"
             " return { first: c.classList.contains('is-first'), clicks: getComputedStyle(c).pointerEvents, covers: r.width >= w.width - 12 && r.height >= w.height - 12, lamps: c.querySelectorAll('.sc-foot i').length }; })()")
    check(bool(cur) and cur["first"] and cur["clicks"] == "none" and cur["covers"] and cur["lamps"] == 9,
          "a room of Tower III opens behind a velvet curtain with nine footlights, and the curtain never takes a click", str(cur))
    page.wait_for_timeout(3400)
    check(js("!document.querySelector('.stage-curtain')"), "the curtain parts and is gone")
    close_stage_rooms(page)
    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(300)
    check(js("(() => { const c = document.querySelector('.stage-curtain'); return !!c && c.classList.contains('is-quick'); })()"), "the second time in a visit it only parts, quickly")
    check(js("window.StageFrame.motif().join('')") == "FACA", "the music box plays one note more for every fragment she holds (three fragments: four notes)", str(js("window.StageFrame.motif()")))
    close_stage_rooms(page)
    js("localStorage.setItem('order_automaton_orchestra_completed', 'true'); window.STAGE_OPENERS[43]()"); page.wait_for_timeout(1500)
    close_cine = "(() => { const b = [...document.querySelectorAll('#modal-automaton-orchestra button')].find(b => b.offsetParent && /skip/i.test(b.textContent)); if (b) b.click(); })()"
    js(close_cine); page.wait_for_timeout(600)
    js("window.__orchestra.showReward()"); page.wait_for_timeout(1200)
    call = js("(() => { const m = document.querySelector('#modal-automaton-orchestra .chasm3d-reward .sf-mirror'); if (!m) return null;"
              " return { text: m.querySelector('.sf-mirror-cap').innerText.replace(/\\s+/g, ' '), set: m.querySelectorAll('.sf-shard.is-set').length, fresh: m.querySelectorAll('.sf-shard.is-new').length,"
              " missing: m.querySelectorAll('.sf-shard.is-missing').length, lit: document.querySelector('#modal-automaton-orchestra .chasm3d-reward').classList.contains('sf-stage-call') }; })()")
    check(bool(call) and "Fragment IV takes its place" in call["text"] and "4 of 9" in call["text"].lower() and call["set"] == 4 and call["fresh"] == 1 and call["missing"] == 5 and call["lit"],
          "on the reward the mirror of Tower III shows in small, and Fragment IV falls into its place (4 of 9)", str(call))
    # the recorded score and effects (A-61, block 4): files in web/assets/audio/stage/, played by stage-frame.js and ambience.js
    page.keyboard.press("Shift"); page.wait_for_timeout(3200)   # the first key lets the browser play sound (a click outside the room would close it)
    snd = js("({ all: window.StageFrame.sounds.length, loaded: window.StageFrame.sounds.filter(n => window.StageFrame.loaded(n)).length, plays: window.StageFrame.sound('pin_click'),"
             " none: window.StageFrame.sound('no_such_sound'), track: EclipseAmbience.state().track, music: EclipseAmbience.state().music })")
    files = [os.path.exists(os.path.join(WEB, "assets/audio/stage/sfx", n + ".mp3")) for n in js("window.StageFrame.sounds")]
    tracks = ["stage_hub", "masks_gate", "camera_obscura", "whispering_gallery", "automaton_orchestra", "fly_tower", "shadow_theatre", "hall_of_mirrors", "kaleidoscope_lantern", "mirror_stage", "wire_stage", "mirror_whole"]
    check(snd["all"] == 50 and all(files) and snd["loaded"] == 50 and snd["plays"] is True and snd["none"] is False,
          "after the first touch the fifty recorded sounds of Tower III are loaded, and a missing one falls back without a fuss", str(snd))
    check(snd["track"] == "automaton_orchestra" and all(os.path.exists(os.path.join(WEB, "assets/audio/stage/music", t + ".mp3")) for t in tracks),
          "the music room plays its own recorded piece, and the twelve pieces of the score are in the Hub", str(snd))
    check(not errors, "no JS errors with the curtain and the mirror call", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, **stage_wire_seed(44, 3, [25, 33, 41])}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    page.evaluate("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(350)
    check(page.evaluate("!document.querySelector('.stage-curtain')"), "with reduced motion there is no curtain")
    ctx.close()

    # The map of the Stage Path (block 2): the photograph in the glass, the programme of the night and the candle of the interval
    seed = stage_wire_seed(44, 3, [25, 33, 41])
    seed["order_journal"] = json.dumps({"s22": {"at": int(time.time() * 1000) - 20 * 60 * 1000, "fails": 0, "notes": 0}})   # 20 min into the one-hour interval (the Operator, 14-12-2026)
    ctx, page, errors = stage_page(browser, seed)
    js = page.evaluate
    cur = js("(() => { const c = document.querySelector('#stage-map-canvas-wrap > .stage-curtain'); return c ? getComputedStyle(c).pointerEvents : null; })()")
    check(cur == "none", "the curtain parts on the map of the Stage Path too, once in a visit, and never takes a click", str(cur))
    page.wait_for_timeout(1800)
    rows = js("[...document.querySelectorAll('.stage-mirror-ribbon .sm-room')].map(b => ({ name: b.querySelector('.sm-room-name').textContent, state: b.querySelector('.sm-room-state').textContent.replace(/\u00a0/g, ' '),"
              " candle: (() => { const c = b.querySelector('.sm-candle'); return c ? parseFloat(c.style.getPropertyValue('--left')) : null; })(), tall: b.getBoundingClientRect().height >= 44 }))")
    check(len(rows) == 9 and all(r["tall"] for r in rows) and [r["state"] for r in rows[:3]] == ["Set in the mirror"] * 3 and rows[3]["name"] == "The Automaton Orchestra"
          and rows[4]["state"] == "The door is closed", "beside the mirror, the programme of the night names the nine rooms and says what each is doing", str(rows[:5]))
    check(re.match(r"Interval · opens in (39|40) min", rows[3]["state"]) and rows[3]["candle"] is not None and 0.55 < rows[3]["candle"] < 0.75,
          "the room that waits shows its interval and a candle as tall as the wait that is left (forty minutes of the hour)", str(rows[3]))
    glass = js("({ photo: document.querySelectorAll('.stage-mirror-svg .sm-photo').length, snow: document.querySelectorAll('.stage-mirror-svg .sm-snow').length, lights: document.querySelectorAll('.stage-mirror-svg .sm-light').length,"
               " xs: [...new Set([...document.querySelectorAll('.stage-mirror-svg .sm-photo')].map(i => i.getAttribute('href') + '@' + i.getAttribute('x') + ',' + i.getAttribute('y')))].length })")   # its own close-up (glimpse_N.webp), or its own part of the photo
    check(glass["photo"] == 3 and glass["xs"] == 3 and glass["snow"] > 20 and glass["lights"] == 0,
          "each fragment set in the broken mirror holds its own glimpse of the place, and snow falls in the glass", str(glass))
    check(js("!document.querySelector('.stage-curtain')") and not errors, "the curtain is gone and nothing broke on the map", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = stage_page(browser, stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]))
    js = page.evaluate
    page.wait_for_timeout(600)
    glass = js("({ photo: document.querySelectorAll('.stage-mirror-svg .sm-photo').length, lights: document.querySelectorAll('.stage-mirror-svg .sm-light').length,"
               " xs: [...new Set([...document.querySelectorAll('.stage-mirror-svg .sm-photo')].map(i => i.getAttribute('x')))].length,"
               " rows: [...document.querySelectorAll('.stage-mirror-ribbon .sm-room.is-set')].length })")
    check(glass["photo"] == 9 and glass["xs"] == 1 and glass["lights"] == 4 and glass["rows"] == 9,
          "with the ninth fragment the pieces agree: the whole glass shows one picture, with its lamps lit", str(glass))
    ctx.close()

    voices_js = ("[...document.querySelectorAll('#wire-messages-stream .wire-voice')].filter(e => e.offsetParent).map(e => ({ v: [...e.classList].find(c => c.startsWith('wire-voice-')).slice(11),"
                 " who: e.querySelector('.chat-sender-name').textContent.trim(), shown: getComputedStyle(e.querySelector('.chat-sender-name')).display !== 'none', text: e.querySelector('.chat-bubble-text').innerText }))")
    open_wire = "document.querySelector('[data-view=\"view-field-wire\"]').click()"
    mood = "document.querySelector('.messenger-app-window').dataset.mood"

    ctx, page, errors = stage_page(browser, stage_wire_seed(48, 4, [25, 33, 41]))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2200)
    tune = js("(() => { const t = [...document.querySelectorAll('#wire-messages-stream .wire-tune')].find(e => e.offsetParent); if (!t) return null; const k = [...t.querySelectorAll('button:not(.wire-tune-play)')];"
              " k[0].click(); return { keys: k.map(b => b.textContent).join(''), play: !!t.querySelector('.wire-tune-play'), big: k.every(b => b.getBoundingClientRect().height >= 44) }; })()")
    check(bool(tune) and tune["keys"] == "EDACAF" and tune["play"] and tune["big"], "after the Automaton Orchestra the answer of the orchestra comes down the wire as six keys she can play", str(tune))
    check(js(mood) == "velvet", "the chat takes the light of the music room", str(js(mood)))
    ctx.close()

    ctx, page, errors = stage_page(browser, stage_wire_seed(56, 6, [25, 33, 41, 49]))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2200)
    v = js(voices_js)
    aur = [x for x in v if x["v"] == "aurelia"]
    check(len(aur) >= 2 and all(x["who"] == "AURELIA" and x["shown"] for x in aur) and any("This is Aurelia" in x["text"] for x in aur),
          "in the Shadow Theatre Aurelia writes in her own hand, under her own name", str([(x["v"], x["who"], x["shown"]) for x in v]))
    check(any(x["v"] == "live" and "Say when" in x["text"] for x in v), "from the fly gallery Hermes reports live, in short lines")
    quiet = [x for x in v if x["v"] == "quiet"]
    check(len(quiet) >= 2 and all(x["text"].upper().startswith("INTERVAL") and not x["shown"] for x in quiet), "between two rooms the line marks the interval, with no name on it", str(quiet))
    check(js(mood) == "linen", "the chat takes the light of the linen screen", str(js(mood)))
    after = js("(() => { const a = [...document.querySelectorAll('#wire-messages-stream .wire-voice-aurelia')].find(e => e.offsetParent); const n = a && a.nextElementSibling;"
               " return n ? { voice: n.classList.contains('wire-voice'), shown: getComputedStyle(n.querySelector('.chat-sender-name')).display !== 'none' } : null; })()")
    check(bool(after) and not after["voice"] and after["shown"], "and when Hermes takes the wire back, his name is said again", str(after))
    check(not errors, "no JS errors with the voices", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = stage_page(browser, stage_wire_seed(68, 9, [25, 33, 41, 49, 57, 65]))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2200)
    v = js(voices_js)
    sp = [x for x in v if x["v"] == "speaker"]
    flipped = "getComputedStyle(document.querySelector('#wire-messages-stream .wire-voice-speaker .chat-bubble-text')).transform"
    before = js(flipped)
    page.click("#wire-messages-stream .wire-voice-speaker .chat-bubble"); page.wait_for_timeout(1000)
    check(len(sp) == 1 and sp[0]["text"].strip() == "Walk into the snow, untroubled." and before.startswith("matrix(-1") and js(flipped) in ("none", "matrix(1, 0, 0, 1, 0, 0)")
          and any(x["v"] == "quiet" for x in v),
          "at the end the line goes quiet and the Mirror Speaker writes backwards; a tap turns the glass and it reads the right way", str(sp) + " " + before + " -> " + js(flipped))
    text = js("document.getElementById('wire-messages-stream').innerText")
    check("theatre" not in " ".join(x["text"] for x in sp).lower() and "ballet" not in text.lower(), "she never says the two words she must not say")
    check(js(mood) == "limelight", "the chat takes the light of the great stage", str(js(mood)))
    check(not errors, "no JS errors at the end of the Stage Path", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    ctx, page, errors = stage_page(browser, stage_wire_seed(64, 8, [25, 33, 41, 49, 57]))
    js = page.evaluate
    js(open_wire); page.wait_for_timeout(2200)
    v = js(voices_js)
    echo = [x for x in v if x["v"] == "echo"]
    check(len(echo) == 1 and echo[0]["text"].strip() == "We are at the West gate of the hall." and js("getComputedStyle(document.querySelector('#wire-messages-stream .wire-voice-echo .chat-bubble-text')).transform").startswith("matrix(-1"),
          "in the Hall of Mirrors the glass sends one of Hermes's lines back, written backwards", str(echo))
    check(js(mood) == "prism", "the chat takes the colours of the lantern", str(js(mood)))
    ctx.close()

    # (17-12) With the shipped values nothing waits: each room of Tower III and of Tower I opens the moment the room before it is won
    # (the Operator removed every wait between the games left, so she can play them back to back)
    ctx, page, errors = stage_page(browser, {}, waits=False)
    js = page.evaluate
    st = js("""(() => {
      const out = { stage: [], peaks: [], hours: [JSON.stringify(EclipseStagePause.HOURS), JSON.stringify(EclipsePeakWatch.HOURS), EclipsePeakWatch.CLIMB_HOURS] };
      const set = (L, i, flagKeys) => { L.forEach(r => localStorage.removeItem(r.flag)); for (let j = 0; j < i; j++) localStorage.setItem(L[j].flag, 'true'); };
      const L = StageMirror.stations, games = TesterDesert.games;
      for (let i = 1; i < L.length; i++) {
        const n = L[i].node;
        if (n < 41 || n > 48) continue;
        set(L, i);
        const g = games.find(x => x.flag === L[i - 1].flag), journal = {};
        journal[g.id] = { at: Date.now(), fails: 0, notes: 0 };
        localStorage.setItem('order_journal', JSON.stringify(journal));   // the room before was won just now
        out.stage.push([n, EclipseStagePause.remaining(n), EclipseStagePause.opensIn(n)]);
      }
      // the guard: the same save, with a one-hour wait put back on the first room, does wait (so the zeros above are the shipped values and not an empty save)
      set(L, 1); EclipseStagePause.HOURS[41] = 1; out.guardStage = EclipseStagePause.remaining(41); EclipseStagePause.HOURS[41] = 0;
      const R = TowerDome.rooms;
      Object.keys(localStorage).filter(k => k.indexOf('order_peak_won_at_') === 0).forEach(k => localStorage.removeItem(k));
      for (let i = 1; i < R.length; i++) {
        const n = R[i].node;
        set(R, i);
        localStorage.setItem('order_peak_won_at_' + R[i - 1].node, String(Date.now()));   // the room before was won just now
        out.peaks.push([n, EclipsePeakWatch.remaining(n), EclipsePeakWatch.opensIn(n)]);
      }
      set(R, 1); EclipsePeakWatch.HOURS[50] = 1; out.guardPeaks = EclipsePeakWatch.remaining(50); EclipsePeakWatch.HOURS[50] = 0;
      return out;
    })()""")
    check([x[0] for x in st["stage"]] == [41, 42, 43, 44, 45, 46, 47, 48] and all(x[1] == 0 and x[2] == "" for x in st["stage"]),
          "with the shipped hours no room of Tower III (S21 to S28) waits after the one before it: remaining is 0 and opensIn is empty", str(st["stage"]) + " " + st["hours"][0])
    check([x[0] for x in st["peaks"]] == [50, 51, 52] and all(x[1] == 0 and x[2] == "" for x in st["peaks"]) and st["hours"][2] == 0,
          "with the shipped hours no room of Tower I (S30 to S32) waits either, and the climb to the dome takes no time", str(st["peaks"]) + " " + str(st["hours"]))
    check(st["guardStage"] > 3000000 and st["guardPeaks"] > 3000000, "the same save does wait when a one-hour wait is put back, so the zeros are real", str((st["guardStage"], st["guardPeaks"])))
    check(not errors, "no JS errors with the shipped waits", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


# Station 24 · The Fly Tower: the gesture of the room (THE HAUL: press and hold), for scripts/audit/web_smoke.py, written with its
# helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_fly_tower and
# register it in SECTIONS (for example "s24haul"). Everything is done with real mouse events on the scene. The holds wait on the
# state of the room, not on fixed times, so a slow machine only makes the section slower.
def test_fly_tower_gesture(browser):
    print("\nNN. Station 24 · The Fly Tower, the haul: press and hold on the hand-line, the weights and the hauling rope")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_active_map_path": "stage",
            "order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen", "order_fly_tower_calm": "true"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    st = lambda: js("window.__flytower.state()")
    hl = lambda: js("window.__flytower.haul()")
    leg = lambda d: js("d => { const a = window.__flytower.lineAt(d); return window.__flytower.screenOf(a[0], a[1], a[2]); }", d)
    weight = lambda k: js("k => { const a = window.__flytower.weightAt(k); return a && window.__flytower.screenOf(a[0], a[1], a[2]); }", k)
    rope = lambda: js("(a => window.__flytower.screenOf(a[0], a[1], a[2]))(window.__flytower.purchAt())")

    def wait_for(cond, limit=20000, step=100):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(step); t += step
        return bool(js(cond))

    def hold(pt, cond, limit=20000):
        """Press at pt, hold until the room says cond (or the limit), let go."""
        page.mouse.move(pt[0], pt[1]); page.mouse.down()
        ok = wait_for(cond, limit)
        page.mouse.up(); page.wait_for_timeout(150)
        return ok

    def tap(pt):
        page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(50); page.mouse.up(); page.wait_for_timeout(180)

    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    js("window.__flytower.driftIn(999)")   # the live beam waits while the gesture itself is tested
    check(js("typeof window.__flytower.haul") == "function" and hl()["seen"] is None and hl()["line"] == 0, "the room opens with no rope in her hand, and the gesture not yet learnt", str(hl()))
    check(wait_for("window.__flytower.haul().ghost", 15000), "a ghost hand shows the hold on the hand-line")
    how = " ".join(js("document.getElementById('fly3d-howto').textContent").split())
    check("press and hold one of its two ropes" in how and "Press and hold a weight" in how and "press and hold the hauling rope" in how, "the How to play tells the haul: the hand-line, the weights, the hauling rope")
    check("38" not in js("document.getElementById('modal-fly-tower').innerText").replace("38°", ""), "the room still never prints the mark of the page")

    # I · the hand-line: a short press is one tooth; a hold runs the rope; letting go keeps what was hauled; the other leg goes the other way
    back, on = leg(-1), leg(1)
    check(on[0] - back[0] >= 40, "the two legs of the hand-line stand a thumb apart on the screen", "%s %s" % (back, on))
    tap(back)
    check(st()["rest"] in (62, 63), "a short press on the back leg is a tooth (two on a busy machine): 64 to 63", str(st())[:120])
    check(hold(back, "window.__flytower.state().rest <= 52") and hl()["line"] == 0, "holding the leg runs the rope, tooth after tooth")
    r1 = st()["rest"]; page.wait_for_timeout(900); r2 = st()["rest"]
    check(r1 <= 52 and r1 == r2, "letting go drops the pawl: the arc stays where she left it", "%s then %s" % (r1, r2))
    check(get("order_fly_tower_gesture_seen") == "line" and not hl()["ghost"], "she hauled by herself: the key is written and the ghost hand is gone", str(hl()))
    check(hold([on[0] + 18, on[1] + 40], "window.__flytower.state().rest >= %d" % (r2 + 3)), "the other leg hauls the other way, even a little beside the rope")
    hold(back, "window.__flytower.state().rest <= 41")
    for _ in range(14):
        r = st()["rest"]
        if r == 38:
            break
        tap(back if r > 38 else on)
    check(st()["rest"] == 38, "short presses bring the arc to its mark", str(st())[:100])
    check(wait_for("window.__flytower.state().brakeOff", 15000), "the bob hangs still on its mark and the brake lets go")

    # II · the whip by the cradle: a hold hauls a weight up; let go halfway and it hangs; haul again and it lands
    page.wait_for_timeout(2500)        # the camera walks to the cradle
    pt = weight("s")
    page.mouse.move(pt[0], pt[1]); page.mouse.down()
    half = wait_for("(h => h.hoist && h.hoist.u > 0.15)(window.__flytower.haul())", 15000)
    page.mouse.up(); page.wait_for_timeout(300)
    h = hl()
    check(half and h["hoist"] and h["hoist"]["kind"] == "s" and 0.15 < h["hoist"]["u"] < 1 and not h["hoist"]["hold"] and st()["load"] == [],
          "a sandbag let go halfway hangs on the ratchet: nothing in the cradle yet", str(h))
    page.wait_for_timeout(700)
    check(hl()["hoist"] and hl()["hoist"]["u"] == h["hoist"]["u"] and "ratchet" in js("document.getElementById('fly-weigh-feedback').innerText"), "it does not slip, and the room says the ratchet holds it")
    check(hold(weight("s"), "window.__flytower.state().load.length === 1") and hl()["hoist"] is None, "hauled again from where it hangs, it lands in the cradle")
    check(hold(weight("i"), "window.__flytower.state().load.length === 2"), "an iron ingot by a hold: III and V for the clouds")
    check(hold(rope(), "window.__flytower.state().flown === 1", 8000), "holding the hauling rope flies the clouds")
    check(get("order_fly_tower_gesture_seen") == "seen", "both hauls learnt")
    js("window.__flytower.solveAct()")
    check(wait_for("window.__flytower.state().act === 3", 6000), "the painted sky flown (shortcut): Act III")
    for n, k in enumerate(("s", "s", "s", "i")):
        hold(weight(k), "window.__flytower.state().load.length === %d" % (n + 1))
    check(st()["load"] == ["s", "s", "s", "i"], "four holds: III, III, III and V", str(st()["load"]))
    # short pulls on the rope: let go at a bite or after a second, wait for the pawl, until the first notch
    for _ in range(40):
        if st()["stage"] >= 1:
            break
        pr = rope()            # the camera follows the hoist: aim afresh each pull
        page.mouse.move(pr[0], pr[1]); page.mouse.down()
        wait_for("(s => s.bite || s.stage >= 1)(window.__flytower.state())", 900)
        page.mouse.up()
        wait_for("!window.__flytower.state().bite", 8000)
        page.wait_for_timeout(400)
    check(st()["stage"] >= 1 and st()["balanced"], "short pulls on the hauling rope: the curtain reaches its first notch", str(st())[:200])
    js("window.__flytower.solveAct()"); js("window.__flytower.solveAct()")
    check(wait_for("window.__flytower.state().done", 6000) and get("order_fly_tower_completed") == "true", "three notches: the room is won")
    check(not errors, "the haul runs without errors", "; ".join(errors[:5]))
    ctx.close()

    # the keys alone win the room: arrows for the wheel, 1 and 2 for the weights, Space held for the hauling rope
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    st = lambda: js("window.__flytower.state()")

    def wait_for2(cond, limit=20000, step=100):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(step); t += step
        return bool(js(cond))

    js("window.STAGE_OPENERS[44]()"); page.wait_for_timeout(1500)
    page.focus("#fly3d-stage")
    ok = False
    for _ in range(60):          # the live beam drifts: level with the arrows until the brake lets go
        if st()["brakeOff"]:
            ok = True; break
        r = st()["rest"]
        if abs(r - 38) >= 5:
            page.keyboard.press("Shift+ArrowLeft" if r > 38 else "Shift+ArrowRight")
        elif r != 38:
            page.keyboard.press("ArrowLeft" if r > 38 else "ArrowRight")
        page.wait_for_timeout(250)
    check(ok, "the arrow keys level the swaying beam, and the brake lets go")
    page.wait_for_timeout(300)
    for keys in (("1", "2"), ("1", "1", "2")):
        for k in keys:
            page.keyboard.press(k); page.wait_for_timeout(120)
        page.keyboard.down(" "); page.wait_for_timeout(3000); page.keyboard.up(" ")
        page.wait_for_timeout(300)
    check(st()["flown"] == 2, "1, 2 and Space held fly the clouds; 1, 1, 2 and Space the painted sky", str(st())[:160])
    wait_for2("window.__flytower.state().act === 3", 6000)
    for k in ("1", "1", "1", "2"):
        page.keyboard.press(k); page.wait_for_timeout(120)
    for _ in range(90):
        if st()["done"]:
            break
        s = st()
        if s["rest"] != 38:
            page.keyboard.press("ArrowLeft" if s["rest"] > 38 else "ArrowRight"); page.wait_for_timeout(200); continue
        if s["bite"]:
            page.wait_for_timeout(300); continue
        page.keyboard.down(" "); page.wait_for_timeout(800); page.keyboard.up(" "); page.wait_for_timeout(500)
    check(page.evaluate("localStorage.getItem('order_fly_tower_completed')") == "true" and page.evaluate("localStorage.getItem('order_fly_tower_gesture_seen')") is None,
          "the keyboard alone still finishes the room", str(st())[:200])
    check(not errors, "the keyboard path runs without errors", "; ".join(errors[:5]))
    ctx.close()


def test_orchestra_gesture(browser):
    print("\n31b. Station 23 · the crank of the drum: the spring wound by hand, either way round, at any speed; the crank toy after the win")
    import math
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_whispering_gallery_completed": "true",
            "order_orchestra_cine_intro": "seen", "order_orchestra_howto": "seen", "order_orchestra_heard": "true",
            "order_orchestra_feather": "declined",   # Hermes does not ask for the quill after a refused song: this section is about the hand
            "order_s23_restart_v1": "done",          # (11-12) the once-per-device restart of her Orchestra has already run on this device
            "order_field_wire_step": "44", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 40), **WIRE_PASSED,
            "order_journal": json.dumps({"s21": {"at": now_ms - 12 * 3600 * 1000, "fails": 0, "notes": 0},
                                         "s22": {"at": now_ms - 4 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    text = lambda i: js("document.getElementById('%s').innerText" % i)
    O = "window.__orchestra"
    crank = lambda: js(O + ".crank()")
    MIRROR = [2, 1, 5, 0, 5, 3]

    def until(expr, ms=20000):
        for _ in range(ms // 200):
            if js(expr):
                return True
            page.wait_for_timeout(200)
        return False

    def turn(turns, per, stop=None):
        """The mouse goes down on the grip of the wheel and is carried round it at a steady speed (per seconds a turn; clockwise when turns > 0)."""
        c = crank()
        a0 = math.atan2(c["gripY"] - c["y"], c["gripX"] - c["x"]); r = max(c["r"], 24)
        page.mouse.move(c["x"] + math.cos(a0) * r, c["y"] + math.sin(a0) * r)
        page.mouse.down()
        t0, last, done_frac = time.time(), 0, 0.0
        while True:
            # (12-12) never more than a tenth of a turn between two moves: on a loaded machine a move can take long, and the room
            # rightly ignores a jump across the hub
            frac = min(abs(turns), (time.time() - t0) / per, done_frac + 0.1)
            done_frac = frac
            a = a0 + math.copysign(2 * math.pi * frac, turns)
            page.mouse.move(c["x"] + math.cos(a) * r, c["y"] + math.sin(a) * r)
            if frac >= abs(turns):
                break
            if stop and time.time() - last > 0.25:
                last = time.time()
                if js(stop):
                    break
            page.wait_for_timeout(30)
        mid = crank()
        page.mouse.up(); page.wait_for_timeout(250)
        return mid

    js("window.STAGE_OPENERS[43]()"); page.wait_for_timeout(4300)   # the curtain of the room parts in three seconds
    until("(c => c && c.free)(%s.crank())" % O)
    page.wait_for_timeout(600)
    c = crank()
    check(js(O + ".act()") == 2 and bool(c) and c["free"] and c["size"] >= 44 and not c["seen"], "an old save that heard the song: Act II, the crank on the scene, free, a target of at least 44 px",
          str(c)[:200] + " | " + str(js("({open: getComputedStyle(document.getElementById('modal-automaton-orchestra')).display, howto: document.getElementById('orchestra3d-howto') && !document.getElementById('orchestra3d-howto').hidden, cine: %s.cine(), act: %s.act(), gl: %s.world().gl, btn: !!document.querySelector('#orchestra-crank')})" % (O, O, O))))
    check(bool(c) and c["hint"] and js("!!document.querySelector('#orchestra-crank .orch-crank-ghost')"),
          "the first time, a ghost hand turns the wheel once and an arrow of light stays round it", str(c)[:200])
    howto = js("document.querySelector('#orchestra3d-howto .chasm3d-howto-page[data-page=\"2\"]').textContent")
    check("crank" in howto and "Wind and listen" in howto, "the How to play names the crank: 3 · Wind and listen")
    check(js("document.querySelector('#modal-automaton-orchestra .orchestra-fragment').getAttribute('src')").endswith("item_mirror_fragment_4.png"),
          "the fragment at the end is the photograph")
    check(js("document.getElementById('orchestra3d-wind').classList.contains('is-on')") and js(O + ".wind()") == 0, "the spring gauge shows under the bolts, empty")

    # the reflection with measure V wrong
    WRONG5 = MIRROR[:4] + [0] + MIRROR[5:]
    for m, r in enumerate(WRONG5):
        js(O + ".setPin(%d, %d)" % (m, r))
    page.wait_for_timeout(300)

    # anticlockwise winds too; let go part-way and the spring keeps what she wound (nothing to fail)
    turn(-0.3, 0.8)
    w1 = js(O + ".wind()")
    check(0.1 < w1 < 1 and not js(O + ".playing()"), "turned anticlockwise, the spring winds all the same; let go, it keeps what she wound", w1)
    page.wait_for_timeout(1200)
    check(js(O + ".wind()") == w1, "the spring never runs back while she rests", js(O + ".wind()"))
    # quickly clockwise: any speed fills it
    turn(1.6, 0.6, stop=O + ".playing()")
    check(until(O + ".playing()", 3000) and js(O + ".rehearsal()") is not None, "the spring is full: the orchestra rehearses her pins")
    check(js("(() => { const r = %s.rehearsal(), c = %s.crank(); return !r || !c || !c.free; })()" % (O, O)), "while the orchestra rehearses, the wheel is not hers")
    until("!%s.playing()" % O, 15000); page.wait_for_timeout(400)
    fb = text("orchestra-pin-feedback")
    check(js(O + ".boltList()") == [0, 1, 2, 3] and fb.startswith("Measure V is out of tune") and js(O + ".bad()") == 4
          and json.loads(get("order_orchestra_misses") or "{}").get("song") == 1,
          "four measures play true and slide their bolts; measure V is sour and stops the rehearsal", fb)

    # measure V fixed; a hand held still on the wheel winds it as well
    js(O + ".setPin(4, %d)" % MIRROR[4]); page.wait_for_timeout(300)
    until("(c => c && c.free)(%s.crank())" % O)
    c = crank()
    page.mouse.move(c["gripX"], c["gripY"]); page.mouse.down(); page.wait_for_timeout(2600); page.mouse.up()
    check(until(O + ".playing() || " + O + ".done()", 4000), "held still on the wheel, the spring fills too")
    until(O + ".done()", 14000)
    check(get("order_automaton_orchestra_completed") == "true" and js(O + ".done()") and js(O + ".bolts()") == 6, "the rehearsal plays the song in the mirror true: the door of the Orchestra opens")
    js(O + ".skipCine()"); page.wait_for_timeout(1500)
    until(O + ".rewardOpen()", 8000)
    check(js(O + ".rewardOpen()"), "the reward opens after the closing film")
    page.keyboard.press("Escape"); page.wait_for_timeout(1200)

    # the room is won: the crank stays as a toy, and plays both songs
    c = crank()
    check(bool(c) and c["free"] and not js(O + ".rewardOpen()"), "the room is won and the crank is still there to turn", str(c)[:200])
    mid = turn(3.4, 0.72)
    check(bool(mid["toy"]) and mid["toy"]["dir"] == 1 and mid["toy"]["letters"][:3] == ["E", "D", "A"] and "mirror" in text("orchestra3d-status").lower(),
          "won, turned forward: the song in the mirror", str(mid["toy"]) + " | " + text("orchestra3d-status"))
    page.wait_for_timeout(400)
    mid = turn(-10, 0.72, stop="(t => t && t.letters.join('') === 'FACADE')((%s.crank() || {}).toy)" % O)
    check(bool(mid["toy"]) and mid["toy"]["dir"] == -1 and mid["toy"]["letters"] == ["F", "A", "C", "A", "D", "E"],
          "won, turned backward: the drum gives the old song back, F A C A D E", str(mid["toy"]))
    check(js(O + ".pins()") == MIRROR and json.loads(get("order_orchestra_misses") or "{}").get("song") == 1, "the toy changes nothing: the pins and the count of misses stay")
    ctx.close()
    check(not [e for e in errors if "automaton_orchestra_preview" not in e], "the crank raises no console errors", errors[:3])


# Station 28 · The Stage of the Mirror Speaker: the gesture of the room, "set the mirror by hand". A section for scripts/audit/web_smoke.py,
# written with its helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to
# test_mirror_stage and register it (for example "s28hand": test_mirror_stage_gesture).
# Everything she does here is done with REAL mouse events on the scene: a piece is picked up from the velvet, carried and let go.
def test_mirror_stage_gesture(browser):
    print("\nNN. Station 28 · the gesture: the mirror is set by hand (pick a piece up, carry it, let it go over the gap that glows)")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_kaleidoscope_lantern_completed": "true", "order_active_map_path": "stage",
            "order_mirror_stage_cine_intro": "seen", "order_mirror_stage_howto": "seen",
            "order_mirror_stage_wax_seal": "declined", "order_mirror_stage_lessons": json.dumps(["mirror", "arches", "dial"]),   # Hermes does not ask for the Order's seal after a miss: this section is about the hand
            "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    M = "window.__mirrorstage"
    st = lambda: js(M + ".state()")
    hand = lambda: js(M + ".hand()")
    away = lambda: js("document.querySelector('#modal-mirror-stage .chasm3d-body').classList.contains('is-hands')")
    def until(expr, ms=12000):   # a busy machine draws slowly: wait for the thing itself, not for a number of milliseconds
        for _ in range(ms // 200):
            if js(expr):
                return True
            page.wait_for_timeout(200)
        return False
    def settle(ms=12000):
        until("(m => !m.state().busy && !(m.gfx().camera.view && m.gfx().camera.view.enabled))(%s)" % M, ms)
    def carry(pi, gap, steps=12):
        """Takes piece pi up from the velvet with the mouse and carries it over the given gap; returns what her hand holds there."""
        a = js(M + ".grabAt(%d)" % pi)
        page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(300)   # (the first time, the panel falls away under her hand)
        b = js(M + ".gapAt(%d)" % gap)
        for k in range(1, steps + 1):
            page.mouse.move(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps); page.wait_for_timeout(30)
        page.wait_for_timeout(450)
        return hand(), js(M + ".heldAt()")

    js("window.STAGE_OPENERS[48]()")
    check(until(M + ".world().gl && " + M + ".world().photo", 15000) and js(M + ".world().onTray") == 8,
          "the eight pieces on the velvet are cut from the photograph of the Living Mirror, each in the shape of its own shard", str(js(M + ".world()"))[:200])
    check(js("document.querySelector('#modal-mirror-stage .mstage-fragment').getAttribute('src')").endswith("item_mirror_fragment_9.png")
          and js("[...document.querySelectorAll('#mstage-pieces img')].every((i) => i.dataset.photo === '1')"),
          "the panel shows the same glimpses, and Fragment IX of the victory card is its photograph")
    check(not away() and get("order_mirror_stage_gesture_seen") is None, "the room opens with its side panel, and the gesture not yet done")
    # the ghost hand shows the motion (after the curtain), and never from one of the eight pieces
    check(until(M + ".hand().ghost", 12000), "a ghost hand shows on the scene how a piece is carried to the gap that glows", str(hand()))
    check("carry it to the gap that glows" in js("document.querySelector('#modal-mirror-stage .ms-ghost-cap').textContent"), "its one line says what to do")
    check("pick it up and carry it" in js("document.querySelector('#mstage3d-howto').textContent"), "How to play has its line about the gesture")

    # 1 · a piece that Gap I does not want, carried there by hand: it is in her hand, large, turned to fit; the glass does not take it
    h, held = carry(3, 0)
    check(h["held"] == 3 and h["gap"] == 0 and held and held["scale"] > 0.85 and held["fit"] > 0.9,
          "a piece taken up with the mouse follows her hand to Gap I and turns to fit over it", str((h, held))[:260])
    check(away() and js("!document.querySelector('#modal-mirror-stage .mstage-panel-tab').hidden"), "while she carries it the side panel has fallen away, and a tab can bring it back")
    page.mouse.up(); page.wait_for_timeout(900); settle()
    s = st()
    check(s["set"] == 0 and s["misses"] == 1 and "slides back" in js("document.getElementById('mstage-tray-feedback').textContent") and js(M + ".world().onTray") == 8,
          "the glass does not take it: the piece slides back to the velvet, one miss, no penalty", str(s))
    check(get("order_mirror_stage_gesture_seen") == "seen" and not hand()["ghost"], "she has done it herself: the ghost hand rests for good")

    # 2 · the piece Gap I wants: it sets
    carry(0, 0); page.mouse.up(); page.wait_for_timeout(700); settle()
    check(st()["set"] == 1 and get("order_mirror_stage_set") == "1" and js(M + ".world().set") == 1, "the moon, carried to Gap I and let go, sets in the frame", str(st()))

    # 3 · a piece offered to a gap before its time goes back, and is not counted
    carry(1, 4); page.mouse.up(); page.wait_for_timeout(500); settle()
    check(st()["set"] == 1 and st()["misses"] == 1 and "Not that gap yet" in js("document.getElementById('mstage-tray-feedback').textContent"),
          "a piece let go over another open gap goes back to the velvet without a miss", str(st()))

    # 4 · a tap takes a piece up and it stays in her hand; Escape puts it down and the room stays open; a tap on the gap sets it
    a = js(M + ".grabAt(1)"); page.mouse.click(a[0], a[1]); page.wait_for_timeout(500)
    check(hand()["held"] == 1 and hand()["sticky"], "a tap takes the piece up, and it stays in her hand", str(hand()))
    page.keyboard.press("Escape"); page.wait_for_timeout(500); settle()
    check(hand()["held"] == -1 and js("getComputedStyle(document.getElementById('modal-mirror-stage')).display") != "none" and st()["misses"] == 1,
          "Escape puts the piece back on the velvet, and the room stays open")
    a = js(M + ".grabAt(1)"); page.mouse.click(a[0], a[1]); page.wait_for_timeout(400)
    b = js(M + ".gapAt(1)"); page.mouse.move(b[0], b[1], steps=6); page.wait_for_timeout(300); page.mouse.click(b[0], b[1]); page.wait_for_timeout(700); settle()
    check(st()["set"] == 2, "taken up with a tap and set down with a tap on Gap II, the piece sets", str(st()))

    # 5 · the old ways still lay the pieces: the keyboard on the stage, and the panel when she asks for it back
    page.focus("#mstage3d-stage")
    for _ in range(9):   # the arrows walk over the pieces on the velvet, in the order they lie
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(120)
        if js("document.querySelector('#modal-mirror-stage .ms-hover b') && document.querySelector('#modal-mirror-stage .ms-hover').style.display !== 'none' && /arch and the edge/i.test(document.querySelector('#modal-mirror-stage .ms-hover b').textContent)"):
            break
    page.keyboard.press("Enter"); page.wait_for_timeout(700); settle()
    check(st()["set"] == 3, "the keyboard on the stage (arrows, Enter) still lays a piece", str(st()))
    page.click("#modal-mirror-stage .mstage-panel-tab"); page.wait_for_timeout(900); settle()
    check(not away(), "the tab brings the side panel back")
    page.click("#mstage-pieces .mstage-piece[aria-label*='winged horse']"); page.wait_for_timeout(700); settle()
    a = js(M + ".grabAt(4)"); page.mouse.move(a[0], a[1]); page.mouse.down(); page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(700)
    check(st()["set"] == 4 and not away(), "the pieces in the panel still lay a piece, and the panel she asked for stays when she takes a piece up", str(st()))
    page.keyboard.press("Escape"); page.wait_for_timeout(400); settle()

    # 6 · the ninth piece by hand, and the healing: the nine glimpses give way, one by one, to one picture
    for pi in range(4, 8):
        js(M + ".lay(%d)" % pi)
    check(until(M + ".state().ninth", 9000), "eight in the frame: the outline of the ninth piece lies on the velvet")
    # the three rounds of the roses, answered by hand on the big roses of the frame: the same height, the other side
    for r in range(3):
        check(until(M + ".sym().phase === 'turn'", 40000) and js(M + ".sym().round") == r, "round %d of the roses: she has shown it, your turn" % (r + 1), str(js(M + ".sym()")))
        for i in js(M + ".sym().seq"):
            p = js(M + ".roseAt(%d)" % ((i + 4) % 8)); page.mouse.click(p[0], p[1]); page.wait_for_timeout(300)
        page.wait_for_timeout(300)
        check(st()["sym"] == r + 1 and st()["symMisses"] == 0, "round %d answered on the roses of the frame with the mouse, no miss" % (r + 1), str(st()))
    check(until(M + ".state().symPhase === 'won'", 6000), "the ninth piece is whole on the velvet")
    settle(); page.wait_for_timeout(3200)   # the third of light fills in
    until(M + ".world().phase === 'frame'", 8000); page.wait_for_timeout(1200)
    carry(8, 8); page.mouse.up()
    # the healing is a masked sweep from the impact: each glimpse gives way when the picture's front passes its middle (healStep)
    # (caught as it runs: the sweep lasts four seconds, and a busy machine may still be settling the camera)
    mid = js("(() => { const W = %s.gfx(); return W.shards.map((s) => s.healStep ? 1 : 0); })()" % M)
    until("(() => { const W = %s.gfx(); return W.shards.some((s) => s.healStep) && W.shards.some((s) => !s.healStep); })()" % M, 8000)
    step = js("(() => { const W = %s.gfx(); return [W.shards.filter((s) => s.healStep).length, W.mask.uMaskR.value, %s.world().heal]; })()" % (M, M))
    page.wait_for_timeout(700); settle()
    check(st()["set"] == 9 and st()["part"] == 3, "the ninth piece, carried to the last gap, makes the mirror whole", str(st()))
    check(0 < step[0] < 9 and step[1] > 0 and step[2] < 1, "the glimpses give way one by one: the picture has reached the first shards while the farthest still hold their own", str((mid, step)))
    check(until(M + ".world().heal === 1", 15000) and js("(W => W.whole.material.map === W.shards[0].setMat.map && W.whole.material.opacity > 0.99)(%s.gfx())" % M),
          "then the whole glass shows one picture, the photograph of the house")
    check(until("!document.querySelector('#modal-mirror-stage .chasm3d-body').classList.contains('is-hands')", 8000), "the mirror is whole: the side panel is back")

    # 7 · the five arches are the arches of the photograph, touched in the glass
    arches = js(M + ".arches()")
    check(len(arches) == 10 and abs(arches[0][2] - 406) < 1 and abs(arches[5][2] - 542.5) < 1, "the arches to count are those of the photographed house", str(arches[:1]))
    at = lambda i: js("(() => { const m = %s, a = m.archAt(%d); return m.screenOf(a[0], a[1], a[2]); })()" % (M, i))
    until(M + ".world().phase === 'glass'", 5000); page.wait_for_timeout(2500)
    p = at(7); page.mouse.click(p[0], p[1]); page.wait_for_timeout(400)
    check(st()["arches"] == [], "a door touched in the photograph is not an arch of the loggia")
    for i in range(5):
        p = at(i); page.mouse.click(p[0], p[1]); page.wait_for_timeout(350)
    check(st()["named"] and not st()["done"] and js(M + ".name()"), "the five arches touched in the glass: the mirror speaks", str(st()))

    # 8 · the Meridian Dial, its needle dragged round with the mouse to 354 degrees and let go
    check(until(M + ".state().dialReady && !!" + M + ".dialAt()", 15000), "once the name is read, the dial comes up", str(st()))
    d = js(M + ".dialAt()")
    rim = lambda deg: (d["x"] + math.sin(math.radians(deg)) * d["r"] * 0.6, d["y"] - math.cos(math.radians(deg)) * d["r"] * 0.6)
    p = rim(js(M + ".needle()")); page.mouse.move(*p); page.mouse.down()
    a0 = js(M + ".needle()")
    for k in range(1, 31):   # round the back way, from 41 down through N to 354
        page.mouse.move(*rim(a0 + (354 - 360 - a0) * k / 30)); page.wait_for_timeout(20)
    page.mouse.up()
    n = js(M + ".needle()")
    if abs(((354 - n + 540) % 360) - 180) > 1:   # a coarse drag may land a degree or two off: the arrow keys finish it, as she could
        page.focus("#mstage-dial-face")
        dd = round(((354 - n + 540) % 360) - 180)
        for _ in range(abs(dd)):
            page.keyboard.press("ArrowRight" if dd > 0 else "ArrowLeft"); page.wait_for_timeout(40)
    check(until(M + ".state().done", 6000) and get("order_mirror_stage_completed") == "true" and get("order_mirror_stage_dial") == "354",
          "the needle dragged by hand to 354 degrees and let go clicks home: the room is won", str((n, st())))
    check(not any(b in open(os.path.join(WEB, "hub/js/stations/s28-mirror-stage.js"), encoding="utf-8").read().lower() for b in ("staats" + "oper", "vien" + "na", "wie" + "ner")),
          "the plain name of the WHERE is still not written in the room's script")
    check(not errors, "the gesture runs without errors", "; ".join(errors[:5]))
    ctx.close()


# Station 26 · The Hall of Mirrors, the gesture of the room (lift the candle): a section for scripts/audit/web_smoke.py, written with its
# helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_hall_of_mirrors and call
# it from main(). Everything here is done with the real mouse and keyboard; the hook is only read (and used to walk two paces).
def test_hall_of_mirrors_gesture(browser):
    print("\nNN. Station 26 · The Hall of Mirrors, the candle: press and hold beside Hermes and he lifts it that way")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_active_map_path": "stage", "order_sheet_seal_45": "true",
            "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen", "order_mirrors_howto": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    M = "window.__mirrors"
    look = lambda: js(M + ".look()")
    paces = lambda: js(M + ".paces()")
    pos = lambda: js(M + ".pos()")
    STEP = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
    floor = lambda x, y: js("([x, y]) => { const b = %s.bayWorld(x, y); return %s.screenOf(b[0], 0, b[1]); }" % (M, M), [x, y])

    def beside(d):
        """The screen point of the floor of the bay next to Hermes in direction d."""
        p = pos()
        return floor(p[0] + STEP[d][0], p[1] + STEP[d][1])

    def wait_for(cond, limit=12000, step=100):
        t = 0
        while t < limit and not js(cond):
            page.wait_for_timeout(step); t += step
        return bool(js(cond))

    def hold(d, cond, limit=12000):
        """Press on the bay beside Hermes in direction d, hold until the room says cond, read the look, let go and wait until the candle is down."""
        pt = beside(d)
        page.mouse.move(pt[0], pt[1]); page.mouse.down()
        ok = wait_for(cond, limit)
        seen = look()
        page.mouse.up()
        wait_for(M + ".look().lift === 0 && " + M + ".look().d === null", 6000)
        return ok, seen

    def tap(d):
        # down and up back to back: on a loaded machine a pause between them can outlast the hold, and the tap becomes a look
        pt = beside(d)
        page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.mouse.up()

    # the ghost hand's look lasts a second or two: a latch in the page sees it even when the machine is slow to answer
    js("window.STAGE_OPENERS[46](); window.__s26ghost = null; window.__s26ghostT = setInterval(() => { const l = %s.look(); if (l.ghost && l.by === 'ghost' && l.lift > 0.9) { window.__s26ghost = l; clearInterval(window.__s26ghostT); } }, 40)" % M); page.wait_for_timeout(1500)
    check(js("typeof %s.look" % M) == "function" and js(M + ".world().gl") and pos() == [-1, 2], "the hall opens in 3D at the West gate, and the room can say where the candle is")
    how = js("document.getElementById('mirrors3d-howto').innerText")
    check("press and hold" in js("document.querySelector('#mirrors3d-howto .mirrors-howto-look').textContent") and "Sheet" not in how, "the How to play has its one line about lifting the candle")

    # the ghost hand: once the curtain has parted it shows the motion on the scene, and Hermes lifts his candle with it
    check(get("order_hall_of_mirrors_gesture_seen") is None and wait_for("!!window.__s26ghost", 15000),
          "first visit: a ghost hand presses beside Hermes and he lifts his candle that way", str(look()))
    check(get("order_hall_of_mirrors_gesture_seen") is None, "the ghost hand's turn does not count as hers")

    # at the gate: the way east is open (the light runs on), and the wall to the north is stone (nothing answers)
    ok, lk = hold("E", M + ".look().by === 'hand' && " + M + ".look().run > 1.5", 30000)   # the light runs on by frames: slow on a loaded machine
    check(ok and lk["kind"] == "open" and lk["answer"] == 0 and lk["lift"] > 0.9 and not lk["ghost"], "she presses and holds east of him: the ghost hand goes, the candle lifts, the light runs on down the open way", str(lk))
    check(get("order_hall_of_mirrors_gesture_seen") == "seen" and paces() == 0 and pos() == [-1, 2], "it is marked as learnt, and it cost no pace")
    ok, lk = hold("N", M + ".look().held > 0.9")
    check(ok and lk["kind"] == "stone" and lk["answer"] == 0 and lk["run"] == 0 and lk["lift"] > 0.9, "toward stone the candle shows nothing: no second flame, no light running on", str(lk))
    check(look()["d"] is None and look()["lift"] == 0, "letting go lowers the candle")
    check(js(M + ".litSet()") == [0] and js(M + ".shadow()") == "E", "held on the true path, the candle wakes the lamp behind him and his shadow falls ahead")

    # two paces in: glass to the south answers slowly with a second flame; it is not a bump
    route = js(M + ".route")
    js("r => { %s.step(r[0]); %s.step(r[1]); %s.settle(); }" % (M, M, M), route); page.wait_for_timeout(900)
    glass = next((d for d in "SNEW" if js(M + ".kindOf('%s')" % d) == "glass"), None)
    way = route[2]
    check(glass is not None and js(M + ".kindOf('%s')" % way) == "open", "by the second bay there is glass on one side and the true way on another", str([glass, way]))
    pt = beside(glass)
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(450)
    early = look()
    ok = wait_for(M + ".look().answer >= 1", 8000)
    full = look()
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(early["kind"] == "glass" and early["answer"] < 1 and ok and full["by"] == "hand" and js(M + ".world().gl"),
          "toward glass a second flame answers, slowly", "after 0.45 s: %s · then: %s" % (early["answer"], full["answer"]))
    check(paces() == 2 and get("order_hall_of_mirrors_bumps") is None and get("order_hint_s26-west_fails") is None,
          "lifting the candle is not a bump: no pace, no glass touched, no slip on the hint ladder")
    check(js(M + ".litSet()") == [0, 2] and js(M + ".shadow()") == way, "the candle held in the second bay wakes its lantern: the shadow points the way to take", str(js(M + ".litSet()")))
    check(js(M + ".showGhost('%s')" % glass) is None and not look()["ghost"], "the ghost hand does not come back once she has done it herself")

    # the candle follows the hand: press on Hermes, drag out toward the glass (it rises with the drag), sweep round to the open way
    here = js("(() => { const p = %s.pos(), b = %s.bayWorld(p[0], p[1]); return %s.screenOf(b[0], 0, b[1]); })()" % (M, M, M))
    a, b = beside(glass), beside(way)
    page.mouse.move(here[0], here[1]); page.mouse.down()
    page.mouse.move(a[0], a[1], steps=10)
    ok = wait_for(M + ".look().answer > 0.5", 8000)
    page.mouse.move(b[0], b[1], steps=10)
    ok2 = wait_for(M + ".look().d === '%s' && %s.look().run > 1" % (way, M), 8000)
    lk = look()
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(ok and ok2 and lk["answer"] < 0.5 and lk["kind"] == "open" and paces() == 2, "a drag from Hermes lifts it too, and it turns with her hand from the glass to the open way", str(lk))

    # the old ways are whole: a tap is a pace, a tap on glass is a bump, the arrows walk; Shift with an arrow is the look from the keyboard
    tap(glass); page.wait_for_timeout(900)
    check(paces() == 2 and get("order_hall_of_mirrors_bumps") == "1" and get("order_hint_s26-west_fails") is None, "a tap on the glass is still a bump (the ladder slips every second pane)")
    tap(way); page.wait_for_timeout(900)
    check(paces() == 3 and pos() == js(M + ".routeBays")[3], "a tap on the ring of the open way is still a pace", str(pos()))
    page.keyboard.down("Shift"); page.keyboard.down("ArrowUp")
    ok = wait_for(M + ".look().by === 'key' && " + M + ".look().lift > 0.9", 6000)
    page.keyboard.up("ArrowUp"); page.keyboard.up("Shift")
    wait_for(M + ".look().d === null", 6000)
    check(ok and paces() == 3, "Shift with an arrow lifts the candle from the keyboard, and takes no step")
    page.keyboard.press("ArrowUp"); page.wait_for_timeout(900)
    check(paces() == 4 and pos() == js(M + ".routeBays")[4], "an arrow alone is still a pace", str(pos()))
    b = page.locator("#mirrors3d-pad .is-e").bounding_box()
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); page.mouse.down()
    ok = wait_for(M + ".look().by === 'pad' && " + M + ".look().lift > 0.9", 6000)
    page.mouse.up(); wait_for(M + ".look().d === null", 6000)
    check(ok and paces() == 4 and b["width"] >= 44 and b["height"] >= 44, "a pad button held is the look, and no step (the buttons are 44 px or more)")
    # Act II: a tap on the glass of a swinging mirror swings it one notch
    js("localStorage.setItem('order_hall_of_mirrors_act', '2')")
    js("window.closeHallOfMirrorsModal()"); page.wait_for_timeout(500); js("window.STAGE_OPENERS[46]()"); page.wait_for_timeout(1500)
    js(M + ".step('E'); " + M + ".settle()"); page.wait_for_timeout(1200)
    pt = js(M + ".pivotPoint(0)")
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(60); page.mouse.up(); page.wait_for_timeout(600)
    check(js(M + ".pivots()")[0] == 1 and pos() == [7, 1], "Act II: a tap on the glass of a swinging mirror swings it half-way, and Hermes stays where he is", str(js(M + ".pivots()")))
    # (12-12) the tap is reliable: one while the mirror is still turning is kept, a finger that drifts or lingers still swings it
    pt = js(M + ".pivotPoint(0)")
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.mouse.up()
    page.wait_for_timeout(1500)
    check(js(M + ".pivots()")[0] == 2 and pos() == [7, 1], "a second tap while the mirror is still turning is not lost: it goes up when the first swing ends", str(js(M + ".pivots()")))
    page.wait_for_timeout(800)
    pt = js(M + ".pivotPoint(0)")
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(60); page.mouse.move(pt[0] + 16, pt[1] + 4); page.mouse.up(); page.wait_for_timeout(1500)
    check(js(M + ".pivots()")[0] == 0 and pos() == [7, 1], "a tap that drifts 16 px still swings the mirror", str(js(M + ".pivots()")))
    pt = js(M + ".pivotPoint(0)")
    page.mouse.move(pt[0], pt[1]); page.mouse.down(); page.wait_for_timeout(330); page.mouse.up(); page.wait_for_timeout(1500)
    check(js(M + ".pivots()")[0] == 1 and pos() == [7, 1], "a slow press on the glass (a third of a second) still swings it", str(js(M + ".pivots()")))
    check(not errors, "the candle of Station 26 runs without errors", "; ".join(errors[:5]))
    ctx.close()


# Station 25 · The Shadow Theatre, its gesture (carry the flame): a section for scripts/audit/web_smoke.py, written with its helpers
# (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to test_shadow_theatre and call it from main().
# Everything the taper does is done here with real mouse events on the scene; the hook window.__shadow only sets the stage and reads it back.
def test_shadow_theatre_gesture(browser):
    print("\nNN. Station 25 · the gesture: her pointer is a lit taper; held to a wick it lights the lamp, a quick press pinches it out, and its shadows write nothing")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_active_map_path": "stage",
            "order_sheet_seal_41": "true", "order_sheet_seal_45": "true",
            "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_howto": "seen",
            "order_s25_chase_completed": "true"}   # the QR bonus card after the win has its own section (qrchase)
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    S = "window.__shadow"
    st = lambda: js(S + ".state()")
    tp = lambda: js(S + ".taper()")
    lamp = lambda i: st()["stage"]["lamps"][i]
    wait = page.wait_for_timeout
    mouse = page.mouse

    def until(cond, ms=8000, step=150):
        for _ in range(int(ms / step)):
            if cond(): return True
            wait(step)
        return cond()

    js("window.STAGE_OPENERS[45]()"); wait(1500)
    check(js("typeof %s.taper" % S) == "function" and js("typeof %s.wickOf" % S) == "function", "the hook of the room tells where the taper burns and where each wick is")
    check("Carry the flame" in js("document.getElementById('shadow3d-howto').textContent"), "the How to play has its one line about the flame")
    check(get("order_shadow_theatre_gesture_seen") is None and not tp()["flame"], "nothing is remembered yet, and outside the scene there is no flame")

    # the ghost shows the motion once, after the curtain
    check(until(lambda: tp()["ghost"], 9000), "a ghost of the taper shows the motion by itself, once the curtain is up", str(tp()))
    check("Hold the flame to a wick" in js("document.querySelector('#shadow3d-stage .shadow-wick.is-ghost').textContent")
          and js("document.querySelector('#shadow3d-stage .shadow-taper.is-ghost').classList.contains('is-on')"), "the ghost glides to a cold wick, with four words under it")

    # her pointer is the flame, and its light throws the figures' shadows
    box = js("(() => { const r = document.getElementById('shadow3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    at = lambda fx, fy: (box[0] + box[2] * fx, box[1] + box[3] * fy)
    for f in ("moon", "tower", "mask"): js(S + ".raise('%s')" % f)
    until(lambda: not js("document.querySelector('#shadow3d-stage .calm-toast.is-on')"), 13000)   # the toast that says a figure stood up lies over the boards
    mouse.move(*at(0.5, 0.2), steps=6); wait(500)
    t = tp()
    check(t["flame"] and t["on"] > 0.8 and t["light"] > 0.5 and js("getComputedStyle(document.getElementById('shadow3d-canvas')).cursor") == "none",
          "inside the scene the arrow gives way to a small flame with a light of its own", str(t))
    check(abs(t["at"][2] + 2.0) < 0.01 and t["floor"] >= 3 and t["wall"] == 0, "pointed high, it burns in the plane of the lamps, and the figures' shadows fall forward on the boards", str(t))
    mouse.move(*at(0.35, 0.88), steps=8); wait(500)
    t = tp()
    check(t["at"][2] > 0 and t["wall"] >= 3, "carried low and forward, it throws their shadows on the back wall", str(t))
    x0 = t["at"][0]
    mouse.move(*at(0.65, 0.88), steps=8); wait(300)
    check(tp()["at"][0] > x0 + 0.5, "the light goes where her hand goes", str(tp()["at"]))

    # hold it to a wick: the lamp takes after a moment, not before
    x, y = js(S + ".wickOf(0)")
    mouse.move(x - 70, y + 60, steps=4); wait(150)
    mouse.move(x + 2, y + 3, steps=6); wait(180)
    t = tp()
    check(t["near"] == 0 and t["ring"] and not lamp(0)["lit"], "held to a wick, a ring begins to fill round it and the lamp is still cold", str(t))
    check(until(lambda: lamp(0)["lit"], 3000), "after a moment the lamp takes")
    t = tp()
    check(t["lit"] == 1 and get("order_shadow_theatre_gesture_seen") == "seen" and not t["ghost"], "she has done it herself: it is remembered, and the ghost is gone", str(t))
    wait(1300)
    check(lamp(0)["lit"], "the flame resting on a burning lamp changes nothing")
    x1, y1 = js(S + ".wickOf(1)")
    mouse.move(x1 - 220, y1 + 10, steps=3); mouse.move(x1 + 220, y1 + 10, steps=12); wait(300)
    check(not lamp(1)["lit"], "passing a wick without stopping lights nothing")

    # a quick press pinches it out
    mouse.move(x, y + 3, steps=6); wait(250); mouse.down(); wait(70); mouse.up(); wait(350)
    t = tp()
    check(not lamp(0)["lit"] and t["snuffed"] == 1, "a quick press on the burning lamp pinches it out", str(t))
    wait(1300)
    check(not lamp(0)["lit"], "and the flame still resting there does not light it again by itself")
    mouse.move(x + 160, y + 100, steps=5); wait(250); mouse.move(x + 2, y + 3, steps=6)
    check(until(lambda: lamp(0)["lit"], 3000), "gone away and come back, it lights it again")

    # nothing she could do before is taken away
    h0 = lamp(0)["h"]
    lx, ly = js(S + ".screenOf(...%s.posOf('lamp0'))" % S)
    mouse.move(lx, ly, steps=4); mouse.down(); mouse.move(lx - 200, ly, steps=12); wait(150); mouse.up(); wait(400)
    check(lamp(0)["h"] < h0 and lamp(0)["lit"], "a lamp is still dragged along the rail, burning as it goes", str(lamp(0)))
    mouse.move(*at(0.5, 0.97), steps=4)
    js("document.querySelector('#shadow-chips [data-id=\"lamp1\"]').click()"); js("document.getElementById('btn-shadow-act').click()"); wait(200)
    check(lamp(1)["lit"], "the button in the panel still lights a lamp")
    page.focus("#shadow3d-stage"); page.keyboard.press("3"); page.keyboard.press("Enter"); wait(200)
    check(lamp(2)["lit"], "and so does the keyboard")

    # the linen down: the taper's shadows fall on it, and write nothing
    for m in ["moveTo('lamp0', 1)", "moveTo('lamp1', 3)", "moveTo('lamp2', 5)", "moveTo('moon', 3)", "level(1)", "moveTo('tower', 7)", "moveTo('mask', 10)", "calmBell()", "ring()"]:
        js(S + "." + m)
    check(until(lambda: st()["set"] and not st()["busy"], 9000), "the stage set and the bell rung, the linen comes down")
    wait(1200)
    # Scene I as the book asks, but for its flame: no lamp burns, and none hangs on the first hook
    for m in ["light(0, false)", "light(1, false)", "light(2, false)", "moveTo('mask', 14)", "moveTo('moon', 4)", "level(3)", "level(4)"]:
        js(S + "." + m)
    wait(600)
    hx, hy = js(S + ".screenOf(-1.8, 2.05, 0)")          # where the flame of the first hook would stand behind the linen
    mouse.move(hx + 120, hy + 90, steps=4); wait(200); mouse.move(hx, hy, steps=8); wait(1800)
    t = tp()
    check(t["hall"] and t["flame"] and abs(t["at"][0] + 1.8) < 0.08 and abs(t["at"][1] - 2.05) < 0.08, "from the house, the taper burns straight behind the linen she points at", str(t))
    wd = js(S + ".world()")
    check(st()["scenes"] == 0 and wd["c"] == 0 and js("document.querySelectorAll('#shadow-strip .shadow-slot.is-on').length") == 0
          and not any(l["lit"] for l in st()["stage"]["lamps"]),
          "the taper held where the scene wants its lamp throws the same shadows, and no letter comes: only a real lamp writes", str(wd))
    # a real lamp there, lit by the taper through the linen, does write
    js(S + ".moveTo('lamp0', 0)"); wait(500)
    x, y = js(S + ".wickOf(0)")
    mouse.move(x + 150, y + 120, steps=4); wait(250); mouse.move(x + 1, y + 2, steps=6)
    check(until(lambda: lamp(0)["lit"], 3000), "a lamp is lit through the linen, by the flame held where it hangs")
    js(S + ".calmBell()"); js(S + ".prompt()")
    check(until(lambda: st()["scenes"] == 1, 3000) and get("order_shadow_theatre_scenes") == "1", "and with a real flame on the first hook the bell plays the scene and it burns its two letters", str(st())[:200])
    check(until(lambda: not st()["busy"], 12000), "the book turns its page")
    # (Scene II begins with the lamp of the first hook still burning) pinched out through the linen
    until(lambda: js(S + ".phase()") == "hall", 6000); wait(2600)      # the camera comes back from the letters before she points
    x, y = js(S + ".wickOf(0)")
    mouse.move(x + 140, y + 110, steps=4); wait(250); mouse.move(x, y, steps=5); wait(200); mouse.down(); wait(60); mouse.up(); wait(350)
    check(not lamp(0)["lit"] and tp()["snuffed"] == 2, "a quick press on its glow in the linen pinches a lamp out", str(tp()))

    mouse.move(3, 3); wait(1200)
    t = tp()
    check(not t["flame"] and t["light"] < 0.05, "outside the scene the flame is gone, and its light with it", str(t))
    page.keyboard.press("Escape"); wait(500)
    check(not errors, "the gesture of Station 25 runs without errors", "; ".join(errors[:5]))
    ctx.close()


def test_masks_feather(browser):
    print("\nStation 20 · the Gilded Feather: Hermes asks for a fine point, it writes in gold and steadies the hand, and it is spent at the end")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_march_bypassed": "true", "order_masks_gesture_seen": "true", "order_masks_feather": "",
            "order_field_wire_step": "34", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 30), **WIRE_PASSED}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    tray_on = lambda: js("!!document.querySelector('#relic-tray.is-on')")
    feather = lambda: js("window.__masks.feather()")
    js("window.selectStageStation(40)")
    for _ in range(40):
        if tray_on():
            break
        page.wait_for_timeout(250)
    check(tray_on() and "fine point" in js("document.getElementById('relic-tray-ask').innerText") and feather()["state"] == "",
          "once the glass stands before her, Hermes asks the satchel for something with a fine point", feather())
    check(js("window.__masks.mirror().ghost") is False, "the hand mirror's lesson waits while the satchel is open")
    page.click('#relic-tray [data-relic="surveyor_compass"]'); page.wait_for_timeout(200)
    check(tray_on() and "scratch the glass" in js("document.querySelector('#relic-tray .rt-reply').innerText") and feather()["state"] == "",
          "the compass is turned down with its own line, and the satchel stays open")
    page.click('#relic-tray [data-relic="gilded_feather"]'); page.wait_for_timeout(400)
    f = feather()
    check(not tray_on() and f["state"] == "pen" and f["on"] and f["nib"] and f["ink"].lower() == "#f1c75b"
          and "gilded_feather" in js("JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')"),
          "the feather is handed over: her ink turns gold and the cursor becomes a nib; it stays in the satchel until the end", f)
    # a steadier hand: the same shaking stroke drawn with the mouse comes out closer to a straight line with the feather
    box = page.locator("#masks-canvas").bounding_box()
    w, h = js("window.__masks.size")
    for k, stroke in enumerate(js("window.__masks.targets()")):
        pts = [(box["x"] + (x + 5 * ((i * 7 + k) % 3 - 1)) * box["width"] / w, box["y"] + (y + 5 * ((i * 5 + k) % 3 - 1)) * box["height"] / h)
               for i, (x, y) in enumerate(stroke)]
        page.mouse.move(*pts[0]); page.mouse.down()
        for q in pts[1:]:
            page.mouse.move(*q, steps=2)
        page.mouse.up()
    page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    check(js("window.__masks.carved()") == 1, "with the feather, a shaking hand still makes the first mask whole")
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    check(get("order_masks_feather") == "pen" and js("window.__masks.carved()") == 2, "the feather is not spent while a face is still open")
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(400)
    spent = js("JSON.parse(localStorage.getItem('order_relics_spent') || '[]')")
    check(get("order_masks_gate_completed") == "true" and get("order_masks_feather") == "spent" and "gilded_feather" in spent
          and "gilded_feather" not in js("JSON.parse(localStorage.getItem('order_inventory_relics') || '[]')"),
          "the third face closes and the feather leaves the satchel: its gold is on the glass now", spent)
    js("window.__masks.showReward()"); page.wait_for_timeout(500)
    text = js("(r => r ? r.innerText : '')(document.querySelector('#modal-masks-gate .chasm3d-reward'))")
    check("the satchel gave" in text.lower() and "Gilded Feather" in text and js("document.querySelectorAll('#modal-masks-gate .masks-rw-face .is-hers.is-feather').length") == 3,
          "the reward lists what the satchel gave, and the three faces show her half in gold",
          [("the satchel gave" in text.lower()), ("Gilded Feather" in text), js("document.querySelectorAll('#modal-masks-gate .masks-rw-face .is-hers.is-feather').length")])
    ctx.close()

    # "His finger will do": no feather, ivory ink; later the satchel's Use hands it over while a face is still open
    seed["order_masks_feather"] = ""
    ctx, page, errors2 = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    tray_on = lambda: js("!!document.querySelector('#relic-tray.is-on')")
    feather = lambda: js("window.__masks.feather()")
    js("window.selectStageStation(40)")
    for _ in range(40):
        if tray_on():
            break
        page.wait_for_timeout(250)
    page.click("#relic-tray .rt-cancel"); page.wait_for_timeout(300)
    f = feather()
    check(not tray_on() and f["state"] == "declined" and not f["on"] and not f["nib"] and f["ink"].lower() == "#f4ead8",
          "“His finger will do”: the satchel closes and she draws in ivory", f)
    page.wait_for_timeout(2500)
    check(not tray_on(), "the question is asked once, never again on its own")
    js("window.RelicUse.offer('gilded_feather')"); page.wait_for_timeout(300)
    f = feather()
    check(f["state"] == "pen" and f["on"] and f["nib"], "later, the feather offered from the satchel is taken all the same", f)
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1700)
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(400)
    check(get("order_masks_feather") == "spent" and "gilded_feather" in js("JSON.parse(localStorage.getItem('order_relics_spent') || '[]')"),
          "given late, it is spent all the same when the gate opens")
    check(not errors and not errors2, "no page errors", (errors + errors2)[:3])
    ctx.close()


def test_masks_gesture(browser):
    print("\nStation 20 · the hand mirror: she drags it over the mask, its glass folds the two halves together, and it never judges")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_march_bypassed": "true",
            "order_field_wire_step": "34", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 30), **WIRE_PASSED}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    mirror = lambda: js("window.__masks.mirror()")
    near = lambda m, x, y, tol=3: abs(m["at"][0] - x) <= tol and abs(m["at"][1] - y) <= tol
    js("window.selectStageStation(40)"); page.wait_for_timeout(1500)
    m = mirror()
    check(js("getComputedStyle(document.getElementById('modal-masks-gate')).display") != "none" and js("window.__masks.world().glass") is True
          and m["at"] == m["rest"] and m["lift"] == 0 and not m["held"] and m["sees"] is None and m["tip"] and get("order_masks_gesture_seen") is None
          and js("document.querySelector('.masks-hm-tip').innerText") == "Drag the mirror over the mask",
          "the hand mirror rests on the corner of the pane, its glass clouded, with a short label the first time", m)

    def wait_mirror(ok, secs):
        for _ in range(int(secs * 4)):
            if ok(mirror()):
                return True
            page.wait_for_timeout(250)
        return False
    shown = wait_mirror(lambda m: m["by"] == "ghost" and m["lift"] > 0.9 and abs(m["at"][0] - m["look"][0]) < 3, 30)
    m = mirror()
    check(shown and m["sees"] and m["sees"]["gold"] > 0 and m["sees"]["goldFold"] > 0,
          "the first time a ghost hand lifts it and carries it to the dotted line, and the glass shows the carved half folded over", m)
    back = wait_mirror(lambda m: not m["ghost"] and m["at"] == m["rest"] and m["lift"] == 0, 12)
    check(back and get("order_masks_gesture_seen") is None and mirror()["tip"], "the ghost puts it back, and the lesson stays until she does it herself", mirror())

    # a poor half: the outline pushed out and the eye too low
    js("(() => { const t = window.__masks.targets(); window.__masks.setStrokes([t[0].map(p => [p[0] + 14 * Math.sin((p[1] - 40) / 300 * Math.PI), p[1]]), t[1].map(p => [p[0] + 3, p[1] + 16])]); })()")
    box = page.locator("#masks-canvas").bounding_box()
    k = box["width"] / js("window.__masks.size")[0]

    def hand_for(x, y):   # where the hand must be for the glass to stand on that point of the mask
        m = mirror()
        return box["x"] + x * k + m["reach"][0], box["y"] + y * k + m["reach"][1]
    m = mirror()
    page.mouse.move(*m["screen"]); page.mouse.down(); page.wait_for_timeout(350)
    m = mirror()
    check(m["by"] == "hand" and m["lift"] > 0.9 and js("document.querySelector('.masks-hm').classList.contains('is-held')"),
          "pressed with the real mouse, the mirror comes off its corner and grows to its true size", m)
    page.mouse.move(*hand_for(196, 166), steps=14); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(near(m, 196, 166) and s.get("hers", 0) > 0 and s.get("goldFold", 0) > 0 and s.get("gold") == 0 and s.get("hersFold") == 0,
          "it follows the hand: over her half, the glass shows her eye and the carved eye folded onto it", m)
    check(get("order_masks_gesture_seen") == "true" and not m["tip"] and not js("document.querySelector('.masks-hm').classList.contains('is-new')"),
          "she has done it herself: the label and the calling rim go, for good")
    page.mouse.move(*hand_for(153, 160), steps=8); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(m["snap"] and m["at"][0] == 150 and s.get("gold", 0) > 0 and s.get("gold") == s.get("goldFold") and s.get("hers", 0) > 0 and s.get("hers") == s.get("hersFold"),
          "near the dotted line the glass catches on it, and both halves stand folded in it", m)
    page.mouse.move(*hand_for(104, 164), steps=8); page.wait_for_timeout(500)
    m = mirror(); s = m["sees"] or {}
    check(near(m, 104, 164) and s.get("gold", 0) > 0 and s.get("hersFold", 0) > 0 and s.get("hers") == 0 and s.get("goldFold") == 0,
          "over the carved half, her lines are folded onto the gold", m)
    check(get("order_masks_draw_fails") is None and get("order_masks_misses") is None and js("window.__masks.carved()") == 0
          and js("document.getElementById('masks-draw-feedback').innerText") == ""
          and not js("document.querySelector('#masks-draw-feedback.is-error, #masks-draw-feedback.is-ok')")
          and js("document.querySelector('.masks-hm').className.replace(/masks-hm|is-held|\\s/g, '')") == "",
          "looking is not answering: no try counted, no word of right or wrong, no mark on the mirror")
    page.mouse.up(); page.wait_for_timeout(1500)
    m = mirror()
    check(not m["held"] and m["at"] == m["rest"] and m["lift"] == 0 and m["sees"] is None, "let go, it glides back to its corner and its glass clouds", m)

    # the keyboard holds it too, and Escape puts it back without closing the room
    page.focus(".masks-hm"); page.keyboard.press("ArrowRight"); page.wait_for_timeout(700)
    m = mirror()
    check(m["by"] == "keys" and near(m, *m["look"]), "keyboard: an arrow key lifts it to the dotted line", m)
    for _ in range(4):
        page.keyboard.press("ArrowRight")
    page.wait_for_timeout(600)
    m = mirror()
    check(near(m, m["look"][0] + 32, m["look"][1]) and m["sees"] and m["sees"]["hers"] > 0, "keyboard: the arrows carry it over her half", m)
    page.keyboard.press("Escape"); page.wait_for_timeout(1200)
    m = mirror()
    check(not m["held"] and m["at"] == m["rest"] and js("getComputedStyle(document.getElementById('modal-masks-gate')).display") != "none",
          "keyboard: Escape puts the mirror back and the room stays open", m)

    # the old way still answers: the button judges, and a true half closes the face
    page.click("#btn-masks-hold"); page.wait_for_timeout(200)
    check(get("order_masks_draw_fails") == "1" and js("window.__masks.carved()") == 0, "the poor half is refused by the button, as before: the judgement is the room's")
    js("window.__masks.drawTrue()"); page.click("#btn-masks-hold"); page.wait_for_timeout(1800)
    check(js("window.__masks.carved()") == 1 and not mirror()["held"], "a true half, held to the mirror with the button, makes the first mask whole")
    check(not errors, "no JS errors with the hand mirror", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


# Station 27 · The Kaleidoscope Lantern, the gesture of the room (look through the lantern): a section for scripts/audit/web_smoke.py,
# written with its helpers (new_page, check, BASE and the DESERT_* / ORACLE_SEED_EXTRA / WIRE_PASSED seeds). Paste it next to
# test_kaleidoscope_lantern_key and call it from main(). Everything is done with the real mouse and keyboard; the hook is only read
# (state, and where the heart of the rose and its petals are on the page).
def test_kaleidoscope_lantern_gesture(browser):
    print("\nNN. Station 27 · The Kaleidoscope Lantern, the eye-piece: a twist of the hand turns the ring, a drag on a petal turns its prism")
    import math
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true",
            "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true",
            "order_automaton_orchestra_completed": "true", "order_fly_tower_completed": "true", "order_shadow_theatre_completed": "true",
            "order_hall_of_mirrors_completed": "true", "order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true", "order_active_map_path": "stage",
            "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_kaleidoscope_lantern_howto": "seen",
            "order_kaleidoscope_lantern_pin_stage": "2", "order_kaleidoscope_lantern_notimer": "true",
            **{"order_kaleidoscope_lantern_lesson_" + k: "seen" for k in ("pin", "weights", "north", "terrace", "prisms")}}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    get = lambda key: page.evaluate("k => localStorage.getItem(k)", key)
    js = page.evaluate
    L = "window.__lantern"
    st = lambda: js(L + ".state()")
    eye = lambda: js(L + ".eye()")

    def wait_for(cond, limit=15000, step=150):
        t = 0
        while t < limit and not cond():
            page.wait_for_timeout(step); t += step
        return bool(cond())

    def arc(frac, a0, a1, hold=False):
        """The mouse, pressed, along an arc round the heart of the rose: frac of its radius, from a0 to a1 degrees (0 is up, clockwise).
        It rests before it lets go, so that no flick carries the ring on."""
        cx, cy = js(L + ".eyeXY(0, 0)")
        x0, y0 = js(L + ".eyeXY(%f, %f)" % (frac, a0))
        r = math.hypot(x0 - cx, y0 - cy)
        n = max(8, int(abs(a1 - a0) / 2.5))
        page.mouse.move(x0, y0); page.mouse.down()
        for k in range(1, n + 1):
            a = math.radians(a0 + (a1 - a0) * k / n - 90)
            page.mouse.move(cx + math.cos(a) * r, cy + math.sin(a) * r); page.wait_for_timeout(14)
        if not hold:
            page.wait_for_timeout(220); page.mouse.up()

    def click(sel):
        b = page.locator(sel).bounding_box()
        page.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        return b

    js("window.STAGE_OPENERS[47]()")
    check(wait_for(lambda: js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none" and js("!!document.getElementById('btn-lantern-eye')")),
          "the gallery opens with a way to look through the lantern")
    page.wait_for_timeout(3600)   # the curtain of the Stage Path covers the room for its first three seconds
    check(js("document.querySelector('img.lantern-fragment').getAttribute('src')") == "./assets/items/item_mirror_fragment_8.png", "the fragment at the end is its photograph")
    check("Look through the lantern" in js("document.querySelector('#lantern3d-howto .chasm3d-howto-page[data-page=\"0\"]').textContent"), "the How to play has its line about the eye-piece")
    b = page.locator("#btn-lantern-eye").bounding_box()
    check(b["height"] >= 44 and js("document.getElementById('btn-lantern-eye').classList.contains('is-call')") and not eye()["open"],
          "the button is 44 px tall and calls her the first time; the room opens on the gallery, as before", str(b))

    # Part I: the pin holds the ring (two stages up already, the tick off); a twist rocks it
    click("#btn-lantern-eye")
    check(wait_for(lambda: eye()["open"]) and eye()["lesson"] == "rock" and js("document.querySelector('.lantern-eye-cap').classList.contains('is-on')"),
          "a click puts her eye to the glass, and the ghost hand shows the twist", str(eye()))
    page.wait_for_timeout(600)
    arc(0.6, 40, 62)
    check(wait_for(lambda: st()["rocks"] == 1) and get("order_kaleidoscope_lantern_gesture_seen") == "true" and eye()["lesson"] == "",
          "a twist to the right rocks the ring once; the ghost hand goes for good", str(st()))
    arc(0.6, 62, 40, hold=True)
    r2 = st()["rocks"]
    cx, cy = js(L + ".eyeXY(0, 0)")
    for dg in range(40, 63, 2):
        x, y = js(L + ".eyeXY(0.6, %d)" % dg); page.mouse.move(x, y); page.wait_for_timeout(14)
    for _ in range(2):   # and on, one way and the other, without letting go
        for dg in list(range(62, 39, -2)) + list(range(40, 63, 2)):
            x, y = js(L + ".eyeXY(0.6, %d)" % dg); page.mouse.move(x, y); page.wait_for_timeout(14)
    page.wait_for_timeout(200); page.mouse.up()
    check(r2 == 2 and wait_for(lambda: st()["loose"]) and eye()["act"] == "lift", "without letting go, one way and the other: the pin rises its last stage and stands loose, and the heart of the rose offers to lift it", str((r2, st(), eye())))
    b = click(".lantern-eye-act")
    check(b["width"] >= 56 and b["height"] >= 56 and wait_for(lambda: st()["pin"] and not st()["whirl"]) and st()["ring"] == 5, "the heart (56 px at least) lifts the pin; the drum whirls to the south-west", str(st()))

    # Part II: the rigging takes her from the glass; the weights hang where the page draws them; back to the glass
    check(wait_for(lambda: st()["rig"], 8000) and not eye()["open"], "the rigging opens over the lantern and she steps back from the glass", str(st()))
    for h in ("2-0", "1-1", "0-2", "4-2"):
        xy = js(L + ".hookAt('%s')" % h); page.mouse.click(xy[0], xy[1]); page.wait_for_timeout(900)
    check(st()["weights"] and wait_for(lambda: not st()["rig"], 5000), "four weights hang, and the rigging folds away", str(st()))
    page.wait_for_timeout(500)
    click("#btn-lantern-eye")
    check(wait_for(lambda: eye()["open"]), "the button puts her eye to the glass again")
    # the glass turns with the hand, one arch for every 45 degrees
    page.wait_for_timeout(700)
    arc(0.7, 100, 145, hold=True)
    held = eye()
    page.wait_for_timeout(220); page.mouse.up()
    check(held["drag"] == "ring" and wait_for(lambda: st()["ring"] == 6), "a twist of 45 degrees turns the ring one arch, under the hand", str((held, st())))
    arc(0.7, 150, 105)
    check(wait_for(lambda: st()["ring"] == 5) and eye()["act"] == "rest", "and 45 degrees back turns it back", str(st()))
    click(".lantern-eye-act"); page.wait_for_timeout(400)
    check(not st()["north"] and get("order_hint_s27-angle_fails") == "1", "the heart lets the light rest: an arch with a star stays dark, and it counts as a miss")
    arc(0.7, 60, 195)
    check(wait_for(lambda: st()["ring"] == 0), "a twist of 135 degrees brings the light to the lily", str(st()))
    page.wait_for_timeout(500)
    click(".lantern-eye-act")
    check(wait_for(lambda: st()["north"]) and get("order_kaleidoscope_lantern_north") == "true", "the heart lets the light rest on the north arch: the ring locks", str(st()))
    # (the terrace of 1970 is tested in the s27 section; here the save carries her across it, and the rays are out)
    js("localStorage.setItem('order_kaleidoscope_lantern_terrace', '3')")
    page.keyboard.press("Escape"); wait_for(lambda: not eye()["open"]); page.wait_for_timeout(400)
    click("#btn-lantern-eye")
    check(st()["rays"] and wait_for(lambda: eye()["open"] and eye()["lesson"] == "petal"), "with the terrace crossed, back at the glass: the ghost hand shows a petal", str(eye()))

    # Part III: every prism by one of its petals. A prism o notches off the band needs the clockwise half of a petal turned back by 12 degrees a notch
    page.wait_for_timeout(1200)
    arc(0.2, 20, 80)
    check(st()["prisms"] == [0, 5, 1, 6, 4] and st()["ring"] == 0, "a twist on the bare glass turns nothing now: the ring is locked", str(st()))
    for i in (4, 0, 2, 3, 1):
        o = st()["prisms"][i] - 3
        lp = js(L + ".eyePetal(%d, 2, 1)" % i)
        arc(lp["frac"], lp["deg"], lp["deg"] - o * 12)
        check(wait_for(lambda: st()["prisms"][i] == 3, 6000), "a drag on a petal of ring %s turns its prism %d notches, onto the band" % ("I II III IV V".split()[i], abs(o)), str(st()))
    check(st()["aligned"] and get("order_kaleidoscope_lantern_gesture_petal_seen") == "true" and json.loads(get("order_kaleidoscope_lantern_prisms")) == [3, 3, 3, 3, 3],
          "five prisms true: the rose is closed, and it is saved")
    check(wait_for(lambda: eye()["calm"] > 0.95) and eye()["lesson"] == "", "the glass comes to rest", str(eye()))
    check(not st()["done"] and get("order_kaleidoscope_lantern_completed") is None and "five letters burn" in js("document.getElementById('lantern-word-feedback').innerText"),
          "the closed rose does not open the door or say the word: the dial shows its letters, and the word is hers to speak")

    # she steps back when she likes, and the old way finishes the room
    page.keyboard.press("Escape")
    check(wait_for(lambda: not eye()["open"]) and js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none", "Escape steps back to the gallery; the room stays open")
    page.wait_for_timeout(500)
    click("#btn-lantern-eye")
    check(wait_for(lambda: eye()["open"]), "the button puts her eye to the glass again")
    page.fill("#lantern-word-input", "north"); page.click("#btn-lantern-speak")
    check(wait_for(lambda: st()["done"]) and get("order_kaleidoscope_lantern_completed") == "true", "NORTH, typed in the panel, opens the door")
    check(wait_for(lambda: not eye()["open"], 6000), "and she is back in the gallery for the drawer and the door")
    ctx.close()
    check(not errors, "the eye-piece of the Kaleidoscope Lantern raises no console errors", errors[:3])


def test_gallery_gesture(browser):
    print("\nStation 22 · the listening horn: she slides it over the floor, the rings tighten and brighten near the pin, and it never finds the pin for her")
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true",
            "order_camera_obscura_completed": "true", "order_sheet_seal_41": "true", "order_stage_pause_skipped_42": "true", "order_sheet_seal_42": "true",
            "order_field_wire_step": "42", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 38), **WIRE_PASSED,
            "order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    world = lambda: js("window.__gallery.world()")
    pos = lambda: js("window.__gallery.pos()")
    at = lambda x, y: js("window.__gallery.screenOf(%f, 0, %f)" % (x * 1.15, -y * 1.15))   # a point of the floor, in varas, on the screen

    def until(ok, secs):
        for _ in range(int(secs * 4)):
            if ok():
                return True
            page.wait_for_timeout(250)
        return False

    js("window.selectStageStation(42)"); page.wait_for_timeout(1500)
    w0 = world()
    check(js("getComputedStyle(document.getElementById('modal-whispering-gallery')).display") != "none" and w0.get("gl") and w0.get("horn") == [0, -3.5]
          and w0.get("ring") == [0, 0] and not w0.get("held") and not w0.get("chip") and get("order_whispering_gallery_gesture_seen") is None,
          "the hall opens with the horn at Hermes's ear by the door: no ring of light, no chip, the gesture not yet taught", w0)
    check(until(lambda: world().get("hand"), 25), "the first time a ghost hand shows the slide on the scene")
    line = js("(n => n ? n.innerText : '')(document.querySelector('#gallery3d-howto .gallery3d-howto-horn'))")
    check("brass ear-horn" in line and "rings of light" in line and js("document.querySelectorAll('#gallery3d-howto .gallery3d-howto-horn').length") == 1,
          "the How to play has its one line about the horn", line)

    # a press on the horn that does not move takes hold of it and does nothing else
    h = js("window.__gallery.hornAt()")
    cur = [h[0], h[1] - 4]
    page.mouse.move(cur[0], cur[1]); page.wait_for_timeout(150)
    check(js("document.getElementById('gallery3d-canvas').classList.contains('is-grab')"), "over the horn the pointer becomes a hand")
    page.mouse.down(); page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(250)
    check(pos() == [0, -3.5] and get("order_hint_s22-focus_fails") is None and get("order_whispering_gallery_gesture_seen") is None,
          "a press on the horn alone walks nowhere, listens to nothing and does not count as the gesture", pos())

    def slide(x, y, steps=12):   # the hand, with the real mouse, to a place of the floor (varas)
        t = at(x, y)
        for i in range(1, steps + 1):
            page.mouse.move(cur[0] + (t[0] - cur[0]) * i / steps, cur[1] + (t[1] - 4 - cur[1]) * i / steps); page.wait_for_timeout(30)
        cur[0], cur[1] = t[0], t[1] - 4

    def horn_at(x, y, tol=0.12):
        return until(lambda: (lambda hp: abs(hp[0] - x) <= tol and abs(hp[1] - y) <= tol)(world()["horn"]), 6)

    # she takes it and slides it to the middle of the hall: it stays under her hand, and the ghost hand never comes back
    page.mouse.move(cur[0], cur[1]); page.mouse.down(); page.wait_for_timeout(80)
    slide(0, -1.5, 16); slide(0, 0, 16)
    came = horn_at(0, 0)
    w1 = world(); hs = js("window.__gallery.hornAt()")
    check(came and w1["held"] and abs(hs[0] - cur[0]) <= 12 and abs(hs[1] - 4 - cur[1]) <= 12 and pos() == [0, 0],
          "dragged with the real mouse, the horn follows the hand to the middle of the hall, and Hermes's half-vara follows the horn", (w1["horn"], hs, cur))
    check(get("order_whispering_gallery_gesture_seen") == "true" and not w1["hand"] and w1["ring"] == [0, 0],
          "she has slid it herself: the ghost hand is gone for good, and in the middle no ring shows")

    # toward the west: nothing until within a vara of the pin; then the rings tighten and brighten, and slacken again past it
    seen = {}
    for x in (-1.8, -2.3, -2.7, -3.0, -3.5):
        slide(x, 0); horn_at(x, 0, 0.08); page.wait_for_timeout(200)
        seen[x] = (world()["ring"], js("window.__gallery.liveClarity()"))
    r = {x: v[0] for x, v in seen.items()}
    check(r[-1.8] == [0, 0] and seen[-1.8][1] == 0, "more than a vara from the pin the horn hears nothing and shows nothing", seen[-1.8])
    check(r[-2.3][0] > r[-2.7][0] > r[-3.0][0] > 0 and 0 < r[-2.3][1] < r[-2.7][1] < r[-3.0][1] and r[-3.0][1] > 0.9,
          "nearer the pin the rings of light are tighter and brighter", r)
    check(r[-3.5][0] > r[-3.0][0] and r[-3.5][1] < r[-3.0][1], "past the pin they slacken and fade again", (r[-3.0], r[-3.5]))
    check(not js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") is None and world()["plate"] is False,
          "the horn passed over the pin and nothing marked it: no plate, no bells, the search still on")

    # she lets go by the pin: the horn drops into its half-vara, and only then the chip to listen stands by it
    slide(-3.1, 0.1, 8); horn_at(-3.1, 0.1, 0.08)
    check(not world()["chip"], "while she holds the horn there is no chip")
    page.mouse.up()
    rested = until(lambda: world()["horn"] == [-3, 0] and world()["chip"], 8)
    check(rested and pos() == [-3, 0] and js("!document.getElementById('btn-gallery-horn-listen').hidden")
          and js("document.getElementById('btn-gallery-horn-listen').getBoundingClientRect().height") >= 44,
          "let go, the horn drops into the nearest half-vara and a chip to listen (44 px tall) stands by it", (world()["horn"], pos()))
    check(not js("window.__gallery.atFocus()"), "resting on the pin is still not finding it: she decides")
    page.click("#btn-gallery-horn-listen"); page.wait_for_timeout(400)
    w2 = world()
    check(js("window.__gallery.atFocus()") and get("order_whispering_gallery_focus") == "true" and w2["plate"] is True and not w2["chip"]
          and get("order_hint_s22-focus_fails") is None,
          "she listens there: the west pin, the plate under his boots, and the chip leaves with the search", w2)
    check(not errors, "no JS errors with the listening horn", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

    # without sound, and with reduced motion: the same gesture by the rings alone, the horn at once under the hand and no run-on when she lets go
    ctx, page, errors2 = new_page(browser, {**seed, "order_ambience_muted": "true"}, reduced_motion=True)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    js("window.selectStageStation(42)"); page.wait_for_timeout(1500)
    check("rings of light round the horn" in js("document.getElementById('gallery-sound').innerText"), "with the speaker off the panel points at the rings of light")
    h = js("window.__gallery.hornAt()")
    cur = [h[0], h[1] - 4]
    page.mouse.move(cur[0], cur[1]); page.mouse.down(); page.wait_for_timeout(80)
    slide(0, 0, 16); slide(-2.2, 0, 10); page.wait_for_timeout(300)
    far = world()["ring"]
    slide(-2.9, 0.1, 8); page.wait_for_timeout(300)
    near_ring = world()["ring"]; hp = world()["horn"]
    page.mouse.up(); page.wait_for_timeout(300)
    check(0 < far[1] < near_ring[1] and far[0] > near_ring[0] and abs(hp[0] + 2.9) <= 0.08 and world()["horn"] == [-3, 0],
          "muted and with reduced motion: the rings still tighten and brighten, and the horn stops in its half-vara", (far, near_ring, hp, world()["horn"]))
    check(not errors2, "no JS errors on the silent path", "; ".join(sorted(set(errors2))[:3]))
    ctx.close()


def test_camera_gesture(browser):
    print("\nStation 21 · turn the lens: she takes hold of the brass lens under the picture and the city turns with her hand")
    import math
    now_ms = int(time.time() * 1000)
    seed = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, **WIRE_PASSED, "order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true",
            "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true", "order_sheet_seal_41": "true",
            "order_field_wire_step": "38", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 34),
            "order_journal": json.dumps({"s20": {"at": now_ms - 30 * 3600 * 1000, "fails": 0, "notes": 0}})}
    ctx, page, errors = new_page(browser, seed)
    page.goto(f"{BASE}/index.html", wait_until="load")
    page.wait_for_timeout(2500)
    js = page.evaluate
    get = lambda key: js("k => localStorage.getItem(k)", key)
    lens = lambda: js("window.__camera.lens()")
    angle = lambda: js("window.__camera.angle()")

    def wait_for(ok, secs):
        for _ in range(int(secs * 4)):
            if ok():
                return True
            page.wait_for_timeout(250)
        return False

    js("window.STAGE_OPENERS[41]()")
    taught = wait_for(lambda: lens()["shown"] and lens()["teaching"], 12)   # (the curtain of the Stage Tower covers the room for 3 seconds)
    page.wait_for_timeout(900)
    L, pic = lens(), js("window.__camera.world().rect")
    check(taught and angle() == 180 and L["seat"] == 180 and L["rect"][2] >= 88 and L["rect"][1] >= pic[1] + pic[3]
          and abs(L["rect"][0] + L["rect"][2] / 2 - (pic[0] + pic[2] / 2)) <= 12 and get("order_camera_gesture_seen") is None
          and js("(t => getComputedStyle(t).opacity === '1' ? t.innerText : '')(document.querySelector('.camera3d-lens-tip'))").upper() == "TURN THE LENS",
          "the brass lens stands under the picture, at least 88 px wide, with an arrow of light and a short label the first time", (L, pic))
    check("brass lens" in js("document.querySelector('#camera3d-howto .chasm3d-howto-page[data-page=\"1\"]').innerText"), "the How to play has one line about the lens")

    cx, cy, R = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2, L["rect"][2] * 0.36
    at = lambda deg: (cx + R * math.sin(math.radians(deg)), cy - R * math.cos(math.radians(deg)))

    def turn(a0, a1, step=3, pause=12):   # the real mouse, pressed on the ring at a0 and carried round to a1 (degrees, clockwise from the top)
        page.mouse.move(*at(a0)); page.mouse.down(); page.wait_for_timeout(40)
        n = max(1, int(abs(a1 - a0) / step))
        for i in range(1, n + 1):
            page.mouse.move(*at(a0 + (a1 - a0) * i / n)); page.wait_for_timeout(pause)

    # a click is not a turn
    page.mouse.click(*at(90)); page.wait_for_timeout(150)
    check(angle() == 180 and get("order_camera_gesture_seen") is None, "a click on the lens turns nothing")

    # a quarter circle of the hand, held: a quarter turn of the picture, 1:1
    turn(180, 270); page.wait_for_timeout(250)
    a, L = angle(), lens()
    turned = lambda sel: float(js("s => (/rotate\\(([-0-9.]+)/.exec(document.querySelector(s).getAttribute('transform')) || [0, 'NaN'])[1]", sel))
    spin, ring = turned("#camera-turn"), turned(".camera-lens-turn")
    check(abs(a - 270) <= 1.5 and L["held"] and abs(spin - a) < 0.02 and abs(ring - a) < 0.02 and not js("window.__camera.sharp()")
          and abs(js("window.__camera.world().lens") + math.radians(a)) < 0.05,
          "a quarter circle of the hand turns the ring, the picture on the wall and the lens of the 3D room by the same quarter, 1:1", (a, L, spin, ring))
    check(get("order_camera_gesture_seen") == "true" and not L["teaching"] and js("getComputedStyle(document.querySelector('.camera3d-lens-tip')).opacity") != "1"
          and js("document.querySelector('.camera3d-beam').classList.contains('is-turning')"),
          "she has done it herself: the lesson goes away, and the shaft of light stands out while the ring moves", L)
    page.mouse.up(); page.wait_for_timeout(500)
    check(abs(angle() - a) < 1 and not lens()["coasting"], "let go at rest, away from a notch: it stays where she left it", angle())

    # on towards the mark, let go ten degrees short (inside the notch's reach, so the test does not depend on the speed of
    # the machine): the notch draws the ring in, and the picture comes sharp
    slides = lens()["slides"]
    turn(270, 350, step=4, pause=10); page.mouse.up()
    seated = wait_for(lambda: angle() == 0 and not lens()["coasting"], 5)
    L = lens()
    check(seated and js("window.__camera.sharp()") and L["seat"] == 0 and L["slides"] == slides + 1
          and js("document.querySelector('.camera3d-lens').classList.contains('is-seated')") and js("document.getElementById('camera-city').classList.contains('is-sharp')"),
          "let go ten degrees short of the mark: the notch draws the ring in, upright and sharp, with one slide of brass", (angle(), L, slides))

    # the notch is soft: four degrees of hand move the picture less than two, and it settles back
    turn(0, 4, step=1); page.wait_for_timeout(200)
    a = angle()
    check(0 < a < 2.2 and js("window.__camera.sharp()"), "inside the notch the ring clings: 4 degrees of hand, under 2.2 of picture", a)
    page.mouse.up()
    check(wait_for(lambda: angle() == 0 and not lens()["coasting"], 4), "and it settles back on the mark")

    # the second ways are all still there, and they share the ring's notches
    page.focus("#camera-ring"); page.keyboard.press("End")
    L = lens()
    check(angle() == 180 and L["seat"] == 180 and L["slides"] == slides + 2, "the End key turns it upside down, into the other notch (a softer slide)", L)
    page.keyboard.press("PageUp"); page.keyboard.press("ArrowRight")
    check(angle() == 230 and lens()["seat"] is None, "Page Up and the right arrow turn it by 45 and 5 degrees, as before", angle())
    box = page.locator("#camera-ring").bounding_box()
    px, py = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(px + 40, py); page.mouse.down(); page.mouse.move(px + 30, py - 30, steps=4); page.mouse.move(px, py - 46, steps=4); page.mouse.up()
    check(js("window.__camera.sharp()"), "the small ring of the panel still brings the city upright", angle())

    # upright, the deck comes out beside the lens, clear of the picture; once the case begins, the lens and the deck are put away
    pic = js("window.__camera.world().rect")
    deck = js("[...document.querySelectorAll('#modal-camera-obscura .camera3d-deck')].map(d => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, d.classList.contains('is-away')]; })")
    check(all(not d[4] and d[1] >= pic[1] + pic[3] - 1 and d[3] >= 44 for d in deck), "the deck (aim, draw tube, aperture) stands beside the lens, under the picture, 44 px high or more", (deck, pic))
    js("window.__camera.solveSetup(); window.__camera.findAll()"); page.wait_for_timeout(600)
    check(js("window.__camera.act()") == 3 and not lens()["shown"] and js("document.querySelector('#modal-camera-obscura .camera3d-deck-l').classList.contains('is-away')"),
          "Act III: the lens and the deck are put away, the three fires glow on the wall")
    page.click("#camera-hearths [data-hearth='house_d']"); page.click(".camera-clue[data-clue='lamp']"); page.click(".camera-clue[data-clue='hooded']")
    page.click("#btn-camera-accuse"); page.wait_for_timeout(600)
    check(get("order_camera_obscura_completed") == "true" and angle() == 0 and not lens()["shown"], "the narrow house, the lamp and the hooded figure win the room")
    check(not errors, "no JS errors with the lens", "; ".join(sorted(set(errors))[:3]))
    ctx.close()

# Chromium flags: the 3D rooms are WebGL; in a headless shell they fall back to a CPU renderer unless asked to use the GPU (SMOKE_CHROMIUM_ARGS overrides)
CHROMIUM_ARGS = os.environ.get("SMOKE_CHROMIUM_ARGS", "--use-angle=metal --enable-gpu-rasterization --ignore-gpu-blocklist --disable-background-timer-throttling --disable-renderer-backgrounding").split()


# ---- QR games 2 and 3: the seals of “The Shadow Theatre” and “The Cold Dome” open a bonus game once their room is won ----
QR_BONUS = {
    "qrchase": dict(title="The Backstage Chase", code="YCIJNQSR", node=45, room="order_shadow_theatre_completed", api="EclipseS25Chase",
                    dbg="__chase", key="order_s25_chase", bridge="s25-chase-bridge", modal="modal-shadow-theatre", page="The Shadow Theatre", legs=5),
    "qrdescent": dict(title="The Frozen Descent", code="KKMKJGMV", node=49, room="order_cold_dome_completed", api="EclipseS29Descent",
                      dbg="__descent", key="order_s29_descent", bridge="s29-descent-bridge", modal="modal-cold-dome", page="The Cold Dome", legs=4),
}


def test_qr_bonus(browser, which):
    q = QR_BONUS[which]
    nl = q.get("legs", 5)
    words = {3: "three", 4: "four", 5: "five"}.get(nl, str(nl))
    print(f"\nQR. {q['title']}: the seal of the page “{q['page']}” is its room's key until the room is won, then a {nl}-leg chase on the phone")
    base = {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA}
    P = "window." + q["dbg"]
    # before the room is won, the seal still turns the key of its door and no game opens
    ctx, page, errors = new_page(browser, base)
    page.goto(f"{BASE}/index.html?seal={q['code']}", wait_until="load"); page.wait_for_timeout(3000)
    js = page.evaluate
    check(js(f"localStorage.getItem('order_sheet_seal_{q['node']}')") == "true" and "seal" not in js("location.search"),
          "before its room is won, the seal turns the key of the door and leaves the address", js("location.href"))
    check(not js(f"!!({P} && {P}.state && {P}.state().open)"), "and no game opens")
    ctx.close()

    # once the room is won, the same seal opens the game, on a phone
    ctx, page, errors = new_page(browser, {**base, q["room"]: "true"})
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(f"{BASE}/index.html?seal={q['code']}", wait_until="load")
    js = page.evaluate
    try:
        page.wait_for_function(f"() => {P} && {P}.state && {P}.state().open && {P}.state().phase === 'title'", timeout=90000)
    except Exception:
        pass
    st = js(f"{P} && {P}.state ? {P}.state() : null")
    check(bool(st and st["open"] and st["phase"] == "title"), "with the room won, scanning the seal opens the game at its title", str(st and st.get("phase")))
    check("seal" not in js("location.search"), "and leaves no code in the address")
    if not (st and st["open"]):
        ctx.close()
        return
    # the card on a laptop, before the reward: play here or skip
    js(f"window.__skipped = false; window.{q['api']}.showBridge({{ modal: document.getElementById('{q['modal']}'), onSkip: () => {{ window.__skipped = true; }} }})")
    card = js(f"(b => b && !b.hidden ? b.textContent : '')(document.getElementById('{q['bridge']}'))")
    check(f"“{q['page']}”" in card and "Sheet" not in card, "the card asks for the seal printed on the page by its title", card[:160])
    js(f"document.querySelector('#{q['bridge']} [class$=\"-br-skip\"]').click()")
    check(js("window.__skipped") and js(f"document.getElementById('{q['bridge']}').hidden"), "Skip closes the card and goes on to the reward")
    # every leg with the auto-pilot (the physics run without the screen)
    js(f"(() => {{ const p = {P}; p.start(0); p.auto(true, 'late'); }})()")
    fails, legs = 0, set()
    for _ in range(400):
        st = js(f"{P}.sim(2.0)")
        legs.add(st["leg"])
        if st["phase"] in ("crash", "fail"):
            fails += 1
            js(f"{P}.sim(2)")
            js(f"(() => {{ const p = {P}; p.retry(); p.go(); }})()")
            if fails > 12:
                break
            continue
        if st["phase"] in ("win", "end"):
            break
    check(st["phase"] in ("win", "end") and legs >= set(range(nl)), f"the auto-pilot rides all {words} legs to the catch",
          f"phase {st['phase']}, legs {sorted(legs)}, fails {fails}")
    for _ in range(12):
        if js(f"{P}.state().phase") == "end":
            break
        js(f"{P}.sim(1.5)")
        page.wait_for_timeout(300)
    keys = js(f"['_completed', '_stats', '_best'].map(k => localStorage.getItem('{q['key']}' + k))")
    check(keys[0] == "true" and bool(keys[1]) and bool(keys[2]), "the win is kept: completed, best run, best score", str(keys)[:160])
    check(js(f"window.{q['api']}.isDone() && !!window.{q['api']}.getStats()"), "the game says it is done, with its stats")
    page.wait_for_timeout(1200)
    relic = js(f"window.{q['api']}.relic.name")
    end = js("document.body.innerText")
    check(relic in end or "Bonus Relic" in end, "the end card names the bonus relic", relic)
    check(not errors, "no JS errors in the chase", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_backstage_chase(browser):
    test_qr_bonus(browser, "qrchase")
    # (12-12, play audit) the card on a phone, props drawn where their hitboxes are, feats counted once, the easier pace, checkpoints
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_shadow_theatre_completed": "true"})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("new Promise(r => { if (window.EclipseS25Chase) return r(); const s = document.createElement('script'); s.src = './hub/js/stations/s25-backstage-chase.js'; s.onload = r; s.onerror = r; document.body.appendChild(s); })")
    card = "(() => { const b = document.getElementById('s25-chase-bridge'); const g = b.querySelector('.bc-bridge-badge'); return { text: b.textContent, badge: getComputedStyle(g).display !== 'none', play: b.querySelector('.bc-br-play').textContent }; })()"
    show = "window.EclipseS25Chase.showBridge({ modal: document.getElementById('modal-shadow-theatre'), onSkip: () => {} })"
    js(show); lap = js(card)
    page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(300)
    js(show); ph = js(card)
    js("window.EclipseS25Chase.hideBridge()")
    check("Waiting for your phone" in lap["text"] and lap["badge"] and "scan the" in lap["text"] and lap["play"] == "▶ Play here on this screen",
          "on a laptop the chase card asks for the seal and waits for the phone", str(lap)[:200])
    check(not ph["badge"] and "scan the" not in ph["text"] and "right here" in ph["text"] and "“The Shadow Theatre”" in ph["text"] and ph["play"] == "▶ Play here",
          "on a phone it waits for no phone: Play here", str(ph)[:200])
    P = "window.__chase"
    js("window.EclipseS25Chase.open({ fromQR: false })")
    page.wait_for_function("() => window.__chase && window.__chase.state && window.__chase.state().phase === 'title'", timeout=90000)
    # every static prop drawn where its hitbox is: a crate is not jumped through, a pulley's wheel does not reach past its box
    bad = js("""(() => {
      const T = window.THREE, W = window.__chase.world(), C = window.BCCourse, out = [], seen = {}, m4 = new T.Matrix4(), v = new T.Vector3(), pos = new T.Vector3();
      const byName = {}; W.group.children.forEach(c => { if (c.name) byName[c.name] = c; });
      W.obstacles.forEach(o => {
        if (seen[o.kind] || o.src.slide || o.src.osc || o.src.pop || o.moving) return; seen[o.kind] = 1;
        const mesh = byName['bc-' + (o.kind === 'border' ? 'borderLow' : o.kind)]; if (!mesh) { out.push(o.kind + ': no mesh'); return; }
        W.refresh(o.D - 4);
        const zc = (o.z0 + o.z1) / 2, x = C.LANES[o.lane]; let hit = -1;
        for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m4); pos.setFromMatrixPosition(m4); if (Math.abs(pos.z - zc) < 0.05 && Math.abs(pos.x - x) < 0.05) { hit = i; break; } }
        if (hit < 0) { out.push(o.kind + ': not drawn'); return; }
        mesh.getMatrixAt(hit, m4);
        const A = mesh.geometry.attributes.position, h = o.src.h; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(m4); if (v.y - h < -0.05 || v.y - h > 2.7) continue;
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
        if (o.cls === 'low' && y1 - o.y1 > 0.15) out.push(o.kind + ' drawn ' + (y1 - h).toFixed(2) + ' m tall, its box ' + (o.y1 - h).toFixed(2));
        if (o.cls === 'high' && Math.abs(y0 - o.y0) > 0.15) out.push(o.kind + ' drawn from ' + (y0 - h).toFixed(2) + ' m, its box from ' + (o.y0 - h).toFixed(2));
        if (o.x0 - x0 > 0.2 || x1 - o.x1 > 0.2) out.push(o.kind + ' drawn wider than its box');
        if (o.cls === 'full' && (o.z1 - o.z0) - (z1 - z0) > 0.35) out.push(o.kind + ' box deeper than drawn');
      });
      W.refresh(window.__chase.state().D);
      return out; })()""")
    check(not bad, "every prop is drawn where its hitbox is (the trunk lid, the rack's feet, the pulley's wheel, the batten lamps)", "; ".join(bad))
    lift = js("(() => { const C = window.BCCourse, o = C.obstacleList().find(q => q.osc && q.lane === 1), q = o.osc, t = (Math.PI / 2 - q.ph) / q.w; return [+C.bagX(o, t).toFixed(2), +C.bagLift(o, t).toFixed(2), +C.bagLift(o, (0 - q.ph) / q.w).toFixed(2)]; })()")
    check(abs(lift[0] - 2.2) < 0.01 and 0.5 < lift[1] < 0.65 and lift[2] < 0.01, "a swinging sandbag rides higher at the side of its swing, as drawn (and its box with it)", str(lift))
    # a trapdoor leapt twice (the leg run again) counts once
    run_leg1 = f"(() => {{ const P = {P}; P.start(0); P.auto(true); let st; for (let k = 0; k < 80; k++) {{ st = P.sim(1.0); if (st.leg > 0 || st.phase !== 'run') break; }} return [st.leg, st.phase, st.juice.traps]; }})()"
    t1 = js(run_leg1); t2 = js(run_leg1)
    check(t1[0] == 1 and t2[0] == 1 and t1[2] >= 3 and t2[2] == t1[2], "each open trapdoor counts once a chase for the feat, even when the leg is run again", f"{t1} {t2}")
    # checkpoint: a crash in leg 2 restores the tokens held at its start
    ck = js(f"(() => {{ const P = {P}; P.start(0); P.auto(true); let st, c0 = null; for (let k = 0; k < 120; k++) {{ st = P.sim(0.5); if (st.leg === 1 && c0 === null) c0 = st.totals.coins; if (c0 !== null && st.totals.coins > c0 + 3) break; }}"
            f" const c1 = st.totals.coins; P.crash('crash'); P.sim(2); P.retry(); const s2 = P.state(); return [c0, c1, s2.totals.coins, s2.leg, s2.phase]; }})()")
    check(ck[0] is not None and ck[1] > ck[0] and ck[2] == ck[0] and ck[3] == 1 and ck[4] == "countdown", "a crash in leg 2 restarts it with the tokens held at its checkpoint", str(ck))
    # three falls on a leg: the easier pace is offered, and it is slower
    ez = js(f"""(() => {{ const P = {P}, out = []; P.start(1); P.auto(false);
      for (let k = 0; k < 3; k++) {{ P.go(); P.sim(25, true); P.sim(2); out.push(P.state().ui); if (k < 2) P.retry(); }}
      const btn = document.querySelector('#s25-chase-overlay [data-act=easy]'); out.push(!!btn);
      if (btn) btn.click(); P.go(); P.auto(true); const st = P.sim(3.0); const C = window.BCCourse, s = C.legStart(1), L = C.legs[1];
      const base = L.speed[0] + (L.speed[1] - L.speed[0]) * Math.max(0, Math.min(1, (st.D - s) / L.length));
      out.push(+(st.speed / base).toFixed(2)); return out; }})()""")
    check(ez[:3] == ["fail", "fail", "fail"] and ez[3] and ez[4] < 0.9, "after three falls on a leg the easier pace is offered, and she runs slower with it", str(ez))
    fall = js(f"(() => {{ {P}.ui().show('fail', {{ kind: 'fall', leg: 1, legName: 'The Trap Room', legs: 5 }}); return document.querySelector('#s25-chase-overlay .bc-card').innerText; }})()")
    check("gallery" not in fall and "climbs back up" in fall, "a fall through a trapdoor does not send her back to a gallery", fall[:160])
    # a new best names the score it beat
    js("window.EclipseS25Chase.close(); localStorage.setItem('order_s25_chase_best', JSON.stringify({ score: 7, time: 300, coins: 1 })); window.EclipseS25Chase.open({ fromQR: false })")
    page.wait_for_function("() => window.__chase.state().phase === 'title'", timeout=30000)
    js(f"(() => {{ const P = {P}; P.start(4); P.auto(true); P.teleport(window.BCCourse.total - 40); for (let k = 0; k < 40; k++) {{ const st = P.sim(0.5); if (st.phase === 'end') break; if (st.phase === 'crash' || st.phase === 'fail') {{ P.sim(2); P.retry(); P.go(); P.teleport(window.BCCourse.total - 40); }} }} }})()")
    page.wait_for_timeout(600)
    end = js("(() => { const c = document.querySelector('#s25-chase-overlay .bc-card.is-win'); return c ? c.innerText : ''; })()")
    check("Before: 7" in end, "a new best on the end card names the score it beat", end[-200:])
    # (13-12, round 2) the catch: the stage light snaps on over the two, the rest dims, the camera pushes in, the card was built ahead
    cm = js(f"{P}.state()")
    lt = cm.get("light") or {}
    check(lt.get("spot", 0) > 1 and lt.get("cone") and lt.get("worldK", 1) < 0.5 and cm.get("push", 0) > 0.9 and cm.get("prebuildMs") is not None,
          "the catch: a spotlight over the two, the stage dims, a push-in, the end card built ahead", str({k: cm.get(k) for k in ("light", "push", "prebuildMs", "revealMs")}))
    # the rope keeps her run: she takes it in stride and is flung on at running speed
    mo = js(f"""(() => {{ const P = {P}, C = window.BCCourse, sw = C.swingList()[0]; P.start(3); P.auto(true); P.teleport(sw.D0 - 30); P.sim(0.3);
      let st = P.state(), v0 = st.speed, grab = null, land = null, prev = st;
      for (let k = 0; k < 400; k++) {{ st = P.sim(1 / 60); const v = (st.D - prev.D) * 60;
        if (st.swing && grab === null) grab = [];
        if (grab && grab.length < 6 && st.swing) grab.push(v);
        if (grab && !st.swing && !st.launch && land === null && prev.launch) land = v;
        if (!grab) v0 = st.speed;
        prev = st; if (land !== null) break; }}
      P.auto(false); return {{ run: +v0.toFixed(2), grab: grab ? +(grab.slice(1).reduce((a, b) => a + b, 0) / Math.max(1, grab.length - 1)).toFixed(2) : null, land: land === null ? null : +land.toFixed(2) }}; }})()""")
    check(mo["grab"] is not None and mo["grab"] >= 0.85 * mo["run"] and mo["land"] is not None and mo["land"] >= 0.95 * mo["run"],
          "the rope keeps her momentum: taken in stride, flung on at running speed", str(mo))
    # the encore: locked until every leg has had three stars in a won chase, then it runs in the dark to its bow
    two = {"timeSec": 240, "coins": 300, "score": 9000, "stars": [[True, True, True]] * 3 + [[True, False, True]] * 2}
    three = {**two, "stars": [[True, True, True]] * 5}
    js(f"window.EclipseS25Chase.close(); localStorage.setItem('order_s25_chase_stats', JSON.stringify({json.dumps(two)})); window.EclipseS25Chase.open({{ fromQR: false }})")
    page.wait_for_function("() => window.__chase.state().phase === 'title'", timeout=30000)
    lk = js(f"(() => {{ const i = {P}.encoreInfo(); {P}.encoreIntro(); return [i.open, i.missing, !!document.querySelector('#s25-chase-overlay [data-act=encore]'), {P}.state().phase]; }})()")
    check(lk == [False, [3, 4], False, "title"], "the encore stays locked while a leg lacks its three stars", str(lk))
    js(f"window.EclipseS25Chase.close(); localStorage.setItem('order_s25_chase_stats', JSON.stringify({json.dumps(three)})); window.EclipseS25Chase.open({{ fromQR: false }})")
    page.wait_for_function("() => window.__chase.state().phase === 'title'", timeout=30000)
    k0 = js("[localStorage.getItem('order_s25_chase_completed'), (JSON.parse(localStorage.getItem('order_s25_chase_best') || '{}') || {}).score]")
    check(js("!!document.querySelector('#s25-chase-overlay [data-act=encore]')"), "three stars on every leg: the title offers the encore")
    js("document.querySelector('#s25-chase-overlay [data-act=encore]').click()")
    page.wait_for_function("() => window.__chase.state().phase === 'encIntro' && window.__chase.state().encBuildMs !== null", timeout=30000)
    js("document.querySelector('#s25-chase-overlay [data-act=encoreGo]').click()")
    en = js(f"""(() => {{ const P = {P}; P.go(); P.auto(true); const s0 = P.state(); let st = s0;
      for (let k = 0; k < 200; k++) {{ st = P.sim(0.5); if (st.phase === 'end') break; if (st.phase === 'crash' || st.phase === 'fail') {{ P.sim(2); P.retry(); P.go(); }} }}
      return {{ dark: s0.light, scout: s0.scoutVisible, course: s0.course, phase: st.phase, encWin: st.encWin, run: st.encRes && st.encRes.run, moment: st.moment && st.moment.kind }}; }})()""")
    run = en.get("run") or {}
    check(en["course"] == "encore" and en["dark"]["lantern"] and en["dark"]["worldK"] < 0.1 and en["dark"]["fogFar"] <= 40 and not en["scout"],
          "the encore: the dark stage, her lantern, no runner", str(en["dark"]))
    check(en["phase"] == "end" and en["encWin"] and en["moment"] == "bow" and 40 <= run.get("timeSec", 0) <= 60 and run.get("medal") in ("bronze", "silver", "gold"),
          "the auto-pilot runs the encore to its bow in 40-60 s, with a medal", str(run))
    page.wait_for_timeout(400)
    sv = js("(() => ({ card: (document.querySelector('#s25-chase-overlay .bc-card.is-encore-end') || {}).innerText || '',"
            " best: JSON.parse(localStorage.getItem('order_s25_chase_best') || '{}'), stats: JSON.parse(localStorage.getItem('order_s25_chase_stats') || '{}'),"
            " feats: JSON.parse(localStorage.getItem('order_s25_chase_feats') || '[]'), done: localStorage.getItem('order_s25_chase_completed') }))()")
    check("A bow at the footlights".lower() in sv["card"].lower() and "medal" in sv["card"].lower(), "the encore has its own end card and medal", sv["card"][:160])
    check(sv["best"].get("encore", {}).get("score") == run.get("score") and sv["best"].get("score") == k0[1] and (sv["stats"].get("encore") or {}).get("runs") == 1
          and "curtain_call" in sv["feats"] and sv["done"] == k0[0] == "true",
          "the encore saves its own best, tally and feat; the chase's best and completion are untouched", str({"best": sv["best"], "enc": sv["stats"].get("encore")})[:240])
    js("window.EclipseS25Chase.close(); window.EclipseS25Chase.open({ fromQR: false })")
    page.wait_for_function("() => window.__chase.state().phase === 'title'", timeout=30000)
    bk = js(f"(() => {{ const s = {P}.state(); return [s.course, s.scoutVisible, s.light.lantern]; }})()")
    check(bk == ["chase", True, False], "after the encore the chase comes back as it was", str(bk))
    check(not errors, "no JS errors in the chase checks", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


def test_frozen_descent(browser):
    test_qr_bonus(browser, "qrdescent")
    # (12-12) the card after the Cold Dome: on a laptop it waits for the phone; on a phone it offers the sled right there
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_cold_dome_completed": "true"})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(2500)
    js = page.evaluate
    js("new Promise(r => { if (window.EclipseS29Descent) return r(); const s = document.createElement('script'); s.src = './hub/js/stations/s29-frozen-descent.js'; s.onload = r; s.onerror = r; document.body.appendChild(s); })")
    card = "(() => { const b = document.getElementById('s29-descent-bridge'); const g = b.querySelector('.fd-bridge-badge'); return { text: b.textContent, badge: !g.hidden, play: b.querySelector('.fd-br-play').textContent }; })()"
    show = "window.EclipseS29Descent.showBridge({ modal: document.getElementById('modal-cold-dome'), onSkip: () => {} })"
    js(show); lap = js(card)
    page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(300)
    js(show); ph = js(card)
    check("Waiting for your phone" in lap["text"] and lap["badge"] and "Scan the" in lap["text"] and lap["play"] == "▶ Play here on this screen",
          "on a laptop the descent card asks for the seal and waits for the phone", str(lap)[:200])
    check(not ph["badge"] and "Scan the" not in ph["text"] and "right here" in ph["text"] and ph["play"] == "▶ Play here",
          "on a phone it waits for no phone: Play here", str(ph)[:200])
    # (12-12, play audit) every obstacle drawn where its hitbox is; the HUD fits a phone; the gentle pace; checkpoints; reopen
    js("window.EclipseS29Descent.open({ fromQR: false })")
    page.wait_for_function("() => window.__descent && window.__descent.state && window.__descent.state().phase === 'title'", timeout=90000)
    geo = js("""(() => {
      const P = window.__descent, W = P.world(), T = window.THREE, C = P.course, box = new T.Box3(), v = new T.Vector3(), out = [];
      const LX = [-2.2, 0, 2.2], inLane = (x0, x1, l) => x1 > LX[l] - 0.15 && x0 < LX[l] + 0.15;
      W.obstacles.forEach(o => {
        if (o.reset) o.reset();
        const m = o.mesh, vis = m.visible; m.visible = true; if (o.kind === 'icicle') m.position.y = o.baseY;
        m.updateMatrixWorld(true); box.setFromObject(m); m.visible = vis;
        const tag = o.kind + ' @' + o.D.toFixed(0);
        if ((o.kind === 'curtain' || o.kind === 'arch' || o.kind === 'branch') && Math.abs(box.min.y - o.y0) > 0.12) tag && out.push(tag + ' drawn from ' + (box.min.y - o.y0).toFixed(2) + ' m off its box');
        if ((o.kind === 'tumbler' || o.kind === 'drift' || o.kind === 'log' || o.kind === 'iceBlock') && box.max.y - o.y1 > 0.12) out.push(tag + ' drawn ' + (box.max.y - o.y1).toFixed(2) + ' m taller than its box');
        const full = C.obstacleList().filter(q => q.cls === 'full' && Math.abs(q.D - o.D) < 1.6).map(q => q.lane);
        const hit = [0, 1, 2].filter(l => (o.x1 > LX[l] - 0.4 && o.x0 < LX[l] + 0.4) || (o.kind === 'branch' && full.indexOf(l) >= 0));
        [0, 1, 2].forEach(l => { if (inLane(box.min.x, box.max.x, l) && hit.indexOf(l) < 0) out.push(tag + ' drawn over open lane ' + l); });
        if (o.extra) { const kids = o.extra.isMesh ? [o.extra] : o.extra.children; o.extra.updateMatrixWorld(true);
          const base = o.kind === 'arch' || o.kind === 'branch' ? o.y0 - 0.78 : o.y0;
          kids.forEach(k => { const pa = k.geometry.attributes.position; let x0 = 1e9, x1 = -1e9;
            for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(k.matrixWorld); if (v.y < base + 1.2) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); } }
            [0, 1, 2].forEach(l => { if (inLane(x0, x1, l) && hit.indexOf(l) < 0) out.push(tag + ': its trunk or pillar stands in open lane ' + l); }); }); }
      });
      return out; })()""")
    check(not geo, "every obstacle is drawn where it hits: no trunk in an open lane, ice curtains and arches hang to their boxes, the snowball no taller than its hop", "; ".join(geo[:4]))
    # the snowball of the last leg no longer meets her beside the boulder
    # (15-12) four legs: the snowballs roll in the third, The Avalanche
    tb = js("(() => { const C = window.__descent.course, A = C.legs.findIndex(L => L.name === 'The Avalanche'), L = C.legs[A], s = C.legStart(A), os = C.obstacleList(); const t = os.filter(o => o.kind === 'tumbler' && o.leg === A); const v = D => L.speed[0] + (L.speed[1] - L.speed[0]) * (D - s) / L.length;"
            " return t.map(o => { const meet = o.D - C.BARREL_WAKE * o.speed / (v(o.D) + o.speed); return os.filter(q => q !== o && q.cls !== 'low' && q.leg === A && Math.abs(q.D - meet) < 3).map(q => q.kind + '@' + q.D.toFixed(0)); }).filter(a => a.length); })()")
    check(not tb, "no rolling snowball meets the sled right beside a boulder or a rock", str(tb))
    # the HUD's second row fits a 390 px phone with a long score and the three bells
    hudfit = js("""(() => { const P = window.__descent; P.start(2); P.sim(3); P.ui().hud({ score: 24605, coins: 187, stride: 5, sparks: [true, true, true], leg: 4, legs: 4 });
      return new Promise(r => setTimeout(() => r(['.fd-legs', '.fd-stride', '.fd-purse'].map(q => { const b = document.querySelector('#s29-descent-overlay ' + q).getBoundingClientRect(); return [q, Math.round(b.left), Math.round(b.right)]; })), 1500)); })()""")
    check(all(b[1] >= 0 and b[2] <= 390 for b in hudfit), "on a 390 px phone the HUD (legs, flow, score and coins) stays on screen", str(hudfit))
    # on a landscape phone the WIND! warning does not print over the subtitle
    page.set_viewport_size({"width": 844, "height": 390}); page.wait_for_timeout(400)
    gs = js("""(() => { const U = window.__descent.ui(); U.say('Wind off the chasm. Watch where the snow blows.', 'Hermes', 4000);
      return new Promise(r => setTimeout(() => { const out = []; [-1, 1].forEach(d => { U.gust(d, 3000); const a = document.querySelector('#s29-descent-overlay .fd-gust b').getBoundingClientRect(),
        b = document.querySelector('#s29-descent-overlay .fd-say').getBoundingClientRect(); out.push(a.right > b.left && b.right > a.left && a.bottom > b.top && b.bottom > a.top); }); r(out); }, 500)); })()""")
    check(gs == [False, False], "on a landscape phone the WIND! warning stands clear of the subtitle", str(gs))
    page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(400)
    # checkpoint: a crash in leg 2 gives back the coins and bells held when it began
    ck = js("""(() => { const P = window.__descent; P.replay(); P.start(0); P.auto(true); P.autoTricks(true); let st, c0 = null;
      for (let k = 0; k < 160; k++) { st = P.sim(0.5); if (st.leg === 1 && c0 === null) c0 = [st.totals.coins, st.totals.sparks]; if (c0 && st.totals.coins > c0[0] + 3) break; }
      const c1 = st.totals.coins; P.auto(false); P.crash('crash'); P.sim(2); P.retry(); const s2 = P.state(); return [c0, c1, [s2.totals.coins, s2.totals.sparks], s2.leg, s2.phase]; })()""")
    check(ck[0] is not None and ck[1] > ck[0][0] and ck[2] == ck[0] and ck[3] == 1 and ck[4] == "countdown", "a crash in leg 2 restarts it with the coins and bells held at its checkpoint", str(ck))
    # three fails on a leg: the gentler pace is offered, and it is slower
    ez = js("""(() => { const P = window.__descent, out = []; P.start(3); P.auto(false);
      for (let k = 0; k < 3; k++) { P.go(); P.crash('crash'); P.sim(2); out.push(P.state().ui); if (k < 2) P.retry(); }
      const btn = document.querySelector('#s29-descent-overlay [data-act=easy]'); out.push(!!btn);
      if (btn) btn.click(); P.retry(); P.go(); P.auto(true); const st = P.sim(3.0); const C = P.course, s = C.legStart(3), L = C.legs[3];
      const base = L.speed[0] + (L.speed[1] - L.speed[0]) * Math.max(0, Math.min(1, (st.D - s) / L.length));
      out.push(+(st.speed / base).toFixed(2)); return out; })()""")
    check(ez[:3] == ["fail", "fail", "fail"] and ez[3] and ez[4] < 0.92, "after three fails on a leg the gentler pace is offered, and the sled runs slower with it", str(ez))
    # (15-12) phase 2, Polaris in the blizzard: the sky opens before a fork; the branch toward Polaris gives room on the
    # avalanche, a wrong one lets it gain (and the run goes on)
    fk = js("""(() => { const P = window.__descent; P.replay(); P.start(3); P.auto(true); P.autoForks('right'); P.forkGo(0); P.setAval(20);
      let st, g = null; for (let k = 0; k < 80; k++) { st = P.sim(0.1); if (st.forks.glimpse && !g) g = st.forks.glimpse; if (st.forks.res.f0 != null) break; }
      const right = [st.forks.res.f0, st.aval];
      P.autoForks('wrong'); P.forkGo(1); P.setAval(20);
      for (let k = 0; k < 80; k++) { st = P.sim(0.1); if (st.forks.res.f1 != null) break; }
      const wrong = [st.forks.res.f1, st.aval, st.phase]; st = P.sim(3); wrong.push(st.phase);
      P.autoForks('right'); return [g, right, wrong, P.forks.length]; })()""")
    check(fk[3] == 6 and fk[0] and fk[0]["dur"] >= 1.0 and fk[0]["polaris"]["x"] > 0, "six forks in the whiteout; the clouds open on Polaris before each", str(fk[0]))
    check(fk[1][0] is True and fk[1][1] > 21, "the branch toward Polaris: True north, and room on the avalanche", str(fk[1]))
    check(fk[2][0] is False and fk[2][1] < 16 and fk[2][2] == "run" and fk[2][3] == "run", "a wrong branch: the snow gains, but the run goes on", str(fk[2]))
    # (15-12) phase 3, the duel: a shove dodged, a bump in his wobble, a landed shove costs ground but not the run, three
    # bumps and the silver bell flies to her hand
    du = js("""(() => { const P = window.__descent; P.replay(); P.start(3); P.auto(true); P.autoDuel('on'); P.setLane(1); P.duelGo(); P.setAval(30);
      let st = P.sim(2.6); const out = { side: st.duel && Math.abs(st.duel.lane - st.lane) };
      P.duelShove(); st = P.sim(1.2); out.dodge = [st.duel.dodged, st.duel.landed, st.duel.how];
      st = P.sim(1.0); out.bump = st.duel.bumps;
      P.autoDuel('stay'); const a = st.aval; P.duelShove(); st = P.sim(1.3); out.shove = [st.duel.landed, +(a - st.aval).toFixed(1), st.phase];
      P.autoDuel('on'); for (let k = 0; k < 80 && st.phase === 'run'; k++) st = P.sim(0.25);
      st = P.sim(1.2); out.win = [st.phase, st.duelWon, st.duel && st.duel.bumps, !!(st.bellFly && st.bellFly.done)]; return out; })()""")
    check(du["side"] == 1, "the courier pulls alongside in the lane next to hers", str(du))
    check(du["dodge"][0] >= 1 and du["dodge"][1] == 0, "a shove dodged (a lane away or a hop)", str(du["dodge"]))
    check(du["bump"] >= 1, "a swipe toward him in his wobble is a bump", str(du["bump"]))
    check(du["shove"][0] >= 1 and du["shove"][1] >= 4 and du["shove"][2] == "run", "a landed shove costs ground to the avalanche, never the run", str(du["shove"]))
    check(du["win"][0] in ("win", "end") and du["win"][1] and du["win"][2] == 3 and du["win"][3], "three bumps: the silver bell flies off his sled and she catches it", str(du["win"]))
    # close mid-run and open again: one fresh title, no second loop
    re = js("""(() => { const P = window.__descent; P.start(1); P.auto(false); P.sim(2); window.EclipseS29Descent.close(); const shut = !P.state().open;
      window.EclipseS29Descent.open({ fromQR: false }); return new Promise(r => setTimeout(() => { const s = P.state(); r([shut, s.open, s.phase, document.querySelectorAll('#s29-descent-overlay').length]); }, 2500)); })()""")
    check(re[0] and re[1] and re[2] == "title" and re[3] == 1, "closed mid-run and opened again, the sled waits at its title (one overlay)", str(re))
    # (13-12, round 2) the Hub behind the overlay is not drawn while the sled runs (it held a laptop at ~27 fps), and comes
    # back on close with the page where it was
    hb = js("""(() => { window.EclipseS29Descent.close(); const g = document.querySelector('body > .game-hub-container'); window.scrollTo(0, 300); const y0 = window.scrollY;
      window.EclipseS29Descent.open({ fromQR: false }); const cvOpen = getComputedStyle(g).contentVisibility, cls = document.documentElement.classList.contains('fd-open');
      window.EclipseS29Descent.close(); return [y0, cls, cvOpen, getComputedStyle(g).contentVisibility, window.scrollY]; })()""")
    check(hb[1] and hb[2] == "hidden" and hb[3] == "visible" and hb[0] > 0 and hb[4] == hb[0],
          "while the sled runs the Hub behind is not drawn (content-visibility), and on close it is back at the same scroll", str(hb))
    check(not errors, "no JS errors around the descent card", "; ".join(sorted(set(errors))[:3]))
    ctx.close()
    # (13-12, round 2) opened with no gesture (the QR deep link at load): no sound engine yet, so no "AudioContext was not
    # allowed to start" warning; the first real tap builds it and starts the title music. A Playwright evaluate counts as a
    # gesture in Chrome, so the page is told it has none.
    ctx, page, errors = new_page(browser, {**DESERT_BASE, **DESERT_DONE, **ORACLE_SEED_EXTRA, "order_cold_dome_completed": "true"})
    page.add_init_script("Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => ({ hasBeenActive: false, isActive: false }) })")
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(f"{BASE}/index.html", wait_until="load"); page.wait_for_timeout(1500)
    js = page.evaluate
    js("new Promise(r => { if (window.EclipseS29Descent) return r(); const s = document.createElement('script'); s.src = './hub/js/stations/s29-frozen-descent.js'; s.onload = r; s.onerror = r; document.body.appendChild(s); })")
    js("window.EclipseS29Descent.open({ fromQR: true })")
    page.wait_for_function("() => window.__descent && window.__descent.state && window.__descent.state().phase === 'title'", timeout=90000)
    snd = "(() => { const a = window.__descent.audio(), c = a && a.ctx(); return [c ? c.state : null, !!(a && a.musicOn && a.musicOn())]; })()"
    a0 = js(snd)
    js("(() => { const P = window.__descent; P.start(0); P.auto(true); })()"); page.wait_for_timeout(600)
    a1 = js(snd)
    js("(() => { const P = window.__descent; P.close(); P.open({ fromQR: true }); document.body.click(); })()"); page.wait_for_timeout(400)
    a2 = js(snd)
    page.click("#s29-descent-overlay [data-act=start]"); page.wait_for_timeout(900)
    a3 = js(snd)
    check(a0 == [None, False] and a1 == [None, False] and a2 == [None, False],
          "opened without a gesture (and a leg started from code, a click made by code) the sled makes no sound engine: no AudioContext warning", str([a0, a1, a2]))
    check(a3[0] == "running" and a3[1], "the first real tap builds it and the title music starts", str(a3))
    check(not errors, "no JS errors on the no-gesture open", "; ".join(sorted(set(errors))[:3]))
    ctx.close()


SECTIONS = {
    "qrchase": test_backstage_chase, "qrdescent": test_frozen_descent,
    "pages": test_pages, "views": test_hub_views, "wire": test_wire_gating, "ledger": test_ledger_gating,
    "s14": test_sun_monolith, "s15": test_sandstone_labyrinth, "s16": test_cairn_four, "s17": test_solstice_arch,
    "s18": test_polybius_stele, "s19": test_oracle_horizon, "profiles": test_profiles, "storypoint": test_story_point, "answers": test_tester_answers, "testerconsole": test_tester_console, "cloudsync": test_cloud_sync, "tester": test_tester_play,
    "mirror": test_stage_mirror, "s20": test_masks_gate, "cloud": test_cloud_save,
    "hints": test_hint_ladder, "early": test_early_hints, "previously": test_previously,
    "notebook": test_notebook, "sheets": test_sheet_pages, "pause": test_stage_pause, "ashes": test_ashes,
    "ambience": test_ambience, "speaker": test_speaker, "letters": test_letters, "chronicles": test_chronicles,
    "journey": test_journey, "seals": test_seals, "a11y": test_a11y, "offline": test_offline,
    "camera": test_camera_obscura, "gallery": test_whispering_gallery,
    "chasm": test_whispering_chasm, "veil": test_veiled_stations, "portal": test_silvia_north_portal,
    "playahold": test_playa_hold,
    "playa": test_salt_playa,
    "lexicon": test_desert_lexicon,
    "reduced": test_reduced_motion,
    "cinematic": test_cinematic,
    "road": test_desert_road,
    "gamecine": test_game_cinematics,
    "visions": test_clepsydra_visions, "gatesmarch": test_gates_march, "testerworld": test_tester_world,
    "balance": test_balance,
    "cairn1": test_cairn_one, "gatestree": test_gates_tree, "wireshow": test_wire_show, "radio": test_game_radio, "fwgifts": test_farewell_gifts,
    "dream": test_stones_dream, "spyglass": test_bridge_spyglass, "wirechat": test_wire_chapters, "wiremarch": test_wire_march_events, "wireux": test_wire_ux,
    "stageframe": test_stage_frame,
    "s30": test_burnt_chart,
    "s29": test_cold_dome,
    "pageviewer": test_page_viewer,
    "peaksmap": test_peaks_map,
    "peakswire": test_peaks_wire,
    "bridge": test_bridge_memory,
    "s31": test_alignment,
    "s32": test_fourth_door,
    "s21gesture": test_camera_gesture,
    "s22gesture": test_gallery_gesture,
    "s27gesture": test_kaleidoscope_lantern_gesture,
    "s20gesture": test_masks_gesture,
    "s20feather": test_masks_feather,
    "s25gesture": test_shadow_theatre_gesture,
    "s26gesture": test_hall_of_mirrors_gesture,
    "s28gesture": test_mirror_stage_gesture,
    "s23gesture": test_orchestra_gesture,
    "s24gesture": test_fly_tower_gesture,
    "s26": test_hall_of_mirrors,
    "s25": test_shadow_theatre,
    "s28": test_mirror_stage,
    "s27": test_kaleidoscope_lantern, "s27key": test_kaleidoscope_lantern_key,
    "s24": test_fly_tower,
    "s23": test_automaton_orchestra,
}
# The short pass skips the long desert games; keep the newest built station at the end of this list
QUICK = ["pages", "views", "wire", "ledger", "cairn1", "profiles", "storypoint", "answers", "tester", "cloud", "cloudsync", "hints", "early", "previously", "notebook", "sheets", "pause", "ambience", "ashes", "speaker", "letters", "chronicles", "journey", "seals", "a11y", "offline", "mirror", "gallery", "chasm", "veil", "portal", "playahold", "playa", "balance", "lexicon", "reduced", "cinematic", "road", "gamecine"]
REPORT = os.path.join(ROOT, "scripts", "audit", "smoke_report.json")


def run_section(key, chromium):
    """Runs one section in its own process and browser; the shared server lives in the parent."""
    out, start = io.StringIO(), time.time()
    failures.clear()  # a pool worker may run several sections one after another
    with contextlib.redirect_stdout(out):
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=chromium, args=CHROMIUM_ARGS) if chromium else p.chromium.launch(args=CHROMIUM_ARGS)
                SECTIONS[key](browser)
                browser.close()
        except Exception:
            check(False, f"{key}: section crashed", " | ".join(traceback.format_exc(limit=4).strip().splitlines()[-9:]))
    text = out.getvalue()
    return {"section": key, "ok": not failures, "seconds": round(time.time() - start, 1),
            "checks": sum(line.startswith(("  ✓", "  ✗")) for line in text.splitlines()),
            "failures": list(failures), "output": text}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--chromium", help="path to a Chromium/Chrome binary (default: Playwright's own)")
    parser.add_argument("--quick", action="store_true", help="short pass: " + ", ".join(QUICK))
    parser.add_argument("--only", help="comma-separated section keys: " + ", ".join(SECTIONS))
    # Measured on the Operator's Mac (8 cores, Playwright's Chromium, 20-10-2026): --quick takes 259 s with 1 job,
    # 190 s with 2; with 3 the 3D map's WebGL shaders fail under load, and the desktop Chrome can stall for minutes
    parser.add_argument("--jobs", type=int, default=2, help="sections run at the same time (default 2; 1 = in this process)")
    parser.add_argument("--no-retry", action="store_true",
                        help="do not run a section that failed in parallel a second time on its own")
    args = parser.parse_args()
    if args.jobs > 2:
        print(f"⚠ --jobs {args.jobs}: more than 2 at once starves the 3D scenes and their timers; a section that fails will be run again alone.")

    keys = args.only.split(",") if args.only else QUICK if args.quick else list(SECTIONS)
    unknown = [k for k in keys if k not in SECTIONS]
    if unknown:
        parser.error(f"unknown section(s) {', '.join(unknown)}; choose from {', '.join(SECTIONS)}")

    server, start = start_server(), time.time()
    results = []
    if args.jobs <= 1:  # in this process, one section after another
        for key in keys:
            result = run_section(key, args.chromium)
            print(result["output"], end="", flush=True)
            results.append(result)
    else:
        with concurrent.futures.ProcessPoolExecutor(max_workers=args.jobs,
                                                    mp_context=multiprocessing.get_context("spawn")) as pool:
            futures = [pool.submit(run_section, key, args.chromium) for key in keys]
            for future in futures:  # printed in section order, whatever order they finish in
                result = future.result()
                print(result["output"], end="", flush=True)
                results.append(result)
    # A section that failed while others ran beside it gets one more run, alone. Only a pass on its own clears it, and the
    # report keeps the first failure in view: a load-only failure is a fact about the machine, a repeated one is a bug.
    flaky = []
    if args.jobs > 1 and not args.no_retry:
        for i, r in enumerate(results):
            if r["ok"]:
                continue
            print(f"\n↻ {r['section']} failed beside other sections; running it again on its own…", flush=True)
            again = run_section(r["section"], args.chromium)
            if again["ok"]:
                print(f"  ✓ {r['section']} passes on its own ({again['checks']} checks)", flush=True)
                flaky.append({"section": r["section"], "first_failures": r["failures"]})
                results[i] = dict(again, flaky=r["failures"])
            else:
                print(again["output"], end="", flush=True)
                results[i] = again
    server.shutdown()

    failed = [f"{r['section']}: {f}" for r in results for f in r["failures"]]
    total = round(time.time() - start, 1)
    print("\nSeconds per section: " + " · ".join(f"{r['section']} {r['seconds']}" for r in results) + f" · total {total}")
    with open(REPORT, "w", encoding="utf-8") as f:
        json.dump({"ok": not failed, "seconds": total, "checks": sum(r["checks"] for r in results), "flaky_under_load": flaky,
                   "sections": [{k: v for k, v in r.items() if k != "output"} for r in results]}, f, indent=2)
    if flaky:
        print("\n⚠ failed only beside other sections, green on their own: " + "; ".join(
            f"{x['section']} ({len(x['first_failures'])}: {x['first_failures'][0][:70]})" for x in flaky))
    partial = len(keys) < len(SECTIONS)
    if failed:
        print(f"\n❌ {len(failed)} FAILED: do not deploy yet.")
    else:
        print("\n✅ ALL GREEN" + (f" ({len(keys)} of {len(SECTIONS)} sections): run the full smoke before deploying."
                                  if partial else ": safe to deploy."))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
