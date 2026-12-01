# Encargos para Antigravity · Stage Path (Torre III)

Cinco prompts, uno por tipo de material. Se pueden pegar por separado y en cualquier orden.
Todo se entrega en `scratch/stage_assets/` (subcarpetas ya creadas). Para verlo y oírlo todo junto: abrir
`scratch/stage_assets/view.html` en el navegador (marca lo que falta).

**Estado (29-nov):** PROMPT 1 y PROMPT 2 entregados e instalados en el juego (`python3 scratch/utils/stage_assets_install.py`).
Faltan: 3 (grabado y texturas), 4 (música), 5 (efectos) y los nuevos **6 (detalles del espejo y objetos del inventario que aún son dibujos)**.
Regla del Operador: **todo objeto del inventario, presente o futuro, lleva imagen de Antigravity**; el PROMPT 7 es la plantilla fija para los que vengan.

Prioridad de lo que falta: **6 → 5 (efectos) → 4 (música) → 3 (grabado y texturas)**.

---

## Reglas comunes (van incluidas al principio de cada prompt)

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/stage_assets/ in this repository. Do not touch web/, docs/, scripts/ or journal/.
  Do not run git commit or git push.
- Save every file with the exact name and folder given below. If you make alternatives,
  add a suffix: name_alt1.ext, name_alt2.ext.
- No text, letters, numbers, logos, watermarks or signatures inside any image.
- Everything must be original. Do not imitate or quote any existing musical work, film
  score, game soundtrack or artwork.
- When you finish, write scratch/stage_assets/REPORT.md: one line per file with the tool
  or model used, the prompt you actually sent, and anything you could not do.
```

---

## PROMPT 1 · El reflejo del espejo (1 imagen; la más importante)

Con esta única imagen recorto yo los nueve fragmentos (mapa, zurrón y sala 28), así todos encajan.

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK: one photorealistic image, the reflection held by an antique mirror.

Save as: scratch/stage_assets/mirror/mirror_reflection.jpg
Size: 1536 x 2048 px (portrait 3:4), JPEG quality 90. Also save the PNG master as
mirror_reflection.png if your tool gives one.

SUBJECT: the main facade of the Vienna State Opera (Wiener Staatsoper) seen straight on,
perfectly frontal and symmetrical, on a winter night with snow.
- Two storeys of five tall round arches each: the loggia above, the entrance arcade below.
- The MIDDLE arch of the ground floor is an open door with warm golden light pouring out
  onto the snow. The other arches are dark or dimly lit.
- One window on the right side shows a single candle.
- Two bronze winged horses on the corners of the loggia balustrade.
- Green copper roof with snow on it.
- In front of the building: a wide stair of white stone, a stone fountain with snow on
  its rim (lower centre-left), and an old lamp-post with two glass globes, lit
  (lower left).
- Sky: deep violet-blue night, a thin crescent moon in the UPPER RIGHT, a few stars,
  slow snowfall.
- No people, no cars, no trams, no modern signs, no banners, no text of any kind.

COMPOSITION (important, the image is cut into nine pieces afterwards):
- The building is centred. Its base sits at about 80% of the image height, its roof ridge
  at about 35%. The top third is sky. Leave about 8% margin of dark night on the left
  and right edges.
- Keep the whole image readable and evenly exposed: no heavy vignette, no blur, no tilt,
  no fisheye.

LOOK: as if photographed in a very old silvered mirror: slightly cool silver cast, faint
foxing and tiny dark specks near the edges only, no cracks, no frame, no reflection of a
camera or a room. Colours: violet night, warm gold from the door and the lamp, cold white
snow, green copper.

Deliver 3 alternatives (mirror_reflection_alt1.jpg ...) and pick your best as the main file.
```

---

## PROMPT 2 · Objetos del zurrón (7 imágenes)

Estilo de referencia: `web/assets/items/item_founders_lamp.jpg` (ábrala antes de empezar).

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK: seven photorealistic museum-style photographs of small antique objects, one object
per image, all in the same style as the reference image
web/assets/items/item_founders_lamp.jpg (open it first).

STYLE FOR ALL SEVEN: a single object floating centred on a pure black background, filling
about 70% of the frame, lit by one warm candle-like key light from the upper left with a
soft rim light, shallow shadows, very fine surface detail (tool marks, patina, dust).
Aged, hand-made, late 19th century workshop quality. No hands, no table, no props, no text.
Size: 1024 x 1024 px, JPEG quality 90. Folder: scratch/stage_assets/objects/

1. lutenist_key.jpg
   A brass winding key for a clockwork automaton, about a hand long. Hollow square shaft.
   The bow (the handle you turn) is shaped as a small lute seen from the front, with its
   round body, short neck and bent-back pegbox, cut out of flat brass. Warm worn brass,
   darker in the hollows.

2. brass_plumb_bob.jpg
   A heavy turned brass plumb-bob shaped like a spinning top, sharp steel tip pointing
   down, hanging from a waxed linen line that leaves the top of the frame. On its belly,
   engraved small: a circle split in two halves, one half hatched (an eclipse). No letters.

3. twin_disc.jpg
   A cast bronze disc, palm-sized, seen from the front and slightly tilted. Twenty-four
   thin spokes radiate from a small hub to a flat rim, like a wheel. Three small round
   holes pierce the rim area, unevenly spaced. Dark bronze with green in the recesses and
   polished high points. No letters or numbers.

4. feather_twin.jpg
   One pigeon feather, royal violet, its lower half dipped in metallic gold leaf, lying
   diagonally from lower left to upper right. It must look like the mirror twin of
   web/assets/items/item_gilded_feather.png: same feather, curving the opposite way.

5. aurelia_iron_pin.jpg
   A hand-forged iron pin about a finger long, with a ring for a head and a slightly bent
   shank, hammer marks visible, grey with old dust and a little rust. Very plain.

6. meridian_dial_front.jpg
   A brass sun ornament the size of a saucer: a plain domed boss in the centre (no face)
   surrounded by sixteen alternating straight and wavy rays. Gilded brass, worn, with a
   broken mounting lug at the bottom where it came off a frame.

7. meridian_dial_back.jpg
   The back of the same brass sun: a flat plate with a small circular dial engraved with
   fine tick marks all round (no numbers) and ONE thin blued-steel needle pointing almost
   straight up, tilted very slightly to the left of vertical.
```

---

## PROMPT 3 · Grabado de la torre y texturas del marco (5 imágenes)

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK A: one large engraving. Save as scratch/stage_assets/map/tower_cutaway.png
Size: 1600 x 2400 px (portrait 2:3).
A cutaway cross-section of a tall old theatre tower, like a doll's house or an
architectural section drawing, in the style of a Renaissance copperplate engraving
(Durer, Leonardo's notebooks, Kepler's diagrams): fine burin lines, cross-hatching,
sepia-brown ink on aged cream paper. No colour except the paper tone. No text, no labels,
no numbers, no people.
Nine chambers, each clearly separated and readable, from bottom to top:
 1. ground: a great gate, its wall covered with carved masks;
 2. a dark vaulted room with a small hole in one wall and a beam of light crossing it;
 3. a long curved gallery with a row of pillars;
 4. a music room with three clockwork musicians on a small stage and a large pinned
    cylinder under it;
 5. a tall shaft full of ropes, pulleys, counterweights and a hanging iron curtain;
 6. a small hall with benches, a linen screen and three hanging oil lamps;
 7. a hall of standing mirrors arranged like a maze;
 8. a dome with a great eight-sided lantern of prisms hanging in it and a small terrace
    outside;
 9. at the heart of the tower, the largest chamber: a stage with an arched mirror in a
    great gilt frame.
A spiral stair links the chambers. Leave a clean paper margin of 6% all round.

TASK B: four textures, folder scratch/stage_assets/textures/
 - velvet_curtain.jpg, 1024 x 2048: a deep crimson velvet stage curtain hanging in heavy
   vertical folds, lit warmly from below (footlights), photorealistic. It must tile
   seamlessly left-to-right. No fringe, no rope, nothing but cloth.
 - gold_fringe.png, 2048 x 256, transparent background: a horizontal band of old gold
   bullion fringe and braid for the bottom edge of a curtain. Tiles left-to-right.
 - playbill_paper.jpg, 1200 x 1700: a blank antique theatre programme sheet: cream laid
   paper, slightly foxed, with an engraved ornamental border (laurel, small masks, a
   split circle at the top centre) and a completely EMPTY centre. No text at all.
 - footlight_shell.png, 512 x 512, transparent background: one brass shell-shaped
   footlight reflector with a small oil flame in front of it, seen from the audience side.
```

---

## PROMPT 4 · Música (12 pistas)

Yo superpongo en código el leitmotiv (F–A–C–A–D–E) sobre estas pistas, por eso todas van en la misma
tonalidad y sin melodía protagonista.

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK: twelve original instrumental music tracks for the "Stage Path" of a mystery game:
one night inside an old theatre tower lit by candles, around 1900. Acoustic chamber
instruments only: harpsichord, lute, celesta, music box, glass harmonica, harp, solo
cello, string quartet, soft woodwinds, small bells. No electronic sounds, no drum kit,
no voices, no lyrics, no desert or Middle-Eastern colour (no ney, oud or frame drum).

FOR EVERY TRACK:
- Key: D minor / F major only. Tempo: exactly 72 BPM (or half-time feel at 72).
- Harmony moves slowly and keeps returning to D minor and F major. NO strong lead melody:
  these are beds, a separate melody is added on top later.
- Tracks 1 to 11 are seamless LOOPS: the last bar must flow into the first with no click,
  no fade-out and no reverb tail cut. Length 80 to 96 seconds (a whole number of 4/4 bars
  at 72 BPM: 24 or 28 bars).
- Deliver WAV 44.1 kHz stereo if you can, otherwise MP3 192 kbps. Peak below -1 dB,
  gentle dynamics, around -18 LUFS (background level).
- Folder: scratch/stage_assets/music/

 1. stage_hub.wav          "The Velvet Stage". Map theme. Harpsichord and lute over soft
                           strings. Elegant, nocturnal, a little mysterious, inviting.
 2. masks_gate.wav         A muted carnival heard from far away. Pizzicato strings, low
                           clarinet, a soft tambourine now and then. Watchful.
 3. camera_obscura.wav     A dark room. Low sustained strings, sparse harp notes, very
                           slow. Calm, not frightening.
 4. whispering_gallery.wav Almost silence. One breathy flute note at a time, long stone
                           reverb, a distant cello. Lots of air.
 5. automaton_orchestra.wav Music box and lute over a quiet clockwork tick (on the beat,
                           72 BPM). Playful, mechanical, charming.
 6. fly_tower.wav          Tension without panic. Low string ostinato, a soft ticking,
                           a heartbeat-like timpani far away. No melody at all.
 7. shadow_theatre.wav     Intimate and tender. Solo cello and celesta, warm, slow,
                           like an old love remembered.
 8. hall_of_mirrors.wav    Glass harmonica and very high sustained violins, echoing,
                           disorienting but beautiful. Sparse.
 9. kaleidoscope_lantern.wav Shimmering harp and celesta arpeggios, luminous, turning
                           slowly like light through prisms.
10. mirror_stage.wav       Solemn at first, then radiant. Full string quartet,
                           harpsichord, one soft horn. The end of a long night.
11. wire_stage.wav         Very quiet reading music: lute and distant strings, long
                           pauses. Must never distract from reading text.
12. mirror_whole.wav       NOT a loop. 18 to 22 seconds. The mirror becomes whole: strings
                           and small bells rise from D minor and resolve on a bright
                           F major chord with a long natural tail.
```

---

## PROMPT 5 · Efectos de sonido (50 ficheros cortos)

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK: short realistic sound effects for an old candle-lit theatre. Dry and close (little
or no added reverb, I add the room in code), no music under them, no voices, clean start
and end (no clicks), no background noise.
Deliver WAV 44.1 kHz mono if you can, otherwise MP3 128 kbps. Peak about -3 dB.
Folder: scratch/stage_assets/sfx/   Length in seconds in brackets.

THE FRAME OF EVERY ROOM
 three_knocks.wav      [2.5] three slow knocks of a wooden staff on a stage floor
 curtain_rise.wav      [3.0] a heavy velvet curtain rising: cloth rush and a rope on a pulley
 curtain_fall.wav      [2.0] the same curtain falling and settling with a soft thump
 footlights_on.wav     [1.8] a row of small oil or gas lamps catching one after another
 interval_bell.wav     [2.0] a small hand bell rung twice, far away in a corridor
 candle_snuff.wav      [0.8] a candle pinched out, a tiny hiss
 fragment_set.wav      [1.5] a piece of mirror glass sliding into a frame and locking:
                             glass slide, a bright click, a short glassy ring
 applause_ghost.wav    [8.0] very distant, soft applause in a large empty hall, as if
                             remembered; fades in and out

THE FIELD WIRE (messages)
 quill_scratch.wav     [1.2] a quill writing a short word on paper
 mirror_turn.wav       [0.9] a small hand mirror turned over: soft whoosh and a glint
 wire_tick_soft.wav    [0.3] one soft telegraph key tick, muffled by cloth

ROOMS
 rope_creak.wav        [1.5] a thick hemp rope taking weight
 pulley_run.wav        [2.0] a wooden pulley turning under load
 counterweight_thud.wav[1.0] an iron counterweight landing in its cradle
 rope_cut.wav          [0.8] a taut rope cut with a knife, whipping away
 boards_step_1.wav     [0.4] one footstep on old stage boards
 boards_step_2.wav     [0.4] another, slightly different
 boards_step_3.wav     [0.4] another, slightly different
 glass_bump.wav        [0.6] a hand and shoulder bumping a large pane of glass (no break)
 clockwork_wind.wav    [2.0] winding a large clockwork with a key, five turns
 clockwork_run.wav     [4.0] the clockwork running steadily; must loop seamlessly
 pin_click.wav         [0.2] a small brass pin pushed into a wooden cylinder
 linen_roll.wav        [2.2] a linen screen unrolling downward on a wooden roller
 lamp_light.wav        [0.9] an oil lamp lit with a taper: small flare
 brass_figure_set.wav  [0.5] a flat brass figure stood upright in a wooden groove
 prompter_bell.wav     [1.2] one clear strike of a small desk bell
 prism_turn.wav        [0.5] a ring of glass prisms turned one notch: ratchet and a faint ring
 prism_chime.wav       [1.5] light catching: a soft high glass chime
 lens_slide.wav        [0.7] a brass lens tube sliding in its sleeve
 whisper_pass.wav      [2.0] an unintelligible whisper travelling from left to right
                             (STEREO for this one)
 mask_turn.wav         [0.6] a carved wooden mask turning on an iron pivot
 door_open_stage.wav   [1.8] a small heavy door opening onto a large quiet hall

SIX NOTES, THREE INSTRUMENTS (single notes, natural decay, exactly in tune, A = 440 Hz)
Notes: C4, D4, E4, F4, G4, A4. One file per note, each [1.5 to 2.5].
 musicbox_C4.wav ... musicbox_A4.wav    a music-box comb
 lute_C4.wav ... lute_A4.wav            a plucked renaissance lute
 bell_C5.wav ... bell_A5.wav            small bronze hand bells, one octave higher
```

---

## Qué hago yo con cada cosa

| Entrega | Uso |
|---|---|
| `mirror/mirror_reflection.jpg` | Recortado por los nueve contornos del espejo: mapa, objetos «Fragment I–IX», sala 28 y llamada a escena |
| `objects/*.jpg` | Sustituyen a los dibujos SVG del zurrón |
| `map/tower_cutaway.png` | Segunda vista del mapa: el corte de la torre con las dos lámparas subiendo |
| `textures/*` | Telón, flecos, programa de mano y candilejas del marco común |
| `music/*` | Cama musical por sala; el leitmotiv F–A–C–A–D–E se toca encima en código |
| `sfx/*` | Marco (tres golpes, telón, candilejas), Wire (pluma de Aurelia, giro del espejo) y salas |
| `scenes/room_s2X_*.jpg` | Lámina de cada sala S20–S22: tarjeta del mapa, cuaderno de campo y cabecera de la recompensa |
| `scenes/aurelia_note_blank.jpg` | Papel de la nota de Aurelia en la recompensa de S22; el texto lo pongo yo encima |

Yo convierto los WAV a MP3 y ajusto pesos (la lista offline admite unos 15 MB más).

---

## PROMPT 6 · Los nueve detalles del espejo y los objetos del inventario que aún son dibujos (12 imágenes)

Mientras el espejo está roto, cada fragmento muestra su propio detalle del lugar. Hoy son recortes ampliados de
`mirror/mirror_reflection.jpg` (dos de ellos quedan blandos: la ventana y el caballo). Con estas imágenes quedan nítidos.

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/stage_assets/ in this repository. Do not touch web/, docs/, scripts/ or journal/.
  Do not run git commit or git push.
- Save every file with the exact name and folder given below. If you make alternatives,
  add a suffix: name_alt1.ext, name_alt2.ext.
- No text, letters, numbers, logos, watermarks or signatures inside any image.
- Everything must be original. Do not imitate or quote any existing musical work, film
  score, game soundtrack or artwork.
- When you finish, write scratch/stage_assets/REPORT.md: one line per file with the tool
  or model used, the prompt you actually sent, and anything you could not do.

TASK A: nine close-up photographs of details of ONE building, the same building, night, snow and
light as scratch/stage_assets/mirror/mirror_reflection.png (open it first and use it as the
reference image for every shot: same stone, same violet-blue night, same warm lamps, same snow).
Each image is a tighter, sharper view of one detail of that picture, as if the camera had walked
closer. Same look as the reference: seen in an old silvered mirror, slightly cool cast, no frame.
No people, no text. Size 1024 x 1024 px, JPEG quality 90.
Folder: scratch/stage_assets/mirror/   Keep the subject in the middle 60% of the frame.

 glimpse_1.jpg  the thin crescent moon in the violet night sky, a few stars, a little of the
                snowy copper dome in the lower left corner
 glimpse_2.jpg  one tall window of the stone facade with a single candle burning on its sill
 glimpse_3.jpg  one great round arch of the upper loggia with its stone balustrade (a balcony)
 glimpse_4.jpg  the bronze winged horse on its stone pedestal at the corner of the roof,
                rearing, dark against the night sky
 glimpse_5.jpg  a wide stair of white stone with snow on its steps, and a lit lamp above it
 glimpse_6.jpg  the stone fountain, round, two basins, snow on both rims, the arcade behind it
 glimpse_7.jpg  the green copper roof under snow, with its stone attic and small windows
 glimpse_8.jpg  the old iron lamp-post with two lit glass globes, in slowly falling snow
 glimpse_9.jpg  the great door under the middle arch, open, warm golden light and a chandelier
                inside, the light falling on the snowy steps

TASK B: three museum-style object photographs, in exactly the style of the objects already
delivered in scratch/stage_assets/objects/ (open lutenist_key.jpg and
web/assets/items/item_founders_lamp.jpg first): one object floating centred on pure black,
about 70% of the frame, one warm candle-like key light from the upper left, fine surface detail,
aged and hand-made. No hands, no table, no text. 1024 x 1024 px, JPEG quality 90.
Folder: scratch/stage_assets/objects/

 servant_spectacles.jpg   Old round wire spectacles with a bent bridge and thin curled arms.
                          The LEFT lens is cracked clean across from side to side; the right lens
                          is whole. Steel wire, a little rust at the hinges.
 watch_page.jpg           One page torn from a small ledger book, the torn edge on the left,
                          old cream paper, ruled by hand. A few lines of tiny neat handwriting
                          in brown ink near the top and one more line under them in a different,
                          larger hand in black ink. The writing must be ILLEGIBLE scribble
                          (no readable words or numbers).
 meridian_dial_back.jpg   (to replace the composite) The BACK of the brass sun ornament in
                          objects/meridian_dial_front.jpg: same sixteen straight and wavy rays
                          seen from behind, flat plate in the centre with a small circular dial
                          of fine engraved tick marks (no numbers) and ONE thin blued-steel
                          needle pointing almost straight up, tilted very slightly to the left.
```

---

## PROMPT 7 · Plantilla fija para cualquier objeto nuevo del inventario

Cada vez que el juego gane un objeto (Torre I, Bóveda, final), le paso una línea con su nombre de fichero y su
descripción; el resto del prompt es siempre este.

```text
RULES FOR THIS TASK
(paste the common rules here)

TASK: one museum-style photograph of a small antique object for the satchel of a mystery game,
in exactly the style of web/assets/items/item_founders_lamp.jpg and of the files in
scratch/stage_assets/objects/ (open two of them first).
STYLE: a single object floating centred on a pure black (#000000) background, filling about 70%
of the frame, lit by one warm candle-like key light from the upper left with a soft rim light,
shallow shadows, very fine surface detail (tool marks, patina, dust). Aged, hand-made, late
19th century workshop quality. No hands, no table, no props, no text, letters or numbers.
Size: 1024 x 1024 px, JPEG quality 90. Folder: scratch/stage_assets/objects/

 <file_name>.jpg   <one or two sentences: what it is, its material, its size, the one detail
                   that makes it this object and no other>
```

---

## PROMPT 8 · S20–S22: tres láminas de las salas y la nota de Aurelia (4 imágenes)

Las tres salas tienen hoy como lámina un esquema plano de 760 × 480 (tarjeta del mapa, cuaderno de campo y pantalla
de recompensa). Con estas imágenes cada sala tiene su grabado, y la nota de Aurelia de S22 su papel de verdad
(el texto «Listen, and answer.» lo pongo yo encima con su letra; la imagen va SIN escritura).

```text
RULES FOR THIS TASK
- You are producing media assets only. Do NOT edit, create or delete any file outside
  scratch/stage_assets/ in this repository. Do not touch web/, docs/, scripts/ or journal/.
  Do not run git commit or git push.
- Save every file with the exact name and folder given below. If you make alternatives,
  add a suffix: name_alt1.ext, name_alt2.ext.
- No text, letters, numbers, logos, watermarks or signatures inside any image.
- Everything must be original. Do not imitate or quote any existing musical work, film
  score, game soundtrack or artwork.
- When you finish, write scratch/stage_assets/REPORT.md: one line per file with the tool
  or model used, the prompt you actually sent, and anything you could not do.

TASK A: three engravings, one per room of an old theatre tower (the "Stage Tower"), for a
mystery game. They are shown as the picture of each room on a map card, in a field journal
and on the screen she sees when she solves the room.
STYLE (the same for all three, so they read as one set): a Renaissance copper engraving in
the manner of a 16th-century master printmaker: fine burin lines, cross-hatching for the
shadows, deep perspective, no colour except a faint cool silver-grey tone on warm old paper,
like a print pulled in silver ink. Theatrical, quiet, a little uncanny. No people except where
said below; any person is small in the scene and seen from behind or far away. No frame, no
border, no caption. Landscape, 1536 x 960 px (16:10), JPEG quality 90. Keep everything that
matters inside the middle 80% of the width: I crop the edges to 760 x 480 for the small card.
Folder: scratch/stage_assets/scenes/   (create it)

 room_s20_masks_gate.jpg
   A tall stone wall closing the end of a hall, like a theatre curtain made of stone.
   Twelve great carved masks hang on it in three rows of four, all alike at first glance,
   calm faces with empty eyes; look closer and some are not equal (one has a crack, one a
   tear under the eye, one a feather, one a tassel). In the centre of the wall a narrow
   opening has just appeared, a line of light running down from top to bottom, as if the
   wall were starting to part like a curtain. Low light from candles on the floor.

 room_s21_camera_obscura.jpg
   A dark round room with one small hole of light in the left wall. Through it a beam
   crosses the room and throws a picture onto the curved right wall: a whole small city
   of towers, roofs and chimneys, UPSIDE DOWN, glowing pale. One single chimney in that
   upside-down city sends up (down) a thin thread of smoke. In the foreground, the brass
   ring of a big lens on a wooden stand. The rest of the room in deep cross-hatched dark.

 room_s22_whispering_gallery.jpg
   An oval gallery seen from high above one end: a long smooth elliptical stone wall,
   a polished floor with faint oval rings inlaid in it, as if sound had ripples. At the
   far end of the oval, a small low niche with a little closed bronze door. Near the middle
   of the floor, a tiny figure of an old man seen from behind, holding a brass ear-trumpet
   up to listen. Faint curved lines of light run along the wall from one end of the oval to
   the other, like a whisper travelling round. A row of five small hanging bells beside the
   niche.

TASK B: one photograph of a small blank card of old paper, for a note written by an old
woman. It must be COMPLETELY BLANK: no writing, no letters, no marks that look like words.
STYLE: a small card of thick cream rag paper, about the size of a playing card, lying flat
and seen straight from above, edges soft and slightly torn by hand on one side, corners
rounded by age, foxing spots, a faint fold across the middle, a ghost of a small wax seal
removed long ago (just a pale round stain, no design). Lit evenly by a soft warm light, no
hard shadow. The card fills about 85% of the frame on a pure black (#000000) background.
Landscape, 1200 x 800 px, JPEG quality 90.
Folder: scratch/stage_assets/scenes/

 aurelia_note_blank.jpg
```
