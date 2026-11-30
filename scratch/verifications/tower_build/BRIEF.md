# Building a room of Tower I, the return (Stations 29 to 31, the Fourth Door) · common brief

You are building ONE room of the last chapter of "Silvia's 23", a browser treasure hunt for one player (Silvia; the author
is Carles, "the Operator"). Several agents build rooms at the same time in this checkout
(`/Users/carlespujol/Documents/Silvia's23`, branch `main`); the lead integrates them. Your prompt names your room.

**This brief is a delta.** The standard, the file rules, the INTEGRATION.md format and the final report are those of
`scratch/verifications/stage_build/BRIEF.md`: read it whole first (§1, §3, §5, §6, §7 apply as written, with the changes
below). Then read `docs/guide/08_TOWER_I_AND_FINALE.md` (the approved design of this chapter: story, your room's entry in
§2, the printed text of its page in §3) and `scratch/verifications/tower_build/tower_data.json` (the exact numbers your
room shares with the printed page; do not change them).

## What changes with respect to the Stage brief

- **Folder and harness.** Your folder is `scratch/verifications/tower_build/sNN/` (modal.html, manifest.json, probe.py,
  smoke_section.py, INTEGRATION.md). Harness: `scratch/verifications/tower_build/harness.py` (read its docstring):
  `H.serve(PORT, ["sNN"])`, `H.walk(p, OUT, H.peak_state(*rooms_won_before_yours), PORT, 1440, 900)`. Screenshots go to
  `/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/sNN/`.
- **Registration.** Not STAGE_OPENERS. Your room registers itself as
  `window.PEAK_OPENERS = window.PEAK_OPENERS || {}; window.PEAK_OPENERS[NODE] = open;` and
  `window.PEAK_CARDS[NODE] = function () { return { title, sub, state: 'open'|'won'|'shut', note } }` (the lead's map of
  the dome reads them). Nodes and flags: **49** `order_cold_dome_completed` · **50** `order_burnt_chart_completed` ·
  **51** `order_alignment_completed` · **52** `order_fourth_door_completed`. Station 29 needs
  `order_mirror_stage_completed`; each later room needs the flag before it.
- **Door.** `canOpen` = previous flag, then `window.EclipsePeakWatch ? EclipsePeakWatch.remaining(NODE) : 0` (the pause,
  called a *Watch* in this chapter: "The watch ends in 2 h"; the lead builds that module) and, for node 49 only,
  `window.EclipseSheetSeals && EclipseSheetSeals.missing(49)`. A tester (`localStorage.order_tester === 'true'` or however
  Station 22 checks it) always gets in.
- **Modal.** Same markup pattern as Station 22's modal (`chasm-modal-backdrop`, `chasm3d-window`, the calm panel), with the
  class **`is-peak-room`** instead of `is-stage-room`, and ids prefixed with your room's short name.
- **The place.** Tower I is **The Alpine Observatory**: a round stone tower on a summit at 3,420 m, a brass dome that
  turns, a great telescope on a pier, snow, a deep gorge beside it. It is night and bitterly cold. The BC Ashes have been
  here: mirrors turned to the wall, three iron braziers still smoking, a ladder thrown down. Nobody is in the room, but a
  lamp burns up on the roof terrace: someone waits there with the Astrolabe. Palette: the deep night blue and gold of the
  Constellation Path (look at `web/assets/` Constellation art and the Hub's first map), plus frost, breath and cold brass.
  It must NOT look like the Stage Tower (no velvet, no footlights) nor like the desert.
- **Who speaks.** Hermes on the Field Wire (this is HIS house: he is ashamed of the state it is in, and precise about every
  instrument) and Aurelia beside him (she lived here in 1970–71; things come back to her by smell and touch: cedar, lapis
  lazuli, cold brass). **The Mirror Speaker is not in this tower**: do not call `EclipseMirrorSpeaker`.
- **The masked man.** The leader of the Ashes is upstairs. In your room he is never seen (Stations 29 and 30) or seen only
  as a still, silent, masked figure who never harms and never speaks (Station 31). Never write the name "Pope-E" in web
  text, never hint who he is, never show a face. Hermes calls him "the man in the mask". He calls Silvia "the key".
- **Never write** the name of any city, the words ballet, theatre, opera, ticket, nutcracker, Vienna, nor any date in
  December, in code, comments or text. Rule 9 holds: never show the numeric value of a Ledger letter.
- **One signature gesture.** Each room of this chapter is played with one physical gesture on the scene itself, following
  the hand 1:1 with weight (read `scratch/verifications/stage_build/GESTURES.md` "What a signature gesture means here"; it
  is taught once with a ghost hand, key `order_<room>_gesture_seen`; keyboard and panel buttons remain as the second way).
  Your prompt names yours.
- **Sound.** `window.TowerFrame && TowerFrame.sound(name, { volume, rate })` plays a recorded effect and returns false when
  it is not there (it is not there yet), so always write `(window.TowerFrame && TowerFrame.sound('x')) || <synth cue>`.
  Use the synth cues the Stage rooms use (`EclipseAmbience.sfx`) as the fallback. Names you may use: iris_open, iris_close,
  frost_clear, breath, call_glass, watch_bell, dome_turn_loop, dome_stop, mirror_turn, mirror_catch, light_dies,
  brazier_hiss, shelf_unlock, case_open, piece_lift, piece_slide, piece_set, chart_whole, ring_turn_loop, ring_true,
  ring_nudged, plumb_swing, plumb_still, pin_set, tremor, lines_meet, astrolabe_lift, mask_down, bridge_run_loop,
  stone_break, case_throw, case_caught, knock_bronze, dial_click.
- **The opening.** The lead's frame opens every room of this chapter as a brass iris over frost (like the Stage curtain):
  it covers your room for its first 3 seconds and takes no clicks. Do not build your own.
- **What the room gives.** No mirror fragment. Per the design (§2 table): a **glyph** (`EclipseGlyphCard.grant('<LETTER>',
  'sNN')`), **one relic** (photograph by Antigravity, not yet delivered: use `./assets/items/item_<id>.jpg` as its image
  path, write the full relic definition in INTEGRATION.md, and make the room degrade gracefully while picture and
  definition are missing; do NOT draw an SVG for it), a trace of Aurelia, a notebook page and two Ask Hermes questions
  (group `peaks`). Reward screen: `EclipseReward`, as Station 22.
- **The printed page.** It does not exist yet (it is being drawn from the same numbers). Show the page inside the game
  where Station 22 shows its page, reading `./assets/journal/<slug>.webp` and hiding the button when the image is missing.
  Journal pages are named by their printed title in curly quotes: “The Cold Dome”, “The Bridge”, “The Burnt Chart”,
  “The Fourth Door”.
- **Objects from earlier rooms** (relic tray, `window.RelicUse`): optional advantages only, never a gate. Your prompt lists
  yours.
- **Smoke.** `smoke_section.py` with one function `test_<name>(browser)` in the style of `test_whispering_gallery` in
  `scripts/audit/web_smoke.py`, plus a `run_smoke_section.py` copied from `scratch/verifications/stage_build/s27/` and
  adapted to this harness, so you can run your own section on your own port.

## Never touch
`web/index.html`, `web/sw.js`, `web/hub/js/hub-core.js`, any `wire-script-*.js`, the engine, any other station, `scripts/`,
`docs/`, `journal/`, `scratch/tower_assets/`, `tower_data.json`, `design_data.py`, this brief, the harness. No git operation
of any kind. Do not run `scripts/audit/web_smoke.py` nor `scripts/web/offline_list.py`.

## Addendum (30 Nov, after Stations 29 and 30 were integrated)

- Stations 29 and 30 are IN the Hub now (`web/index.html` holds their modals): `H.serve(PORT, ["s31"])` adds only your room.
  Model rooms of THIS chapter, closer to you than Station 22: `web/hub/js/stations/s29-cold-dome.js` and
  `s30-burnt-chart.js` (door, card, films, how-to, ghost hand, relic tray, reward, hook), with their folders
  `scratch/verifications/tower_build/s29/` and `s30/` (probe, smoke section, INTEGRATION.md). Copy their patterns.
- The map path is `'peaks'`: `window.switchMapPath('peaks', true)` and `#peaks-map-canvas-wrap`. Never `'stage'`.
- The modal carries `class="... is-peak-room"` and `data-peak-node="<NODE>"` (the lead's frame reads it).
- The printed page: ask for its picture only when `window.TowerDome && TowerDome.art && TowerDome.art.pages` is true
  (it is false until the pages are printed), so that nothing is asked of the server before it exists.
- Relic pictures: `./assets/items/item_<id>.jpg`. The lead puts a plain dark stand-in there for each new relic id you name
  in INTEGRATION.md; until then make no request for a picture that is not in `web/assets/items/` (check with the file
  system when you write the code, and keep the id list in one constant).
- Glyphs: `glyph-card.js` already draws A, E, O and T as the Order's alphabet draws them
  (`assets/general/glyphs/ecl-*.svg`). Do not invent glyph drawings.
- Hint and Ask Hermes group: `peaks`. Ask Hermes category: `"Tower I"`.
- `EclipsePeakWatch` and `TowerDome` exist (`web/hub/js/peak-watch.js`, `web/assets/js/tower-dome.js`): read them.
