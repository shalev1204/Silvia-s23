    // Answers for the Carles-only Answers button (hub/js/tester-answers.js). Loaded ONLY for the Operator. Built by scratch/utils/build_tester_answers.py
    // from the checking code of each game; each room's `unsure` lists what was read in code but not played.
    window.TESTER_ANSWERS = {
 "modal-cairn-one": {
  "title": "Cairn I · The Wash River Marker (four stones)",
  "parts": [
   {
    "part": "Move the pile from Foundation I to Foundation III",
    "answer": "15 moves, as Foundation from>to: I>II, I>III, II>III, I>II, III>I, III>II, I>II, I>III, II>III, II>I, III>I, II>III, I>II, I>III, II>III",
    "how": "Click the foundation to lift its top stone, then click where to set it (or drag the stone). Any legal solution works; this one is the 15-move minimum."
   }
  ],
  "extras": [
   "Rule: a bigger stone never goes on a smaller one; all 4 stones must end on Foundation III.",
   "Exactly 15 moves also sets the optimal flag (order_cairn1_optimal) and gives the special victory text.",
   "The Hint button gives the next move from a breadth-first search; Undo and Reset are free.",
   "Needs no typed answer. Victory grants the Wash River seal (Cairn I)."
  ],
  "unsure": []
 },
 "modal-whispering-chasm": {
  "title": "Station 10 · The Whispering Chasm",
  "parts": [
   {
    "part": "Leg 1 · North Portal to the bell cairn (M)",
    "answer": "East, East. Then turn the bell until its letter faces you: M",
    "how": "At each stop click the button whose small compass word matches (or use the arrow keys, which are relative to Hermes). Turn the relic with its arrow buttons or by dragging; it reads itself when the letter faces you. Then press Walk on."
   },
   {
    "part": "Leg 2 · to the lamp cairn (I)",
    "answer": "East, East, South. Rune: I",
    "how": "Same buttons. Three choices, then turn the lamp."
   },
   {
    "part": "Leg 3 · to the comb cairn (R)",
    "answer": "South, South, West, West. Rune: R",
    "how": "Four choices, then turn the comb."
   },
   {
    "part": "Leg 4 · to the horn cairn (A)",
    "answer": "West, South. Rune: A",
    "how": "Two choices, then turn the horn."
   },
   {
    "part": "Leg 5 · to the key cairn (G)",
    "answer": "South, East. Rune: G",
    "how": "Two choices, then turn the key."
   },
   {
    "part": "Leg 6 · to the shell cairn (E)",
    "answer": "North, East, South. Rune: E",
    "how": "Three choices, then turn the shell."
   },
   {
    "part": "Leg 7 · out of the gorge",
    "answer": "South, East, South, East. Exit reached with all six runes",
    "how": "Four choices; the last one walks out to the Oasis Gate and wins the station."
   },
   {
    "part": "Whole route in one line",
    "answer": "E E (M) E E S (I) S S W W (R) W S (A) S E (G) N E S (E) S E S E. Runes spell M-I-R-A-G-E",
    "how": "20 choices in all (compass words are on the buttons). Passing a cairn early, a false cairn, a dead end or your own footprints costs a skin of water and sends him back to the last cairn."
   }
  ],
  "extras": [
   "Console shortcut (test hook): __chasm.guide() returns the correct compass word at any stop; __chasm.choose(__chasm.guide()) takes that step; at a relic __chasm.solveRelic() reads the rune, then __chasm.walkOn().",
   "The Listen button gives one whisper per stretch pointing to the correct way (same as guide).",
   "False cairns are T, K and S (traps at dead ends). Dead-end places: Dry Well, Blind Chasm, Salt Basin, Sands of Thirst.",
   "The runes also go on the printed page boxes: M I R A G E (R is the third)."
  ],
  "unsure": [
   "Route simulated in Python from the game's own plan() and whisperDir() code, not clicked live; the console hook was read from window.__chasm, not run."
  ]
 },
 "modal-salt-playa": {
  "title": "Station 11 · The Salt Playa",
  "parts": [
   {
    "part": "Stones · North Edge",
    "answer": "Walk Hermes 3 slabs east (to Column D), then Step onto this slab (Row I)",
    "how": "Press East along the edge 3 times, then Step onto this slab. Any other first slab costs a heart."
   },
   {
    "part": "Stones · Row I",
    "answer": "Column D, 3 facets, letter C",
    "how": "Press Hold to lean (hold button or space) and let go when the gauge says Now / in the gold (needle 0.6). Then Walk on."
   },
   {
    "part": "Stones · Row II",
    "answer": "South-east to Column E, 4 facets, letter R",
    "how": "Click the South-east button, hold and release in the gold."
   },
   {
    "part": "Stones · Row III",
    "answer": "South-west to Column D, 5 facets, letter Y",
    "how": "Click South-west, hold and release in the gold."
   },
   {
    "part": "Stones · Row IV",
    "answer": "South-west to Column C, 4 facets, letter S",
    "how": "Click South-west, hold and release in the gold."
   },
   {
    "part": "Stones · Row V",
    "answer": "South to Column C, 3 facets, letter T (the mirage pool on the south-west slab is a sinkhole)",
    "how": "Click South, hold and release in the gold."
   },
   {
    "part": "Stones · Row VI",
    "answer": "South-east to Column D, 2 facets, letter A",
    "how": "Click South-east, hold and release in the gold."
   },
   {
    "part": "Stones · Row VII",
    "answer": "South to Column D, 1 facet, letter L",
    "how": "Click South, hold and release in the gold."
   },
   {
    "part": "Web Navigator Console",
    "answer": "CRYSTAL",
    "how": "Type one letter per box (Row I to VII), press Enter or Transmit the keyword, then Down into the Sump."
   },
   {
    "part": "Sump · plate 1",
    "answer": "Ahead",
    "how": "Plates in reach: Ahead-left, Ahead, Ahead-right. Optionally ask Hermes first (costs minutes). Click the plate, hold and release in the gold."
   },
   {
    "part": "Sump · plate 2",
    "answer": "Ahead-right (south-west)",
    "how": "Same: click plate, hold and release in the gold."
   },
   {
    "part": "Sump · plate 3",
    "answer": "Ahead-left (south-east)",
    "how": "Same."
   },
   {
    "part": "Sump · plate 4",
    "answer": "Ahead",
    "how": "Same."
   },
   {
    "part": "Sump · plate 5",
    "answer": "Ahead-left (south-east)",
    "how": "Same."
   },
   {
    "part": "Sump · plate 6",
    "answer": "Ahead-right (south-west)",
    "how": "Same. After it the shore is reached and the station is won."
   }
  ],
  "extras": [
   "Stones rule: each row one south, straight or diagonal, onto a slab with exactly 1 facet more or fewer than the current one, never a sinkhole.",
   "Sump rule: the only sound plate is ridged edges + dry rim + cracks in threes (Y). Smooth = hollow, damp seam = brine, crossing cracks = splits.",
   "Three hearts for the whole crossing; the third sends him back to the North Edge.",
   "Console shortcut (test hook): __playa.edge(1) x3, __playa.pick(col) then __playa.lean(__playa.measured()) then __playa.walkOn(); __playa.transmit('CRYSTAL'); __playa.down(); __playa.sol() gives the Sump steps as -1 west(Ahead-right), 0 south(Ahead), 1 east(Ahead-left)."
  ],
  "unsure": [
   "Console hook sequence was read from window.__playa, not run live. Columns are 0-based in __playa.pick (D = 3, E = 4, C = 2)."
  ]
 },
 "modal-desert-lexicon": {
  "title": "Station 12 · The Desert Lexicon (Camp VII)",
  "parts": [
   {
    "part": "Part I · Crossword Stele: the seven circle words",
    "answer": "ECLIPSE (8 Across), HORIZON (9 Across), SIROCCO (2 Across), DUNES (5 Down), NOMAD (3 Across), OASIS (6 Across), SPHINX (2 Down)",
    "how": "Tap a word button (or its squares), type the word, press Enter or Brush it clean. Only these seven are needed; a wrong-length word is free, a wrong word costs a heart."
   },
   {
    "part": "Part I · the other three words (optional)",
    "answer": "CARAVAN (1 Down), MIRAGE (4 Down), SPIRIT (7 Down)",
    "how": "Same way. Not required to reach the dial."
   },
   {
    "part": "Part I · the watcher",
    "answer": "Brush only when the HUD says Back turned, At the camels, Far off or Going away. When it says Turning this way or Ten paces away press Lie still.",
    "how": "Every brush or Lie still moves him one place on a 6-step round, starting at Back turned: brush, brush, brush, wait, wait, brush, brush, brush, brush, wait, wait, then Creep to the tall stele while he is safe."
   },
   {
    "part": "Part II · Al-Qibla dial: Desert Sigil",
    "answer": "PHOENIX (circle letters 1 to 7: P H O E N I X)",
    "how": "Type one letter per window, press Enter or Turn the windows."
   },
   {
    "part": "Part II · Al-Qibla dial: needle",
    "answer": "194 degrees (SSW). Not 14.",
    "how": "Move the slider or the 1 / 10 degree buttons to 194, then Lock the needle here. The head of the needle, not the tail (14), must be on 194."
   },
   {
    "part": "Part III · walls, wall 1",
    "answer": "Ahead (door P)",
    "how": "After Run! Into the walls, click the doorway marked with that letter. Left/Right are as seen running south."
   },
   {
    "part": "Part III · wall 2",
    "answer": "Left (door H)",
    "how": "Doors shown: N, K, H."
   },
   {
    "part": "Part III · wall 3",
    "answer": "Right (door O)",
    "how": "Doors shown: O, Q, C."
   },
   {
    "part": "Part III · wall 4",
    "answer": "Left (door E)",
    "how": "Doors shown: F, L, E."
   },
   {
    "part": "Part III · wall 5",
    "answer": "Ahead (door N)",
    "how": "Doors shown: M, N, W."
   },
   {
    "part": "Part III · wall 6",
    "answer": "Right (door I)",
    "how": "Doors shown: I, T, L."
   },
   {
    "part": "Part III · wall 7",
    "answer": "Left (door X)",
    "how": "Doors shown: K, Y, X. Then Stay in the dark, then Read the hearth stone to finish."
   }
  ],
  "extras": [
   "Each wrong doorway, word, sigil, bearing or heard scrape costs a heart; three hearts lose the night and the steles are read again.",
   "The hearth stone shows the BC Ashes sign and name, with 194; nothing to type.",
   "Console shortcut (test hook): __lexicon.sol() gives the door steps as -1 west(Right), 0 ahead, 1 east(Left); __lexicon.brush(word) after __lexicon.select(id) with ids ac-8, ac-9, ac-2, dn-5, ac-3, ac-6, dn-2; __lexicon.sigil('PHOENIX'); __lexicon.turn(194) then __lexicon.lock()."
  ],
  "unsure": [
   "Watcher schedule derived from code (start index 0, unsafe at 3 and 4); not played live. Console hooks read from window.__lexicon, not run."
  ]
 },
 "modal-oasis-visions": {
  "title": "Station 13 · The Oasis Clepsydra (Camp VIII wells)",
  "parts": [
   {
    "part": "Well 1 · the Well of the Jackal",
    "answer": "Alchemist · Sandglass · III",
    "how": "Tap one chip in each row (Seeker, Relic, Hour), then press Transmit to Hermes."
   },
   {
    "part": "Well 2 · the Well of the Scarab",
    "answer": "Cartographer · Astrolabe · VI",
    "how": "Same three chip rows, then Transmit."
   },
   {
    "part": "Well 3 · the Well of the Falcon",
    "answer": "Nomad · Dagger · IX",
    "how": "Same three chip rows, then Transmit."
   },
   {
    "part": "Well 4 · the Well of the Serpent",
    "answer": "Astronomer · Scarab · XII",
    "how": "Same three chip rows, then Transmit. This sets the 4th weight and opens the dial."
   },
   {
    "part": "The cylinder dial (the Clepsydra Key)",
    "answer": "XXX (III + VI + IX + XII = 30, in Roman numerals)",
    "how": "The dial starts on XV. Press Turn on 5 times (or Turn back 5 times) until it shows XXX, then Engrave this mark."
   },
   {
    "part": "The falcon stone · choose a crack",
    "answer": "B · Cleft under the beak (the cold one)",
    "how": "Press the crack button marked B. The Ask Hermes buttons (I, II, III) are optional clues: the beak crack is damp and breathes cold air."
   }
  ],
  "extras": [
   "Wrong line, wrong dial mark or wrong crack costs a heart (3 hearts). At 0 hearts in the wells or the dial, press Begin again; at the cleft the hearts just refill.",
   "Reward: The Four Water Skins and The Falcon Weight (the weight is paid to the stone keepers at Tower II later).",
   "Opening Station 13 normally lands here. The old grid page is only shown to a tester who has not done the Lexicon."
  ],
  "unsure": []
 },
 "modal-oasis-clepsydra": {
  "title": "Station 13 · The Oasis Clepsydra (old grid page)",
  "parts": [
   {
    "part": "Registry · The Cartographer",
    "answer": "Relic Astrolabe · Well Scarab · Hour Hr VI",
    "how": "Pick each value in the three dropdowns of that seeker's row."
   },
   {
    "part": "Registry · The Alchemist",
    "answer": "Relic Sandglass · Well Jackal · Hour Hr III",
    "how": "Three dropdowns of the Alchemist row."
   },
   {
    "part": "Registry · The Nomad",
    "answer": "Relic Dagger · Well Falcon · Hour Hr IX",
    "how": "Three dropdowns of the Nomad row."
   },
   {
    "part": "Registry · The Astronomer",
    "answer": "Relic Scarab · Well Serpent · Hour Hr XII",
    "how": "Three dropdowns of the Astronomer row."
   },
   {
    "part": "The Key",
    "answer": "XXX (also accepts 30)",
    "how": "Type it in the key box, then press the engage button (or Enter). All four seekers must be right too."
   }
  ],
  "extras": [
   "The page also has a button, Transcribe Complete Journal Notes, that fills every answer and engages the key by itself.",
   "The cross and tick matrix and the clue cards are only notes: they are never checked.",
   "For anyone who has done the Lexicon, this modal redirects to the Oasis visions (the wells game), so test that one instead."
  ],
  "unsure": [
   "Only reachable for a tester who has not completed the Desert Lexicon; otherwise opening it launches the visions game."
  ]
 },
 "modal-gates-tower-ii": {
  "title": "Station 13B · At the Gates of Tower II",
  "parts": [
   {
    "part": "How to meet him (first choice sets the road)",
    "answer": "Fastest: Greet him with respect (humble road). Others: Tell him to step aside (bold) or Look around first (observer).",
    "how": "Click a reply button under the chat. Greet gives the Servant's trust at once (regard +2)."
   },
   {
    "part": "Show the seal (opens the first socket)",
    "answer": "Show him the Seal of Cairn I. Accepted if you greeted him, or passed his test, or looked at 2+ details, or paid the fire.",
    "how": "Click Show him the Seal of Cairn I (always the last button). If refused, he sends you to the test or to the fire."
   },
   {
    "part": "His test (only on the bold road, or after a refused seal)",
    "answer": "Eight points (the star on his staff has 8).",
    "how": "Click 8 Eight points. Six or Twelve is wrong: the 2nd wrong closes the test, then feed the dying left fire with Hermes's lamp oil and show the seal again."
   },
   {
    "part": "Leave: the march to Cairn II",
    "answer": "Go: march 14 deg NNE to Cairn II",
    "how": "Click Go (always the last button after the seal is accepted). This ends the scene and starts the march to Station 14."
   }
  ],
  "extras": [
   "Shortest full run: Greet -> Show him the Seal -> Go. Console: __gates.fast() then __gates.pick('greet'), wait, pick('seal'), wait, pick('go').",
   "Fire: Feed the dying fire with the lamp oil (needs a look at the fire first, or a failed test): trust +2, and Hermes loses his lamp for the night.",
   "Blessing (red cord): needs trust 3+. Greet (2) + feed the fire (2) works. Secret answer (ending: small wicket door): needs trust 5+. Greet + ask who he is + ask if he remembers you (+1) + feed the fire.",
   "Trust 3+ at the gates means a 10-hour march instead of 12; catching the lie gives -1 more hour; being cold or rude (trust -2 or less) means 14 hours.",
   "Catch the lie (gives the Servant's coin): ask What happens at five? (he says dawn), look at the arch or open your diary, then Challenge him and pick The doors open at dusk, not dawn. The other two challenges anger him for good.",
   "Bold road duel: after Tell him to step aside, choose Challenge him to a riddle duel, accept the wager (lamp oil). Round 1 Four, Round 2 Two, Round 3 The doors open only at dawn is the lie. Win 2 of 3 to skip the test; then pick a free answer.",
   "Observer road statues: look at the statues, then Read the plinths, then The Falcon and the Ibis (not Jackal, Scarab or Serpent). Needed later for the stone keepers.",
   "Later return (Station 19) and farewell scenes reuse this modal: return = fit the five seals, optionally pay the keepers (Falcon Weight + Ibis figure) and show the raiders' survey, then ask to open the doors. Farewell = any gestures, the watch-book line is free choice, then East.",
   "No choice is a fail: every road ends in the march; they change trust, hours, relics and how the doors open later."
  ],
  "unsure": [
   "The exact buttons offered at each moment depend on trust and what you asked; the list above is from the menu code, not a live run.",
   "The Servant is called ??? until he says his name (asking who he is, or showing the seal)."
  ]
 },
 "modal-sun-monolith": {
  "title": "Station 14 · The Sun Monolith & Cairn II",
  "parts": [
   {
    "part": "Part I · The sigil of the seven noons",
    "answer": "SUNDIAL",
    "how": "Type SUNDIAL in the tablet box and press Speak (or Enter)."
   },
   {
    "part": "Part II · Line I: the morning shadow, as long as the outermost ring",
    "answer": "Jackal at 08:00 (shadow about 42 paces)",
    "how": "Set the sun to 08:00 with the slider, the sun in the corner sky, or Earlier/Later (5 min steps), then press the Mark button."
   },
   {
    "part": "Part II · Line II: the shortest shadow of the day",
    "answer": "Falcon at 12:00 (about 14 paces)",
    "how": "Move the sun to 12:00 and press Mark."
   },
   {
    "part": "Part II · Line III: afternoon shadow pointing north-east, almost twice the shortest",
    "answer": "Scarab at 15:00 (about 26 paces)",
    "how": "Move the sun to 15:00 and press Mark."
   },
   {
    "part": "Part II · Line IV: the evening shadow, four times the shortest",
    "answer": "Serpent at 16:30 (about 57 paces)",
    "how": "Move the sun to 16:30 and press Mark. This opens Cairn II and gives the Seal."
   }
  ],
  "extras": [
   "Do NOT mark at 10:00 (the Lion) or 14:00 (the Ibis): they are traps, they cost a heart and reset the awakened marks. Marking in the wrong order also costs a heart (3 hearts per day).",
   "Marks must be done in order I, II, III, IV. A mark answers only when the shadow tip is on it, so use exactly 08:00, 12:00, 15:00 and 16:30 for safety.",
   "Console shortcut (tester): __sunMonolith.speak('SUNDIAL'); then for each of 480, 720, 900, 990 run __sunMonolith.setMinute(m); __sunMonolith.mark(); __sunMonolith.settle();",
   "If Silvia found the stone keepers' riddle at the gates (Falcon and Ibis), finishing here also gives the Ibis figure.",
   "After winning, the sun is free to move and replay the day; no more answers needed."
  ],
  "unsure": [
   "The console shortcut uses the game's own test hook; each mark waits for Hermes to walk, so run settle() between marks."
  ]
 },
 "modal-sandstone-labyrinth": {
  "title": "Station 15 · The Sandstone Labyrinth & Cairn III",
  "parts": [
   {
    "part": "Part I · The sigil of the true road",
    "answer": "WINDROSE",
    "how": "Type the eight letters in the sigil box and press the speak button."
   },
   {
    "part": "Part II · The escape (reach the Western Cleft)",
    "answer": "Grid is 13 wide by 11 tall; Hermes starts at top (col 6,row 0), the exit is bottom-left (col 0,row 10). From a fresh run (turn 0) play, in order: S S E S W S E S E S E E E N N E S S S, wait x6, W W S S W W, wait x3, N N W N W N W N W S W W W S S W S S E S W (55 turns; N/E/S/W = up/right/down/left, wait = Space).",
    "how": "Arrow keys or WASD move one square, Space (or the Wait pad button) holds still. If a close call shifts the clock, paste in the console to replan from the live state and play it: (()=>{const A=__labyrinth,L=A.level,R=A.reach,s=A.state(),W=(x,y)=>parseInt(L.walls[y][x],16),D=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]],K=(x,y)=>y*L.cols+x,G=(a,b)=>b?G(b,a%b):a,P=L.guards.reduce((a,r)=>a*r.length/G(a,r.length),1),lit=t=>{const o=new Set;L.guards.forEach(r=>{const[x,y]=r[t%r.length],[n,m]=r[(t+1)%r.length];o.add(K(x,y));const d=D.find(e=>e[0]==n-x&&e[1]==m-y);if(!d)return;let c=x,e=y;for(let i=0;i<R&&!(W(c,e)&d[2]);i++){c+=d[0];e+=d[1];o.add(K(c,e))}});return o},q=[{x:s.x,y:s.y,t:s.t,p:[]}],v=new Set;let f;while(q.length){const c=q.shift();if(c.x==L.exit[0]&&c.y==L.exit[1]){f=c;break}for(const m of [[0,0,0],...D]){if((m[0]||m[1])&&(W(c.x,c.y)&m[2]))continue;const x=c.x+m[0],y=c.y+m[1];if(lit(c.t).has(K(x,y))||lit(c.t+1).has(K(x,y)))continue;const k=x+','+y+','+(c.t+1)%P;if(v.has(k))continue;v.add(k);q.push({x,y,t:c.t+1,p:[...c.p,m]})}}if(!f)return'no road';f.p.forEach(m=>A.step(m[0],m[1]));return f.p.length+' moves'})()"
   }
  ],
  "extras": [
   "Three side finds, none needed (coordinates are col,row from top-left 0,0): chalk H-98 at (1,1); Founders' Lamp at (5,7); Raiders' Survey at (6,10).",
   "Gold star at (10,6) and raiders' camp at (8,7) are only story marks; the route passes the star.",
   "Part II is lost only when all 3 close calls are used: Hermes goes back to the cairn at turn 0 and the fixed route works again."
  ],
  "unsure": [
   "Route computed by search over the real torch rules; verified offline with a mock of the step logic, not in a live browser. It is only valid from turn 0 (fresh page or after the cairn reset)."
  ]
 },
 "modal-cairn-four": {
  "title": "Station 16 · Cairn IV, Sentry of the Canyon",
  "parts": [
   {
    "part": "Part I · The sigil of the seven echoes",
    "answer": "RESOUND",
    "how": "Type the seven letters in the sigil box and press the speak button."
   },
   {
    "part": "Part II · Verse I · SUN",
    "answer": "Left 30, Left 45, Right 25 (in the order the calls are made)",
    "how": "With Mark mode on, click the fissure (side cliff and paces ring) for each call in order, then Sing it back."
   },
   {
    "part": "Part II · Verse II · ECHO",
    "answer": "Left 55, Left 60, Right 55, Right 60",
    "how": "Open the next verse tab, mark the four fissures in this order, then Sing it back."
   },
   {
    "part": "Part II · Verse III · STONE",
    "answer": "Left 30, Left 25, Right 60, Right 25, Left 55 (order of the calls, not of the echoes)",
    "how": "Open the third verse tab, mark five fissures in this order, then Sing it back. Console shortcut for the current verse: (()=>{const A=__cairn4,v=A.verses[A.verse()];v.calls.forEach(c=>A.mark(c.side+c.d));A.sing()})()"
   }
  ],
  "extras": [
   "Verses must be done in order I, II, III. Wrong slots are dimmed and the pillars say how many rang true.",
   "Reward: Seal of Cairn IV, two Ledger lines and the Tuning Pebble."
  ],
  "unsure": []
 },
 "modal-solstice-arch": {
  "title": "Station 17 · The Arch of the Solstice & Cairn V",
  "parts": [
   {
    "part": "Part I · The sigil of the midsummer ray",
    "answer": "DAYBREAK",
    "how": "Type the eight letters in the sigil box and press the speak button."
   },
   {
    "part": "Part II · Autumn Dawn · Ray 1 (entry column 7)",
    "answer": "Mirrors (row,col): r5c7 /, r5c1 /, r6c1 \\, r6c3 /, r3c3 /, r3c4 \\. Others do not matter.",
    "how": "Click a mirror to flip it between / and \\. Set it by night (needs the lamp oil from the satchel) or after pressing Dawn. "
   },
   {
    "part": "Part II · Ray 2 (entry column 6)",
    "answer": "r2c4 /, r2c6 /, r3c3 /, r3c4 /, r5c1 /, r5c7 \\, r6c1 \\, r6c3 /, r9c7 /",
    "how": "Same: flip each listed mirror to the shown slope within 30 s of the ray starting."
   },
   {
    "part": "Part II · Ray 3 (entry column 4)",
    "answer": "r2c3 /, r2c4 /, r3c3 \\, r3c4 \\",
    "how": "Flip those four mirrors."
   },
   {
    "part": "Part II · Ray 4 (entry column 3)",
    "answer": "r2c3 \\, r2c4 \\, r3c3 /, r3c4 /, r5c1 /, r5c7 \\, r6c1 \\, r6c3 /, r9c7 /",
    "how": "Flip those mirrors. Console shortcut once the dawn is running, run it before each ray: (()=>{const W=['4f5b6f7f8b9f','2f3f4f5f6f7b8b9f11f','1f2f4b5b','1b2b4f5f6f7b8b9f11f'][__cairn5.state().step];W.match(/\\d+[fb]/g).forEach(s=>{const i=+s.slice(0,-1);if(__cairn5.mirrors()[i]!==s.slice(-1))__cairn5.turn(i)})})()"
   },
   {
    "part": "Part III · The Night Signal · round 1",
    "answer": "S S (short, short)",
    "how": "Hand over the Signal Mirror from the satchel, watch the light, then tap the mirror button briefly for short; press Send."
   },
   {
    "part": "Part III · round 2",
    "answer": "S L S",
    "how": "Tap, hold about half a second (long, at least 0.4 s), tap. Press Send."
   },
   {
    "part": "Part III · round 3",
    "answer": "L L S S",
    "how": "Hold twice, tap twice. Press Send."
   },
   {
    "part": "Part III · round 4 (last)",
    "answer": "S S S L L (the tower pauses after the third flash; do not enter the pause)",
    "how": "Three taps, two holds, then Send. Console shortcut for one flash: __cairn5.flash('S') or __cairn5.flash('L'), then __cairn5.send()."
   }
  ],
  "extras": [
   "Lamp Oil from the satchel lets Hermes set mirrors before the dawn; without it the first ray gets 45 s instead of 30 s and mirrors turn only once Dawn starts.",
   "Before the dawn, the moon buttons under the courtyard preview each ray by moonlight.",
   "Mirrors keep their setting between rays and between failed dawns."
  ],
  "unsure": [
   "Mirror lists come from the real trace function (only the mirrors a ray touches are listed; others can stay as they are). Coordinates are 1-based row and column as in the mirror labels, row 1 = just under the arch."
  ]
 },
 "modal-polybius-stele": {
  "title": "Station 18 · The Polybius Stele, Tower II in Flames",
  "parts": [
   {
    "part": "Part I · The proverb of the six stanzas",
    "answer": "STARS GUIDE THOSE WHO SEEK TRUTH",
    "how": "Type the proverb (spaces optional) in the box and press the speak button."
   },
   {
    "part": "Part II · Stanza I (the Servant knocks)",
    "answer": "WHO",
    "how": "Listen to the knocks, type WHO in the word box and press Read. (Knocks are 5,3 1,2 1,3: row then column.)"
   },
   {
    "part": "Part II · Stanza II (your answer)",
    "answer": "SEEK: knock groups 4,4,4,1,4,1,4,3 (column first, then row)",
    "how": "Press Knock 4 times, Pause, Knock 4, Pause, Knock 4, Pause, Knock 1, Pause, Knock 4, Pause, Knock 1, Pause, Knock 4, Pause, Knock 3, then Send. Console: __stele.answer([4,4,4,1,4,1,4,3])"
   },
   {
    "part": "Part II · Stanza III (the Servant knocks)",
    "answer": "WELL",
    "how": "Type WELL in the word box and press Read."
   },
   {
    "part": "Part II · Stanza IV (the Servant knocks)",
    "answer": "ASH",
    "how": "Type ASH in the word box and press Read."
   },
   {
    "part": "Part III · The burning atrium",
    "answer": "13 turns from the side door: Up, Up, Up, Right, Up, Up, Up, Left, Up, Up, Right, Right, Right (the only 13-turn route; waits make 14-15).",
    "how": "Arrow keys or WASD, or click the next flagstone. Each move is one turn; you must not step on a burning flagstone and must reach the hatch before turn 15. Console: replay moves with __stele.move(0,-1) up, (1,0) right, (-1,0) left."
   }
  ],
  "extras": [
   "Spectacles at (col 4,row 1) lie on the 13-turn route. Watch-book at (3,0) and fire-pot at (8,1) cost the two spare turns; no single crossing can take both.",
   "Servant's Coin from the satchel before the proverb gives a free hint; the Falcon Weight at the hatch only changes the cutscene (or press Heave, Hermes!)."
  ],
  "unsure": [
   "Knock groups for WHO, WELL and ASH are from the game's own grid rule (odd stanza row then column, even stanza column then row); a wrong word shows the other reading."
  ]
 },
 "modal-oracle-horizon": {
  "title": "Station 19 · The Oracle's Horizon",
  "parts": [
   {
    "part": "Before the sigil · the inner stair",
    "answer": "Press the 'Help Hermes down the inner stair' button. Offer the Servant's Key, then the Founders' Lamp. Or pick 'Let the Servant open it' and 'Go down by touch'.",
    "how": "The sigil box stays disabled until the stair step is done. Any choice unlocks it; the lamp only gives a hint."
   },
   {
    "part": "I · The sigil of the Oracle",
    "answer": "OVERTURE",
    "how": "Type it in the sigil box and press Speak the Sigil (or Enter). Case does not matter."
   },
   {
    "part": "II · The disc of 24 sightings (set the rings)",
    "answer": "Outer ring (Aldebaran): 3 clicks counter-clockwise, or 5 clockwise. Middle ring (Capella): 2 clockwise. Inner ring (Polaris): 2 counter-clockwise. Stars end W, NW, N.",
    "how": "Use the ring buttons (left = counter-clockwise, right = clockwise). A ring label shows a check mark when true. Counts assume the starting position; if a save moved the rings, turn until all three show the check."
   },
   {
    "part": "II · Weighing, riddle 1 (the first day)",
    "answer": "Word: FEAR. Weight: 18",
    "how": "Type FEAR in 'Her word', press Say the word. Then type 18 in 'Its weight' and press Weigh it."
   },
   {
    "part": "II · Weighing, riddle 2 (the last day)",
    "answer": "Word: LUX. Weight: 20",
    "how": "Same two boxes. The next riddle appears after a short pause."
   },
   {
    "part": "II · Weighing, riddle 3 (the month)",
    "answer": "Word: ERA. Weight: 12",
    "how": "Same two boxes. The weights are fixed numbers of the date (18, 20, 12); the game does not read the Ledger values."
   },
   {
    "part": "II · The hour her doors open",
    "answer": "At the setting of the sun",
    "how": "Click the third button, 'At the setting of the sun'. Dawn and noon are wrong."
   },
   {
    "part": "III · The vow",
    "answer": "YOU WERE ALWAYS THE TREASURE",
    "how": "Click the word tiles in that order (decoys: SEEKER, NEVER, ONLY). Then press Let Hermes say it. Take back removes the last tile."
   }
  ],
  "extras": [
   "WHEN revealed: 18 - 20 December, at the setting of the sun.",
   "Optional relic: the Servant's coin goes in the hollow disc button (gives a sigil hint only).",
   "Optional relic: the Tuning Pebble goes via 'Give her something of hers' in the vow part; it only highlights ALWAYS.",
   "If the light on the altar runs out, press 'Wait for the moon'; nothing is lost.",
   "Reward: the WHEN, two Ledger equations and the Gilded Star."
  ],
  "unsure": [
   "Ring turn counts assume the default start (outer 3, middle 6, inner 2 steps from true); a saved disc position changes them.",
   "Hour step needs the weighing finished first; it shows only after the third weight."
  ]
 },
 "modal-masks-gate": {
  "title": "Station 20 · The Gate of a Thousand Masks",
  "parts": [
   {
    "part": "I · The word of the gate",
    "answer": "SILVER",
    "how": "Type it in the six-letter box and press the speak button. GOLDEN is the trap word (the six masks that lie)."
   },
   {
    "part": "II · Missing half, mask 1 (the plain mask)",
    "answer": "Draw the mirror image of the carved left half on the right of the dotted line: outline, eye and brow. Must cover 72% of it, 45% of each line, with 70% of your ink on the lines (tolerance is generous).",
    "how": "Draw with mouse, finger, or arrow keys (Space puts the pen down and lifts it). Then press 'Hold it to the mirror'."
   },
   {
    "part": "II · Missing half, mask 2 (the weeping mask)",
    "answer": "Same rule. Also mirror the mouth lines and the single tear under the eye.",
    "how": "Same as mask 1. Undo and Clear buttons are under the glass."
   },
   {
    "part": "II · Missing half, mask 3 (the feathered mask)",
    "answer": "Same rule. Mirror the crescent outline, eye, brow, mouth, diamond cheek mark and the two feather lines on top.",
    "how": "Same as mask 1. The third closed face opens the gate and gives Fragment I."
   },
   {
    "part": "II · Fast path (no drawing)",
    "answer": "Press 'Hold it to the mirror' on an empty glass 6 times. A button 'Let the Mirror Speaker carve it' appears; press it for each of the three masks.",
    "how": "Hint level 2 (6 misses or 20 minutes) shows the button and a dotted guide. In the console, EclipseHints.grant('s20-halves', 2) then one Hold click should do the same (not tested)."
   }
  ],
  "extras": [
   "Page rule behind SILVER: on the printed page, masks 2, 4, 5, 8, 10, 11 (reading order) have a flaw. The wall letters in order are S G I O L L V D E E N R, so the true ones spell SILVER and the liars GOLDEN.",
   "Gilded Feather relic: when Hermes asks for something with a fine point, give the Gilded Feather (steadier gold lines; spent when the third face closes). 'His finger will do' also works.",
   "Hand mirror on the glass shows the folded mask; it never says right or wrong."
  ],
  "unsure": [
   "Drawing needs no exact coordinates; judged by distance tolerance 15 units. The shortcut console call was not run."
  ]
 },
 "modal-camera-obscura": {
  "title": "Station 21 · The Camera Obscura",
  "parts": [
   {
    "part": "I · Set up the camera: upright, then Sky, Roofs and Street in focus",
    "answer": "Lens at 0 degrees (within 7, or 12 with the signal mirror). Then aim and focus each zone: Sky = focus 84, Roofs = 52, Street = 22 (draw tube 0 near to 100 far). Tolerance: wide aperture ±3, middle ±5 (the default), narrow ±8. Each zone must stay sharp half a second; all three end Act I.",
    "how": "Drag the brass lens, or the panel ring + Home. Deck right of the lens (phone: left/right of it): Aim buttons, the draw tube (drag, or arrows 2 / Shift 0.5 / PageUp 10), the iris (click cycles wide, middle, narrow)."
   },
   {
    "part": "II · Find the 11 changes against the page",
    "answer": "Sky: flag on the clock tower spire; 4 pigeons on the ring under the dome lantern (small); the bell missing from the belfry (small). Roofs: the chimney by the windmill is cold (small); white smoke over the house with the shutters; dark smoke with sparks over the narrow house by the market; a lamp blinking in the narrow house's high window (3.6 s, three times in the half minute after the hooded figure goes in); the shutters closed on the house with the shutters. Street: a cart of firewood by the market stalls; the split circle chalked on the narrow door (small); a hooded figure walking from the fountain to the narrow door (about 15 s; first 3½ minutes into Act II, or 45 s into a visit that opens in Act II, then every minute).",
    "how": "Aim at the zone, focus, click the change. Small changes need light 0.6 or more: wide or middle aperture in sun (the signal mirror helps). Under a cloud (14 s of every 55) or a narrow aperture, clicks are 'too dim', never misses. A click where nothing changed is a miss. The count shows 'x / 11'."
   },
   {
    "part": "III · Name the hideout",
    "answer": "The narrow house by the market (house_d), with any two of: the lamp, the cart of firewood, the sign on the narrow door, the hooded figure.",
    "how": "Choose the fire (button or the glowing ring on the wall), tick two clues, press 'Name the hideout'. The market lodge, the house with the shutters (white smoke, shutters: the red herring) or a weak clue (flag, pigeons, bell, shutters) is a miss with a reply, not a reset."
   }
  ],
  "extras": [
   "The page prints 'four things changed'; the game has eleven (Act II note: 'the page is an optimist').",
   "Hints: s21-city (Acts I-II) climbs every second miss (so 6, 12, 18 misses) or 10/20/35 active minutes; s21-case (Act III) every wrong case. The Field Wire step 37 gift opens s21-city note 1.",
   "Signal mirror relic: Hermes offers it after a blurred or too-dim click; it brightens the wall (light x1.3) and widens the sharp angle to 12 degrees. Lent, not spent.",
   "Console: __camera.solveSetup() ends Act I; __camera.findAll() jumps to Act III; __camera.freeze(t) stops the city clock; __camera.hoodedAt() and __camera.lampAt() give a time when each can be seen.",
   "Reward: Fragment II of the Tower III mirror, glyph N."
  ],
  "unsure": []
 },
 "modal-whispering-gallery": {
  "title": "Station 22 · The Whispering Gallery",
  "parts": [
   {
    "part": "I · Stand where the west pin stood",
    "answer": "3 varas west of the middle, on the long axis: position (-3, 0). Hermes starts at (0, -3.5) by the door. Within half a vara counts as clear. Do not go within 1 vara of the east pin (the raiders).",
    "how": "Click the plan, then Left arrow 6 times and Up arrow 7 times (half a vara each). Then press 'Stand still and listen here' or Enter. Or slide the horn there on the floor."
   },
   {
    "part": "II · Hang the bells of the frame",
    "answer": "Hooks 1 to 5, left to right, from the deepest (biggest, dullest) bell to the highest (smallest, brightest): C, D, E, G, A. The muddle is random per player: four bells on the wrong hooks and one in the dust.",
    "how": "Tap a bell (it rings and lifts), then tap the hook where it belongs: the bell already there swaps with it. Strike two bells to compare: the lower one goes further left. When all five hang, press 'Ring the frame'. A wrong frame says how many bells hang out of place (never which)."
   },
   {
    "part": "III · The echo in four rounds (one latch each)",
    "answer": "The far frame plays bells (hooks, 1 = left): round 1: 3 5 2 -> answer 2 5 3. Round 2: 4 1 5 2 -> answer 2 5 1 4. Round 3: 5 2 4 1 3 -> answer 3 1 4 2 5. Round 4 (the tune): 1 3 5 4 2 3 -> answer 3 2 4 5 3 1.",
    "how": "Wait for the round to finish, then tap the five bells in the answer order. A wrong answer empties the dots; the latches already drawn stay. 'Hear it again' waits 10 seconds after any playing. The next round plays by itself about 5 seconds after a latch."
   }
  ],
  "extras": [
   "Hints: s22-focus (Act I, Wire 41 gives note 1), s22-bells (Act II, every wrong frame), s22-echo (Act III, every second wrong answer).",
   "Tuning pebble (lent): in Act II the middle bell (E) hums wherever it hangs and gets the lapis star; in Act III the star sits on hook 3, the first note of the round-4 answer.",
   "Console: __gallery.moveTo(-3,0); __gallery.listen() · __gallery.solveFrame() ends Act II · __gallery.skipWait(); __gallery.solveRound() answers the current round · __gallery.act(), __gallery.latches().",
   "Old saves: on the pin from the first game -> Act II with a fresh muddle; won -> won.",
   "Reward: Fragment III of the Tower III mirror, glyph S, Aurelia's letter I."
  ],
  "unsure": []
 },
 "modal-automaton-orchestra": {
  "title": "Station 23 · The Automaton Orchestra",
  "parts": [
   {
    "part": "I · The players' old song",
    "answer": "Measure I = F, II = A, III = C, IV = A, V = D, VI = E (F A C A D E). Each player owns two neighbouring bells: lute C (low, by the bowl) / D (high, up the neck); flute E (lower hole) / F (upper hole); dulcimer G (long bar, left) / A (short bar, right).",
    "how": "The first loop is watch-only. Then the carriage stops on one measure at a time: watch which player moves and where, and set a pin in that measure's column (grid or 3D hole) on that bell's row (rows run A at the top to C at the bottom). Right: the pin stays and the letter is written. Wrong: the pin pops out and the measure waits for the next loop (costs time only). When all six stand, the drum plays the old song and Part II opens."
   },
   {
    "part": "II · The mirror, rehearsed",
    "answer": "Pins: measure I = E, II = D, III = A, IV = C, V = A, VI = F (the old song backwards: E D A C A F). Then wind the crank (about 1.5 turns or 1.5 s, any speed): the orchestra rehearses the six measures; each right one slides its bolt. 6 bolts win.",
    "how": "Set the six pins, then wind: drag the crank round either way, hold Space, or hold \"Hold to wind\". It cannot fail. The rehearsal stops at the first wrong measure with \"Measure N is out of tune\" and a red ring on that column; bolts already open stay open. Fix that pin and wind again."
   }
  ],
  "extras": [
   "Hints: s23-mime (Part I, every second wrong pin) and s23-score (Part II, every refused song; Wire 45 gives its first level). Each rehearsal stopped by a sour note counts as one fail; it names the measure, never the letter.",
   "Gilded feather (quill): after a refused song Hermes asks for it; the lutenist plucks E for measure I and the cell gets a gold ring.",
   "Console: __orchestra.skipWatch(); __orchestra.solveMime() ends Part I · __orchestra.solveVerse() sets the mirror pins and fills the spring · __orchestra.act(), __orchestra.boltList(), __orchestra.wind(), __orchestra.bad(), __orchestra.mime().",
   "Old saves: heard but not won -> Part II with her pins; an old verse count becomes the bolts of its measures (1 verse = I and II); won -> won.",
   "Reward: Fragment IV and the Lutenist's Key (the key can be used later in Station 27 to free the gear train)."
  ],
  "unsure": []
 },
 "modal-fly-tower": {
  "title": "Station 24 · The Fly Tower",
  "parts": [
   {
    "part": "I · The live beam",
    "answer": "Settle the plumb-bob on 38 degrees (37, 38 or 39 pass) and keep it there for 2 seconds. The dial starts at 64, so turn back about 26.",
    "how": "Haul the hand-line (or \"Turn back\", or the arrow keys) until the number reads 38, let go, and wait until the ring round the star fills. Every 3 to 7 s the curtain drags the beam 1 to 3 degrees off: nudge it back and wait again. A drift is not a mistake; a still bob she left off the mark is."
   },
   {
    "part": "II · Fly the scenery",
    "answer": "The clouds: plate VIII = 1 sandbag (III) + 1 iron ingot (V). Then the painted sky: plate XI = 2 sandbags + 1 ingot. The only mixes that work. The floor starts with 7 sandbags and 4 ingots.",
    "how": "Load the cradle (hold a weight on the floor, or the buttons, or keys 1 / 2; a chip in the cradle takes it out). No sum is shown. Then press and hold the hauling rope by the cradle, or \"Press and hold: haul the rope\", or Space, for about 2.4 s until the piece is up. Too light: the rope will not run. Too heavy: the cradle runs and the cloth falls back. Each wrong try is one hint fail; nothing is lost."
   },
   {
    "part": "III · Raise the curtain",
    "answer": "Plate XIV = 3 sandbags + 1 ingot (4 sandbags and 2 ingots are left). Then three notches up.",
    "how": "Load it, then hold the hauling rope in short pulls (about 1 s each). Each pull shakes the beam; if the bob leaves 38 by more than 2 degrees the teeth bite and the rope stops: let go, let the bob hang still on its mark (0.8 s, re-level with the hand-line if a cut knocked it), then haul again. A knife comes soon after each notch."
   }
  ],
  "extras": [
   "Knives: a cut every 20 to 30 s unless \"Without the clock\" is on (works in all three acts). All 6 lines cut with no piece flown: the curtain slams (Act I restarts at 64; Act II keeps the load). With a piece flown it only lurches on its west line and the lines are spliced again.",
   "Hints: s24-level (Act I), s24-weigh (Acts II–III loads), s24-hoist (Act III, every second bite).",
   "Side quest: use the raiders' survey from the satchel (\"Show their chief something\") to slow the knives. Not needed to win.",
   "Saves: order_fly_tower_act ('2'|'3'), order_fly_tower_flown ('0'–'2'), order_fly_tower_stage ('0'–'3'); a reload resumes the act. Old saves: won stays won, anything else starts Act I.",
   "Console (modal open): __flytower.solveAct() ends the current act (Act III: one notch per call) · __flytower.state() · __flytower.calm(true).",
   "Reward: Fragment V and the Brass Plumb-Bob."
  ],
  "unsure": []
 },
 "modal-shadow-theatre": {
  "title": "Station 25 · The Shadow Theatre",
  "parts": [
   {
    "part": "I · Set the stage",
    "answer": "Lamps on hooks II, IV and VI, all three lit. Tower on mark IV. Moon on mark II, between marks II and III, or on mark III (notches 3–5), winch low or halfway (one or two clicks up from the bottom). Stranger on mark VI or between V and VI (notches 10–11). All three figures standing.",
    "how": "Pick a chip, move with the arrows (lamps cannot pass each other: move the outer lamp first), \"Light it\" each lamp, then press \"Ring for the linen\". The linen never drops by itself. A wrong ring: Aurelia says only \"the rail\" (lamps) or \"the grooves\" (figures) and the bell trembles 6 s (+3 s each miss, max 15 s)."
   },
   {
    "part": "II · Scene I · The Tower Alone",
    "answer": "Only hook I lit (others out). Tower on mark IV. Stranger in the wings. Moon between marks II and III, winch all the way up. Letters: A L.",
    "how": "Set it, then press \"Play the scene\". Nothing locks by itself; a wrong ring names no line and makes the bell tremble. The letters burn about 6 s and go out; the strip shows only dots."
   },
   {
    "part": "II · Scene II · The Stranger",
    "answer": "Only hook VII lit. Tower on mark III. Stranger between marks III and IV. Moon on mark V, winch halfway. Letters: W A.",
    "how": "Move the right lamp to hook VII first. Tower left to mark III before the stranger comes back. Then \"Play the scene\"."
   },
   {
    "part": "II · Scene III · The Vow",
    "answer": "Only hook IV lit. Tower on mark VI. Stranger in the wings. Moon on mark V, winch all the way down. Letters: Y S.",
    "how": "Stranger into the right wings first, then tower to mark VI. Then \"Play the scene\". \"See a scene again\" (I/II/III) replays any played scene (~12 s, then 20 s rest)."
   },
   {
    "part": "III · Memory 1 · The Moon on the Tower’s Shoulder",
    "answer": "Only hook V lit. Tower on mark III. Moon between marks IV and V, winch all the way up. Stranger away (wings or lying down).",
    "how": "Takes by itself when exact: the silver drawing turns gold. No bell."
   },
   {
    "part": "III · Memory 2 · Two Lights, Two Towers",
    "answer": "Hooks III and V lit, nothing else. Tower between marks III and IV. Moon between marks IV and V, winch halfway. Stranger away.",
    "how": "Every figure casts two shadows. Takes by itself when exact."
   },
   {
    "part": "III · Memory 3 · The Vow",
    "answer": "Only hook VII lit, plus the hand candle lit on the back groove between marks II and III (notch 4). Tower on mark IV. Stranger on mark V. Moon away (wings or lying down).",
    "how": "The Candle chip appears only here: move it with the arrows, \"Light it\". Takes by itself when exact."
   },
   {
    "part": "IV · The word",
    "answer": "ALWAYS",
    "how": "Type ALWAYS and press \"Speak the word\" (or Enter). The replay buttons are here too."
   }
  ],
  "extras": [
   "Hints: s25-set and s25-play count failed rings (3/6/9); s25-tableau is time-based; s25-word counts wrong words.",
   "Saves: order_shadow_theatre_set, _scenes ('0'–'3'), _stage (JSON, now with candle), _tableaux ('0'–'3'). Old saves: scenes 3 not won open in Part III at memory 1; won stays won.",
   "Spectacles (lent, never spent): unchanged in Part II; Hermes asks for them after a missed ring when only the moon is wrong.",
   "Console (modal open): __shadow.state(), __shadow.solution(), __shadow.tableaux(), __shadow.calmBell(). Not run live."
  ],
  "unsure": [
   "Notch numbers: mark I = notch 1, mark IV = 7, mark VII = 13; even notches sit between marks. Hooks I–VII = 0–6 in the console."
  ]
 },
 "modal-hall-of-mirrors": {
  "title": "Station 26 · The Hall of Mirrors",
  "parts": [
   {
    "part": "I · The west half, by candle (gate to silver axis)",
    "answer": "From the West gate walk E E N N E E E S E E (10 paces, ends on the silver axis). Lift the candle in each bay if you want to see it: on the true path its lantern catches and Hermes's shadow points the next pace.",
    "how": "Arrows/WASD, the pad, or tap a ring to step. Press and hold beside Hermes (or Shift+arrow) to lift the candle; no WebGL: the \"Lift the candle\" button. Any detour: back to the gate on reaching the axis. 20 paces without the axis: back to the gate."
   },
   {
    "part": "II · The swinging mirrors (east half)",
    "answer": "Final positions: A (7,0)|(7,1) UP, B (8,0)|(9,0) UP, C (10,1)|(11,1) DOWN, D (10,1)|(10,2) UP, E (7,1)|(8,1) DOWN. The raiders leave A down, C up, D half-way, so: A 2 swings (down to half, half to up), C 1 swing (up to down), D 1 swing (half to up). Then press \"Ask Aurelia to look along the axis\".",
    "how": "Hermes walks the east half freely (no count). Stand next to a mirror and tap its glass (or its panel button, or Enter facing it): each swing is one notch down to half to up to down. Walk: from (6,1) E to (7,1) [swing A, E]; with A up go N to (7,0), E (8,0) [swing nothing]; for C and D go to (10,1) via (8,0) E (9,0) E (10,0) S (10,1). Aurelia's look takes 8 s; a wrong answer says how many are wrong and she needs 12 s to come back."
   },
   {
    "part": "III · The man in the glass, the doors, the twenty paces",
    "answer": "Catch him 4 times, standing in the bay and lifting the candle toward the pane: (7,1) facing E, (9,0) facing N (alcove VI), (11,0) facing W, (11,2) facing E (the bright door). Then the door: the plain one, from (11,3) E (NOT the bright door from (11,2) E). Then from the West gate the full 20 paces: EENNEEESEEENEEESSESE.",
    "how": "Route between catches: (7,1) N (7,0) E (8,0) E (9,0); then E (10,0) S (10,1) S (10,2) E (11,2) N (11,1) N (11,0); then S (11,1) S (11,2); then S (11,3) E = the door. He fades after 14/12/18/11 s (then a candle goes out and he shows again in the same pane); \"No hurry\" makes him wait. Bright door = a candle. 20 paces without the chamber = a candle and back to the gate. All 3 out: Aurelia relights for 20 s."
   }
  ],
  "extras": [
   "Full route in one line: EENNEEESEEENEEESSESE. Bays by (column,row): (0,2) (1,2) (1,1) (1,0) (2,0) (3,0) (4,0) (4,1) (5,1) (6,1) (7,1) (7,0) (8,0) (9,0) (10,0) (10,1) (10,2) (11,2) (11,3) then the door (12,3).",
   "Old saves: won stays won; one that had crossed the axis opens in Act II with the raiders' mirrors.",
   "The satchel compass (Acts II and III) says the true door is one bay lower; Hermes asks for it after the first wrong door.",
   "Reward: Fragment VII, the feather's twin, glyph H."
  ],
  "unsure": [
   "Pivot targets are the fold of the west half's edges (the game checks pivState against PIVOTS[i].right). Live read: __mirrors.pivotsRight, __mirrors.chaseList."
  ]
 },
 "modal-kaleidoscope-lantern": {
  "title": "Station 27 · The Kaleidoscope Lantern",
  "parts": [
   {
    "part": "I · The iron pin (3 stages, in time with the drum)",
    "answer": "Rock the ring on the tick of the drum, always changing direction: 5 rocks, then 6, then 7 (Left, Right, Left...). Then lift the pin out.",
    "how": "Watch the little pendulum by the buttons and press Left or Right just as it clicks (within about a third of a second), one press per tick, alternating. A press out of time, the same way twice, or twice on one tick sinks the pin one stage. The tick quickens each stage (1.5 s, 1.3 s, 1.1 s). After stage 3 press \"Lift out the iron pin\". \"Play without the tick\" drops the timing: only the alternation counts."
   },
   {
    "part": "II · The counterweights",
    "answer": "Hang the 4 weights in this order: big drum (left) inner rope HIGH, big drum middle rope HALFWAY, big drum outer rope LOW, small drum (right) outer rope LOW.",
    "how": "The rigging opens by itself after the pin (or \"Hang the counterweights\"). Ropes left to right: big drum outer, middle, inner; small drum inner, outer. Tap the hooks: 3rd rope top hook, 2nd rope middle hook, 1st rope bottom hook, 5th rope bottom hook. A wrong hook (or a right one too early) drops the weight and slips the ring one arch. Page 25A draws a running block at exactly these four places."
   },
   {
    "part": "II · The northern angle",
    "answer": "Stop the amber light on the north arch: the one with the lily (opposite the stair).",
    "how": "Turn the ring with ⟲ / ⟳ (or click the lily arch on the plan) until the plan shows the light on the lily, then press \"Let the light rest here\". Before the four weights hang, the ring slides back by itself and the light will not rest."
   },
   {
    "part": "III · The terrace of 1970 (3 crossings)",
    "answer": "Rows counted from the lily door (row 1, bottom) to the far end; columns A to E left to right; start at 1C. Crossing 1: 2C 3C 4C 4B 4A 5A 6A. Crossing 2: 1B 2B 3B 4B 5B 5C 5D 5E 6E 7E. Crossing 3: 2C 2D 3D 4D 4E 5E 6E 6D 6C 7C 7B 8B.",
    "how": "Tap a slab (or use the arrows) to put the light on it, wait about a second until the light has shown the stone (cracks appear on a cracked one; smoke hides it until it drifts on), then tap the lit slab again or press Walk. They step only onto a lit slab next to them. A cracked slab tips and falls away (a miss, no progress lost). After the third crossing press \"Back to the lantern\"."
   },
   {
    "part": "III · The word of the light",
    "answer": "NORTH, only after the five rays sit on the golden band.",
    "how": "Each prism must reach notch 4 of 7 (the band). After the whirl the five start at notches 1, 6, 2, 7, 5: press prism I up 3, II down 2, III up 2, IV down 3, V down 1 (no sound; a ray on the band shows a faint letter, all five burn). Then type NORTH and press \"Speak to the dial\". NORTH typed before the five are aligned is refused."
   }
  ],
  "extras": [
   "Optional: Lutenist's Key (from Station 23) frees the pin at once (\"Something for the gears\"). The key leaves prisms at notches 4, 5, 4, 3, 4 (then: II down 1, IV up 1).",
   "Optional: Servant's Spectacles (\"Look twice at the dial\", once the rays are out) show a second word, ANSWER, on the lintel. Typing ANSWER is refused; only NORTH wins.",
   "Optional: Surveyor's Compass points at the north arch.",
   "Reward: Fragment VIII, Aurelia's iron pin, the chief's third note, glyph M, Aurelia's Letter III."
  ],
  "unsure": [
   "Terrace paths computed from the room's own grids (shortest way); other ways round the cracks work too. Console: __lantern.state(), __lantern.terrace()."
  ]
 },
 "modal-mirror-stage": {
  "title": "Station 28 · The Stage of the Mirror Speaker",
  "parts": [
   {
    "part": "Act I · The eight pieces (Gaps I to VIII)",
    "answer": "Each glowing gap shows a picture of an earlier room; lay the piece of that room: I masks gate → A moon, II camera obscura → A candle window, III whispering gallery → An arch and a balcony, IV automaton orchestra → A winged horse, V fly tower → A white stair, VI shadow theatre → A fountain in snow, VII hall of mirrors → A green roof, VIII kaleidoscope lantern → A lamp-post.",
    "how": "Click a piece in the side panel (or drag it onto the glowing gap). A wrong piece slides back (a miss, nothing lost). The room's name is not written; the third note of the Mirror Speaker writes it under the picture."
   },
   {
    "part": "Act II · The symmetry roses (3 rounds)",
    "answer": "Answer as her mirror: each rose she lights, touch the rose at the same height on the OTHER side. Roses: left 0-3 and right 4-7, highest to lowest. Round 1: 5, 3, 4. Round 2: 0, 2, 7, 5, 1. Round 3: 6, 4, 1, 3, 7, 0, 5. In words, round 1: right upper, left lowest, right highest.",
    "how": "Click the big roses round the frame in the glass, or the rose buttons in the panel (two columns, left and right of the glass). A wrong rose is a miss; she shows the round again, slower. Each round fills a third of the ninth piece; when it is whole press 'Lay the ninth piece' (or drag it to Gap IX)."
   },
   {
    "part": "Act III · The five arches of the loggia",
    "answer": "Touch the 5 arches of the UPPER row (the loggia), any order, once each. The lower row are doors and count as mistakes.",
    "how": "Click the 5 upper arches in the glass, or the 'Arch in the upper row' buttons in the panel. The glass then speaks the name."
   },
   {
    "part": "Act III · The Meridian Dial",
    "answer": "354 degrees: the needle 3 small marks left of N. Then let go and leave it.",
    "how": "About 7 seconds after the name, the dial comes up. Drag the needle round, or use ⟲ ⟳ (hold to run) or the arrow keys (Shift for 10). Let it rest: after about 2 seconds it holds (within 1 degree) or sinks 6 degrees (a miss). Holding at 354 wins the room."
   },
   {
    "part": "Result · the name the glass speaks",
    "answer": "WIENER STAATSOPER · VIENNA (shown mirror-written first, then turned round)",
    "how": "Appears under the house after the fifth arch. Nothing to type."
   }
  ],
  "extras": [
   "Console: __mirrorstage.state(), __mirrorstage.sym() (round, phase, seq = her roses), __mirrorstage.touchRose(i), __mirrorstage.touchArch(i), __mirrorstage.turnDial(deg), __mirrorstage.needle().",
   "Rewards: Fragment IX and the Meridian Dial (its needle is at 354 degrees, used in Station 31). No Ledger letter.",
   "Four hint ladders (pieces, roses, arches, dial): the Mirror Speaker speaks after 3, 6 and 9 misses. No penalty for a miss.",
   "Optional: showing the Order's wax seal (relic Use) makes the Mirror Speaker warm one piece.",
   "Tester accounts can open the room without the page seal."
  ],
  "unsure": [
   "The result string comes from the reversed constant in the source. Rose rounds are fixed (the same every visit)."
  ]
 },
 "modal-cold-dome": {
  "title": "Station 29 · The Cold Dome",
  "parts": [
   {
    "part": "Part I · The slit of the dome, between two squalls",
    "answer": "Bring the dome round until the slit faces NORTH (over Mirror I, the one at the top of the plan), and keep it there until the snow stops: Polaris shows only in a clear spell. Snow comes in squalls (about 18 s of snow, 12 s clear; the room opens in a squall).",
    "how": "Drag the dome in a circle (or Push east / arrow keys). The wind pushes it west while it snows: keep your hand on it, or press ✋ Hold it still (Space). Held over Mirror I for about a second in clear sky, it settles by itself. 🕰 Play without the clock: no wind, and the snow clears when the slit is held north. Console: __colddome.sky('clear'); __colddome.setDome(0)"
   },
   {
    "part": "Part II · Mirror I → Mirror IV",
    "answer": "Wipe the frost (touch the glass), then turn Mirror I so its glass faces about 281 degrees; the beam goes to Mirror IV. NOT to Mirror III (broken).",
    "how": "No stand catches the beam any more (one degree at most): turn slowly and watch which stand warms. Fine turn: Shift+arrow or ‹ ›. Console: __colddome.aimAt('I','IV')"
   },
   {
    "part": "Part II · Mirror IV → Mirror VII, and the gust",
    "answer": "Mirror IV about 33 degrees sends the light to Mirror VII. The first time the light reaches VII, the west door bangs and the observing ladder rolls between IV and VII (cuts that span for good) and new frost covers II and IV.",
    "how": "Console: __colddome.aimAt('IV','VII'); the gust fires once the camera is over the room (or __colddome.gust(); __colddome.rollNow())"
   },
   {
    "part": "Part II · the way round the ladder: I → IV → VI → VII → V",
    "answer": "Wipe Mirror IV again and turn it to about 46 degrees (beam to Mirror VI). Mirror VI about 256 degrees (to VII). Mirror VII about 111 degrees (to V). Mirror V about 16 degrees (into the burning-glass). The way by Mirror II does not work: VII would have to pass the light straight through.",
    "how": "Console: __colddome.aimAt('IV','VI'); aimAt('VI','VII'); aimAt('VII','V'); aimAt('V','shelf')"
   },
   {
    "part": "Part III · Keep the light in the burning-glass",
    "answer": "With the light in the glass the ring fills in 15 seconds of light. Every 4 to 6 seconds frost creeps over one glass of the thread (its numeral pales and pulses: touch it, or press its button / key, within about 2 seconds) or a puff of brazier smoke crosses one span for about 2 seconds (just wait). Without light the ring cools slowly but never below the last quarter reached.",
    "how": "Do not turn the mirrors: only wipe. In the last quarter two glasses frost at once. 🕰 Play without the clock: no smoke, no cooling, one frost per quarter. Console: __colddome.ring(0.99) then keep the light one second"
   }
  ],
  "extras": [
   "Route before the gust: I > IV > VII > V > burning-glass. After it: I > IV > VI > VII > V > burning-glass (the only one). Mirror III is broken and kills the light. Mirror V is the only one the burning-glass looks at.",
   "Faces are bearings clockwise from north. Mirrors start facing outward, under frost.",
   "Optional finds: click the cracked walnut by the east brazier; the blue thumbprint on the edge of the shelf.",
   "Optional: the founders' lamp from the satchel shows the whole beam and slows the frost in Part III (never needed).",
   "A reload resumes the act (order_cold_dome_act, _gust, _ring). Reward: glyph A and the Chart Case."
  ],
  "unsure": [
   "Degree values were computed with the room's own solution routine (faceFor) and match __colddome.data.solution and __colddome.data.detours.VI in the browser."
  ]
 },
 "modal-burnt-chart": {
  "title": "Station 30 · The Burnt Chart",
  "parts": [
   {
    "part": "Act I · Polaris piece",
    "answer": "The piece with the 7-star Little Bear hanging from one star: pin-hole on the stud at the very CENTRE of the table, turned upright.",
    "how": "Drag the piece so its pin-hole drops onto a stud: ANY stud lights and draws the figure that piece holds, so compare it with the page. It holds only on its own stud, turned true (within 7 degrees), beside a true neighbour."
   },
   {
    "part": "Act I · Vega piece",
    "answer": "Small slanted box of 4 stars: stud below and right of centre.",
    "how": "Pin-hole on the stud, then turn (wheel, Q/E, a second finger or its burnt edge) until the drawn rings and hour lines run on into the glass."
   },
   {
    "part": "Act I · Deneb piece",
    "answer": "Great cross of 5 stars, hole at its head: stud straight below centre, next to Vega's.",
    "how": "Same. The first two true neighbours (for example Vega + Deneb, or Polaris + Arcturus) hold each other; after that a true piece beside a held one holds at once."
   },
   {
    "part": "Act I · Altair piece",
    "answer": "3 stars in a line, bright one in the middle: stud low on the right, near the rim.",
    "how": "Pin-hole on the stud, turned upright."
   },
   {
    "part": "Act I · Arcturus piece",
    "answer": "Kite of 6 stars, hole at its foot: stud right of centre, slightly up.",
    "how": "Pin-hole on the stud, turned upright."
   },
   {
    "part": "Act I · Aldebaran piece",
    "answer": "A V of small stars with one red eye: stud on the left, above centre.",
    "how": "Pin-hole on the stud, turned upright."
   },
   {
    "part": "Act I · The two pieces without a star",
    "answer": "The Plough (7-star ladle, upper right of centre, handle towards Arcturus) and The W (5 stars, left of centre): no stud, slide each into its place, turned upright.",
    "how": "Lay them last: each holds once a neighbour holds. Hint level 3 of the edges shows frost outlines."
   },
   {
    "part": "Act II · The night",
    "answer": "Turn the whole glass until 23 September sits at the brass needle at the foot of the chart (the needle points at the day tick; the line under the panel then says September).",
    "how": "Drag round the glass, mouse wheel (40 per day), the ↺ A day / A day ↻ buttons, arrows or Q/E (Shift = 10 days). It starts at early May after a spin; it passes when it rests 0.8 s on exactly 23 September. Hint level 3 turns it to 1 September."
   },
   {
    "part": "Act III · The dome",
    "answer": "Touch, in this order: Polaris (middle of the dome, the Little Bear hangs from it), Vega (lower right of middle, with the small slanted box), Deneb (straight below the middle, head of the cross), Altair (low right, middle of the line of three), Arcturus (right, foot of the kite, at the end of the Plough's handle), Aldebaran (left and up, red eye of the V).",
    "how": "Drag to look round, ＋ Closer / Wider －, pinch, wheel. Keys: arrows pan, +/- zoom, Tab cycles stars under the ring, Enter chooses. A wrong star costs 2.5 s of dim sky only. After the 3rd find the sky turns slowly. Hint level 3 lights the quarter of the dome where the asked star waits."
   },
   {
    "part": "Result · margin line",
    "answer": "Aurelia's margin note: 'II looks to us at 41 degrees' = the Sandstone Sanctuary bearing 41, needed in Station 31 (outer ring).",
    "how": "Appears by itself after the six stars are found, in the closing film; then the reward (glyph E, Vow Chart)."
   }
  ],
  "extras": [
   "A pin-hole on a stud that is not its own still lights and draws its figure: there is no penalty, only the Notes counter 'piece tried on another stud'.",
   "Console: ['polaris','vega','deneb','altair','arcturus','aldebaran','plough','cass'].forEach(id=>__burntchart.lay(id)); then __burntchart.turnTo(266); then ['Polaris','Vega','Deneb','Altair','Arcturus','Aldebaran'].forEach(n=>__burntchart.find(n)).",
   "Optional: Servant's spectacles from the satchel (Act I only) make faint stars plainer.",
   "Reward: glyph E and the Vow Chart. Once won, '✦ Look up at the dome' shows all eight figures on the dome."
  ],
  "unsure": [
   "Dome positions are given for the start of Act III; from the third star found the sky turns slowly about Polaris, so right/left drift."
  ]
 },
 "modal-alignment": {
  "title": "Station 31 · The Alignment",
  "parts": [
   {
    "part": "Act I · The plumb line, three calms (inner ring)",
    "answer": "Hang the plumb-bob, then press on it as it crosses the centre THREE times. After each calm it dies away, then a gust swings it again, faster, with a narrower centre. A miss jerks it (1.1 s of nothing) and never takes a calm away. No number.",
    "how": "Button 'Hang a plumb-bob' (the Brass Plumb Bob, or 'Use Hermes's own'), then press Space/Enter or click the bob when the centre light wakes. Console: __alignment.hang(true); then three times __alignment.still(true)"
   },
   {
    "part": "Act II · Middle ring (the Stage Tower)",
    "answer": "354 degrees, with the Meridian Dial (or Hermes's own needle) in its seat. No magnet and no warmth: it clicks true only on the exact degree.",
    "how": "Button 'Fill the seat of the middle ring', then the Middle row (or key 2 tapped) and turn: it starts at 118 (+236 or -124). Buttons 1 or 5 degrees, arrows, Shift = 5. Console: __alignment.seatDial(true); __alignment.setRing(1,354)"
   },
   {
    "part": "Act II · Outer ring (the Sandstone Sanctuary)",
    "answer": "41 degrees (Aurelia's margin on the mended chart: button 'Read the chart under the rings'). It starts at 262 (+139). It gives light only after the discs join.",
    "how": "Outer row (key 3) and turn to 41. Console: __alignment.setRing(2,41)"
   },
   {
    "part": "Act II · The duel of the glove",
    "answer": "When a ring first comes true he turns his sand-glass over (8 s, then 10 s each round). When it runs out and her hands are off the rings, his glove rises and hangs over one ring: press and HOLD that ring until the glove comes down (round 1: 2.6 s to react, round 2: 1.6 s). Round 3 is a feint: the glove hangs over one ring 1.5 s, then goes to the ring her hand is NOT on (1.3 s). Lost round: he turns that ring 20-60 degrees off; set it back. Two holds and the feint played bring Aurelia's pin.",
    "how": "Hold = press and keep the mouse/finger on the ring, or hold its row button, or hold key 2 / 3. The scorched lens (side quest) adds 2.4 s and Hermes names the ring. Without the clock: no sand, the glove waits; hold the right ring 0.6 s. Console: __alignment.raise(); __alignment.hold(<1|2>, true); __alignment.resolve(true); __alignment.hold(<1|2>, false) (x2), then __alignment.raise(); __alignment.settle(); __alignment.resolve(true)"
   },
   {
    "part": "Act II · The iron pin",
    "answer": "Pin the MIDDLE ring while it sits on 354 (the pin bites only a true ring not in his hand). Pinning starts the bridge memory. The pin cannot be pulled after the memory.",
    "how": "Drag the pin onto the middle ring, or choose the middle ring and press 'Pin a ring' (or P). Console: __alignment.offerPin(); __alignment.pinTo('middle')"
   },
   {
    "part": "The bridge memory (s31b)",
    "answer": "Action scene, no answer: hold to run, let go at each tremor, then draw back and throw the case.",
    "how": "Press and hold the mouse or Space to run. Throw button or Space-hold-and-release."
   },
   {
    "part": "Act III · His two hands",
    "answer": "Aurelia lays her disc on his; about 5 s later he grips the free ring (outer) with both hands and tugs it 3-7 degrees away every 1.5-2.6 s. Set it to 41 (the true click), then keep it within 2 degrees while the light (the gold dial top right) fills: 5 s together, it drains over 3 s apart. Holding the ring takes most of each tug; drag against it. Full: he lets go.",
    "how": "Press and hold the outer ring and nudge it back after each tug, or hold key 3 and tap the arrows. Console: __alignment.setRing(2,41); __alignment.setHold(1)"
   },
   {
    "part": "Act III · The frosted window",
    "answer": "The glass frosts over; the hook and the two gold marks glow. Draw three straight strokes: hook down to the centre (plumb line), the middle ring's gold mark through the centre (Stage Tower), the outer ring's gold mark through the centre (Sandstone Sanctuary). Without 3D the plumb line is a touch on the centre. Wrong strokes melt back.",
    "how": "Mouse or finger strokes; keyboard 1/2/3 then Enter. Console: ['plumb','stage','sand'].forEach(id=>__alignment.trace(id))"
   },
   {
    "part": "Lift the Astrolabe",
    "answer": "Hold the lift until the Astrolabe rises.",
    "how": "Hold 'Hold to lift the Astrolabe', or hold Space or Arrow Up, or drag the Astrolabe up. Console: __alignment.lift(1)"
   }
  ],
  "extras": [
   "Bearings: inner = plumb line (no number), middle = 354, outer = 41. Nothing turns true before the plumb line is calmed three times.",
   "'Without the clock': wider plumb centre, no sand, the glove waits for her hand, gentler tugs at the end.",
   "Hint ladders (s31-plumb, s31-rings, s31-duel, s31-pin, s31-frost) count every second miss and never print 354 or 41.",
   "Reload keeps the act: calms, duel counts (order_alignment_duel), the pin, the memory, the discs, the light held (last_move = done) and the lines drawn (order_alignment_frost).",
   "Rewards: glyphs O and T, the Astrolabe, the Mask of Ash, the Joined Discs.",
   "Expert time measured by the probe: see scratch/verifications/longer_games/s31/."
  ],
  "unsure": [
   "Which ring his glove picks, how far he turns it and which way each tug goes are random per play."
  ]
 },
 "modal-fourth-door": {
  "title": "Station 32 · The Fourth Door (the Vault)",
  "parts": [
   {
    "part": "I · The call",
    "answer": "Knock Aurelia's rhythm: 3 short taps, a pause, then 2 long knocks (hold each until the bronze hums).",
    "how": "Press and release the Knock button (or Space) three times fast, wait about a second, then press and HOLD about half a second, release, and again. Console: __fourthdoor.call()"
   },
   {
    "part": "II · The name (six rings)",
    "answer": "Her name: SILVIA, one ring per letter left to right (S, I, L, V, I, A). Set each ring to that letter's Cipher Ledger number. Numbers are not shown here on purpose: read them in the Ledger.",
    "how": "Pick a ring (keys 1 to 6 or the picker), turn with 'one on / one back' (or Up/Down arrows). Rings click 1 to 26. When all six are right the door opens by itself, or press 'Try the door'. Console: __fourthdoor.solve(); __fourthdoor.tryDoor()"
   },
   {
    "part": "III · The Book of Seekers (clasp)",
    "answer": "Any door token opens the clasp: red cord, Servant's coin or the keepers' seal. Or choose 'Borrow Hermes's'.",
    "how": "Press the clasp button in the Vault; if a satchel dialog appears pick a token or press 'Borrow Hermes's'."
   },
   {
    "part": "III · Sign the last line",
    "answer": "Sign with anything drawn, or let the game write 'Silvia'.",
    "how": "'Sign the last line' > press 'Write it for me' > 'Sign'. The ceiling constellation shows by itself."
   },
   {
    "part": "IV · The end",
    "answer": "Open Hermes's last transmission, then press 'The Order thanks its Keeper'.",
    "how": "Press the transmission button, then the thanks button in its card. The end screen then offers 'Stay in the Vault' or 'Close the door gently'."
   }
  ],
  "extras": [
   "Optional reads in the Vault: the letter, the sealed envelope, the ceiling sky (figure depends on her play tone), the Meridian Dial glass (Turn it round).",
   "No relic and no glyph here. The knock also passes as 5 slow short taps with pauses over about 0.4 s.",
   "Console: __fourthdoor.enter() skips straight to opening the door from the rings phase."
  ],
  "unsure": [
   "The six ring numbers are deliberately omitted (Cipher Ledger rule). The console solve and call helpers were checked against the code, not run live."
  ]
 }
};
