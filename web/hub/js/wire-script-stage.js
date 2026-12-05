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
        "Silvia — wake up. Every candle in the dressing rooms just guttered and died in the exact same heartbeat, without a single breath of wind.",
        c === 0 ? "I barely slept an hour. Every time I shut my eyes I saw that slanted hand: ‘Let her through.’"
          : c === 1 ? "I barely slept. Whenever I turned over, the grey gown stood waiting in the far mirror, motionless as an oil portrait."
          : c === 2 ? "I barely slept. Fragment I sat beside my ear like a pocket watch made of ice."
          : "I barely slept, which at eighty-two feels less like insomnia and more like stubbornness.",
        "Then, in the dark glass beside that freshly oiled latch, the Mirror Speaker appeared, drew one clean horizontal stroke — and the hidden door swung inward onto a black stone stair.",
        { ask: [
          { text: "Is she still watching you?", silviaMsg: "Is the grey gown still in the glass, Hermes?",
            reply: ["Vanished the instant the latch gave. Nothing left in the silver except my own tousled hair and a staircase dropping out of sight.", "Wait — a whisper of cold air is rising up from below. Smells like rain on rooftops."] },
          { text: "Hold on — wait for my eyes!", silviaMsg: "Hold your horses, old man! Wait till I pull the page out before you break a hip on dark stairs.",
            reply: ["My hips thank you, Silvia, even if Aurelia clearly thinks I take too long to admire my boots.", "Hurry and open it — she is already three steps down."] },
          { text: "Any surprises waiting below?", silviaMsg: "Tell me straight: anything lurking down that staircase?",
            reply: ["No monsters, unless you count wet stone, thirty-one treacherous steps, and the distinct feeling someone knows we are coming."] }
        ] },
        "Aurelia is already counting her steps into the dark like she grew up in this tower.",
        "Pull out “The Camera Obscura”, Silvia. Aurelia swears it is no ordinary map — it is the whole city outside Tower III as it stood yesterday, flipped cleanly upside down.",
        "Keep it right in front of you. Down there, darkness does all the talking unless you read it sharp."
      ];
    },
    choices: [
      {
        text: "“The Camera Obscura” is open. Descend.",
        silviaMsg: "Page in hand — upside down and ready. Down you go, Hermes. Don’t trip.",
        hermesReply: [
          "Descending. Thirty-one slick steps, Aurelia whispers, and the air gets sharper with every turn.",
          "My lantern paints the stairwell brass and ink. Stay right here in my ear, Silvia — I have the lantern, you have the eyes."
        ]
      },
      {
        text: "Wait — why draw an entire city upside down?",
        silviaMsg: "Hold on — why on earth would the Order draw an entire city upside down on “The Camera Obscura”?",
        onPick: (W) => W.hint('s21-city', 1),
        hermesReply: [
          "Aurelia turned the lantern low and gave me that crooked, conspiratorial smile — the one she wears when she already knows the trick.",
          "She tapped her lips and pointed straight ahead: she refuses to spoil your own moment of recognition.",
          "Only this whisper, Silvia: your page froze yesterday’s city in ink, while the wall below throws today’s city live in light. Four things changed since yesterday — find the one fire nobody meant to hide. My notes wait in Ask Hermes."
        ]
      },
      {
        text: "Watch your footing — take Aurelia’s hand.",
        silviaMsg: "No heroics in the dark, Hermes. Hold Aurelia’s hand on that broken stair.",
        hermesReply: [
          "There wasn’t even a rail — she doubled back up three steps, slipped her fingers through mine, and wouldn’t hear of letting go.",
          "At the fourth step she didn’t even glance down before stepping wide over a hairline split in the marble.",
          "She walked this hidden stair before I ever knew this tower existed, Silvia. Neither of us broke the silence to say it."
        ]
      }
    ]
  };

  S[38] = {
    hermesFinal: (W) => {
      const c = W.choice(37);
      return clean([
        "Bottom of the stair. Pitch dark — except for a pinhole in the stone shutter, no wider than a brass button, bleeding faint grey daylight across an empty wall.",
        c === 1 ? "Aurelia just clamped her warm palm right over my lantern glass, grinning in the dark while she waits for you to catch the trick."
          : c === 2 ? "She squeezed my fingers once, then snuffed the lantern shutter so my eyes learn the room."
          : "Aurelia just shut the lantern slide. Everything disappears — except the wall opposite that pinhole.",
        "Open Path III on your Quest Map now, Silvia. Focus the sky on that wall and tell me which rooftop shouldn’t be smoking."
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
        "Got it, Silvia — Fragment II is ours, and my cuffs are pure charcoal black up to the elbows.",
        "You spotted what neither of us caught at first glance: two chimneys smoked yesterday, three today. Down in that narrow house behind the market, tucked inside an ash-wrapped cloth on the warm hearth, lay the second shard.",
        { ask: [
          { text: "Hold on — soot up to your elbows?", silviaMsg: "Elbows deep in chimney ash? Are you hurt, Hermes?",
            reply: ["Only my dignity and my best shirt. I plunged straight into the hearth like a terrier after a truffle.", "Aurelia laughed so hard she dropped her charcoal pencil twice."] },
          { text: "What glimpse is inside Fragment II?", silviaMsg: "Hold Fragment II up to the streetlamp — what picture is trapped in the glass?",
            reply: ["Warm to the touch, unlike the first. Inside its silvered edge glows a tiny dark windowpane with one solitary candle burning behind it."] },
          { text: "Honestly, soot suits you.", silviaMsg: "Aurelia is right, old man. Chimney soot suits you better than pompous robes.",
            reply: ["Wait until you see her sketchbook — she just immortalised me with soot stripes down my nose.", "Surprisingly, I have decided I look rather dashing."] }
        ] },
        "Every plaster wall inside that narrow house bears the Ashes’ bisected circle, scratched fresh. Yet the floorboards weren’t pried in panic; someone left the kettle embers warm on purpose.",
        c === 1 ? "Everything snaps into place now: an upside-down watchpost built so someone hidden under the theatre could spy on every street roof above." : null,
        "Aurelia stood out in the cobbles staring up at that third smoking chimney for a full minute without blinking. ‘Thieves hiding from pursuit douse every spark,’ she murmured. ‘You only stoke a daytime fire when you want a certain pair of eyes to spot it.’",
        "First the gate held open. Now a beacon chimney lit for you to solve. Tell me I am not imagining this, Silvia."
      ]);
    },
    choices: [
      {
        text: "Wait — what else did they leave inside that house?",
        silviaMsg: "Search every corner of that narrow house, Hermes. If they staged a clue, what did they carry out?",
        hermesReply: [
          "One stool, a burnt broom, and a single loose pine floorboard lifted neatly on one side — zero splintered wood.",
          "Underneath lay a velvet-lined hollow shaped like an octagonal box, still smelling faintly of cedar oil and alpine brass.",
          "Burglars smash locks and scatter dirt. Whoever stood in this room dusted the sill behind them and left the kettle warm."
        ]
      },
      {
        text: "Put both shards side by side — see what happens.",
        silviaMsg: "Put Fragment II right beside Fragment I in your scarf, Hermes. Tell me if anything happens.",
        hermesReply: [
          "Wrapped each in separate wool first, which lasted precisely three seconds before curiosity won.",
          "The instant their bevelled edges kissed, Silvia, both shards began to hum — one clear, resonant note, like a wet fingertip circling crystal stemware.",
          "Pull them apart: dead silence. Touch them together: a pure bell note in my pocket. Aurelia swears it’s just old silver tuning to cold air — and didn’t meet my eye when she said it."
        ]
      },
      {
        text: "Follow their bootprints — where did they run?",
        silviaMsg: "Check the cellar dust, Hermes. Where did their tracks lead after they banked that fire?",
        hermesReply: [
          "Straight back underground, under the theatre walls, toward a narrow descending staircase.",
          "Press an ear to the lintel and your hair stands up — miles down in the dark, a soft tide of whispers is washing back and forth across curved stone.",
          { ask: [
            { text: "Go down right now while the scent is hot!", silviaMsg: "Don’t let them get cold, Hermes! Down those stairs right now!",
              reply: ["Oh, if you had caught me fifty years ago I’d already be halfway down without a lantern.", "Give my eighty-two-year-old knees till first light, Silvia. A gallery that turns whispers into weapons deserves a rested mind."] },
            { text: "Lock the door and rest first.", silviaMsg: "Bolt the cellar hatch and sleep first, Hermes. Whispers keep until dawn.",
              reply: ["Music to my knees, Silvia. Aurelia already unrolled her coat by the warm hearth bricks like a cat claiming the best spot.", "Watch the wire while we shut our eyes."] }
          ] }
        ]
      }
    ]
  };

  S[40] = {
    hermesFinal: (W) => {
      const c = W.choice(39);
      return clean([
        "We set down in the narrow house’s warm cellar. Aurelia has been sketching the whole upside-down city upside down in her margin — just to prove she can.",
        c === 0 ? "My mind won’t let go of that dust-free velvet hollow beneath the floorboard. Something heavy rode out of here ahead of us — and left its silhouette behind."
          : c === 1 ? "Both mirror shards sit humming softly against my ribs. I stopped shushing them ten minutes ago."
          : c === 2 ? "Every twenty seconds, a faint tide of whispers climbs straight up the stone stairwell under our boots."
          : null,
        "Hold on — I just leaned close to the cellar stair to turn the bolt. Down in the black below us, someone is gently testing five bronze bells, one note at a time… Wait. They stopped on the fifth ring, and a voice in the dark murmured: ‘Tomorrow she hears it.’",
        "Fragment II sits in the broken mirror on Path III — that lit candle window glowing softly. When the cellar hearth burns low, that stair opens."
      ]);
    }
  };

  // =========================================================================================
  // 41 · Station 22: the hearth goes out and the second stair leads down to the whispers
  // =========================================================================================
  S[41] = {
    hermesInitial: (W) => [
      "Silvia — the hearth embers just popped cold black, and down that stone stair the murmuring never stopped once all night.",
      "Before I even reached for the lantern, the woman in grey stood framed in the dark cellar pane, drew her straight line right across the latch, and the iron bolt slid free.",
      W.chose(39, 2)
        ? "Just as you suspected when we tracked their boots: every mark points straight down toward those whispers."
        : "Fresh boot dust stops right at the top lip of that stair — and two low voices keep murmuring somewhere below.",
      { ask: [
        { text: "Can you catch a single word yet?", silviaMsg: "Press your ear close, Hermes — can you make out what they’re saying?",
          reply: ["No clear syllables yet — just a warm swell of voices crossing an arched vault, clear one instant and gone the next.", "At least two people over a brazier, Aurelia whispers. Maybe three."] },
        { text: "How are the famous knees holding up?", silviaMsg: "Be honest, cartographer — how are the knees this morning?",
          reply: ["Like two dry chestnuts rattling in a velvet pouch. I shall descend with immense dignity and complain at every single step."] },
        { text: "Promise you’ll pull back if you’re spotted.", silviaMsg: "If anything shifts down there, Hermes, retreat up the stairs at once. Promise me.",
          reply: ["Scout’s honour — though Aurelia is already unlacing her boots so the stairs can’t tell tales, which makes retreat awkward."] }
      ] },
      "Aurelia swears this lower chamber was engineered by the Order for hushed confessions — and promptly betrayed anyone clumsy enough to whisper out of place.",
      "Open “The Whispering Gallery”, Silvia: an egg-shaped stone room, pins pulled from the floor long ago, and one hidden bronze rose built to catch every secret spoken across the dark.",
      "I will carry no lantern beyond the threshold. Down there, ears beat eyes."
    ],
    choices: [
      {
        text: "“The Whispering Gallery” is open. Take off your boots.",
        silviaMsg: "Page in front of me. Boots off, both of you, and creep down slow.",
        hermesReply: [
          "Boots tucked under my arm like a schoolboy sneaking past the headmaster.",
          "Stone feels like river ice through wool socks. Keep talking soft through the wire, Silvia — I’ll borrow your steadiness until we clear that door."
        ]
      },
      {
        text: "Wait — what is the bronze rose on the floor?",
        silviaMsg: "Hold on, Hermes — there’s a bronze rose drawn on “The Whispering Gallery”. Where does it sit?",
        onPick: (W) => W.hint('s22-focus', 1),
        hermesReply: [
          "Aurelia caught my sleeve: centuries ago the Order inlaid a brass compass rose into the floor at the true western focus — the spot that hears everything.",
          "In pitch darkness my socks could cross right over inlaid bronze without knowing. You have the scale bar and Kepler’s garden note on your sheet.",
          "Read the ellipse from your end and walk me step by step straight onto that rose. My field notes wait in Ask Hermes."
        ]
      },
      {
        text: "Don’t breathe aloud down there.",
        silviaMsg: "If you can hear them, Hermes, that curved wall can carry your breath straight back to them.",
        hermesReply: [
          "Only when a speaker stands on the true twin pin, Aurelia promises — everywhere else the stone drinks sound dead.",
          "Which means whoever is whispering by that brazier right now is standing squarely on the eastern focus… and waiting for someone to step onto the western one.",
          "I shan’t whisper aloud a single syllable down there. Every word I say stays strictly between you and this wire."
        ]
      }
    ]
  };

  S[42] = {
    hermesFinal: (W) => {
      const c = W.choice(41);
      return clean([
        "Bottom of the stair. A vast oval vault with not a single square corner in sight — smooth stone columns marching round the dark like blind sentries.",
        c === 0 ? "Stocking-feet quiet on polished stone. Not even the columns know we crossed the sill yet."
          : c === 1 ? "Smooth marble worn slick by generations of secret listeners. Somewhere in that blackness waits one small brass rose."
          : c === 2 ? "Holding my breath beside the archway, whispering only to your screen."
          : W.ask(41, 'i', 0) === 0 ? "Still two low voices rising across the vault from the eastern dark, circling a red coal glow."
          : null,
        "A brazier glows pale orange across the far curve of the ellipse, and two hooded figures are bending over five small bronze bells. Open Path III on your Quest Map, Silvia — guide my footsteps through the dark."
      ]);
    }
  };

  // =========================================================================================
  // 43 · Station 22 debrief: the words of the Ashes, the mirrored tune, Fragment III and Aurelia's three words
  // =========================================================================================
  S[43] = {
    hermesInitial: (W) => [
      "Three shards humming together in my wool scarf now, Silvia — and listen to this: the instant Fragment III touched the first two, they sang the niche’s mirrored chord out loud.",
      W.chose(41, 1)
        ? "You pinned that bronze rose dead-centre in the pitch black. The moment my heel touched inlaid brass, every secret from fifty paces away poured straight into my ear like water down a funnel."
        : "Your voice walked me barefoot straight onto the true focus. One step more and I’d have heard their pulses.",
      "Across the vault, the Ashes knelt round their embers and struck those five bronze bells note for note in order — and the sealed niche refused to budge an inch.",
      { ask: [
        { text: "Did you catch who was holding the mallet?", silviaMsg: "Look across the brazier, Hermes — who stood with them?",
          reply: ["Two hooded figures hunched over glowing coals — and one taller silhouette leaning back silently against a column, arms folded.", "Before either spoke a word, he tilted his head once toward the bells — and the taller man never touched a mallet himself."] },
        { text: "Did they spot you on the western pin?", silviaMsg: "Tell me they didn’t see you standing there in the dark!",
          reply: ["An ellipse trades sound cleanly, never light. Still, my heart pounded loud enough I wondered if the focus would echo my ribs back across the room."] },
        { text: "Were they at least in tune?", silviaMsg: "At least tell me the raiders played the bells halfway decently?",
          reply: ["Clinically exact and utterly soulless. Like watching someone read a love poem off an invoice. Aurelia wrinkled her nose twice."] }
      ] },
      "Wait until you hear what the tall one said before they snuffed their embers and vanished up the service door: ‘Leave it. She will come.’ Not they. Not he. You.",
      "Then you reversed every bell from last touch to first — non sonus, sed reflexio — and a seam clicked right out of bare marble.",
      "Inside sat Fragment III beside a ragged inscription scratched straight into plaster in Aurelia’s own hand from years ago: ‘Listen, and answer.’ Talk fast, Silvia — my head is spinning."
    ],
    choices: [
      {
        text: "Why does their leader keep saying ‘she’?",
        silviaMsg: "Hold everything, Hermes: first ‘Let her through’, now ‘Leave it. She will come.’ Why does he talk like he’s building this entire trail for me?",
        hermesReply: [
          "Trust me, I have been staring at the ceiling asking that exact question.",
          "First he holds the masks open. Then he lights a rooftop chimney so only your page spots the smoke. Tonight he stops his own men from forcing a lock because he wants you to hear the reflection first.",
          "Men who rob towers burn bridges behind them, Silvia. This man sweeps the dust off every step ahead of your shoes — and knows every rule of an Order you only joined in September."
        ]
      },
      {
        text: "What does ‘Listen, and answer’ mean to Aurelia?",
        silviaMsg: "Ask Aurelia about those words scratched inside the niche: ‘Listen, and answer.’",
        hermesReply: [
          "She traced her own old scratches gently with her thumb and said the Order never built an echo as a trick — only as a conversation waiting for the right person to answer backwards.",
          "The raiders struck every pitch forward and stood before a shut wall. You listened first, held it whole in your head, and sent it back mirrored.",
          "Half the secret of this sanctuary isn’t sharpness at all, Silvia. It’s simply paying attention long enough to hear what came before."
        ]
      },
      {
        text: "Wait — what did Aurelia whisper across the dark?",
        silviaMsg: "Don’t change the subject, Hermes — before we played the bells, Aurelia whispered toward the eastern wall. What did she say?",
        hermesReply: [
          "She shook her head and kept it strictly to herself. Three quiet syllables that travelled clean across fifty feet of dark marble and came back small and bright.",
          "For a wild heartbeat I wondered if it was my real name — the one I dropped in 1971. Yet look how smoothly her fingers knew every column base in the dark.",
          "Wait… she is writing something down in Chronicles right now, sealed in red wax. She left Tower I in 1971 — why does she know Tower III inside out?"
        ]
      }
    ]
  };

  S[44] = {
    hermesFinal: (W) => {
      const c = W.choice(43);
      return clean([
        "We rolled our coats beside the west pin where the gallery finally falls still — nothing left down here except condensation dripping in slow cadence off dark columns.",
        c === 0 ? "‘Leave it. She will come.’ His voice was calm, low, almost amused. Whoever leads them has been watching our road since the gate."
          : c === 1 ? "‘Listen, and answer.’ Aurelia fell asleep repeating those three words like a lullaby, one hand tucked under her cheek."
          : c === 2 ? "Her first sealed letter just surfaced in your Chronicles — written in March 1970, back when my desk lamp was still burning. Open it when you dare."
          : W.ask(43, 'i', 0) === 2 ? "Every now and then I still smile remembering Aurelia wincing at how stiffly those masked men struck bronze bells."
          : null,
        "Wait — hush! Behind the unlocked niche, a narrow hidden latch just sprang upward on its own… and somewhere directly overhead above our ceiling, a dozen unseen brass clocks all woke up and began ticking out of time at once!",
        "Fragment III shines in Path III on your mirror map: a stone arch and the edge of a balcony. When the next silence clears, those clocks will be waiting for us upstairs."
      ]);
    }
  };
})();
