# Station 23 · The Automaton Orchestra: integration notes for the lead

Node 43 · flag `order_automaton_orchestra_completed` · modal `#modal-automaton-orchestra` · hook `window.__orchestra` · printed page 21B “The Automaton Orchestra” · glyph **U** · Fragment **IV** · object **The Lutenist’s Key**.

Solution (for the lead only, never in player text). The drum has six measures, I to VI, from the left rim to the right rim. It has six rows, one for each bell: C=0, D=1, E=2, F=3, G=4, A=5.
- **Part I:** “Put the old pins back and turn the drum”. The old song is **F A C A D E** (pins `[3,5,0,5,1,2]`). It cannot be failed, and it unlocks Part II.
- **Part II:** set the song in the mirror, **E D A C A F** (pins `[2,1,5,0,5,3]`), then “Turn the drum”.
  - Each right note, from measure I on, slides back one of the six bolts.
  - The first wrong measure jams the drum. The bolts drop back, and it counts as one miss.

## 1. index.html

- **Modal:** paste `scratch/verifications/stage_build/s23/modal.html` as is, after `#modal-whispering-gallery`.
- **CSS:** add at the end of `<head>`, after the S22 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s23-automaton-orchestra.css">
  <link rel="stylesheet" href="./hub/css/stations/s23b-orchestra-3d.css">
  ```
- **Script:** add after the S22 script.
  ```html
  <script src="./hub/js/stations/s23-automaton-orchestra.js"></script>
  ```
  - No data script is needed. If `window.STAGE_MIRROR` (`assets/js/stage-mirror-data.js`) is loaded, the room uses its `shards[3]` outline for the 3D fragment; otherwise it falls back to a hexagon.
- **Offline list:** `assets/items/item_mirror_fragment_4.svg`, `assets/items/item_lutenist_key.svg`, `assets/thumbnails/automaton_orchestra_preview.webp`.
- **Opening the room:** it registers `window.STAGE_OPENERS[43]` and `window.STAGE_CARDS[43]`. `canOpen()` requires:
  - `order_whispering_gallery_completed`;
  - `EclipseStagePause.remaining(43) == 0` (3 h after S22);
  - `EclipseSheetSeals.missing(43) == ''` (`SEALS[43]` is null today, so this is always clear).

  The admin tester always opens it.
- `JOURNAL_SHEETS['21B']` and the stage list row `[43, 23, …, '21B', …]` already exist in hub-core. The 📖 pill in the modal is `data-sheet="21B"`.
- The thumbnail shows the room unsolved: no pins on the drum, no answer.

## 2. Relics (hub-core.js)

### `SATCHEL_RELICS`, next to `mirror_fragment_3`

```js
        mirror_fragment_4: {
          id: "mirror_fragment_4",
          name: "Fragment IV of the Mirror · The Automaton Orchestra",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_4.svg",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "A shard of silvered glass with a winged horse in it, in bronze, rearing.",
          lore: "When the orchestra had played the song in the mirror, the drum turned once more by itself and a drawer opened in its end. It lay inside, beside a note sealed with ash. Four of nine."
        },
        lutenist_key: {
          id: "lutenist_key",
          name: "The Lutenist’s Key",
          category: "Clockwork",
          image: "assets/items/item_lutenist_key.svg",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "The brass winding key of the clockwork players, with a lute on its bow.",
          lore: "It lay under the lutenist’s stool, dropped long ago. Aurelia says the Order’s machines all wind from the same gear. She closed Hermes’s hand round it: keep it, we will need it higher up."
        },
```

### `RELIC_EXTRAS`

```js
        mirror_fragment_4: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A winged horse in bronze · it rang once when the last bolt slid back.",
          hermesNote: () => "Four of nine, Silvia. The mirror is almost half itself again."
        },
        lutenist_key: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A lute on its bow · the square end fits a clockwork arbor.",
          hermesNote: () => "Aurelia says every machine of the Order winds from the same gear. I keep it in the pocket with the pencils."
        }
```

### Other hub-core lists

- **Satchel flags** (the line at ~7917): add `['order_automaton_orchestra_completed', 'mirror_fragment_4']` and `['order_automaton_orchestra_completed', 'lutenist_key']`.
- **`INVENTORY_ORDER`** (~7939): append `'mirror_fragment_4', 'lutenist_key'`.
- **`WIRE_FINAL_RELIC`:** the step of the S23 debrief → `'mirror_fragment_4'`, if that map should show it.
- **`mirrorOwned`** (~8361): add `'mirror_fragment_4'` to the list, if it counts the fragments.

### How the room grants the relics

On leaving for the Wire after the win, the room opens Fragment IV and then the Key, through `window.openItemAcquiredModal`. It passes full fallback objects (same text as above), so it works before the definitions land.

### Later use (proposed)

**The Lutenist’s Key frees the jammed gear train of the Kaleidoscope Lantern in S27.**
- Its square end fits the lantern’s winding arbor. The S27 agent owns that room; please confirm with them.
- In `relic-use.js`: Use → at node 47, `lutenist_key` is spent.

## 3. Hints (they live in the JS; for review)

Ladder `s23-score`:
- title “the song in the mirror”, group `stage`;
- active once Part I is heard; solved by the flag;
- the key is `order_hint_s23-score_fails`.

I renamed it from `s23-pins` to match the Wire’s `W.hint('s23-score', 1)` in `wire-script-mirror.js` S[45] choice 2. Part I cannot be missed, so it has no ladder.

1. “Read your page “The Automaton Orchestra” once more, Silvia: the song that opens the gate is not the old song. It is its reflection. The rust rings on the drum keep the old song for you.”
2. “Read the old song from the opposite rim: start at measure VI, the right rim, and walk back to measure I. The last note struck is the first to unlock, so the note of measure VI belongs in measure I.”
3. “Let us set the first pin together. The old song ends on E, in measure VI. So the pin of measure I goes on the row of E. Then the note of measure V goes into measure II, and so on to the left rim.” (Level 3 sets only the first pin: measure I on E.)

From level 2, Aurelia adds one line in the panel. Tester reset: add `s23: 's23-'` to `HINT_PREFIX`, so that a reset forgets the ladder.

## 4. Ask Hermes (group `stage`)

```js
        {
          id: "inq-orchestra-mirror",
          title: "Why would a song be read backwards?",
          category: "Tower III",
          group: "stage",
          answer: "A pin drum is a song written in iron: each pin lifts a hammer as the drum turns past, from one rim to the other. Turn the reading round and you get the song in the mirror, the last note first. Composers loved the trick. Bach wrote a canon in which one voice plays the line forwards while another plays it from the end, and the two fit. The Order used it as a lock: the old song is on the drum for anyone to hear, and only the one who reads it from the opposite rim plays the door open. The page “The Automaton Orchestra” says which way to read; the rust rings keep the old song."
        },
        {
          id: "inq-orchestra-drawer",
          title: "What was in the drawer of the drum?",
          category: "Tower III",
          group: "stage",
          answer: "When the six bolts slid back, the drum turned once more by itself and a drawer opened in its left end. Fragment IV lay in it: a winged horse in bronze, rearing, and nothing in this tower looks like it. Beside it, a note in the same slanted hand as at the gate, sealed with a circle of ash cut by a line: “You were never only the seeker.” The key with a lute on its bow lay under the lutenist’s stool. Aurelia says the Order’s machines all wind from the same gear, so it goes up the stair with us."
        },
```

- `INQUIRY_REQUIREMENTS`: `'inq-orchestra-mirror': 'gallery'` (it opens with the room, like `inq-gallery-pins` opens with `camera`) and `'inq-orchestra-drawer': 'orchestra'`.
- New entry in the requirements map: `orchestra: { key: 'order_automaton_orchestra_completed', label: 'Station 23' }`.
- Relevance tags (~12297): add both ids to the last `else` list.

## 5. Notebook

### `field-journal.js` `PAGES.s23`

```js
        s23: {
          note: 'Tower III, the Automaton Orchestra. Three clockwork players on a little stage, a drum with every pin pulled out, and six bolts on the door. Silvia read the old song from the opposite rim.',
          quote: 'Played the right way round, a song only remembers. Played from the end, it opens.',
          earned: ['Fragment IV of the mirror', 'The Lutenist’s Key', 'A second note sealed with ash'], sketch: T + 'automaton_orchestra_preview.webp'
        }
```

### `previously.js` `s23`

```js
        s23: 'In the music room above the gallery, Silvia put the old pins back in their rust rings, heard the song the drum remembered, and played it from the last note to the first. The door opened, and a drawer in the drum gave up the fourth piece of the mirror and a second note sealed with ash.'
```

## 6. Sound

### `ambience.js` `BEDS`

No wind, rumble, crackle or drips: the room plays its own bells, and the orchestra at the end.

```js
        'modal-automaton-orchestra': { name: 'music room', drone: [0.05, 87.31, 130.81], music: 'stage' },
```

### `game-radio.js`

- `STAGE`: add `'modal-automaton-orchestra': 1`.
- `OPEN`:
  ```js
          'modal-automaton-orchestra': ['Three players, and not one pin in their drum. Read me the old song, Silvia, and I will be your hands.']
  ```
- Misses: the shared `MISS.stage` lines work as they are (after fails 1/3/5).
  - Room-specific alternatives, if you want them:
    - after 1: “The drum caught. It only plays what it is given; give it the song from the other end.”
    - after 3: “Look at the rust rings again. The last of them is where the new song begins.”
    - after 5: “Shall we set the first pin together? Ask me for a note, and I will show you.”
- Idle: the shared `IDLE.stage` lines fit.

## 7. Field Wire beats (facts for the lead’s single voice)

### Before

- The stair from the little door of the gallery goes up to a door with a lute carved on it, as S[45] already has.
- At the top: a music room with a little stage, red velvet and a valance.
- Three clockwork players in pearwood and brass:
  - a lutenist, left;
  - a flautist, middle;
  - a woman at the dulcimer, right, on a stool with a cushion.
- Under the front of the stage: a bronze drum, as long as a cart, over a row of six bells (C D E F G A).
- At the back of the stage: an oak door with six brass bolts.

### Reconcile with S[46]

- S[46] says “a long room under the stage”. The room as built is the music room itself, with the drum under the boards of the stage.
- Please change S[46] to “a music room, and under its little stage a great bronze drum…”, or keep it vague.
- The room says **flute**, aligned with your Wire. The 3D instrument is a straight wooden flute.

### In the room

1. Hermes finds the drum empty: the raiders pulled out every pin. He finds them in a sack by the back door, as in S[47].
2. Rust rings on the bronze mark where the old song stood.
3. Silvia has him put the old pins back and turn the drum: F A C A D E, the old song. The door does not move.
4. She reads it from the opposite rim and moves the pins: E D A C A F.
5. The six bolts slide back one by one as the notes ring true. A wrong measure jams the drum, and the bolts fall back.

### End

1. The players lift their heads and play the song in the mirror: the lute alone, then the flute, the dulcimer under both.
2. The door swings open on a stair going up into the dark: the way on.
3. The drum turns once more by itself, and a drawer opens in its left end.
4. In the drawer:
   - Fragment IV: a winged horse in bronze, rearing;
   - Pope-E’s note 2, “You were never only the seeker.”, sealed with a circle of ash cut by a line.
5. The Lutenist’s Key lay under the lutenist’s stool. This is consistent with S[47]’s “The lutenist must have dropped it in 1971”; S[47] lists it after the drawer, so please make clear that it was under the stool, not in the drawer.

### Aurelia’s trace

- She hums the tune before the room (S[45]).
- From hint level 2 the panel shows her line «a mirror gives the song back, but it begins where the song ended», which echoes S[45] choice 2 (‘He played backwards to make me laugh. The last note first.’).
- `EclipseNotebook.clue('note2')` fires on the win in the room. Your S[47] choice 1 also fires it; the call is idempotent.

### Mirror Speaker reflection

The room shows the shared `EclipseMirrorSpeaker.render(43)` line. For the Wire, a reflection seen in the brass of the last bell as it stills:

> «Played the right way round, a song only remembers. Played from the end, it opens.» — signed with her horizontal line.

She is never seen. The line names no place and avoids the words theatre and ballet.

### Telemetry line

```
✦ THE DOOR OF THE ORCHESTRA OPENED · THE SONG PLAYED FROM ITS LAST NOTE · FRAGMENT IV SET · 4 / 9 ✦
```

## 8. Tester and smoke

### Tester (`STAGE_TESTER_ROOMS`, the `s23` row)

```js
          { id: 's23', station: 23, node: 43, label: 'The Automaton Orchestra', flag: 'order_automaton_orchestra_completed',
            complete: [['order_orchestra_heard', 'true'], ['order_orchestra_pins', '[2,1,5,0,5,3]']],
            keys: ['order_orchestra_heard', 'order_orchestra_pins', 'order_orchestra_howto', 'order_orchestra_cine_intro', 'order_glyph_u'] },
```

Leave `order_glyph_u` out of `keys` if the glyph module owns its own reset.

### Room keys

| Key | Meaning |
|---|---|
| `order_orchestra_heard` | Part I is done |
| `order_orchestra_pins` | JSON array of 6 row indices |
| `order_orchestra_howto` | `'seen'` |
| `order_orchestra_cine_intro` | `'seen'` |
| `order_hint_s23-score_fails` | the miss count |

### Smoke

`scratch/verifications/stage_build/s23/smoke_section.py` holds `test_automaton_orchestra(browser)`, section “31.”:
- It uses web_smoke’s `new_page`, `check`, `BASE`, `DESERT_BASE`, `DESERT_DONE`, `ORACLE_SEED_EXTRA` and `WIRE_PASSED`, plus `json` and `time`.
- Its seed already sets `order_orchestra_cine_intro` / `order_orchestra_howto`. Add both keys to `new_page`’s default `cine_seen` as well.
- It filters the thumbnail 404 out of the console errors only until the asset is on the served list.
- Run alone on the harness: `python3 scratch/verifications/stage_build/s23/run_smoke_section.py` (port 8843).

## 9. New lore for the Operator’s approval

- The music room at the top of the stair: a little stage, red velvet, three clockwork players in pearwood and brass (lute, flute, dulcimer).
- The bronze pin drum under the stage with six bells (C D E F G A), and the door with six brass bolts that a wrong note drops back.
- The raiders pulled every pin out and left them in a sack by the back door. This is already in the Wire. Rust rings keep the old song.
- The old song F A C A D E; the door opens only to its reflection E D A C A F.
- The drawer in the drum’s left end: Fragment IV, a winged horse in bronze, rearing.
- The Lutenist’s Key, with a lute on its bow, under the lutenist’s stool. Aurelia says the Order’s machines all wind from the same gear. It frees the lantern’s gear train in S27.
- Hermes’s opening line: “I will put the old pins back and turn the drum when you say.”
- The closing subtitles of the three shots, and the reward lines “In the drawer of the drum” / “Beside it, in a slanted hand”.
- The proposed Mirror Speaker reflection and the notebook quote: «Played the right way round, a song only remembers. Played from the end, it opens.»
- The Ask Hermes mention of Bach’s canon that plays against itself backwards (the Crab Canon of the Musical Offering, a real fact).

## 10. Open questions and risks

- **S[46] wording:** “a long room under the stage” versus the built music room (see §7).
- **S[47] wording:** the key is listed after the drawer; it was under the stool.
- **The key’s later use in S27** must be agreed with the S27 agent. Their notes may already name another object for the gear train.
- **Glyph:** `EclipseGlyphCard.grant('U','s23')` is called when the reward opens. The probe saw `order_glyph_u=s23`; it is guarded if the module is absent.
- **Item SVG:** `item_lutenist_key.svg` draws a brass butterfly-bow key. The lute on its bow is only suggested (a small lute shape is not drawn yet). The Operator may want a finer drawing.
- **Load:** the 3D room ran at 50–60 fps with 1 draw-call batch on the Mac probe, while seven agents shared the machine. It has not been tested on a real iPhone.
- **Reduced motion:** the films are skipped and the reward opens directly. It was probed with `S23_CALM=1` before the last text edits, not after.

## 11. The signature gesture: THE CRANK (A-61, block 3)

- **What it is.** A brass handwheel at the drum (built in the room's JS, `W.crank`). She drags it round in a circle: the drum turns 1:1 with her hand, one turn for one measure, and each pin plucks the comb as it comes down the front, so the tune plays at the speed of her hand. A ratchet holds it forward only before the win (backward the drum would play the answer). Let go: a short flywheel tail, then the wheel falls into its notch (never across a pin, so no note rings by itself). Left alone 3.2 s in mid-song, the drum rolls back to the left rim (not a miss).
- **Which song the crank plays.** Not heard yet, or every pin in its rust ring: the old song (never a miss). At least one pin moved: her song, judged note by note exactly like the button (bolt per right note; a wrong note catches the drum, kicks the crank out of her hand, one miss in `order_hint_s23-score_fails`).
- **After the win** the pawl is lifted: clockwise plays the song in the mirror, the other way gives the old song back.
- **Where it stands.** Beside the drum's right end when the stage is wider than 0.8 (Hermes moved a step behind it); on a tall phone in front of the drum, low and right, placed from the camera so it is whole on any tall screen (`layCrank`).
- **Taught by** a ghost hand that goes once round the wheel plus an arrow of light that stays until her first note by hand; key `order_orchestra_gesture_seen` = `seen`. A tap on the wheel shows the hand again. Reduced motion: no ghost hand, still arrow, no flywheel tail.
- **Second ways kept.** Both panel buttons, the grid and the keyboard as before. New: the wheel is a focusable button (`#orchestra-crank`); Enter / Space / → turn it one measure (← too, once won).
- **Hook.** `__orchestra.crank()` → `{ x, y, r, size, gripX, gripY, pos, held, free, seen, hint, teach, tall, hand, mode, toy }` (client px), null while the film or the How to play is up.
- **Tester reset:** add `order_orchestra_gesture_seen` to the `s23` keys.
- **Smoke:** `smoke_gesture.py` → `test_orchestra_gesture(browser)`; alone: `python3 scratch/verifications/stage_build/s23/run_smoke_gesture.py` (port 8904). `run_smoke_section.py` now serves `[]` (the room is in index.html; patched in twice, its script ran twice and every miss counted double).
- **Also changed in the room:** recorded sounds through `StageFrame.sound` with the synth as fallback (bells, `pin_click`, `clockwork_wind`, `clockwork_run`, `lute_*`, `musicbox_*` in the toy); the calm notice sits over the stage boards on wide screens (it covered the drum); on phones Hermes's radio line goes to the top and the status keeps to the left; the camera never comes nearer than on a laptop on very wide stages (a landscape phone used to cut the drum).
