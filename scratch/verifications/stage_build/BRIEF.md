# Building a room of the Stage Path (Stations 23 to 28) · common brief

You are building ONE room of Tower III for "Silvia's 23", a browser treasure hunt for one player (Silvia; the author is Carles, "the Operator").
Six agents build six rooms at the same time in this same checkout (`/Users/carlespujol/Documents/Silvia's23`, branch `main`). The lead integrates them.
Your own prompt names your room and its specifics; this file is the part common to all six. Read it whole.

## 1. What you deliver (and the only files you may create or change)

All NEW files. You do not edit any existing file of the repository.

| File | What |
|---|---|
| `web/hub/js/stations/sNN-<slug>.js` | the whole room: state, game, 3D scene, films, how-to, hints, reward, test hook, self-registration |
| `web/hub/css/stations/sNN-<slug>.css` and `sNNb-<short>-3d.css` | its styles (split as Stations 20–22 do; one file is fine if small) |
| `web/assets/js/<name>-data.js` | only if the room needs generated data (optional) |
| `web/assets/items/item_*.svg` | art for the relics the room gives (fragment + object), in the style of the existing `item_mirror_fragment_1..3.svg` |
| `web/assets/thumbnails/<name>_preview.webp` | optional: a preview for the map card and the no-WebGL fallback (a canvas screenshot of your own scene, about 800×500, under 120 KB) |
| `scratch/verifications/stage_build/sNN/modal.html` | the markup of the modal, exactly as it will be pasted into `web/index.html` |
| `scratch/verifications/stage_build/sNN/manifest.json` | `{"css": [...], "js": [...]}` with paths as index.html writes them (`./hub/css/stations/...`) |
| `scratch/verifications/stage_build/sNN/probe.py` | your probe: plays every part on a Mac (1440×900) and a phone (390×844), saves screenshots, prints errors |
| `scratch/verifications/stage_build/sNN/smoke_section.py` | one function `test_<name>(browser)` written like the sections of `scripts/audit/web_smoke.py` (same helpers: `new_page`, `check`, `BASE`), ready to paste there |
| `scratch/verifications/stage_build/sNN/INTEGRATION.md` | everything the lead must add to SHARED files for your room (see §6) |

Never touch: `web/index.html`, `web/sw.js`, `web/hub/js/hub-core.js`, any `wire-script-*.js`, the engine (`web/hub/js/engine/*`), any other station, `scripts/`, `docs/`, `journal/`. No git operation of any kind (no commit, stash, checkout, branch, reset). Do not run `scripts/audit/web_smoke.py` (fixed port; the lead runs it) nor `scripts/web/offline_list.py`.
Repository hygiene: scripts only under `scratch/verifications/stage_build/sNN/`. Screenshots and other output go to `/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/sNN/` (never inside the repository).

## 2. Read first (do not guess)

1. `docs/GAME_MASTER_GUIDE.md` §5.0: the decisions the Operator has APPROVED (A-01 … A-59). They rule over every older document. Your prompt lists the ones about your room.
2. `docs/guide/03_STAGE_PATH_AND_FINALE.md` §1 (how Stations 20–22 were built), §2.0 and your room's entry in §2 (what the PRINTED page says and what is missing), §3 (Pope-E, Aurelia, the Mirror Speaker).
3. The printed page of your room: `journal/pageNN/mockups/pageNN_{front|back}_real_paper_mockup.jpg` (look at the image; the paper is already in Silvia's hands and cannot change: the web adapts to the paper). Its generator is `scripts/journal/build_stage_path.py`.
4. The model rooms, to copy patterns from:
   - `web/hub/js/stations/s22-whispering-gallery.js` + its modal in `web/index.html` (`#modal-whispering-gallery`) + `web/hub/css/stations/s22*.css` + `test_whispering_gallery` in `scripts/audit/web_smoke.py`: the latest Stage room. Copy its skeleton: `NODE`, flags, `canOpen` (previous room won, `EclipseStagePause.remaining(NODE)`, `EclipseSheetSeals.missing(NODE)`), `window.STAGE_OPENERS[NODE]`, `window.STAGE_CARDS[NODE]`, the opening film (`P.cinema`), How to play, `EclipseHints.define`, `EclipseReward.create` (hub/js/reward-screen.js), `EclipseMirrorSpeaker.render(NODE, el)`, `stopHubScroll`, Escape handling, the `window.__name` test hook, `fitSpeed`.
   - `web/hub/js/stations/s17-solstice-arch.js` + `#modal-solstice-arch`: the calm side panel (`data-calm` on `.chasm3d-panel`, built by `hub/js/calm-panel.js`), the relic tray (`window.RelicUse.register` / `.ask`), labels drawn over the 3D scene that follow the camera (`buildMarks`/`placeMarks`), a target that fills, and exact picking (pick the mesh she sees, then its own floor square; never tall invisible boxes).
   - Scenery: `web/hub/js/engine/eclipse-scenery.js` (window.EclipseScenery: sky, terrain, ridges, scatter, air, lights, beams, cliffWall, props, tex, chars, paint) and `engine/eclipse-fx.js`; rich uses in `s13b-gates-tower-ii.js`, `s14-sun-monolith.js`, and the interiors of `s18-polybius-stele.js`, `s19-oracle-horizon.js`, `s20-masks-gate.js` (rebuilt on 22 Nov to this standard).
5. `docs/guide/06_GAMES_CATALOG_AND_ENGINE.md` if you need the map of the engine.

## 3. The standard every room meets

- **3D, immersive, detailed.** A real place in Tower III (The Stage Tower / The Mirror Sanctuary): architecture with depth, props, light with soft shadows, dust in the air, a painted look consistent with Stations 18–20. No flat boxes, no blank background. An opening film of 2–3 shots and a closing one (skippable, never with reduced motion), like Station 22.
- **Clear at a glance.** She must see what to do, where things must go and what she is pointing at: targets that glow and fill, labels over the scene where rows/columns/positions matter, the thing under the pointer outlined, exact picking. A "How to play" of 3–4 short pages (button fills the panel width). The calm panel: one step shown at a time, Hermes's voice short.
- **Smooth and satisfying ("juice").** Every action answers with motion, light and sound (use the cues/sfx the model rooms use); nothing snaps. Keep 60 fps on a laptop: reuse geometries and materials, instance repeated things, respect `lowPower`, use `P.fitSpeed`.
- **For everyone.** Mouse, touch and keyboard for every action; controls at least 44×44 px; `prefers-reduced-motion` respected (`reduced()`); a room that uses sound has a complete path with the sound off (everything heard is also seen); a room against the clock has a mode without the clock. Works at 390 px wide.
- **Fair hints.** `EclipseHints.define` ladders with ids `sNN-<part>` and three levels (the engine opens them at 3/6/9 fails or 10/20/35 minutes). Level 3 never gives the answer of a paper puzzle; where the paper asks for a gesture (hold to the light, fold), the hint explains the gesture only.
- **Text.** English, clear and novel-like, short lines. Hermes speaks on the Field Wire (panel voice); Aurelia is with him in the tower. Journal pages are named by their printed title in curly quotes, e.g. “The Fly Tower”, never by sheet number. Never ask Silvia to write on the paper. Rule 9: never show the numeric value of a Ledger letter.
- **Canon you must not break.** Vocabulary bans (never, anywhere, comments included): Azimuth, Mucro, Mater, Tympan, Stereographic, Sunken Sanctuary, Coastal Amphitheater, The Coast, The Hermit, Stage Mistress. The guardian is **The Mirror Speaker**: she is never seen, only reflected (grey dress, her signature is a straight line), her voice is brief and ceremonial, and she never says "theatre" or "ballet". **Pope-E** leads the BC Ashes; who he is stays secret until Tower I: nothing may reveal or hint that he is Carles; he never harms anyone; he calls Silvia "the key", never "the seeker"; his seal is a circle cut by a line. The **WHERE** (the city and the house the mirror shows) is never named before Station 28. The Astrolabe is still stolen.
- **State.** localStorage keys `order_<room>_*`; the completed flag is the one already listed for your node in `web/assets/js/stage-mirror.js` (your prompt gives it). A `window.__<hook>` test hook like Station 22's (state, world, a way to drive each part, `frames(n)`).

## 4. What every room gives (approved: A-33, A-39)

1. **Its mirror fragment** (relic id `mirror_fragment_N`, art `item_mirror_fragment_N.svg`), with the drawing it holds. The nine drawings (I–III are live; IV–IX are provisional, awaiting the Operator's OK): I a moon that is not in the sky · II a small window with a candle · III an arch and the edge of a balcony · **IV a winged horse in bronze · V a stair of white stone under a lamp · VI a fountain with snow on its rim · VII a green copper roof under snow · VIII a lamp-post with two globes, in falling snow · IX a great door under the middle arch, open, with light inside.** None of them is named as a place.
2. **One object with a later use** (your prompt proposes it), 3. **a trace of Aurelia or of Pope-E**, 4. **a new glyph** of the Order's alphabet (your prompt gives the letter): call `window.EclipseGlyphCard && window.EclipseGlyphCard.grant('<LETTER>', 'sNN')` when the room is won (the lead builds that module; never show a value), 5. a page of Hermes's notebook and 6. two "Ask Hermes" questions (5 and 6 go as text in INTEGRATION.md).
The reward screen (`EclipseReward`) shows 1–4 with the summary of how she played (fails, hints, time). Relics are granted the way Station 22 grants `mirror_fragment_3` (`window.openItemAcquiredModal({ id })`); the relic DEFINITIONS live in hub-core.js, so write them in INTEGRATION.md and make the room degrade gracefully while they are missing.

## 5. How to run and look at it (required: judge with your eyes, and iterate)

`scratch/verifications/stage_build/harness.py` serves the Hub with your room put into index.html on the fly (it reads your `modal.html` and `manifest.json` on every page load). Use the port your prompt gives you, yours alone.

```python
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
H.serve(PORT, ["sNN"])
with sync_playwright() as p:
    w = H.stage_walk(p, OUT_DIR, H.stage_state("s23"), PORT, 1440, 900)   # stage_state(*rooms_won_beyond_s22, extra={...})
    w.open(); w.js("window.STAGE_OPENERS[NODE]()"); w.wait(2500)
    ...  # w.js(expr), w.wait(ms), w.shot(name), w.page (Playwright page), w.errors
    w.close()
```
`H.stage_state()` is Silvia with the Desert Path finished and Stations 20–22 won; name the rooms before yours to open your door (the pause and the seal are the lead's to wire: until then `EclipseStagePause`/`EclipseSheetSeals` return "nothing pending" for your node, so the door opens once the previous room is won). There is no `timeout` command on this Mac; the machine is shared by eight agents, so give Playwright generous waits and run nothing in tight loops.
Take screenshots of every part (films pinned at each shot, how-to, each step, wrong and right answers, reward) on both sizes, READ the images, and keep improving until it is genuinely beautiful and clear. Run `node --check` on your JS and `python3 scripts/audit/lint_lore_and_vocabulary.py` (must report 0). Your probe must end with no page or console errors (HTTP 404 for art the lead has yet to wire is the only exception).

## 6. INTEGRATION.md (the lead pastes from it; be exact)

Sections, each with ready-to-paste code or text:
1. **index.html**: where your css/js go, plus any data script.
2. **Relics**: the full definition objects for hub-core.js (id, name, category, image, origin, summary, lore; copy the shape of `mirror_fragment_3`), and the later use you propose for the object.
3. **Hints**: the ids and the three texts of each ladder (they live in your JS; list them for review).
4. **Ask Hermes**: two questions with answers (group `stage`), with the condition that unlocks each.
5. **Notebook**: the page of Hermes's field journal for your room (`PAGES.sNN` in `field-journal.js`: copy the shape of `s22`), and the one-line "Previously" sentence (`previously.js`).
6. **Sound**: the ambient bed you want for your modal (`ambience.js` `BEDS`: copy the shape of 'modal-whispering-gallery'; no continuous wind/rumble/crackle noise layers, they were removed on 22 Nov), and the radio lines Hermes says in your room (`game-radio.js`: greeting, after fails 1/3/5, when she is silent).
7. **Field Wire beats** (the lead writes the Wire with one voice; give him the facts): what Hermes and Aurelia find on the way in, what happens in the room, what they hold at the end, the line of the Mirror Speaker's reflection, the trace of Aurelia/Pope-E and exactly where it is found, and the final telemetry line in the style of Station 22's («THE NICHE OPENED · … · FRAGMENT III SET · 3 / 9»).
8. **Tester and smoke**: the keys the tester must set to mark your room played, and anything the smoke needs.
9. **New lore for the Operator's approval**: every invented fact, name and line of dialogue that is not in an approved decision or on the paper, as a short list.
10. **Open questions and risks**.

## 7. Your final report (to the lead, not to the user)

What the room is and how each part plays; the exact solution of each puzzle; absolute paths of your best screenshots; what you verified by running versus what you assume; anything you could not reach; node --check, lint and console status. Be factual.
