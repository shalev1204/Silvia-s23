# Station 26 · The Hall of Mirrors: integration notes for the lead

Node 46 · flag `order_hall_of_mirrors_completed` · modal `#modal-hall-of-mirrors` · hook `window.__mirrors` · printed game page 24A “The Hall of Mirrors” (story face 24B “The Doctrine of the Mirror Speaker”) · glyph **H** · Fragment **VII** · object: **the golden feather's twin** (A-56 (3)).

Solution (for the lead only, never in player text). The hall is 12 bays by 5. The gate is west of bay (0,2) and the chamber door is east of bay (11,3). The silver axis runs between columns 5 and 6. Exactly 20 paces:

**E, E, N, N, E, E, E, S, E · E · E, N, E, E, E, S, S, E, S, E**

The bays are: gate (-1,2) → (0,2) (1,2) (1,1) (1,0) (2,0) (3,0) (4,0) (4,1) (5,1) **(6,1) axis** (7,1) (7,0) (8,0) (9,0) (10,0) (10,1) (10,2) (11,2) (11,3) → chamber (12,3).

The east half is the west half folded over the axis, except for the last bay. The fold leads to the bright door at (12,2), which is a pane in a door frame. The true door is one bay lower. That is the compass hint, and the black glass at (10,3) is the lie next to it.

## 1. index.html

- **Modal:** paste `scratch/verifications/stage_build/s26/modal.html` as is, after the S25 modal (or after `#modal-fly-tower` if S25 is not in yet).
- **CSS**, at the end of `<head>`, after the S24/S25 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s26-hall-of-mirrors.css">
  <link rel="stylesheet" href="./hub/css/stations/s26b-mirrors-3d.css">
  ```
- **Script**, after the S25 script. No data script is needed. It reads `window.STAGE_MIRROR` (Fragment VII drawing from `shards[6]`), `EclipsePaint`, `EclipseScenery`, `EclipseFX`, `EclipseReward`, `EclipseHints`, `RelicUse`, `EclipseGlyphCard` and `EclipseNotebook`. All of them are optional at run time.
  ```html
  <script src="./hub/js/stations/s26-hall-of-mirrors.js"></script>
  ```
- **Offline list:** add these new files.
  - `assets/items/item_mirror_fragment_7.svg`
  - `assets/items/item_feather_twin.svg`
  - `assets/thumbnails/hall_of_mirrors_preview.webp` (800×500, 44 KB)
- **Opening:** the room registers `window.STAGE_OPENERS[46]` and `window.STAGE_CARDS[46]`. `canOpen()` needs three things: `order_shadow_theatre_completed === 'true'`, `EclipseStagePause.remaining(46) == 0` and `EclipseSheetSeals.missing(46) == ''`. The admin tester always opens it.
- **hub-core `JOURNAL_SHEETS`:** there is no `'24A'` entry yet; the 📖 pill of the modal is `data-sheet="24A"`. Add:
  ```js
  '24A': { title: 'The Hall of Mirrors', note: 'A maze where you see everyone, and nobody is where you see them.', path: 'stage', node: 46, nodeLabel: 'Station 26 · The Hall of Mirrors' },
  ```

## 2. Relics (hub-core.js)

When the room is won it calls `window.addRelicToInventory('mirror_fragment_7')` and `window.addRelicToInventory('feather_twin')`. On "to the Field Wire" it shows both cards through `openItemAcquiredModal`, passing full objects as a fallback until `SATCHEL_RELICS` has them.

`SATCHEL_RELICS`:
```js
        mirror_fragment_7: {
          id: "mirror_fragment_7",
          name: "Fragment VII of the Mirror · The Hall of Mirrors",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_7.svg",
          origin: "The Hall of Mirrors · Tower III · Station 26",
          summary: "A shard of silvered glass with a roof of green copper in it, under snow.",
          lore: "It stood on a stone pedestal in the inner chamber, twenty paces from the West gate, in front of a mirror that had nobody in it. Seven of nine."
        },
        feather_twin: {
          id: "feather_twin",
          name: "The Twin of the Golden Feather",
          category: "Relic",
          image: "assets/items/item_feather_twin.svg",
          origin: "The threshold of the inner chamber · Station 26",
          summary: "A golden feather, the twin of the one in the satchel since the first day.",
          lore: "It lay across the threshold of the chamber, where the man in the glass had walked ahead of Hermes without ever turning round."
        },
```
`RELIC_EXTRAS`:
```js
        mirror_fragment_7: {
          filterGroup: 'relic',
          nodeId: 46,
          inscription: "A green copper roof under snow · it waited twenty paces from the gate.",
          hermesNote: () => "Seven of nine, Silvia. Only two more pieces, and the mirror of Tower III will be whole."
        },
        feather_twin: {
          filterGroup: 'relic',
          nodeId: 46,
          inscription: "Gold, light as breath · laid across a threshold, the quill towards the chamber.",
          hermesNote: () => "Lay it beside your own feather: they are one pair. Somebody wanted us to have both."
        },
```
- **Derived-flag list** (line ~8065): `['order_hall_of_mirrors_completed', 'mirror_fragment_7'], ['order_hall_of_mirrors_completed', 'feather_twin']`.
- **Satchel list** (line ~8087): add `'mirror_fragment_7', 'feather_twin'`.
- **`mirrorOwned`** (line ~8557): add `'mirror_fragment_7'`.
- **`WIRE_FINAL_RELIC`** already maps `60: 'mirror_fragment_7'`, which matches `STAGE_WIRE_ROOMS` (start 57).
- **Book of rewards** (line ~9124 pattern): if there is a row for VII, use relics `['mirror_fragment_7', 'feather_twin']`.
- **Later use (proposal):** the feather's twin is **the quill for the Book of Seekers** in the Vault. Silvia signs with the pair: `RU.ask({ want: 'feather_twin', ... })`, then `RU.spend('feather_twin', { tag: 'The Book of Seekers is signed', lore: '...' })`. Her own `gilded_feather` stays.

## 3. Hints (in s26-hall-of-mirrors.js; for review)

**`s26-west`**, "the west half of the hall", anchored to `#mirrors-west-feedback`, solved once the axis is reached. A fail is a bump into glass (or an alcove, the false door or the black glass), or 20 paces spent.
1. Every pane of glass gives Hermes back a second Hermes, and a second candle. Where you see his candle twice, there is glass, not a way. Look for the openings that give back nothing.
2. Iron stands with lanterns wait in the west half, and the lantern of each bay lights as Hermes walks the true path. Watch his shadow on the floor: the lantern behind him throws it ahead, down the corridor to take. Where no lantern lights, he has left the path.
3. Twenty paces from the gate to the chamber, and not one to spare: a step into a corner that leads nowhere costs two. Before each step, look where his shadow falls; if a lantern stays dark, bring him back to the West gate and count again.

**`s26-east`**, "the east half of the hall", active once the axis has been reached.
1. The raiders took the lanterns of the east half: here no shadow walks ahead of Hermes. But the man in the glass walked part of the way before him. Follow where he went.
2. Aurelia, softly: “They did not build two halves. They built one, and let the glass build the other.” The little plan in the corner keeps the trail of every pace Hermes took in the west half.
3. Take the page “The Hall of Mirrors” and fold it along the silver axis, the dashed line down the middle of the plan, with the drawing on the outside. Hold it up to the light, and look at what falls on top of what.

Hint 3 explains the gesture only, never the result. The last bay (the door one bay lower) is not given by the fold. The paper's black glass near E, the "false door" bump text and the optional compass cover it.

The room is also readable without hints:
- Glass shows a twin Hermes; open ways show nothing.
- The panel reads, at every bay, "His candle shows twice to the …", where the glass is, and where his shadow falls.
- The little plan keeps the trail.

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `stage`)

```js
        {
          id: "inq-mirrors-paces",
          title: "What is a Venetian pace?",
          category: "Tower III",
          group: "stage",
          answer: "Before metres, every city measured with its own body. In Venice a pace, the passo, was five feet: one full stride, from where a heel leaves the ground to where the same heel lands again. The Order laid out the Hall of Mirrors in those paces and wrote the count on the plan: twenty from the West gate to the inner chamber. A count is a lock with no key, Silvia. Walk more and you are lost; walk exactly that many and you are home."
        },
        {
          id: "inq-mirrors-glass",
          title: "Who walked ahead of me in the glass?",
          category: "Tower III",
          group: "stage",
          answer: "A man in a dark cloak, seen from behind. He walked from pane to pane a stretch ahead of me, east, then north, then along the north wall to the mirrored alcove, and there he was gone. He never turned round. There was nobody in the corridor at all. At the threshold of the chamber he had left a golden feather, the twin of yours. I do not know who he is. I know he did us no harm."
        },
```
- **Requirements:** `'inq-mirrors-paces': 'shadowtheatre'` (S25 won; use whatever key the S25 integration added, otherwise `shadowtheatre: { key: 'order_shadow_theatre_completed', label: 'Station 25' }`) and `'inq-mirrors-glass': 'mirrors'`, with `mirrors: { key: 'order_hall_of_mirrors_completed', label: 'Station 26' }`.
- **Stage tags** (line ~12497 pattern): `else if (!done('order_hall_of_mirrors_completed')) ['inq-mirrors-paces', 'inq-mirrors-glass'].forEach((x) => tags.add(x));`

## 5. Notebook

`field-journal.js` → `PAGES.s26`:
```js
        s26: {
          note: 'Tower III, the Hall of Mirrors. Every pane gave me back another Hermes with another candle. Silvia counted me through it in Venetian paces, by lantern and by shadow, and where the raiders had taken the light she folded the hall in half. Twenty paces, and the twentieth on the threshold.',
          quote: 'Never trust the corridor that shows you your own face.',
          earned: ['Fragment VII of the mirror', 'The twin of the golden feather', 'A man in the glass, walking ahead, who never turned round'], sketch: T + 'hall_of_mirrors_preview.webp'
        }
```
`previously.js` → `s26`:
```js
        s26: 'In the Hall of Mirrors of Tower III, Silvia walked Hermes twenty Venetian paces through stone and glass, by lantern, by shadow and by the fold of the page. On the threshold of the chamber lay a golden feather, and on the pedestal, the seventh piece of the mirror.'
```
The room calls `window.EclipseNotebook.clue('reflection')` when it is won. The reveal page in Tower I needs a clue text for it, for example: "The Hall of Mirrors: a man in a dark cloak walked ahead of Hermes in the glass, never turning round, and left a golden feather on the threshold, the twin of the one in the first parcel."

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle noise layers):
```js
        'modal-hall-of-mirrors': { name: 'hall of mirrors', drone: [0.045, 73.4, 110], drips: [0.04, 0.12], music: 'stage' },
```
The room's cues go through `EclipseAmbience.sfx`, and each degrades silently if missing:

| Cue | Used for |
|---|---|
| `step` | each pace |
| `thud` | stone |
| `lens` + `wrong` | glass |
| `flame` | a lantern catching |
| `reveal` + `echo` | the axis |
| `shimmer` | the man in the glass, and the reward |
| `dusk` + `whoosh` | back to the gate |
| `tick` | the compass |
| `win` | the threshold |

`game-radio.js`: add `'modal-hall-of-mirrors': 1` to `STAGE`, and to `OPEN`:
```js
        'modal-hall-of-mirrors': ['A hall of glass, Silvia, and a Hermes in every pane. Tell me which one is me.',
                                  'Twenty paces, Aurelia says. I am counting every one of them out loud.']
```
Optional room-specific lines:
- after fail 1: "That was glass. I said good morning to myself."
- after fail 3: "Look for the way that shows you nothing, Silvia. Glass always answers back."
- after fail 5: "Aurelia is holding her lamp up for me. She says the shadow knows the way."
- silence: "I am standing still between two of me. Take your time."

## 7. Field Wire beats (facts for the lead's voice)

**On the way in.**
- From the Shadow Theatre a low door leads into a long hall under a painted vault.
- Stone partitions are cut into L shapes, with tall panes of silvered glass between them. Every pane is foxed at the edges and framed in gilt.
- The floor is red and white marble, and a silver line runs down the middle of it: the axis, the fold of the page.
- Mirrored alcoves stand on the north wall (IV, VI) and the south wall (V, V).
- Aurelia stays at the West gate with her lamp up. Hermes walks, and she counts.

**In the room.**
- **Glass.** Glass gives back a twin Hermes, candle and all. Open ways give back nothing ("reject the path that duplicates your candle", "never trust the corridor that reflects your own eyes").
- **The west half.** In the west half iron lantern stands catch light as he walks the true path. His shadow falls ahead of him down the right corridor ("follow only the corridor where your shadow walks ahead of you"; "the true path reflects only the lanterns behind you").
- **The axis.** On the silver axis he sees, **in the glass only**, two of the Ashes walking away down a corridor that is not there, each carrying a lantern of the east half. The east half is dark from then on.
- **The man in the glass.** A man in a dark cloak walks ahead of Hermes in the glass, seen from behind and never turning. His path is (7,1) → (7,0) → along the north wall → alcove VI, and there he is gone. He is Pope-E's reflection; never name him or hint who he is.
- **The black glass.** By the East door, near E, lies a pane of black glass that shows no candle. It looks like a way and is not.
- **The compass.** If she hands Hermes the surveyor's compass: "where the glass lies, the compass remembers". The true door is one bay lower than the bright one.
- **The count.** Twenty paces that do not reach the chamber send him back to the gate (a fade, no punishment). "Walk the paces you know" replays the longest right run.

**At the end.**
- The twentieth pace lands on the threshold.
- Across it lies **a golden feather, the twin of hers** (A-56 (3)).
- In the chamber, on a stone pedestal, is **Fragment VII**: a roof of green copper under snow.
- **The Mirror Speaker** (never seen, only reflected): in the great mirror behind the pedestal, for a moment, a woman in grey draws one straight line on the glass. When Hermes turns round, there is nobody there.
- **They hold:** Fragment VII, the feather's twin, and the glyph H.

**Final telemetry line:** «THE CHAMBER OPENED · TWENTY PACES · FRAGMENT VII SET · 7 / 9»

## 8. Tester and smoke

**Tester row** (`STAGE_TESTER_ROOMS`, line ~1118); replace the placeholder:
```js
          { id: 's26', station: 26, node: 46, label: 'The Hall of Mirrors', flag: 'order_hall_of_mirrors_completed', complete: [['order_hall_of_mirrors_axis', 'true']],
            keys: ['order_hall_of_mirrors_axis', 'order_hall_of_mirrors_best', 'order_hall_of_mirrors_resets', 'order_hall_of_mirrors_bumps', 'order_hall_of_mirrors_compass', 'order_mirrors_howto', 'order_mirrors_cine_intro', 'order_mirrors_cine_outro', 'order_hint_s26-west_fails', 'order_hint_s26-east_fails', 'order_glyph_h'] },
```
Keys the room writes:

| Key | Meaning |
|---|---|
| `order_hall_of_mirrors_completed` | the win |
| `order_hall_of_mirrors_axis` | `true` once he has stood on the axis (Part II open) |
| `order_hall_of_mirrors_best` | the longest right run, for "walk the paces you know" |
| `order_hall_of_mirrors_resets` | counts begun again |
| `order_hall_of_mirrors_bumps` | glass touched |
| `order_hall_of_mirrors_compass` | `true` once the compass was read |
| `order_mirrors_howto` | `seen` |
| `order_mirrors_cine_intro` / `order_mirrors_cine_outro` | `seen` |
| `order_hint_s26-west_*` / `order_hint_s26-east_*` | hint ladder |
| `order_ashes_clues.reflection` | the clue for the reveal |
| `order_glyph_h` | through `EclipseGlyphCard.grant('H', 's26')` |

**Smoke:** paste `scratch/verifications/stage_build/s26/smoke_section.py` (`test_hall_of_mirrors(browser)`) next to `test_fly_tower`, and call it from `main()`. It seeds S23 to S25 as won, with the films and how-to seen, and opens the room through `STAGE_OPENERS[46]`. It checks:
- the 3D hall and the locked east half
- stone vs glass (a bump and one hint fail)
- the axis opening Part II
- twenty paces spent → back at the gate
- the compass line
- the false door
- the twentieth pace → the flag, both relics, the clue, the reward (title, Fragment VII, feather, no "Sheet"), glyph H, Escape, no errors

`scratch/verifications/stage_build/s26/run_smoke_section.py` runs it inside web_smoke's namespace on the harness (port 8846).

## 9. New lore for approval

1. **Pope-E's reflection.** He is seen only in the glass, from behind, and walks (7,1) → (7,0) → (8,0) → (9,0) into alcove VI, then is gone. Hermes: "A man in a dark cloak, walking ahead of me. Not in the corridor: in the glass. He goes from pane to pane, and he has not turned round once. There is nobody in the corridor at all." At the end: "Someone left it here for us. The man in the glass, I think, though I never once saw his face." The feather's twin lies across the threshold.
2. **The raiders took the lanterns of the east half.** Two of the Ashes are seen only in the north pane at the axis, walking away "down a corridor that is not there".
3. **The Mirror Speaker.** She appears only in the chamber's great mirror: a woman in grey who draws one straight line on the glass. Hermes turns, and nobody is there.
4. **The compass.** "The needle does not care what the glass shows … the real door of the chamber is not the one we see. It is one bay lower."
5. **Aurelia's line** (east hint 2): “They did not build two halves. They built one, and let the glass build the other.”
6. **Iron lantern stands** in the west half that light as the true path is walked (not on the paper; it is the game's reading of "the lanterns behind you").
7. **Aurelia stays at the West gate** with her lamp; Hermes walks alone.

## 10. Open questions

- **The compass is not spent.** `surveyor_compass` is always in the satchel and is reused elsewhere, so the room only reads it (`RelicUse.ask` → `useCompass`, key `order_hall_of_mirrors_compass`). Should it count as a "relic use" in the tray (`RU.spend` with a tag)?
- **24B Pope-E mention.** The story face 24B “The Doctrine of the Mirror Speaker” was not changed or quoted. If it names a 1970 visitor, check that the man in the glass does not contradict it.
- **The relic id `feather_twin`.** Rename it if the Vault plan already uses another id for the twin of `gilded_feather`.
- **`HOURS[46]` / the pause** before Station 26: wired by the lead (4 h proposed in the brief).
- **Glyph timing.** H is granted when the reward appears, after the closing film, or at once if the room is won while closed. The reward card also shows it (`glyph: 'H'`).
- **The thumbnail** is a crop of the west half at pace 7, made from the probe. Replace it if the lead prefers a framed shot of the chamber.

## 11. The gesture of the room: lift the candle (A-61, block 3)

Files changed: `web/hub/js/stations/s26-hall-of-mirrors.js`, `web/hub/css/stations/s26b-mirrors-3d.css`. No markup in `index.html` (the ghost hand and the How to play line are built from the script).

- **What it is.** Press and hold on a bay next to Hermes (or drag from him toward it and hold; a finger does the same): he turns, lifts his lantern that way and looks. Glass (`glass`, `alcove`, `false`) answers in 0.85 s with a second flame; an open way (`open`, `gate`, `door`, and the black glass, which gives back nothing as the panel has always read it) lets the light run on, bay by bay, three at most; stone and the outer wall show nothing. No pace, no bump, no hint fail. Letting go lowers it.
- **Tap or flick = the step, as before.** The step now happens when the press ends (under 240 ms), not when it begins. A press that lasts 240 ms is a look and never a step.
- **Second ways.** Shift with an arrow key (or Shift + W A S D) lifts the candle while held; a pad button held does the same; a pad tap and the arrows alone step as before.
- **Taught by** a ghost hand on the scene (`.mirrors3d-ghost`): once when the curtain has parted, and once more after a bump into glass (three times a visit at most), until she lifts the candle herself. Key: `order_hall_of_mirrors_gesture_seen` = `seen` (**add it to the tester row's `keys`**). With reduced motion the hand is still and the candle does not spring.
- **The east half** is now drawn darker (lens vignette and gain, eased in after the axis): there the lifted candle is most of the light.
- **Sounds:** `lamp_light` (the candle lifts), `glass_bump` (a bump into glass, in place of `lens` + `wrong`), `boards_step_1/2/3` (the paces, in place of `step`); each falls back to the synth cue it replaced.
- **Hook, added:** `__mirrors.look()` → `{ d, by, pre, lift, kind, answer, run, held, seen, ghost }`, `lift(d)`, `lower()`, `kindOf(d)`, `showGhost(d)`.
- **Smoke:** `smoke_gesture.py` (`test_hall_of_mirrors_gesture(browser)`), run alone with `python3 scratch/verifications/stage_build/s26/run_smoke_gesture.py [PORT]`. Probe: `probe_gesture.py [mac|phone] [look|east|teach|keys|touch|calm|north]`.
