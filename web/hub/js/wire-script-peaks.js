window.WIRE_SCRIPT = window.WIRE_SCRIPT || {};
window.WIRE_MARCH_EVENTS = window.WIRE_MARCH_EVENTS || {};
// Field Wire script, steps 69 to 86: Tower I, the return (docs/guide/08_TOWER_I_AND_FINALE.md §4). The climb up the Chasm Pass
// with the package under the stone (69–70), the Cold Dome (71–74, Station 29), the Burnt Chart (75–78, Station 30), the
// Alignment, the bridge and the mask (79–82, Station 31), and the Fourth Door and the Vault (83–86). Format: see hub-core.js,
// "The script of the Field Wire". Four steps a room, as on the Stage Path: the way there with her replies, the way in, the
// balance after the room, and the watch (the pause of this chapter).
// Voices: Hermes; Aurelia in her own hand ({ from: 'aurelia' }); the line gone quiet on the terrace ({ from: 'quiet' }); and
// once, in step 82, a voice with no name and the seal of the Order ({ from: 'sealed' }): the note inside the mask.
// Canon kept here: the man in the mask is never named and never seen; he never harms anyone; Hermes did not know. The 1971
// bridge is the Southern Bridge of stone (Master Bible §2.C). No city, no date of the WHEN, and the gift is never named.
(function () {
  'use strict';
  const S = window.WIRE_SCRIPT;
  const clean = (list) => list.filter(Boolean);
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const json = (k) => { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } };
  const watch = (what) => ({ from: 'quiet', say: 'Watch · ' + what });
  const tone = () => (typeof window.hermesDominantTone === 'function' ? window.hermesDominantTone() : 'warm') || 'warm';
  const holds = (id) => { try { return typeof window.getOwnedRelicIds === 'function' ? window.getOwnedRelicIds().includes(id) : false; } catch (e) { return false; } };
  // the package under the stone (march event of leg 70): 0 she had it opened on the path, 1 kept for the dome, null never answered
  const opened = (W) => W.event('peaks-package') === 0;

  // =========================================================================================
  // 69 · Dawn at Tower III: the white dove, and north on 354° up the Chasm Pass
  // =========================================================================================
  S[69] = {
    hermesInitial: (W) => clean([
      "First light, Silvia. Nine fragments healed, and the Stage Tower silent for the first time since we crossed the plateau.",
      "At dawn Aurelia climbed to the parapet with the white dove in her palms. She whispered in its ear. Ten seconds. I heard nothing.",
      "Then she opened her hands. It didn’t circle once. It shot north like a compass needle, straight for the ice.",
      W.chose(67, 2) ? "Last night you asked if she remembers the bridge. Still not a word. Only those grey eyes, following the dove into the snow."
        : "She watched it vanish into the glare, slipped her arm through mine and said, ‘Home, then. Yours.’",
      { ask: [
        { text: "What did she whisper to it?", silviaMsg: "Be honest, Hermes. What did Aurelia whisper to that dove?",
          reply: ["I asked twice. She said: ‘Where we are going. And that two old people walk too slowly.’", "Then, with half a smile: ‘Someone up there deserves fair warning.’ She refuses to say who."] },
        { text: "How steep is the climb?", silviaMsg: "How far up is Tower I from here, Hermes?",
          reply: ["Three hard hours if the frost is kind. Up the Chasm Pass, the same gorge where your signal first found me.", "Only this time from the far shoulder, in deep snow. Bearing 354° north, straight off your page “Back to the Peaks”."] },
        { text: "How does going home feel?", silviaMsg: "Honestly, Hermes, how does it feel? Walking home after fifty-five years?",
          reply: ["Half like a fugitive going back to an old grief. Half like a boy running home before supper.", "Because this time she is climbing beside me."] }
      ] },
      "One man went over that white ridge ahead of us with the Astrolabe. Every gate he opened, every lamp he lit, led to that roof.",
      "Where we stand: the WHEN from the desert, the WHERE from the mirror. And our Astrolabe still in a stranger’s hands.",
      "Open “Back to the Peaks”, navigator. Tell me when we reach the snow."
    ]),
    choices: [
      {
        text: "Pages open. North on 354°. Move out.",
        silviaMsg: "“Back to the Peaks” is open. North on 354°, Hermes. Let’s go get your observatory back.",
        hermesReply: [
          "Turning north! Aurelia is already ten boot-lengths ahead, glaring at my winter coat as if it were the one dawdling.",
          "Three hours up the pass. Keep the wire warm. I don’t think the mountain is done leaving things in the snow."
        ]
      },
      {
        text: "Your mountain, Hermes. You lead.",
        silviaMsg: "It’s still your house up there, Hermes. Boots in front. You lead.",
        hermesReply: [
          "‘My house.’ Nobody has called that frozen dome mine since 1971. Least of all me.",
          "Very well, I lead. Slowly, with Aurelia behind me correcting my pace, and enjoying it. Three hours, Silvia."
        ]
      },
      {
        text: "Keep Aurelia’s arm on the ice.",
        silviaMsg: "That slope is pure frost, Hermes. Keep Aurelia on your arm all the way to the cairn.",
        hermesReply: [
          "I offered my elbow. She took it at once and said she was only holding on so I wouldn’t slide into the gorge.",
          "Arm in arm up the Chasm Pass, two stubborn conspirators. Three hours to the dome, Silvia."
        ]
      }
    ]
  };

  S[70] = {
    hermesFinal: (W) => clean([
      W.chose(69, 2) ? "Arm in arm into the pass. Fresh snow to the ankle, and so quiet you can hear it settle on the rock."
        : "Into the Chasm Pass. Fresh snow to the ankle, untrodden except for one line of prints ahead.",
      "Long, steady bootprints, a night ahead of us. Not one slip. Somebody knows this mountain in the dark.",
      "Three hours to the dome. Keep the wire close, Silvia. That dove didn’t fly north for nothing."
    ])
  };

  // The climb (march leg 70, three hours): the dove comes back, and a package waits under a stone on the last cairn.
  // One variant in each slot: this road is the story, not the weather. The package is the moment the four new pages reach her.
  window.WIRE_MARCH_EVENTS[70] = [
    { at: 0.3, pool: [
      { id: 'peaks-dove',
        beats: [
          "Silvia! Wait, the dove came back! Straight out of the mist and onto Aurelia’s shoulder, not even out of breath.",
          "Round its ankle, one red thread. Nothing else. No note, no capsule, no cipher.",
          "Aurelia wound it twice round her ring finger and smiled. ‘A parcel waits up ahead,’ she said. ‘Too heavy for wings.’",
          "No threat. No riddle. Only someone telling her where to look."
        ] }
    ] },
    { at: 0.62, pool: [
      { id: 'peaks-package',
        beats: [
          "The top cairn, below the dome. Under the capstone, a flat package, wrapped twice in oiled canvas and tied with the same red thread.",
          "Bone dry. Someone climbed here before dawn and brushed the frost off the stone with a glove, so the damp wouldn’t reach your pages.",
          "Whoever carried this up walks faster than we do. And cares a great deal about keeping your paper dry.",
          "Four sheets, by the feel. Do I break the thread out here in the frost, or carry it under our roof?"
        ],
        choices: [
          { text: 'Open it here. I want to see.',
            silviaMsg: 'Open it here, Hermes. Carefully, out of the wind. I want to see.',
            reply: [
              "Opened behind the cairn, with Aurelia holding the corners. Four pages, Silvia, for your journal: a dome, a bridge, a chart and a door.",
              "Aurelia took the second and didn’t give it back. It is in her own hand. It is called “The Bridge”.",
              "She read it twice in the snow, folded it very small, and walked on ahead without a word.",
              "I didn’t follow too closely. The pages are yours: keep “The Cold Dome” on top."
            ] },
          { text: 'Keep it closed until the dome.',
            silviaMsg: 'Keep it closed until you’re inside, Hermes. Paper and wind don’t mix.',
            reply: [
              "Sensible. Inside my coat it goes, next to the five seals, and we climb on.",
              "Aurelia keeps glancing at my coat as if the package might speak. I think she knows the hand that tied that thread.",
              "We open it under a roof. The pages will be yours, Silvia."
            ] }
        ],
        lapse: 'No answer came, so I kept it closed, inside my coat. We open it under a roof.' }
    ] }
  ];

  // =========================================================================================
  // 71 · Station 29: the observatory at dusk, dark and cold, and the lamp on the terrace
  // =========================================================================================
  S[71] = {
    hermesInitial: (W) => clean([
      "Tower I. The Alpine Observatory. My house. Dusk, and the dome is dark. The door wasn’t locked: someone wanted us in.",
      "Inside, it’s worse than I feared. Every mirror turned to the wall. One smashed. Three iron braziers on my floor, still smoking.",
      "I’m ashamed of it, Silvia. I should have come back years ago, and swept, and stayed.",
      { from: 'aurelia', say: [
        'Cedar. The shelves are cedar. I would know that smell with my eyes shut.',
        'He kept the charts behind the glass of the tall shelf. He scolded anyone who opened it with warm hands.'
      ] },
      opened(W) ? "She hasn’t mentioned the page from the path. She went straight to the cedar shelf and laid her palm on the glass."
        : "Four pages opened on the table, as you said: a dome, a bridge, a chart, a door. Aurelia took “The Bridge” and won’t let go.",
      "A lamp burns on the roof terrace. Someone is up there. And the terrace stair is bolted from inside the cedar shelf.",
      { ask: [
        { text: "Who lit the lamp?", silviaMsg: "Who lit the lamp up there, Hermes?",
          reply: ["Pope-E, I think. The Astrolabe is up there with him. I can feel it, the way you feel a tooth.", "He hasn’t come down. He hasn’t made a sound. He’s waiting."] },
        { text: "How does the shelf open?", silviaMsg: "How does the cedar shelf open, with no key?",
          reply: ["With light. I built it when I was young, clever and unbearable. A burning-glass on the door; the bolt slides when the glass warms.", "Starlight, Silvia. Polaris through the slit, carried mirror to mirror. Your page “The Cold Dome” has the floor plan."] },
        { text: "It isn’t your fault.", silviaMsg: "This isn’t your fault, Hermes. They did this, not you.",
          reply: ["They turned the mirrors. I left them to be turned. But thank you.", "Aurelia says the same, in fewer words and with a look."] }
      ] },
      "The Ashes left the slit off the north, and snow blows in at the west door. Polaris hasn’t moved. How do we begin?"
    ]),
    choices: [
      {
        text: "“The Cold Dome” is open. Turn the dome.",
        silviaMsg: "I have “The Cold Dome” open, Hermes. Put your shoulder to the dome. We turn it until the star stands in the slit.",
        hermesReply: [
          "The dome still turns by hand, stiff with fifty-five winters. Good. So am I.",
          "Then the mirrors, one by one, as your plan says. You see the whole floor. I only see the next mirror."
        ]
      },
      {
        text: "Hermes, it’s still your house.",
        silviaMsg: "Listen: it’s still your house. A dirty house is still a house. Let’s light it up again.",
        hermesReply: [
          "Still my house. Say it once more and I may believe it.",
          "Very well. We light it with starlight, the only light this house ever cared about. Show me the way across the floor."
        ]
      },
      {
        text: "Ask Aurelia what she remembers here.",
        silviaMsg: "Ask Aurelia what she remembers in this room, Hermes. Let her walk it first.",
        onPick: (W) => W.hint('s29-light', 1),
        hermesReply: [
          "She walked the wall, touching every stand. At the third she stopped: ‘This one was always cracked. He never mended it. Light dies in it.’",
          "So the third mirror was broken before the Ashes came. One less thing to blame on them. One more to blame on me.",
          "Your page says the same, Silvia. Shall we turn the dome?"
        ]
      }
    ]
  };

  S[72] = {
    hermesFinal: "My hands are on the dome. The first mirror is right in front of me.\n\nOpen the Peaks on your Quest Map, Silvia, and turn the dome with me."
  };

  // =========================================================================================
  // 73 · Station 29 debrief: the shelf opens, the chart case, a blue thumbprint
  // =========================================================================================
  S[73] = {
    hermesInitial: (W) => clean([
      "The glass warmed, Silvia. The bolt slid. The cedar shelf swung open, and there it was.",
      "The chart case. Tin and brass, with its leather strap. Fifty-five years on that shelf, and dry.",
      "On the edge of the shelf, a blue thumbprint. Lapis lazuli. Aurelia pressed her own thumb on it. It fitted.",
      { from: 'aurelia', say: [
        'I opened this shelf with blue paint on my hand. I was in a hurry. I do not remember why.'
      ] },
      "The terrace stair is unbolted now. Up there, the lamp hasn’t moved.",
      "Under the glyph on the lid, a letter of the Order’s alphabet: A. Into your Ledger, if it’s new to you.",
      "I haven’t opened the case. I’m holding it like a sleeping animal. What now?"
    ]),
    choices: [
      {
        text: "Keep the stair in sight tonight.",
        silviaMsg: "Watch the terrace stair tonight, Hermes. If he comes down, I want to know.",
        hermesReply: [
          "We sit at its foot, then, the case between us and a blanket over our knees.",
          "If he comes down, he’ll have to step over two old people. I don’t think he will."
        ]
      },
      {
        text: "Sit with Aurelia by the shelf.",
        silviaMsg: "Sit with Aurelia by the shelf, Hermes. Don’t talk unless she does.",
        hermesReply: [
          "I sat. She leaned her head on the cedar and closed her eyes.",
          "A long while later: ‘You used to hum when you dusted. Badly.’ I said I still do. She said she knew."
        ]
      },
      {
        text: "Hermes, tell me about this dome.",
        silviaMsg: "Tell me about the dome, Hermes. When you built the shelf. When it was yours.",
        hermesReply: [
          "I was twenty-four. I came up with a mule, two trunks of lenses, and no idea how cold a winter could be.",
          "The Order gave me the dome and the stars. Aurelia came the next spring to keep the charts, and I stopped noticing the cold."
        ]
      }
    ]
  };

  S[74] = {
    hermesFinal: (W) => clean([
      "Two hours of watch at the foot of the terrace stair. I put out every brazier with handfuls of clean snow.",
      "Keep “The Burnt Chart” under your lamp.",
      "Above the ceiling, a soft boot just shifted once on the snowy slate. Then nothing.",
      watch('two hours at the foot of the terrace stair')
    ])
  };

  // =========================================================================================
  // 75 · Station 30: the case nobody wants to open (decision: who opens it)
  // =========================================================================================
  S[75] = {
    hermesInitial: (W) => clean([
      "The watch is over, Silvia. Nobody came down. The lamp still burns up there.",
      "Where we stand: the dome lit, the chart case found, the terrace stair unbolted. Up there, the Astrolabe waits with the masked man.",
      "The case is on my old light table. Three times I put my hand on the cap. Three times I took it away.",
      "I know what’s inside. The chart she carried out of the fire. I never had the heart to look, and tonight I have less.",
      { from: 'aurelia', say: ['He is afraid of a piece of paper. Never of the dark, or the cold, or the drop. Only of paper.'] },
      { ask: [
        { text: "Why are you afraid of it?", silviaMsg: "Why are you afraid of it, Hermes? It’s only a chart.",
          reply: ["It is the sky of the night I gave her the disc. If it burned, then that night burned.", "Foolish, I know. Fifty-five years of foolish."] },
        { text: "What is the light table?", silviaMsg: "What exactly is the light table?",
          reply: ["Glass over a lamp, with six brass studs. One for each star the Astrolabe can measure by itself.", "Your page “The Burnt Chart” draws it, and how to know each star by its neighbours."] }
      ] },
      "Somebody has to open it. Tell me who."
    ]),
    choices: [
      {
        text: "I’ll open it. Tell me what you see.",
        silviaMsg: "I’ll open it, Hermes. Uncap it and tell me what you see. I’ll put the pieces together.",
        hermesReply: [
          "Then it’s you. Good. My hands are shaking, but my eyes aren’t.",
          "Cap off. Eight pieces, burnt at the edges, slid one inside another. I’m laying them on the glass. Now you."
        ]
      },
      {
        text: "Open it yourself, Hermes. It’s yours.",
        silviaMsg: "Open it yourself, Hermes. It’s yours. You’ve been brave all the way here. One more cap.",
        hermesReply: [
          "Mine. Yes. All right.",
          "There. Off. After fifty-five years it still smells of smoke. Eight pieces on the glass. Help me put the sky back."
        ]
      },
      {
        text: "Ask Aurelia to open it.",
        silviaMsg: "Ask Aurelia, Hermes. She carried it out of the fire. It’s hers to open.",
        hermesReply: [
          "I held it out. She took it without a word and opened it as if she did it every morning.",
          "She tipped eight burnt pieces onto the glass and looked at me, not at them. ‘There. It was only paper.’",
          "Your turn, Silvia."
        ]
      }
    ]
  };

  S[76] = {
    hermesFinal: "Eight pieces on the glass, and the lamp lit beneath them.\n\nOpen the Peaks on your Quest Map, Silvia, and put the sky back together."
  };

  // =========================================================================================
  // 77 · Station 30 debrief: the sky of the vow, mended, and her note in the margin
  // =========================================================================================
  S[77] = {
    hermesInitial: (W) => clean([
      "It’s whole. The sky of the twenty-third of September 1970, the night I gave her the disc, lying there as if it never burned.",
      W.chose(75, 0) ? "You did it with your own eyes and my hands. I never doubted the eyes."
        : W.chose(75, 1) ? "I opened it, and you mended it. Neither of us could have done the other’s half."
        : "She opened it, and you mended it. I only held the lamp, which is about right.",
      "In the margin, in pencil, in her hand: ‘II looks to us at 41°. He never checks my sums. A.’",
      { from: 'aurelia', say: ['He never did. He trusted my sums more than his own. I was right to be proud of that.'] },
      "Forty-one degrees, from the Sandstone Sanctuary to this dome. The bearing we were missing. And one more letter: E.",
      "What do you make of it? Of her? Of it, I mean."
    ]),
    choices: [
      {
        text: "Check her sums, Hermes. Now.",
        silviaMsg: "Check her sums, Hermes. Right now. Fifty-five years late is still not never.",
        hermesReply: [
          "I did, on the back of my glove, while she watched with her arms folded.",
          "Forty-one. To the degree. She said nothing. She didn’t need to."
        ]
      },
      {
        text: "Read me the date again.",
        silviaMsg: "Read me the date on the chart again, Hermes. Slowly.",
        hermesReply: [
          "The twenty-third of September, 1970. The equinox. A night as long as the day.",
          "I gave her the disc on the terrace above this room. She laughed at the engraving. Then she stopped laughing."
        ]
      },
      {
        text: "Let them have a moment.",
        silviaMsg: "I’ll be quiet for a minute, Hermes. You two have a moment.",
        hermesReply: [
          "Thank you, Silvia.",
          "She put her hand on the chart, over the terrace, where we would have stood. I put mine next to it.",
          "That is all. That is enough."
        ]
      }
    ]
  };

  S[78] = {
    hermesFinal: (W) => clean([
      "Three hours of watch. Above us, the terrace lamp hasn’t swayed an inch.",
      "Keep “The Burnt Chart” open at “The Alignment”: inner ring the plumb line, middle ring 354°, outer ring 41°.",
      "Hush. Through the slate above the hatch: one brass click. As if someone up there turned a ring to zero, and waited for you.",
      watch('three hours, and the lamp on the terrace burning')
    ])
  };

  // =========================================================================================
  // 79 · Station 31: the terrace, the Astrolabe, and the man in the mask
  // =========================================================================================
  S[79] = {
    hermesInitial: (W) => clean([
      "Where we stand, Silvia: the sky of the vow mended, and the bearing we lacked, 41°. Now the roof.",
      "We’re on the terrace. Snow, stars, and the whole range white beneath them.",
      "The Astrolabe stands on its stone pedestal, with its three rings. Across it stands Pope-E, in his blackened silver mask.",
      "He doesn’t move. He doesn’t speak. His hands rest on the outer ring.",
      "In his notes he called you ‘the key’. I think he is waiting for the key.",
      { ask: [
        { text: "Is he dangerous?", silviaMsg: "Is he dangerous, Hermes? The truth.",
          reply: ["He’s had a whole season to harm us and never once tried. He lit lamps where we would need them.", "I don’t understand him. That isn’t the same as being afraid of him."] },
        { text: "What do the rings do?", silviaMsg: "What do the three rings do?",
          reply: ["Inner: this tower, by the plumb line. Middle: the Stage Tower, 354°. Outer: the Sandstone Sanctuary, 41°.", "Three lines that must meet in one point. Your page draws it."] }
      ] },
      "Aurelia has the twin disc in her pocket. Her hand hasn’t left it.",
      "If I talk now, I’ll say something foolish. Tell me how we go."
    ]),
    choices: [
      {
        text: "Walk to the pedestal. I’m with you.",
        silviaMsg: "Walk to the pedestal, Hermes. Slowly. I’m with you the whole way.",
        hermesReply: ["Walking. He watched me come and didn’t lift his hands from the ring.", "I’m at the Astrolabe. Plumb line first, your page says."]
      },
      {
        text: "Speak to him, Hermes.",
        silviaMsg: "Speak to him, Hermes. Ask him what he wants.",
        hermesReply: ["I asked. No answer. He tilted his head toward the Astrolabe, the way you’d show a guest to a chair.", "Very well. His way, then: with our hands, not our mouths."]
      },
      {
        text: "Let Aurelia go first.",
        silviaMsg: "Let Aurelia go first, Hermes. She knew this terrace before any of us.",
        hermesReply: ["She stopped a pace from him and studied the mask for a long moment. He looked back.", "Then she stepped aside and held the pedestal for me. ‘Your rings,’ she said. ‘My disc, later.’"]
      }
    ]
  };

  S[80] = {
    hermesFinal: (W) => clean([
      "I’m going to stop talking now, Silvia. I need both hands and all my ears.",
      "Open the Peaks on your Quest Map. The line stays open.",
      { from: 'quiet', say: 'The line is open. Nobody on the terrace speaks.' }
    ])
  };

  // =========================================================================================
  // 81 · Station 31 debrief: the bridge, the two discs, and the Astrolabe in her hands
  // =========================================================================================
  S[81] = {
    hermesInitial: (W) => clean([
      "Silvia. Are you there? I can’t hold the wire steady. My hands won’t stop.",
      "When the pin went in, the rock shook. Aurelia held the rail and went white. She came back crying, and she was not sad.",
      { from: 'aurelia', say: [
        'I remember the bridge.',
        'Autumn, at noon. The ground shook. The sky went red with sand, and smoke came out of the high turret.',
        'I went back in for his charts and for the disc.',
        'I ran the Southern Bridge with the case on my back. Three steps from him, the keystone broke.',
        'I threw the case. He caught it. I did not reach him.',
        'He called my name from the edge until dark. I heard every time.'
      ] },
      "Then she laid her disc over mine. The three windows met over forty-one. He gripped that ring with both hands.",
      "You held it till he let go, and drew three lines on the frost. The rule swung down into the gorge, under the bridge’s first arch.",
      "And you lifted the Astrolabe off the pedestal. It’s yours, Silvia. Two more letters come with it: O and T.",
      "I caught the case and lost her. I locked it in the cedar shelf and never opened it again.",
      "Fifty-five years. Until tonight I didn’t know she threw it to me."
    ]),
    choices: [
      {
        text: "The Astrolabe is yours too, Hermes.",
        silviaMsg: "It’s yours too, Hermes. Both of yours. I’m only holding it.",
        hermesReply: ["You’re holding it the right way up, which is more than Pope-E managed.", "Keep it. A thing like that belongs to whoever brings it home. That’s you."]
      },
      {
        text: "Aurelia, thank you for telling us.",
        silviaMsg: "Tell Aurelia thank you, Hermes. For telling us. It can’t have been easy.",
        hermesReply: ["I told her. She took my hand and said, ‘It was easy. It was only far away.’", "Then she said your name, Silvia, as if trying it on. She likes it."]
      },
      {
        text: "Where is Pope-E?",
        silviaMsg: "Where is Pope-E now, Hermes? Still there?",
        hermesReply: ["A pace back from the pedestal, hands at his sides. He hasn’t moved since he let go of the ring.", "He’s looking at you. At the wire, I mean. I’d swear he can see you through it."]
      }
    ]
  };

  // =========================================================================================
  // 82 · The mask: the note inside it, and Hermes's notebook of the clues (the reveal)
  // =========================================================================================
  // The note inside the mask, by the tone she used with Hermes all the way (IDEAS_BACKLOG #13, the reveal). Signed C.
  const MASK_NOTE = {
    warm: ['You were kind to every stranger on this road, even the one in the mask.', 'I only wanted to watch you be exactly who you are.'],
    protective: ['You protected an old man across a desert and a tower. Let someone protect you now.', 'I kept the stairs safe for you, a few hours ahead.'],
    tactical: ['You were one step ahead the whole way, so maybe you guessed.', 'I stayed one step behind you. It was the best view on the road.'],
    analytic: ['You solved everything except the one unknown I hid in plain sight.', 'Every clue was true. You only had to put them in a row.']
  };
  // The clues he left on her road from the Stage Path to this terrace (order_ashes_clues: when each one was first on her
  // screen), in the order of the road. A third field 'seen-only' lists a clue only once seen (none now: margin_hand has its
  // trigger in Show Hermes since 13-12, wire-show.js).
  const CLUES = [
    ['note1', 'A note pinned to the last mask of the gate, sealed with ash.'],
    ['feather', 'A golden feather at the foot of the mirror frame.'],
    ['intercept', 'A broken line on this wire, signed with ash.'],
    ['note2', 'The second note, in the drawer of the cylinder.'],
    ['camp_note', 'The note at the empty camp: the fourth door yields to no one but the key. And his name, Pope-E.'],
    ['margin_hand', 'A line in the margin of the raiders’ copy, in a slanted hand.'],
    ['chief_walk', 'Their chief on the fly gallery, with a walk I knew.'],
    ['shadow', 'A stranger’s shadow that turned to look at the benches, and a card of soot: the key plays every part.'],
    ['intercept_s25', 'Static after the Shadow Theatre: he had lit the far lamps of the glass hall.'],
    ['reflection', 'A man in the hall of mirrors who never turned round.'],
    ['intercept_s26', 'Static after the Hall of Mirrors: rope the lantern stair, the key climbs second.'],
    ['note3', 'The third note, on the terrace parapet of the lantern.'],
    ['s28-climb', 'A masked man climbing toward the peaks, far behind the house in the glass.'],
    ['dome_note', 'Mirrors in the dome turned to the wall under his seal, and a note: bring the light.'],
    ['intercept_s29', 'Static after the Cold Dome: one piece of the chart he pulled from the fire himself.'],
    ['clean_piece', 'One piece of the chart, clean of soot, under a stone with his seal.']
  ];
  // Her theory in the Shadow Theatre (Wire 55, the ask '55:i:1'; order_ashes_theory = { pick, at }), and what the reveal says to it
  const THEORY = [
    ['Because he knows me.', 'You were right, Silvia. Before any of us.'],
    ['Because I open the fourth door.', 'True, and only half. The door was never what he wanted you for.'],
    ['Because he means to use me.', 'Wrong, and gladly. He only used you as a reason to light lamps.'],
    ['Because he is one of us.', 'Closer than I dared. The seal was ours, turned round.']
  ];
  const theoryLine = () => {
    const W = window.WireScript, pick = W && W.ask ? W.ask(55, 'i', 1) : null;
    if (pick == null || !THEORY[pick]) return null;
    const t = json('order_ashes_theory'), at = t && t.pick === pick && typeof t.at === 'number' ? t.at : 0;
    const day = at ? 'On ' + new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'In the Shadow Theatre';
    return { guess: day + ' you guessed: ‘' + THEORY[pick][0] + '’', reply: THEORY[pick][1], pick };
  };
  const when = (ms) => {
    const d = new Date(ms);
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  window.PeaksWire = {
    maskNote: () => ['It was me behind the mask.'].concat(MASK_NOTE[tone()] || MASK_NOTE.warm, ['I took the Astrolabe so that you would come and take it back. You did.', 'You were never only the seeker. You were always the treasure.', '◐ C.']),
    clues: () => { const c = json('order_ashes_clues') || {}; return CLUES.filter((x) => !x[2] || typeof c[x[0]] === 'number').map((x) => ({ id: x[0], text: x[1], at: typeof c[x[0]] === 'number' ? c[x[0]] : 0 })); },
    when: when,
    theory: theoryLine
  };

  S[82] = {
    hermesFinal: (W) => {
      const seen = window.PeaksWire.clues(), saw = seen.filter((c) => c.at).length;
      return clean([
        "Silvia. He took off the mask. Facing the snow, never us, he laid it face-up on the empty pedestal.",
        "Then he unhooked the lamp and went down the gorge stair without turning. I never saw his face.",
        "Inside the mask, a note in that same slanted hand. Sealed with his ash circle, turned round: half dark, half gold. The Order’s own ◐.",
        { from: 'sealed', say: window.PeaksWire.maskNote() },
        "C. Not mine. I sign with a compass rose.",
        (() => { const th = theoryLine(); return th ? th.guess + ' ' + th.reply : null; })(),
        "That slanted hand again, Silvia. Do you know it? I think you have known it a long time.",
        "All autumn I hunted a thief, and never saw what stood three inches from my nose.",
        "I opened my notebook in the frost. Every sign he left on your road, and the hour it reached your eyes:",
        seen.map((c) => (c.at ? '· ' + c.text + ' (' + when(c.at) + ')' : '· ' + c.text + ' You walked past this one.')).join('\n'),
        saw >= 6 ? "You saw nearly every one while I stared straight through them. It was never close which of us deserved the Astrolabe."
          : "Even the ones we hurried past were waiting in plain sight. The best hiding place on earth.",
        holds('watch_page') ? "And the torn page the Servant gave you: ‘He came down.’ Tonight I don’t think it meant only me." : null,
        { from: 'aurelia', say: ['In 1970 Pope-E set fires behind that mask. This one lit lamps.', 'He walked like the old one on purpose. He had studied him.', 'Same name, same seal. Not the same man.'] },
        "A new page waits in your Chronicles: “The Man in the Mask”. Below, his lamp is going down hook by hook, toward the broken bridge.",
        watch('two hours on the terrace, the mask on the pedestal')
      ]);
    }
  };

  // =========================================================================================
  // 83 · Down into the gorge: the lamp on its hook, the door under the first arch
  // =========================================================================================
  S[83] = {
    hermesInitial: (W) => clean([
      "Where we stand, Silvia: the Astrolabe in your hands, the mask on the pedestal, and one door nobody has opened since the founders.",
      "We went down a stair cut in the rock. At every turn, the lamp waited on an iron hook. He kept moving it ahead.",
      "At the bottom, the dry river under snow. Above, the Southern Bridge: two rows of stone arches, and a gap where the keystone was.",
      "Under the first arch, a bronze door in the rock. Six rings, no keyhole. The lamp hangs beside it. He is gone.",
      { from: 'aurelia', say: ['I wrote about this door. I used to come down and put my ear to it. It sounded like a shell.'] },
      { ask: [
        { text: "Where did he go?", silviaMsg: "Where did Pope-E go, Hermes?",
          reply: ["His tracks run down the riverbed, then up a gully into the dark.", "He left the lamp. I think that was the point."] },
        { text: "How do we open it?", silviaMsg: "How does a door with no keyhole open?",
          reply: ["Your page “The Fourth Door” says it opens to a name. Aurelia says it must be called first, the way she calls.", "Three short, a pause, two long. You know that call, Silvia."] }
      ] },
      "Six rings, one lamp, and you. Tell me what to do."
    ]),
    choices: [
      {
        text: "“The Fourth Door” is open. Knock.",
        silviaMsg: "I have “The Fourth Door” open, Hermes. Knock her call on the bronze. Then the rings are mine.",
        hermesReply: ["My knuckles are ready, and so is the cold. The rings are yours."]
      },
      {
        text: "Hermes, hold the lamp for me.",
        silviaMsg: "Hold the lamp up for me, Hermes. I want to see every ring.",
        hermesReply: ["Holding it high. The rings shine like six moons in a row.", "Your hands, Silvia. Mine are for the lamp tonight."]
      },
      {
        text: "Aurelia, is this the door you wrote about?",
        silviaMsg: "Ask Aurelia if this is the door she wrote about, Hermes.",
        hermesReply: ["It is. She put her ear to it again and smiled. ‘It still sounds like a shell.’", "Then she stepped back. ‘The key is the one she answers to.’"]
      }
    ]
  };

  S[84] = {
    hermesFinal: "We’re at the door, with the lamp.\n\nOpen the Peaks on your Quest Map, Silvia, and open it."
  };

  // =========================================================================================
  // 85 · Inside the Vault of the Grand Eclipse
  // =========================================================================================
  S[85] = {
    hermesInitial: (W) => clean([
      "It’s warm in here, Silvia. The first warm room since the desert.",
      "The book is signed. The last line of the Book of Seekers isn’t empty any more.",
      "The letter is on the cedar shelf, the envelope with our seal beside it. I haven’t touched either. They aren’t mine to touch.",
      { from: 'aurelia', say: ['The founders shut this door before either of us was born. It was waiting for someone. It was never us.', 'Three answers brought you here, Silvia. Not the end of the road. The way to this door.', 'The rest is in the envelope, and in his hands.'] },
      "And on the ceiling, a new constellation. It wasn’t there when the founders shut the door. Your name is under it.",
      "I don’t know what to say. Which, you’ll agree, is new."
    ]),
    choices: [
      {
        text: "Thank you, Hermes. For everything.",
        silviaMsg: "Thank you, Hermes. For every step, and for letting me walk them with you.",
        hermesReply: ["No, Silvia. Thank you. I walked. You saw.", "That is the whole of it. The whole of the Order, now that I think of it."]
      },
      {
        text: "What will you two do now?",
        silviaMsg: "What will you two do now, Hermes? You and Aurelia.",
        hermesReply: ["Sweep the dome. Turn the mirrors round. Put the case back on the shelf.", "And on clear nights, go up to the terrace and check her sums. Every one."]
      },
      {
        text: "Read me the last line of the Book.",
        silviaMsg: "Read me the last line of the Book of Seekers, Hermes.",
        hermesReply: ["Hermes, surveyor, 1970. Aurelia, keeper of the charts, 1970.", "And under them, after the half-light seal: your name, in your hand, and this year."]
      }
    ]
  };

  S[86] = {
    hermesFinal: (W) => clean([
      "The lamp is burning down, Silvia, and I find I don’t mind.",
      "This wire stays open. Come back, and the dome will be swept, the mirrors turned right, and there will be tea. Terrible tea, but tea.",
      "The Order thanks its Keeper. So does an old surveyor who forgot his own name for fifty-five years, and found it in yours.",
      "Goodnight, Silvia. Over, and not out."
    ])
  };
})();
