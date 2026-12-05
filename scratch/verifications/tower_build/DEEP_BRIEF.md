# Deep pass on the three rooms of Tower I (4-12-2026) · brief for one agent per room

The Operator (Carles) asked, in his words: «Haz las tres misiones de la bóveda en profundidad con todo. Mira los gráficos
generales que creó Antigravity y aplícalos, mejora la jugabilidad, UX, UI, historia y todo, **menos texto y más juego**, el
lore no importa tanto, puede ser directo y fácil de entender, **importa que el juego deje marca en Silvia**.»

The three rooms are the three gores of the dome: **S29 The Cold Dome** (node 49), **S30 The Burnt Chart** (node 50),
**S31 The Alignment** (node 51). They are built, they work and they pass their probes. This is not a rebuild: it is the pass
that turns a correct room into one she remembers. Your prompt names YOUR room. Silvia is 23, plays in English on a Mac
(mostly) and a phone, alone, close to the end of a four-month treasure hunt made for her birthday. These are the last three
games before the gift.

## Read first (in this order, quickly)
- `CLAUDE.md` (vocabulary, golden rules), `.agents/rules/user-preferences.md`.
- `scratch/verifications/tower_build/BRIEF.md` (the room rules of this chapter) and your room's
  `scratch/verifications/tower_build/sNN/INTEGRATION.md`, `probe.py`, `smoke_section.py`.
- `docs/guide/08_TOWER_I_AND_FINALE.md` §2 (your room) and §3 (the printed text of its page: the page is the paper she holds).
- Your room: `web/hub/js/stations/s29-cold-dome.js` | `s30-burnt-chart.js` | `s31-alignment.js`, its CSS under
  `web/hub/css/stations/`, its modal block in `web/index.html` (`#modal-cold-dome` | `#modal-burnt-chart` | `#modal-alignment`).
- The bar for feel: Station 12 «The Whispering Chasm» and the Stage rooms S24/S27 (`web/hub/js/stations/`), and the
  scenery kit `window.EclipseScenery` that S13/S14 and S17–S20 use. Look at how they do weight, easing, particles, light.

## Step 1 · Play it as she will, and write down what is flat (30–40 min, no edits yet)
Use your probe harness (`scratch/verifications/tower_build/harness.py`: `H.serve(PORT, [])`, `H.walk(p, OUT, H.peak_state(...),
PORT, vw, vh)`, then `w.open()` and `window.PEAK_OPENERS[NODE]()`), with REAL pointer events, Mac 1440x900 and phone 390x844,
from the intro film to the reward. Take screenshots and LOOK at them (contact sheets with PIL). Measure and note:
- seconds from opening the room to her first meaningful touch; how many words she must read before it;
- words on screen at each phase (scene overlays + side panel + dispatches); every place where text explains what a picture,
  a glow or a ghost hand could show;
- every action that has no answer on screen within 100 ms (no sound, no motion, no light);
- dead time, repeated lines, steps that are only "press the button";
- where the room looks flat, empty or procedural next to the photographs of the chapter;
- the single moment of the room she should remember, and whether today it lands (camera, light, sound, silence, timing).
Keep these notes in `scratch/verifications/tower_build/sNN/DEEP_NOTES.md` (short).

## Step 2 · Build the pass (your judgement; these are the directions, ranked)
1. **Less text, more game.** Targets: first touch within ~8 s of the film ending (and the film skippable from second one);
   at most ONE short sentence of task on screen at a time (≤ 14 words) plus the controls; Hermes/Aurelia lines ≤ ~90
   characters, one at a time, and only when they add feeling or a needed hint; lists and explanations go behind the Notes tab
   or the How to play, never in the way. Replace instructions by showing: ghost hand demos, a glow on what can be touched,
   the thing itself reacting. The story can be direct and easy; do not explain the lore.
2. **More to do, and it feels good.** Deepen the room's OWN gesture (it already has one) instead of adding menus: weight,
   inertia, snap with a click, a visible and audible answer for every degree, near-miss feedback ("almost": warmer light,
   rising pitch), a streak or a rhythm where it fits, a small optional mastery goal (the reward summary can praise it).
   One new playful beat per room is welcome if it is robust and optional-safe (never a new way to get stuck). Ideas, not orders:
   - S29: frost on each mirror that she wipes with her hand before it will throw the beam (uses `frost_glass.webp`); the beam
     as a real shaft with dust and breath in it; each mirror caught adds a note of a rising chord; the dome's inner skin from
     the photograph `dome_inside.webp`; when the beam reaches the shelf, the case lights like a lantern.
   - S30: pieces with weight and a magnet near their stud; light bursting through the pin-hole when a piece is true; the
     constellation of the piece drawing itself and its star named in one carved word; the neighbour table as small drawings
     in Notes, not a wall of text beside the table; at the end the mended chart becomes the sky over the tower.
   - S31: a duel she can read: his glove telegraphs, the sand-glass is felt (tick, light), her pin lands with weight; snow,
     breath, lantern light; the three beams meeting is the picture of the chapter; then the mask left on the stone (never a
     face, he never speaks, never harms).
3. **One moment that leaves a mark.** Choose it, stage it (camera move, light, a held silence, music swell via
   `EclipseAmbience.sting` / the room's track, haptics), and cut every word that weakens it. ≤ 2 short lines around it.
4. **Use the chapter's graphics** (all already in `web/`, do not move or rename them):
   - `web/assets/peaks/dome_inside.webp` (the photograph of the inside of the dome looking straight up: copper plates,
     brass ribs, the slit with stars) · `web/assets/peaks/frost_glass.webp` (hoarfrost on glass, tiles well as an overlay or
     a texture) · `web/assets/peaks/iris_blade.webp` (one brass blade of an iris diaphragm, transparent; the lead is putting
     it in the opening iris of `tower-frame.js`, you may use it inside your room too).
   - object photographs with transparent background in `web/assets/items/`: `item_chart_case.png`, `item_vow_chart.png`,
     `item_astrolabe.png`, `item_joined_discs.png`, `item_twin_disc.png`, `item_meridian_dial.png`, `item_brass_plumb_bob.png`,
     `item_aurelia_iron_pin.png` (use them in rewards, cards, finds; `item_ash_mask` is still a placeholder: draw it yourself).
   - recorded sounds: `web/assets/audio/peaks/sfx/*.mp3` through `window.TowerFrame.sound(name, {volume, rate})` (list in
     `web/hub/js/tower-frame.js`, SOUNDS); music beds through the ambience (your room's track is already wired);
     `window.EclipseAmbience.sting('peaks_keeper', level)` exists for one big moment in the chapter (S31/Vault own it: S29 and
     S30 do not use it).
5. **UI polish.** The scene is the game: give it the room (on a Mac the panel must not steal it; on a phone the scene stays
   at least ~55% of the height while playing). No overlapping labels (known: in S31 on a Mac the hint chip «Press a ring ·
   turn it round» sits on the subtitle at the bottom). Touch targets ≥ 44 px. Reduced-motion still playable. 60 fps on a
   Mac, steady on a phone (respect the room's `lowPower()`), no new always-on timers when the room is closed.

## What must NOT change
- Answers, solutions, numbers shared with the printed pages (`tower_data.json`), words quoted from the printed pages, rewards
  (glyph letters, relic ids), storage keys and their values, the node/flag wiring, the debug hooks the probes and the smoke use
  (`window.__colddome` / `__burntchart` / `__alignment` …: you may ADD to them), the relic uses (S31: `brass_plumb_bob`,
  `meridian_dial`, `aurelia_iron_pin`, `twin_disc`, and the scorched lens `spyglass_lens` added today), the bridge memory
  (`s31b-bridge-memory.js` is not yours unless you find a bug: report it), the order gates, the watches, the seal.
- Canon: the masked man never speaks, never harms, a face is never drawn; never the word "Pope-E"; Aurelia is alive and beside
  Hermes; the WHERE (Vienna) and the gift are never named in these rooms. Banned words: Azimuth, Mucro, Mater, Tympan,
  Stereographic, Sunken Sanctuary, Hermit, Stage Mistress, Coastal Amphitheater. Journal pages by printed title in “curly
  quotes”. Player text in clear novel-like English, short.
- A player who already started the room (keys half set) must find it coherent after your changes.

## File rules (three agents and the lead work in this checkout at the same time)
- Yours: your room's JS, its CSS, its modal block in `web/index.html` (small Edit replacements only, re-read the block right
  before each edit), your folder `scratch/verifications/tower_build/sNN/`, and your room's test function in
  `scripts/audit/web_smoke.py` (`test_cold_dome` | `test_burnt_chart` | `test_alignment`: update a check ONLY when you changed
  on purpose what it asserts; small Edit replacements inside your function, nothing else in that file).
- Not yours: `hub-core.js`, `tower-frame.js/.css`, `tower-dome.js`, `ambience.js`, `relic-use.js`, other rooms, `sw.js`. If you
  need something there, write the exact line and change in your report; the lead does it.
- New asset files only if you make them yourself by code (canvas) at run time; do not add files under `web/assets/`.
- Minimal, careful diffs with the Edit tool. Never rewrite a whole file. Never delete files. No git commands that change
  anything (no add/commit/stash/checkout/restore). Do not run `scripts/web/offline_list.py`.
- Scripts only under your scratch folder.

## Verify (nothing is done without evidence)
- `node --check` on your JS; `python3 scripts/audit/lint_lore_and_vocabulary.py` → 0 errors.
- Your room's existing probe (`scratch/verifications/tower_build/sNN/probe.py`) still passes (update it where you changed
  behaviour on purpose) and a new `deep_probe.py` covers what you added: real pointer, Mac and phone, reload mid-way,
  reduced motion, a half-played save from before your change, no JS errors.
- The smoke section of your room: `SMOKE_PORT=<your smoke port> python3 scripts/audit/web_smoke.py --only <key> --jobs 1`
  (keys: `s29`, `s30`, `s31`; the port variable is new today, use it so you do not collide with the lead's full run).
- Screenshots in `/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_sNN/`.
  LOOK at them. Make one contact sheet `deep_sNN/sheet_before_after.jpg` (before = today's look, after = yours; Mac and phone).

## Report (Spanish, concise; it goes to the lead, who tells the Operator)
1. Qué notó al jugarla (5 líneas como mucho) y qué momento eligió como «la marca».
2. Qué construyó: fichero:línea, qué y por qué, en una línea cada cosa. Palabras en pantalla antes → después por fase.
3. Evidencia: comandos y resultados (sonda antigua, sonda nueva, smoke de la sala, lint), rutas de las capturas clave.
4. Líneas que el lead debe tocar fuera de su carril (fichero, línea, cambio exacto).
5. Lo que no hizo o no pudo verificar, y propuestas que requieren decisión del Operador (no las construya).
