# Encargos para Antigravity · Torre I (el regreso) y final

Diseño completo: `docs/guide/08_TOWER_I_AND_FINALE.md`. Números compartidos por papel y web:
`scratch/verifications/tower_build/tower_data.json`.

Orden recomendado: **T1 primero** (las hojas tienen que imprimirse antes del 8-dic), después T2, T3 y T4 en cualquier orden.
Cada bloque `text` se pega entero, tal cual.

| Prompt | Qué pide | Dónde lo deja |
|---|---|---|
| T1 | Las cuatro caras impresas 27A, 27B, 28A, 28B (páginas enteras) | `journal/page27/`, `journal/page28/`, `journal/impresion/` |
| T2 | 9 imágenes: mapa de la cúpula, marco y seis objetos | `scratch/tower_assets/pictures/`, `scratch/tower_assets/objects/` |
| T3 | 7 pistas de música | `scratch/tower_assets/music/` |
| T4 | 34 efectos de sonido | `scratch/tower_assets/sfx/` |

---

## PROMPT T1 · Hojas 27 y 28 del diario (cuatro caras A5, páginas enteras)

```text
TASK: build Sheets 27 and 28 of the printed journal (four A5 faces), in exactly the style and with
exactly the pipeline of Sheets 19 to 26.

READ FIRST
- scripts/journal/build_stage_path.py  (how every Stage face is rendered, verified and exported;
  copy its drawing kit, its text sizes and its build() loop)
- scripts/journal/verify_sheets.py and scripts/journal/sheet_seal.py
- .agents/rules/user-preferences.md  and  CLAUDE.md section 4 (the eleven production rules)
- journal/page21/mockups/page21_front_real_paper_mockup.jpg  (Aurelia's notebook style, for 27B)
- journal/page26/mockups/page26_back_real_paper_mockup.jpg   (engraved plate style; same world)
- journal/page23/mockups/page23_front_real_paper_mockup.jpg  (a game face with its seal, for 27A)
- scratch/verifications/tower_build/tower_data.json          (the exact numbers used below)

WHAT YOU MAY TOUCH
- Create scripts/journal/build_tower_path.py (permanent, same structure as build_stage_path.py:
  one render_* function per face, a TOWER_SHEETS list, a build()).
- Extend scripts/journal/verify_sheets.py so that --sheets 27-28 checks these faces with the same
  rules as 19-26. Do not loosen any rule and do not change the result for Sheets 1 to 26.
- Extend scripts/journal/sheet_seal.py only as far as needed to draw ONE new seal, face "27A",
  node 49, with its code stored in a NEW file journal/tower_seals.json (do not edit
  journal/stage_seals.json).
- Write journal/page27/ and journal/page28/ (assets/, mockups/, pdf/), the bundle
  journal/impresion/03_TOWER_PATH_HOJAS_27_28_A5.pdf, and journal/tower_sheets.json (see OUTPUT).
- Any helper or trial script goes in scratch/tower_assets/work/ , never in scripts/journal/ or the
  repository root.
- Do NOT touch web/, docs/, the Stage sheets, or any existing page folder. Do NOT run git commit
  or git push. Do not regenerate Sheets 1 to 26.

HARD RULES FOR EVERY FACE (the build must assert them, as build_stage_path.py does)
- Canvas 1748 x 2480 px, 300 dpi, A5. Paper: journal/page01/real_paper_300dpi.png, flipped for
  back faces. Font and pencil rendering: the same as Sheets 19 to 26.
- Front faces (27A, 28A): no ink at X < 165 px (ring holes). Back faces (27B, 28B): no ink at
  X > 1583 px. No ink in the bottom 75 px of any face.
- Sizes: title 62-66 px; body 35-38 px; rules and notes 28-33 px; small captions never under 22 px.
- At least 40 px of clear paper between any text and any drawing. Nothing overlaps.
- Engraved Renaissance plates (Dürer / Kepler / Leonardo notebook): burin lines, cross-hatching,
  bevels, rivets, real volume. No stick figures, no plain circles standing in for objects.
- English text exactly as given below, word for word, with these speaker labels. Do not add,
  shorten or reword anything. Do not add subtitles to the titles.
- Never print these words: azimuth, mucro, mater, tympan, stereographic, cipher.
- Never print a letter-to-number value, a date in December, the name of any city, the word
  "ballet", "theatre", "opera", "Vienna" or "ticket", or the name "Pope-E".
- Fill the page: the content ends about 50 px above the foot band, with no large empty areas.

--------------------------------------------------------------------------------------------
FACE 27A (front) · game face · title:  The Cold Dome
--------------------------------------------------------------------------------------------
Body text (Hermes), under the title and its hand-drawn divider:

  Hermes: We came over the pass at dusk. My dome is dark. The Ashes have turned every mirror to
  the wall, broken the glass of one, and left their braziers smoking on my floor. But the slit
  still opens to the north, and Polaris has not moved in fifty-five years. One thread of her
  light is enough, if we can carry it across the room to the shelf where the charts are kept.

Main plate (about half the page): an engraved FLOOR PLAN of the round observatory room, seen from
straight above, north at the top, with a small compass rose. This plan is a puzzle: positions
must be exact. Use one centre (cx, cy) and one scale k (pixels per pace; the room wall is a
circle of radius 10 paces, so the plate is 20 k wide; choose k as large as the page allows,
about 60). A point "east E, north N" is drawn at  x = cx + E*k ,  y = cy - N*k.

  The wall: a double engraved circle of radius 10 paces, with stone coursing, and a gap at the
  top (north) labelled  The slit · Polaris
  Seven mirror stands, each a small engraved brass mirror on a tripod, drawn about 0.9 pace
  wide, with a Roman numeral beside it (never on top of another drawing):
     Mirror I    east  0.0  north +8.2
     Mirror II   east -7.2  north +3.4
     Mirror III  east +6.6  north +4.6     (its glass visibly CRACKED, a star of cracks)
     Mirror IV   east -5.6  north -6.0
     Mirror V    east +1.2  north -7.6
     Mirror VI   east +7.4  north -1.4
     Mirror VII  east -2.6  north -2.9
  Things that stop the light, each drawn as a solid engraved object filling a circle of the
  given radius (not larger, not smaller):
     the pier of the great telescope   east  0.0  north +0.6   radius 2.1   (round stone pier
                                        with the foot of a brass telescope mount on it)
     brazier                            east -3.6  north +5.9   radius 0.9   (iron brazier, a
                                        thin curl of smoke)
     brazier                            east -2.2  north -6.9   radius 0.9
     brazier                            east +4.3  north +1.9   radius 0.9
     a fallen ladder, in a heap         east +4.4  north -4.6   radius 0.9
  The chart shelf: an alcove in the wall at  east +8.4  north -5.2 , with a short brass tube
  (a burning-glass in a tube) fixed in front of it. The tube points EXACTLY at Mirror V (along
  the straight line from the shelf to Mirror V) and is about 1.2 paces long. Label:
     The chart shelf
  Do NOT draw any ray of light, any dashed sight line or any arrow between mirrors: finding the
  path is the game. Labels in 24-28 px, each at least 40 px from any drawing.

Under the plate, the four rules (28-33 px) and one line of Aurelia:

  I. Turn the dome until the star stands in the slit. Her light falls on Mirror I.
  II. A mirror sends the light on to any stand it can see. Smoke, stone and iron stop it.
  III. The glass of Mirror III is broken. Light that reaches it dies there.
  IV. The burning-glass on the shelf looks at one stand only. The light must come from that one.

  Aurelia: He used to say a mirror gives back twice what you turn it. So turn it gently.

Foot of the face: a closing divider and the seal of this sheet (sheet_seal.draw_seal, face
"27A", the same medallion with a QR at its heart as Sheet 23A, read back with OpenCV before it
is accepted), with the same clear space around it as on 23A.

--------------------------------------------------------------------------------------------
FACE 27B (back) · Aurelia's notebook · title:  The Bridge
--------------------------------------------------------------------------------------------
Same hand, same notebook feeling as "The Alpine Memories" (Sheet 21A): text blocks and loose
pencil sketches that sit in the page, not framed plates.

  Aurelia, spring 1971: The Southern Bridge has two rows of stone arches, one above the other.
  Hermes counts the arches every time and walks in the middle, far from the edge. I cross it
  running, with the chart case on my back, and he shouts at me from the far side. I shout back
  that the charts are lighter than his worries.

Sketch 1 (large, the heart of the page): THE SOUTHERN BRIDGE, a monumental bridge of dressed
stone (ashlar) across a deep gorge, with TWO TIERS of round arches, one row above the other, like
an old aqueduct; the central arch of the upper tier is the widest, with a clear keystone at its
top. Seen from a little below and to one side. On the left crag, high up, the small round
observatory with its brass dome and telescope (the same building as on Sheet 21A). On the
bridge, small, a young woman running with a long cylindrical case strapped across her back, her
hair and skirt blown by the wind. Far side: a tiny figure of a man with one arm raised. Spring:
no snow on the bridge, snow only on the far peaks. Far below, a dry riverbed of pale sand, and
two or three ibex on a ledge under the first arch. NO ropes, NO planks, nothing broken: the
bridge is whole and it is a happy day.

Sketch 2 (small, beside its caption): a cylindrical chart case of tin with brass caps and a
leather strap, lying at an angle. Caption (24-28 px):

  The chart case. It floats, he says. I hope I never learn if that is true.

  Aurelia: Under the first arch, where the ibex go, there is a door in the rock with six rings of
  bronze and no keyhole. Hermes says the founders shut it before either of us was born. He says
  it is waiting for someone.

A short hand-drawn rule, then, in the same place and style as Hermes's line on Sheet 21A:

  Hermes, this winter: She has not asked me about the bridge. I have not dared to tell her.

--------------------------------------------------------------------------------------------
FACE 28A (front) · game face · title:  The Burnt Chart
--------------------------------------------------------------------------------------------
  Hermes: This is the chart Aurelia carried out of the fire. It is the sky of the twenty-third
  of September 1970, the night I gave her the disc. The fire broke it in eight. I kept the
  pieces in their case for fifty-five years and never had the heart to mend it.

Plate 1: THE LIGHT TABLE, seen from straight above: a round brass table top, an engraved rim
with the twelve months written round it (January ... December, small capitals, 22-24 px,
"September" at the very foot of the circle), inside it plain pale glass (leave it almost empty:
it is where the chart will lie). One centre (cx, cy) and one radius R for the inner edge of the
rim (R about 330 px). On the glass, six brass studs (round rivet heads with a slot, about 22 px
across, with a little engraved shadow), each with its name beside it in 24-28 px. A stud at
(X, Y) is drawn at  x = cx + X*R ,  y = cy + Y*R  (Y grows DOWNWARD), within 2 px:

     Polaris     X = -0.007   Y = +0.001      (the centre)
     Vega        X = +0.299   Y = +0.416
     Deneb       X = +0.036   Y = +0.446
     Altair      X = +0.241   Y = +0.775
     Arcturus    X = +0.695   Y = -0.136
     Aldebaran   X = -0.671   Y = -0.299

  No other stars, no constellation lines, no grid on the glass. Beside the table, loose on the
  page, two or three small burnt scraps of an old star chart with charred, curling edges and a
  few engraved stars and lines on them (decoration only; they must not show any of the six names).

Under the plate (28-33 px), a small heading and six lines, then the rule:

  To know a star by its neighbours
  Polaris · alone at the centre. The Little Bear hangs from it.
  Vega · beside a small slanted box of four stars.
  Deneb · at the head of a great cross.
  Altair · one bright star between two faint ones, all in a line.
  Arcturus · at the foot of a kite. The handle of the Plough points to it.
  Aldebaran · the red eye in a V of small stars.

  Each piece that holds one of the six has a pin-hole burnt through its star. Lay the hole on
  its stud. Two pieces hold none of the six. They join by their lines.

A hand-drawn divider, then a second block with the section heading (44 px):  The Alignment

Plate 2 (left or centre, about a quarter of the page): THE ASTROLABE on a stone pedestal, three
quarter view: a brass instrument with THREE concentric rings, each ring with fine engraved tick
marks (no numbers), a straight sighting rule across the middle, a suspension ring at the top,
and a plumb line with a pointed brass bob hanging from its centre. Keep the title of the
instrument, if you label it at all, as:  The Astrolabe

Beside it (28-33 px):

  Inner ring · this tower · the plumb line. Set it first, or every bearing lies.
  Middle ring · the Stage Tower · 354° North.
  Outer ring · the Sandstone Sanctuary · its bearing is written on the mended chart.

  Aurelia: Three lines, one point. He drew it for me once on a frosted window.

No seal on this face.

--------------------------------------------------------------------------------------------
FACE 28B (back) · the last page of the journal · title:  The Fourth Door
--------------------------------------------------------------------------------------------
  From the Rule of the Founders: Below the first arch of the Southern Bridge, under the
  northern tower, we shut a fourth chamber and named it the Vault of the Grand Eclipse. Its
  door has six rings and no keyhole.
  It does not open to a word, a number or a star. It opens to a name.

Plate 1: a door of weathered bronze set in the rock wall of a snowy gorge, seen from the front.
Across the door, in one horizontal row, SIX bronze rings (dials) of the same size, each with
fine engraved tick marks round its edge (no digits, no letters) and a small pointer at the top.
No keyhole, no handle. High above, small, the Southern Bridge of stone with its two tiers of
arches, the central arch of the upper tier broken away (a gap with ragged stone edges, the
keystone gone), and falling snow. No ropes anywhere. A single lit lantern hangs on an iron hook beside the door.

  Hermes: For fifty-five years I believed the name was lost. Aurelia says it was never lost. It
  was only waiting to be born.

A hand-drawn divider, then the section heading (44 px):  The Book of Seekers

Plate 2: an old open book lying on a lectern, engraved, with wide ruled lines on its right-hand
page. Three lines, written in the journal hand at 30-33 px, with generous space between them:

  Hermes · surveyor · 1970
  Aurelia · keeper of the charts · 1970
  ◐

The third line holds only the small half-light, half-shadow disc of the Order at its left end,
followed by an EMPTY ruled line at least 700 px long and 90 px clear above it (room for a real
signature in pen). Beside the book, a quill and an ink pot. Caption (24-28 px):

  The last line is empty.

Foot of the face: the seal of the Order (the ◐ disc in an engraved medallion, as on the other
sheets) and, centred under it (28-33 px):

  The Eclipse Order · 22:22

OUTPUT
- journal/page27/pdf/page27_front_A5.pdf, page27_back_A5.pdf ; journal/page28/pdf/ likewise;
  journal/pageNN/mockups/pageNN_front_real_paper_mockup.jpg and _back_ (JPEG quality 96);
  journal/impresion/03_TOWER_PATH_HOJAS_27_28_A5.pdf (the four faces, in print order for
  double-sided A5: 27A, 27B, 28A, 28B).
- journal/tower_sheets.json with what you actually drew, in page pixels:
  { "27A": { "cx":, "cy":, "k":, "mirrors": {"I":[x,y], ...}, "blocks": {...}, "shelf":[x,y],
             "seal": {"cx":, "cy":, "r":} },
    "28A": { "cx":, "cy":, "R":, "studs": {"Polaris":[x,y], ...} } }
- journal/tower_seals.json with the code of face 27A, and the hash that
  web/hub/js/sheet-seals.js would need for it (print it; do not edit web/).
- Run and paste the result of:
    python3 scripts/journal/verify_sheets.py --sheets 27-28
    python3 scripts/journal/verify_sheets.py --sheets 19-26     (must be unchanged)
    python3 scripts/audit/lint_lore_and_vocabulary.py
- Write scratch/tower_assets/REPORT_SHEETS.md: for each face, what you drew, any text that did
  not fit at the required size (do NOT shrink it below the rules: tell me instead), and the
  final pixel positions.
```

---

## PROMPT T2 · Imágenes: el mapa de la cúpula, el marco y los objetos (9 imágenes)

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/tower_assets/ in this repository. Do not touch web/, docs/, scripts/ or journal/.
  Do not run git commit or git push.
- Save every file with the exact name and folder given below. If you make alternatives,
  add a suffix: name_alt1.ext, name_alt2.ext.
- No text, letters, numbers, logos, watermarks or signatures inside any image.
- Everything must be original. Do not imitate any existing artwork.
- When you finish, write scratch/tower_assets/REPORT_PICTURES.md: one line per file with the
  tool or model used, the prompt you actually sent, and anything you could not do.

TASK A: three pictures for the frame of the chapter. Folder: scratch/tower_assets/pictures/

 dome_inside.jpg     2048 x 2048, JPEG quality 90. The inside of an old mountain observatory
                     dome, seen from the floor looking STRAIGHT UP, perfectly centred and
                     symmetrical: a brass-ribbed hemispherical dome divided by its ribs into
                     THREE equal gores (120 degrees each, one rib pointing straight to the top
                     of the image), dark, frosted, unlit; at the top of the image a narrow open
                     slit in the dome through which a deep blue night sky and ONE bright star
                     are visible. Each gore is plain dark oxidised copper plate with rivets,
                     with enough flat surface for a drawing to be laid over it later. In the
                     very centre, the round dark opening of the dome's crown. Cold blue light,
                     a little warm lamp glow at the lowest edge. Photographic, no people.
 frost_glass.jpg     2048 x 1280, JPEG quality 90. A pane of glass completely covered with
                     fine fern-like frost crystals, lit from behind by deep blue night light,
                     even coverage from edge to edge, no window frame.
 iris_blade.png      1024 x 1024, PNG with transparent background. ONE single blade of a large
                     brass iris diaphragm (the curved, scimitar-shaped leaf of a camera or
                     telescope shutter), aged brass with fine machining marks and one rivet at
                     its pivot end, lit from the upper left, seen flat from the front.

TASK B: six museum-style object photographs, in exactly the style of the objects already in
web/assets/items/ (open item_founders_lamp.jpg and item_lutenist_key.jpg first): one object
floating centred on pure black, about 70% of the frame, one warm candle-like key light from the
upper left, fine surface detail, aged and hand-made. No hands, no table. 1024 x 1024 px, JPEG
quality 90. Folder: scratch/tower_assets/objects/

 chart_case.jpg      A cylindrical map case of dull tin with brass end caps and a worn leather
                     shoulder strap, about as long as a forearm, scorched black along one side.
 vow_chart.jpg       A round star chart on old vellum, mended from EIGHT pieces: the joins are
                     visible as fine dark burnt lines, the outer edge is charred and uneven.
                     Tiny engraved stars joined by thin lines, a ring of small marks round the
                     rim. No readable words.
 astrolabe.jpg       An antique brass astrolabe with three concentric engraved rings, a straight
                     sighting rule across its face, a suspension ring at the top and a small
                     plumb bob hanging on a fine chain below it. Tick marks only, no numerals.
                     At the very centre, a small disc that is half bright brass, half dark.
 ash_mask.jpg        A plain full-face mask of blackened, tarnished silver, calm and without
                     expression, with almond eye openings and no mouth opening; a narrow dark
                     ribbon at each side. A little bright silver shows where the soot has
                     rubbed off on the brow and cheekbones. It must look gentle, not frightening.
 joined_discs.jpg    Two bronze discs the size of a palm, lying one on top of the other and
                     slightly offset so both are seen: each has 24 fine rays engraved from its
                     centre and three small openings cut through it; where the discs overlap,
                     the three openings line up and warm light shines through them.
 sealed_envelope.jpg A cream laid-paper envelope, closed, with a round seal of dark red wax in
                     the middle of its flap. The wax is pressed with a plain disc that is half
                     raised and half sunk (half light, half shadow). No writing.
```

---

## PROMPT T3 · Música (7 pistas)

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/tower_assets/ in this repository. Do not run git commit or git push.
- Save every file with the exact name given below in scratch/tower_assets/music/ .
- Everything must be original. Do not imitate or quote any existing musical work, film score,
  ballet or game soundtrack.
- When you finish, write scratch/tower_assets/REPORT_MUSIC.md: one line per file with the tool
  or model used, the prompt you actually sent, and anything you could not do.

Seven instrumental pieces for a night in a ruined mountain observatory in winter. One sound
world for all seven: glass harmonica or bowed crystal glasses, celesta, a small string group
(muted), a distant alpine horn, very soft low bells. No drums, no voice, no synthesiser pads
that sound electronic. Key: A minor, turning to A major only in the last two pieces. Tempo 60
BPM. Each piece must LOOP without a click (same bar at the start and the end, no long reverb
tail cut off), 90 to 120 seconds, WAV 48 kHz stereo, peak below -3 dB. Keep the melody sparse
and low in the mix: the game plays its own five-note call (three short notes, a pause, two long
notes) on top of every piece.

 pass.wav          The climb over a snowy pass at dusk: slow walking pulse in low strings, wind
                   in the texture, one far horn call.
 dome.wav          A dark, cold round room: almost nothing, single glass notes far apart, the
                   faint creak of metal, patience.
 chart.wav         Mending something old by lamplight: warm celesta figures, tender, careful.
 alignment.wav     Tension held very still: a high string tremolo, slow glass chords, a sense
                   of two people watching each other without moving.
 bridge.wav        A memory of an autumn noon in 1971: an earthquake, a red sandstorm, a fire
                   behind, a run across a stone bridge and a fall. Fast muted strings under one
                   long glass note; it must end on an unresolved chord. (This one may run 60 s.)
 vault.wav         A small warm room found at last: A major, celesta and strings, simple and
                   full, like a lullaby with no words.
 keeper.wav        The end of the journey: the same lullaby, slower and wider, with the horn
                   answering from far off. A major.

Also one short sting, not looped:
 door_opens.wav    6 seconds: six soft bronze clicks in a row, then one deep warm chord in A major.
```

---

## PROMPT T4 · Efectos de sonido (34 ficheros cortos)

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/tower_assets/ in this repository. Do not run git commit or git push.
- Save every file with the exact name given below in scratch/tower_assets/sfx/ .
- Everything must be original.
- When you finish, write scratch/tower_assets/REPORT_SFX.md: one line per file with the tool
  or model used, the prompt you actually sent, and anything you could not do.

Short, dry, realistic sound effects, recorded close, with no music and no voice. WAV 48 kHz,
mono or stereo, peak below -3 dB, no silence longer than 50 ms at the start. Length in seconds
after each name.

FRAME
 iris_open (1.5)        a large brass iris shutter sliding open, twelve leaves
 iris_close (1.2)       the same, closing
 frost_clear (2.0)      frost crackling and melting off glass, very fine
 breath (1.0)           one slow breath out in cold air
 call_glass (3.0)       five strokes on a small crystal bell: three short, a pause, two long
 watch_bell (2.0)       one small cold bell, far away

THE COLD DOME
 dome_turn_loop (4.0, loopable)   a heavy observatory dome turning on iron wheels, slow rumble
 dome_stop (1.0)        the dome settling to a stop with a low clunk
 mirror_turn (0.6)      a brass mirror turning on a stiff pivot
 mirror_catch (0.8)     a soft bright ping as light lands on glass
 light_dies (0.8)       a dull, short crack of light scattering on broken glass
 brazier_hiss (1.5)     embers hissing as snow falls on them
 shelf_unlock (2.0)     a hot glass tick, then an old wooden shelf lock sliding open

THE BURNT CHART
 case_open (1.5)        a tin tube uncapped, a hollow pop and a rustle of vellum
 piece_lift (0.4)       a stiff piece of vellum lifted off glass
 piece_slide (0.6)      vellum sliding on glass
 piece_set (0.5)        a piece laid down and a small brass tick as a hole meets its stud
 chart_whole (2.5)      eight soft ticks in a quick rising row, then paper settling

THE ALIGNMENT
 ring_turn_loop (2.0, loopable)   a fine brass ring turning, a ratchet of tiny clicks
 ring_true (0.8)        one clean bright click as a ring reaches its mark
 ring_nudged (0.7)      a ring pushed off its mark by another hand, a short scrape
 plumb_swing (1.5)      a small weight swinging on a chain, two passes
 plumb_still (0.8)      the chain going quiet with one tiny tick
 pin_set (0.6)          an iron pin pushed home in brass
 tremor (3.0)           a short deep tremor in rock, loose stones, glass rattling
 lines_meet (2.5)       three rising glass tones that join in one
 astrolabe_lift (1.2)   a heavy brass instrument lifted from stone
 mask_down (1.0)        a metal mask set down gently on stone

THE BRIDGE
 bridge_run_loop (3.0, loopable)  running feet on old stone paving, wind full of blown sand
 stone_break (1.5)      a stone keystone cracking, then a heavy arch falling away into a gorge
 case_throw (1.0)       a whoosh of something long thrown hard
 case_caught (0.6)      a tin tube caught against a coat

THE FOURTH DOOR
 knock_bronze (0.4)     one knuckle knock on a thick bronze door
 dial_click (0.3)       one notch of a heavy bronze dial
```
