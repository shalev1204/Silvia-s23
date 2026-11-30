# Station 28 · The Stage of the Mirror Speaker: integration notes for the lead

Node 48 · flag `order_mirror_stage_completed` · modal `#modal-mirror-stage` · hook `window.__mirrorstage` · printed game page 26A “The Stage of the Mirror Speaker” (story face 26B “Back to the Peaks”) · **no glyph** · Fragment **IX** · the **WHERE**.

Solution (for the lead only, never in player text):
- **Part I.** Lay the eight pieces in the order the rooms gave them, Gap I (top right) clockwise to Gap VIII. Each piece is known by its drawing: I moon · II window with a candle · III arch and balcony edge · IV winged horse in bronze · V white stone stair under a lamp · VI fountain with snow · VII green copper roof under snow · VIII lamp-post with two globes in snow. On the velvet they lie in the order VI, III, VIII, I, IV, VII, II, V (never the order they go back). A wrong piece slides back. It counts a miss and there is no penalty.
- **Part II.** After the eighth piece, the reflection of the Mirror Speaker in the side mirror lays **IX** (a great door under the middle arch, open, with light) on the velvet, about 3.6 s later. It is laid last, into Gap IX (top left).
- **Part III.** The whole glass shows the house. She touches the **five arches of the loggia** (the upper row), in any order. The five doors below do not count: touching one is a slip. On the fifth arch the name rises under the house, first mirror-written, then turned round.
- **The name** is kept reversed in the source (`REFLECTED = 'ANNEIV · REPOSTAATS RENEIW'`). It is turned round at run time with `StageMirror.reflectedName()`, or by reversing the string. The plain spelling is in none of my files. The smoke checks this.

## 1. index.html

- **Modal.** Paste `scratch/verifications/stage_build/s28/modal.html` as is, after the S27 modal. The name is not in the markup.
- **CSS.** Add at the end of `<head>`, after the S27 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s28-mirror-stage.css">
  <link rel="stylesheet" href="./hub/css/stations/s28b-mirror-3d.css">
  ```
- **Script.** Add after the S27 script:
  ```html
  <script src="./hub/js/stations/s28-mirror-stage.js"></script>
  ```
  - No data script is needed. The room reads `window.STAGE_MIRROR` (`assets/js/stage-mirror-data.js`) for the arch, the nine shards, and the façade polylines of the map.
  - It uses `window.StageMirror.reflectedName()` when present.
  - It returns early if `STAGE_MIRROR` is missing.
- **Offline list:**
  - `assets/items/item_mirror_fragment_9.svg`
  - `assets/items/item_meridian_dial.svg`
  - `assets/thumbnails/mirror_stage_preview.webp` (800×500, 27 KB)
- **Opening the room.** It registers `window.STAGE_OPENERS[48]` and `window.STAGE_CARDS[48]`. `canOpen()` requires all three:
  - `order_kaleidoscope_lantern_completed`
  - `EclipseStagePause.remaining(48) == 0`
  - `EclipseSheetSeals.missing(48) == ''`

  The admin tester always opens it. A closed door shows a toast. The toast names Station 27, the wait (`opensIn(48)`), or the seal page.
- **hub-core `JOURNAL_SHEETS`.** It needs `'26A'` so that the 📖 pill opens “The Stage of the Mirror Speaker”. The modal's pill is `data-sheet="26A"`.

## 2. Relics (hub-core.js)

The room calls `addRelicToInventory('mirror_fragment_9')` and `addRelicToInventory('meridian_dial')` on the win, as S24 does.

Also add `['order_mirror_stage_completed', 'mirror_fragment_9']` to the done-flag → fragment list, next to `['order_whispering_gallery_completed', 'mirror_fragment_3']`. A save that won the room on another device then gets the piece back.

The room needs no relic to play. The eight fragments are drawn from `PIECES` whether or not the satchel holds them.

`SATCHEL_RELICS`, next to the other fragments:
```js
        mirror_fragment_9: {
          id: "mirror_fragment_9",
          name: "Fragment IX of the Mirror · The Stage of the Mirror Speaker",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_9.svg",
          origin: "The Stage of the Mirror Speaker · Tower III · Station 28",
          summary: "The last ninth of the mirror of Tower III: a great door under the middle arch, open, with light inside.",
          lore: "When the eight pieces were in the frame, a woman in grey who was only ever in the side mirror bent down, and when she stood up a ninth piece lay on the velvet. Silvia laid it last. Nine of nine: the mirror is whole."
        },
        meridian_dial: {
          id: "meridian_dial",
          name: "The Meridian Dial",
          category: "Instrument of the Order",
          image: "assets/items/item_meridian_dial.svg",
          origin: "The crest of the great frame · Tower III · Station 28",
          summary: "The brass sun from the crest of the mirror frame. On its back, a small dial with a single needle, set at 354°.",
          lore: "When the glass spoke, the brass sun on the crest of the frame turned and came loose in Aurelia's hand. On its back, a dial with one needle, almost due north. It remembers a bearing, and waits to be held up somewhere it matters."
        },
```
`RELIC_EXTRAS`:
```js
        mirror_fragment_9: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "A door under the middle arch, open, with light · laid last, by her hand.",
          hermesNote: () => "Nine of nine, Silvia. I never thought I would see that mirror whole again."
        },
        meridian_dial: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "The brass sun of the crest · its needle stays at 354°.",
          hermesNote: () => "Almost due north, and not quite. Somebody set that needle on purpose. Keep it close."
        },
```
**Proposed later use** (for `relic-use.js`):
- **The Meridian Dial.** At Tower I (the Alpine Observatory) or the Vault, held up to align one last bearing: 354°, the line from the peaks toward the house in the glass. It is the "bearing" of the WHERE in the Order's own instrument. Not wired. It needs the Operator's OK.
- **The nine fragments** are not spent here: they go back into the frame and the satchel keeps them. If the lead wants them to vanish as used relics, mark all nine spent on `order_mirror_stage_completed`.

## 3. Hints (in s28-mirror-stage.js; for review)

**`s28-frame`**, title "the pieces of the mirror", anchored to `#mstage-tray-feedback`. Active while fewer than 8 pieces are in. A fail counts for each piece that slides back. Level 3 makes the right piece glow warm on the velvet and in the panel.
1. In the glass, a woman in grey bends close: “Each piece remembers the room that kept it. The glowing gap names a room. Think of that room, and of what lay in its niche.”
2. Open your satchel, Silvia: the card of every fragment names the room it came from, and tells what is drawn in it. The gap of a room wants the piece that room gave you.
3. Let us do it together. From now on, the piece that belongs in the glowing gap is warm: it glows faintly on the velvet, and in the panel.

**`s28-arches`**, title "the arches of the loggia", anchored to `#mstage-arches-feedback`. Active once the glass is whole. A fail counts for each door touched.
1. Your page, “The Stage of the Mirror Speaker”, says it plainly: count the five arches of the loggia. A loggia is a gallery open to the air, high on the front of a house.
2. The loggia is the upper row of arches, above the doors and under the balcony. Touch each of its five arches in the glass, once.
3. Start with the arch in the middle of the upper row, right above the open door, then go out to both sides.

Aurelia's panel line at level ≥ 2:
- Part I: "✦ Aurelia: every card in your satchel names the room its piece came from."
- Part III: "✦ Aurelia: the loggia is the row of arches high on the front, above the doors."

Hint 1 of `s28-frame` is spoken by the woman in grey, as a reflection. She never says "theatre" or "ballet". **Check:** do the fragment cards in the satchel (I–VIII) really say what is drawn in each piece? If not, hint 2 needs "the drawing on each card" removed.

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `stage`)

```js
        {
          id: "inq-mstage-pieces",
          title: "In what order do the pieces go back?",
          category: "Tower III",
          group: "stage",
          answer: "In the order the rooms gave them to us, Silvia, and the mirror itself keeps count: Gap I at the top right, then round the glass like the hand of a clock, to Gap IX at the top left. Every piece holds a small drawing, a part of what the whole glass shows: a moon, a window with a candle, an arch and a balcony, a winged horse, a stair, a fountain, a copper roof, a lamp-post in the snow. The gap that glows names the room. Think of what that room gave you."
        },
        {
          id: "inq-mstage-house",
          title: "What did the whole mirror show?",
          category: "Tower III",
          group: "stage",
          answer: "Not the stage. A great house in the snow, at night, with five arches high on its front and its middle door open and full of light. When Silvia had counted the arches, the glass spoke the name of the house, backwards first, as a mirror would, and then the right way round. And far behind the house, on a mountain road, a small light was climbing. I did not say anything about that light. I am not saying anything now."
        },
```
**Requirements:**
- `'inq-mstage-pieces': 'lantern'`: Station 27 won, so the question is there on the way in. If the S27 agent's key is named differently, use `lantern: { key: 'order_kaleidoscope_lantern_completed', label: 'Station 27' }`.
- `'inq-mstage-house': 'mirrorstage'`, with `mirrorstage: { key: 'order_mirror_stage_completed', label: 'Station 28' }`.

The second answer does not write the name. The WHERE stays inside the room.

**Current stage tags:** add both ids to the Stage line of `isInquiryStageRelevant`.

## 5. Notebook

`field-journal.js` → `PAGES.s28`:
```js
        s28: {
          note: 'Tower III, the stage at the top. The mirror of the tower in its great gilt frame, broken into nine. Silvia laid the pieces back in the order the rooms gave them, and the ninth came from a woman in grey who was only ever in the glass. The whole mirror showed a house in the snow, and it spoke its name.',
          quote: 'The mirror never forgets what it has once reflected.',
          earned: ['Fragment IX of the mirror', 'The Meridian Dial', 'The name the glass spoke'], sketch: T + 'mirror_stage_preview.webp'
        }
```
`previously.js` → `s28`:
```js
        s28: 'On the stage at the top of Tower III, Silvia laid the nine pieces of the mirror back in the order she had won them, the last one given by the woman in the glass. The whole mirror showed a house in the snow, and when she had counted the five arches of its loggia, it spoke the name of the place.'
```
The room calls `window.EclipseNotebook.clue('s28-climb')` as the glass heals: the first sight of the small light climbing the mountain road behind the house. That is Pope-E with the Astrolabe, and it is only revealed at Tower I. The notebook needs a `s28-climb` clue text, for example: "The whole mirror of Tower III. Far behind the house in the snow, on a mountain road, a small light, climbing, with something round and brass on his back."

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle noise layers):
```js
        'modal-mirror-stage': { name: 'empty stage', drone: [0.05, 61.7, 92.5], drips: [0.03, 0.1], music: 'stage' },
```
The room sets `EclipseAmbience.intensity()` to 0.3 + 0.04 per piece in the frame, and to 0.6 when done.

The room's own cues go through `EclipseAmbience.sfx`. Every cue degrades silently if it is missing, with `sfx.playMechanicalClick` / `playCelestialChime` as fallbacks, and the whole path works with the sound off:
- `whoosh` when a piece flies (and at the start of each film)
- `lens` + `shimmer` when a piece seats
- `wrong` for a piece that slides back or a door touched
- `shimmer` when the reflection lays IX
- `reveal` + `win` when the glass heals
- `bell` for each arch counted
- `reveal` + `win` when the name rises
- `crack` (soft) when the intercepted message comes through

`game-radio.js`: add `'modal-mirror-stage': 1` to `STAGE`, and to `OPEN`:
```js
        'modal-mirror-stage': ['A real stage, Silvia. Boards, footlights, and a mirror taller than me in a gilt frame, broken into nine. Aurelia will not take her eyes off it.',
                               'Eight pieces on the velvet, and I can feel every room we walked through in them. One at a time. The glowing gap first.']
```
Room-specific lines, if the lead wants them:
- after fail 1: "It slid back on its own, Silvia. The glass knows its pieces better than we do."
- after fail 3: "Think of the room the glowing gap names. What lay in its niche?"
- after fail 5: "Aurelia is holding the satchel open for you. Every card says where its piece came from."
- silence: "I am standing very still. The woman in the side mirror is too, I think."

The radio must stay silent while `.mstage-intercept.is-on` shows (it is inside a film, so `game-radio.js` already skips it through `.chasm3d-stage.is-cine`).

## 7. Field Wire beats (facts for the lead's voice)

**On the way in.**
- From the Kaleidoscope Lantern, the last stair of Tower III ends on a stage: old boards, footlights, a dark and empty house of red boxes and a cold chandelier.
- Velvet drapes are gathered up into the dark. A painted night drop hangs at the back, with fly ropes and sandbags at the sides.
- In the middle of the boards, in a great gilt Venetian frame on a plinth of dark marble, stands the mirror of the tower, broken into nine. The frame has an etched silver border, a crest with a brass sun and a moon, and two small masks at its foot (one smiling, one sad). The eight open gaps turn with colours, like the lantern below.
- Two cheval mirrors stand at the sides of the stage. Two candelabra stand beside the frame.

**In the room.**
- The eight fragments she won rest on the velvet ledge of the frame. The paper says they "already rest" in the frame: here they rest on its ledge.
- Silvia lays each back in its gap, in the order the rooms gave them, by the drawing each holds. A wrong piece slides back onto the velvet.
- Each piece laid makes one line of the printed liturgy come clear, nine lines in all.
- Hermes, at four: "Each one goes in with a sound like a held breath let out."
- After the eighth, in the **right-hand side mirror only**, a woman in grey who is not on the stage bends down. When she stands up, a ninth piece lies on the velvet. She draws a straight line on the glass, her signature, and is gone.
- Hermes asks Silvia to lay it: "My hands are not steady enough."
- The ninth goes in. Every crack runs with gold and then is gone.

**The whole glass** no longer shows the stage. It shows:
- a great house in the snow, at night: cream stone, green copper roofs, bronze horses on the roof edge
- a loggia of five lit arches above five doors, the middle door open and full of light
- lamp-posts with two globes, fountains with snow, a white stair
- peaks behind, and a moon
- far behind the house, on a zig-zag mountain road, **a small light climbing**: a cloaked figure with a raised torch and a round brass thing on his back (Pope-E with the Astrolabe; nobody names him)

Silvia counts the five arches of the loggia. Under the house, letters of light rise mirror-written, then turn round: **the name of the house and the city** (the WHERE). Aurelia reads it twice and sits down on the boards with her hands in her lap. The brass sun on the crest turns and comes loose in her hand: the **Meridian Dial**, needle at 354°.

**The Mirror Speaker's reflection** (never seen on the stage, only in the side mirror; grey dress; her signature a straight line): at the end, in the side mirror, “The glass is whole. Go where it has shown you.” Then she draws her line, and the side mirror is only a mirror again.

**The last intercepted message** (static on the line, unknown sender; Hermes says nothing about it, in the room or after):
> …kssh… the glass has spoken, and the key has heard it… kssh… we go up now, before the snow shuts the pass… kssh… leave a lamp at every turn of the road. She will follow, and she must not climb in the dark.

Pope-E is not named and harms no one. He calls Silvia "the key". Nothing hints that he is Carles.

**At the end Hermes and Aurelia hold:** the whole mirror (all nine fragments in the satchel), the Meridian Dial, and the name of the place. Hermes and Aurelia stand before the mirror for a long time without a word.

**Final telemetry line:** «THE MIRROR IS WHOLE · NINE OF NINE · FRAGMENT IX SET · 9 / 9 · THE WHERE SPOKEN»

**For the chapter ceremony** (`wire-ceremony.js`, the lead's):
- The Stage Path is complete with this room: Towers II and III are done, and the three mysteries stand at WHAT pending (Tower I), WHEN known (18–20 Dec), and WHERE known.
- The road ahead, from 26B “Back to the Peaks”: back to the Alpine Observatory (Tower I).
- The climbing light and the intercept point that way: "before the snow shuts the pass".
- Name the WHERE in the ceremony only if the Operator wants it said outside the room. My suggestion: "the name the glass spoke", not the name itself.

## 8. Tester and smoke

**Tester entry** (the generic `STAGE_TESTER_ROOMS` shape, with `node: 48`):
```js
          {
            id: 's28', tag: 'Station 28', label: 'The Stage of the Mirror Speaker · Tower III', flag: 'order_mirror_stage_completed', built: true, node: 48,
            keys: ['order_mirror_stage_set', 'order_mirror_stage_arches', 'order_mirror_stage_misses', 'order_mirror_stage_started',
                   'order_mirror_stage_howto', 'order_mirror_stage_cine_intro', 'order_hint_s28-frame_fails', 'order_hint_s28-frame_level',
                   'order_hint_s28-frame_secs', 'order_hint_s28-arches_fails', 'order_hint_s28-arches_level', 'order_hint_s28-arches_secs'],
            complete() { set('order_mirror_stage_set', '9'); set('order_mirror_stage_arches', '[0,1,2,3,4]'); set('order_mirror_stage_completed', 'true'); }
          }
```
Keys the room writes:

| Key | Meaning |
|---|---|
| `order_mirror_stage_completed` | the win |
| `order_mirror_stage_set` | pieces in the frame, 0–9, always in order |
| `order_mirror_stage_arches` | arches of the loggia counted, a JSON list of 0..4 |
| `order_mirror_stage_misses` | pieces that slid back |
| `order_mirror_stage_started` | ms timestamp of the first visit |
| `order_mirror_stage_howto` | `seen` |
| `order_mirror_stage_cine_intro` | `seen` |
| `order_hint_s28-frame_*` / `order_hint_s28-arches_*` | hint ladders |

Relics go to `order_inventory_relics`. The clue goes to `order_ashes_clues.s28-climb`.

**Smoke:** paste `scratch/verifications/stage_build/s28/smoke_section.py` (`test_mirror_stage(browser)`; it uses `WEB`, `new_page`, `check`, `BASE`, `json`, `os`). It first checks that the plain name of the WHERE is in none of the room's five files. Then it seeds S20–S27 as won, the film and how-to as seen, and fragments I–VIII in the satchel, opens the room through `STAGE_OPENERS[48]`, and checks in turn:
- no name before the end
- a wrong piece slides back, and IX is refused before the eight
- the moon is laid from the panel, the rest through the hook
- the reflection gives IX, and IX is laid from the panel button
- a door is refused, and a double arch counts once
- the fifth arch from the panel
- the name in the panel
- the two relics in the satchel
- the reward (no "theatre", no "ballet", no "Sheet")
- Escape

I ran it against the harness's patched Hub with web_smoke's own helpers.

## 9. New lore for the Operator's approval

1. The drawings of fragments IV–IX (winged horse in bronze, white stair under a lamp, fountain with snow, green copper roof under snow, lamp-post with two globes in snow, great door open with light). These are provisional in the approved design.
2. The eight fragments "rest on the velvet ledge of the frame" (reconciles the paper's "eight fragments already rest").
3. The reflection lays IX on the velvet, "a piece of glass that is not there, and it is there". At the end she says: “The glass is whole. Go where it has shown you.”
4. The name rises **under the house**, mirror-written first, then turned round. Aurelia reads it twice and sits on the boards.
5. **The Meridian Dial** (new object): the brass sun of the crest comes loose in Aurelia's hand. On its back, a dial with one needle at **354°**. The object, the number and the proposed use are all invented.
6. The intercepted message text (above): "the key", "before the snow shuts the pass", "leave a lamp at every turn of the road".
7. Hermes's lines in the room (opening, four pieces, the eighth, the heal, the name), the three film subtitles of each film, and the hint texts.
8. The stage dressing: red boxes, a royal box, a chandelier, two cheval mirrors, two candelabra, and two masks (comedy and tragedy) at the foot of the frame. The masks are a stage convention and not a word.
9. The liturgy of 26A is split into nine lines, one per piece. The text is as printed (verify against the paper).

## 10. Open questions and risks

- **Paper vs room.** 26A says eight fragments "already rest" in the frame. The room has them on the frame's ledge and she lays them. If the Operator prefers the paper literally, start at `order_mirror_stage_set = 8` (Part II only), but then Part I disappears.
- **Stage pause.** `HOURS[48] = 8` is in `stage-pause.js` (D-21). There is no room after S28 on the Stage Path, so `order_stage_pause_skipped_49` / `order_speaker_line_49` (the generic tester reset) refer to nothing yet.
- **Fragments are not spent.** All nine stay in the satchel (see §2).
- **Drawings IV–IX** are provisional. On 25 Nov the fragment SVGs IV–VIII on disk match `PIECES[*].drawing` word for word (their `aria-label`s). If one changes, change `PIECES` and `motif()` in my JS with it.
- **The Meridian Dial** needs an OK, both the object and the 354°.
- **The name** comes from `StageMirror.reflectedName()` when present, otherwise from my reversed constant. Both must agree. They did in my runs.
- **`innerHTML` use.** The panel builds its piece buttons and labels with `innerHTML`, only from constants (`PIECES`, Roman numerals, data URLs of the thumbnails painted in the room). No player or save data goes in.
- **The Stage Path's end on the Wire.** The intercept is shown in the closing film (and at once with reduced motion). The Wire and the chapter close are the lead's.

## 12. The gesture of the room: the mirror is set by hand (A-61, block 3 · 30 Nov)

Only `web/hub/js/stations/s28-mirror-stage.js` and `web/hub/css/stations/s28b-mirror-3d.css` changed. Nothing to paste into index.html.

- **The gesture.** A piece is picked up from the velvet with the mouse or a finger (pointer capture on the canvas). It follows the hand 1:1 on a plane a hand's breadth over the velvet and then just before the glass, leans against the way it is moved and swings back (a spring: no swing with reduced motion), brightens and shows a glint as it leans, grows in the hand, and over any open gap turns upright to the size of a shard. Let go over the gap that glows: the piece that gap wants comes to its place and goes in faster and faster (`fragment_set`, a flash, sparks, a short kick of the camera); another piece touches the glass (`glass_bump`), is not taken and slides back (one miss, as before). Let go over another open gap: "Not that gap yet…", it slides back, no miss. Let go anywhere else: it goes home. A tap takes a piece up and it stays in the hand; the next press carries it on. Escape puts it down.
- **The pieces are the photograph.** Every shard is cut once (`STAGE_MIRROR.shards[i].points`), and the gap, the piece set in it, the healed piece and the piece on the velvet share that outline; they show `StageMirror.photo(i, false)` (their glimpse) and, healed, `StageMirror.photo(i, true)`. The pictures in the panel are cut from the same photograph. If `photo()` is null the room keeps its drawings (same shapes, the drawn house, the drawn arches). The photograph is asked for each time the room opens.
- **The healing** takes about 6.5 s: the nine glimpses give way one by one, I to IX (0.44 s apart, `fragment_set` soft and rising for each), the cracks close under them, then one picture, the light and the room's `reveal`/`win` cues. Hermes's line and the subtitle come after it. `healAmount()` (and `world().heal`) is 0 until the nine have given way, then rises to 1.
- **The photographed house** has its arches elsewhere (`PHOTO_LOGGIA`, `PHOTO_DOORS`, in mirror units), and only sky behind it: a far mountain with its road is painted into the sky at the left (`paintFar`), cut away below the sky line read from the photograph itself, so that the small climbing light of the finale has its road. If the photograph changes, check those three.
- **The panel falls away** on the first piece taken up (class `is-hands` on `.chasm3d-body`), and comes back when the mirror is whole or by the tab "Panel" on the scene (then it stays for that visit). The scene does not move under a carried piece: it slides to its new middle when her hand is empty.
- **Key.** `order_mirror_stage_gesture_seen` = `seen` once she has let a piece go over an open gap by hand; until then a ghost hand shows the way (twice, a rest, again), never from one of the eight pieces.
- **Hook, added.** `__mirrorstage.hand()` → `{ held, sticky, gap, seen, away, ghost }`; `.grabAt(pi)` and `.gapAt(i)` → page coordinates for a real pointer; `.heldAt()`; `.arches()`; `world().photo`. `screenOf` now measures from the canvas.
- **Tests.** `python3 scratch/verifications/stage_build/s28/run_smoke_section.py [PORT] [room|gesture|both]`; the new section is `smoke_gesture.py` (`test_mirror_stage_gesture`). `gprobe.py OUT [mac,phone] [PORT]` plays it all with real mouse and touch events and takes the pictures (`S28_CALM=1` for reduced motion). The old `probe.py` clicks a piece on the ledge to lay it: a click now only takes it up, so that probe is out of date.
