# GAME MASTER GUIDE · Silvia's 23

> **Guía definitiva y global del juego.** Dice qué es el juego, en qué estado está cada página y cada estación, qué recompensa da cada una y **qué falta exactamente para terminarlo**.
> **Estado auditado:** 16-nov-2026 · repo en `ec7ce59` (+ cambios sin commit de `CLAUDE.md`, `AGENTS.md`, `docs/DESERT_ODYSSEY_BIBLE.md`).
> **Puesta al día:** **12-dic-2026** · repo en `f6b570c` (sw `d518a0a5c858`): §1, §2.2–2.4, §4, §5.0 (A-11, A-12, A-56, A-62, A-63 y nuevas **A-65 a A-70**), §5.1 (D-21), §5.2, **§5.3 (lo que falta hoy)**, §6 (R-04, R-19) y §10.1. Las 28 estaciones del diario, el regreso a la Torre I (S29–S31) y la Cuarta Puerta (S32) están construidos y en `main`.
> **Fuente de la auditoría:** lectura completa de las 17 guías de `docs/`, `PROJECT_MASTER.md`, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.agents/rules/`, y contraste con el código del Hub (`web/hub/js/**`), los scripts del diario (`scripts/journal/**`), los PDF/maquetas (`journal/**`) y los correos (`emails/**`).
> **Entrada obligatoria:** [CLAUDE.md](../CLAUDE.md) §1 y [AGENTS.md](../AGENTS.md) remiten aquí en primer lugar.

---

## 0. Cómo usar esta guía (agentes y Operador)

### 0.1 Jerarquía de verdad (de mayor a menor)
1. **El papel ya impreso y entregado a Silvia** (hojas 1–26): es inmutable. Si una guía o el código lo contradicen, se corrige la guía o la web, nunca el papel.
2. **El código** (`web/hub/js/**`, flags `order_*`): dice lo que el juego hace de verdad hoy.
3. **Esta guía y sus 4 anexos** (`docs/guide/`): estado y decisiones consolidadas.
4. **Las Biblias** ([CANONICAL](CANONICAL_LORE_AND_VOCABULARY_AUDIT.md), [DESERT](DESERT_ODYSSEY_BIBLE.md), [STAGE](STAGE_PATH_BIBLE.md)): lore y diseño; **dentro de cada una, la última decisión fechada gana**.
5. Documentos históricos (ver §8): solo contexto.

### 0.2 Mapa de esta guía
| Archivo | Contenido | Cuándo leerlo |
|---|---|---|
| **Este archivo** | Premisa, mapa global de estaciones, Ledger, calendario, **lo que falta**, decisiones pendientes, conflictos resueltos, registro de documentos, Definition of Done | Siempre, primero |
| [guide/01_FOUNDATIONS_AND_CONSTELLATION.md](guide/01_FOUNDATIONS_AND_CONSTELLATION.md) | Premisa, cronología 1970–2026, personajes, emails enviados, Eclipse Script, estaciones 01–09, tormenta de arena | Tocar lore base, emails, glifos o Constellation |
| [guide/02_DESERT_PATH.md](guide/02_DESERT_PATH.md) | Estaciones 10–19 + escenas extra, marchas, Field Wire 0–32, hojas 08–18, sellos, Cairns, satchel | Tocar el Desierto o el Wire de esa parte |
| [guide/03_STAGE_PATH_AND_FINALE.md](guide/03_STAGE_PATH_AND_FINALE.md) | Estaciones 20–28 (las nueve construidas; §0 con el estado a 12-dic y el análisis de diseño del 16-nov conservado), Pope-E, Aurelia, Torre I, Bóveda, backlog de ideas | Tocar una sala del Stage o contrastarla con el papel |
| [guide/04_SYSTEMS_AND_DOC_AUDIT.md](guide/04_SYSTEMS_AND_DOC_AUDIT.md) | Sistemas del Hub (Ledger, satchel, Wire, pistas, nube…), verificación, registro de los 36 documentos | Tocar código transversal o documentación |
| [guide/05_PAGE_IMPACT_MATRIX.md](guide/05_PAGE_IMPACT_MATRIX.md) | Impacto en la web de cada una de las 52 caras del Journal (+ 4 nuevas), 15 propuestas de impacto | Dar impacto a una página; diseñar 27A–28B |
| [guide/06_GAMES_CATALOG_AND_ENGINE.md](guide/06_GAMES_CATALOG_AND_ENGINE.md) | Qué es cada juego, cómo se juega, motor gráfico, mecánicas, pistas; **§3 patrones del motor** y **§4.2–4.3 fichas de construcción de S23–S28 y de la Torre I** | **Construir cualquier juego nuevo** |
| [guide/07_WIRE_INVENTORY_REWARDS.md](guide/07_WIRE_INVENTORY_REWARDS.md) | Field Wire como sistema, mapa de decisiones y consecuencias paso a paso, caminos de la historia, inventario (24 objetos), reparto de premios, Ask Hermes, plantillas de los pasos 45–68 | **Escribir Wire, objetos y premios** |
| [guide/08_TOWER_I_AND_FINALE.md](guide/08_TOWER_I_AND_FINALE.md) | **Diseño aprobado de la Torre I, la Bóveda y el final (30-nov):** historia de un tirón, estaciones 29–31 y la cuarta puerta, texto final de las cuatro caras 27A–28B, esquema del Wire 69–86, objetos, calendario y D-27 | **Construir la Torre I o el final** |

### 0.3 Reglas de uso
- **Nada de lo que está aquí se resume de memoria**: si va a editar una estación, lea su ficha en el anexo y compruebe el código citado.
- **Cualquier cambio que afecte a lo que cuenta esta guía** (nueva estación, flag, letra, hoja, paso del Wire, fecha) se refleja aquí **en el mismo turno** (ver §9, Definition of Done).
- Los textos del jugador están en **inglés**; las guías, en español. Las páginas del diario se nombran por su **título impreso entre «comillas curvas»**, nunca «Sheet 13B».
- Convenciones de estado: ✅ hecho y verificado · 🟡 a medias · ⏳ diseñado, sin construir · ❓ sin diseñar · ⚠️ conflicto.

---

## 1. El juego en una página

- **Qué es:** caza del tesoro no lineal para el 23.º cumpleaños de **Silvia** (protagonista y única resolutora, en inglés). Creador y Operador: **Carles**. Universo: **The Eclipse Order** (símbolo ◐, contacto sagrado 22:22, correo `theeclipseorder.quest@gmail.com`). Arrancó el **1-sep-2026 22:22** (Email 1). Fecha final: **WHEN = 18–20 dic 2026**.
- **Regalo final:** 2 entradas de ballet para Silvia y Carles, ocultas en **The Vault of the Grand Eclipse**, que se abre al alinear las tres torres con el Astrolabio. En el Hub la Bóveda solo muestra la carta de Carles y un **sobre lacrado que no se abre** (A-05, A-62); **qué lleva el sobre físico es tarea abierta del Operador** (§5.3). Canon del 2-dic: **Viena es real** (A-63).
- **Tres torres, tres caminos, tres pistas:**
  | Torre | Camino | Guardián | Pista | Estado de la pista |
  |---|---|---|---|---|
  | I · The Alpine Observatory | Constellation (S01–09) y **regreso** | The Cartographer of Distant Light (**Hermes**) | **WHAT**: 2 entradas de ballet | **Extra posterior al juego** (decisión 16-nov): se entrega en persona el día del WHEN; el Hub solo termina con una carta y un sobre sellado |
  | II · The Sandstone Sanctuary | Desert (S10–19) | **The Oracle** = **Aurelia** (secreto, ya revelado en S19) | **WHEN**: 18–20 dic | ✅ entregado en S19 (sin hora) |
  | III · The Stage Tower / Mirror Sanctuary | Stage (S20–28) | **The Mirror Speaker** (solo reflejada) | **WHERE**: Viena · Wiener Staatsoper | ✅ construido: S28 lo confirma por nombre con el espejo entero (el nombre vive invertido en el código, `s28-mirror-stage.js`, `stage-mirror.js`) |
- **Mito:** 1970 Hermes entrega a Aurelia un disco grabado a mano («You were always the treasure»); 1971 un seísmo parte el puente y Aurelia cae salvando las cartas celestes; Hermes renuncia a su nombre 45 años; Aurelia sobrevive y la halla el Servant (Torre II); 1998 expedición de frontera (cuaderno 7B); 2026 asalto al observatorio, Astrolabio robado, travesía del desierto, tormenta roja, alineación de las tres torres. Cronología completa: [guide/01 §1.4](guide/01_FOUNDATIONS_AND_CONSTELLATION.md).
- **Mensaje oculto del Email 1** (el corazón del juego): *«YOU ARE THE REASON FOR ALL OF THIS. WHEN YOU READ THIS YOU WILL KNOW HOW MUCH I LOVE YOU. YOU WERE NEVER ONLY THE SEEKER YOU WERE ALWAYS THE TREASURE.»*
- **Canon secreto del Operador (nada visible para Silvia antes de la Torre I):** **Pope-E, jefe enmascarado de los BC Ashes («Before Christ»), es Carles.** Robó el Astrolabio porque el tesoro es Silvia. Siempre la llama *the key*, nunca *the seeker*; nunca hace daño.
- **Astrolabio:** robado; mide nativamente 6 estrellas (Aldebaran, Polaris, Vega, Altair, Deneb, Arcturus); los juegos del diario simulan el resto. Los asaltantes escapan con él hacia la Torre I.
- **Reglas de oro** (resumen; íntegras en [AGENTS.md](../AGENTS.md) y [.agents/rules/user-preferences.md](../.agents/rules/user-preferences.md)): Silvia resuelve, los guardianes solo narran; vocabulario blindado (nada de *Sunken, Coastal, Hermit, Stage Mistress*; nada de Azimuth/Mucro/Mater/Tympan/Stereographic); **Regla 9**: la web nunca muestra valores del Ledger; **Regla 10**: solo alfabeto A–Z en fórmulas; diario A5 con troquel (A: X<165 sin tinta · B: X>1583 sin tinta) y 40–80 px de aire texto–dibujo; nada de scripts en la raíz (van a `scratch/`).

---

## 2. Mapa global: las 28 estaciones, sus hojas, juegos y recompensas

Leyenda de **Wire**: paso del Field Wire que la envuelve. **Estado**: del juego web (el diario ya está impreso al 100%, hojas 1–26).

### 2.1 Constellation Path · Torre I (S01–S09) — ✅ completo y entregado
| Est. | Nombre | Hoja impresa | Recompensa principal | Notas |
|---|---|---|---|---|
| 01 | The Threshold (Email 1) | — | Elección de camino (`THE CONSTELLATION PATH`) · profecía en glifos | Email 1 (1-sep, 22:22). Texto real = imagen del pergamino |
| 02 | Cartographer Arrival (Email 2) | — | Carta del Cartógrafo; fragmento 1 | 2-sep. ⚠️ los archivos del repo son de la Matrix, no de lo enviado |
| 03 | The Celestial Flower | — | Glifos **D** y **C**; 22 estrellas trazadas | Web `constellation/celestial-flower` |
| 04 | The Observatory Raid / The Severed Sky | — | Asalto y robo del Astrolabio | ❓ canal de entrega del 5-sep no documentado |
| 05 | Emergency Radio Relay | — | Transmisión de radio (despacho 12-sep) | audio 19.84 MHz |
| 06 | The Celestial Matrix | 4A lore + 4B «The Planisphere» | Glifo **P** | Email 3 (14-sep) |
| 07 | The Zodiacal Engine | 5B | Glifo **K** (cofre) · clave `ECLIPSE` | Email 4 (25-sep) |
| 08 | Midnight Calibration & Shifting Tempest | 6A/6B | Transit; Transmisiones 5A/5B | ventana 29-sep 00:00 |
| 09 | The Celestial Cipher | 7A | Glifos **B, G, V, F** · voto de Hermes · tormenta de arena | Email 5 (10-oct) |

### 2.2 Desert Path · Torre II (S10–S19) — ✅ construido; Silvia lo terminó (guardado del 26-nov: S19, despedida y Ledger completo; [guide/08 §0](guide/08_TOWER_I_AND_FINALE.md))
Wire pasos 0–32. Letras del Ledger por estación en §3.
| Est. | Nombre | Hoja | Premio / mecánica (las letras indicadas son las que la estación **fija** en el Ledger, no glifos nuevos) | Espera real (Wire) |
|---|---|---|---|---|
| Prólogo | La tormenta y la Atalaya · Cairn I (Hanói de 4 piedras, óptimo 15) | 7B / sin hoja | Seal I | Wire 0–4 (intacto) |
| 10 | The Whispering Chasm | 9B | Glifo **X**, runa **R** | — |
| 11 | The Salt Playa | 10A/10B | Glifo **Q** · Surveyor's Balance | — |
| 12 | The Desert Lexicon & Al-Qibla | 11A | Glifo **Z** · «BC Ashes» nombrados | — |
| 13 | The Oasis Clepsydra | 12B (**congelada 3-nov**) | 4 odres, Falcon Weight; solo comprobaciones | marcha 6 h Camp VIII → Puertas |
| 13B | At the Gates of Tower II (escena) | 13A | Red Cord / Servant's Coin / Statue Seal | — |
| (Erg) | The Night on the Erg (escena) | — | Overture de S14 | — |
| 14 | The Sun Monolith & Cairn II | 13B | Seal II · **D, C** | ~0 (espera de 6 h quitada el 16-nov, `LABYRINTH_MARCH_HOURS`) |
| (14A) | The Memory of the Stones (sueño 1998; **entre S15 y S16**, Wire 16→17) | 14A | Escena | lore aprobado 16-nov (A-16) |
| 15 | The Sandstone Labyrinth & Cairn III (recompensa animada, película de salida, 3 destellos, voces y «Back into the dark»: 16-nov) | 14B | Seal III · **W, N** (+ Founders' Lamp, Raiders' Copy of the Survey) | 18 h a S16 |
| 16 | Cairn IV · Sentry of the Canyon | 15A | Seal IV · **S, U** | 18 h a S17 |
| (15B/16A) | The Spyglass on the Natural Bridge (antes de S16) | 15B+16A | Escena | lore aprobado 16-nov (A-16) |
| 17 | The Arch of the Solstice & Solar Altar (Cairn V) | 16B | Seal V · **Y, L** · ceremonia de los 5 sellos | 6 h a S18 |
| 18 | The Polybius Stele · Tower II in Flames | 17A/17B | **H, M** · Servant's Key | — |
| 19 | The Oracle's Horizon | 18A (**reimpresión menor pendiente**) | **WHEN 18–20 dic** · **I y J** (⏳ J añadida, A-01) · Gilded Star · Aurelia revelada · ⏳ escena «Ledger completo» | 18 h a S20 |

### 2.3 Stage Path · Torre III (S20–S28) — ✅ 9 de 9 construidas, en `main` y abiertas para Silvia
Wire pasos 33–68 (S20–S22 = 33–44; S23 = 45–48, S24 = 49–52, S25 = 53–56, S26 = 57–60, S27 = 61–64, S28 = 65–68; `web/hub/js/wire-script-mirror.js`, reescrito en mensajes cortos el 6-dic, `a787067`; ceremonias 49, 57, 65 y 69). 9 fragmentos de espejo (I–IX). Mapa: «Espejo Roto Vivo» (✅ `web/assets/js/stage-mirror.js`). **Pausas** (`web/hub/js/stage-pause.js`, `HOURS`, claves = nodo que abre): **3 · 6 · 3 · 0 · 5 · 4 · 6 · 8 h** (S21 · S22 · S23 · **S24 abre en cuanto se gana S23**, orden del Operador del 11-dic, `78e4949` · S25 · S26 · S27 · S28). **`HELD = {}`**: ninguna sala retenida (S21 retenida el 6-dic y liberada el 7-dic; S22–S27 liberadas el 7-dic; S28 y con ella la Torre I el 8-dic, `7971030`). Desde el 4-dic las salas se abren **en su orden impreso**: una sala no ganada sigue cerrada mientras falte alguna anterior (`before()`, `47ec3e0`). **Sellos** (`web/hub/js/sheet-seals.js`): solo `SEALS[45] = '77d1d1fa'` (23A abre S25) y `SEALS[49]` (27A abre S29); `SEALS[41] = null`: el QR de 20A ya no abre S21, abre el juego extra «The Rooftop Pursuit» (`BONUS_SEALS`). **Juegos QR extra** (opcionales, nunca puerta): «The Rooftop Pursuit» (20A, `s21-rooftop-pursuit.js`), «The Backstage Chase» (23A tras ganar S25, `s25-backstage-chase.js`) y «The Frozen Descent» (27A tras ganar S29, `s29-frozen-descent.js`), `edb1b89`. **Capa de juego clara** en S23–S32 (A-65). Construcción y arnés: `scratch/verifications/stage_build/` (A-60); pasadas posteriores: S21 en tres actos (`a0839c2`), S22 en tres actos (`9dda146`), S23–S27 más largas y S28 rehecha (`8f77382`), S23 Parte II «The Rehearsal» (`021efdf`), auditoría de cierre del 12-dic (A-66 a A-70).
| Est. | Sala | Cara impresa | Fragmento · objeto | Interacción (ficha de variedad) | Estado | Glifo (A-39) | Pope-E / Aurelia |
|---|---|---|---|---|---|---|---|
| 20 | The Gate of a Thousand Masks | 19B (19A carta) | I | Comparar simetrías + dibujar (SILVER + Missing Halves) | ✅ + panel tranquilo | W | nota 1 «Let her through.» |
| 21 | The Camera Obscura | 20A (su QR abre ahora «The Rooftop Pursuit») | II | Girar proyección y señalar; rehecha en tres actos (7-dic) | ✅ | N | — |
| 22 | The Whispering Gallery | 20B (sin QR) | III | Escuchar en estéreo, colgar las cinco campanas y responder al eco cuatro veces (tres actos, 7-dic) | ✅ | S | mensaje interceptado (tras Wire 36) |
| 23 | The Automaton Orchestra | 21B (21A cuaderno I) | IV · Lutenist’s Key | Clavar púas en el cilindro: FACADE espejada (dif. 2), camino sin audio; Parte II «The Rehearsal» (manivela a compás) | ✅ + capa clara | U | **nota 2** (`note2`) |
| 24 | The Fly Tower | 22A (22B Ashes) | V · plumb-bob | Clinómetro a 38° + contrapesos con reloj de cortina (dif. 4), side quest «The Chief» | ✅ + capa clara · abre sin pausa tras S23 | Y | `chief_walk` |
| 25 | The Shadow Theatre | 23A (QR ✅) + 23B | VI · Twin Disc | Montar el escenario desde la página (lámparas II·IV·VI) + 3 escenas de sombras → ALWAYS; **trasluz** de 23A sobre 23B como confirmación (dif. 3); los fallos cuestan (A-69) | ✅ + capa clara · QR 23A | L | carta II de Aurelia |
| 26 | The Hall of Mirrors | 24A (**doblez**) + 24B | VII · pluma gemela | Laberinto de 20 pasos venecianos: mitad oeste con farolas y sombra, mitad este **doblando la página** por el eje (dif. 5, pico); velas que se gastan (A-69) | ✅ + capa clara | H | **reflejo de espaldas** (`reflection`) |
| 27 | The Kaleidoscope Lantern | 25A + 25B | VIII | Girar y alinear cristales → NORTH; con las gafas del Servant, ANSWER (D-24); llave tras tres ritmos fallados (A-69) | ✅ + capa clara | M | **nota 3** (`note3`) · carta III de Aurelia |
| 28 | The Stage of the Mirror Speaker | 26A + 26B | IX · **WHERE** · Meridian Dial | Encajar 9 fragmentos (ceremonia, sin teclear); el espejo entero dice el WHERE | ✅ + capa clara | — | huida con el Astrolabio (`s28-climb`) |

Reglas de variedad (ficha del Operador, 21-oct): nunca dos salas seguidas con la misma interacción; como mucho la mitad acaba tecleando; sonido en S22 y S23 con camino sin audio; una sala suave después de cada dura.

### 2.4 Regreso a la Torre I, Bóveda y final — ✅ construido y en `main` (diseño 30-nov, A-62; abierto para Silvia desde el 8-dic)
**Diseño completo en [guide/08](guide/08_TOWER_I_AND_FINALE.md).** Construido el 30-nov (`9175ff7`), rehecho más largo el 9-dic (`8c1bb86`, `edaf2c1`) y repasado en la auditoría de cierre del 12-dic (`0f90eed`, `92de269`). Cuarto camino `peaks` del mapa (`web/assets/js/tower-dome.js`, `web/hub/js/peak-watch.js`, `web/hub/js/tower-frame.js`).
| Est. | Nodo | Fichero | Cara impresa | Juego | Glifo | Premio | Espera (`peak-watch.js`) |
|---|---|---|---|---|---|---|---|
| — | — | Wire 69–70 | (26B) | Subida por el Chasm Pass | — | las cuatro hojas 27A–28B (en mano) | 3 h desde la respuesta al Wire 69 |
| 29 | 49 | `stations/s29-cold-dome.js` | 27A (QR, `SEALS[49]`) | La cúpula, la luz por los espejos I → IV → VII → V; Parte III con ráfagas frías (A-69) | A | `chart_case` | sello 27A tras la subida |
| 30 | 50 | `stations/s30-burnt-chart.js` | 28A | La carta quemada en ocho pedazos sobre las seis estrellas nativas → 41° | E | `vow_chart` | 2 h |
| 31 | 51 | `stations/s31-alignment.js` + `s31b-bridge-memory.js` | 28A | Tres anillos contra el enmascarado + recuerdo jugable del puente (rehecho, A-70) | O, T | `astrolabe`, `ash_mask`, `joined_discs` | 3 h |
| 32 | 52 | `stations/s32-fourth-door.js` | 28B | La llamada de Aurelia + seis anillos SILVIA; Book of Seekers, carta, sobre lacrado, constelación, película final «The Way Here» (`9ff2557`), «The Order thanks its Keeper» | — | — | 2 h |

Wire 69–86 en `web/hub/js/wire-script-peaks.js` (página del cuaderno «The Man in the Mask», nota de la máscara firmada «◐ C.»). Juego QR extra tras S29: «The Frozen Descent» (27A). **Lo que falta del final no es código, sino tareas del Operador: §5.3.** (Estado anterior al 30-nov, solo como historia: no existían ni nodos > 48, ni Wire ≥ 45, ni hoja 27.)

---

## 3. The Cipher Ledger (26 letras, valores internos)

> **Regla 9:** la web y las hojas NUNCA muestran valores; este cuadro es solo para agentes. Los 26 valores son una permutación exacta de 1–26 (verificado: las 30 ecuaciones de `CLUE_EQUATIONS`, `hub-core.js:3287`, se cumplen).

| Letra | Valor | Entrega del glifo | Ecuación que la fija |
|---|:-:|---|---|
| O | 23 | hoja | `A+O=30′` (06) + `O−A=16` (07) |
| A | 7 | hoja | ídem |
| K · G | 26 · 22 | S07 · S09 | `K+G=48°` (06) + `K−G=4` (09) |
| P · B | 21 · 17 | S06 · S09 | `B+P=38°` (06) + `P−B=4` (09) |
| V · E | 12 · 2 | S09 · hoja | `E+V=14′` (06) + `V−E=10` (09) |
| T · F | 16 · 6 | hoja · S09 | `F+T=22″` (06) + `T−F=10` (09) |
| D · C | 18 · 24 | S03 | `D+F=24` · `C−T=8` (S14) |
| R | 3 | S10 | pista «tercera runa» → `R×2=F` (S12) |
| X | 15 | S10 | `X+E=17` (S10) |
| Q | 14 | S11 | `Q+E=16` (S11) |
| Z | 5 | S12 | `O−Z=18` (S12) |
| W · N | 19 · 11 | hoja | `W+A=26` · `N−E=9` (S15) |
| S · U | 13 · 4 | hoja | `U+Z=9`, `S+U=17` (S16) |
| Y · L | 25 · 1 | hoja | `Y−O=2` · `L+G=23` (S17) |
| H · M | 20 · 9 | hoja | `H−U=16` · `M+T=25` (S18) |
| I | 10 | hoja | `I+E=12` (S19) |
| **J** | **8** | hoja | **`[I]+[J]=18` en S19** (decisión 16-nov; antes `J×2=T` en S22) |

- S13 aporta comprobaciones (`P−A=14`, `Q+Z=19`). **Decisión 16-nov:** el **Stage Path no tiene operaciones matemáticas como recompensa** (S20–S28 sin ecuaciones) y **Silvia debe tener los 26 valores al terminar S19** (el WHEN es 18–20 dic). Por tanto la **J pasa a S19** con `[I]+[J]=18`, que **sustituye** a la comprobación `Z+D=23`; S22 pierde `[J]×2=[T]` (`gallery-jt`).
- Tras S19 Silvia calcula **26 de 26**. **Uso final:** el Ledger completo es la **llave de la Bóveda**: cerradura de **6 diales con el valor de cada letra de SILVIA: 13 · 10 · 1 · 12 · 10 · 7** (decisión 16-nov, A-38; sustituye a la idea de la frase del Email 1, descartada por el Operador). Al completarlo hay una **escena breve de Aurelia y Hermes** (sin mostrar valores).
- **Implementado en local el 16-nov (A-01, A-02, A-03; sin commit ni despliegue):** `CLUE_EQUATIONS` (`oracle-zd` y `gallery-jt` fuera; `oracle-ij` dentro), recompensas y Wire de S19 y S22, telemetría 32 y 44, cuaderno de Hermes, escena `ledger-complete.js`, smoke (S19 incluye ahora la comprobación de los 26 valores y que la escena no muestra números). Verificado: `s19`, `gallery`, `notebook`, `wirechat`, `tester`, `ledger` en verde; falta pasar el smoke completo antes de desplegar. **Silvia aún no ha llegado a S19**, así que nada de esto le afecta hasta desplegar.
- Ledger real de Silvia: sembrado con O=23 y A=7 (excepción deliberada a la Regla 9, `hub-core.js:1101`); su guardado del 12-nov lleva 14 letras.
- Tabla completa con ecuaciones, ids y `requires`: [guide/01 §3.3–3.4](guide/01_FOUNDATIONS_AND_CONSTELLATION.md) y [guide/04 §2.1](guide/04_SYSTEMS_AND_DOC_AUDIT.md).

### 3.1 Estado de Silvia en el Ledger (guardado en Supabase del 17-nov-2026, 12:27 CET)

> **Histórico.** El guardado del 26-nov ya tenía el **Ledger completo** (26 de 26) y el Desert Path terminado ([guide/08 §0](guide/08_TOWER_I_AND_FINALE.md)). Su punto actual en el Stage se lee en Supabase (§7), no en esta tabla. Lo que sigue se conserva como registro.

- **Dónde está:** S15 (Sandstone Labyrinth) completada el **16-nov 23:38** con los 3 hallazgos, las 4 voces y 0 close calls; **sueño de 1998 visto**; sellos I, II y III; Wire en el paso 18, en la marcha de 18 h a Cairn IV, que llega el **17-nov 17:58 CET**. Lo siguiente: **The Spyglass on the Natural Bridge** y **S16**. Detalle y respuestas en [`SILVIA_PLAYTHROUGH_LOG.md` §5](SILVIA_PLAYTHROUGH_LOG.md). Este punto se copia en el perfil de Carles y en el de Silvia sin nube (`story-point.js`, bandera `order_story_dream_v2`).
- **Pendiente en su Ledger:** aún no ha escrito `[W]+[A]=26` ni `[N]−[E]=9` (Cairn III), aunque ya los tiene.
- **Valores que ya ha descubierto (16 de 26):** O 23 · A 7 · K 26 · G 22 · P 21 · B 17 · V 12 · E 2 · T 16 · F 6 · X 15 · Q 14 · Z 5 · R 3 · D 18 · C 24.
- **Ecuaciones resueltas: 19 de 30.** Pendientes (aparecen al completar su estación): `cairn3-wa`, `cairn3-ne` (S15) · `cairn4-sum`, `cairn4-diff` (S16) · `cairn5-yo`, `cairn5-lg` (S17) · `stele-hu`, `stele-mt` (S18) · `oracle-ie` y la nueva `[I]+[J]=18` (S19). `oracle-zd` y `gallery-jt` desaparecen (A-01, A-02).
- **Letras sin valor todavía y cuándo se dan:**
  | Letra · valor | Estación | Ecuación | Cuándo puede jugarla |
  |---|---|---|---|
  | W 19 · N 11 | S15 Sandstone Labyrinth | `[W]+[A]=26` · `[N]−[E]=9` | ahora |
  | S 13 · U 4 | S16 Cairn IV | `[S]+[U]=17` · `[S]−[U]=9` | 18 h tras S15 |
  | Y 25 · L 1 | S17 Arch of the Solstice | `[Y]−[O]=2` · `[L]+[G]=23` | 18 h tras S16 |
  | H 20 · M 9 | S18 Polybius Stele | `[H]−[U]=16` · `[M]+[T]=25` | 6 h tras S17 |
  | I 10 · **J 8** | S19 Oracle's Horizon | `[I]+[E]=12` · `[I]+[J]=18` | tras S18 |
- **Calendario mínimo hasta el Ledger completo:** 18 + 18 + 6 h de marchas entre S15 y S19 → **≥ 42 h de espera en tiempo real desde que abra S15** (≈ 2 días), más lo que tarde en jugar cada estación. Con un ritmo de una estación por sesión, el Ledger puede estar completo en torno a **20–22 nov**.
- **Qué «sabe» además:** el alfabeto completo de 26 glifos está impreso en las hojas 2–3, así que reconoce todas las letras; la web solo le entrega glifos nuevos en S03, S06, S07, S09, S10, S11 y S12 (D, C, P, K, B, G, V, F, R, X, Q, Z). El resto de valores los deduce por ecuación.
- **Reglas del Ledger de Silvia:** Regla 9 (nunca valores en pantalla); Regla 10 (solo A–Z); O=23 y A=7 estaban sembrados desde el principio (excepción deliberada); cada juego del Desierto da una letra ausente del mensaje del 1-sep (B G J P Q X Z) y que ella no tenía — **la J cumple esa regla en S19**.

---

## 4. Calendario real y margen

| Fecha | Hito | Fuente |
|---|---|---|
| 1-sep 22:22 | Email 1; arranque | Gmail |
| 11-sep | Entrega del diario (hojas 1–7, Italia) | GRIMOIRE |
| 8–10-oct | S09, tormenta (fin real: dom 18-oct 14:00), Email 5 | código/Gmail |
| 22–24-oct | Amanecer, Cairn I, Chasm | log |
| 3-nov | 12B congelada; `NEXT_ADVENTURE_HOLD = false` (liberado) | código |
| 10–11-nov | Clepsydra y puertas de Tower II | código |
| 12-nov | Silvia al pie del Monolito (S14 sin empezar) | `story-point.js` |
| 15-nov | Wire reescrito sin contradicciones, desplegado | `ec7ce59` |
| 16-nov | Auditoría que dio origen a esta guía | |
| 26-nov | Silvia termina el Desert Path con el Ledger completo | guía 08 §0 |
| 30-nov | Torre I, Bóveda y final construidos | `9175ff7` |
| 4-dic | Salas del Stage en su orden impreso | `47ec3e0` |
| 7–8-dic | S21–S27 liberadas; S28 y la Torre I abiertas para Silvia | `a0839c2`, `8f77382`, `7971030` |
| 10–11-dic | Película final «The Way Here»; S23 reiniciada para Silvia desde la puerta; capa clara en S23–S32; S24 sin pausa; QR 2 y 3 | `9ff2557`, `bb33545`, `021efdf`, `78e4949`, `edb1b89` |
| **12-dic** | **Hoy.** Auditoría de cierre y sus arreglos (A-66 a A-70) | `0f90eed`, `92de269`, `f6b570c` |
| **18–20 dic** | **WHEN** (sin hora: «at the setting of the sun», A-58) | S19 |

**Cuenta atrás (12-dic): 6 días hasta el 18-dic.** Esperas obligatorias que quedan en código desde que Silvia gana S23: S24 0 h · S25 5 h · S26 4 h · S27 6 h · S28 8 h · subida 3 h · S30 2 h · S31 3 h · Cuarta Puerta 2 h = **33 h** (28 h desde S25), más el sello de 27A, que exige **tener las hojas 27–28 en la mano antes de que termine S28** (§5.3). Llega antes del 18-dic si juega casi a diario. *(Lo que sigue en este párrafo es el cálculo del 16-nov, conservado como historia.)* Esperas en tiempo real ya fijadas en código desde que Silvia completa cada estación (telemetría del Wire): S14→S15 6 h · S15→S16 18 h · S16→S17 18 h · S17→S18 6 h · S19→S20 18 h · S20→S21 3 h · S21→S22 6 h = **≈ 75 h (≈ 3 días)** de espera mínima hasta S22, más las pausas de S23–S28 (3–8 h cada una: **15–40 h**). Para Silvia el cuello no es el reloj del juego sino **su ritmo diario**; para el Operador, el cuello es **construir 6 salas + la Torre I + el final** (§5). [INFERENCIA a partir de `MARCH_LEGS`/telemetría; Silvia juega aproximadamente 1 estación por sesión.]

---

## 5. LO QUE FALTA PARA TERMINAR EL JUEGO

### 5.0 Decisiones aprobadas por el Operador (16-nov-2026)

Estas decisiones **mandan sobre cualquier guía anterior**. Las marcadas ⏳ aún no están implementadas en código, papel o documentos.

> **Estado a 12-dic-2026:** las ⏳ de esta tabla que tocan a S23–S28, la Torre I, la Bóveda o el final (A-04, A-05, A-07 a A-10, A-13 a A-15, A-17 a A-25, A-27, A-31, A-33, A-38 a A-40, A-42 a A-48) están **implementadas en código** (§2.3–2.4); se dejan como estaban para conservar el registro. Siguen abiertas de verdad solo las que se dicen en §5.3 y la side quest 2 de A-56.

| ID | Decisión | Estado |
|---|---|---|
| **A-01** | **La J se descubre en S19** junto a la I, con `[I]+[J]=18` («The Line of the Shared Cell»), que sustituye a la comprobación `Z+D=23`. Silvia tendrá los 26 valores al terminar el Desert Path | ✅ **implementado en local el 16-nov** (sin desplegar ni commit): `CLUE_EQUATIONS`, tarjeta y recompensa de S19, Wire 31/32 y telemetría, cuaderno, smoke |
| **A-02** | **El Stage Path no tiene operaciones matemáticas como recompensa**: S22 pierde `[J]×2=[T]` (`gallery-jt`) | ✅ implementado en local: S22 ahora entrega las tres palabras de Aurelia «Listen, and answer.» (puerta del nicho, victoria, Wire 43, cuaderno) |
| **A-03** | Al completar los 26 valores: **escena breve de Aurelia y Hermes** (sin valores) | ✅ implementado en local: `web/hub/js/ledger-complete.js` + `css/ledger-complete.css` («The Alphabet Is Whole», una sola vez, flag `order_ledger_complete_seen`) |
| **A-04** | **El Ledger completo es la llave de la Bóveda** (la fuente del código se concretó en A-38: el nombre SILVIA; la frase del Email 1 queda **descartada** como llave) | ⏳ mecánica por diseñar |
| **A-05** | **El WHAT es un extra posterior al juego.** El Hub termina con la **carta de Carles y un sobre sellado «to be opened on the day»**; el regalo físico se entrega **en persona el día del WHEN (18–20 dic)** | ⏳ escena y carta |
| **A-06** | **Silvia termina el Hub antes del 18-dic, con margen** (objetivo: 15–16 dic como máximo) | plan |
| **A-07** | **Pope-E en 1970:** *Carles imita a un enemigo leyenda*: el Pope-E de 1970 (22B, 24B, 25A) es un villano histórico real; en 2026 Carles adopta su nombre y su sello para jugar con Silvia | ⏳ guion del desenmascaramiento |
| **A-08** | **Ceremonia de S28:** Silvia encaja los 9 fragmentos en el **orden en que los ganó**, guiada por el dibujo de cada uno; sin teclear, sin marcas de margen | ⏳ S28 |
| **A-09** | **S23 = colocar púas** en la rejilla del cilindro hasta que la partitura espejada suene (S22 = escuchar y tocar) | ⏳ S23 |
| **A-10** | **Los discos son gemelos:** Hermes grabó el original (S19); Aurelia fundió su copia de bronce con tres aberturas (23B) | ⏳ textos S25 y carta II |
| **A-11** | **Solo S25 usa sello QR** (23A impresa, hash `77d1d1fa` en `SEALS[45]`); S23, S24, S26, S27 y S28 se abren solo por la pausa; no se reimprime nada | ✅ `SEALS[45] = '77d1d1fa'` en `sheet-seals.js`; desde el 11-dic el mismo QR abre además «The Backstage Chase» tras ganar S25 (`edb1b89`). En la Torre I solo 27A lleva sello (`SEALS[49]`) |
| **A-12** | **Pausas S23–S28 de 3 a 8 h** (rango de la Biblia Stage); horas exactas por sala por fijar | ✅ `stage-pause.js` `HOURS`: S23 3 · **S24 0** (11-dic, `78e4949`) · S25 5 · S26 4 · S27 6 · S28 8 h; `HELD = {}` |
| **A-13** | **Torre I = 3 estaciones con juego completo:** *Observatorio*, *Cartas celestes* y *Alineación* (más escenas de Wire) | ⏳ diseño y construcción |
| **A-14** | **El Astrolabio lo gana Silvia en la alineación** (no se lo entrega Pope-E) | ⏳ Torre I |
| **A-15** | **Desenmascaramiento** = escena del Wire en que Hermes repasa cada pista + **página del cuaderno de Hermes** con la fecha real en que Silvia vio cada una; termina con la carta de Carles | ⏳ Torre I |
| **A-16** | **Lore del sueño de 1998 y del catalejo aprobado como canon**, y los **4 detalles del 15-nov** (cabra, «You are late.», manos azules, once horas de cama) pasan a **mensajes fijos** | ⏳ Wire |
| **A-17** | **S23: melodía = FACADE** (F-A-C-A-D-E; invertida suena E-D-A-C-A-F): pista sutil hacia la fachada de la Ópera | ⏳ S23 |
| **A-18** | **S24: el reloj son los asaltantes cortando cuerdas** (una cada 20–30 s baja la cortina); modo sin reloj en accesibilidad; clinómetro a 38° (±2°) | ⏳ S24 |
| **A-19** | **S25: palabra = ALWAYS** (el voto; mitad de «You were always the treasure») | ⏳ S25 |
| **A-20** | **S26: reflejo de espaldas de Pope-E** camina un tramo por delante por el camino correcto, sin girarse, y deja una pluma dorada en la salida (pistas 3 y 4); registra `clue('reflection')` | ⏳ S26 |
| **A-21** | **S27: palabra = NORTH** (la luz de los cristales la deletrea) | ⏳ S27 |
| **A-22** | **S28: la fuga de Pope-E se ve en el espejo restaurado**: al encajar el noveno fragmento, el espejo muestra la fachada y, al fondo, a Pope-E subiendo con el Astrolabio; último mensaje interceptado sin comentario de Hermes | ⏳ S28 |
| **A-23** | **Torre I, juego 1 «Observatorio»:** restaurar la cúpula con luz (reorientar espejos y lentes rotas hasta el anaquel de las cartas) | ⏳ |
| **A-24** | **Torre I, juego 2 «Cartas celestes»:** reconstruir una carta quemada colocando fragmentos con las seis estrellas nativas del Astrolabio como puntos fijos | ⏳ |
| **A-25** | **Torre I, juego 3 «Alineación»:** tres diales (rumbo de la Torre II, rumbo 354° de la Torre III, vertical de la Torre I) contra Pope-E, que mueve un dial cada cierto tiempo; al alinearlos Silvia gana el Astrolabio. **La memoria del puente de Aurelia (1971) ocurre durante la Alineación** | ⏳ |
| **A-26** | ~~Cerradura de 5 diales con las sumas de la frase del Email 1~~ **DESCARTADA el 16-nov** (el Operador no quiere que esa frase aparezca ni que los glifos se usen para ello). Sustituida por **A-38** | ❌ |
| **A-27** | **La Torre I tendrá web y 4 caras impresas (hojas 27 y 28):** 27A Observatorio · 27B cuaderno de Aurelia IV (el puente) · 28A Cartas celestes + Alineación · 28B hoja final de la Orden. Llegan **todas juntas, en persona o con la «paloma»** al empezar la Torre I | ⏳ diseño, impresión (≈ 2 semanas) |
| **A-28** | **«56 días»:** se reencuadra como la primera fase de la Orden; no se reescribe el Email 1 | doc |
| **A-29** | **Limpieza documental aprobada** (§8): archivar históricos, corregir Biblias y regenerar las copias de CLAUDE/GEMINI/Cursor | ✅ ejecutada (§8) |
| **A-30** | **Consecuencias reales en el Wire desde el paso 14 en adelante** (lo que Silvia aún no ha jugado: S15 en adelante y Torre I): cada decisión deja una marca que cambia un texto posterior, un objeto o el final. Lo ya jugado hasta Cairn II (S14) no se toca | ⏳ Wire 14+ · S15 hecho (16-nov): paso 13 elección 0 marca el campamento, `nightOil` amplía la lámpara, voces/destellos cambian los pasos 15–16 |
| **A-31** | **El nombre que Silvia da a Hermes (paso 1)** se usa en la carta final y en 2–3 momentos clave; en el chat sigue siendo «Hermes» | ⏳ |
| **A-32** | **Los objetos huérfanos** (11 de 24) ganan **uso como ventaja opcional o guiño**, nunca como puerta obligatoria | ✅ Desert (18-nov, ver A-49) · ⏳ Stage y Bóveda |
| **A-33** | **Premios S20–S28:** cada sala da fragmento + **un objeto con uso posterior** + una **huella de Aurelia o Pope-E** + **página del cuaderno** + **2 preguntas de Ask Hermes** (también se añaden a S20, S21 y S22) | ⏳ |
| **A-34** | **Los 14 glifos que la web aún no entrega (A E H I J L M N O S T U W Y) se reparten hasta el final del juego**; hoy Silvia solo conoce los 12 que dio la web (D C P K B G V F R X Q Z) | ⏳ plan de reparto por decidir |
| **A-35** | **La web nunca pide escribir en el papel.** Silvia puede anotar en su diario si quiere, pero ninguna escena lo exige ni lo ofrece como botón | regla |
| **A-36** | **Silvia ya tiene las 8 hojas 19–26 en la mano:** puede leer 22B, 24B, 25B, 26A y 26B (Pope-E, la Ópera) antes de llegar a esas salas; la web no depende de que no las lea | hecho |
| **A-38** | **Bóveda: la llave es el nombre SILVIA.** Cerradura de **6 diales: 13 · 10 · 1 · 12 · 10 · 7** (valor de S, I, L, V, I, A en el Ledger). Exige los 26 valores; no se muestra la frase del Email 1 ni se usan glifos para la puerta. Pista de Aurelia: «the key is the one she answers to» | ⏳ Torre I |
| **A-39** | **Reparto de los 14 glifos (A E H I J L M N O S T U W Y): 2 en el Desierto, 8 en el Stage, 4 en la Torre I.** Desierto: **I y J en S19**. Stage: **W en S20, N en S21, S en S22, U en S23, Y en S24, L en S25, H en S26, M en S27** (S28 solo el espejo). Torre I: **A en el Observatorio, E en las Cartas celestes, O y T en la Alineación**. Cada entrega es una tarjeta «A new glyph» (los 26 SVG `ecl-*.svg` ya existen); nunca muestra valores | ⏳ |
| **A-40** | **El final cambia según el estilo de juego en las 5 piezas:** despedida de Hermes, constelación personal, línea de Aurelia, línea de la Mirror Speaker y texto del desenmascaramiento (tono dominante + consecuencias reales del Wire + nombre dado a Hermes) | ⏳ |
| **A-41** | **Constellation: pulido completo** de Flower, Matrix y Zodiac (rejugables, teclado, reduced-motion, soluciones solo en modo tester, reinicio que funcione) | ⏳ |
| **A-42** | **Módulo común de pantalla de recompensa** (con el resumen de la partida) y **`fitSpeed` en todas las escenas 3D**, aplicados a S15–S28 | ✅ S15–S22 (21-nov): `web/hub/js/reward-screen.js` común, recompensa de S21 y S22 con su botón, `fitSpeed` en las escenas del Stage · ⏳ S23–S28 al construirlas |
| **A-43** | **S24, pesos:** saco = 3, lingote = 5, masa de la cortina = 14 (3 sacos + lingote = 14, las piezas dibujadas en 22A), leída en una **placa de bronce** de la cortina; la dificultad 4 viene del reloj, no del cálculo | ⏳ S24 |
| **A-44** | **S25, reliquia = «The Twin Disc»** (el disco de bronce de Aurelia, 24 radios y tres aberturas): se ve a trasluz, sirve como dial en la Alineación y en la carta II | ⏳ S25 |
| **A-45** | **S26, formato:** 3D en tercera persona con pasos en rejilla (flechas o toque), espejos que duplican el reflejo, sin tiempo; el reflejo de Pope-E marcha por delante | ⏳ S26 |
| **A-46** | **S28, orden:** cada fragmento lleva el dibujo que ganó en su sala; Silvia lo coloca en su hueco; uno equivocado desliza de vuelta sin penalización; la Mirror Speaker da una pista tras 3 fallos | ⏳ S28 |
| **A-47** | **Notas de Pope-E (texto aprobado):** nota 2 (S23, en el cilindro) «You were never only the seeker.»; nota 3 (S27, en la terraza) «The last door does not need me. Walk.»; sello de ceniza (círculo partido, ◐ invertido); en los mensajes interceptados la llama siempre «the key» | ⏳ S23, S27 |
| **A-48** | **Eje emocional del Wire 45–68:** Hermes duda, Aurelia recuerda por partes y Silvia decide; sus respuestas inclinan la confianza en uno u otro (tono cálido/protector/táctico/analítico). 4 pasos por estación (salida, viaje, balance, cierre), mensajes cortos, 1–2 decisiones con 3 ramas y una consecuencia guardada | ⏳ Wire 45–68 |
| **A-49** | **Uso de los objetos del zurrón (18-nov):** dos mecánicas (`web/hub/js/relic-use.js`): la bandeja **«Hermes asks»** sobre el juego y el botón **Use** del inspector; **el objeto gastado desaparece** (`order_relics_spent`, viaja con la nube). Nunca es puerta obligatoria: cancelar siempre deja seguir. **S17:** aceite de lámpara (coloca el primer rayo de noche; sin él, ese rayo espera 45 s), espejo de señales (se entrega a Hermes; no se gasta), lente (guiño). **Marcha 22:** los odres se gastan. **S18:** la moneda del Servant se enseña ante la estela (pista 1; no se gasta) y el Falcon Weight hace de contrapeso de la escotilla si no se debe a los guardianes. **Regreso a Tower II:** los cinco sellos se entregan uno a uno y quedan en el arco; halcón + ibis pagan a los guardianes; la copia de los asaltantes se enseña al Servant. **S19:** llave (puerta de la escalera interior; vuelve al Servant), lámpara de los fundadores (escalera; pista 1 del disco), moneda (hueco de la losa; pista 1 del sigilo; se gasta), guijarro (se devuelve a Aurelia; dice «always»). **Pendiente:** Stage Path (fragmentos, pluma) y Bóveda (sello de lacre, sello de los guardianes, estrella dorada). | ✅ Desert |
| **A-50** | **Estándar S15–S16 aplicado a S17, S18 y S19 (19-nov):** recompensa animada en las tres (`web/hub/css/stations/desert-reward.css`, clases `drw-*`; en S17 sale tras la ceremonia de los cinco sellos), **película de cierre** en S18 y S19 (`order_stele_cine_outro`, `order_oracle_cine_outro`), páginas impresas 17A y 18A dentro del juego, salida directa al Field Wire (S17, S18) o al pasaje al Stage (S19), y **tres hallazgos ocultos en el atrio de S18** (`order_stele_finds`: gafas del Servant, cuaderno de guardia, olla de brea de los Ashes) con «Back through the fire» para los que falten; comprobados con `scratch/verifications/s18_finds/finds_solver.py` (las gafas están en todo cruce más corto de 13 turnos; el cuaderno y la olla cuestan los 2 turnos de margen y no caben en el mismo cruce). El Wire 27 reacciona a cada hallazgo. | ✅ código · lore en D-23 |
| **A-51** | **Evento final del Desert Path (19-nov), aprobado por el Operador:** ya no es la tarjeta «From the Desert to the Stage» al cerrar S19 (retirada). S19 manda al Field Wire; tras el paso 32, la barra del Wire llama a **«Dawn at the gates»** (`web/hub/js/desert-farewell.js`): (1) escena jugable de despedida en las puertas de bronce (motor de `s13b-gates-tower-ii.js`, modo `farewell`, con Aurelia sin velo como tercer personaje): Silvia elige los gestos y luego «East»; (2) pantalla **«The Desert Path, walked»** (doce lugares en oro, cinco sellos, hallazgos, objetos gastados, el WHEN y sus decisiones); (3) **telón** que se cierra y abre sobre la ceremonia del capítulo IV. **Lore aprobado:** Aurelia deja el velo de Oracle al Servant («The desert can do without an Oracle for one winter»); los cinco sellos quedan ardiendo en el arco («As long as they burn, the house is kept»); último uso de tres objetos (decimotercer nudo del cordón rojo, brújula corregida dos grados al este, pedernal para la lámpara del Servant, que se gasta). **No aprobado:** el recado del Servant a Silvia. Claves: `order_desert_farewell_pending` (la pone S19 al ganarse; mientras exista, el Stage Path no aparece en el mapa) y `order_desert_farewell` `{done, veil, cord, compass, flint}` (desde el 21-nov también `book`, `specs`, `coin`: A-54, A-55). Los guardados que terminaron S19 antes de esto siguen como estaban. El Wire 33 y las notas de la brújula y el cordón recuerdan los gestos. | ✅ |
| **A-52** | **Último juego del Desert Path (19-nov), pedido por el Operador: el WHEN se descubre con los valores de las letras.** En la Parte II de S19 el disco ya no deletrea la fecha: sus 24 avistamientos llevan las 24 letras que Silvia sabe pesar (todas menos I y J) y, al alinearlo con el cielo, pasa a la **balanza del Oracle**. Aurelia canta **tres acertijos**; la respuesta de cada uno es una palabra y su **peso en el Cipher Ledger de Silvia** es un número de la fecha: **FEAR = 18** (primer día), **LUX = 20** (último día), **ERA = 12** (mes): «from fear to light». Capas aprobadas: cada pesada devuelve a Aurelia un recuerdo canónico (la terraza y el frío, el fuego y las cartas, la voz de Hermes); **balanza de bronce** en el altar (3D y panel) que nunca dice si se pasó o se quedó corta; **el rayo que se va** (4 min por palabra, 6 tras dos pérdidas; si se agota, vuelve con la luna y solo se repite esa pesada). **Regla 9:** la página solo muestra bajo cada letra el número que Silvia ha escrito en su propio Ledger (o «?»), nunca el verdadero ni la suma. Ayudas: una línea extra del acertijo a los 3 fallos, la inicial a los 6, y escalera de pistas `s19-weigh`. Claves: `order_oracle_weigh_step`, `order_oracle_weigh_word`, `order_oracle_word_fails`, `order_oracle_weigh_fails`, `order_oracle_beams_lost`. No aprobado: el guiño de las dos últimas letras. | ✅ |
| **A-53** | **El jefe de los BC Ashes es Pope-E, y Pope-E es Carles disfrazado (21-nov, resuelve D-22).** Canon: Biblia Maestra §13 y Stage Bible §9. «BC» = *Before Christ*: una secta, guardianes del primer fuego. **Solo se desenmascara en la Torre I** (A-15): nada visible lo dice antes. Llama a Silvia «the key» y nunca hace daño a nadie. Pistas: sello de ceniza (◐ invertido), la cita «You were never only the seeker», la pluma dorada, que la protege, «the key». Canales: 3 notas, el reflejo de espaldas en S26 y mensajes interceptados en el Wire; cada pista guarda su hora en `order_ashes_clues` con `EclipseNotebook.clue(id)` para la página del desenmascaramiento. En el Desierto solo hay guiños sin nombre: la voz del jefe en S15, «that walk» de la copia de los asaltantes (Show Hermes, ya en el Stage) y la pluma gemela | ✅ canon · ⏳ pistas del Stage y Torre I |
| **A-54** | **«He came down» (21-nov, resuelve D-23, «las dos cosas»):** en la despedida de las puertas (`s13b-gates-extras.js`, `fw_book`/`fw_specs`), solo si Hermes sacó del fuego de S18 esos hallazgos (`order_stele_finds`). **Cuaderno de guardia:** Hermes se lo devuelve, el Servant lee la entrada de octubre de 1998 y le da la pluma; Silvia elige la última línea entre tres («He came down.» · «He came down. It took him twenty-eight years.» · «He came down, and he was not alone.»); el Servant arranca la página → reliquia **`watch_page`** «The Last Line of the Watch» (SVG en `web/assets/items/`). Uso: el **desenmascaramiento** (Hermes la lee) y la hoja **17B** «The Desert Oracle» (dos notas del mismo atardecer, desde los dos extremos). **Gafas:** el Servant se las regala («In a theatre, surveyor, look twice at everything») → reliquia **`servant_spectacles`**; la lente rajada desdobla la luz y en **S27 revela una segunda palabra secreta** (palabra en D-24). Se guarda `order_desert_farewell.book` (`plain`/`late`/`two`) y `.specs`; tarjeta de despedida, «The Desert Path, walked», notas del zurrón y Show Hermes lo recuerdan. El menú de gestos muestra 4 a la vez + «East». Smoke `fwgifts` | ✅ código (sin commit) · ⏳ usos en S27 y Torre I |
| **A-55** | **La sexta puerta: una por camino (21-nov).** Cada camino de las puertas deja un **token**: *humble* = el nudo flojo del cordón rojo (`red_cord`), *bold* = la moneda del Servant (`servant_coin`), *observer* = el sello de los guardianes (`statue_seal`). Usarlo en la Bóveda abre **«The Book of Seekers»**, donde Silvia firma en pantalla. La moneda se gasta en la losa de S19: en la despedida, **solo en el camino bold**, el Servant la devuelve («never spent, only lent», `fw_coin`, `order_desert_farewell.coin`). Opcional, nunca puerta (A-32) | ✅ token bold · ⏳ Bóveda |
| **A-56** | **Cinco side quests (21-nov), todas opcionales y nunca puerta (A-32):** cada una con 1 disparador, 1–2 latidos del Wire y 1 objeto o premio. (1) **«He came down»**: disparador = cuaderno hallado en S18; latidos = Wire 27 + despedida; objeto = `watch_page` (A-54) ✅. (2) **«The copyist’s hand»**: disparador = enseñar la copia de los asaltantes (`raiders_survey`) a Hermes después de la nota 2 de S23; latido = la copia es del copista desertor, pero la nota al margen tiene la misma letra inclinada que la nota del cilindro; premio = pista `margin_hand` en `order_ashes_clues` ⏳. (3) **«The feather’s twin»**: disparador = la pluma dorada tras el fragmento 1 (latido ya escrito en Show Hermes: «Its twin.») y la pluma que deja el reflejo en S26; objeto = la pluma gemela, que sirve de cálamo para firmar en el Book of Seekers ⏳. (4) **«The Chief»** (S24): disparador = tener la copia de los asaltantes en S24; enseñarla a su jefe frena la cortina (el reloj de A-18); latido = Hermes reconoce «that walk» (ya escrito en Show Hermes); premio = cortina más lenta + pista `chief_walk` ⏳. (5) **«The lens and the eclipse»**: disparador = la lente chamuscada (`spyglass_lens`) en la Alineación de la Torre I; avisa unos segundos antes del próximo dial que va a mover Pope-E; latidos ya escritos en Show Hermes («cut to follow… the Grand Eclipse», «ground in your observatory») ⏳ | 1 ✅ · 3 ✅ (`feather_twin`) · 4 ✅ (`chief_walk` en `s24-fly-tower.js`) · 5 ✅ (lente en `s31-alignment.js`, `27261b1`) · **2 ❌ no implementada:** ningún código registra `margin_hand` (solo aparece en la lista de pistas de `wire-script-peaks.js`, como no vista); propuesta de la auditoría del 12-dic: **descartarla** (decisión del Operador, §5.3) |
| **A-57** | **Inmersión del Wire (21-nov, H-07 #5 y #7):** **radio en los juegos** (`web/hub/js/game-radio.js` + `css/game-radio.css`): Hermes saluda al abrir cada una de las 15 estaciones, habla tras los fallos 1, 3 y 5, anuncia cada nota de la escalera de pistas (evento `eclipse-hint`) y una vez si ella calla mucho rato; nunca regala nada, nunca tapa películas, how-to, bandeja ni recompensa; botón 📻 en la cabecera (`order_radio_quiet`); las escenas de historia quedan fuera. **Show Hermes** (`web/hub/js/wire-show.js`, botón en Ask Hermes): Silvia le enseña cualquier objeto del zurrón y él contesta según el punto de la historia (`order_wire_shown`, evento `wire-show`). Smoke `radio` y `wireshow` | ✅ |
| **A-58** | **El WHEN no lleva hora de reloj: «at the setting of the sun» (resuelve D-01).** La 18A **no se reimprime**: el juego se adapta a la hoja. La 13A del visor es la versión del 13-oct, sin dintel. Notebook/Chronicles con páginas para la escena 13B, el sueño y el catalejo (resuelve D-14), visor 📖 con imágenes de página del Desierto, y smoke con Cairn I y el árbol de la escena 13B (`cairn1`, `gatestree`) | ✅ |
| **A-59** | **Líneas nuevas aprobadas como canon (21-nov, resuelve D-25):** el guijarro que Aurelia afinó para que el pilar cantara en otoño («Forty-five autumns», «In case you ever came that way»); la lente chamuscada «ground in your observatory»; «Doors in the Order remember their seals / keys»; el nudo del cordón rojo más flojo que los demás («I have never asked him why», token humble de A-55); la moneda «never spent, only lent» (A-55). Viven en `wire-show.js` y `s13b-gates-extras.js` | ✅ |
| **A-60** | **Construcción del Stage Path (22–25-nov, orden del Operador «aplicar todo… y crear todas las demás»):** S20–S22 al estándar (panel tranquilo, escenografía completa en S21 y S22, glifos W/N/S en la pantalla de recompensa con `glyph:` en `reward-screen.js` y el módulo `glyph-card.js`); S23–S28 construidas con el patrón de S20–S22 (juego 3D, How to play, pistas, reliquias, Ask Hermes, cuaderno, previously, ambiente, radio, smoke); **Field Wire 45–68** y ceremonias 49/57/65/69; el último mensaje interceptado llega antes de la ceremonia final. **D-24 resuelta: la segunda palabra de S27 es ANSWER** (`order_kaleidoscope_lantern_answer`). Arnés, briefs e informes por sala: `scratch/verifications/stage_build/` | ✅ código (commit `96679ea`) · lore nuevo aprobado el 30-nov (D-26) |
| **A-61** | **Identidad propia del Stage Path (29-nov, orden del Operador: «que no sea una repetición del Desert Path»). Bloque 1, marco y Wire, hecho:** `web/hub/js/stage-frame.js` + `hub/css/stage-frame.css` vigilan las nueve salas desde fuera: **telón** (tres golpes, nueve candilejas, el terciopelo se abre; rápido en la segunda visita; nunca con movimiento reducido; nunca recibe clics), **caja de música** (el motivo F-A-C-A-D-E suena una nota más larga por cada fragmento ganado) y **llamada al espejo** en la recompensa (el espejo en pequeño y la pieza nueva cayendo en su sitio, «Fragment IV takes its place · 4 of 9»). **Wire:** seis luces propias (`velvet`, `ropes`, `linen`, `glass`, `prism`, `limelight`, pasos 45–68) y **voces nuevas** en el guion (`{ from, say }` en `wireSeq`): Aurelia escribe con su propia burbuja (55, 56, 57, 64), el cristal repite a Hermes al revés (58), parte en directo desde el peine (50), la línea calla y la Mirror Speaker escribe reflejada, y un toque gira el cristal (67); `{ tune }` = melodía que se toca en el chat (47). Las pausas se llaman **Interval** en tarjeta, Wire y guion. Smoke `stageframe`. **Bloque 2, mapa, hecho salvo el corte de la torre (29-nov):** el reflejo del espejo es una **fotografía** de Antigravity (`web/assets/stage/mirror_reflection.webp`); mientras falta una pieza, **cada fragmento colocado muestra su propio detalle del lugar** (luna, ventana con vela, arco, caballo alado, escalera bajo un farol, fuente, tejado de cobre, farola, puerta abierta: tabla `GLIMPSE` en `stage-mirror.js`, la misma del instalador) y **con la novena pieza todo el cristal muestra la casa entera**, con nieve cayendo y sus luces; al lado, **«The programme of the night»** (las nueve salas, su estado y la **vela del entreacto**, tan alta como la espera que queda); el telón también se abre sobre el mapa una vez por visita. **Objetos:** los nueve fragmentos del zurrón se recortan de esa foto y los seis objetos nuevos son fotos de Antigravity (`python3 scratch/utils/stage_assets_install.py` instala lo que llega a `scratch/stage_assets/`). Regla del Operador: **todo objeto del inventario, presente o futuro, lleva imagen de Antigravity** (faltan `watch_page` y `servant_spectacles`: PROMPT 6; plantilla fija: PROMPT 7). **Vista «The Tower» (30-nov):** segunda vista del mapa con el grabado de la torre abierta (`tower_cutaway.webp`): salas ganadas iluminadas, las dos lámparas en la siguiente, las demás a oscuras (`ROOMS_IN_TOWER` en `stage-mirror.js`); telón con terciopelo, flecos y candilejas de concha reales; el programa va impreso sobre su papel. **Bloque 3, un gesto único por sala (30-nov, encargo común `scratch/verifications/stage_build/GESTURES.md`):** S20 espejo de mano sobre la máscara que dibuja (Parte II) · S21 girar la lente · S22 la trompetilla · S23 la manivela (volante que gira el cilindro; juguete al ganar) · S24 izar manteniendo pulsado (línea de mano y aparejo; el trinquete sujeta) · S25 llevar la llama (el puntero es una vela) · S26 levantar la vela antes de pisar (el cristal responde con una segunda llama; el doblez sigue siendo del papel) · S27 mirar a través de la linterna (caleidoscopio a pantalla completa que se gira con la mano) · S28 encajar el espejo a mano con las piezas reales de la foto. Cada gesto se enseña una vez con una mano fantasma (`order_<sala>_gesture_seen`), los controles antiguos siguen como segunda vía y cada sala tiene su prueba `sNNgesture` en el smoke. **Bloque 4, sonido grabado (30-nov):** 50 efectos (`assets/audio/stage/sfx/`, `StageFrame.sound(name)` con caída al sintetizador) y 12 pistas (`assets/audio/stage/music/`, campo `track` en `ambience.js`, bucle con fundido propio; una por sala, mapa y Wire del Stage; `sting('mirror_whole')` al completar el espejo). Niveles (`trackLevel`) pendientes del oído del Operador. Encargos a Antigravity y bandeja de entrega: `scratch/stage_assets/` (`ANTIGRAVITY_PROMPTS.md`, `view.html`) | ✅ bloques 1–4 en código, sin commit · ⏳ niveles de música, `watch_page` y `servant_spectacles` (PROMPT 6) · textos nuevos aprobados el 30-nov (D-26) |
| **A-62** | **Torre I, Bóveda y final: diseño cerrado en ronda de 36 preguntas (30-nov; resuelve D-19).** Marcha corta de 3 h por el Chasm Pass; suben Hermes y Aurelia; observatorio tomado por los Ashes; mapa = cúpula vista desde dentro con tres gajos; identidad cercana a Constellation con elementos nuevos (diafragma de latón, escarcha, la llamada de Aurelia como motivo) y música y sonido nuevos de Antigravity; pausas de 2–3 h; juegos con dificultad 3 · 4 · 5: **S29 «The Cold Dome»** (Polaris por la rendija, cuatro espejos girados a mano; ruta comprobada I, IV, VII, V), **S30 «The Burnt Chart»** (el cielo del 23-sep-1970 en ocho pedazos sobre las seis estrellas nativas; revela el rumbo 41° de la Torre II, deducido de las leguas impresas en 26B), **S31 «The Alignment»** (plomada, Meridian Dial a 354° sujeto con el alfiler de Aurelia, los dos discos juntos a 41°, contra el enmascarado); **recuerdo del puente jugable** a mitad de la Alineación (un gesto: lanzar el estuche; Aurelia recuerda que eligió las cartas y que oyó a Hermes sin poder contestar); **la Bóveda está bajo el puente roto**; la máscara cae sin verse la cara, Hermes no sabía nada, tono tierno y breve, nota firmada «C.»; cerradura de seis diales 1–26 tras la llamada de la carta III; dentro, Book of Seekers, foto de la carta a mano de Carles y el sobre lacrado que no se abre; final de 4 tonos; el Hub queda como recuerdo («The Order thanks its Keeper») y correo a las 22:22. **Regalo real:** se entrega en persona (carta a mano + lo que vaya en el sobre); hojas 27–28 impresas en casa y entregadas en mano; sin cofre físico. *(La versión del 30-nov, «El Cascanueces en 2027, no en Viena», quedó superada el 2-dic: Viena es real, ver A-63. El contenido exacto del sobre sigue siendo tarea abierta del Operador, §5.3.)* **Hojas:** 27A «The Cold Dome» · 27B «The Bridge» · 28A «The Burnt Chart» · 28B «The Fourth Door»; Antigravity hace la página entera. Detalle, textos y calendario: [guide/08](guide/08_TOWER_I_AND_FINALE.md); números compartidos: `scratch/verifications/tower_build/tower_data.json` | ✅ diseño · ✅ cuarto camino `peaks` en el Hub (30-nov, sin commit): tarjeta, mapa de la cúpula `assets/js/tower-dome.js`, guardias `hub/js/peak-watch.js`, marco `hub/js/tower-frame.js`, fichas de los nodos 49–52, smoke `peaksmap`; arnés y encargo común en `scratch/verifications/tower_build/` · ✅ **S29 «The Cold Dome» y S30 «The Burnt Chart» construidas e integradas** (30-nov, `lead/integrate_rooms.py`: modales, reliquias `chart_case` y `vow_chart` con imagen provisional oscura hasta que llegue la foto, glifos A, E, O y T tomados de `assets/general/glyphs/`, cuatro preguntas de Ask Hermes del grupo `peaks`, cuaderno, previously, ambiente, radio, filas del probador, smoke `s29` y `s30`) · ✅ **Field Wire 69–86** (30-nov, `hub/js/wire-script-peaks.js` + `lead/integrate_wire.py`): capítulos IX «Back to the Peaks · Tower I» y X «The Fourth Door · The Vault», subida de 3 h que abre la Cold Dome (paloma y paquete con las cuatro hojas), puertas y guardias de cada sala, nota de la máscara en voz sellada «◐ C.» con la lista de pistas y su hora, página del cuaderno «The Man in the Mask», barra final «The Order Thanks Its Keeper»; smoke `peakswire` · canon del puente corregido a **puente de piedra** (Biblia §2.C): 27B, lámina de 28B, T3 y T4 (`stone_break`) reescritos en los prompts · ✅ **S31 «The Alignment», el recuerdo jugable del puente (`s31b-bridge-memory.js`, puente de piedra, mediodía, tormenta roja, un lanzamiento del estuche) y la **Cuarta Puerta con la Bóveda** (nodo 52, `web/hub/js/stations/s32-fourth-door.js`; S32: la llamada de Aurelia golpeada en el bronce, seis anillos con el nombre de Silvia en números del Ledger sin mostrar nunca un valor, Book of Seekers con firma, constelación propia según el tono, carta doblada hasta que exista la foto, sobre lacrado, última transmisión, «The Order thanks its Keeper») integrados el 30-nov (`lead/integrate_rooms2.py`; reliquias `astrolabe` y `ash_mask` con imagen provisional oscura; smoke `bridge`, `s31`, `s32`) · ⏳ hojas y fotos (Antigravity), foto de la carta a mano (`web/assets/vault/letter.jpg`, `LETTER.ready` en `s32-fourth-door.js`; pendiente a 12-dic, §5.3), música `keeper` del final, correo de la Orden a las 22:22 (solo borrador), ¿reliquia `joined_discs`? · lore nuevo de S31 y de la Bóveda pendiente de lectura del Operador (§9 de `scratch/verifications/tower_build/s31/` y `s52/INTEGRATION.md`) · lore nuevo del anexo pendiente de lectura del Operador · D-27 resuelta (A-63) |
| **A-63** | **El final y las tres respuestas (30-nov, resuelve D-27; corregida por el canon del Operador del 2-dic).** *Versión del 30-nov, superada:* el regalo real sería «un vale para 2027, en otra ciudad», y la Bóveda diría que «ninguna de las tres respuestas era un billete». **Canon vigente (2-dic, el Operador: «SÍ que nos iremos a Viena»):** el **WHERE es real**: Wiener Staatsoper · Viena, entregado en S28 con el espejo entero; no se cambia. **WHEN** = 18–20 dic (S19). **WHAT** = lo que hay en el sobre lacrado, que el Hub enseña y no abre. **El texto de la Bóveda es neutro:** no habla de «ticket» ni niega nada; Aurelia dice «Three answers brought you here, Silvia. Not the end of the road. The way to this door.» y «The rest is in the envelope, and in his hands.» (`wire-script-peaks.js`, Wire de la puerta) y, en la sala, «Three answers. Open it together; the rest he will tell you himself.» (`AURELIA_LAST`, `s32-fourth-door.js`). **El contenido físico del sobre no está decidido en ningún documento: es tarea del Operador** (§5.3); las guías no lo inventan | ✅ texto neutro en código · ⏳ sobre (Operador) |
| **A-64** | **Torre I: textos aprobados y dos decisiones (30-nov).** El Operador aprueba el Field Wire 69–86 (`web/hub/js/wire-script-peaks.js`), el lore nuevo de S31 (§9 de `scratch/verifications/tower_build/s31/INTEGRATION.md`: el puente sale al sudsudeste, la lámpara del enmascarado acaba junto a la puerta) y el de la Bóveda (§9 de `s52/INTEGRATION.md`: el broche del Book of Seekers gasta una ficha de puerta, el ◐ de latón de Hermes, la constelación según el tono, «keeper · 2026»). **Decide:** (1) los dos discos se unen en la reliquia **`joined_discs`** «The Joined Discs», que S31 entrega al ganar (el `twin_disc` se gasta en silencio); (2) la cara 28B nombra el puente: «Below the first arch of the Southern Bridge, under the northern tower, we shut a fourth chamber…». Borrador del correo de las 22:22 en [guide/08 §8](guide/08_TOWER_I_AND_FINALE.md) | ✅ |
| **A-65** | **Capa de juego clara en S23–S32 (11–12-dic, orden del Operador: Silvia no leía las líneas pequeñas).** Las diez salas con `data-clear-ui` en su modal (`web/index.html`: S23 a S28, S29, S30, S31 y la Cuarta Puerta) dicen todo por cuatro canales: (1) **tira del Wire** sobre la escena, como notificación del Field Wire, estrecha, arriba, con sus colores y su letra (`67f3dd4`); (2) **pistas** como burbuja dorada propia, que se queda hasta que la toca y se guarda en Notes; (3) **marca guía** sobre lo que hay que tocar; (4) **Notes**: el objetivo, qué hacer ahora y las pistas, nada más. **How to play** corto y visual (`e463729`). **Avisos de acierto y fallo** (`calm-panel.js`): desde el 12-dic, **pastilla pequeña al pie de la escena que se va en 2,5–4 s** (opción A del Operador; el aviso grande del centro tapaba el juego); las Notes guardan las palabras. **En el móvil** la tira deja libres las esquinas de arriba, deja pasar los toques, dura menos y se aparta durante películas, guía y recompensa (`0f90eed`). Ficheros: `web/hub/js/clear-ui.js`, `web/hub/css/clear-ui.css`, `web/hub/js/calm-panel.js`. Commits: `e463729` (S23), `021efdf` (S24–S32), `0ee3e96` (S25 y S29 con los juegos QR), `0f90eed` | ✅ |
| **A-66** | **Auditoría de cierre (12-dic): S25–S32 y global.** Lista y prioridades en `scratch/verifications/finish_audit/TODO.md` (A bloqueantes · B lore · C jugabilidad · D bugs menores · E tareas del Operador · F documentación); scripts y capturas en las carpetas de grupo de `scratch/verifications/finish_audit/`. **Arreglado en `0f90eed`:** bloqueante 1, **S31 ya no se queda trabada** si se cierra la sala tras trazar las tres líneas y antes de levantar el Astrolabio (al volver se abre en el levantamiento); bloqueante 3, la tira del Wire en el móvil (A-65); todo el lore de B (A-67) salvo el orden de S25. **En `92de269`:** el orden de las memorias de S25 (A-68), la jugabilidad de C (A-69, A-70) y de D: el toque en el cristal de S26 gira siempre el espejo, los botones de ritmo de S27 van al pie en el móvil, las Notes de S29 ya no se inundan. Manifiesto offline: `f6b570c`. Lo que queda: §5.3 | ✅ parcial · resto en §5.3 |
| **A-67** | **Líneas de lore corregidas (12-dic, `0f90eed`):** **S30**, la nota del margen dice «He never checks my sums» y ahora Hermes lo confirma («She wrote that I never check her sums. She was right, Silvia. I never did.»; antes decía que sí las revisaba); **S29**, el anaquel lo cerró **él** («The shelf he shut in 1971», antes «Aurelia shut»), **Hermes llegó a la Torre I con veinticuatro años** (Wire, antes «twenty-six»), **la cúpula se gira a mano, sin manivela** (Wire 71, antes «the crank»), y entre 6° y 22° la sala dice «Almost the north: a little further» (antes «This is the north, not the north»); **S28**, el Wire 67 ya no presenta «Walk into the snow, untroubled» como la última línea de la liturgia impresa, sino como una línea «from the end of her liturgy» (la 26A dice «Walk into the snow with an untroubled heart.»); **S27**, el pasador lleva **cincuenta y seis años** en la linterna (1970 → 2026; antes «fifty-five»); **S26**, Wire 59: el enmascarado **se metió por la puerta que engaña** para que ellos no lo hicieran («He went into the bright door, the one that lies, so that we would not»; antes «He was showing us the way») | ✅ |
| **A-68** | **S25, orden de las memorias (12-dic, `92de269`):** las tres escenas de sombras van en orden antes del voto y del disco gemelo de otoño de 1970 que imprime la 23B: «The Moon on the Tower’s Shoulder» (**Early 1970**) → «**Two Lights, Two Towers**» (**Summer 1970**, antes invierno) → «**The Vow**» (**Autumn 1970**). El disco gemelo lleva al dorso «A. · Autumn 1970» (`s25-shadow-theatre.js`) | ✅ |
| **A-69** | **Cada fallo cuesta algo (12-dic, `92de269`, pedido por el Operador tras la auditoría):** **S25**, un segundo toque equivocado de la campana apaga las lámparas y hay que montar la escena otra vez; la palabra tiene tres intentos y luego el lienzo se oscurece y hay que rehacer la memoria III. **S26**, «Ask Aurelia» solo contesta sí o no y una pregunta equivocada gasta una vela; con las tres apagadas Hermes vuelve al eje y el acto empieza de nuevo; «No hurry» queda solo para movimiento reducido. **S27**, la llave del laudista y «Play without the tick» solo aparecen tras tres ritmos fallados, y la llave sigue pidiendo cuatro empujes lentos. **S29**, la Parte III tiene ráfagas frías con aviso: manos fuera mientras soplan; un espejo que se hiela en blanco vacía el anillo. El coste se dice donde se dicen las reglas (última página de How to play) | ✅ |
| **A-70** | **El recuerdo del puente, rehecho (12-dic, `92de269`):** `s31b-bridge-memory.js` usa el kit de escenografía como las demás salas: puente de piedra con arcos sobre la garganta, humo y tormenta, figuras con túnica (antes maniquíes), **sin temblor de cámara** | ✅ |
| **A-37** | **Paquetes de impacto de páginas aprobados:** *Escenas de lore* (PE-08 «The man on the ridge» 17B, PE-09 «The curtain between» 18B con objeto que Hermes lleva al teatro, PE-10 «Your theory» 22B, PE-11 «Ropes twice» 24B); *Astrolabio* (PE-05 reglas del dial exterior de 4A en la Alineación, PE-06 «Reassemble the Astrolabe» con 5A); *Portada, primera carta y 26B* (PE-01 la cubierta se va llenando, PE-02 preguntas sobre 1B, PE-12 elegir el camino de regreso desde 26B). **No aprobado:** el paquete de mapas (cruces y línea de 348°, que pedían escribir) | ⏳ ver [guide/05](guide/05_PAGE_IMPACT_MATRIX.md) §3 |

### 5.1 Decisiones todavía abiertas (en formato test, ronda a ronda)

| ID | Decisión | Recomendación |
|---|---|---|
| ~~D-01~~ | Resuelta el 21-nov → **A-58** (hora = «at the setting of the sun», sin reimprimir la 18A) | — |
| ~~D-14~~ | Resuelta el 21-nov → **A-58** | — |
| ~~D-18~~ | Resuelta con D-26 el 30-nov. Detalles de sala aún abiertos: masa de la cortina y pesos de S24, grafo del laberinto de S26, reliquia de S25, gesto exacto de la ceremonia de S28 | Propuestos en código el 25-nov (A-60); se aprueban con D-26 |
| ~~D-19~~ | Resuelta el 30-nov en **A-62** ([guide/08](guide/08_TOWER_I_AND_FINALE.md)) | — |
| ~~D-20~~ | Resuelta con D-26 el 30-nov. Cartas de Aurelia y notas de Pope-E (texto y ubicación): nota 2 (S23), reflejo (S26), nota 3 (S27) | Notas 2 y 3 con el texto de A-47 ya en código; reflejo y cartas II–III propuestos: se aprueban con D-26 |
| ~~D-21~~ | Resuelta el 22-nov: 3 · 4 · 5 · 4 · 6 · 8 h (S23→S28, `stage-pause.js`). **Cambiada el 11-dic:** S24 abre en cuanto se gana S23 (0 h, `78e4949`); vigente 3 · 0 · 5 · 4 · 6 · 8 h (A-12) | — |
| ~~D-24~~ | Resuelta el 22-nov → **A-60** (ANSWER) | — |
| ~~D-25~~ | Resuelta el 21-nov → **A-59** | — |
| ~~D-26~~ | Resuelta el 30-nov: **aprobada tal cual por el Operador** («OK a esto: textos nuevos (D-26)»). Texto original: **Lore y objetos nuevos del Stage Path (A-60), pendientes de su OK antes de que Silvia juegue S23:** dibujos de los fragmentos IV–IX; objetos nuevos (Lutenist’s Key, que se gasta en S27; brass plumb-bob; iron pin de Aurelia; Meridian Dial a 354°; Twin Disc de S25 con «A. · Autumn 1970» al dorso, que Aurelia fundió y nunca le contó a Hermes; pluma gemela de S26, propuesta como cálamo del Book of Seekers); la obra «The Vow» en tres escenas (S25); el reflejo de Pope-E y los Ashes llevándose las farolas, solo en el cristal, y la línea de la Mirror Speaker en el espejo de la cámara (S26); la brújula de S26 se lee y no se gasta; las líneas que Aurelia escribe ella misma en el Wire (55, 56, 57, 64), el eco del cristal (58), la melodía de respuesta que Hermes envía (47) y la línea reflejada de la Mirror Speaker (67, que es la última de su liturgia impresa) (A-61); que los fragmentos colocados muestren detalles sueltos y solo el espejo entero muestre la casa (antes cada pieza enseñaba su parte de la fachada en su sitio); los resúmenes de los fragmentos I–III del zurrón (rostro, ciudad de torres, ola) no coinciden con lo que muestran ahora (luna, ventana con vela, arco); las frases de instrucción de cada gesto (en `sNN/INTEGRATION.md` §11–12) y cuatro cambios de juego: en S24 ya no se arrastra un peso ni se carga con un clic en la escena (se iza manteniendo pulsado), en S26 el paso se da al soltar, en S23 la sala ganada toca las dos canciones según el sentido del giro, y en S28 hay una cresta pintada en el cielo de la foto para la luz que sube por la montaña; textos del Wire 45–68, del segundo mensaje interceptado («…she set the ninth piece…») y de las cuatro ceremonias; lo que muestra el espejo entero en S28 (la casa en la nieve, cinco arcos; el nombre solo se refleja en tiempo de ejecución); la copia de los asaltantes (`raiders_survey`) **no** se gasta en S24 | — |
| ~~D-27~~ | Resuelta el 30-nov en **A-63** (reencuadrar en el final) | — |
| ~~D-22~~ | Resuelta el 21-nov → **A-53**. Texto original: lore nuevo de S15 (16-nov): el «chief» de los BC Ashes y su creencia de que con cinco sellos «the doors of the sandstone tower open by themselves»; la copia del levantamiento de los fundadores en manos de los asaltantes (**resuelto 18-nov:** la copió un antiguo copista del Order que desertó a los Ashes; el Servant reconoce la letra en el regreso a Tower II y se la queda); la tiza «H · 98» de Hermes que enlaza con el sueño | Aprobar tal cual, o retocar textos (`VOICES`/`FINDS` en `s15-sandstone-labyrinth.js`) antes de que Silvia juegue S15 |
| ~~D-23~~ | Resuelta el 21-nov → **A-54** (el cuaderno y las gafas pasan a ser reliquias en la despedida). Texto original: lore nuevo de S18 (19-nov), ninguno es reliquia: (1) las **gafas del Servant**, una lente rajada, caídas camino del pozo; Hermes se las devuelve («Older. So am I.»). (2) El **cuaderno de guardia** del Servant, en una caja de hierro: una línea de octubre de 1998, «A surveyor on the north ridge at dusk. He did not come down. He will.» (el Servant también vio a Hermes aquel otoño; enlaza con la hoja 17B, el sueño de 1998 y la tiza «H · 98»). (3) Una **olla de brea** de los Ashes con un anillo quemado en el hierro; el Servant: «Three of those came through the roof-light at dusk». | Aprobar tal cual, o retocar textos (`FINDS` en `s18-polybius-stele.js` y paso 27 en `wire-script-tower.js`) antes de que Silvia juegue S18 |

### 5.2 Trabajo de construcción (ordenado)

**A. Antes de construir nada — cerrar D-04 a D-10 (una pregunta por estación)**.

> **12-dic:** A, B y C están hechos (§2.3–2.4); se conservan como registro del patrón de construcción. Lo que falta hoy está en **§5.3**.

**B. Seis salas del Stage (S23–S28).** ✅ las seis hechas e integradas (25–29-nov, A-60). Entregables **por sala** (patrón de S20–S22):
1. Juego: `web/hub/js/stations/sNN-*.js` + CSS, modal 3D con `is-stage-room`, accesible (teclado y táctil), con «How to play», UX «juice» al nivel del Chasm, camino **sin audio** si es sala de sonido.
2. Registro en `hub-core.js`: `STAGE_OPENERS`, `STAGE_CARDS`, `GAMES` y `ARRIVAL`/`WALKS` del probador, `syncWire`, `MARCH_LEGS`, `Ask Hermes` (grupo `stage`), reliquia `mirror_fragment_N` (+ SVG en `web/assets/items/`), `WIRE_FINAL_RELIC`, `WIRE_FINAL_TELEMETRY` (sin spoiler del WHERE).
3. Hoja: alta en `JOURNAL_SHEETS` (título impreso), `sheet-seals.js` (`TITLE`, `SEALS` si procede), `stage-pause.js` (`HOURS`), `previously.js`, `field-journal.js` (`PAGES.sNN`), `ambience.js` (`BEDS`), `hint-ladder.js` (ids `sNN-*`, 3 niveles 3/6/9 fallos o 10/20/35 min).
4. Wire: **4 pasos por sala (✅ escritos el 25-nov en `wire-script-mirror.js`)** (salida con respuestas → viaje → balance → cierre): S23 = 45–48, S24 = 49–52, S25 = 53–56, S26 = 57–60, S27 = 61–64, S28 = 65–68; mensajes cortos, tecleo lento, respuestas variadas con consecuencias; `wire-ceremony.js` (cierre de capítulo en S28).
5. Pistas de Pope-E donde toque: `note2` (S23, cita «You were never only the seeker»), `reflection` (S26), `note3` (S27), registradas con `EclipseNotebook.clue(id)`.
6. Mirror Speaker: línea que reacciona al estilo de Silvia (`EclipseMirrorSpeaker.render`).
7. Verificación: sección nueva del smoke, `lint_lore_and_vocabulary.py`, `verify_sheets.py --sheets 19-26`, `offline_list.py`, y auditoría con el guardado real de Silvia.

Lo que **faltaba definir por sala** el 16-nov (✅ todo resuelto en A-17 a A-22, A-43 a A-46 y A-60; detalle con restricciones del papel en [guide/03 §2](guide/03_STAGE_PATH_AND_FINALE.md)):
| Sala | Falta definir |
|---|---|
| S23 | Melodía (solo C D E F G A), representación en el cilindro, mecánica de púas, solución, texto de la nota 2 |
| S24 | Masa de la cortina y sacos/lingotes (el papel no trae cifras), tolerancia del clinómetro (38° ±2°), justificación del reloj, modo sin reloj |
| S25 | **Palabra** que dicen las sombras (el trasluz no trae letras), guion de las 3 figuras (luna, torre, enmascarado), reliquia (nombre, SVG, lore) |
| S26 | **Grafo del laberinto** (20 pasos W→E, alcobas IV V V VI, doblez sobre el eje central), reflejo de espaldas de Pope-E |
| S27 | **Palabra** que deletrea la luz, dial y «northern angle», texto de la nota 3 |
| S28 | Ceremonia completa (orden y gesto de encajar), sustituto de las marcas de margen, fuga de Pope-E con el Astrolabio, cierre del capítulo |

**C. Torre I, Bóveda y final** ([guide/03 §4.3](guide/03_STAGE_PATH_AND_FINALE.md)). ✅ **Construido** (A-62, §2.4). Texto del 16-nov, conservado: hoy **solo existe el concepto**; el diseño base está decidido (A-13, A-14, A-23 a A-27). Por construir: **3 juegos** (*Observatorio*, *Cartas celestes*, *Alineación*), **4 caras impresas** (hojas 27 y 28, A-27) y viaje por el Chasm Pass (marcha real + eventos), reconstrucción del estado de la Torre I, escena de la **memoria del puente de Aurelia (1971)**, alineación de las tres torres + Astrolabio, desenmascaramiento de Pope-E (escena del Wire + página del cuaderno de Hermes con las fechas reales de cada pista, `order_ashes_clues`), Vault, final por estilo de juego (4 tonos × 5 piezas, borradores en IB #13), **carta a mano de Carles**, y el correo/hoja final de la Orden (si se desea).

**D. Correcciones de coherencia (código, papel, textos).**
- ~~Reimpresión menor de **18A**~~: descartada (A-58); el juego se adapta a la hoja.
- ✅ Hash de **23A** en `SEALS[45]` (A-11); 20B sigue sin sello (no impreso) y los QR no impresos no se usan.
- Mover los 4 detalles aprobados (cabra, «You are late.», manos azules, once horas de cama) a mensajes fijos (A-16).
- ✅ Notebook/Chronicles: páginas para 13B, sueño y catalejo (A-58).
- Limpiar código muerto: Clepsydra legacy (`s13-oasis-clepsydra.js`), `astrolabe.js` fase 2, textos antiguos de los pasos 33–44 en `hub-core.js:5032–5209`.
- Ocultar los botones «ver solución» de Matrix/Zodiac si procede; el enlace «↺ Re-trace Constellation» no reinicia la Flower (`#reset` no se procesa).

**E. Verificación y entrega.** *(12-dic: el smoke tiene ya secciones para S23–S32, los juegos QR, `bridge`, `s31` y `s32`; la regla vigente es el smoke sobre una exportación limpia de `HEAD` antes de desplegar.)* Texto del 16-nov: el smoke solo comprueba que las páginas de Constellation cargan; desde el 21-nov Cairn I (`cairn1`) y el árbol de la escena 13B (`gatestree`) sí tienen partida completa; desde el 29-nov hay secciones `s23` a `s28` y `s27key`; no hay sección para el final. Última pasada completa del smoke: 15-nov (`ec7ce59`); `smoke_report.json` local solo guarda la sección `dream`.

### 5.3 Lo que falta para terminar el juego (12-dic-2026)

Fuente: `scratch/verifications/finish_audit/TODO.md` (auditoría del 12-dic) contrastada con los commits `0f90eed` y `92de269`. **Todo el código de las 32 estaciones y del final existe**; lo que queda es, sobre todo, del Operador.

**Tareas del Operador (nadie más puede hacerlas)**
| # | Tarea | Por qué importa | Dónde |
|---|---|---|---|
| 1 | **Imprimir y entregar en mano las hojas 27A–28B antes de que Silvia termine S28** | El sello QR de 27A abre S29 (`SEALS[49]`); sin las hojas la Torre I no empieza | `journal/impresion/03_TOWER_PATH_HOJAS_27_28_A5.pdf`. **Los PDF de las páginas 27 y 28 y `scripts/journal/build_tower_path.py` tienen cambios sin commit:** confirmar cuál es la versión buena y pasar `python3 scripts/journal/verify_sheets.py --sheets 27-28` antes de imprimir |
| 2 | **Foto de su carta a mano** | Sin ella la Bóveda enseña la carta doblada | Copiar a `web/assets/vault/letter.jpg` (la carpeta aún no existe) y poner `LETTER.ready = true` en `web/hub/js/stations/s32-fourth-door.js` |
| 3 | **Decidir qué va en el sobre físico** | El Hub enseña un sobre lacrado «To be opened on the day» y no lo abre; ninguna guía fija su contenido (A-63: Viena es real) | Decisión del Operador; no se documenta hasta que la tome |
| 4 | **El correo de la Orden a las 22:22** | Cierre fuera del Hub | Borrador en [guide/08 §8](guide/08_TOWER_I_AND_FINALE.md): rellenar `[DAYS]`, `[ROOMS]`, `[CONSTELLATION]` con su guardado; lo envía Carles a mano |
| 5 | **Niveles de la música** | `trackLevel` pendiente de su oído desde el 30-nov (A-61) | `web/hub/js/ambience.js` |
| 6 | **Probar los juegos QR 2 y 3 en un iPhone real** (fps y audio) | Solo probados en escritorio y emulación | «The Backstage Chase», «The Frozen Descent» |
| 7 | **Efectos grabados del Pursuit**: siguen apagados | Los ficheros están en `web/assets/audio/pursuit/`, pero el juego arranca el sonido con `samples: false` (solo sintetizador); activarlos o no es decisión suya | `web/hub/js/stations/s21-pursuit/rp-core.js` (juego extra de 20A) |
| 8 | **Side quest 2 `margin_hand`**: confirmar que se descarta | Ningún código la dispara; solo sale como pista «no vista» en la página «The Man in the Mask» | A-56 |
| 9 | **R-19: las marcas de margen de 26A nunca se imprimieron** | 26A pide «the marks from the margins of Sheets 19 to 26»; S28 no depende de ellas (A-08, A-46) | Aceptarlo; no se reimprime |

**Pendientes de código de la auditoría (bugs menores, lista D del TODO)** que no tocan `0f90eed` ni `92de269`: S25 en el móvil (marca guía sobre el Wire y los ganchos, memoria III tapada, «The tower stands up again.» se queda); S28 en el móvil (marca guía sobre la tira del Wire, comentario obsoleto); S30, Escape cierra la sala entera; S31, foto de la máscara en la recompensa y aviso solapado con la marca guía; S32, los golpes largos cuentan 2–3 fallos y hay doble despedida (transmisión + película + Wire 85–86); `previously.js` y `field-journal.js` desfasados en S27–S28. *A la hora de esta puesta al día había cambios sin commit en algunos de esos ficheros (otro trabajo en curso): no se dan por hechos hasta que tengan commit.*

**Antes de cada despliegue:** smoke sobre exportación limpia de `HEAD`, `python3 scripts/web/offline_list.py`, lint de lore; leer el guardado real de Silvia en Supabase.

---

## 6. Conflictos entre guías y código: resolución propuesta

Los 24 conflictos de Constellation, 21 del Desierto, 20 del Stage y 15 de sistemas (más de 70 en total, deduplicados abajo) están detallados al final de cada anexo. **Estos son los que cambian lo que un agente construiría o diría**:

| # | Tema | Dónde choca | Resolución (vigente) |
|---|---|---|---|
| R-01 | Nº de fragmentos de espejo | GEMINI.md, `.cursorrules`, `.cursor/rules/canonical-lore.mdc` dicen 8 | **9** (código, CLAUDE.md, AGENTS.md ya corregidos) |
| R-02 | Q en S24 y X en S27 | STAGE §4/§6, HANDOFF | **Q = S11, X = S10**; S23–S28 sin letra nueva |
| R-03 | Duración de la tormenta («48 h») | BM, TIMELINE vs código | Nominal 48 h; fin real **dom 18-oct 14:00**. Silvia siempre exenta |
| R-04 | WHEN con hora | CLAUDE, AGENTS, PM, puzzles/desert | **18–20 dic, sin hora**; «at the setting of the sun»; la 18A **no** se reimprime (A-58) |
| R-05 | Letras iniciales reveladas | PM, GRIMOIRE, PUZZLE.md: Y, O | **D y C** (código y diseño) |
| R-06 | Aurelia en 1974 en la Torre III | CLAUDE/AGENTS/GEMINI | **Aurelia es la Oráculo de la Torre II desde 1971** (BM §12); su cuaderno es la hoja **21A**, no 21B. La línea de 1974 es una versión antigua |
| R-07 | `NEXT_ADVENTURE_HOLD` | Biblia Desert y memoria dicen `true` | **`false`** (liberado el 3-nov, `hub-core.js:8067`) |
| R-08 | Marchas | Biblia: 0 h Camp VII→VIII | Código: 0 h, y **6 h** Camp VIII→Puertas (no documentada hasta hoy) |
| R-09 | Sello de 20B | STAGE, IB #14 | **No tiene** (`SEALS[42]=null`; no impreso) |
| R-10 | «Cada cara 20–26 lleva sello» | STAGE §6.2, IB #14 | Solo **20A y 23A** impresos |
| R-11 | Nombre del canal de Hermes | UI «Cliffside Workshop» · historia «Field Wire» · aparato «copper telegraph» | **Field Wire** = el canal; *The Cliffside Workshop* = nombre de la vista del Hub |
| R-12 | Astrolabio de latón permanente | LPB | **Solo modo Carles** |
| R-13 | Silvia empezó con «cero valores» | CLAUDE §4.9, BIB:167 | Excepción deliberada: sembrado **O=23, A=7** |
| R-14 | Títulos de página | DB vs `JOURNAL_SHEETS` | **`JOURNAL_SHEETS`** (títulos impresos) |
| R-15 | Mentirosas de 19B | STAGE §…: «mentirosas = SILVER» | Las **verdaderas** forman **SILVER**; las mentirosas, GOLDEN (código y STAGE §4.1) |
| R-16 | Email 1 y Email 2 | BM: texto borrador / HTML del repo | Lo enviado fue el **pergamino imagen** (Email 1) y la Flower (Email 2); recuperar los textos reales |
| R-17 | Entrega de la Estación 04 | Docs: 5-sep | Gmail no registra correo el 5-sep: **❓ canal alterno** |
| R-18 | Pope-E / Mirror Speaker / Oráculo | ver D-04 | — |
| R-19 | Marca del WHERE «nunca en claro antes de S28» | STAGE §1, HANDOFF, IB | **26A impresa ya lo hace deducible** (Ópera, 48°12′ N 16°22′ E, 5 arcos): se protege solo la **confirmación por nombre** en S28 (✅ construida). Las «marks from the margins of Sheets 19 to 26» que pide 26A **nunca se imprimieron**; S28 no las usa (§5.3, tarea 9) |
| R-20 | Frecuencia de la T2 | asunto del email 12-sep 142.85 | **19.84 MHz** (audio) |

---

## 7. Datos transversales de producción

- **Nombres canónicos de salas y estaciones:** títulos impresos de las hojas, citados entre «comillas curvas». La ciudad de la Torre III es «the city of the third tower» (no inventar nombres propios).
- **Pistas (escalera de 3 niveles):** nivel 1 = 3 fallos o 10 min, nivel 2 = 6 o 20, nivel 3 = 9 o 35 (tiempo activo). Nunca dan la respuesta. Claves `order_hint_<id>_*`.
- **Sellos:** `https://the-eclipse-order.pages.dev/?seal=CÓDIGO`; orden de puertas: **pausa primero, sello después**. Códigos en `journal/stage_seals.json`.
- **Estilo del Wire:** mensajes cortos, tecleo lento, más turnos, respuestas variadas con consecuencias, sin scroll interno. Capítulo I del Wire (pasos 0–8) **intacto** por diseño.
- **Estilo visual:** diario en grafito puro (Serlio/Sabbatini/Galli da Bibiena para la tramoya); juegos 3D pintados a mano con sombreado toon; «UX juice»: toda sala animada, satisfactoria y con «How to play»; el Chasm marca el listón.
- **Hub:** inglés, un único mapa completo del Desierto, sin etiquetas «(Stations…)» en pestañas; Silvia juega en MacBook.
- **Guardado:** perfiles Silvia/Carles, Supabase `aoochekcbugawaurllco` (solo en el sitio publicado); `story-point.js` refleja su punto de historia.

---

## 8. Registro de documentos (36) y limpieza

**Limpieza ejecutada el 16-nov-2026 (A-29; sin commit):** movidos a `docs/archive/` `SESSION_LOG`, `PATHS_AND_CHARACTERS`, `GRIMOIRE`, `EMAIL_SETUP` y `HANDOFF_STAGE_PATH`; avisos de «histórico» en `PROJECT_MASTER`, `LORE`, `TIMELINE`, `IDEAS_BACKLOG` y `lore_and_puzzle_bible`; `CLAUDE.md` y `AGENTS.md` corregidos (56 días, WHEN sin hora, Aurelia 1971, onboarding); `GEMINI.md`, `.cursorrules` y `.cursor/rules/canonical-lore.mdc` **regenerados desde `CLAUDE.md`** con `scratch/utils/sync_agent_rules.py` (ejecútelo tras tocar `CLAUDE.md`); Biblias (CANONICAL, DESERT, STAGE §11) actualizadas con las decisiones. Quedan sin tocar los stubs `README` de `puzzles/`, `web/desert|stage/` y `emails/desert|stage/`. La tabla de abajo conserva la propuesta original para referencia.

Detalle con fechas, contradicciones y rutas rotas: [guide/04 §1](guide/04_SYSTEMS_AND_DOC_AUDIT.md). **Propuesta (no ejecutada; requiere D-16):**

| Acción | Documentos |
|---|---|
| **Mantener como fuente de su ámbito** | [CANONICAL](CANONICAL_LORE_AND_VOCABULARY_AUDIT.md) (lore y Ledger; limpiar §7.B), [DESERT_ODYSSEY_BIBLE](DESERT_ODYSSEY_BIBLE.md) (Desierto y estándar del Wire), [STAGE_PATH_BIBLE](STAGE_PATH_BIBLE.md) (reescribir §4/§6/§9/§10 con esta guía), `.agents/rules/user-preferences.md` (estética), `scripts/README.md`, `SECURITY.md`, `scratch/README.md`, `assets/README.md` |
| **Mantener tras actualizar** | `AGENTS.md` (reglas Capa 2; recortar lore y enlazar aquí), `docs/REPOSITORY_STRUCTURE.md`, `docs/WEB_ECOSYSTEM.md`, `docs/CINEMATIC_THE_ROAD_OF_SALT.md`, `docs/design_system/*` |
| **Generar desde un solo origen** | `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `.cursor/rules/canonical-lore.mdc` (hoy 5 copias; 3 con «8 fragmentos») |
| **Archivar en `docs/archive/` (histórico)** | `SESSION_LOG`, `PATHS_AND_CHARACTERS`, `LORE`, `GRIMOIRE`, `EMAIL_SETUP`, `IDEAS_BACKLOG` (estado real ya en [guide/03 §5](guide/03_STAGE_PATH_AND_FINALE.md)), `HANDOFF_STAGE_PATH`, `lore_and_puzzle_bible` §6–§12, `puzzles/*/README`, `web/desert/README`, `web/stage/README`, `emails/desert/README`, `emails/stage/README` |
| **Convertir en registro histórico** | `PROJECT_MASTER.md` (decisiones del 1-sep y «Descartado») |
| **Mantener fuera de las guías** | `SILVIA_PLAYTHROUGH_LOG.md` (datos de la jugadora; regenerar con `scripts/audit/journey_report.py`) |

Rutas rotas a corregir (ejemplos): `PROJECT_MASTER.md:119` (`stage-mirror.js` vive en `web/assets/js/`), PNG de email inexistentes en ASSETS/EMAIL_SETUP/CANONICAL, `road_of_salt_1080.mp4`, PDF de la hoja 20 en HANDOFF.

---

## 9. Definition of Done de cualquier cambio de contenido

Un cambio (estación, hoja, flag, letra, paso del Wire, fecha, texto) **no está terminado** hasta que:
1. El código pasa `python3 scripts/audit/lint_lore_and_vocabulary.py` (0 errores) y, si toca diario, `python3 scripts/journal/verify_sheets.py --sheets <rango>`.
2. Se ejecuta la sección del smoke correspondiente (`python3 scripts/audit/web_smoke.py --only <secciones> --jobs 1`) y se registra el resultado.
3. Si toca la web: `python3 scripts/web/offline_list.py` (regenera `web/sw.js`).
4. **Esta guía** refleja el cambio (tabla §2, Ledger §3, falta §5, anexo correspondiente).
5. Git: ninguna escritura sin orden textual del Operador (R4); staging selectivo; sin secretos (R5).

---

## 10. Estado de la auditoría que dio origen a esta guía

- **Hecho:** inventario y comparación de 36 documentos; extracción por estación (S01–S28, escenas extra, Torre I/Bóveda); verificación cruzada con el código (flags, `HOURS`, `SEALS`, `WIRE_LAST_STEP = 44`, `NEXT_ADVENTURE_HOLD = false`, `built:true` de S10–S22); verificación algebraica del Ledger (30 ecuaciones); lint de lore (0 errores, 19 avisos de vocabulario ya impreso en 4A/5A); manifiesto offline al día.
- **No hecho (y por qué):** no se ejecutó el smoke completo ni `verify_sheets.py` (esta tarea no toca web ni hojas); no se aplicaron correcciones a las guías antiguas ni se archivó nada (esperan D-16); no se leyó el estado actual del guardado de Silvia en Supabase (el último dato fiable es el del 12-nov).
- **Riesgos residuales:** las citas `ruta:línea` de los anexos envejecen con cada commit; los PDF del diario son imagen sin capa de texto, por lo que el texto impreso se contrastó contra los scripts de maquetación y las maquetas JPG, no contra el PDF.

### 10.1 Puesta al día del 12-dic-2026 (orden del Operador «F al completo»)

- **Qué se cambió:** estado de §1, §2.2–2.4, §3.1 (aviso de histórico), §4, §5.0 (A-11, A-12, A-56, A-62, A-63 y nuevas A-65 a A-70), §5.1 (D-21), §5.2, §5.3 nueva, §6 (R-04, R-19); anexos [guide/03](guide/03_STAGE_PATH_AND_FINALE.md) (§0, cabeceras de S23–S28, §3.2, §5, §6 c), [guide/04](guide/04_SYSTEMS_AND_DOC_AUDIT.md) (estaciones construidas) y [guide/08](guide/08_TOWER_I_AND_FINALE.md) (§0, §2, §6, §7).
- **Contrastado con el código** (`main` en `f6b570c`): `web/hub/js/stage-pause.js` (`HOURS`, `HELD = {}`), `web/hub/js/peak-watch.js`, `web/hub/js/sheet-seals.js` (`SEALS`, `BONUS_SEALS`), `web/hub/js/stations/` (S23–S32 y los tres juegos QR), `web/index.html` (`data-clear-ui`), `web/hub/js/clear-ui.js`, `web/hub/js/calm-panel.js`, `web/hub/js/wire-script-mirror.js`, `web/hub/js/wire-script-peaks.js`, `s32-fourth-door.js` (`LETTER`, `AURELIA_LAST`) y los mensajes de `0f90eed` y `92de269`.
- **No comprobado:** el guardado actual de Silvia en Supabase; si `0f90eed`/`92de269` ya están desplegados en producción; los cambios sin commit de otros trabajos en curso en `web/`.
