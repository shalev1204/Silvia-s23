# Station 27 · The Kaleidoscope Lantern: integration notes for the lead

Node 47 · flag `order_kaleidoscope_lantern_completed` · modal `#modal-kaleidoscope-lantern` · hook `window.__lantern` · printed game page 25A “The Kaleidoscope Lantern” (story face 25B “The Terrace Under the Stars”) · glyph **M** · Fragment **VIII** · difficulty 2.

Solution (for the lead only, never in player text):
- **Part I, the iron pin**: rock the outer ring three times, changing direction each time (L R L or R L R), then lift the pin. The same direction twice is a miss and starts the count again. With `lutenist_key` the pin comes out at once.
- **Part II, the northern angle**: turn the ring to bay 0 (north, the lily ⚜, the arch opposite the stair) and let the light rest there. After the whirl the ring stands on bay 5 (south-west, a star).
- **Part III, the word of the light**: put all five prisms on notch 3, the golden band. Without the key they start at [0,5,1,6,4]; with the key at [3,4,3,2,3]. Then type **NORTH**. Typing NORTH before the rays are set also wins: it aligns the rest.
- **D-24**: with `servant_spectacles`, “Look twice” lights **ANSWER** on the six windows of the lintel and saves `order_kaleidoscope_lantern_answer = 'seen'`. ANSWER does not open the door.

## 1. index.html

- **Modal:** paste `scratch/verifications/stage_build/s27/modal.html` as is, after the S26 modal.
- **CSS:** at the end of `<head>`, after the S26 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s27-kaleidoscope-lantern.css">
  <link rel="stylesheet" href="./hub/css/stations/s27b-lantern-3d.css">
  ```
- **Script:** after the S26 script. No data script is needed. It reads `window.STAGE_MIRROR.shards[7]` (already loaded) for the shard that rises from the drawer.
  ```html
  <script src="./hub/js/stations/s27-kaleidoscope-lantern.js"></script>
  ```
- **Offline list:** `assets/items/item_mirror_fragment_8.svg`, `assets/items/item_aurelia_iron_pin.svg`, `assets/thumbnails/kaleidoscope_lantern_preview.webp`.
- **Opening:** registers `window.STAGE_OPENERS[47]` and `window.STAGE_CARDS[47]`, and exposes `window.openKaleidoscopeLanternModal` / `closeKaleidoscopeLanternModal`. `canOpen()` needs `order_hall_of_mirrors_completed`, `EclipseStagePause.remaining(47) == 0` (6 h) and `EclipseSheetSeals.missing(47) == ''` (SEALS[47] is null). The admin tester always opens it.
- **hub-core `JOURNAL_SHEETS`:** needs `'25A'` so that the 📖 pill opens “The Kaleidoscope Lantern” (`data-sheet="25A"`).

## 2. Relics (hub-core.js)

`SATCHEL_RELICS`, next to the other fragments:
```js
        mirror_fragment_8: {
          id: "mirror_fragment_8",
          name: "Fragment VIII of the Mirror · The Kaleidoscope Lantern",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_8.svg",
          origin: "The Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A shard of old silvered glass. In it, a lamp-post with two globes, in falling snow.",
          lore: "It lay in a little drawer in the base of the Kaleidoscope Lantern, which opened when the passage dial took its word. The lantern had kept it since 1970. Eight of nine."
        },
        aurelia_iron_pin: {
          id: "aurelia_iron_pin",
          name: "Aurelia’s Iron Pin",
          category: "Order Relic",
          image: "assets/items/item_aurelia_iron_pin.svg",
          origin: "The gear train of the Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A hand-forged iron pin with a ring for a head, a little bent, grey with the dust of fifty-six years.",
          lore: "In 1970 Aurelia dropped it into the gear train of the lantern so that no stranger could turn the glass. Hermes saw it there in 1998 and left it. Silvia freed it, and Aurelia put it into Hermes’s hand without a word."
        },
```
`RELIC_EXTRAS`:
```js
        mirror_fragment_8: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "A lamp-post with two globes, in falling snow · it waited in the base of the lantern.",
          hermesNote: () => "Eight of nine, Silvia. One more, and the mirror of Tower III is whole."
        },
        aurelia_iron_pin: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "Forged by hand · it held the glass on the northern angle for fifty-six years.",
          hermesNote: () => "She locked the lantern with it, and the observatory had a lock just like it once. I am keeping it for the way home."
        },
```
- **Derived-flag list** (hub-core ~7917): add `['order_kaleidoscope_lantern_completed', 'mirror_fragment_8']` and `['order_kaleidoscope_lantern_completed', 'aurelia_iron_pin']`. The room does not call `addRelicToInventory`. Both relics come from the flag.
- **`INVENTORY_ORDER`** (~7937) and **`mirrorOwned`**: add `'mirror_fragment_8'`. Add `'aurelia_iron_pin'` after it in `INVENTORY_ORDER`.
- **`WIRE_FINAL_RELIC`:** the debrief step of S27 (64 by the plan 61–64) → `'mirror_fragment_8'`.
- **`lutenist_key`** (from S23): the room spends it with `RelicUse.spend('lutenist_key', { tag: 'LEFT IN THE LANTERN', lore: 'The winding key of the automata. It fitted the gear train of the Kaleidoscope Lantern, and it stayed there.' })`. If the lead wants the key kept, remove the spend in `useKey()`.
- **Later use of the iron pin (proposal):** at Tower I (the Alpine Observatory) the dome's turning gear is pinned the same way. The Ashes jammed it when they took the Astrolabe. `RelicUse.ask({ want: 'aurelia_iron_pin', ... })` when the dome must turn, then `spend('aurelia_iron_pin', { tag: 'BACK WHERE IT CAME FROM', lore: 'Aurelia’s pin came from the observatory’s own forge…' })`. That last clause is new lore; see §9.
- **Uses registered by the room** (RelicUse `register`, active only while the modal is open):
  - `lutenist_key`, before the pin is out.
  - `servant_spectacles`, after north is set, including after the win.
  - `surveyor_compass`, during Part II only: “For once, Silvia, north is exactly what we need.” It makes the lily arch pulse.

## 3. Hints (in s27-kaleidoscope-lantern.js; for review)

**`s27-pin`**, “the iron pin”, anchored to `#lantern-pin-feedback`. A fail counts for the same direction twice, or for lifting a wedged pin.
1. The ring will not turn because something is caught in the little gears on Hermes’s side. Pushing harder one way only wedges it deeper.
2. Free it the way you free a key stuck in an old lock: a little one way, then a little the other.
3. Rock the ring three times, changing direction every time: left, right, left (or right, left, right). Then lift the pin out.

**`s27-angle`**, “the northern angle”, anchored to `#lantern-angle-feedback`, active once the pin is out. A fail counts for every wrong arch she lets the light rest on.
1. Aurelia wrote it on the page “The Kaleidoscope Lantern”: she turned the glass to the northern angle. The amber light must go to the north arch of the gallery.
2. Look at what is carved over the arches. On the old wind-roses of the sailors, the north wears a lily and the east a cross. And the stair you came up is on the south side.
3. The door to the northern terrace stands under the lily, opposite the stair, with a bronze dial on it: the passage dial. Turn the ring until the amber light lies on it, then let the light rest there.

**`s27-word`**, “the word of the light”, anchored to `#lantern-word-feedback`, active once north is set. A fail counts for every refused word.
1. Each of the five little prisms throws one coloured ray onto the passage dial. Tilt them one by one until every ray sits on the golden band.
2. When a ray sits on the band, its letter lights up. Read the letters from left to right, from the first prism to the fifth.
3. The ▲ and ▼ under each prism move its ray up and down its own track. When all five letters burn, type the word they spell and speak it to the dial.

Aurelia's panel line at level ≥ 2:
- Part I: “A stuck pin is a stubborn guest. Ask it to leave from both sides.”
- Part II: “The sailors put a lily on the north of their roses, and a cross on the east.”
- Part III: “The light writes from left to right, like you and me.”

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `stage`)

```js
        {
          id: "inq-lantern-angle",
          title: "What is “the northern angle”?",
          category: "Tower III",
          group: "stage",
          answer: "On the page “The Kaleidoscope Lantern” Aurelia wrote that she turned the glass to the northern angle, and a beam of amber light showed her companions the way through the high archway. A lantern in a round gallery can throw its light at any of the eight arches. Only one of them faces north, and the old builders marked it the way sailors marked their wind-roses: a lily for the north, a cross for the east. The stair from the stage always comes up on the side away from the terrace."
        },
        {
          id: "inq-lantern-terrace",
          title: "What did we find on the northern terrace?",
          category: "Tower III",
          group: "stage",
          answer: "When the passage dial took its word, a little drawer in the base of the lantern slid open with Fragment VIII in it: a lamp-post with two globes, in falling snow. Then the door under the lily opened onto a terrace under the stars. Across the gorge a line of torches was climbing toward the ice and the peak of Tower I. Under a stone on the balustrade lay a folded note with the seal of a circle cut by a line: “The last door does not need me. Walk.” Aurelia read it twice and said nothing."
        },
```
- **Requirements:** `'inq-lantern-angle': 'mirrors'` (Station 26 won, so the question is there on the way in) and `'inq-lantern-terrace': 'lantern'`. Add `lantern: { key: 'order_kaleidoscope_lantern_completed', label: 'Station 27' }`. If S26 did not add `mirrors`, use `mirrors: { key: 'order_hall_of_mirrors_completed', label: 'Station 26' }`.
- **Current stage tags:** add both ids to the Stage line of `isInquiryStageRelevant`.

## 5. Notebook

`field-journal.js` → `PAGES.s27`:
```js
        s27: {
          note: 'Tower III, the Kaleidoscope Lantern. A round gallery thirty paces above the stage, eight arches, and Aurelia’s iron pin still in the gears. Silvia rocked it free, found the lily over the north arch, and set the five prisms until the light spelt its word on the passage dial.',
          quote: 'North. For once, the needle and the light agreed.',
          earned: ['Fragment VIII of the mirror', 'Aurelia’s iron pin', 'A note under a stone: “The last door does not need me. Walk.”'], sketch: T + 'kaleidoscope_lantern_preview.webp'
        }
```
If `order_kaleidoscope_lantern_answer === 'seen'`, add to `earned`: `'A second word, through the cracked lens: ANSWER'`. Only if the page builder accepts a function; otherwise leave it out.

`previously.js` → `s27`:
```js
        s27: 'High under the dome of Tower III, Silvia freed Aurelia’s old pin from the gears of the Kaleidoscope Lantern, turned its amber light to the northern angle, and read the word of the light on the passage dial. The door to the northern terrace opened, and the eighth piece of the mirror was hers.'
```
**Notebook clue:** the room calls `window.EclipseNotebook.clue('note3')`. The notebook needs the text of `note3`: “Pope-E’s third note, under a stone on the northern terrace of Tower III: ‘The last door does not need me. Walk.’ Sealed with a circle cut by a line.”

## 6. Sound

`ambience.js` `BEDS`:
```js
        'modal-kaleidoscope-lantern': { name: 'the lantern gallery', drone: [0.05, 65.4, 98], drips: [0.04, 0.12], music: 'stage' },
```
(no wind/rumble/crackle layers). The room calls `amb.intensity(0.35 / 0.45 / 0.6)` as the parts open.

`game-radio.js`: add `'modal-kaleidoscope-lantern': 1` to `STAGE`, and to `OPEN`:
```js
        'modal-kaleidoscope-lantern': ['We are thirty paces above the stage, Silvia, and the lantern is right in front of me. Guide my hands.',
                                       'Eight arches, one light. Aurelia knows which one. So does your page.']
```
The shared `MISS` and `IDLE` stage lines fit. If the lead wants room-specific lines:
- After 1 miss: “The glass is old and patient. So am I.”
- After 3 misses: “Read the carvings over the arches with me, Silvia, one by one.”
- After 5 misses: “Ask me for a note if you want one. There is no shame in a lantern that needs two pairs of eyes.”
- When she is silent: “I am holding the brass ring, Silvia. It is cold. Tell me which way.”

SFX the room uses, all existing kinds: `groan`, `ringGrind`, `click`, `shimmer`, `brassTurn`, `archLock`, `bell`, `wrong`, `lens`, `scaleChime`, `starAlign`, `tick`, `reveal`, `win`, `whoosh`, `flame`, `altarOpen`, `hatchOpen`.

## 7. Field Wire beats (steps 61–64)

- **On the way in (61–62):** the last stair of Tower III climbs above the fly loft and comes out on the south side of a round gallery under a coffered dome. It is about thirty paces above the bare stage, and the ghost light still burns down there. Eight arches ring the gallery. Over each one is a carving: a lily over the north arch, a cross over the east, eight-pointed stars on the others. The stair itself is the south arch. In the middle, over the void, the Kaleidoscope Lantern hangs on a chain from a timber beam, with two iron counterweights on pulleys. A catwalk leads out to it. It has eight sides of coloured glass, one of amber, a toothed outer brass ring, and five little quartz prisms on the amber face. In 56 years the drum has drifted round on its chain, and its amber face points at the east arch. Aurelia lights the wick, the first flame in it since 1970, and shakes her head: that is not where she left it. Iron pin in the gear train on Hermes's side, black with dust (Hermes saw it there in 1998: page 25A).
- **In the room:**
  - Silvia rocks the ring until the pin rises, and Hermes lifts it out. Freed, the wound-up drum spins round on its own, "like a music box let go", and scatters the prisms.
  - She sends the light to the lily. The ring locks with a deep note, and five coloured rays fall on the bronze passage dial of the north door. Aurelia walks round the gallery to stand by it.
  - She sets the prisms, and the dial reads **NORTH**. The five bolts slide back, a drawer in the lantern's base opens with Fragment VIII, and the door opens onto the northern terrace.
  - With the Spectacles she also saw **ANSWER**, fainter, on the six windows of the lintel. Hermes writes it down. Aurelia saw it too and "did not say what it opens".
- **What they hold at the end:** Fragment VIII, Aurelia's iron pin (she put it into Hermes's hand without a word), and Pope-E's third note.
- **The Mirror Speaker:** her reflection is rendered by `EclipseMirrorSpeaker.render(47, …)`, whatever line is defined for node 47. Suggested, if none exists: in the amber glass of the lantern, for a moment, a woman in grey: “The light remembers its angle. So do I.” (She never says theatre or ballet.)
- **Trace:**
  - **Aurelia:** the iron pin of 1970, in the gear train on the south side of the lantern (where Hermes stands).
  - **Pope-E:** note 3, under a small stone on the north balustrade of the terrace, to the right of the little bronze lamp. Its text is “The last door does not need me. Walk.”, sealed with a circle cut by a line. It does not say who he is.
- **On the terrace (63, “The Terrace Under the Stars”, 25B):** a cold, clear night and a crescent moon. Across the gorge a line of torches climbs a winding path toward the ice, and above it the peak of Tower I shows one lit window in the observatory dome. A brass telescope stands on a tripod. They sit in their coats. Aurelia watches the torches and does not speak.
- **Telemetry (64):** «THE LANTERN TURNED NORTH · THE PRISMS ALIGNED · FRAGMENT VIII SET · 8 / 9»

## 8. Tester and smoke

- Tester `jumpTo('s27')`, keys that mark the room played (hub-core line ~1117, `keys: []`):
  `order_kaleidoscope_lantern_completed = 'true'`, `order_kaleidoscope_lantern_pin = 'true'`, `order_kaleidoscope_lantern_north = 'true'`, `order_kaleidoscope_lantern_ring = '0'`, `order_kaleidoscope_lantern_prisms = '[3,3,3,3,3]'`, `order_kaleidoscope_lantern_howto = 'seen'`, `order_kaleidoscope_lantern_cine_intro = 'seen'`, `order_kaleidoscope_lantern_cine_outro = 'seen'`.
- Optional keys: `order_kaleidoscope_lantern_answer = 'seen'` (D-24) and `order_kaleidoscope_lantern_key_used = 'true'`.
- Hint fail counters: `order_hint_s27-pin_fails`, `order_hint_s27-angle_fails`, `order_hint_s27-word_fails`.
- **Smoke:** `scratch/verifications/stage_build/s27/smoke_section.py` has `test_kaleidoscope_lantern` and `test_kaleidoscope_lantern_key`. They use the smoke's `new_page`, `check`, `BASE`, `DESERT_BASE`, `DESERT_DONE`, `ORACLE_SEED_EXTRA` and `WIRE_PASSED`.
  - They need `time` and `json`, which are already imported.
  - Add `"order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_outro": "seen"` to the `cine_seen` defaults in `new_page`, if the lead prefers.
  - The pause is tested through `order_journal.s26.at`. That assumes `EclipseStagePause` counts from the journal entry of the game with flag `order_hall_of_mirrors_completed` (id `s26`).
  - Both sections pass against the harness (see the report).

## 9. New lore for the Operator's approval

- **The room:**
  - It is a round gallery of eight arches under a coffered dome with an oculus, about thirty paces above the stage, reached by the last stair on its south side.
  - The arches are carved with wind-rose signs: a lily for the north, a cross for the east, stars on the others.
  - The lantern hangs on a chain from a timber beam, with two counterweights, over the void. It has a catwalk, eight sides of coloured glass and one amber side.
- **The drum and the light:**
  - Over 56 years the drum drifted to the east arch.
  - The gear train was wound tight, so freeing the pin makes the drum spin round and scatters the prisms.
  - The Lutenist's Key fits the gear train and stays in the lantern (spent).
- **The passage dial:** a bronze dial with five tracks and a golden band, set over the north door (“the door to the northern terrace”). The door has five bolts and a lintel with six small windows where ANSWER appears through the cracked lens.
- **The drawer:** a little drawer in the lantern's base holds Fragment VIII. “The lantern held its secret since 1970.”
- **The terrace:**
  - A crescent moon.
  - A line of torches climbing a winding path across the gorge toward the ice and Tower I.
  - One lit window in the observatory dome of Tower I. This is the Astrolabe's home; nothing says who lit it.
  - A brass telescope on a tripod, and a small bronze lamp on the balustrade.
- **Aurelia:**
  - She lights the wick.
  - She reads the letters with her finger.
  - She gives the pin to Hermes without a word.
  - She “saw ANSWER too and did not say what it opens”.
- **The Compass line:** “For once, north is exactly what we need.”
- **The later use of the pin at Tower I:** a dome gear pinned the same way. The clause that the pin came from the observatory's forge is optional.
- **Dialogue:** all of Hermes's lines in the room and the radio lines above. The Mirror Speaker line suggested in §7.

## 10. Open questions and risks

- **The word:**
  - NORTH comes from A-21. The paper prints no word, so nothing on 25A contradicts it.
  - The puzzle's reasoning (north = lily, opposite the stair) relies on the web's carvings plus the paper's “northern angle”. 25A does not draw the gallery. If the Operator wants the paper to carry the lily, that is a reprint, so it is not needed.
- **D-24:** ANSWER is shown only with `servant_spectacles`, and the flag is `order_kaleidoscope_lantern_answer = 'seen'`. The Vault must read that flag for “the key is the one she answers to”. A player without the Spectacles never sees ANSWER: the Vault must not depend on it.
- **The Lutenist's Key is spent.** If S23's design wants the key back later, keep it (one line in `useKey()`).
- **`EclipseMirrorSpeaker.render(47, …)`** is called. If the speaker module has no line for 47, the box stays empty (`.lantern-speaker:empty` hides it).
- **The thumbnail** `kaleidoscope_lantern_preview.webp` is taken from the probe; replace it if a better frame is wanted.
- **Ambience BEDS** keys by modal id; until the lead adds the bed, the room plays whatever bed is default.
- **Cost:** about 260 instanced and plain meshes; 60 fps in headless Chromium at 1440×900 (one post-processing composite). `lowPower` halves the stars, the dust and the shadow map.
- **`item_lutenist_key.png` 404:** while S23's `lutenist_key` entry is missing from `SATCHEL_RELICS`, the relic tray falls back to a `.png` path that does not exist. The 404 disappears once S23's relic entry is integrated with its `.svg`. The `35b` smoke tolerates exactly that one 404.
