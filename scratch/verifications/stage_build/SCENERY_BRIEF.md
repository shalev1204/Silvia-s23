# Scenery pass for an existing Stage room (Stations 21 and 22) · brief

The Operator judged the scenery of Stations 17–20 poor next to Stations 13b/13c/14 ("three cubes and no landscape"). On 22 Nov
Stations 17–20 were redone with the FULL scenery kit (commit `396174f`). Stations 21 and 22 were not. Your job: bring ONE of them
to that standard. **Scenery only.**

## Rules
- You may edit ONLY your room's scene code and its 3D stylesheet (named in your prompt). No other file of the repository.
- Never change: the puzzle, its solution, any text the player reads, the DOM/markup, ids, classes the smoke uses, the test hook
  (`window.__<hook>`), flags or localStorage keys, timings the smoke depends on. If a camera move is needed so the thing she must
  watch is not hidden, you may move the camera — say so in the report.
- No git operation of any kind. Do not run `scripts/audit/web_smoke.py` nor `scripts/web/offline_list.py` (the lead runs them).
  Scripts only under `scratch/verifications/stage_build/<sNN>_scenery/`; screenshots under
  `/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/<sNN>_scenery/`.
- Vocabulary bans (never, comments included): Azimuth, Mucro, Mater, Tympan, Stereographic, Sunken Sanctuary, Coastal Amphitheater,
  The Coast, The Hermit, Stage Mistress. The WHERE (city/house) is never named. The Mirror Speaker is never seen, only reflected.

## What "the standard" is
- Read `web/hub/js/engine/eclipse-scenery.js` (window.EclipseScenery: sky, terrain, ridges, props.rocks, scatter, air, lights, beams,
  cliffWall, props, tex, chars, paint) and `engine/eclipse-fx.js`.
- Models: `s13b-gates-tower-ii.js`, `s14-sun-monolith.js` (exteriors) and the interiors rebuilt on 22 Nov in
  `s18-polybius-stele.js` (library), `s19-oracle-horizon.js` (domed chamber cut in rock), `s20-masks-gate.js` (built gate front).
  `git show 396174f -- web/hub/js/stations/s19-oracle-horizon.js` shows exactly how an interior was enriched.
- Tower III is The Stage Tower / The Mirror Sanctuary: a Renaissance theatre-tower of stone, brass and old wood; real architecture
  with depth (vaults, pilasters, cornices, galleries, balustrades, doors), props, warm lamp light with soft shadows, dust in the air
  (`SC.air`), light shafts (`SC.beams`), openings to the sky where the story allows. Painted look consistent with Stations 18–20.
  No flat boxes, no blank background, nothing that floats.
- Performance: 60 fps on a laptop. Reuse geometries/materials, instance repeated things, respect `lowPower`, `P.fitSpeed`.
- Check EVERY camera the room uses (opening film shots, play camera(s), closing film): new scenery must not hide what she has to
  look at, and every shot must look composed.

## How to look at it
`scratch/verifications/stage_build/harness.py`: `H.serve(PORT, [])` serves the Hub unchanged; `H.stage_walk(p, out, H.stage_state(), PORT, 1440, 900)`
gives Silvia with the Desert done and S20–S22 won; open with `w.js("window.STAGE_OPENERS[NODE]()")`, drive with the room's test hook
(read the existing `test_camera_obscura` / `test_whispering_gallery` in `scripts/audit/web_smoke.py` for how). Take screenshots of every
shot before and after, on 1440×900 and 390×844, READ them, iterate until it is genuinely beautiful. `node --check` your JS and
`python3 scripts/audit/lint_lore_and_vocabulary.py` must report 0. Your probe ends with no page or console errors.
Also re-run the room's own smoke logic by hand in your probe (the same calls the smoke section makes) to prove nothing broke.

## Report (to the lead)
What you changed per camera; before/after screenshot paths; fps/draw-call notes; what you verified by running; anything you moved.
