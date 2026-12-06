window.WIRE_SCRIPT = window.WIRE_SCRIPT || {};
// Field Wire script, steps 33 to 44: the morning of departure from Tower II, the Stage Path of Tower III
// (Station 20, the Gate of a Thousand Masks; Station 21, the Camera Obscura; Station 22, the Whispering Gallery).
// Format: see hub/js/hub-core.js, "The script of the Field Wire". Short beats, a few quick asks from Silvia, and a different reply for each of her three choices.
(function () {
  'use strict';
  const S = window.WIRE_SCRIPT;
  const clean = (list) => list.filter(Boolean);
  // how she had them say goodbye at the gates of Tower II (hub/js/desert-farewell.js): { veil, cord, compass, flint }
  const farewell = () => { try { return JSON.parse(localStorage.getItem('order_desert_farewell') || '{}') || {}; } catch (e) { return {}; } };

  // =========================================================================================
  // 33 · Tower II, dawn: the letter nobody sent and the eight new pages
  // =========================================================================================
  S[33] = {
    hermesInitial: (W) => {
      const c = W.choice(31);
      return clean([
        "Dawn at the Sanctuary, Silvia. Boots on, coat buttoned, and behind me the best day I have had since 1971.",
        "I slept eleven hours, in a real bed. I feel indecently young.",
        c === 0 ? "You told me to stay, so I stayed. She showed me her charts, and I watched her hands."
          : c === 1 ? "I watched her remember, a little more each hour: cedar smoke, a tune, my voice. Not the bridge, and I do not push."
          : c === 2 ? "You wanted us on the raiders’ road. Aurelia kept me one more day, and I was glad of it."
          : "She showed me her charts, and I watched her hands.",
        farewell().veil ? "Aurelia walks bare-headed this morning. The veil is folded in the Servant’s hands, and she has not once looked back for it." : null,
        farewell().compass ? "And my compass reads true for the first time since it was made. I keep taking it out to look." : null,
        "The raiders have a day’s start and the Astrolabe, and their ruts run east, to Tower III: the Stage Tower, and the Mirror Speaker’s truth. The WHERE.",
        { ask: [
          { text: "Did you sleep at all?", silviaMsg: "Did you actually sleep, old man, or did you stare at charts all night?",
            reply: ["Like a stone. Aurelia says she has never seen me so quiet before midnight.", "The Servant says I snore like a camel with a grievance. He would know: he sat up with the charts."] },
          { text: "Can we catch the raiders?", silviaMsg: "Can we catch them, Hermes? They have a day’s start.",
            reply: (W) => clean([
              "A heavy prize slows even villains. If they stop to quarrel over it, we gain an hour.",
              W.bridge() === 'trail' ? "And somewhere out there four men are still hunting the rest of my blue cloak. Let them."
                : W.bridge() === 'hide' ? "Since the bridge I have walked behind my own hunters, and they have never once looked back."
                : W.bridge() === 'cross' ? "Since the bridge I have never stopped listening for the ones on my tracks. Let us hurry."
                : null
            ]) },
          { text: "What will the Speaker want?", silviaMsg: "What will the Mirror Speaker want from us?",
            reply: ["Nobody knows. She never shows herself, only her reflection.", "Aurelia says she asks nothing and sees everything. I find that worse."] }
        ] },
        "Aurelia found a letter in the cedar chest, written by an Oracle to the Mirror Speaker, and never sent. It is written backwards.",
        "A pigeon of the Order has just landed with eight new pages for you. The Servant stays on guard, and packed us bread, dates and a lamp.",
        "Open the page “The Unsent Letter”, Silvia, and find a mirror. Then tell me when you are ready to walk."
      ]);
    },
    choices: [
      {
        text: "I have the pages. Let’s go to the third tower.",
        silviaMsg: "I have the pages and a mirror, Hermes. The page “The Unsent Letter” is open. Let’s go.",
        hermesReply: (W) => clean([
          W.ask(33, 'i', 0) === 1 ? "Good. If we are to catch them, we do not waste the cool of the morning."
            : "Good. We do not waste the cool of the morning.",
          "Eighteen hours to the gate of Tower III, if the plateau is kind. Aurelia is already ten paces ahead; she says I have grown slow. She is right.",
          "Keep the pages within reach, Silvia. I have a feeling this tower will want you before it wants me."
        ])
      },
      {
        text: "How is Aurelia this morning?",
        silviaMsg: "How is Aurelia this morning? Strong enough for a long road?",
        hermesReply: (W) => clean([
          "Better than I deserve. She hums when she walks, and stops to draw things: a lizard, a cloud, the back of my head.",
          W.flag('blessing') ? "At the well she asked if we used to argue. I said yes, about the stars. She asked about the red cord on my wrist, too, and smiled at the answer."
            : "At the well she asked if we used to argue. I said yes, about the stars. She laughed and said she was probably right. She was.",
          { ask: [
            { text: "Does she remember you?", silviaMsg: "Does she remember you, Hermes? Really?",
              reply: ["In pieces: cedar smoke, a tune, the sound of my voice. She is still missing the bridge.", "I do not push. Memories come back faster when nobody chases them."] },
            { text: "Look after her, Hermes.", silviaMsg: "Look after her, Hermes. And yourself.",
              reply: ["I will. Though it is she who looks after me: the desert kept her better than the years kept me.", "I am the one who will need the walking stick."] }
          ] },
          "Then, very quietly, she asked if I had missed her. I said, for fifty-five years. She took my arm, and she has not let go."
        ])
      },
      {
        text: "What does the letter say?",
        silviaMsg: "What does the letter say? Have you read it?",
        hermesReply: [
          "Aurelia read it to me in the lid of my compass, and then she was quiet for a long time.",
          "The Oracle asks forgiveness. Together they broke the mirror of Tower III into nine pieces, so no one could turn the Astrolabe alone.",
          "And it warns about the Ashes: older than the Order, it says. Read it in the mirror, and tell me what you make of the last line."
        ]
      }
    ]
  };

  S[34] = {
    hermesFinal: (W) => {
      const c = W.choice(33);
      return clean([
        c === 1 ? "East, then, with Aurelia humming a tune without words: eighteen hours, and a short sleep at noon in the raiders’ last camp."
          : c === 2 ? "East, then, and no more delays: eighteen hours, with a short sleep at noon in the shade of the raiders’ last camp."
          : "East, then, at Aurelia’s pace: eighteen hours, with a short sleep at noon in the shade of the raiders’ last camp.",
        "The charts draw the gate as a wall of masks. The letter’s last line: ‘Only the one who sees what is not equal will find it.’",
        "Keep the page “The Gate of a Thousand Masks” close, Silvia. I will call when the wall comes in sight."
      ]);
    }
  };

  // =========================================================================================
  // 35 · Station 20 debrief: inside the gate, the Mirror Speaker's reflection, Fragment I and a note sealed with ash
  // =========================================================================================
  S[35] = {
    hermesInitial: (W) => {
      const road = W.road();
      const praise = W.flag('lieCaught') ? "You caught the Servant in a barefaced lie at Tower II. Six liars in porcelain never stood a chance with you."
        : road === 'bold' ? "You marched me straight up to the Servant at Tower II without blinking. Nerve like that cracks iron faster than keys."
        : road === 'observer' ? "You read the Servant’s face before I even cleared my throat. Twelve masks could not hide a crease from those eyes."
        : "You had me bow at Tower II when pride wanted to knock. Patience sees the hairline crack that haste walks right past.";
      return [
        "SILVER, Silvia. One word, and the whole wall of masks shivered and parted like a theatre curtain.",
        praise,
        "Inside: a corridor of tall mirrors, candlelit and silent. And in every pane beside me walks a woman in a grey silk gown. When I spin round, the stone behind me is empty. She signs in the glass with a single straight horizontal line.",
        { ask: [
          { text: "Bow to the woman in grey.", silviaMsg: "Bow to the Mirror Speaker, Hermes. Low and proper. We are standing in her house.",
            reply: ["I swept my hat off and bowed to the glass. In the silver, she inclined her head — a half-beat too slow, as if she were testing whether I meant it.", "When I straightened up, the corridor held only my own startled old face."] },
          { text: "Does she speak at all?", silviaMsg: "Does the woman in grey say a single word?",
            reply: ["Not a syllable. She simply tilts her chin, with the exact patience of someone holding all nine cards.", "Aurelia used to look at me that way over my crooked star tables in 1970. I knew better than to argue then, too."] },
          { text: "Did she lead you to the prize?", silviaMsg: "Did the Mirror Speaker lead you straight to the niche?",
            reply: ["She turned on her heel — inside the glass only — and glided from mirror to mirror while we hurried behind.", "Following a reflection down an empty hall feels like chasing a memory that already knows how it ends."] }
        ] },
        "All three unfinished masks now wear their mirrored halves. Behind the last swinging pane lay Fragment I on crimson velvet — cold silver glass holding a crescent moon that belongs to no sky I have mapped.",
        "And pinned right through the velvet beside it, smelling sharply of cedar smoke, was a note sealed in grey ash. A circle, cut cleanly in two by a stroke.",
        "Fragment I in my left hand, an impossible note in my right. Talk to me, navigator: what do you look at first?"
      ];
    },
    choices: [
      {
        text: "Read that ash-sealed note aloud. Every word.",
        silviaMsg: "Forget the velvet for ten seconds, Hermes. Read me every single word on that note.",
        hermesReply: [
          "Three words, written in a crisp, slanted ink: ‘Let her through.’ Nothing else before the ash seal.",
          "Her, Silvia. Not us. Aurelia went still beside me: she says the Ashes’ leader has never left signed orders in a sanctuary in her memory.",
          { ask: [
            { text: "Wait — could this be a trap?", silviaMsg: "Could he be herding us straight into something, Hermes?",
              reply: ["Maybe. Polite ink often has teeth behind it. Yet a snare shuts behind you — this man keeps leaving the latches unhooked and wiping the dust off for your boots."] },
            { text: "Don’t burn it. Compare the ink.", silviaMsg: "Keep every scrap of that paper safe. One day we’ll match that handwriting.",
              reply: ["Already folded inside my breast pocket, next to my compass. An old surveyor never throws away a clean sample of ink."] },
            { text: "Inspect the ash seal closely.", silviaMsg: "Look hard at the wax, Hermes. What did he press into it?",
              reply: ["Cold wood-ash kneaded straight into dark beeswax. A little grey smear came off on my thumb and refuses to rub out.", "Not random campfire soot. Deliberate, tidy, patient. Whoever pressed this knows your name better than I do."] }
          ] },
          "He wrote an order to his own fanatics on your behalf, Silvia. Nobody goes to that trouble for a stranger. He is either watching every turn we take — or waiting for you to catch up."
        ]
      },
      {
        text: "Wait: how real is the Mirror Speaker?",
        silviaMsg: "Wait a moment, Hermes — the Mirror Speaker… is she flesh and blood hidden behind the glass, or something else?",
        hermesReply: [
          "Real enough to keep her mirrors spotless in an abandoned tower, which already puts her ahead of my housekeeping.",
          "Aurelia whispers that a true Mirror Speaker never crosses the frame: she lives on the silver side of the threshold and lends her eyes only to those who arrive without malice.",
          "Hold your breath — she just drew another straight line in the frost of the pane beside my shoulder. I swear she can read your side of this wire."
        ]
      },
      {
        text: "Pocket Fragment I. One down, eight left.",
        silviaMsg: "Wrap Fragment I in wool and keep it safe, Hermes. We’re officially on the board — one down, eight left.",
        hermesReply: (W) => [
          "Tucked inside my warmest scarf against my chest, and even through two layers of wool it feels cold as alpine meltwater.",
          "When lamplight catches the back of the glass, that crescent moon gleams as if lit from inside.",
          W.chose(33, 2)
            ? "Just as the unsent letter warned: nine pieces scattered room by room so no single thief could ever force the Astrolabe. Eight doors left between us and the WHERE."
            : "Aurelia says the Order shattered the mirror into nine shards on purpose so no lone hand could ever bend the Astrolabe. Eight more shards waiting in the dark ahead."
        ]
      }
    ]
  };

  S[36] = {
    hermesFinal: (W) => {
      const c = W.choice(35);
      const bowed = W.ask(35, 'i', 0) === 0;
      return clean([
        c === 1 ? "We set camp behind the gate in the old dressing rooms. Before I blew out the lamp, the grey silk gown drew her straight line once more in the mirror, like a signature."
          : c === 2 ? "We rest behind the gate on velvet costume trunks, Fragment I tucked under my coat collar. Aurelia claims a cold pillow keeps a cartographer honest."
          : bowed ? "We spread our coats behind the gate. Aurelia crowned me with a tarnished paper star she found in a hatbox; I bowed back to an empty glass just in case."
          : "We rest in the old dressing rooms behind the masks. Aurelia found a tarnished paper star in a wardrobe and pinned it straight to my collar.",
        c === 0 ? "Yet sleep is not coming easily tonight. That slanted ink keeps turning in my head: why order hardened raiders to stand aside for you?"
          : "That ash-sealed note still rests warm against my ribs, humming with a question neither of us wants to say aloud.",
        "Look closer at the brass latch at the far end of the corridor before we turn the lamp down, Silvia: somebody oiled its hinges today. Fresh oil, and a faint ring of warm wax on the floor below.",
        "Fragment I shines in Path III on your mirror map. When the candles finish burning down, whatever waited behind that freshly oiled latch will open."
      ]);
    }
  };

  // =========================================================================================
  // 37 · Station 21: the candles burn down and the Mirror Speaker opens a door onto a stair
  // =========================================================================================
  S[37] = {
    hermesInitial: (W) => {
      const c = W.choice(35);
      return [
        "Silvia, wake up. Every candle in the dressing rooms just died at once. No wind. Not a breath.",
        c === 0 ? "I barely slept. Every time I shut my eyes I saw that slanted hand: ‘Let her through.’"
          : c === 1 ? "I barely slept. All night the grey gown stood in the far mirror, still as a portrait."
          : c === 2 ? "I barely slept. Fragment I lay by my ear like a pocket watch made of ice."
          : "I barely slept, which at eighty-two is less insomnia than stubbornness.",
        "Then the Mirror Speaker drew one straight line in the glass by the oiled latch. The hidden door swung open onto a black stone stair.",
        { ask: [
          { text: "Is she still watching you?", silviaMsg: "Is the grey gown still in the glass, Hermes?",
            reply: ["Gone the instant the latch gave. Only my own wild hair in the silver now.", "And cold air rising from below. It smells like rain on rooftops."] },
          { text: "Hold on — wait for my eyes!", silviaMsg: "Wait for me, old man! Page out first, then the stairs. Don’t break a hip.",
            reply: ["My hips thank you. Aurelia thinks I spend too long admiring my boots.", "Quickly, though. She is already three steps down."] },
          { text: "Any surprises waiting below?", silviaMsg: "Tell me straight: anything lurking down that stair?",
            reply: ["No monsters. Wet stone, thirty-one steps, and the feeling that someone knows we are coming."] }
        ] },
        "Aurelia is already counting the steps into the dark, as if she grew up in this tower.",
        "Pull out “The Camera Obscura”, Silvia. Aurelia says it is the city outside Tower III as it stood yesterday. Upside down.",
        "Keep it in front of you. Down there, the dark does all the talking."
      ];
    },
    choices: [
      {
        text: "“The Camera Obscura” is open. Descend.",
        silviaMsg: "Page in hand, upside down and ready. Down you go, Hermes. Don’t trip.",
        hermesReply: [
          "Descending. Thirty-one slick steps, Aurelia whispers. The air gets colder with every turn.",
          "I have the lantern, Silvia. You have the eyes. Stay in my ear."
        ]
      },
      {
        text: "Wait — why draw a whole city upside down?",
        silviaMsg: "Why would the Order draw a whole city upside down on “The Camera Obscura”?",
        onPick: (W) => W.hint('s21-city', 1),
        hermesReply: [
          "Aurelia gave me her crooked smile, the one that means she knows the trick. She won’t spoil it for you.",
          "One whisper, though: your page is yesterday’s city in ink. The wall below will show today’s city, live, in light.",
          "More has changed since yesterday than your page admits. Find it all, then the one fire nobody meant to hide. Notes in Ask Hermes."
        ]
      },
      {
        text: "Watch your footing — take Aurelia’s hand.",
        silviaMsg: "No heroics in the dark, Hermes. Hold Aurelia’s hand on that broken stair.",
        hermesReply: [
          "No rail at all. She came back up three steps, took my fingers, and would not let go.",
          "At the fourth step she stepped wide over a crack in the marble. She never looked down.",
          "She has walked this stair before, Silvia. Long before I knew this tower existed. Neither of us said it."
        ]
      }
    ]
  };

  S[38] = {
    hermesFinal: (W) => {
      const c = W.choice(37);
      return clean([
        "Bottom of the stair. Pitch dark, except a pinhole in the stone shutter, no wider than a button. Grey daylight bleeds onto an empty wall.",
        c === 1 ? "Aurelia has clamped her palm over my lantern. She is grinning in the dark, waiting for you to see the trick."
          : c === 2 ? "She squeezed my fingers once, then shut the lantern so my eyes can learn the room."
          : "Aurelia just shut the lantern. Everything vanishes, except the wall across from the pinhole.",
        "Open Path III on your Quest Map, Silvia. Focus the sky on that wall, and find the rooftop that shouldn’t be smoking."
      ]);
    }
  };

  // =========================================================================================
  // 39 · Station 21 debrief: the narrow house, the warm ashes and Fragment II
  // =========================================================================================
  S[39] = {
    hermesInitial: (W) => {
      const c = W.choice(37);
      return clean([
        "Fragment II is ours, Silvia! It lay on a warm hearth, wrapped in an ashy cloth, and I am soot to the elbows.",
        "You saw what we missed: two chimneys smoked yesterday, three today, and one door bore the Ashes’ sign. The narrow house behind the market.",
        { ask: [
          { text: "Hold on — soot up to your elbows?", silviaMsg: "Elbows deep in chimney ash? Are you hurt, Hermes?",
            reply: ["Only my dignity and my best shirt. I went into that hearth like a terrier after a truffle.", "Aurelia laughed so hard she dropped her pencil twice."] },
          { text: "What picture is inside Fragment II?", silviaMsg: "Hold Fragment II up to the light. What picture is trapped in the glass?",
            reply: ["Warm, unlike the first. Inside the silver edge: a tiny dark window, and one candle burning behind it."] },
          { text: "Honestly, soot suits you.", silviaMsg: "Aurelia is right, old man. Soot suits you better than pompous robes.",
            reply: ["You should see her sketchbook. She has drawn me with soot stripes down my nose.", "I have decided I look rather dashing."] }
        ] },
        "Every wall inside bears the Ashes’ split circle, freshly scratched. Nothing smashed. The embers left warm, on purpose.",
        c === 1 ? "Now it makes sense: an upside-down watchpost, so someone hidden under the theatre could spy on every roof above." : null,
        "Aurelia stared up at that chimney. ‘Thieves on the run put out every spark. A fire by day is lit for someone’s eyes.’",
        "First the gate held open. Now a chimney lit for you to find. Tell me I’m imagining this, Silvia."
      ]);
    },
    choices: [
      {
        text: "What else did they leave in that house?",
        silviaMsg: "Search every corner, Hermes. If they staged a clue, what did they carry out?",
        hermesReply: [
          "One stool. A burnt broom. And one pine floorboard lifted neatly on one side. Not a splinter.",
          "Under it, a velvet hollow shaped like an eight-sided box. It still smells of cedar oil and alpine brass.",
          "Burglars smash and scatter. Whoever stood here dusted the sill behind them and left the kettle warm."
        ]
      },
      {
        text: "Put both shards side by side — see what happens.",
        silviaMsg: "Put Fragment II beside Fragment I in your scarf, Hermes. Tell me if anything happens.",
        hermesReply: [
          "I wrapped them apart in wool first. That lasted three seconds.",
          "The moment their edges touched, both began to hum. One clear note, like a wet finger round a wine glass.",
          "Apart: silence. Together: a bell in my pocket. Aurelia says it’s old silver and cold air. She didn’t meet my eye."
        ]
      },
      {
        text: "Follow their bootprints — where did they run?",
        silviaMsg: "Check the cellar dust, Hermes. Where did their tracks go after they lit that fire?",
        hermesReply: [
          "Back underground, under the theatre walls, to a narrow stair going down.",
          "Put an ear to the lintel and your hair stands up. Far below, a soft tide of whispers washes over curved stone.",
          { ask: [
            { text: "Go down now, while it’s hot!", silviaMsg: "Don’t let them get away, Hermes! Down those stairs right now!",
              reply: ["Fifty years ago I’d be halfway down already, without a lantern.", "Give my eighty-two-year-old knees till first light, Silvia. A room that turns whispers into weapons wants a rested mind."] },
            { text: "Lock the door and rest first.", silviaMsg: "Bolt the cellar hatch and sleep first, Hermes. Whispers keep till dawn.",
              reply: ["Music to my knees. Aurelia has already spread her coat by the warm bricks, like a cat claiming the best spot.", "Watch the wire while we sleep."] }
          ] }
        ]
      }
    ]
  };

  S[40] = {
    hermesFinal: (W) => {
      const c = W.choice(39);
      return clean([
        "We’re down for the night in the warm cellar. Aurelia is sketching the upside-down city upside down. Just to prove she can.",
        c === 0 ? "I can’t stop thinking of that clean velvet hollow. Something heavy left ahead of us, and left its shape behind."
          : c === 1 ? "Both shards hum softly against my ribs. I gave up shushing them ten minutes ago."
          : c === 2 ? "Every twenty seconds, a faint tide of whispers climbs the stair under our boots."
          : null,
        "Fragment II glows in the broken mirror on Path III: a candle in a window. When the hearth burns low, that stair opens.",
        "Wait. Below us, someone is testing five bronze bells, one note at a time. At the fifth, a voice: ‘Tomorrow she hears it.’"
      ]);
    }
  };

  // =========================================================================================
  // 41 · Station 22: the hearth goes out and the second stair leads down to the whispers
  // =========================================================================================
  S[41] = {
    hermesInitial: (W) => [
      "Silvia, the hearth just went cold. And down that stair, the murmuring never stopped all night.",
      "Then the woman in grey appeared in the cellar pane. One straight line across the latch, and the iron bolt slid free.",
      W.chose(39, 2)
        ? "Just as you guessed from their boots: every track leads down toward those whispers."
        : "Fresh boot dust stops at the top of the stair. Below, two low voices keep murmuring.",
      { ask: [
        { text: "Can you catch a single word yet?", silviaMsg: "Press your ear close, Hermes. Can you make out what they’re saying?",
          reply: ["No words yet. Just voices swelling across an arched vault, clear one moment, gone the next.", "Two people at a brazier, Aurelia whispers. Maybe three."] },
        { text: "How are the famous knees holding up?", silviaMsg: "Be honest, cartographer. How are the knees this morning?",
          reply: ["Two dry chestnuts rattling in a velvet pouch. I shall go down with great dignity and complain at every step."] },
        { text: "Promise you’ll pull back if spotted.", silviaMsg: "If anything moves down there, Hermes, you come straight back up. Promise me.",
          reply: ["Scout’s honour. Though Aurelia is already unlacing her boots so the stairs can’t tell tales. Retreat may be awkward."] }
      ] },
      "Aurelia says the Order built that chamber for whispered confessions. It betrayed anyone who whispered in the wrong spot.",
      "Open “The Whispering Gallery”, Silvia. An egg-shaped stone room, its pins pulled long ago, and one hidden bronze rose that hears every secret.",
      "No lantern past the door. Down there, ears beat eyes."
    ],
    choices: [
      {
        text: "“The Whispering Gallery” is open. Take off your boots.",
        silviaMsg: "Page in front of me. Boots off, both of you, and creep down slow.",
        hermesReply: [
          "Boots under my arm, like a schoolboy sneaking past the headmaster.",
          "The stone is river ice through wool socks. Keep talking soft, Silvia. I’ll borrow your nerve till we’re through that door."
        ]
      },
      {
        text: "And the bronze rose on the floor?",
        silviaMsg: "Hold on, Hermes. There’s a bronze rose drawn on “The Whispering Gallery”. Where does it sit?",
        onPick: (W) => W.hint('s22-focus', 1),
        hermesReply: [
          "Aurelia caught my sleeve. The Order set a brass rose in the floor at the true western focus: the spot that hears everything.",
          "In the dark, my socks could walk right over it. You have the scale bar and Kepler’s garden note on your page.",
          "Read the ellipse from your end and walk me onto that rose. My field notes wait in Ask Hermes."
        ]
      },
      {
        text: "Don’t breathe aloud down there.",
        silviaMsg: "If you can hear them, Hermes, that curved wall can carry your breath back to them.",
        hermesReply: [
          "Only from the true twin pin, Aurelia promises. Everywhere else, the stone swallows sound.",
          "Which means whoever whispers at that brazier is standing on the eastern focus… waiting for someone to step onto the western one.",
          "Not one syllable aloud from me down there. Every word stays between you and this wire."
        ]
      }
    ]
  };

  S[42] = {
    hermesFinal: (W) => {
      const c = W.choice(41);
      return clean([
        "Bottom of the stair. A huge oval vault, not one square corner. Smooth columns stand round the dark like blind sentries.",
        c === 0 ? "Socks silent on polished stone. Not even the columns know we’re here."
          : c === 1 ? "The marble is worn slick by centuries of listeners. Somewhere in this dark waits one small brass rose."
          : c === 2 ? "Holding my breath by the archway. Whispering only to your screen."
          : W.ask(41, 'i', 0) === 0 ? "Two low voices still drift across the vault from the eastern dark, round a red glow of coals."
          : null,
        "Across the far curve, a brazier glows. Two hooded figures bend over five small bronze bells.",
        "Open Path III on your Quest Map, Silvia. Guide my feet through the dark."
      ]);
    }
  };

  // =========================================================================================
  // 43 · Station 22 debrief: the words of the Ashes, the mirrored tune, Fragment III and Aurelia's three words
  // =========================================================================================
  S[43] = {
    hermesInitial: (W) => [
      "Three shards in my scarf now, Silvia. The moment Fragment III touched the others, all three sang the niche’s mirrored chord.",
      W.chose(41, 1)
        ? "You found that bronze rose in pitch black. My heel touched brass, and every secret across the vault poured into my ear."
        : "Your voice walked me barefoot onto the true focus. One step more and I’d have heard their pulses.",
      "Across the vault, the Ashes struck the five bells in order, note for note. The niche did not move an inch.",
      { ask: [
        { text: "Did you see who held the mallet?", silviaMsg: "Look across the brazier, Hermes. Who stood with them?",
          reply: ["Two hooded men over the coals. And a taller one, leaning on a column, arms folded.", "He tilted his head once toward the bells. That was all. He never touched a mallet himself."] },
        { text: "Did they spot you on the western pin?", silviaMsg: "Tell me they didn’t see you standing there in the dark!",
          reply: ["An ellipse carries sound, never light. Still, my heart pounded so hard I feared the focus would echo it back."] },
        { text: "Were they at least in tune?", silviaMsg: "At least tell me the raiders played the bells halfway decently?",
          reply: ["Exact and soulless. Like reading a love poem off an invoice. Aurelia wrinkled her nose twice."] }
      ] },
      "As they slipped out the service door, the tall one spoke: ‘Leave it. She will come.’ Not they. Not he. You.",
      "Then you played the bells backwards, last to first. Non sonus, sed reflexio. A seam clicked open in bare marble.",
      "Inside: Fragment III, and words scratched in the plaster in Aurelia’s own hand, years ago. ‘Listen, and answer.’ My head is spinning, Silvia."
    ],
    choices: [
      {
        text: "Why does their leader keep saying ‘she’?",
        silviaMsg: "First ‘Let her through’, now ‘She will come.’ Why is he building this whole trail for me?",
        hermesReply: [
          "He held the masks open, then lit a chimney only your page would catch. Tonight he stopped his men forcing the lock.",
          "He wants you to hear the reflection first. Robbers burn bridges behind them; this one sweeps the steps ahead of you.",
          "And he knows every rule of an Order you only joined in September."
        ]
      },
      {
        text: "What does ‘Listen, and answer’ mean to Aurelia?",
        silviaMsg: "Ask Aurelia about the words scratched in the niche: ‘Listen, and answer.’",
        hermesReply: [
          "She touched her old scratches. ‘An echo here was never a trick. It’s a conversation, waiting for someone to answer backwards.’",
          "The raiders played every note forward and faced a shut wall. You listened, held it whole, and sent it back mirrored.",
          "Half the secret of this place isn’t cleverness, Silvia. It’s listening long enough to hear what came before."
        ]
      },
      {
        text: "Wait — what did Aurelia whisper across the dark?",
        silviaMsg: "Don’t change the subject, Hermes. Before the bells, Aurelia whispered toward the east wall. What did she say?",
        hermesReply: [
          "She won’t say. Three soft syllables crossed the dark. For a heartbeat I hoped it was the name I dropped in 1971.",
          "But her fingers knew every column in the dark. She left Tower I in 1971. Why does she know Tower III by heart?",
          "Wait. She is writing something for your Chronicles right now, and sealing it in red wax."
        ]
      }
    ]
  };

  S[44] = {
    hermesFinal: (W) => {
      const c = W.choice(43);
      return clean([
        "We’ve rolled our coats by the west pin. The gallery is still at last, only water dripping slowly off dark columns.",
        c === 0 ? "‘Leave it. She will come.’ Calm, low, almost amused. Whoever leads them has watched our road since the gate."
          : c === 1 ? "‘Listen, and answer.’ Aurelia fell asleep repeating it like a lullaby, one hand under her cheek."
          : c === 2 ? "Her first sealed letter just reached your Chronicles. March 1970, when my desk lamp still burned. Open it when you dare."
          : W.ask(43, 'i', 0) === 2 ? "I still smile at Aurelia wincing as those masked men struck the bells so stiffly."
          : null,
        "Fragment III shines in Path III on your mirror map: a stone arch, the edge of a balcony.",
        "Hush! A hidden latch behind the niche sprang open by itself. And overhead, a dozen brass clocks woke at once, ticking out of time."
      ]);
    }
  };
})();
