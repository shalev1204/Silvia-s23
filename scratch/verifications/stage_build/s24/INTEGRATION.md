# Station 24 · The Fly Tower: integration notes for the lead

Node 44 · flag `order_fly_tower_completed` · modal `#modal-fly-tower` · hook `window.__flytower` · printed game page 22A “The Fly Tower” (story face 22B “The Ashes Before Christ”) · glyph **Y** · Fragment **V**.

Solution (for the lead only, never in player text): **Part I**: the plumb-bob must come to rest on **38°**. The room accepts 37, 38 or 39 (`|rest − 38| < 2`). **Part II**: the curtain weighs **XIV = 14**. A sandbag is III = 3 and an iron ingot is V = 5. The only load that matches is **3 sandbags + 1 ingot**. Five sandbags and three ingots lie on the floor.

## 1. index.html

- **Modal:** paste `scratch/verifications/stage_build/s24/modal.html` as is, next to `#modal-automaton-orchestra`.
- **CSS:** add at the end of `<head>`, after the S23 links:
  ```html
  <link rel="stylesheet" href="./hub/css/stations/s24-fly-tower.css">
  <link rel="stylesheet" href="./hub/css/stations/s24b-fly-3d.css">
  ```
- **Script:** add after the S23 script. No data script is needed; it reads `window.STAGE_MIRROR` from `assets/js/stage-mirror-data.js`, which is already loaded.
  ```html
  <script src="./hub/js/stations/s24-fly-tower.js"></script>
  ```
- **Offline list:** `assets/items/item_mirror_fragment_5.svg`, `assets/items/item_brass_plumb_bob.svg`, `assets/thumbnails/fly_tower_preview.webp`.
- **Opening the room:** it registers `window.STAGE_OPENERS[44]` and `window.STAGE_CARDS[44]`. `canOpen()` requires `order_automaton_orchestra_completed`, `EclipseStagePause.remaining(44) == 0` and `EclipseSheetSeals.missing(44) == ''`. The admin tester always opens it.
- **hub-core `JOURNAL_SHEETS`:** needs `'22A'` so that the 📖 pill opens “The Fly Tower”. The modal's pill is `data-sheet="22A"`.

## 2. Relics (hub-core.js)

`SATCHEL_RELICS`, next to `mirror_fragment_3` / `_4`:
```js
        mirror_fragment_5: {
          id: "mirror_fragment_5",
          name: "Fragment V of the Mirror · The Fly Tower",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_5.svg",
          origin: "The Fly Tower · Tower III · Station 24",
          summary: "A tall shard of silvered glass with a stair of white stone in it, and a lamp above the stair.",
          lore: "It lay in a slot of the sill under the iron curtain, wrapped in grey velvet, and the slot opened only when the curtain rose. Five of nine."
        },
        brass_plumb_bob: {
          id: "brass_plumb_bob",
          name: "The Brass Plumb-Bob",
          category: "Instrument of the Order",
          image: "assets/items/item_brass_plumb_bob.svg",
          origin: "The clinometer of the Fly Tower · Tower III · Station 24",
          summary: "A heavy brass bob on a waxed line, turned like a spinning top, with the eclipse of the Order engraved on its belly.",
          lore: "It hung from the star of the clinometer and found the true vertical while the knives worked above. Hermes unhooked it when the curtain had risen: a tower that has lost its line will need one."
        },
```
`RELIC_EXTRAS`:
```js
        mirror_fragment_5: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "A stair of white stone under a lamp · it was waiting under the iron curtain.",
          hermesNote: () => "Five of nine, Silvia. More than half the mirror is ours now."
        },
        brass_plumb_bob: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "The eclipse of the Order on its belly · it always finds the floor.",
          hermesNote: () => "Hold the line still and it will tell you which way is down, even in the dark. We will need that again."
        },
```
- **Derived-flag list** (line ~7917): add `['order_fly_tower_completed', 'mirror_fragment_5']`. The plumb-bob is added to `order_inventory_relics` by `window.addRelicToInventory('brass_plumb_bob')` when the room is won. If the lead prefers a derived flag for it too, the pair is `['order_fly_tower_completed', 'brass_plumb_bob']`.
- **Satchel list** (line ~7939) and **`mirrorOwned`** (line ~8361): add `'mirror_fragment_5'`. Add `'brass_plumb_bob'` to the satchel list.
- **`WIRE_FINAL_RELIC`:** `<debrief step of S24>: 'mirror_fragment_5'`. By the S22 pattern (44 for Fragment III) that is 52 if S23 ends at 48. Check this against the S23 agent's step numbers.
- **Later use of the plumb-bob (proposal):** the Alignment of the three Towers in the Vault. It gives **the vertical of Tower I**: hung from the Alignment frame, the bob marks the true line on which the Tower I marker must stand. In RelicUse terms: `RU.ask({ want: 'brass_plumb_bob', ... })` when the Tower I disc must be set upright, then `RU.spend('brass_plumb_bob', { tag: 'Tower I stands true', lore: '...' })`.

## 3. Hints (in s24-fly-tower.js; for review)

**`s24-level`**, title "where the bob must settle", anchored to `#fly-level-feedback`. A fail counts when the bob settles still within 8° of the mark (and not twice in a row on the same value), and on a curtain that falls while the brake is on.
1. Open the page “The Fly Tower”, Silvia, and read the first box, the one about the clinometer and the safety brake. It says on which mark of the bronze arc the plumb-bob must come to rest.
2. As you come near that mark, turn the wheel one step at a time and then let go. The bob swings for a moment; the ring round the brass star fills while it hangs still. Only a still bob counts.
3. The mark is written out in words in that first box, not in figures, and the field note at the bottom of the page says it again. If a cut jolts the arc, the number over it shows how far it moved: turn back the same number of steps.

**`s24-weigh`**, title "the weight of the curtain", anchored to `#fly-weigh-feedback`, active once the brake is off. A fail counts each time the load goes past the plate.
1. The bronze plate on the curtain gives its weight in the old numbers. The west cradle must weigh exactly the same: no more, and no less.
2. Look at the stamps: every sandbag is stamped III, and every iron ingot V. Add them up as you load, and take one out if you pass the number on the plate.
3. Look at the cradle drawn on the page “The Fly Tower”: Serlio and Sabbatini drew it already loaded. Count what lies in it, and load ours the same way.

Aurelia's panel line at level ≥ 2: "✦ Aurelia: the bob does not lie, Silvia, but it needs a moment of stillness to speak." (Part I) / "✦ Aurelia: count in the old numbers. The plate and the stamps speak the same tongue." (Part II).

The mark (38) never appears in the hints or the UI. Level 3 of `s24-weigh` points to the drawing on the paper; it does not give the load. **Check:** if the drawn cradle on 22A does not show the load, replace hint 3 with: "Fourteen is not a number of sandbags alone. Try one iron ingot, and fill the rest with sandbags." That one gives the answer away, so I prefer the paper.

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `stage`)

```js
        {
          id: "inq-fly-clinometer",
          title: "Why must the plumb-bob hang still?",
          category: "Tower III",
          group: "stage",
          answer: "A plumb-bob is the oldest tool of builders: a weight on a line always points to the centre of the Earth, so the line is the true vertical. Serlio and Sabbatini hung one from the beam of the fly tower over a bronze arc of degrees. When the beam tilts, the arc tilts with it and the line does not, so the mark under the line tells how far the beam leans. A swinging bob tells nothing; a still one tells the truth. The page “The Fly Tower” says which mark lets the safety brake go."
        },
        {
          id: "inq-fly-cradle",
          title: "What was under the iron curtain?",
          category: "Tower III",
          group: "stage",
          answer: "When the west cradle weighed exactly what the bronze plate said, the iron curtain rose into the tower by itself, the way theatre scenery has always flown: a counterweight for every load. Under it, in a slot of the stone sill, lay Fragment V on grey velvet: a stair of white stone, and a lamp above it. On the oak of the cradle Aurelia found her own chalk from 1970: three strokes, three strokes, three strokes and a V. She had loaded it the same way, long before the Ashes came."
        },
```
- **Requirements:** `'inq-fly-clinometer': 'orchestra'` (Station 23 won: the question is there on the way into Station 24) and `'inq-fly-cradle': 'flytower'`. Add `flytower: { key: 'order_fly_tower_completed', label: 'Station 24' }` to the requirement keys. If the S23 agent did not add `orchestra`, use `orchestra: { key: 'order_automaton_orchestra_completed', label: 'Station 23' }`.
- **Current stage tags:** add both ids to the Stage line of `isInquiryStageRelevant`.

## 5. Notebook

`field-journal.js` → `PAGES.s24`:
```js
        s24: {
          note: 'Tower III, the Fly Tower. The Ashes were cutting the lines of the iron curtain over our heads, one by one. Silvia read the arc, settled the bob, and counted out the weight in the old numbers. The curtain went up like a breath.',
          quote: 'A still bob tells the truth. A swinging one only tells you that you are in a hurry.',
          earned: ['Fragment V of the mirror', 'The brass plumb-bob', 'Aurelia’s tally on the cradle: III · III · III · V, 1970'], sketch: T + 'fly_tower_preview.webp'
        }
```
`previously.js` → `s24`:
```js
        s24: 'Under the fly tower of Tower III, Silvia settled the plumb-bob on its mark while the Ashes cut the lines above, and weighed the west cradle against the iron curtain. It rose, and the fifth piece of the mirror lay in the sill beneath it.'
```
Hermes also calls `window.EclipseNotebook.clue('chief_walk')` when she shows the raiders' survey to their chief (A-56 (4)). The notebook needs a `chief_walk` clue text, for example: "Their chief on the gallery of the Fly Tower. The way he walks: I know that walk. I cannot think from where."

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle noise layers):
```js
        'modal-fly-tower': { name: 'fly tower', drone: [0.05, 65.4, 98], drips: [0.05, 0.15], music: 'stage' },
```
The room also sets `EclipseAmbience.intensity()`: 0.3 while the knives wait or in the mode without the clock, rising to 0.72 as the lines are cut, and 0.65 at the end.

The room's own cues go through `EclipseAmbience.sfx`:
- `tick` for each degree of the wheel, throttled to one every 45 ms
- `brassTurn` and `archLock` when the brake lets go or bites
- `chalkScratch` when a knife is set to a line
- `crack` + `thud` for a cut
- `stone` + `thud` when the curtain slams
- `groan` for an overload
- `scaleChime` / `thud` / `stone` when weights land
- `win` + `stone` (3 s) as the curtain rises
- `shimmer` for the reward

Every cue degrades silently if it is missing. The whole path works with the sound off.

`game-radio.js`: add `'modal-fly-tower': 1` to `STAGE`, and to `OPEN`:
```js
        'modal-fly-tower': ['Ropes everywhere, Silvia, and knives somewhere above them. I have my hand on the wheel. Tell me when to stop.',
                            'The curtain is lower than it was a minute ago. Steady. Steady is faster than quick.']
```
The general `stage` lines cover misses 1, 3 and 5 and the idle line. If the lead wants room-specific lines:
- after fail 1: "The bob is honest. It just wants a moment to make up its mind."
- after fail 3: "Count the steps back, Silvia. I will turn as slowly as you like."
- after fail 5: "Aurelia says the old stagehands whistled while they waited for the bob. I cannot whistle. I will hum."
- silence: "I am holding the wheel. The knives are not, I hope. Take your time."

## 7. Field Wire beats (facts for the lead's voice)

**On the way in.** From the Automaton Orchestra they climb a service stair behind the boxes and come out on the stage of Tower III. The iron (safety) curtain is down to about a third of the proscenium. Above it the fly tower rises into the dark: ropes, pulleys, two old painted skies (one of clouds, one of stars with the eclipse disc). Up on the east fly gallery are three of the Ashes, grey robes and wraps, with a brazier, cutting the six east lines of the curtain one by one. Their chief has a soot mask with a pale circle cut by a line. He never harms anyone, never speaks, and lifts one hand when they must haul the curtain back up.

**In the room.** Serlio and Sabbatini's double lock:
- **The balance.** A bronze arc of degrees hangs from a star on the tie-beam. A brass plumb-bob hangs on a line, and a levelling wheel tilts the arc through a drum. When the bob settles still on the mark the page gives, the pawl jumps off the drum and the brake lets go.
- **The weight.** The west cradle must weigh what the bronze plate on the curtain says (XIV). The sandbags are stamped III and the iron ingots V. Aurelia hands the weights; Hermes loads.
- **The cuts.** One every 20–30 s. Each drops the curtain by a hand and can jolt the bob off its mark, which brings the brake back. If all six go, the curtain slams to the boards a stride from Hermes. Nobody is hurt. The chief lifts a hand, and the Ashes haul it back up and splice the lines, "as if it were a game".
- **The chief (side quest A-56 (4)).** Showing him the raiders' own copy of the survey (`raiders_survey`) makes him go still and lift a hand, and the knives slow (×1.8). Hermes: "I would know that walk anywhere. I cannot think where from."

**At the end.**
- The curtain rises "like a breath". The cradle sinks into its well. The chief lifts a hand and the Ashes melt back into the grid. Beyond the curtain an empty hall with red seats and a cold chandelier comes alight.
- A slot in the stone sill under the curtain opens: **Fragment V** on grey velvet (a stair of white stone, a lamp above it).
- **Aurelia's trace** is on the front rail of the west cradle, on the oak: in pale chalk, **"III · III · III · V"** and **"A. 1970"**. She lays her hand on it: "Nineteen seventy. I counted them out myself."
- **The object.** Hermes climbs to the beam and unhooks the **brass plumb-bob**: "A true vertical. We will need one again."
- **They hold:** Fragment V, the brass plumb-bob, and the glyph Y.

**The Mirror Speaker's reflection** (never seen, only reflected): as the curtain rises, in the polished bronze of the weight plate, for an instant, a grey dress and a hand that draws one straight line under the number. When Hermes looks up, there is nobody there.

**Final telemetry line:** «THE CURTAIN ROSE · 38° · XIV IN THE CRADLE · FRAGMENT V SET · 5 / 9»

## 8. Tester and smoke

**Tester entry** (`STAGE_TESTER_ROOMS` / the s20–s22 list shape):
```js
          {
            id: 's24', tag: 'Station 24', label: 'The Fly Tower · Tower III', flag: 'order_fly_tower_completed', built: true,
            complete() { set('order_fly_tower_completed', 'true'); },
            reset() { dels(['order_fly_tower_completed', 'order_fly_tower_calm', 'order_fly_tower_chief', 'order_fly_tower_falls', 'order_fly_tower_time', 'order_hint_s24-level_fails', 'order_hint_s24-weigh_fails', 'order_stage_pause_skipped_45', 'order_speaker_line_45']); }
          }
```
Keys the room writes:

| Key | Meaning |
|---|---|
| `order_fly_tower_completed` | the win |
| `order_fly_tower_calm` | `true` while in the mode without the clock |
| `order_fly_tower_chief` | `shown` once the survey has been shown |
| `order_fly_tower_falls` | curtains that fell |
| `order_fly_tower_time` | seconds played |
| `order_fly_tower_howto` | `seen` |
| `order_fly_tower_cine_intro` | `seen` |
| `order_hint_s24-level_fails` / `order_hint_s24-weigh_fails` | hint-ladder fails |

Relics go to `order_inventory_relics`, and the glyph is granted through `EclipseGlyphCard.grant('Y', 's24')`.

**Smoke:** paste `scratch/verifications/stage_build/s24/smoke_section.py` (`test_fly_tower(browser)`). It seeds S23 as won, with the film and how-to seen and `raiders_survey` in the satchel. It opens the room through `STAGE_OPENERS[44]` and plays:
- a near miss (43)
- the keys
- the brake
- a cut that relocks
- the chief
- an overload
- the win, the reward and the glyph

For `new_page`'s `cine_seen` list, add `"order_fly_tower_cine_intro": "seen", "order_fly_tower_howto": "seen"`.

**Hook:** `window.__flytower`:
- state: `.state()`
- moves: `.turn(d)`, `.level(v)`, `.add('s'|'i')`, `.take(i)`, `.calm(on)`, `.cutNow()`, `.askChief()`
- time and frames: `.advance(sec)` (steps the sim at 1/30 s), `.frames(n)`
- world: `.world()`, `.gfx()`, `.screenOf(x,y,z)`, `.wheelAt()`, `.weightAt(kind)`, `.cradleAt()`
- film and reward: `.cine()`, `.skipCine()`, `.showReward()`, `.rewardOpen()`
- `.settle()`

## 9. New lore for the Operator's approval

**Places and props**
- The fly tower interior: a tie-beam with four boxwood pulleys; a levelling wheel with brass grips on an oak post; a drum with iron teeth and a pawl (the safety brake); the bronze arc on a star pivot; two old painted drops (clouds, and stars with the eclipse disc); the empty hall beyond, with red seats, two tiers of boxes and a chandelier.
- The iron curtain carries a faded painted eclipse medallion of the Order, and a bronze plate with "XIV".
- Six east lines on a pin rail on the east fly gallery; the Ashes' brazier up there.
- Fragment V lay in a slot of the stone sill under the curtain, wrapped in grey velvet.

**The Ashes and their chief**
- The slam-and-haul-back: the Ashes raise the curtain again and splice the lines when it falls ("they want to watch you try again").
- The chief's soot mask with a pale circle cut by a line (his seal, as approved), worn on the gallery.
- Hermes's line "I would know that walk anywhere. I cannot think where from." The idea is approved (A-56 (4)); the wording is mine.

**Aurelia**
- Her chalk "III · III · III · V" and "A. 1970" on the front rail of the cradle. Her line: "Nineteen seventy. I counted them out myself."
- Her panel lines at hint level 2 (section 3).

**The plumb-bob and the reflection**
- The plumb-bob has the eclipse of the Order engraved on its belly.
- Hermes unhooks it: "A true vertical. We will need one again."
- The Mirror Speaker's reflection in the bronze plate (section 7).

**The opening film**
- "Above the stage of Tower III the fly tower climbs into the dark…"
- "Up on the east gallery the Ashes have cut the iron curtain loose…"
- "Serlio and Sabbatini left a double lock…"

**The closing film**
- "…rows of empty seats wait in the dark, and a cold chandelier comes alight."

## 10. Open questions and risks

- **Not checked against the paper.** I did not see the printed 22A. Three things come from the approved design only: the field note "Set the balance first; weigh the cradle second.", the mark written in words in the first box, and the cradle drawn loaded. Hint levels 1 and 3 of both ladders refer to them. Please check them against the paper.
- **The survey is not spent.** I chose to keep `raiders_survey` after it is shown to the chief, since it may be wanted again in the Vault or by the Pope-E reveal. If it should be spent, add `RU.spend('raiders_survey', {tag: 'Shown to their chief', lore: '...'})` in `showChief()`.
- **Knives against a slow pace.** The clock starts at the first turn of the wheel, not at opening. It pauses while the film, the how-to, the satchel tray or the reward is open, or the modal is closed.
- **A fresh attempt on every visit.** A visit that closes before the win starts fresh next time: the curtain is where the Ashes left it and the cradle is empty. Only the win, the falls and the time are kept.
- **`WIRE_FINAL_RELIC` step number.** It depends on the S23 agent's step numbers (my guess is 52).
- **The `chief_walk` clue.** `EclipseNotebook.clue('chief_walk')` is called defensively. If the notebook has no such clue, nothing happens.
- **Draw calls.** The FX kit renders through post, so `renderer.info.render.calls` reads 1 at the end of a frame. The scene uses instancing for the grid, ribs, seats, balusters, pins and drum teeth, and the measured frame rate was 60 fps in headless Chromium at 1440×900.

## 11. The gesture of the room: THE HAUL (press and hold) · A-61 block 3

Only `s24-fly-tower.js` and `s24b-fly-3d.css` changed; `index.html` is untouched (the two How to play lines are rewritten from the script).

- **What it is.** While her hand holds a rope, it runs; when she lets go, the pawl drops and nothing is lost.
  - *Part I:* a new **hand-line** hangs from the beam east of the wheel: an endless loop with two legs (`HLINE`). Holding one leg turns the arc back, the other turns it on: one tooth at once, then 4 to 9 teeth a second as the weight comes on. A short press is exactly one degree.
  - *Part II:* a **whip** (jib, block, hook) stands by the west cradle (`HOIST`). Holding a sandbag hauls it into the cradle in 1.0 s, an ingot in 1.65 s. Let go halfway and it hangs on the ratchet; hold it again and it goes on. A weight in the cradle still comes out with one click.
  - The mark (38, ±1), the masses, the plate, the clock, the flags and the relics are untouched. The curtain still rises by itself.
- **What left the scene:** dragging a weight to the cradle and clicking a floor weight to load it at once (the hold replaced both). The wheel drag, the panel buttons, the keys (arrows, 1, 2, Backspace) and the calm panel are as they were.
- **New key:** `order_fly_tower_gesture_seen` = `line` | `hoist` | `seen`. Add it to the tester's `reset()` list for s24.
- **Hook, added:** `__flytower.haul()` → `{ line, hoist: { i, kind, u, hold } | null, seen, ghost, loop, loopReady }`; `__flytower.lineAt(dir)` → a world point on a leg (`-1` back, `+1` on) for `screenOf`.
- **Sound:** `rope_cut` on a cut, `counterweight_thud` on every weight that lands (both through `StageFrame.sound`, synth cue behind). `rope_creak` and `pulley_run` are looped for as long as she holds, so the script decodes those two files itself (same URLs, second AudioContext, honours the Hub's mute); until they are decoded, one `StageFrame.sound('rope_creak')` or `brassTurn` answers.
- **Also:** the victory card and the shard in the sill now show the photograph of Fragment V (`item_mirror_fragment_5.jpg`; `StageMirror.photo(4)` on the 3D shard), with the old drawing as fallback.
- **Smoke:** `smoke_gesture.py` → `test_fly_tower_gesture(browser)`; `python3 scratch/verifications/stage_build/s24/run_smoke_section.py [PORT] [room|gesture|both]` runs it with the room's own section. Probes: `gesture_probe.py` (Mac + phone with touch; `S24_CALM=1` reduced motion, `S24_CLOCK=1` with the knives), `gesture_old_ways.py`.
