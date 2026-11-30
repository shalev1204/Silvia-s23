# One gesture per room · common brief (GAME_MASTER_GUIDE A-61, block 3)

You are giving ONE room of the Stage Path (Tower III) of *Silvia's 23* its signature gesture. The nine rooms are built and
pass their tests. The Operator's order: the Stage Path must not feel like the Desert Path; every room is played in its own
way. Today all nine share one way of playing (a 3D window, a side panel of steps, buttons). Your room gets one physical
gesture that exists in no other room, and it becomes the obvious, primary way to do the room's central action.

## What "a signature gesture" means here
- She does it with her hand on the scene itself (mouse or finger), not on a button in the panel. It follows the hand 1:1,
  with weight: inertia, detents or snap, and it answers at once (motion, light, sound). Aim for the feel of turning a real
  crank or lifting a real lamp.
- It is the central action of the room, not a decoration: the puzzle is solved THROUGH it. But it never solves the puzzle
  for her (rule 7: Silvia plays and solves). An instrument that lets her look closer is right; one that shows the answer is wrong.
- It is taught without a paragraph: the first time, a ghost hand (or a soft arrow of light) shows the motion once on the
  scene, and goes away when she does it herself (key `order_<room>_gesture_seen`). The How to play gets one line about it.
- The old controls stay as the second way (keyboard, panel buttons, the calm panel): nothing she could do before is taken
  away, and the keyboard path must still finish the room. Targets are at least 44 px. Reduced motion: no ghost hand
  animation, no inertia tails. `lowPower`: keep it cheap.

## What you must not change
- The solution of the room, its flags and localStorage keys, its relic ids, the test hook (`window.__<room>`: you may add
  to it, never remove or rename), the printed pages, the Field Wire, the reward.
- No new story. The only new words are short instructions (English, clear as a novel, never a sheet number: journal pages
  are named by their printed title in “curly quotes”). Banned words in her material: Azimuth, Mucro, Mater, Tympan,
  Stereographic; The Hermit, The Stage Mistress, The Sunken Sanctuary, The Coastal Amphitheater. The Mirror Speaker is only
  ever a reflection and never says "theatre" or "ballet". The city and the house in the mirror are never written.

## The only files you may change
- `web/hub/js/stations/<your room>.js` and `web/hub/css/stations/<your room>*.css`.
- Your own folder under `scratch/verifications/stage_build/` (probes, notes, the new smoke test).
- NEVER: `web/index.html`, `hub-core.js`, `scripts/audit/web_smoke.py`, `stage-frame.js/.css`, `stage-mirror.js`, any
  other room, any doc. Eight other agents are working on the other rooms at this moment: a shared file edited by two
  loses work. If you need new markup, build it from your JS. No git commands at all. No files in the repo root.

## What is there for you to use
- Sounds: `window.StageFrame.sound(name, { volume, rate })` plays a recorded effect and returns false if it is not
  loaded yet, so always write `StageFrame.sound('rope_creak') || <the synth cue the room already uses>`. Names:
  three_knocks, curtain_rise, curtain_fall, footlights_on, interval_bell, candle_snuff, fragment_set, applause_ghost,
  quill_scratch, mirror_turn, wire_tick_soft, rope_creak, pulley_run, counterweight_thud, rope_cut, boards_step_1/2/3,
  glass_bump, clockwork_wind, clockwork_run, pin_click, linen_roll, lamp_light, brass_figure_set, prompter_bell,
  prism_turn, prism_chime, lens_slide, whisper_pass, mask_turn, door_open_stage, and single notes musicbox_C4 … A4,
  lute_C4 … A4, bell_C5 … A5 (C D E F G A only). `window.StageFrame.note('F')` plays one music-box note.
  The room's existing cues (`EclipseAmbience.sfx(...)`) keep working.
- The curtain of `stage-frame.js` covers the room for its first 3 seconds and takes no clicks: do not fight it.
- The fragments are photographs now: `./assets/items/item_mirror_fragment_N.jpg` (N = 1…9, the piece on black, 1024 px) is
  the picture of Fragment N everywhere. `window.StageMirror.photo(i, whole)` (i = 0…8) gives `{ href, x, y, width, height }`
  to draw that fragment's glimpse in the mirror's own units, clipped by `window.STAGE_MIRROR.shards[i].points`
  (whole = true lays the photo for the whole mirror). If your room shows its fragment as a drawing, show the photograph.
- `scratch/verifications/stage_build/BRIEF.md` is the contract the room was built to (standard, harness, canon): read §3
  and §5. Every room is integrated now, so serve with `H.serve(PORT, [])`. Your room's own notes, if it has them:
  `scratch/verifications/stage_build/<sNN>/INTEGRATION.md` (solution, hook, keys).

## How to work
1. Read your room's JS fully before you design. Say in two lines what the gesture is and where it enters the code.
2. Build it. Run `node --check` on your file every time before you leave it.
3. Probe it with REAL pointer events (`w.page.mouse.move/down/up`, and touch on the phone size), not by calling your own
   functions: Mac 1440×900 and phone 390×844. Take screenshots, READ them, and improve until it is clear and satisfying.
   Check that the old way (keyboard or buttons) still finishes the room, and that the room's existing smoke test passes:
   Stations 23–28: `python3 scratch/verifications/stage_build/<sNN>/run_smoke_section.py`;
   Station 20 / 21 / 22: `python3 scripts/audit/web_smoke.py --only s20` / `--only camera` / `--only gallery` with `--jobs 1 --no-retry`.
   (Other rooms are being edited while you test: an error that names another room's file is not yours; say so in your report.)
4. Write `scratch/verifications/stage_build/<sNN>/smoke_gesture.py` with ONE function `test_<room>_gesture(browser)` in the
   style of the room's existing smoke test (it runs inside `scripts/audit/web_smoke.py`: `new_page`, `check`, `BASE`,
   `DESERT_BASE`, `DESERT_DONE`, `ORACLE_SEED_EXTRA`, `WIRE_PASSED` are there). It does the gesture with real mouse events
   and checks what it changed. The lead pastes and registers it.
5. `python3 scripts/audit/lint_lore_and_vocabulary.py` must report 0.

## Your final report (to the lead; under 300 words)
The gesture in one sentence; how it is taught; what you verified by running (with the numbers) and what you only assumed;
every new sentence of player text, word for word; anything you saw wrong in the room that you did not touch.
