# Station 29 · The Cold Dome: integration notes for the lead

Node 49 · flag `order_cold_dome_completed` · modal `#modal-cold-dome` (class `is-peak-room`) · hook `window.__colddome` · printed page 27A
“The Cold Dome” (with the seal) · glyph **A** · relic `chart_case` · difficulty 3 · port 8929.

Files: `web/hub/js/stations/s29-cold-dome.js`, `web/hub/css/stations/s29-cold-dome.css` (one file, no split),
`web/assets/thumbnails/cold_dome_preview.webp` (800 × 500, 35 KB, a render of the room itself), and in this folder `modal.html`, `manifest.json`,
`probe.py` (`mac | phone | keys | flat | all`), `smoke_section.py`, `run_smoke_section.py` (`look.py` and `look2.py` take stills of the films;
`thumb.py` remakes the preview; delete at will).

Solution (for the lead only, never in player text):
- **Part I, the dome.** The slit starts at 318° (42° west of north). Bring it to north: with the hand it settles when it is held within 2.5° of
  north for 0.7 s, or when it is let go and coasts within 6° of north at under 34°/s. `order_cold_dome_slit = 'true'`. After that the dome is locked.
- **Part II, the light.** Checked way **I → IV → VII → V → burning-glass**: the glasses must face **I 280.8° · IV 32.8° · VII 182.6° · V 16.3°**
  (bearings of the mirror's normal, as in `tower_data.json → dome.mirror_faces_deg`). The two longer ways (I-IV-II-VII-V and I-IV-VI-VII-V) also win.
  Tolerances: a beam lands on a stand when it passes within **0.45 pace** of it (the design's own rule); the burning-glass takes light only **from
  stand V** and only within **0.265 pace of its centre (±2.0° seen from V)**; anything else that reaches the shelf within 0.5 pace lights the brass
  of the tube. A hand-turned mirror is drawn onto any stand it can see within **±2.6° of mirror turn** (wider, up to ±6°, when the hand is close to
  the axis, as on a phone), and lands exactly on it when let go while caught. The light must rest in the glass **2.0 s**.
- Traps: Mirror III (the nearest to I) kills the light; Mirror VI sees the shelf but the glass does not look at it.
- Physics kept true: the reflected ray is `d − 2(d·n)n`; with light arriving from the north a glass facing bearing *f* sends it out on bearing *2f*
  (the probe and the smoke measure it).

## 1. index.html

- **Modal:** paste `scratch/verifications/tower_build/s29/modal.html` as is, after the Station 28 modal (before `hub/js/hint-ladder.js` loads, like the others:
  `calm-panel.js`, `game-frame.js`, `game-radio.js` and `game-toolbar.js` dress it at load).
- **CSS**, at the end of `<head>`: `<link rel="stylesheet" href="./hub/css/stations/s29-cold-dome.css">`
- **Script**, after the Station 28 script: `<script src="./hub/js/stations/s29-cold-dome.js"></script>` (no data script: the numbers of
  `tower_data.json → dome` are written into the room's JS, and the probe and the smoke compare them with the JSON).
- **Registers:** `window.PEAK_OPENERS[49]`, `window.PEAK_CARDS[49]`, `window.openColdDomeModal` / `closeColdDomeModal`. The card is
  `{ title, sub, state: 'open' | 'won' | 'shut', note }` as the brief asks, shaped for the card hub-core.js already draws from it: `sub` is the
  sentence that says what the room is (your card shows it until the room is won), `note` how it ended (or why it is shut), plus `thumb`,
  `rewards` and, once won, `status: 'THE SHELF IS OPEN ✓'`.
- **Door:** `canOpen()` = won already, or `isAdminTester()`, or `order_mirror_stage_completed` and `EclipsePeakWatch.remaining(49) == 0` and
  `EclipseSheetSeals.missing(49) == ''`. Its toasts use `EclipsePeakWatch.opensIn(49)` and `EclipseSheetSeals.page(49)` when they exist.
- **Map:** after the reward the room calls `window.switchMapPath('peaks', true)` (guarded) and, when she leaves before the reward, scrolls
  `#peaks-map-canvas-wrap` into view. It never switches to `'stage'`.
- **Frame:** the modal carries `class="is-peak-room"` and `data-peak-node="49"` (your `tower-frame.js` reads it for the dome call on the reward).
  The room uses `window.TowerFrame.sound(name, opts)` when present, with a synth cue behind every call. Names used: `dome_turn_loop`, `dome_stop`,
  `mirror_turn`, `mirror_catch`, `light_dies`, `brazier_hiss`, `shelf_unlock`, `case_open`. It does not build an opening of its own (the iris is yours).
  **The room's own film starts as the modal opens**, so your 3 s iris opens onto its first shot (the tower from outside at dusk).
- **Art that is not there yet (the room asks for each once per visit to the Hub and does without):**
  `./assets/items/item_chart_case.jpg` (reward pedestal shows an empty glow, the victory card shows no picture, and the card of the relic is not
  opened until `SATCHEL_RELICS.chart_case` exists) and `./assets/journal/the_cold_dome.webp` (the “Your page” button in Part I stays hidden).
  Both give one HTTP 404 each until delivered; the probe and the smoke filter exactly those two.
- **Offline list:** `hub/js/stations/s29-cold-dome.js`, `hub/css/stations/s29-cold-dome.css`, `assets/thumbnails/cold_dome_preview.webp`; and, when
  they exist, `assets/items/item_chart_case.jpg` and `assets/journal/the_cold_dome.webp`.
- **Glyph:** `EclipseGlyphCard.grant('A', 's29')` is called when the reward opens. `glyph-card.js` has no drawing for A yet, so today `grant`
  returns false and the reward leaves the glyph box out (it shows it as soon as `ART.A` exists). A proposal in its style, a star at the top of
  two legs with a thread hanging from it:
  ```js
    A: '<path d="M10 52 L24 14 L38 52" ' + D + ' stroke-width="2.4" fill="none"/><line x1="24" y1="14" x2="24" y2="44" ' + D + ' stroke-width="1.6"/><line x1="16" y1="38" x2="32" y2="38" ' + D + ' stroke-width="1.8"/><circle cx="24" cy="12" r="3.6" fill="currentColor"/><circle cx="10" cy="52" r="2.4" fill="currentColor"/><circle cx="38" cy="52" r="2.4" fill="currentColor"/>',
  ```

## 2. Relics (hub-core.js)

`SATCHEL_RELICS`:
```js
        chart_case: {
          id: "chart_case",
          name: "The Chart Case",
          category: "Order Relic",
          image: "assets/items/item_chart_case.jpg",
          origin: "The chart shelf of the Alpine Observatory · Tower I · Station 29",
          summary: "A cylindrical case of tin with brass caps and a leather strap, scorched along one side.",
          lore: "Aurelia carried it out of the fire in 1971, with the charts of the Order inside. It stood in the shelf behind the burning-glass for fifty-five years, until Silvia carried one thread of starlight across the dome to open it."
        },
```
`RELIC_EXTRAS`:
```js
        chart_case: {
          filterGroup: 'relic',
          nodeId: 49,
          inscription: "Tin, brass caps, a strap mended twice · one side black from the fire of 1971.",
          hermesNote: () => "She will not let me carry it, Silvia. I do not blame her. I have not dared to ask what is still inside."
        },
```
The satchel's list of flags: `['order_cold_dome_completed', 'chart_case']`; add `'chart_case'` to the order list after `'feather_twin'`.

**Later use (proposal):** Station 30 opens with it. The case holds the burnt chart: `RelicUse.ask({ want: 'chart_case' })` at the light table (or
`RelicUse.register('chart_case', …)` from the satchel) unbuckles it and lays the eight pieces out. It is spent there with the tag
`OPENED ON THE LIGHT TABLE`, and `vow_chart` replaces it at the end of Station 30. In the bridge memory (S31b) it is the thing she throws.

**The founders' lamp (optional advantage, used in this room):** if she still owns `founders_lamp` (she does only if she went down the inner stair of
Station 19 in the dark), the button “Hand Hermes something that shows the dust” appears in Part II, and the Use button of the satchel works too. The lamp
is spent with the tag `LEFT BURNING IN THE COLD DOME` and `order_cold_dome_lamp = 'lit'`: the sleeve of the beam doubles, a river of motes runs along it,
and the later legs no longer fade. Without the lamp each leg is 10% fainter than the one before, and still plainly visible.
Wrong-relic lines of the tray are listed in §9.

## 3. Hints (in the JS; listed for review)

**`s29-dome`**, “the slit of the dome”, group `peaks`, anchored to `#colddome-dome-feedback`. A miss counts each time the dome, after travelling
more than 8°, comes to rest away from the north.
1. The page “The Cold Dome” is drawn with north at the top, and Mirror I stands on the north side of the room. The brass rose in the floor marks north too.
2. The dome is heavy. Push it, let it run, and watch the sky pass in the slit. Polaris is the one bright star that stands alone.
3. Bring the slit round until it stands right above Mirror I, on the north side, and let go. With Polaris in it, the dome settles by itself.

**`s29-light`**, “the thread of Polaris”, group `peaks`, anchored to `#colddome-light-feedback`, active once the slit is home. A miss counts each time
the light, once the mirrors are at rest, newly dies in Mirror III or newly falls on the brass of the tube.
1. The glass of Mirror III is broken. Do not send the light there: it dies in the cracks.
2. The burning-glass on the shelf looks at one stand only: Mirror V. Light from any other stand only warms the brass of its tube.
3. The whole way: Mirror I to Mirror IV, IV to VII, VII to V, and V into the burning-glass. Turn each mirror until its beam rests on the next.

Aurelia's panel line at level ≥ 2:
- Part I: “The slit used to stand over the first mirror every night. He would not start without her star.”
- Part II: “He set the burning-glass himself, with a plumb line from Mirror V. It has never looked anywhere else.”

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `peaks`)

```js
        {
          id: "inq-dome-twice",
          title: "Why does the beam turn twice as fast as the mirror?",
          category: "Tower I",
          group: "peaks",
          answer: "Because light leaves a mirror at the same angle at which it came. Turn the glass by one degree, and the light arrives one degree steeper and leaves one degree steeper: two degrees in all. Every surveyor of the Order learns it the first week, and forgets it the first night at the instrument. Aurelia says I used to tell her so at breakfast: a mirror gives back twice what you turn it. So turn it gently."
        },
        {
          id: "inq-dome-shelf",
          title: "What was in the chart shelf?",
          category: "Tower I",
          group: "peaks",
          answer: "One thing that matters: the chart case. Tin, with brass caps and a leather strap, scorched along one side. Aurelia carried it out of the fire in 1971, and it has stood behind the burning-glass ever since. The shelf was made to open to light and to nothing else, so that no hand in a hurry could ever open it. The Ashes tried iron, and the marks are on the door. You tried a star."
        },
```
- **Requirements:** `'inq-dome-twice'` opens with Station 28 won (`order_mirror_stage_completed`), so it is there on the way in;
  `'inq-dome-shelf'` opens with `order_cold_dome_completed` (`dome: { key: 'order_cold_dome_completed', label: 'Station 29' }`).

## 5. Notebook

`field-journal.js` → `PAGES.s29`:
```js
        s29: {
          note: 'Tower I, my own dome, dark and cold, with the braziers of the Ashes smoking on the floor and every mirror turned to the wall. Silvia pushed the dome round to the north and carried one thread of Polaris from glass to glass, past the broken one, into the burning-glass of the chart shelf.',
          quote: 'A mirror gives back twice what you turn it. So turn it gently.',
          earned: ['The chart case, shut since 1971', 'A lamp still burning up the terrace stair'], sketch: T + 'cold_dome_preview.webp'
        },
```
(`cold_dome_preview.webp` exists: `web/assets/thumbnails/cold_dome_preview.webp`.)

`previously.js` → `s29`:
```js
        s29: 'In the dark dome of Tower I, Silvia turned the slit to the north until Polaris stood in it, and carried her thread of light from mirror to mirror into the burning-glass of the chart shelf. Inside stood the case Aurelia carried out of the fire in 1971. Up the terrace stair, a lamp is still burning.',
```

## 6. Sound

`ambience.js` `BEDS` (no continuous wind, rumble or crackle layers; the bed should leave room for the new score):
```js
        'modal-cold-dome': { name: 'the cold dome', drone: [0.045, 61.7, 92.5], drips: [0.02, 0.08], music: 'peaks', track: 'cold_dome' },
```
The room sets `EclipseAmbience.intensity(0.3)` while she plays and `0.5` once it is won.

`game-radio.js` (add `'modal-cold-dome'` to the list of the chapter; proposals):
- Greeting: “This is my house, Silvia, and I am ashamed of it tonight. Help me set one thing right.” · “Seven mirrors, and I ground every one of them. Six still know their work.”
- After misses (a `peaks` list): “Not that way. The dome has waited fifty-five years; it can wait for one more turn.” · “A miss. Light is patient, Silvia. It will go wherever you send it.” · “Gently. A mirror gives back twice what you turn it, and twice what you hurry it.”
- When she is silent: “No rush. I am counting the rivets of my own dome, to see what they took.” · “Aurelia is warming her hands at their brazier. She says it is the only good thing they left.”

## 7. Field Wire beats (71 to 74; the facts)

- **On the way in.** Dusk at the top of the pass. The dome is dark; one lamp burns on the terrace, and it is not Hermes's. The door in the west stands
  open and snow has blown in. Inside: seven mirrors turned to the wall, the glass of Mirror III broken with a hammer, three iron braziers of the Ashes
  still smoking (west, south, east), a ladder thrown across an overturned chart bench, the object glass of the telescope in pieces round the pier.
  The stair to the terrace is in the east-north-east wall, shut by an iron grille, with lamplight coming down it. Hermes is ashamed of the state of
  his house; Aurelia smells cedar under the smoke (the shelf).
- **In the room.** Silvia pushes the dome until Polaris stands in the slit (it was left 42° west of north); a thread of light falls on Mirror I. She
  turns the mirrors by hand and the light crosses the room I → IV → VII → V into the burning-glass. If she sent it to Mirror III, it died there; if she
  tried Mirror VI, it only lit the brass of the tube (`order_cold_dome_stats` holds `deaths`, `turns` and `way`).
- **Two things to find (optional, `order_cold_dome_finds`):** `walnut`: by the east brazier, a walnut cracked cleanly in two, the halves set side by
  side (Hermes: “Someone was eating here, not burning.”). `lapis`: on the edge of the shelf, a thumbprint of lapis lazuli (Aurelia's, from the night of
  the fire).
- **At the end they hold:** the chart case, tin with brass caps and a leather strap, scorched along one side, unopened. Aurelia holds it and says nothing.
  The stair to the terrace is still shut (the design says the shelf holds what opens it; this room does not open the grille: that is for the Wire or
  for Station 30). The lamp upstairs has not moved.
- **Trace of Aurelia:** the lapis thumbprint; and her line in the panel hint (he set the burning-glass with a plumb line from Mirror V).
- **The man in the mask:** never seen, never named. Only the lamp on the terrace.
- **Telemetry line (style of Station 22):** «THE SHELF OPENED · POLARIS IN THE SLIT · I → IV → VII → V · THE CHART CASE · GLYPH A»

## 8. Tester and smoke

- **Mark the room played:** `order_cold_dome_slit = 'true'`, `order_cold_dome_completed = 'true'`,
  `order_cold_dome_mirrors = '{"I":280.8,"II":295.3,"III":55.1,"IV":32.8,"V":16.3,"VI":100.7,"VII":182.6}'` (optional: without it a won room shows the
  checked way), `order_cold_dome_stats = '{"turns":4,"deaths":0,"way":["I","IV","VII","V"]}'`, `order_glyph_a = 's29'`.
- **Reset:** delete `order_cold_dome_completed`, `order_cold_dome_slit`, `order_cold_dome_mirrors`, `order_cold_dome_finds`, `order_cold_dome_stats`,
  `order_cold_dome_lamp`, `order_cold_dome_howto`, `order_cold_dome_cine_intro`, `order_cold_dome_gesture_seen`, `order_cold_dome_dome_pushed`,
  `order_hint_s29-dome_{fails,secs,level}`, `order_hint_s29-light_{fails,secs,level}`, `order_glyph_a`; and if `order_cold_dome_lamp` was `'lit'`,
  `RelicUse.unspend('founders_lamp', true)`.
- **Smoke:** `smoke_section.py` holds `test_cold_dome(browser)` (rename the “NN.” of its title). It needs nothing beyond `new_page`, `check`, `BASE`
  and the seeds of `web_smoke.py`; it sets `order_sheet_seal_49` itself. It expects `window.PEAK_OPENERS`/`PEAK_CARDS`, and that with
  `order_mirror_stage_completed` missing the door is shut: **if the smoke runs as a tester, or once `EclipsePeakWatch` holds a real watch after
  Station 28, give the seed an `order_journal` entry for `s28` old enough** (the seed already dates it 30 h back). It filters the two missing
  pictures by name: take the filter out when they are delivered. Run it alone with `python3 scratch/verifications/tower_build/s29/run_smoke_section.py`.
- **Hook `window.__colddome`:** `data` (positions, `links`, `seesShelf`, `solution`, `start`, tolerances) · `state()` (`done, slitDone, slit, slitVel,
  slitMode, faces, aims, order, end {type, name}, chain, heat, sel, plan, lamp, finds, stats, held, hand, phase`) · `world()` (`gl, phase, post, dome,
  thread, beam, legs, lit, door, lampK, outside, cam [yaw, pitch], sectors`) · `trace(faces?)` · `detents(name)` · `setDome(deg)` · `pushDome(±1)` ·
  `select(name)` · `turnBy(name, deg)` · `setMirror(name, deg)` · `aimAt(name, 'IV' | 'shelf' …)` · `setPlan(bool)` · `find('walnut' | 'lapis')` ·
  `askLamp()` · `lightLamp()` · `cine()` · `skipCine()` · `showReward()` · `rewardOpen()` · `gestureSeen()` · `frames(n)` · `settle()` ·
  where to put a hand: `screenOf(x, y, z)`, `mirrorAt(name)`, `roundMirror(name, bearing, metres)`, `domePoint(bearing, altitude)`, `glassAt()`,
  `domeUnder(cx, cy)`, `mirrorUnder(cx, cy)` · for stills: `shots()`, `pinShot('opening' | 'ending', i, k)`, `unpin()` · `gfx()`.

## 9. New lore for the Operator's approval

Facts invented for this room:
1. The slit was left **42° west of north** by the Ashes. Polaris stands **50°** above the horizon in the slit.
2. The room has a **door in the west** (the way in from the pass) and the **terrace stair in the east-north-east wall**, behind an iron grille.
3. The chart shelf is a **press of cedar bound in iron, let into the south-east wall**; the burning-glass sits at the mouth of a short brass tube on
   its door. **Hermes set the tube himself with a plumb line from Mirror V.**
4. The glass of Mirror III was broken **with a hammer**, and **Hermes ground all seven mirrors himself**.
5. The **object glass of the great telescope lies in pieces** round the pier (the design says “broken lenses”).
6. The ladder lies **across an overturned chart bench**.
7. Aurelia shut the shelf **the night of the fire, with wet lapis paint on her hand** (hence the thumbprint). Lapis lazuli was **ground for the blue
   of the charts**.
8. The strap of the chart case was **mended twice**.
9. The founders' lamp, if used here: **Aurelia fills it from the oil the Ashes left by their braziers**, and Hermes sets it on the floor by the pier.
10. The Ashes **tried iron on the shelf door** (only in the Ask Hermes answer of §4).

Lines of dialogue that are not on the printed page (word for word, as in the JS):
- Hermes, on arriving: “Silvia. We came over the pass at dusk, and this is my house. Forgive the state of it. The Ashes have turned every mirror to the wall, broken the glass of one, and left their braziers smoking on my floor. But the slit still opens to the north, and Polaris has not moved in fifty-five years. Turn the dome for me. It is heavy, and it will not be hurried.”
- Hermes, when the slit is home: “There she is. Polaris, standing in the slit, and one thread of her light on Mirror I. Leave the dome where it is now. Carry that thread across the room, Silvia, from glass to glass, to the shelf where the charts are kept. And Aurelia says: turn them gently.”
- Aurelia, as the eye rises over the room: “Cedar. Under the smoke, the shelf still smells of cedar.”
- Hermes, coming back to Part II: “Polaris is still in the slit, Silvia, and her thread is still on Mirror I. Carry it across the room, from glass to glass, to the burning-glass on the shelf. Smoke, stone and iron stop it. Turn them gently.”
- Hermes, Mirror III: “Mirror III. They put a hammer through it, Silvia. I ground that glass myself. The light goes in and does not come out.”
- Hermes, the tube: “It is on the tube, Silvia, on the side of it. The burning-glass does not look at Mirror VI. It was set to look at one stand, and one only.” (the numeral is that of the mirror she used)
- Hermes, the glass: “It is in the glass. Hold it there, Silvia. Do not breathe on anything.”
- Hermes, the end: “The lock ticked, Silvia. Fifty-five years, and it ticked like a watch. Aurelia has the shelf open with both hands. Her chart case is inside: tin, brass caps, the strap she mended twice, one side scorched. She is holding it, and she has not said a word.”
- Hermes, on a later visit: “We are keeping the watch by the east brazier, Silvia, with the case between us. Aurelia will not let it out of her hands. The lamp on the terrace stair has not moved.”
- Hermes, the walnut: “A walnut, by the east brazier. Cracked cleanly in two, and the halves set side by side. Someone was eating here, not burning.”
- Aurelia, the thumbprint: “That is my thumb. Lapis lazuli, ground for the blue of the charts. I shut this shelf with wet paint on my hand, the night of the fire.”
- Hermes, the lamp lit: “The founders’ lamp, low on the floor by the pier. Look at that, Silvia: every mote of dust between the mirrors is a small star. Now we can see the whole thread, from one end to the other.”
- Hermes asks for the lamp: “The thread is thin, and where the air is clean I lose it. Something that shows the dust would show the light. What do we have, Silvia?” Wrong relics: signal mirror “One more mirror? The room has seven, and six of them are sound.” · spectacles “His spectacles show everything twice. One thread is hard enough to follow.” · lens “A lens gathers light. I need to see where it already is.” · flint “A spark lasts a blink. I need a flame that stays.” Card of the spent lamp: “Aurelia filled it from the oil the Ashes left by their braziers, and Hermes set it on the floor by the pier of the telescope. Its low flame showed the dust in the air, and the thread of Polaris with it.”
- Film, opening: “We came over the pass at dusk. My dome is dark. Only one lamp burns, high on the terrace, and it is not mine.” · “The door stood open. The snow had walked in before us.” · “The Ashes have turned every mirror to the wall, broken the glass of one, and left their braziers smoking on my floor.” (the first sentences of 1 and all of 3 are the printed page)
- Film, closing: “The lock ticks twice. The shelf Aurelia shut in 1971 swings open, and there it stands, dry as the night she left it: the chart case.” · “Up the terrace stair the lamp still burns. Someone is waiting there, and has not moved.”
- On the scene (narration): “The dome settles on its ring. High in the slit a single star stands alone, and a thread of blue-white light comes down to Mirror I.” · “The burning-glass glows white. Inside the door, a lock ticks twice.”
- Status lines of the panel: “The dome comes to rest. In the slit, a few cold stars and no more: this is the north-west, not the north.” (with the wind it looks to) · “The slit faces north. Polaris stands in it, and one thread of her light falls on Mirror I.” · “The light reaches Mirror III and breaks into a dull star in the cracks. It goes no further.” · “The light falls on the brass of the tube, not in its glass. The burning-glass looks at another stand.” · “The beam breaks on the pier of the telescope.” · “The beam breaks on the fallen ladder.” · “The smoke of the brazier swallows the beam.” · “The light falls on the brass back of Mirror V. Turn its glass toward the light.” · “Mirror IV has the light. Its beam ends on the wall.” · “The light is in the burning-glass. Hold it there.” · “The glass glows white, the lock ticks twice, and the door of the shelf swings open.” · “🪔 The lamp shows the dust in the air, and the whole beam with it.”
- The two hint-level lines of Aurelia (§3), the six hint texts (§3), the How to play (four pages, in `modal.html`), the two Ask Hermes answers (§4), the notebook page and the Previously sentence (§5), the radio lines (§6).
- Reward: title “The Shelf Is Open”; “Silvia turned the dome to the north and carried one thread of starlight across the room, from glass to glass, into the burning-glass of the chart shelf.”; “A case of tin with brass caps and a leather strap, scorched along one side.” · “Aurelia carried it out of the fire in 1971. Nobody has opened it since.” · “By the east brazier: a walnut cracked cleanly in two, the halves side by side.” · “On the edge of the shelf: a thumbprint in lapis lazuli. Aurelia’s, from 1971.” · “A lamp is burning. Someone waits there with the Astrolabe, and has not moved.” · “✦ Not one thread of light lost on the way ✦”.
- Card of the map: open “The dome is dark, the mirrors are turned to the wall, and the braziers of the Ashes still smoke. Turn the dome to the north and carry the light of one star to the chart shelf. Your page: “The Cold Dome”.” · won “Polaris stood in the slit, and her thread crossed the room from glass to glass. The chart shelf is open: the case Aurelia carried out of the fire is in her hands again.”

## 10. Open questions and risks

1. **The walnut** is in (design §2.1 says to take it out if the Operator does not want it): one entry of `FINDS` in the JS, the two half-shells
   under “beside the east brazier”, and one line of the reward. Nothing else depends on it.
2. **The terrace stair stays shut in this room.** The design says it is locked “from inside the chart shelf”; I show the grille and the lamp and
   leave the opening of it to the Wire or to Station 30.
3. **Polaris at 50°.** With a wall of 2.6 m the thread has to come in steeply to reach Mirror I, which stands 1.8 paces from the north wall. 50° is a
   plausible latitude for “the Alps” but not a surveyed one; say if the Biblia fixes the latitude of Tower I.
4. **The slug of the page image** is my guess: `./assets/journal/the_cold_dome.webp` (the Hub's existing pages live in `assets/journal_pages/page_NNx_….webp`
   and are opened through `JOURNAL_SHEETS`; the brief asked for `./assets/journal/<slug>.webp`). One constant, `PAGE_IMG`, at the top of the JS.
5. **The founders' lamp is “empty” in `relic-use.js`** (“I poured its oil into my own lamp in the labyrinth”), and Station 19 burns it on the inner
   stair. Most saves will not have it here, and then the button never shows. If the Operator prefers another object for the dust (the lamp oil is
   spent at Station 17), it is one id in `askLamp()` and `hasLamp()`.
6. **The opening film runs under your iris** for its first three seconds; if the iris should open on the room itself, start my film later or tell me
   to shorten its first shot.
7. **Performance.** Eight point lights, one shadow map, the FX kit's post chain, about 260 beam motes: the same budget as Station 22. Not measured
   on a real phone; `fitSpeed` and `lowPower` are wired as in the model rooms.
8. **Without WebGL** the room is playable from the panel (dome buttons, mirror buttons, the chain of the light in words; `probe.py flat` wins it
   that way) over the still preview, but shows no live plan: if you want a drawn plan there, the reward's SVG (`rewardMap`) is the place to start.
9. **Touch:** probed with CDP touch events at 390 × 844, one finger. No pinch zoom (the wheel zooms on a Mac); two fingers do nothing.
10. **`group: 'peaks'`** in `EclipseHints.define` and in the Ask Hermes entries: I assumed the name of the chapter's group.

## 11. Deep pass of 4 Dec 2026 (less text, more game) — what changed, for the lead

- **Art asked of the server by this room (add to the offline list):** `assets/peaks/dome_inside.webp` (the dome's inner skin) and
  `assets/peaks/frost_glass.webp` (rime on the mirrors and on the glass eye of the crown). Both are asked once, when the room is first
  built; without them the room falls back to the painted dome and a painted rime.
- **The How to play no longer opens by itself.** `order_cold_dome_howto` is written only when she opens it from its button.
- **Rime on the mirrors.** Every mirror she has not yet turned is white with frost (derived from `order_cold_dome_mirrors`: a face that
  still equals its starting face; no new storage key). A frosted glass holds the light (`end.type === 'frost'`) until she touches it
  (a press, any turn with keys or panel; `__colddome.wipe(name, true)`, `setMirror` and `aimAt` clear it at once).
- **The slit of the dome now ends at the brass ring of the crown** (as in the photograph), so the dome camera of Part I stands just
  south of the pier and looks up at 44°; the telescope is parked level to the west.
- **New hooks:** `state()` adds `frost`, `near`, `handSays`, `howtoSeen`, `notches`, `note`, `homeT`; `world()` adds `photo`, `rime`,
  `rimePhoto`, `near`, `hemi`, `caseLight`, `threadDust`, `star`, `starShows`; `frost()`, `wipe(name, atOnce)`, `peekDome(deg)`.
- **`modal.html` in this folder is the copy of 30 Nov**; the live block is in `web/index.html` (task lines and How to play shortened).
- **New or changed lines (for the Operator's eye):** Hermes “Turn the dome for me, Silvia. It is heavy, and it will not be hurried.” ·
  “There she is.” (on the scene) / “There she is. Polaris. Her thread is on Mirror I: carry it across the room, Silvia.” ·
  “Rime on every glass. Warm it with your hand, Silvia, and it will clear.” · “Mirror III. They put a hammer through it. I ground that
  glass myself.” · “On the side of the tube, Silvia. The glass was set to look at one stand only.” · “It is in the glass. Hold it,
  Silvia. Do not breathe.” · “Fifty-five years, and it ticked like a watch. Aurelia has her chart case in both hands.” · “We keep the
  watch by the east brazier, the case between us. The lamp on the stair has not moved.” · the walnut and the lapis lines shortened
  (same facts) · film: “The shelf Aurelia shut in 1971. Inside, dry as the day she left it: the chart case.” / “Up the terrace stair,
  the lamp still burns. Someone is waiting.” New facts: rime on the glasses; the glass eye of the crown white with frost.
