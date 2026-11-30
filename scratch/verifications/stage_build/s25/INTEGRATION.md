# Station 25 · The Shadow Theatre: integration notes for the lead

Node 45 · flag `order_shadow_theatre_completed` · modal `#modal-shadow-theatre` · hook `window.__shadow` · printed game page 23A “The Shadow Theatre” (seal `77d1d1fa`, already in `sheet-seals.js`) · story face 23B “The Disc and the Vow” · glyph **L** · Fragment **VI** · relic **The Twin Disc** (`twin_disc`).

Solution (for the lead only, never in player text):

**Part I** (the page). The stage is set when all of these hold:
- the lamps hang on hooks **II, IV and VI** (`h = 1, 3, 5`), and all three are lit;
- every figure stands upright;
- the **tower stands on mark IV** (the middle);
- the **moon** stands anywhere left of the middle (notches 1–6);
- the **stranger** stands anywhere right of it (notches 8–13).

The room checks this by itself after every move (the linen comes down), and also when she presses “Ring for the linen”.

**Part II** (web only). The moon's shadow lands on the tower's only when the moon stands halfway between the burning flame and the tower. Marks are counted 1–13 by half-steps; the marks I–VII are the odd notches.

| Scene | Flame (only one) | Tower | Stranger | Moon (notch, winch) | Letters |
|---|---|---|---|---|---|
| I · The Tower Alone | hook I | mark IV (7) | wings | 4 (between II and III), all the way up | **A L** above the crown |
| II · The Stranger | hook VII | mark III (5) | notch 6, beside the tower toward the flame | 9 (mark V), halfway | **W A** in the windows |
| III · The Vow | hook IV | mark VI (11) | wings | 9 (mark V), all the way down | **Y S** in the door |

**Part III.** The word is **ALWAYS**. Case and spaces are ignored.

## 1. index.html

- **Modal:** paste `scratch/verifications/stage_build/s25/modal.html` as is, next to `#modal-fly-tower`.
- **CSS:** add at the end of `<head>`, after the S24 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s25-shadow-theatre.css">
  <link rel="stylesheet" href="./hub/css/stations/s25b-shadow-3d.css">
  ```
- **Script:** add after the S24 script. No data script is needed. The room reads `window.STAGE_MIRROR` from `assets/js/stage-mirror-data.js` for the outline of shard VI.
  ```html
  <script src="./hub/js/stations/s25-shadow-theatre.js"></script>
  ```
- **Offline list:**
  - `assets/items/item_mirror_fragment_6.svg`
  - `assets/items/item_twin_disc.svg`
  - `assets/thumbnails/shadow_theatre_preview.webp`
- **Opening the room:** it registers `window.STAGE_OPENERS[45]` and `window.STAGE_CARDS[45]`. `canOpen()` requires all three of:
  - `order_fly_tower_completed`
  - `EclipseStagePause.remaining(45) == 0`
  - `EclipseSheetSeals.missing(45) == ''`

  The admin tester always opens it. A locked door explains why with `showDesertToast`: the Fly Tower first, the pause (`opensIn`), or the seal (`EclipseSheetSeals.page(45)`).
- **hub-core `JOURNAL_SHEETS`:** needs `'23A'`, so that the 📖 pill opens “The Shadow Theatre”. The modal's pill is `data-sheet="23A"`. The room never links 23B directly; it is named in the header and in the hint.

## 2. Relics (hub-core.js)

`SATCHEL_RELICS`, next to `mirror_fragment_5`:
```js
        mirror_fragment_6: {
          id: "mirror_fragment_6",
          name: "Fragment VI of the Mirror · The Shadow Theatre",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_6.svg",
          origin: "The Shadow Theatre · Tower III · Station 25",
          summary: "A long shard of silvered glass with a fountain in it, and snow on its rim.",
          lore: "It lay in the prompter's box on a fold of old linen, under a bronze disc that turned only when the shadows of the play had spoken their word. Six of nine."
        },
        twin_disc: {
          id: "twin_disc",
          name: "The Twin Disc",
          category: "Relic",
          image: "assets/items/item_twin_disc.svg",
          origin: "The prompter's box of the Shadow Theatre · Tower III · Station 25",
          summary: "A disc of bronze with twenty-four spokes and three small openings. On its back, scratched small: “A. · Autumn 1970”.",
          lore: "Hermes engraved the first disc by hand for Aurelia in 1970. She cast this one in bronze, its twin, and pierced it where the lamps of the little theatre burn. She never told him."
        },
```
`RELIC_EXTRAS`:
```js
        mirror_fragment_6: {
          filterGroup: 'relic',
          nodeId: 45,
          inscription: "A fountain with snow on its rim · it was waiting under the disc of the prompter's box.",
          hermesNote: () => "Six of nine, Silvia. Two thirds of a mirror, and it is starting to look like somewhere."
        },
        twin_disc: {
          filterGroup: 'relic',
          nodeId: 45,
          inscription: "“A. · Autumn 1970” · twenty-four spokes, three openings.",
          hermesNote: () => "I engraved one disc in my life, and I gave it away. I did not know it had a sister."
        },
```
- **Derived-flag list:** add `['order_shadow_theatre_completed', 'mirror_fragment_6']` and `['order_shadow_theatre_completed', 'twin_disc']`. The room does not call `addRelicToInventory`. It shows both relics through `openItemAcquiredModal` (Fragment VI, then the disc) on the way to the Wire, and falls back to its own definition objects while hub-core lacks them.
- **Satchel list** and **`mirrorOwned`:** add `'mirror_fragment_6'`. Add `'twin_disc'` to the satchel list.
- **`WIRE_FINAL_RELIC`:** `56: 'mirror_fragment_6'` is already there. The reward-room entry `5` already lists both relics.
- **Later use of the Twin Disc (approved design):** a **dial in the Alignment** of the three Towers, in the Vault. Its three openings are the three Towers. Turned on its twenty-four spokes until the three openings sit over the three marks of the Alignment, it lets the light through at once. In RelicUse terms:
  - `RU.ask({ want: 'twin_disc', ... })` when the Alignment frame needs its dial;
  - then `RU.spend('twin_disc', { tag: 'The dial of the Alignment', lore: 'Her disc turned for the last time, and the three openings found the three towers.' })`.

## 3. Hints (in s25-shadow-theatre.js; for review)

**`s25-set`**, title "how the stage was set", anchored to `#shadow-set-feedback`.

A fail counts each time she presses “Ring for the linen” before the stage is right.

1. Open the page “The Shadow Theatre”, Silvia. The engraving shows the stage as it was before the raiders came: where each lamp hangs on the rail, and where each brass figure stands.
2. The rail has seven hooks. On the page the lamps hang neither at the ends nor side by side, and all three flames burn. The moon stands on the left, the stranger on the right, and the tower in the very middle of the stage.
3. If you want to be sure of the hooks, try the page itself. In a dark room, hold the sheet up against a lamp, with the disc of “The Disc and the Vow” facing you: each small opening in the disc falls where a flame burns. Count along the rail to the hooks under them.

Hint 3 explains the gesture only. The web never shows what the page reveals against the light.

**`s25-play`**, title "the play in three scenes", anchored to `#shadow-play-feedback`, active once the stage is set.

A fail counts each time she rings the prompter's bell before a scene is set.

1. Read each line of the scene and set it before you touch the moon. Put out the lamps the scene does not want: two flames make two shadows of everything, and the linen gets crowded.
2. The moon stands close to the lamps, so its shadow is big and moves fast: one notch of the moon moves its shadow more than two notches of the tower. Watch the shadows on the linen, not the figures, and use the winch to raise or lower it.
3. The shadows meet when the moon stands exactly halfway between the burning flame and the tower. Count both on the marks (the hooks sit over the marks: hook I over mark I, hook VII over mark VII), take the middle, and wind the moon to the height the line asks for.

**`s25-word`**, title "the word of the play", anchored to `#shadow-word-feedback`, active after the third scene.

1. Read the letters in the order of the play: two from the first scene, two from the second, two from the third.
2. Six letters, and one word. Hermes once engraved it in a promise to Aurelia.
3. Put the pairs one after another, without a space, and say them as one word.

Aurelia's panel line at level ≥ 2:
- Part I: "✦ Aurelia: the rail has seven hooks, and the page counts them for you."
- Part II: "✦ Aurelia: halfway between the flame and the tower. The moon is twice as far from the linen."
- Part III: "✦ Aurelia: you were always… I know the rest by heart."

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `stage`)

```js
        {
          id: "inq-shadow-lamps",
          title: "Why does the moon's shadow run so fast?",
          category: "Tower III",
          group: "stage",
          answer: "A shadow grows with the distance between the figure and the screen, measured against the lamp. Our tower stands close to the linen, so its shadow is only a little bigger than the tower. The moon stands back by the lamps, at two fifths of the way, so its shadow is two and a half times its size, and every step it takes is two and a half steps on the linen. The old shadow-masters of Venice used that to make a small moon swallow a whole castle. Put out all the lamps but one, or every figure throws as many shadows as there are flames."
        },
        {
          id: "inq-twin-disc",
          title: "What is the disc from the prompter's box?",
          category: "Tower III",
          group: "stage",
          answer: "In the autumn of 1970 I engraved a brass disc by hand for Aurelia: twenty-four stars, and a promise. The disc in the prompter's box is its twin, cast in bronze, with three small openings where the lamps of that little theatre burn, and “A. · Autumn 1970” scratched on its back. She made it herself, the same autumn, and never told me. It turned once when you said the word of the play. She has not put it down since."
        },
```
- **Requirements:**
  - `'inq-shadow-lamps': 'flytower'`: the question is there on the way into Station 25.
  - `'inq-twin-disc': 'shadow'`: add `shadow: { key: 'order_shadow_theatre_completed', label: 'Station 25' }` to the requirement keys.
- **Current stage tags:** hub-core already concatenates `window.STAGE_INQ_TAGS.s25`. Either add `'inq-shadow-lamps'` to the S25 line (line ~12498), or define `window.STAGE_INQ_TAGS = Object.assign(window.STAGE_INQ_TAGS || {}, { s25: ['inq-shadow-lamps'] })`. Add `'inq-twin-disc'` to the S26 line.

## 5. Notebook

`field-journal.js` → `PAGES.s25`:
```js
        s25: {
          note: 'Tower III, the Shadow Theatre. Three lamps on a rail, a linen screen, and brass figures the Ashes had thrown down. Silvia set the stage from the old engraving, and then she played the play in the prompter’s book, scene by scene, until a moon of brass sat its shadow on a tower and the linen wrote with light. ALWAYS. Aurelia did not say a word until the disc turned.',
          quote: 'A shadow is only light that has been refused. Refuse it carefully and it will write for you.',
          earned: ['Fragment VI of the mirror', 'The Twin Disc · “A. · Autumn 1970”', 'Aurelia’s second letter'], sketch: T + 'shadow_theatre_preview.webp'
        }
```
`previously.js` → `s25`:
```js
        s25: 'In the little shadow theatre of Tower III, Silvia hung the lamps and stood the brass figures where the old engraving drew them, then played “The Vow” until the shadows spelled one word, ALWAYS. The prompter’s box gave up the sixth piece of the mirror, and a bronze twin of the disc Hermes once engraved.'
```

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle noise layers):
```js
        'modal-shadow-theatre': { name: 'shadow theatre', drone: [0.04, 55, 82.4], drips: [0.03, 0.1], music: 'stage' },
```
The room also sets `EclipseAmbience.intensity()`: 0.35 while she plays, and 0.6 once the vow is spoken.

The room's own cues go through `EclipseAmbience.sfx`:

| When | Cue |
|---|---|
| a lamp is lit | `flame` |
| a lamp is put out | `drop` |
| a lamp moves along the rail | `click` |
| a figure moves along its groove | `tick` (pitch rises with the notch) |
| the moon's winch turns | `tick` (pitch rises with the height) |
| a figure is stood up | `stone` |
| a move is blocked | `thud` |
| she rings for the linen or the prompter's bell | `bell` |
| the linen comes down | `paper` + `whoosh` + `reveal` |
| a scene burns in | `bell` + `reveal` |
| a wrong word | `wrong` |
| the vow is spoken | `stone` + `win` |
| the reward | `shimmer` |

If `reveal`, `win` or `shimmer` is missing it falls back to `sfx.playCelestialChime`; the other cues are simply skipped. The whole path works with the sound off: everything is also shown, either in the panel or as letters on the linen.

`game-radio.js`: add `'modal-shadow-theatre': 1` to `STAGE`, and to `OPEN`:
```js
        'modal-shadow-theatre': ['A little theatre, Silvia, and it smells of lamp oil and dust. I am your stagehand tonight. Tell me where things go.',
                                 'Aurelia has sat down on the first bench. She says she will just watch. She is not just watching.']
```
Room-specific lines, if the lead wants them:
- after fail 1: "The engraving is older than both of us. It is patient. Look again."
- after fail 3: "One flame at a time, Silvia. Too many lamps and the shadows argue."
- after fail 5: "Aurelia is whispering at the stage. I think she is counting hooks."
- silence: "I am holding the moon on its rod. My arm is fine. Mostly."

## 7. Field Wire beats (node 45, steps 53–56)

**On the way in.** The third stair of Tower III ends at a small door with a curtain behind it. Behind the curtain is a little theatre: a few benches with red cushions, two fluted columns, a linen screen rolled up under the arch, and an iron rail with three Venetian oil lamps, cold. The Ashes went through here: the three brass figures lie on the boards. They are a crescent moon with a face, a tower with battlements, and a masked stranger on stilts with a plumed hat and a cape.

**In the room.**
- Aurelia stops by the first bench and looks at the stage for a long time.
- Silvia sets the stage from the page, and the linen comes down by itself.
- Aurelia finds the prompter's book in the prompter's box: a play in three scenes called “The Vow”. Each scene, set right, puts the crescent's shadow on the tower's, and two letters burn there: A L, then W A, then Y S. Aurelia says, without looking at Hermes, that she has seen this play before.
- Silvia says ALWAYS. The bronze disc set in the hood of the prompter's box turns once and the hood lifts. Inside, on old linen, lies Fragment VI: a fountain, with snow on its rim.
- The disc comes free in Aurelia's hand. On its back, scratched small: “A. · Autumn 1970”. It is the twin of the disc Hermes engraved for her, cast by her in bronze. She never told him.

**At the end.** They hold Fragment VI and the Twin Disc. Aurelia's Letter II unlocks in the Chronicles; `aurelia-letters.js` room 5 is already wired to the completed flag. The room calls `EclipseAureliaLetters.render()`.

**The Mirror Speaker's reflection.** `EclipseMirrorSpeaker.render(45, el)` is called in the panel. Its line is the lead's. A proposal in her voice, without "theatre" or "ballet": "Light keeps what it is shown. You showed it a promise."

**Trace.** The trace is Aurelia's, not Pope-E's: the Twin Disc itself, with “A. · Autumn 1970”, found under the disc in the prompter's box.

**Telemetry:** «THE LINEN CAME DOWN · ALWAYS SPOKEN · FRAGMENT VI SET · 6 / 9»

## 8. Tester and smoke

- **Tester entry** (line ~1117, `keys: []`): `keys: ['order_shadow_theatre_set', 'order_shadow_theatre_scenes']`.
  - Marking the room played sets `order_shadow_theatre_completed = 'true'`; `order_shadow_theatre_set = 'true'` and `order_shadow_theatre_scenes = '3'` are optional.
  - Clearing the room removes all of these, plus `order_shadow_theatre_stage` (the saved stage, JSON), `order_shadow_theatre_howto` and `order_shadow_theatre_cine_intro`.
- **Hint counters:** `order_hint_s25-set_fails`, `order_hint_s25-play_fails` and `order_hint_s25-word_fails` belong to the hint engine.
- **Smoke:** `smoke_section.py` (`test_shadow_theatre`).
  - It seeds `order_sheet_seal_45` as turned. Once the pause is wired, the journal needs no `s24` entry, or one older than the pause.
  - It filters a 404 for `shadow_theatre_preview.webp` only while the thumbnail is not yet in the offline list. The thumbnail now exists in `web/assets/thumbnails/`, so the filter can go.
  - The test hook is `window.__shadow`:
    - `state()`, `world()`, `scene()`
    - `select`, `moveBy`, `moveTo`, `level`, `light`, `raise`, `act`, `ring`, `prompt`, `speak`
    - `view('back'|'front')`, `posOf`, `shadowOf`, `screenOf`
    - `cine()`, `skipCine()`, `showReward()`, `rewardOpen()`, `frames(n)`, `settle()`, `solution()`

## 9. New lore for the Operator's approval

- The theatre:
  - a little hall with three rows of benches and red cushions, two fluted columns, red velvet drapes and a linen screen on a roller;
  - three Venetian oil lamps on an iron rail of seven hooks, and two grooves in the boards with marks I–VII;
  - the moon is wound up and down on a winch in five turns.
- **The play “The Vow”, in three scenes** (“The Tower Alone”, “The Stranger”, “The Vow”), written in a prompter's book that Aurelia finds in the prompter's box. The letters A L / W A / Y S burn on the linen when the crescent's shadow sits on the tower's crown, windows and door.
- **The Twin Disc:**
  - Aurelia cast it in bronze in the autumn of 1970, as a twin of the disc Hermes engraved (A-10);
  - it has three openings where the lamps burn;
  - its back reads “A. · Autumn 1970”;
  - it sat in the hood of the prompter's box and turned once at the word, opening the box;
  - she never told Hermes.
- **Lines:**
  - Aurelia "has sat in this hall before" and "has seen this play before".
  - Hermes: "It is the twin of the one I engraved for her. She cast it in bronze, and she never told me."
  - The revisit line: Aurelia asks him to light the lamps once more, one at a time.
- The drawing in Fragment VI as staged here: a two-basin fountain with snow on both rims and falling snow. It is provisional per BRIEF §4 (VI).
- The two Ask Hermes answers, the notebook page and quote, the radio lines and the proposed Mirror Speaker line above.

## 10. Open questions and risks

- **The page viewer may give away the trick.** The 📖 pill and the journal viewer show the scan of 23A, and the room never shows 23B lit from behind. If the lead's page viewer or thumbnails ever show a back-lit composite of 23A over 23B, the hold-to-the-light gesture is spoiled. Keep the scans as printed.
- **Part I does not depend on the gesture.** It accepts the lamps on II, IV and VI, which the engraving shows directly. The gesture with 23B is a confirmation, as approved.
- **The moon's height.** The printed engraving does not fix it, so Part I accepts any height and any notch left of the middle. The stranger likewise accepts any notch right of it.
- **Letter II text.** `aurelia-letters.js` room 5 mentions "twenty-four stars into brass". That is consistent with the Twin Disc having twenty-four spokes. Check that the letter does not contradict "she never told him".
- **Thumbnail.** I made `web/assets/thumbnails/shadow_theatre_preview.webp` from a probe screenshot. Replace it if the lead has a house style for thumbnails.
- **Performance.** The linen is a 1024×627 canvas texture, redrawn at about 30 fps (20 on `lowPower`) only while a lamp burns and the linen is down. The rest of the scene is ordinary meshes plus the fx kit.

## 11. The gesture of the room: carry the flame (A-61, block 3)

Inside the scene her pointer is a lit taper (on glass, a flame under her finger while she presses). Held to a wick for 0.62 s it lights the lamp; a press that does not move on a burning lamp pinches it out; its own light throws a faint shadow of every standing figure: forward on the boards and on the linen while it burns in the plane of the lamps, on the back wall when she carries it low and forward. The letters still come from the lamps alone (`closeness()` reads the stage, never the taper).

- **Files:** only `web/hub/js/stations/s25-shadow-theatre.js` and `web/hub/css/stations/s25b-shadow-3d.css`. The flame, the ring, the ghost and the wisp of smoke are built by the JS inside `#shadow3d-stage`; the line of the How to play is appended to its second page by the JS.
- **Key:** `order_shadow_theatre_gesture_seen` (`'seen'` once she has lit a lamp with the taper). Add it to the tester's list of keys to clear.
- **Hook (added, nothing removed):** `__shadow.taper()` and `__shadow.wickOf(i)` (client pixels of a wick as the pointer must find it now: on the rail, or through the linen).
- **Sounds:** `lamp_light`, `candle_snuff`, `brass_figure_set` (a figure stood up, and softly when she lets go of one), `linen_roll`, `prompter_bell` (the two bells, and a scene burning in), each with the room's synth cue behind it.
- **Smoke:** `smoke_gesture.py` → `test_shadow_theatre_gesture(browser)`; `python3 scratch/verifications/stage_build/s25/run_smoke_gesture.py`. `run_smoke_section.py` now serves `web/` as it is (`H.serve(PORT, [])`): with the modal put in a second time its reward check looked in the wrong copy.
- **Probes:** `probe_gesture.py OUT mac|phone|calm` (real mouse, real touch, reduced motion), `probe_keys.py OUT` (the room finished by the keyboard alone; a slow machine), `probe_fps.py OUT`.
