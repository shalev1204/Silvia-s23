# Stage Path build · handoff (22 Nov 2026, evening)

The Operator's order (verbatim): «Vamos a aplicar todo lo que hemos hecho y sabemos de las técnicas, mejoras y todo a las misiones disponibles del Stage Path existentes y vamos a crear todas las demás que queden hasta completar el Stage Path!»

Scope: bring Stations 20–22 up to the current standard and BUILD Stations 23–28. Tower I, the Vault and the finale are NOT part of this order.

## State of the repository
- `/Users/carlespujol/Documents/Silvia's23`, branch `main` = `origin/main` = `ec43d55`, deployed to Cloudflare Pages (`the-eclipse-order`, sw VERSION `05b63b2e3a8a`). Tree clean except the untracked folder `scratch/verifications/stage_build/` (holds `harness.py`).
- No work branches, no worktrees: the Operator wants everything in `main`. One branch kept on purpose: `backup/operator-hub-ui-2026-10-20`.
- Local server for the Operator: `python3 -m http.server 8090 --bind 127.0.0.1` in `web/` (start it again in the background if `http://localhost:8090/` does not answer). The Operator plays in his own Chrome there. On localhost the cloud save is OFF.
- Silvia's real state: Station 16 done, Hermes at the Arch, Station 17 NOT started (cloud save of 20 Nov). Both profiles (Silvia, Carles) in the Operator's Chrome mirror that state on localhost and on production. NEVER open the production site as Silvia with the cloud save on: the Hub uploads saves by itself.

## Decisions taken today with the Operator
1. Execution **in parallel**: one agent per new room (S23–S28) + one each for the scenery of S21 and S22; the lead writes the Field Wire 45–68 with one voice and integrates everything into the shared files.
2. **D-24 resolved: the second secret word of S27 is ANSWER** (the cracked lens of the Servant's spectacles splits the light; it seeds the Vault hint "the key is the one she answers to").
3. **Pauses (D-21): 3 h · 4 h · 5 h · 4 h · 6 h · 8 h** before S23 … S28 (the guide's own recommendation; not asked again).
4. Standing: the Operator asks decisions in test format (2–4 options, recommended first), Spanish with "usted"; commits/push/deploy only on his textual order; smoke and deploy from a `git archive` export; never touch Silvia's cloud rows.

## The shared tooling already written
- `scratch/verifications/stage_build/harness.py` (in the repo, untracked): `serve(port, ["s23"])` serves the Hub with a room put into index.html on the fly from `sNN/modal.html` + `sNN/manifest.json`; `stage_walk(p, out, state, port, vw, vh)` gives a Walk (service worker blocked); `stage_state(*rooms_won, extra={})` builds Silvia's journey with the Desert done and S20–S22 won from the smoke's own seeds. Tested on Station 22 (opens, toolbar present, no errors).
- The common brief for the six room agents: `/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/aca20f54-faff-430a-8b9e-78ec47765040/scratchpad/BRIEF.md`. **First action of the new session: copy it to `scratch/verifications/stage_build/BRIEF.md`** (the scratchpad can be wiped) and add a short `README.md` there.

## What "the current standard" is (learned 21–22 Nov; see memory `scenery-kit-standard`, `ux-juice-standard`)
- Full scenery kit (`window.EclipseScenery`: sky, terrain, ridges, rocks, scatter, air, beams, cliffWall, props) and real architecture; S17–S20 were redone to it on 22 Nov; S21 and S22 have NOT been.
- Calm side panel (`hub/js/calm-panel.js`, `data-calm="icon|icon|icon"` on `.chasm3d-panel`): live on S17–S19 only. S20–S22 still have the old panel: give it to them (markup of `#modal-solstice-arch` is the model) and to every new room.
- One brass toolbar in every game header (`hub/js/game-toolbar.js`, automatic for any `.chasm-modal-backdrop` with `.gf-tools`).
- Clarity aids from S17: labels over the 3D scene that follow the camera, a target that fills, the thing under the pointer outlined, exact picking.
- Reward card scrolls with the wheel (`stopHubScroll` lets `.chasm3d-reward` through); "How to play" fills the panel width; `P.fitSpeed` now gives the pixels back after a calm stretch.
- Approved but NOT yet built for S20–S22: A-33 (each room gives fragment + an object with a later use + a trace of Aurelia or Pope-E + a notebook page + 2 Ask Hermes questions) and A-39 (a new glyph per room: W in S20, N in S21, S in S22, U S23, Y S24, L S25, H S26, M S27; card "A new glyph", never a value). The glyph art is at `assets/general/glyphs/ecl-*.svg` (repo root, not yet under `web/`). The lead builds a common module `window.EclipseGlyphCard.grant(letter, 'sNN')` that the rooms call.

## The six rooms (all design below is APPROVED unless marked "proposal")
Guide: `docs/GAME_MASTER_GUIDE.md` §5.0 and `docs/guide/03_STAGE_PATH_AND_FINALE.md` §2. Printed pages: `journal/pageNN/mockups/`. The paper cannot change.

| | S23 | S24 | S25 | S26 | S27 | S28 |
|---|---|---|---|---|---|---|
| Room | The Automaton Orchestra | The Fly Tower | The Shadow Theatre | The Hall of Mirrors | The Kaleidoscope Lantern | The Stage of the Mirror Speaker |
| Node · port | 43 · 8843 | 44 · 8844 | 45 · 8845 | 46 · 8846 | 47 · 8847 | 48 · 8848 |
| Completed flag | `order_automaton_orchestra_completed` | `order_fly_tower_completed` | `order_shadow_theatre_completed` | `order_hall_of_mirrors_completed` | `order_kaleidoscope_lantern_completed` | `order_mirror_stage_completed` |
| Modal id | `modal-automaton-orchestra` | `modal-fly-tower` | `modal-shadow-theatre` | `modal-hall-of-mirrors` | `modal-kaleidoscope-lantern` | `modal-mirror-stage` |
| Files | `s23-automaton-orchestra` | `s24-fly-tower` | `s25-shadow-theatre` | `s26-hall-of-mirrors` | `s27-kaleidoscope-lantern` | `s28-mirror-stage` |
| Test hook | `window.__orchestra` | `window.__flytower` | `window.__shadow` | `window.__mirrors` | `window.__lantern` | `window.__mirrorstage` |
| Printed page (game) | 21B “The Automaton Orchestra” (page21 back) | 22A “The Fly Tower” (page22 front) | 23A “The Shadow Theatre” (page23 front, QR seal) + 23B “The Disc and the Vow” | 24A “The Hall of Mirrors” (page24 front, fold line) | 25A “The Kaleidoscope Lantern” (page25 front) | 26A “The Stage of the Mirror Speaker” (page26 front) |
| Story face | 21A “The Alpine Memories” | 22B “The Ashes Before Christ” | 23B | 24B “The Doctrine of the Mirror Speaker” | 25B “The Terrace Under the Stars” | 26B “Back to the Peaks” |
| Fragment · glyph | IV · U | V · Y | VI · L | VII · H | VIII · M | IX · none |
| Difficulty | 2 | 4 | 3 | 5 (peak) | 2 (gentle) | 3 (ceremony, not an exam) |
| Pause before | 3 h | 4 h | 5 h | 4 h | 6 h | 8 h |

### S23 · The Automaton Orchestra
- A-09: **placing pins** on the grid of the bronze cylinder until the mirrored score plays (S22 was listen-and-play; this must feel different). A-17: **the melody is F-A-C-A-D-E** (mirrored it sounds E-D-A-C-A-F): a quiet hint toward a façade. Six bells C D E F G A (the natural hexachord printed on the page). The paper's rule: "read each pitch from the opposite rim of the cylinder, from the last measure to the first"; "The last note struck is the first to unlock." The paper shows no legible score: the web defines the whole grid.
- Sound room: complete path with the sound off. Ends with the three clockwork musicians (lute, flute, dulcimer; pear wood and brass) playing the song.
- A-47: **Pope-E's note 2, inside the cylinder: "You were never only the seeker."** with the ash seal; call `window.EclipseNotebook && EclipseNotebook.clue('note2')`. Side quest A-56(2) "The copyist's hand" hooks here later (lead).
- Object (proposal): **the winding key of the automata** ("The Lutenist's Key"), later use: frees the gear train of the lantern in S27 faster (optional advantage).

### S24 · The Fly Tower
- A-18: **the clock is the raiders cutting ropes**: one every 20–30 s lowers the iron curtain of the proscenium; a mode without the clock for accessibility. Clinometer: settle the plumb-bob on **38°** (±2° locks the ratchet); "Set the balance first; weigh the cradle second."
- A-43: **sandbag = 3, iron ingot = 5, the curtain's mass = 14**, read on a **bronze plate** on the curtain; the pieces drawn on 22A are 3 sacks + 1 ingot (= 14). Difficulty comes from the clock, not from the sum. Real time, dragging counterweights; ends with the scene balanced and the curtain rising.
- Side quest A-56(4) "The Chief": if she holds `raiders_survey`, showing it (relic tray) to their chief slows the curtain; Hermes knows "that walk"; clue `chief_walk`.
- Object (proposal): **the brass plumb-bob** of the clinometer, later use: the vertical of Tower I in the Alignment. Trace (proposal): Aurelia's chalk tally on the cradle from 1970.

### S25 · The Shadow Theatre
- A-19: **the word is ALWAYS**, typed at the end. A-10: twin discs (Hermes engraved the original; Aurelia cast her bronze copy with three apertures, the one on 23B). A-44: **the relic is "The Twin Disc"** (id `twin_disc`; 24 spokes, three apertures; later a dial in the Alignment).
- A sequence of scenes: move the three brass figures (a crescent moon with a face, a battlemented tower with a door and two windows, a masked figure with a feathered hat and a cape) and the three Venetian lamps along the rail, following the script; "when the shadow of the tower and the crescent align" the shadows give the word. The paper has no letters: the web produces them. Hold-to-the-light trick: the web never shows what the page shows against a lamp; hint 3 explains the gesture only.
- A-11: the only room with a QR seal (23A, hash `77d1d1fa`; the lead wires `SEALS[45]`). Aurelia's Letter II unlocks on winning (`aurelia-letters.js`, room 5, already in code).

### S26 · The Hall of Mirrors
- A-45: **3D, third person, steps on a grid** (arrow keys or taps), mirrors that duplicate the reflection, **no clock**. A-20: **Pope-E's reflection, seen from behind, walks a stretch ahead along the right path, never turns, and leaves a golden feather at the exit**; `EclipseNotebook.clue('reflection')`. The raiders are only ever seen reflected.
- The maze must match the printed plan 24A: 20 Venetian paces from the West gate (left) to the East inner chamber (right), a central vertical axis (the fold), alcoves numbered IV and VI (top) and V, V (bottom), L-shaped partitions, a dark glass near the East exit. Paper rules: "at each mirrored alcove, reject the path that duplicates your candle. Follow only the corridor where your shadow walks ahead of you"; "Never trust the corridor that reflects your own eyes; the true path reflects only the lanterns behind you"; "where the glass lies, the compass remembers" (the compass relic `surveyor_compass` may give an optional hint). Folding trick: hint 3 explains the gesture ("fold the page along the silver axis"), never the result.
- Object: **the golden feather's twin** (side quest A-56(3); later the quill for the Book of Seekers).

### S27 · The Kaleidoscope Lantern
- A-21: **the word is NORTH**, typed. Turn the outer brass ring and align the quartz prisms of the eight-sided lantern so the light spells it on the passage dial; "the northern angle"; Aurelia's **iron pin** of 1970 is still in the teeth of the gear train (25A).
- A-47: **Pope-E's note 3, on the terrace: "The last door does not need me. Walk."**; `clue('note3')`. Aurelia's Letter III unlocks (room 7, in code).
- A-54 + D-24: if she holds `servant_spectacles`, using them (relic tray) splits the light and shows the second word **ANSWER** (optional; saved for the Vault hint).
- Object (proposal): **Aurelia's iron pin**, later use at Tower I.

### S28 · The Stage of the Mirror Speaker
- A-08 / A-46: Silvia sets the **nine fragments in the frame in the order she won them**, guided by the drawing each holds; a wrong one slides back with no penalty; the Mirror Speaker gives a hint after 3 misses; no typing, no margin marks.
- A-22: when the ninth piece is laid, the restored mirror shows the façade and, far behind, **Pope-E climbing with the Astrolabe**; a last intercepted message with no comment from Hermes.
- The WHERE: «WIENER STAATSOPER · VIENNA» appears only here; in the source it is written reversed, as `web/assets/js/stage-mirror.js` does (`REFLECTED`), and the smoke checks it. The Living Mirror of the map already stops its kaleidoscope and shows the name with nine flags.
- Closes the chapter of the Stage Path (ceremony in `wire-ceremony.js`: the lead).

## Plan
1. Copy BRIEF.md into the repo; start the local server if needed.
2. Launch **eight agents in parallel** (general-purpose, background): six rooms, each with a prompt = "read `scratch/verifications/stage_build/BRIEF.md`" + its column and section above; two scenery agents for S21 (`s21-camera-obscura.js`, `s21b-camera-3d.css`) and S22 (`s22-whispering-gallery.js`, `s22b-gallery-3d.css`) with the scenery brief used on 22 Nov for S18–S20 (scenery only: no puzzle, text, DOM or test hook changes; own probe; never run web_smoke.py). The usage limit of 5 h may stop them: resume each with SendMessage once it resets.
3. While they work (lead): the common glyph card module; the calm panel for S20–S22 (index.html); relic definitions and objects for S20–S22 (A-33, proposals for approval); read the Wire engine (`wire-script-stage.js`, `hub-core.js` WIRE tables, `wire-ceremony.js`, `stage-pause.js`, `sheet-seals.js`) to be ready.
4. Integrate each finished room from its `INTEGRATION.md`: modal + tags in `web/index.html`; hub-core (relics, Ask Hermes, tester, telemetry, `WIRE_LAST_STEP`), `stage-pause.js` HOURS, `sheet-seals.js` (`SEALS[45]='77d1d1fa'`, TITLE), `previously.js`, `field-journal.js`, `ambience.js`, `game-radio.js`, `JOURNAL_SHEETS`; the smoke sections; then write the **Field Wire 45–68** (4 steps per room: departure with replies, the way, the balance, the close; A-48: Hermes doubts, Aurelia remembers in parts, Silvia decides; short messages; choices with saved consequences).
5. Verify: `node --check`, lint, `verify_sheets.py --sheets 19-26`, `offline_list.py`, the full smoke on a `git archive` export, and a walk from Silvia's real save. Update `docs/GAME_MASTER_GUIDE.md` (the Operator's documentation rule: docs go there) with what was built and a new decision entry listing every proposal awaiting his OK (fragment drawings IV–IX, the objects, new lore lines).
6. Report to the Operator with screenshots (SendUserFile). Commit, push and deploy only when he orders it.
