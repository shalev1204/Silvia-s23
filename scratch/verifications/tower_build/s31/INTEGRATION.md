# Station 31 · The Alignment (node 51) · integration notes for the lead

Files (all new): `web/hub/js/stations/s31-alignment.js`, `web/hub/css/stations/s31-alignment.css`,
`scratch/verifications/tower_build/s31/` (`modal.html`, `manifest.json`, `probe.py`, `smoke_section.py`, `run_smoke_section.py`,
`look.py` (a quick look while building)). No existing file was changed. No art file was written: the terrace, the Astrolabe,
the man in the mask and the two relic pictures are drawn in the script.

Flag `order_alignment_completed` · opener `window.PEAK_OPENERS[51]` (also `window.openAlignmentModal`) · card
`window.PEAK_CARDS[51]()` → `{ title, sub, state: 'open' | 'won' | 'shut', note }` · hook `window.__alignment`.
Door: tester, or `order_burnt_chart_completed` and `EclipsePeakWatch.remaining(51) === 0`. No seal.
Map path: the room only ever calls `switchMapPath('peaks', true)` and looks for `#peaks-map-canvas-wrap` (both guarded).

**The bridge memory.** When the pin goes into a ring for the first time (`order_alignment_memory` not `'seen'`), the room
sets its phase to `'memory'`, shakes for about three seconds, and calls exactly:
```js
window.BridgeMemory.play({ onDone: done })      // done(res) is safe to call once; a second call is ignored
```
`res` may be `{ throws }` (kept in `order_alignment_memory_throws`). On `done` the room writes `order_alignment_memory = 'seen'`,
goes back to the terrace, and Aurelia lays her disc. If `window.BridgeMemory` or `.play` is missing, or `play` throws, the
room shows its own stand-in over the stage (`.alignment-memory`: white, three lines, a button “Come back to the terrace”).
While the phase is `'memory'` the room's own clocks stand still and its Escape handler leaves the key alone (unless the
stand-in is up). The memory should draw itself above everything in the modal (the room does not hide its stage), and the
room lets wheel/touch events through for an element with class `bridge-memory`. If the visit is closed during the memory,
the pin is kept and the next visit starts the tremor and the memory again.

## 1. index.html

In `<head>`, with the other station styles:
```html
  <link rel="stylesheet" href="./hub/css/stations/s31-alignment.css">
```
The modal: the whole of `scratch/verifications/tower_build/s31/modal.html`, with the other game modals (before
`./hub/js/hint-ladder.js`). It carries `is-peak-room`, `data-peak-node="51"` and ids prefixed `alignment`.
The scripts, after the Station 30 script (the memory before the room, so that `window.BridgeMemory` is there):
```html
  <script src="./hub/js/stations/s31b-bridge-memory.js"></script>
  <script src="./hub/js/stations/s31-alignment.js"></script>
```
No data script: 354 and 41 (`tower_data.json → towers`) are two constants at the top of the station.
`sw.js` / the offline list: the two files above. Art the room would use and does not ask for yet: `./assets/items/item_astrolabe.jpg`,
`./assets/items/item_ash_mask.jpg` (add each id to `RELIC_PHOTOS` at the top of the script when its picture is in
`web/assets/items/`; until then the room draws both pictures on a canvas and asks nothing of the server), and
`./assets/journal/the-burnt-chart.webp` (asked only when `TowerDome.art.pages` is true).

## 2. Relics (hub-core.js)

```js
        astrolabe: {
          id: "astrolabe",
          name: "The Astrolabe",
          category: "Instrument of the Order",
          image: "assets/items/item_astrolabe.jpg",
          origin: "The roof terrace of the Alpine Observatory · Tower I · Station 31",
          summary: "The stolen instrument of the Order: three brass rings over a frame cut in degrees, a sighting rule and a plumb line. It measures six stars by itself.",
          lore: "Taken from the observatory in the spring of 2026 and carried across the desert ahead of Hermes. On the roof terrace of Tower I Silvia set its three rings true at one moment, against a hand that kept moving them, and lifted it from the stone. Its rule had already swung by itself, and pointed down into the gorge."
        },
        ash_mask: {
          id: "ash_mask",
          name: "The Mask of Ash",
          category: "Trace of the Ashes",
          image: "assets/items/item_ash_mask.jpg",
          origin: "The empty pedestal · the roof terrace of Tower I · Station 31",
          summary: "A calm mask of blackened silver, with closed eyes and no mouth. The seal of the Ashes, a circle cut by a line, is engraved small on its brow.",
          lore: "The man in the mask never spoke on the terrace and never came closer. When the three lines met he took the mask off, set it down on the stone where the Astrolabe had stood, and went down the gorge stair with his lantern, without turning round."
        },
```
Both are granted when the Astrolabe is lifted (`addRelicToInventory`, if it is there) and shown one after the other with
`openItemAcquiredModal` when she leaves by the reward. The satchel should also derive them from the flag:
`['order_alignment_completed', 'astrolabe'], ['order_alignment_completed', 'ash_mask']`, and `INVENTORY_ORDER` gets them after `vow_chart`.
Until the definitions exist the room uses its own cards (`RELIC_DEF`).
**Later use:** `astrolabe` is carried down to the Fourth Door (its rule points at it); `ash_mask` holds the note of Wire 82
(guide §2.5). The room does not write what is inside the mask.

Relics used here (never a door; nothing is spent):
- `brass_plumb_bob` (Station 24): a press on the empty hook, or the panel's button, opens `RelicUse.ask` (“Hermes whispers”).
  Wrong relics get a line; the tray's cancel button is “Use Hermes’s own”. Not owned: Hermes's own is hung at once.
- `meridian_dial` (Station 28): a press on the empty seat of the middle ring, or the panel's button: the same tray.
  Not owned: Hermes's own needle “set by hand at three five four”.
- `aurelia_iron_pin` (Station 27): no tray. Aurelia lays it on the stone herself, from the satchel if Silvia owns it, from
  her hair if not.
- `twin_disc` (Station 25): no tray. Aurelia lays it over Hermes's disc after the memory.
- `vow_chart` (Station 30): it lies under the rings; “Read the chart under the rings” (button, key C, or a press on the
  centre once the bob is still) shows her line in a loupe.
Both tray relics are also registered with `RelicUse.register` (the Use button of the satchel works while the room is open).
What was lent is kept in `order_alignment_lent` (ids, comma-separated), in case the Wire wants to say so.
**Open:** the guide lists a relic `joined_discs`; this room neither grants it nor spends `twin_disc` (the Meridian Dial is
needed again in the Vault, so nothing is spent here). Say if the two discs should become one object in the satchel.

## 3. Hints (in the script; for review)

`s31-plumb` · “the plumb line” (a fail for each press that misses the bob, and for each ring let go after a real turn before the plumb is still):
1. Read the first line of the block “The Alignment” on your page, Silvia. One ring has no number at all.
2. The bob swings from side to side over the middle of the rings. Do not chase it. Wait where it will be: a small light wakes at the centre each time it crosses.
3. The plumb line first. Hang the bob, and press on it as it crosses the centre: the inner ring goes level, and only then do the two bearings stop lying.

`s31-rings` · “the two bearings” (active once the plumb is still; a fail for each ring let go more than 2° from its bearing after a turn of more than 12°):
1. Each ring has one mark, and the frame round them is cut in degrees, north at your side. The middle ring is the Stage Tower: your page gives its bearing, and the Meridian Dial remembers it.
2. Set the dial in the middle ring and turn the ring until its mark and the needle agree. The outer ring is the Sandstone Sanctuary: your page says where its bearing is written.
3. Forty-one is on the chart: Aurelia wrote it in the margin, and the chart lies under the rings. Middle ring 354, outer ring 41.

`s31-pin` · “the iron pin” (active after his first move; a fail each time his hand undoes a true ring while no pin is in):
1. He has two hands and so have you, Silvia, and there are two rings to keep. Something else must hold one of them.
2. Aurelia’s iron pin lies on the stone, at the corner of the pedestal. Drag it onto a ring that sits on its mark, and that ring is locked: he will not touch it.
3. Pin the middle ring. Set it true at 354 first, then drag the pin onto it. Then only the outer ring is left to defend.

(The prompt listed the third levels as “the plumb line first; pin the middle ring; 41 is on the chart”; here the second and
third are on the ladders they belong to: rings → 41, pin → the middle ring.)

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `peaks`)

```js
        {
          id: "inq-align-plumb",
          title: "Why must the plumb line be set first?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a bearing is an angle on a level plate, Silvia, and a plate is only level when something tells it where down is. The founders hung a bob over the centre of the Astrolabe for that. While it swings, the inner ring rocks on its pivots and every number on the frame is a little wrong, and wrong differently each moment. Still the bob and this tower is set: one line of the three, the one that goes straight down. The other two can only be trusted after it."
        },
        {
          id: "inq-align-mask",
          title: "Why did he move the rings, and never touch us?",
          category: "Tower I",
          group: "peaks",
          answer: "I have asked myself that every hour since. He had the Astrolabe for a season and could have kept it, or thrown it into the gorge. He set it on my pedestal instead, lit a lamp so that we would find it, and waited. He moved one ring at a time, slowly, so that you could see his hand. That is not how a thief behaves, Silvia. That is how an examiner behaves. One of his notes said the fourth door yields to no one but the key. I think he wanted to see the key turn."
        },
```
Unlock: the first when Station 31 has been opened once (`order_alignment_howto === 'seen'` or `order_alignment_plumb === 'still'`);
the second when `order_alignment_completed === 'true'`. (The second leans on the note of 22B; change it if Wire 82 says it better.)

## 5. Notebook

`field-journal.js` → `PAGES.s31`:
```js
        s31: {
          note: 'Tower I, the roof terrace, in snow. The Astrolabe on my pedestal, and across it a man in a mask who said nothing and moved one ring at a time. Silvia stilled the plumb line, set 354 and 41, and held one ring with Aurelia’s pin.',
          quote: 'Three lines, one point. He drew it for me once on a frosted window.',
          earned: ['The Astrolabe', 'The Mask of Ash', 'Where the rule points: under the first arch']
        },
```
(no preview image was made; `mac/14_three_lines.png` of the probe is the picture to take one from.)
`previously.js`:
```js
        s31: 'On the roof terrace of Tower I, Silvia set the three rings of the Astrolabe true at one moment while a man in a mask kept moving them. Three lines of light met, the rule pointed down into the gorge, and he left his mask on the empty pedestal.',
```

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle layers; the room is nearly silent):
```js
        'modal-alignment': { name: 'terrace at night', drone: [0.035, 55, 82.41], music: 'peaks', track: 'alignment' },
```
The room sets `EclipseAmbience.intensity()` to 0.2 + 0.1 for each ring that reads true, and 0.6 when it is won.

Recorded effects asked of `TowerFrame.sound` (each with a synth fallback through `EclipseAmbience.sfx`; everything heard is
also seen): `plumb_swing` (the bob hung; a miss), `plumb_still`, `dial_click` (every degree of a ring, stronger at every
fifth; the true-but-dark click of the outer ring), `ring_turn_loop` (a ring taken in hand; the rule swinging in the film),
`ring_true`, `ring_nudged` (his hand), `pin_set` (the dial seated; the pin in), `piece_set` (the pin laid on the stone),
`piece_lift` (the pin taken up), `tremor`, `knock_bronze` (her disc on his), `lines_meet`, `astrolabe_lift`, `mask_down`
(second shot of the closing film), `call_glass` (its last shot). With the sound off: the light at the centre when the bob
crosses, the mark of each ring alight, the read-out turning gold with “true”, his sand-glass, the three openings of the disc.

`game-radio.js` → add `'modal-alignment'` to the Tower I set. Hermes whispers here, and little:
```js
        'modal-alignment': ['Quietly, Silvia. He hears everything and answers nothing.',
                            'The plumb line first. Then the bearings. I will not speak unless I must.'],
```
After fails 1 / 3 / 5: 'Let the bob come to you.' · 'His hand is slow. Yours can be slower: there is no hurry in a true mark.' ·
'One ring can be held by something that is not a hand.' When she is silent: '…' (he says nothing: leave the radio empty here if it can be).

## 7. Field Wire beats (facts for the lead's voice; Wire 79–82)

- **On the way in.** The terrace stair opens from the chart room. The roof terrace is round, under old snow, a low wall
  with an iron rail, the brass dome behind them (north). They look SOUTH, the way they came. In the middle, a stone
  pedestal with the Astrolabe on it: a frame cut in degrees (north at their side), the mended chart inside the frame,
  three rings, the sighting rule lying east to west, a slender crane with an empty hook over the centre. On the far side:
  a tall still figure in a dark cloak and a calm mask of blackened silver (closed eyes, no mouth, the circle cut by a line
  small on the brow). One gloved hand rests on the frame. A lantern at his feet; a small sand-glass on the stone. To the
  south-east, a gap in the wall where a stair goes down into the gorge, onto the head of the Southern Bridge: dressed stone,
  two tiers of round arches, its central upper arch gone since 1971, the two halves reaching toward each other over the gap,
  snow on them.
- **In the room.** The plumb-bob is hung and stilled as it crosses the centre. The Meridian Dial rides the middle ring; its
  needle holds 354° while the ring turns under it. Each time his sand-glass runs out (25 s) his right hand moves one free
  ring 20° to 60° off its mark, slowly. Aurelia lays her iron pin on the stone: “It holds one ring. Only one.”
- **The pin.** When it goes in, the rock trembles, snow slides from the dome, Aurelia's hand goes to the rail → the memory.
- **After.** Nobody has moved. Aurelia looks at him a long moment and says nothing, and lays her bronze disc over
  Hermes's in the seat of the outer ring: three small openings, light in all three. Hermes: “Her disc. Over mine. I never
  knew she had cast one.” He moves the last free ring once and lays the sand-glass on its side.
- **The alignment.** With the three true he lifts both hands away and steps back: he had been standing exactly between
  the two bearings (174° and 221° from the pedestal), and the two lines of light pass on either side of him. The third
  line is the plumb line, lit, straight up and down. The rule lifts on its pin, swings to the south-east and tips down
  into the gorge: the last shot of the film flies out over the gorge to the broken bridge and down to the foot of its first
  arch, where a door is cut in the rock by the dry riverbed. Aurelia: “Three lines, one point. He drew it for me once on a
  frosted window.” Hermes: “The fourth door is under the first arch of the bridge, Silvia. It always was.”
- **What they hold at the end.** Silvia lifts the Astrolabe (`astrolabe`). Two gloved hands set the mask on the empty
  stone (`ash_mask`); he takes up his lantern and goes down the gorge stair, his back to them. Glyphs **O** and **T**.
- **Trace of the masked man:** the mask itself, and his footprints (one line of prints from the gorge stair to his place).
  **Trace of Aurelia:** her disc; her line on the chart under the rings.
- **The Mirror Speaker** is not in this tower: the room never calls her.
- **What the Wire can read:** `order_alignment_first_pin` (`middle` | `outer`), `order_alignment_moves` (how many times his
  hand moved a ring), `order_alignment_misses` (presses that missed the bob), `order_alignment_noclock`, `order_alignment_lent`,
  `order_alignment_memory_throws`.
- **Telemetry line:** «THE THREE RINGS TRUE · 354° · 41° · THE PLUMB LINE · THE RULE POINTS DOWN · THE ASTROLABE IS HERS».

## 8. Tester and smoke

Tester, to mark the room played: `order_alignment_completed = 'true'`, `order_alignment_plumb = 'still'`, `order_alignment_dial = 'set'`,
`order_alignment_pin_out = 'true'`, `order_alignment_pin = 'middle'`, `order_alignment_first_pin = 'middle'`,
`order_alignment_memory = 'seen'`, `order_alignment_discs = 'joined'`, `order_alignment_last_move = 'done'`,
`order_alignment_cine_intro = 'seen'`, `order_alignment_howto = 'seen'`, `order_alignment_gesture_seen = 'true'`,
relics `astrolabe` and `ash_mask`, glyphs O and T (`EclipseGlyphCard.grant('O', 's31')`, `('T', 's31')`), journal entry `s31`.
To replay from the start remove every `order_alignment_*` key and `order_hint_s31-plumb_*`, `order_hint_s31-rings_*`, `order_hint_s31-pin_*`.
All keys: `order_alignment_completed`, `_plumb`, `_dial`, `_pin`, `_pin_out`, `_first_pin`, `_memory`, `_memory_throws`, `_discs`,
`_last_move`, `_moves`, `_misses`, `_noclock`, `_lent`, `_howto`, `_cine_intro`, `_gesture_seen`.
The angles of the two free rings are not kept between visits (he “has not let the rings alone”); a pinned ring stays on its mark.

Smoke: `smoke_section.py` holds `test_alignment(browser)` (it uses `stage_page`, `stage_wire_seed`, `new_page`, `check`, `WEB`,
`BASE`, and `os`, `time`, `json`). It seeds `order_peak_won_at_50` nine hours back, shortens his sand-glass once with the
hook (`setClock`), and sets `window.BridgeMemory = null` before the pin so that it always plays the room's stand-in.
Run alone: `python3 scratch/verifications/tower_build/s31/run_smoke_section.py` (port 8931).

The hook, `window.__alignment`:
`bearings` → `{ stage: 354, sand: 41, pin: 322, him }` · `state()` → `{ phase, plumb, dial, pin, pinOut, memory, discs, lastDone,
moves, misses, clock, noclock, selected, done, window, inWindow, lift, film, hisHand, hisRing, busy, loupe, hintLevel,
rings: [{ id, a, want, asked, set, lit, held, pinned, by }] }` (phase: `plumb` · `rings` · `memory` · `lines` · `lift` · `done`) ·
`at()` → client pixels `{ centre, bob, hook, pin, glass, mask, rings: [{ id, mark, seat, grip, pinHole }] }` ·
`ringPoint(i, bearing)` (a point of ring i, client pixels: drag along these to turn a ring) · `bearingAt(x, y)` ·
`hang(lent)` · `still(force)` · `seatDial(lent)` · `pick(i)` · `turn(i, deg)` · `setRing(i, a)` · `offerPin()` · `pinTo(id)` ·
`unpin()` · `hisMove()` · `setClock(seconds)` · `endHisMove()` · `endMemory()` (closes the stand-in) · `noClock(on)` · `lift(k)` ·
`world()` → `{ gl, post, linesK, ruleK, maskK, walkK, upK, backK, needle, bob, dial, twin, openings, pinVisible, masked,
maskOnFace, maskOnStone, astro, hand, held, tremor, gems, beams }` · `gestureSeen()` · `cine()` / `skipCine()` ·
`showReward()` / `rewardOpen()` · `frames(n, dt)` · `gfx()`.

**Solution and tolerances.** (1) Hang the bob and press on it while `|swing| ≤ window` of its amplitude: the window starts
at 0.30 (0.50 without the clock) and grows by 0.13 at each miss, up to 0.80; the swing takes 2.7 s (3.6 s without the clock).
(2) Middle ring: the dial in its seat and the mark at **354°**. (3) Outer ring at **41°**; it reads true only with both
discs in it. A ring is on its mark when its angle, rounded to the whole degree, is exactly the bearing (a ring let go
drops into the nearest degree; a wheel notch, a key or a button is one degree), and it counts once it has sat there for
0.32 s, in the hand or out of it. (4) The pin goes only into a ring that sits on its mark (the outer one may be dark).
(5) After the memory and the discs he makes ONE last move on the free ring; then the three must be true together.
(6) Lift: draw the pointer up by a quarter of the stage's height and hold; the Astrolabe rises 0.5 per second and sinks
0.8 per second when let go. His hand: every 25 s (the clock stands still while a film, the tray, How to play or the
memory is up), 20° to 60° either way, never within 9° of the bearing, 3.5 s from reach to rest; taken out of his hand
if she grips that ring.

## 9. New lore for the Operator's approval

Facts invented here (everything else is the approved design, §1 beats 5–8 and §2.3, or the printed text of 28A):
1. **She looks south.** The Astrolabe's frame has north at her side and east on her left; the two lines of light run away
   from her, to 174° (back toward the Stage Tower) and 221° (back toward the Sandstone Sanctuary).
2. **He stands exactly between the two lines** (at 198° from the pedestal), and his two hands, when he lifts them, had been
   where the lines must pass. The third line is the plumb line itself, lit, straight up and straight down.
3. **The plumb-bob hangs from a slender brass crane over the centre of the rings** (not under the instrument), and swings
   across the middle; a small light wakes at the hub each time it crosses.
4. **The inner ring rocks on pivots** until the bob is still, and the numbers of the other two drift (“≈ 347°”).
5. **The Meridian Dial rides the middle ring**: its needle keeps pointing along 354° while the ring turns under it; the
   ring is true when the needle lies along the ring's own mark. Hermes's stand-in is “my own needle, set by hand at three five four”.
6. **Hermes's disc of 1970 is the seat of the outer ring**; Aurelia's bronze twin goes over it, and light comes through
   its three openings when the ring stands at 41°. Hermes did not know she had cast one (as the relic's card says).
7. **His sand-glass** stands on the pedestal; after his last move he lays it on its side. Without the clock it lies there from the start.
8. **Aurelia lays the pin on the stone herself** (“It holds one ring. Only one.”), from the satchel or from her hair.
9. **The pin bites only on a ring that sits on its mark.** Pinned at bearing 322° of the frame.
10. **The rule lifts on its pin, swings to the south-east (128°) and tips down**; the gorge stair leaves the terrace there
    and comes down, about two metres lower, onto the head of the Southern Bridge (on the rock of the pillar). The bridge
    (`BRIDGE` at the top of the script) runs out from there to the south-south-east (150°): five spans, two tiers of round
    arches in dressed stone, a cornice between the tiers, low parapets; the central upper arch is gone and its stones lie
    in the snow below; the lower tier stands whole. On the gorge floor a dry riverbed runs under the first arch, and in the
    rock of the pillar at the foot of that arch is the fourth door: dark, round-headed, six small bronze rings in a row, no
    keyhole (as 27B and 28B describe it). A faint lamp shows by that door when he has gone down (guide §1 beat 9: the lamp
    hangs by the door). The bridge is seen in the last shot of the lines film and behind him on the gorge stair.
11. **The mask**: closed eyes, a long straight nose, no mouth, the seal of the Ashes small on the brow. Left lying face up.
12. Terrace: round, low wall with an iron rail, the stair-head arch to the north with lamplight in it, one line of
    footprints from the gorge stair to his place (he came up from below), three from the stair-head to her side.
13. The relic texts of §2 (“taken in the spring of 2026”, “carried across the desert ahead of Hermes”) and the two Ask Hermes answers.

Lines written for the room (word for word):
- Hermes, on opening: "He has it, Silvia. There, on the stone. Do not speak to him: he will not answer. The plumb line is gone from it. Hang one, and still it. Set it first, or every bearing lies."
- Hermes, on coming back to an unfinished terrace: "We are as we were. The plumb line is still. He has not moved from his place, and he has not let the rings alone."
- Hermes, on a later visit: "The pedestal is empty but for a mask, Silvia, and the snow is filling his footprints. I have not touched it. Aurelia looked at it for a long time, and said only: it is not the same man."
- The bob: "The bob from the Fly Tower. It swings. Press on it as it crosses the centre." · lent: "Mine, then. It has hung from my belt for fifty years. It swings. Press on it as it crosses the centre." · "Too soon. Let it come to the centre." · "Too late. It has passed. Wait for it." · "Still. The inner ring is level, and nobody can move it now. Not even him. Now the two bearings." · "The plumb line hangs still. The inner ring is level: this tower is set."
- Tray (bob): "The line is gone from my Astrolabe. Is there anything in the satchel that knows which way is down?" · wrong: "The dial knows north. I asked for down." / "The pin holds. It does not hang." / "Not the disc. Not yet." / "The needle points north. I asked for down."
- Tray (dial): "The middle ring has an empty seat, round, the size of a small brass sun. What in the satchel remembers the way from the Stage Tower?" · wrong: "The bob knows down. This ring wants a bearing." / "Keep the pin. Its turn will come." / "The disc belongs to the outer ring, and not yet." / "A compass finds north. This seat wants one bearing, kept." / "The chart is already under the rings."
- The dial: "The needle remembers. Turn the ring until its mark and the needle agree." · lent: "My own needle, set by hand at three five four. Turn the ring until its mark and the needle agree." · "The dial sits in the middle ring. Its needle holds one bearing while the ring turns under it."
- The rings: "Set the plumb line first, or every bearing lies." (printed) · "The mark and the needle agree: 354° North. The middle ring is true." · "Forty-one degrees, and light through the three openings. The outer ring is true." · "The outer ring sits on a mark, but it gives no light: one disc alone lets nothing through. The pin would bite here, all the same." · "Three hundred and fifty-four. But the seat of this ring is empty: nothing here remembers the bearing." · "The inner ring is level. Nothing moves it now." · "The pin holds this ring. Pull the pin out if you want to turn it."
- His hand (Hermes): "He moved it. He is testing you. He has not touched you." · "Again. Slowly, so that you can see him do it." · "He does not hurry. Neither should you." · "His hand again." · last: "Once more. The last free ring. Look: he has taken his hand off the glass." · scene: "The man in the mask moves the last free ring, once. Then he lays the sand-glass on its side." · "His hand has moved the middle ring off its mark. You can set it again: nothing is lost."
- The pin: scene: "Aurelia takes the iron pin from your satchel and lays it on the stone. “It holds one ring,” she says. “Only one.”" / "Aurelia draws a long iron pin from her hair and lays it on the stone. …" · Hermes: "He has two hands. So have you. Take the pin." · "Held." · "The pin will not bite: the middle ring is not on its mark." · "The iron pin is through the middle ring. He will not touch it. You can pull the pin out and move it."
- The tremor: "The rock trembles. Snow slides from the dome. Aurelia’s hand goes to the rail." · Hermes: "The gorge. It has not moved like that since…"
- Stand-in for the memory (only while s31b is missing): "Autumn 1971, at noon. The ground shakes, the sky is red with sand, and smoke pours from the high turret." · "On the Southern Bridge, three steps from him, the keystone breaks. She throws the case to him. It reaches him." · "Then the gorge, and his voice calling her name from the edge until dark."
- After: Hermes: "…" · scene: "The terrace again. Nobody has moved. Aurelia looks at the man in the mask for a long moment, and says nothing." · "Aurelia, silent, lays her bronze disc over his, in the outer ring. Three small openings, and light in all three." · Hermes: "Her disc. Over mine. I never knew she had cast one."
- The alignment: Hermes: "All three. At one moment. He has lifted both hands away." · "The fourth door is under the first arch of the bridge, Silvia. It always was. Now lift it. It is yours." · Aurelia (printed): “Three lines, one point. He drew it for me once on a frosted window.” · won: "It is in your hands. Fifty-five years I kept it, and one season he did. It was waiting for you all along."
- Opening film: "The terrace stair opens. Snow, stars, and the brass dome at your back. On the pedestal, the Astrolabe." · "On the far side stands the man in the mask. He does not speak. He does not come closer." · "One gloved hand rests near the rings. A lantern burns at his feet, and a small sand-glass waits on the stone."
- Film of the lines: "He lifts both hands away, and steps back." · "Three lines of light run out over the snow, and meet at one point." · "The sighting rule swings by itself, and points down into the gorge." · "Far below, the Southern Bridge stands broken over the gorge. The rule points under its first arch." (a fourth shot, 8.5 s, out over the gorge)
- Closing film: "Silvia lifts the Astrolabe from the stone. It is heavy, and it is hers." · "Two gloved hands set a mask of blackened silver down on the empty pedestal." · "He takes up his lantern and goes down the gorge stair, his back to them. He does not turn."
- Door: "✦ THE STAIR IS SHUT ✦ The terrace opens after the Burnt Chart (Station 30)." · "Hermes is keeping watch at the foot of the terrace stair. The watch ends in 3 h."
- Reward: title "Three Lines, One Point"; "Silvia stilled the plumb line, set two bearings against a hand that kept moving them, and lifted the Astrolabe from the stone."; "Aurelia’s iron pin went first into the middle ring." / "So only the outer ring was left to defend."; "Down into the gorge, under the first arch of the broken bridge."; flawless: "✦ He had time to move a ring only twice ✦".
- Card on the dome, How to play (four pages), the laws under Notes, the three hints of each ladder, the radio lines: as written in the script, `modal.html` and above.

## 10. Open questions and risks

1. **The plumb line hangs over the rings, not under the instrument** (lore 3): the brief says “a plumb line under it”. Over
   the centre it can be seen and pressed from where she stands, and it becomes the third line of light.
2. **Without WebGL the room cannot be played** (as Station 30): the stage shows a drawn instrument and a plain sentence.
3. **Two glyphs on one reward.** `EclipseReward` takes one `glyph`; the room passes `O` and adds the figure of `T` to the
   same box after `show()` (class `alignment-glyph-two`, label “Two new glyphs”). Both are granted with `EclipseGlyphCard.grant`.
4. **The memory's layer.** The room does not know how s31b draws itself. It keeps its own frame running under it (no
   clocks), and takes focus back only when the lines film ends. If s31b needs the room hidden, it can hide `#alignment3d-stage`
   itself and show it again before `onDone`.
5. **Brute force.** A ring can be swept until it clicks (a breath of 0.32 s on the exact degree), but the outer ring gives
   no light before the discs, and his hand keeps undoing the middle one: the sweep costs more than reading the page.
6. **Phone.** At 390 px the rings are about 150 px across: a degree is little more than a pixel under a finger. The panel's
   ±1° / ±5° buttons are the comfortable way there (the read-out stays on the scene).
7. **`joined_discs`** (guide §5) is not granted: see §2.
8. The page image path is the same guess as Station 30's (`./assets/journal/the-burnt-chart.webp`, one constant).
9. The faces of Hermes and Aurelia are the Hub's own figures (`buildHermes`, `chars.oracle` with the veil lifted); they stand
   at the near left, out of the play view, and are seen in the films. The masked man has no face at all: behind the mask
   the hood holds a black disc.
