# Station 30 · The Burnt Chart (node 50) · integration notes for the lead

Files (all new): `web/hub/js/stations/s30-burnt-chart.js`, `web/hub/css/stations/s30-burnt-chart.css`,
`scratch/verifications/tower_build/s30/` (`modal.html`, `manifest.json`, `probe.py`, `smoke_section.py`, `run_smoke_section.py`,
`design_pieces.py` + `anchors.json` (the check of the tear, not shipped), `look.py` (a quick look while building)).
No existing file was changed. No art file was written: the chart, its eight pieces, the table and the room are drawn in the script.

Flag `order_burnt_chart_completed` · opener `window.PEAK_OPENERS[50]` (also `window.openBurntChartModal`) · card
`window.PEAK_CARDS[50]()` → `{ title, sub, state: 'open' | 'won' | 'shut', note }` · hook `window.__burntchart`.
Door: tester, or `order_cold_dome_completed` and `EclipsePeakWatch.remaining(50) === 0`. No seal (only node 49 has one).
Map path: the room only ever calls `switchMapPath('peaks', true)` and looks for `#peaks-map-canvas-wrap` (both guarded).

## 1. index.html

In `<head>`, with the other station styles:
```html
  <link rel="stylesheet" href="./hub/css/stations/s30-burnt-chart.css">
```
The modal: the whole of `scratch/verifications/tower_build/s30/modal.html`, with the other game modals (before
`./hub/js/hint-ladder.js`). It carries `is-peak-room` and ids prefixed `burntchart`.
The script, after the Station 29 script (it needs `hint-ladder.js`, `reward-screen.js`, `relic-use.js`, `calm-panel.js`,
the engine and `tower-frame.js` before it, as Station 22 does):
```html
  <script src="./hub/js/stations/s30-burnt-chart.js"></script>
```
No data script: the numbers of `tower_data.json → chart` are written into the station (`STARS`, `FIGS`), digit for digit.
`sw.js` / the offline list: the two files above. Art the room asks for and does not find yet (it degrades without them):
`./assets/items/item_vow_chart.jpg` (the relic's photograph) and `./assets/journal/the-burnt-chart.webp` (the printed page).

## 2. Relics (hub-core.js)

```js
        vow_chart: {
          id: "vow_chart",
          name: "The Vow Chart",
          category: "Chart of the Order",
          image: "assets/items/item_vow_chart.jpg",
          origin: "The chart room · Tower I · Station 30",
          summary: "A round star chart on vellum, burnt into eight pieces and mended on the light table.",
          lore: "The star chart Aurelia carried out of the fire in 1971: the sky of the night of 23 September 1970. In the margin, in her hand: “II looks to us at 41°. He never checks my sums. A.”"
        },
```
Granted when the eighth piece settles (`addRelicToInventory('vow_chart')`, if that function is there) and shown with
`openItemAcquiredModal` when she leaves by the reward. The satchel should also derive it from the flag, like the fragments:
`['order_burnt_chart_completed', 'vow_chart']`. Until the definition exists the room uses its own card (`RELIC_FALLBACK`);
until the photograph exists the reward shows the chart itself, drawn by the room (never an SVG file).
**Later use (Station 31):** the Vow Chart lies under the rings of the Astrolabe and gives the outer ring its bearing, 41°.
It is read there, not spent.

Relic used here (optional, never a door): `servant_spectacles`. The panel shows “🎒 Look in the satchel” while she owns
them; Aurelia asks (`RelicUse.ask`), or she offers them from the satchel (`RelicUse.register`). Worn (key
`order_burnt_chart_spectacles`), every faint star of the chart is drawn twice and the lines of the Plough and the W are
drawn stronger, on the table and in the loupe. They are not spent; the same button takes them off.
Lines Hermes/Aurelia say to a wrong relic in that tray (in the room's script): spyglass lens, founders' lamp, signal mirror.

## 3. Hints (in the script; for review)

`s30-stars` · “the six stars” (group `peaks`; one quiet fail each time she leaves a pin-hole resting on a stud that is not its own):
1. Begin with Polaris, Silvia. It is the one star alone at the centre, and the centre of the table has a stud of its own. The piece with no rim to it is the middle of the sky.
2. Vega and Deneb lie close together, near the foot of the chart. One sits beside a small slanted box of four stars; the other is the head of a great cross. Their studs are the two that stand side by side.
3. Aurelia has breathed on the glass, and the frost shows where every piece once lay: a faint outline for each of the eight. The outlines do not say which star is which. Your page does.

`s30-edges` · “the two pieces without a star” (active once three stars are down; one quiet fail each time she leaves one of the two on the glass away from its place, once it has two neighbours):
1. Two pieces hold none of the six, so no stud will hold them. Leave them until their neighbours are down: then their burnt edges and their lines have something to meet.
2. One of the two carries seven stars like a ladle: the Plough. Its handle points across the join to Arcturus. The other carries five stars in a W, and lies on the far side of Polaris from the Plough.
3. Aurelia has breathed on the glass, and the frost shows where every piece once lay. Slide each of the two into the outline that has its shape, and turn it until the lines run on.

Level 3 of either ladder draws the outline of all eight places on the glass (blue, like frost). It names nothing.

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `peaks`)

```js
        {
          id: "inq-chart-studs",
          title: "Why six studs, and why these six stars?",
          category: "Tower I",
          group: "peaks",
          answer: "Because the Astrolabe measures six stars by itself, Silvia, and no more: Polaris, Vega, Deneb, Altair, Arcturus, Aldebaran. The founders set one brass stud in the light table for each, so that any chart of the northern sky could be laid true in the dark. A chart with a pin-hole through each of the six sits on the studs like a coat on its pegs. The names on this one were burnt away, so we know each star as sailors do, by its neighbours."
        },
        {
          id: "inq-chart-night",
          title: "What night does the chart show?",
          category: "Tower I",
          group: "peaks",
          answer: "The evening of the twenty-third of September 1970. I gave Aurelia the disc that night, on the terrace, and she drew the sky before she slept, so that neither of us could say afterwards that it had been cloudy. She ground the ink herself. In the fire of 1971 she went back for the chart case and for nothing else."
        },
```
Unlock: the first when Station 30 has been opened once (`order_burnt_chart_howto === 'seen'` or any piece in
`order_burnt_chart_placed`); the second when `order_burnt_chart_completed === 'true'`.

## 5. Notebook

`field-journal.js` → `PAGES.s30`:
```js
        s30: {
          note: 'Tower I, the chart room. Eight burnt pieces of one round chart on the light table, six brass studs under them, and no names left on the vellum. Silvia knew each star by its neighbours.',
          quote: 'II looks to us at 41°. He never checks my sums.',
          earned: ['The Vow Chart', 'Aurelia’s line in the margin: the bearing of Tower II'], sketch: T + 'burnt_chart_preview.webp'
        },
```
(no preview image was made: leave `sketch` out, or take one from the probe's picture `mac/20_whole_chart.png`.)
`previously.js`:
```js
        s30: 'In the chart room of Tower I, Silvia mended the chart Aurelia had carried out of the fire: eight burnt pieces, six stars known by their neighbours, each pin-hole on its stud. In the margin, in Aurelia’s hand, was the bearing of Tower II.',
```

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle layers):
```js
        'modal-burnt-chart': { name: 'chart room at night', drone: [0.045, 73.42, 110], drips: [0.02, 0.08], music: 'peaks', track: 'burnt_chart' },
```
The room sets `EclipseAmbience.intensity()` to 0.25 + 0.05 for each piece that lies true, and 0.6 when the chart is whole.

Recorded effects asked of `TowerFrame.sound` (each with a synth fallback through `EclipseAmbience.sfx`, and the room is
complete with the sound off): `piece_lift` (a piece taken up), `piece_slide` (it starts to slide), `pin_set` (a pin-hole
drops on a stud), `dial_click` (every fifteen degrees of a turn), `piece_set` (a piece settles), `chart_whole` (the eighth),
`case_open` (third shot of the opening film), `call_glass` (third shot of the closing film).
The six notes are made by the room itself (a small bell of sines, only when the sound is on): Arcturus D4 293.66 · Altair
F♯4 369.99 · Vega A4 440 · Deneb B4 493.88 · Polaris D5 587.33 · Aldebaran F♯5 739.99; the two pieces without a star
sound a low fifth (G3 + D4); when the chart is whole the six ring upward. With the sound off: a ring of light round the
stud, the ray, the figure in light, and the star's name engraved beside its stud.

`game-radio.js` → add `'modal-burnt-chart'` to the Tower I set, and to `OPEN`:
```js
        'modal-burnt-chart': ['Eight pieces, Silvia, and I am afraid to breathe on them. Tell me which star is which. Aurelia will lay them.',
                              'The lamp under the glass is the one I used to draw by. It still draws. Slide them gently.'],
```
After fails (pin-holes left on a dark stud) 1 / 3 / 5:
- 1: 'Dark. That stud does not know those stars. Look at what stands round the hole, Silvia, not at the hole.'
- 3: 'Vellum does not mind being moved. Try the neighbours again: a box, a cross, a kite, a V, a line of three.'
- 5: 'Aurelia says the rim helps: a piece that belongs lies with its burnt edge along the brass, like a slice in its dish.'
When she is silent: 'Take your time. This chart has waited fifty-five years; it can wait for a cup of tea.'

## 7. Field Wire beats (facts for the lead's voice; Wire 75–78)

- **On the way in.** The chart room is the floor under the dome, reached by the stair behind the shelf of Station 29. Round
  wall of cold stone, a window furred with frost (north), shelves of rolled charts all round, the orrery (still turning),
  a ladder against the shelves. In the middle the light table: brass, a top of pale glass, one oil lamp below it, the rim
  engraved with the twelve months, September at the foot, six brass studs through the glass. Hermes lights the lamp
  below the glass; his own lamp stands on the table.
- **The case.** Hermes sets the tin chart case on the table and cannot open it (he has not in fifty-five years).
  Aurelia lays her hand on the cap and takes it off. Eight burnt pieces slide out. (Decision 2 of the Wire: she opens it /
  he does / Aurelia does. The room's film shows Aurelia's hand; if Silvia chose otherwise the Wire can say whose hand
  moved first: the film shows only hands.)
- **In the room.** Silvia tells them which star is which; a pin-hole on its stud lets the stud's light up through the
  vellum. Aurelia remembers the smell of the vellum and the ink she ground that winter. Hermes does not touch a piece.
- **What they hold at the end.** The chart whole on the glass: the sky of the evening of 23 September 1970, a small mark on
  the ring of the year at that date, and near the foot, in Aurelia's hand: «II looks to us at 41°. He never checks my
  sums. A.» Hermes: he did check them, every one, for fifty-five years. The relic `vow_chart`; glyph **E**.
- **Trace of Aurelia.** Her line in the margin (the ink she ground), found only when the eighth piece settles. No trace of
  the masked man in this room: he is upstairs and is never seen or named here.
- **The Mirror Speaker** is not in this tower: the room never calls her.
- **Telemetry line:** «THE CHART IS WHOLE · 23 SEPTEMBER 1970 · SIX STARS THROUGH THEIR PIN-HOLES · II TO I AT 41°».

## 8. Tester and smoke

Tester, to mark the room played: `order_burnt_chart_completed = 'true'`,
`order_burnt_chart_placed = '["polaris","vega","deneb","altair","arcturus","aldebaran","plough","cass"]'`,
`order_burnt_chart_cine_intro = 'seen'`, `order_burnt_chart_howto = 'seen'`, `order_burnt_chart_gesture_seen = 'true'`,
relic `vow_chart`, glyph E (`EclipseGlyphCard.grant('E', 's30')`), journal entry `s30`. To replay from the start remove
those keys and `order_burnt_chart_wrong_rests`, `order_burnt_chart_spectacles`, `order_hint_s30-stars_*`, `order_hint_s30-edges_*`.
All keys of the room: `order_burnt_chart_completed`, `_placed` (JSON list of piece ids), `_wrong_rests`, `_spectacles`,
`_howto`, `_cine_intro`, `_gesture_seen`.

Smoke: `smoke_section.py` holds `test_burnt_chart(browser)` (it uses `stage_page`, `stage_wire_seed`, `new_page`, `check`,
`WEB`, `BASE`, and `os`, `re`, `math`, `time`, `json`). It needs the watch over: it seeds `order_peak_won_at_49` nine hours
back. Run alone: `python3 scratch/verifications/tower_build/s30/run_smoke_section.py` (port 8930; it serves the room
through the harness until index.html holds it, and plainly after that).

The hook, `window.__burntchart`:
`state()` → `{ placed, count, done, worn, selected, wrongRests, tol: { units, px, deg }, ppu, view, film, hintLevel }` ·
`pieces()` → for each piece `{ id, star, x, y, rot, want, placed, caught, target, hole, stud, fits, neighbours, at, grip, rim, holeAt }`
(`x, y` its middle in chart units, `rot` degrees clockwise as drawn, `want` as the hand asks; `at`, `grip`, `rim`, `holeAt`
client pixels: its middle, a point well inside the vellum to press, a point on its burnt edge to turn it by, its pin-hole) ·
`studs()` → `{ star, at, screen, lit, name }` · `screenOf(x, y)` · `unitAt(clientX, clientY)` · `owner(x, y)` (the piece that
owns a point of the whole chart) · `pose(id, x, y, rot)` (lay a piece at a pose and let it go; true if it settled) ·
`lay(id)` (lay it true) · `select(id)` · `wear(on)` · `world()` → `{ gl, post, rays, names, ghost, loupe, hand, drawK, markK,
marginK, hands, glints, held, mode }` · `gestureSeen()` · `cine()` / `skipCine()` · `showReward()` / `rewardOpen()` ·
`frames(n)` · `settle()` (every piece jumps to where the hand asked) · `gfx()`.

## 9. New lore for the Operator's approval

Facts invented here (everything else is the approved design or the printed text of 28A):
1. The chart room is a floor **under the dome**, with a frosted window to the north, shelves of rolled charts round the wall,
   an orrery that still turns, a ladder; the light table's lamp is one oil lamp below the glass. Hermes's own lamp stands on the table.
2. **Aurelia opens the case** (Hermes sets it down and cannot). The films show hands only: his two on the case, hers on the cap.
3. **Aurelia ground the ink herself**, in the winter of 1970 (“oak gall” is not said; only “the ink I ground that winter”).
4. The line appears **near the foot of the chart, inside the rim** (the margin proper is burnt too thin to write on); the
   mark on the ring of the year is a small gold lozenge at 23 September.
5. On the vellum the ring of the year has ticks and **no month names** (burnt away with the star names); the brass rim of
   the table carries the twelve names, September at the foot, the year running clockwise.
6. **The pole star lights at once**: Polaris's piece shows its ray as soon as its pin-hole is on the middle stud, at any
   turn (“The pole star does not care how the sky is turned. The piece does.”). It still has to be turned true to count.
7. The hints' device: **Aurelia breathes on the glass** and the frost shows where each piece lay.
8. Why the Plough's handle is said to point “across the join” to Arcturus; the W “lies on the far side of Polaris from the Plough”.
9. The six notes (see §6): D major, Arcturus lowest, Aldebaran highest.

Lines written for the room (word for word):
- Hermes, on opening: "Silvia, this is the case from the shelf. I have not opened it in fifty-five years, and tonight I could not. Aurelia did. She says the vellum still smells of the fire, and under the fire, of the ink she ground that winter. Eight pieces, and the names are burnt away. Open the page “The Burnt Chart”: it says how to know each star by its neighbours. Lay each pin-hole on its stud."
- Hermes, on coming back to an unfinished table: "The pieces are as you left them, Silvia. N of the eight lie true. The others are waiting on the wood."
- Hermes, when the chart is whole: "It is whole, Silvia. The sky of the twenty-third of September 1970, the night I gave her the disc. And in the margin, in her hand: ‘II looks to us at 41°. He never checks my sums. A.’ I did check them. Every one, for fifty-five years. They were always right."
- Hermes, on a later visit: "The chart lies whole on the glass, Silvia, and I have not put out the lamp. Aurelia reads her own line in the margin, again and again, and laughs at it. I had forgotten that laugh."
- Opening film: "The chart room under the dome. Hermes lights the lamp below the glass, and the round table wakes." · "He sets the tin case on the table, and cannot open it. Aurelia lays her hand on the cap." · "Eight burnt pieces of one round chart slide out onto the wood."
- Closing film: "Eight pieces, one sky: the night of the twenty-third of September 1970." · "Near the foot of the chart, a line in Aurelia’s hand: “II looks to us at 41°. He never checks my sums. A.”" · "Hermes lays both hands on the rim of the table. He did check them. Every one, for fifty-five years."
- On the scene, after the second piece: "Aurelia bends over the glass. “It still smells of the fire,” she says. “And under the fire, of the ink I ground that winter.”" · after the fifth: "Hermes has not touched a piece. He stands with his hands behind his back, as he does in front of anything he is afraid to break."
- When a piece settles (the printed lines, lightly turned): "Polaris. Alone at the centre, and the Little Bear hangs from it." · "Vega, beside its small slanted box of four stars." · "Deneb, at the head of the great cross." · "Altair: one bright star between two faint ones, all in a line." · "Arcturus, at the foot of the kite." · "Aldebaran, the red eye in its V of small stars." · "The Plough. Its edges meet, and its handle points across the join to Arcturus." · "Five stars in a W. The edges meet, and the lines run on."
- Light or dark, never wrong: "The pin-hole lies on a stud and stays dark: the wrong stud, or the wrong turn." · "Polaris: the light comes up at once. The pole star does not care how the sky is turned. The piece does: turn it until its edges meet a neighbour." · "It lies where it should, but it has nothing to join yet. Lay its neighbours first." · "Its edges do not meet here, and its lines run into nothing." · "Its lines do not run on yet. Turn it until they do." (a starless piece in its own place, turned wrong: not counted)
- The spectacles: Aurelia asks, "Two of these pieces carry no great star, only small ones and thin lines. Is there anything in the satchel that makes faint things plainer?" · worn: "Through the cracked lens every faint star stands twice, and the thin lines of the two pieces without a great star come up dark." · off: "The spectacles go back into the satchel." · wrong relics: "The lens is for far things, Silvia. These are near, and faint." / "The table has light enough. It is the ink that is faint." / "A mirror would only show us the dome."
- Door: "✦ THE DOOR IS SHUT ✦ The chart room opens after the Cold Dome (Station 29)." · "Hermes is keeping watch at the foot of the stair. The watch ends in 2 h."
- Reward: title "The Chart Is Whole"; "Silvia knew six stars by their neighbours, laid each pin-hole on its stud, and joined the last two pieces by their lines."; "The bearing the outer ring of the Astrolabe is waiting for."; "He did check her sums. Every one, for fifty-five years."; flawless: "✦ Every star known at the first look ✦"; toast on leaving: "✦ The Vow Chart is in your satchel ✦ Hermes is waiting for you on the Field Wire."
- Card on the dome: open "Eight burnt pieces of one round star chart, six brass studs, and a page that tells you how to know a star by its neighbours." · won "The chart Aurelia carried out of the fire lies whole on the light table, with her line in its margin." · shut "The chart case is still on its shelf, behind the burning-glass." / "The watch is not over yet."
- How to play (four pages), the laws under Notes, the three hints of each ladder, the radio lines and the two Ask Hermes answers: as written in `modal.html` and above.

## 10. Open questions and risks

1. **Without WebGL the room cannot be played**: the stage shows a drawn table and a plain sentence asking for graphics
   acceleration. Every other 3D room has a flat way through; this one's whole play is the hand on the pieces, and a second
   renderer was not built. If the lead wants one, the game logic is free of three.js (`slideTo`, `turnBy`, `letGo`,
   `pieceAt` work in chart units): only `unitAt` / `screenOf` and a 2D draw of the piece canvases are missing.
2. **The page image path.** The brief says `./assets/journal/<slug>.webp`; the room asks for
   `./assets/journal/the-burnt-chart.webp` and shows its “Your page” button only when that picture loads. The older pages
   live in `./assets/journal_pages/page_NNx_*.webp` and open through `JOURNAL_SHEETS`: if 28A goes there, change `PAGE_IMG`
   (one constant) or replace the button with the usual pill (`data-sheet="28A" data-open="page"`).
3. **The ring of the year.** September's sector runs from 68° to 98° clockwise from the right, so that the 23rd lies exactly
   at the foot (as `design_data.py` sets right ascension 21 h there). If the printed plate centres the word “September” on
   the foot instead, the names on the web table sit about eight degrees round from the paper. The studs do not move.
4. **How the disc is torn** is this room's own design (seeds in the script, checked by `design_pieces.py`): the printed page
   does not draw the pieces. Middle of each piece when the chart is whole (chart units, field of 640 cells): Polaris (−0.0098, −0.0131) · Vega
   (0.5150, 0.4930) · Deneb (−0.1288, 0.6573) · Altair (0.2387, 0.8861) · Arcturus (0.7681, −0.0456) · Aldebaran (−0.5936, −0.4601) ·
   Plough (0.2155, −0.6189) · W (−0.6316, 0.3045); read them from `__burntchart.pieces()[i].target` (a weak machine uses 448
   cells and they move in the third decimal). A star piece lies true when its pin-hole is on its own stud (the six positions
   of `tower_data.json`) at a turn of 0° ± 6°; a starless one when its middle is within the tolerance of its target at 0° ± 6°
   and two of its neighbours are down. Tolerance: 10 screen pixels, kept between 0.05 and 0.11 chart units. Every turn is 0°.
5. **Identification by trial is possible** (a pin-hole drops on any free stud; only the right stud at the right turn
   lights), but each wrong rest is counted once per stud for the hints, and the turn must be found too. Polaris is the
   exception by design (§9.6).
6. **Glyph E**: the reward asks `EclipseGlyphCard.html('E')`; in my runs the box “A new glyph” was empty, so the card for E
   is probably not drawn yet in `glyph-card.js`.
7. **Sound**: the notes use the room's own small AudioContext (as Station 22's bells do); it follows the Hub's mute.
8. The films show Aurelia opening the case whatever Silvia chose in the Wire's second decision (see §7).
9. Phone: on 390 px the chart is about 230 px across; the loupe (top right) is what makes the small figures readable there.
   The two-finger turn was driven in the probe through the browser's own touch input, not on a real device.

## Deep pass (4–5 Dec 2026) · what changed, for whoever reads this later
Notes of the play-through: `DEEP_NOTES.md`. Probes: `probe.py` (updated where behaviour changed on purpose; port 8971, serves `[]`),
`deep_probe.py` (port 8972), `deep_play.py before|after` (the first-visit walk with word counts, port 8970), `deep_sheet.py`.
- No answer, number, key, flag, relic or glyph changed. New keys: none. Hook `window.__burntchart`: only additions
  (`world().warm/figures/cold/dome/word/filmT/held0/gliding/ghostPose`, `warmth(id)`, `lookUp()`, `overture()`).
- How to play never opens by itself (key `order_burnt_chart_howto` is still written when she closes it); 3 pages.
- “To know a star by its neighbours” (the six printed lines, word for word, `#burntchart-table`) lives in Notes inside
  `details.chasm3d-laws.burntchart-stars`, each line beside a drawing made by the station from `FIGS`/`LINES`.
- Art the room asks for now: `assets/peaks/dome_inside.webp`, `assets/peaks/frost_glass.webp`, `assets/items/item_chart_case.png`
  (How to play), `assets/items/item_vow_chart.png` (reward). All degrade silently if missing. They must be in the offline list.
- Films: opening 3.2 (the dome, under the iris) + 3.8 + 4.4 + 4.4 s (was 6 + 6.5 + 6); closing 3.4 + 7.8 + 6.2 + 5 s (`CLOSE_AT`), the dome shot in the middle;
  `lookUp()` replays the dome (button `#btn-burntchart-sky`, hidden with reduced motion).
