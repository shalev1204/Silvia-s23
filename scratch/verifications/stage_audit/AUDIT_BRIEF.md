# Deep audit brief: one Stage Path room (S25–S28), 3-12-2026

You audit ONE room of the Stage Path of *Silvia's 23* (a static web Hub, Three.js toon scenes, a treasure hunt for Silvia's 23rd
birthday; Carles is the Operator). The Operator wants the room at 100%: bugs, gameplay, UX, UI, animations, camera, films, phone
layout, reward screen, everything. You fix what is clearly a defect or a polish within the room's own design, and you PROPOSE
(do not build) anything that changes the puzzle, the story or the layout in a big way.

## Read first
- `CLAUDE.md` (project rules, banned vocabulary) and `.agents/rules/user-preferences.md`.
- `docs/guide/03_STAGE_PATH_AND_FINALE.md` (state of Stations 20–28) and the part of `docs/STAGE_PATH_BIBLE.md` about your room.
- The head comment of your room's JS file: it describes the puzzle, the parts, the reward and the gesture.
- `scratch/verifications/stage_build/harness.py` (the Playwright harness) and your room's existing probes.

## Your files (the ONLY files you may edit)
- the room's JS: `web/hub/js/stations/sNN-*.js`
- its two CSS files: `web/hub/css/stations/sNN-*.css` and `web/hub/css/stations/sNNb-*.css`
- your probes and helper scripts: `scratch/verifications/stage_audit/sNN/` (screenshots go to your scratch output dir, not the repo)

Shared files are OFF LIMITS (another agent works on another room at the same time): `calm-panel.js`, `game-radio.js/.css`,
`reward-screen.js`, `relic-use.js`, `stage-frame.js`, `engine/*`, `eclipse-scenery.js`, `s10-whispering-chasm.js` (EclipsePaint),
`hub-core.js`, `index.html`, `web/sw.js`, the mirror data `web/assets/js/stage-mirror*.js`, any other station. If a fix needs a
shared file, describe the exact change in your report instead.

## Hard rules
- No git commands that change anything (no commit, push, stash, checkout, reset, add). Never delete files.
- Do NOT run `scripts/audit/web_smoke.py` (fixed port, shared by everyone) nor `scripts/web/offline_list.py` (writes sw.js).
  You may run `python3 scripts/audit/lint_lore_and_vocabulary.py` (must report 0 errors).
- Player-facing text: English, clear and novel-like; never "Pope-E"; journal pages named by their printed title in curly
  quotes (“The Kaleidoscope Lantern”), never "Sheet 23B". Banned words: Azimuth, Mucro, Mater, Tympan, Stereographic, Sunken
  Sanctuary, Hermit, Stage Mistress, Coastal Amphitheater.
- The printed pages are immutable: the web follows the paper. Do not change answers, solutions, words, rewards, relic ids,
  storage keys, the mirror geometry, the WHERE (Vienna) or the lore. Those are proposals.
- The Stage Path type (fonts, sizes) stays identical to the Desert's. Keep the room's look (toon EclipseScenery kit).
- Station scripts belong in `scratch/` only.

## How to look
- Serve and drive the room with the harness: `H.serve(PORT, [])`, `w = H.stage_walk(p, out, H.stage_state(...done, extra={...}), PORT, vw, vh)`,
  `w.open()`, then `window.STAGE_OPENERS[NODE]()`. Use the room's debug hook (`window.__xxx`) for state, `screenOf`, `settle`, `film`.
  Mark how-to/films as seen through `extra` keys when you need them out of the way (see each room's KEYS).
- Views: Mac 1440x900 and phone 390x844. Also reduced motion (`page.emulate_media(reduced_motion="reduce")`) and a revisit after the win.
- Screenshot every phase, every film shot at start/middle/end, every feedback moment, the How to play pages, the reward (wait ~8 s
  for its lines) and the room after the reward. LOOK at every screenshot with the Read tool (build contact sheets with PIL to save
  reads). Check JS errors (`w.errors`) and fps.
- Checklist: camera framing in each phase (nothing important cut by the edge, characters not blocking the action, no clipping
  through walls, no z-fighting stripes), film shots that show what their subtitle says, text colliding with text or with the
  side pad/panel, labels clipped at screen edges, a toast and a subtitle saying the same thing at once (the S26/S27 fix: pass
  `quiet=true` to `feedbackTo` so `data-calm-quiet` keeps the line in the panel but off the scene), the radio line over other
  text, hover/selected states, keyboard and touch paths, wrong moves get clear and kind feedback, the hint ladder, pacing (no
  dead waits, no beat cut short), animations smooth and satisfying (the Operator's "juice" standard: every game smooth,
  animated, satisfying, with a How to play; the Chasm of Station 10 sets the bar), sound cues, reduced-motion path finishes, the
  reward screen (two columns on Mac, stacked on phone; lines visible), state after closing and reopening.

## Done means
- Every defect you found is fixed or explained; your playthrough probe passes on Mac and phone with 0 JS errors; lint 0 errors.
- Your final report (in Spanish, concise), with:
  1. Fixes made: file:line, what and why (one line each).
  2. Evidence: commands run and results; the paths of the key before/after screenshots.
  3. Shared-file changes you need (exact code), if any.
  4. Proposals to improve the experience (gameplay, UX, animation, story moments), ranked by value, each with effort (S/M/L)
     and risk. These are for the Operator to choose; do not build them.
