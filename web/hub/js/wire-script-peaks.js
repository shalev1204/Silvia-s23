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
      "First light, Silvia. The mirror is whole behind us, and the tower is quiet for the first time since we came.",
      "Aurelia climbed to the top of the stair with the white dove in her hands. She held it a long moment and spoke to it, very low.",
      "Then she opened her hands. It went north, straight as a ruled line, toward the peaks.",
      W.chose(67, 2) ? "You asked her yesterday if she remembers the bridge. She has not answered. She watched the dove until it was gone, and I think that was her answer for now."
        : "She watched it until it was gone. Then she turned to me and said, ‘Home, then. Yours.’",
      { ask: [
        { text: "What did she say to the dove?", silviaMsg: "What did Aurelia whisper to the dove, Hermes?",
          reply: ["I asked. She said, ‘Where we are going, and that we are slow.’", "Then, after a moment: ‘Somebody up there should know we are coming.’ I did not ask who."] },
        { text: "Is it far?", silviaMsg: "How far is it to Tower I from here?",
          reply: ["Three hours, if the snow is kind. Up the Chasm Pass, the same gorge where all this began for you, but from the other end and white now.", "On 354°, Silvia. Your bearing, from the page “Back to the Peaks”."] },
        { text: "How do you feel?", silviaMsg: "How do you feel, Hermes? Going back there.",
          reply: ["Like a man walking home after a war he lost. Fifty-five years. I left the door open the day I left.", "And a little like a boy, because she is walking next to me."] }
      ] },
      "The man in the mask is ahead of us with the Astrolabe. Wherever he is going, the mirror showed him climbing to my dome.",
      "Keep the page “Back to the Peaks” close, Silvia. Tell me when we walk."
    ]),
    choices: [
      {
        text: "I have “Back to the Peaks” open. North, now.",
        silviaMsg: "I have “Back to the Peaks” open, Hermes. North, on 354°. Now.",
        hermesReply: [
          "North it is. Aurelia is already ten paces up the path; she climbs better than I do and says so.",
          "Three hours to the top. I will call you if the mountain has anything to say."
        ]
      },
      {
        text: "Hermes, it is your house. You lead.",
        silviaMsg: "It is your house, Hermes. You lead the way up. You know it better than anyone.",
        hermesReply: [
          "My house. Nobody has called it that in a very long time, least of all me.",
          "Then I lead. Slowly, and with Aurelia behind me telling me where I am wrong. Three hours, Silvia."
        ]
      },
      {
        text: "Hold Aurelia's arm on the ice.",
        silviaMsg: "Hold Aurelia's arm on the ice, Hermes. Both of you, together, all the way up.",
        hermesReply: [
          "I offered. She took it, and then she told me she was only taking it so that I would not fall.",
          "We are going up arm in arm, then, like two old people at a fair. Three hours, Silvia."
        ]
      }
    ]
  };

  S[70] = {
    hermesFinal: (W) => clean([
      W.chose(69, 2) ? "Arm in arm, up the pass. The snow begins at the first bend, soft and new."
        : "Up the pass. The snow begins at the first bend, soft and new, and only our tracks are in it.",
      "Only ours, and one more set going up before us, a day old. Long strides. A man who knows the way.",
      "Three hours to the dome. Keep the line open, Silvia."
    ])
  };

  // The climb (march leg 70, three hours): the dove comes back, and a package waits under a stone on the last cairn.
  // One variant in each slot: this road is the story, not the weather. The package is the moment the four new pages reach her.
  window.WIRE_MARCH_EVENTS[70] = [
    { at: 0.3, pool: [
      { id: 'peaks-dove',
        beats: [
          "Silvia, the dove came back. It dropped out of the white sky onto Aurelia's shoulder as if it had never left.",
          "Tied to its leg, a red thread. Nothing else. No letter, no word.",
          "Aurelia untied it, wound it twice round her finger and smiled. ‘He says there is something for us,’ she said, ‘and that it is too heavy for a bird.’",
          "She will not tell me who ‘he’ is. I am not sure she knows."
        ] }
    ] },
    { at: 0.62, pool: [
      { id: 'peaks-package',
        beats: [
          "We are at the last cairn below the dome, Silvia. Under its top stone, wrapped in oilcloth and tied with the same red thread, a package. Dry as a bone.",
          "Somebody carried it up and left it for us, today. The snow on the stone was brushed off by a hand.",
          "Whoever carried this up walks faster than we do.",
          "It is flat and light: pages, I would say. Four of them, by the feel. Do we open it here, in the wind, or at the top?"
        ],
        choices: [
          { text: 'Open it here. I want to see.',
            silviaMsg: 'Open it here, Hermes. Carefully, out of the wind. I want to see what it is.',
            reply: [
              "Opened, behind the cairn, with Aurelia holding the corners. Four pages, Silvia, for your journal: the dome, a bridge, a chart and a door.",
              "Aurelia took the second one and did not give it back. It is in her own hand. It is called “The Bridge”.",
              "She read it twice, standing in the snow, and then she folded it very small and walked on ahead without a word.",
              "I did not follow her too closely. The pages are yours, Silvia: keep “The Cold Dome” on top."
            ] },
          { text: 'Keep it closed until the dome.',
            silviaMsg: 'Keep it closed until you are inside, Hermes. Paper and wind do not mix.',
            reply: [
              "Sensible. It goes inside my coat, against the five seals, and we climb on.",
              "Aurelia keeps glancing at my coat as if the package might speak. I think she knows the hand that tied that thread.",
              "We will open it under a roof. The pages will be yours, Silvia."
            ] }
        ],
        lapse: 'No answer came through, so I kept it closed and put it inside my coat. We will open it under a roof.' }
    ] }
  ];

  // =========================================================================================
  // 71 · Station 29: the observatory at dusk, dark and cold, and the lamp on the terrace
  // =========================================================================================
  S[71] = {
    hermesInitial: (W) => clean([
      "We are at the top, Silvia. Tower I. The Alpine Observatory. My house.",
      "It is dusk and the dome is dark. The door was not locked. Somebody wanted us to come in.",
      "Inside it is worse than I feared. Every mirror is turned to the wall. One has its glass smashed. Three iron braziers stand on my floor, still smoking.",
      "I am ashamed of it, Silvia. Of all of it. I should have come back years ago, and swept, and stayed.",
      { from: 'aurelia', say: [
        'Cedar. The shelves are cedar. I would know that smell with my eyes shut.',
        'He kept the charts behind the glass of the tall shelf, and he scolded anyone who opened it with warm hands.'
      ] },
      opened(W) ? "She has not mentioned the page she read on the path. She went straight to the cedar shelf and put her palm flat on the glass."
        : "The package. I opened it on the table, under the roof, as you said: four pages for your journal. A dome, a bridge, a chart and a door. Aurelia took “The Bridge” and has not let go of it.",
      "Up on the roof terrace a lamp is burning. Somebody is up there. The stair to the terrace is locked, and its bolt is inside the cedar shelf.",
      { ask: [
        { text: "Who lit the lamp?", silviaMsg: "Who lit the lamp on the terrace, Hermes?",
          reply: ["The man in the mask, I would think. The Astrolabe is up there with him. I can feel it the way you feel a tooth.", "He has not come down. He has not made a sound. He is waiting."] },
        { text: "How does the shelf open?", silviaMsg: "How does the cedar shelf open, if there is no key?",
          reply: ["With light. I built it that way when I was young and clever and unbearable. A burning-glass on its door, and a bolt that slides when the glass gets warm.", "Starlight, Silvia. Polaris, through the slit of the dome, carried from mirror to mirror. Your page “The Cold Dome” has the plan of the floor."] },
        { text: "It is not your fault.", silviaMsg: "This is not your fault, Hermes. They did this, not you.",
          reply: ["They turned the mirrors. I left them to be turned. But thank you.", "Aurelia says the same, in fewer words and with a look."] }
      ] },
      "The slit of the dome still faces north. The star has not moved in fifty-five years. Tell me how we begin."
    ]),
    choices: [
      {
        text: "I have “The Cold Dome” open. Turn the dome.",
        silviaMsg: "I have “The Cold Dome” open, Hermes. Find the crank. We turn the dome until the star stands in the slit.",
        hermesReply: [
          "The crank is where I left it, and stiff with fifty-five winters. Good. So am I.",
          "Then the mirrors, one by one, as your plan says. You see the whole floor. I only see the next mirror."
        ]
      },
      {
        text: "Hermes, it is still your house.",
        silviaMsg: "Hermes, listen: it is still your house. A dirty house is still a house. Let's light it up again.",
        hermesReply: [
          "Still my house. Say it once more, and I may believe it.",
          "Very well. We light it with starlight, which is the only kind of light this house ever cared about. Show me the way across the floor."
        ]
      },
      {
        text: "Ask Aurelia what she remembers here.",
        silviaMsg: "Ask Aurelia what she remembers in this room, Hermes. Let her walk it first.",
        onPick: (W) => W.hint('s29-route', 1),
        hermesReply: [
          "I asked. She walked the round wall slowly, touching every stand. At the third one she stopped: ‘This one was always cracked. He never mended it. Light dies in it.’",
          "So the broken mirror was broken before the Ashes came. One less thing to blame on them, and one more thing to blame on me.",
          "Your page will say the same, Silvia. Shall we turn the dome?"
        ]
      }
    ]
  };

  S[72] = {
    hermesFinal: "My hands are on the crank and the first mirror is in front of me. Open the Peaks on your Quest Map, Silvia, and turn the dome with me."
  };

  // =========================================================================================
  // 73 · Station 29 debrief: the shelf opens, the chart case, a blue thumbprint
  // =========================================================================================
  S[73] = {
    hermesInitial: (W) => clean([
      "The glass got warm, Silvia. The bolt slid. The cedar shelf swung open, and there it was.",
      "The chart case. Tin and brass, with its leather strap. Fifty-five years on that shelf, and dry.",
      "On the edge of the shelf, a blue thumbprint. Lapis lazuli. Aurelia put her own thumb on it, and it fitted.",
      { from: 'aurelia', say: [
        'I shut this shelf with blue paint on my hand. I was in a hurry. I do not remember why I was in a hurry.'
      ] },
      "The terrace stair is unbolted now. The lamp up there has not moved.",
      "And under the glyph on the case lid, a letter of the Order's alphabet: A. Write it into your Ledger if it is new to you.",
      "I have not opened the case. I am holding it like a man holding a sleeping animal. What now?"
    ]),
    choices: [
      {
        text: "Keep the stair in sight tonight.",
        silviaMsg: "Keep the terrace stair in sight tonight, Hermes. Whoever is up there, I want to know if he comes down.",
        hermesReply: [
          "We sit at the foot of it, then, with the case between us and a blanket over our knees.",
          "If he comes down, he will have to step over two old people. I do not think he will."
        ]
      },
      {
        text: "Sit with Aurelia by the shelf.",
        silviaMsg: "Sit with Aurelia by the shelf, Hermes. Don't talk unless she does.",
        hermesReply: [
          "I sat. She leaned her head on the cedar and closed her eyes.",
          "After a long while she said, ‘You used to hum when you dusted. Badly.’ I said I still do. She said she knew."
        ]
      },
      {
        text: "Hermes, tell me about this dome.",
        silviaMsg: "Tell me about the dome, Hermes. When you built the shelf. When it was yours.",
        hermesReply: [
          "I was twenty-six. I came up with a mule, two trunks of lenses and no idea how cold a winter could be.",
          "The Order gave me the dome and the stars. Aurelia came the next spring, to keep the charts, and I stopped noticing the cold."
        ]
      }
    ]
  };

  S[74] = {
    hermesFinal: (W) => clean([
      "We keep watch now, Silvia, two hours at the foot of the stair. The braziers are out. I put them out myself, with snow.",
      "Keep the page “The Burnt Chart” close. When the watch ends, we open the case.",
      watch('two hours at the foot of the terrace stair')
    ])
  };

  // =========================================================================================
  // 75 · Station 30: the case nobody wants to open (decision: who opens it)
  // =========================================================================================
  S[75] = {
    hermesInitial: (W) => clean([
      "The watch is over, Silvia. Nobody came down. The lamp is still up there.",
      "The case is on my old light table. I have put my hand on the cap three times, and three times I took it off again.",
      "I know what is inside. The chart she carried out of the fire. I never had the heart to look at it, and I have less heart tonight.",
      { from: 'aurelia', say: ['He is afraid of a piece of paper. He was never afraid of the dark, or the cold, or the drop. Only of paper.'] },
      { ask: [
        { text: "Why are you afraid of it?", silviaMsg: "Why are you afraid of it, Hermes? It's only a chart.",
          reply: ["Because it is the sky of the night I gave her the disc. If it is burnt, then that night is burnt.", "Foolish. I know. Fifty-five years of foolish."] },
        { text: "What is the light table?", silviaMsg: "What is the light table?",
          reply: ["Glass over a lamp, with six brass studs on it, one for each star the Astrolabe can measure by itself.", "Your page “The Burnt Chart” draws it, with how to know each star by its neighbours."] }
      ] },
      "Somebody has to open it. Tell me who."
    ]),
    choices: [
      {
        text: "I will open it. Tell me what you see.",
        silviaMsg: "I will open it, Hermes. Uncap it and tell me what you see, piece by piece. I will put them together.",
        hermesReply: [
          "Then it is you. Good. My hands are shaking, but my eyes are not.",
          "The cap is off. Eight pieces, Silvia, burnt at the edges, slid one inside another. I am laying them on the glass. Now you."
        ]
      },
      {
        text: "Open it yourself, Hermes. It is yours.",
        silviaMsg: "Open it yourself, Hermes. It is yours. You have been brave all the way here; be brave for one more cap.",
        hermesReply: [
          "Mine. Yes. All right.",
          "There. Off. It smelled of smoke, Silvia, after fifty-five years. Eight pieces. I am laying them on the glass. Help me put the sky back."
        ]
      },
      {
        text: "Ask Aurelia to open it.",
        silviaMsg: "Ask Aurelia to open it, Hermes. She carried it out of the fire. It's hers to open.",
        hermesReply: [
          "I held it out to her. She took it without a word and opened it as if she did it every morning.",
          "She tipped eight burnt pieces onto the glass, and then she looked at me, not at them. ‘There,’ she said. ‘It was only paper.’ Your turn, Silvia."
        ]
      }
    ]
  };

  S[76] = {
    hermesFinal: "Eight pieces on the glass and the lamp lit under it. Open the Peaks on your Quest Map, Silvia, and put the sky back together."
  };

  // =========================================================================================
  // 77 · Station 30 debrief: the sky of the vow, mended, and her note in the margin
  // =========================================================================================
  S[77] = {
    hermesInitial: (W) => clean([
      "It is whole, Silvia. The sky of the twenty-third of September 1970, the night I gave her the disc, lying on my table as if it had never burned.",
      W.chose(75, 0) ? "You did it with your own eyes and my hands. I never doubted the eyes."
        : W.chose(75, 1) ? "I opened it, and you mended it. I would not have managed either without the other."
        : "She opened it, and you mended it. I only held the lamp, which is about right.",
      "In the margin, in pencil, in her hand: ‘II looks to us at 41°. He never checks my sums. A.’",
      { from: 'aurelia', say: ['He never did. He trusted my sums more than his own. I was right to be proud of that.'] },
      "Forty-one degrees: from the Sandstone Sanctuary to this dome. The bearing we were missing. And one more letter: E.",
      "What do you make of it?"
    ]),
    choices: [
      {
        text: "Check her sums, Hermes. Now.",
        silviaMsg: "Check her sums, Hermes. Right now. Fifty-five years late is still not never.",
        hermesReply: [
          "I did, on the back of my glove, while she watched with her arms folded.",
          "Forty-one. To the degree. She did not say anything. She did not need to."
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
        silviaMsg: "I am going to be quiet for a minute, Hermes. You two have a moment.",
        hermesReply: [
          "Thank you, Silvia.",
          "She put her hand on the chart, over the terrace, where the two of us would have been standing. I put mine next to it. That is all. That is enough."
        ]
      }
    ]
  };

  S[78] = {
    hermesFinal: (W) => clean([
      "Three hours of watch now, the longest of the night. The lamp on the terrace has not moved once.",
      "When it ends, we go up. Keep the page “The Burnt Chart” open at the Alignment, Silvia: inner ring, middle ring, outer ring.",
      watch('three hours, and the lamp on the terrace burning')
    ])
  };

  // =========================================================================================
  // 79 · Station 31: the terrace, the Astrolabe, and the man in the mask
  // =========================================================================================
  S[79] = {
    hermesInitial: (W) => clean([
      "We are on the terrace, Silvia. Snow, stars, and the whole range white under them.",
      "The Astrolabe is on its stone pedestal in the middle, with its three rings. On the far side of it stands a man in a blackened silver mask.",
      "He does not move. He does not speak. His hands rest on the outer ring.",
      "He called you ‘the key’, in his notes. I think he is waiting for the key.",
      { ask: [
        { text: "Is he dangerous?", silviaMsg: "Is he dangerous, Hermes? Tell me the truth.",
          reply: ["He has had a whole season to harm us and has not once tried. He lit lamps where we would need them.", "I do not understand him. That is not the same thing as being afraid of him."] },
        { text: "What do the rings do?", silviaMsg: "What do the three rings do?",
          reply: ["Inner ring: this tower, by the plumb line. Middle: the Stage Tower, 354°. Outer: the Sandstone Sanctuary, 41°.", "Three lines that must meet at one point. Your page draws it."] }
      ] },
      "Aurelia has the twin disc in her pocket. She keeps her hand on it.",
      "If I talk now, I will say something foolish. Tell me how we go."
    ]),
    choices: [
      {
        text: "Walk to the pedestal. I am with you.",
        silviaMsg: "Walk to the pedestal, Hermes. Slowly. I am with you the whole way.",
        hermesReply: ["Walking. He watched me come and did not take his hands off the ring.", "I am at the Astrolabe. The plumb line first, your page says."]
      },
      {
        text: "Speak to him, Hermes.",
        silviaMsg: "Speak to him, Hermes. Ask him what he wants.",
        hermesReply: ["I asked him. He did not answer. He tilted his head toward the Astrolabe, the way you would show a guest to a chair.", "Very well. We do it his way, then: with our hands, not our mouths."]
      },
      {
        text: "Let Aurelia go first.",
        silviaMsg: "Let Aurelia go first, Hermes. She knew this terrace before any of us.",
        hermesReply: ["She went. She stopped a pace from him and looked at the mask for a long moment, and he looked back.", "Then she stepped aside and held the pedestal for me. ‘Your rings,’ she said. ‘My disc, later.’"]
      }
    ]
  };

  S[80] = {
    hermesFinal: (W) => clean([
      "I am going to stop talking now, Silvia. I want both hands and all my ears.",
      "Open the Peaks on your Quest Map. The line stays open.",
      { from: 'quiet', say: 'The line is open. Nobody on the terrace speaks.' }
    ])
  };

  // =========================================================================================
  // 81 · Station 31 debrief: the bridge, the two discs, and the Astrolabe in her hands
  // =========================================================================================
  S[81] = {
    hermesInitial: (W) => clean([
      "Silvia. Are you there? I cannot hold the wire steady. My hands will not stop.",
      "When the pin went in, the rock shook, and Aurelia held the rail and went white. When she came back she was crying, and she was not sad.",
      { from: 'aurelia', say: [
        'I remember the bridge.',
        'Autumn, at noon. The ground shook and the sky went red with sand, and smoke came out of the high turret. I went back in for his charts and for the disc.',
        'I ran the Southern Bridge with the case on my back. Three steps from him the keystone broke. I threw the case. He caught it. I did not reach him.',
        'He called my name from the edge until dark. I heard every time.'
      ] },
      "Then she laid her disc over mine on the outer ring. The three windows met over forty-one. And he lifted his hands away.",
      "The three lines crossed, the rule swung down by itself and pointed into the gorge: under the first arch of the bridge.",
      "And you lifted the Astrolabe off the pedestal. It is yours, Silvia. Two more letters with it: O and T.",
      "I caught the case and lost her. I have been carrying that case for fifty-five years. I did not know until tonight that she threw it to me."
    ]),
    choices: [
      {
        text: "The Astrolabe is yours too, Hermes.",
        silviaMsg: "The Astrolabe is yours too, Hermes. Both of yours. I am only holding it.",
        hermesReply: ["You are holding it the right way up, which is more than the man in the mask did.", "Keep it. A thing like that belongs to whoever brings it home. That is you."]
      },
      {
        text: "Aurelia, thank you for telling us.",
        silviaMsg: "Tell Aurelia thank you, Hermes. For telling us. It can't have been easy.",
        hermesReply: ["I told her. She took my hand and said, ‘It was easy. It was only far away.’", "Then she said your name, Silvia, as if she were trying it out. She likes it."]
      },
      {
        text: "Where is the man in the mask?",
        silviaMsg: "Where is the man in the mask now, Hermes? Is he still there?",
        hermesReply: ["Still there, a pace back from the pedestal, with his hands at his sides. He has not moved since he let go of the ring.", "He is looking at you. At the wire, I mean. I would swear he can see you through it."]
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
    tactical: ['You were one step ahead the whole way, so maybe you guessed.', 'I took the Astrolabe so that you would come and take it back.'],
    analytic: ['You solved everything except the one unknown I hid in plain sight.', 'Every clue was true. You only had to put them in a row.']
  };
  // The clues he left on the Stage Path (order_ashes_clues: when each one was first on her screen), in the order of the road
  const CLUES = [
    ['note1', 'A note pinned to the last mask of the gate, sealed with ash.'],
    ['feather', 'A golden feather at the foot of the mirror frame.'],
    ['intercept', 'A broken line on this wire, signed with ash.'],
    ['note2', 'The second note, in the drawer of the cylinder.'],
    ['margin_hand', 'A line in the margin of the raiders’ copy, in a slanted hand.'],
    ['chief_walk', 'Their chief on the fly gallery, with a walk I knew.'],
    ['reflection', 'A man in the hall of mirrors who never turned round.'],
    ['note3', 'The third note, on the terrace parapet of the lantern.'],
    ['s28-climb', 'A masked man climbing toward the peaks, far behind the house in the glass.']
  ];
  const when = (ms) => {
    const d = new Date(ms);
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  window.PeaksWire = {
    maskNote: () => (MASK_NOTE[tone()] || MASK_NOTE.warm).concat(['You were never only the seeker. You were always the treasure.', '◐ C.']),
    clues: () => { const c = json('order_ashes_clues') || {}; return CLUES.map((x) => ({ id: x[0], text: x[1], at: typeof c[x[0]] === 'number' ? c[x[0]] : 0 })); },
    when: when
  };

  S[82] = {
    hermesFinal: (W) => {
      const seen = window.PeaksWire.clues(), saw = seen.filter((c) => c.at).length;
      return clean([
        "He took off the mask, Silvia. With his back to us. He set it down on the empty pedestal, face up, very gently.",
        "Then he took the lamp and went down the stair into the gorge, ahead of us, and he did not turn round once. I never saw his face.",
        "Inside the mask there is a folded note, in the same slanted hand as the three notes of the Stage. The ash seal on it has been turned. It is not a circle with a line through it any more. It is our seal: half light, half shadow.",
        { from: 'sealed', say: window.PeaksWire.maskNote() },
        "I did not know, Silvia. I swear I did not know. I am an old fool with a notebook, so I opened the notebook.",
        "I have written down every sign he left us, with the hour you first saw it. Here they are, in a row, the way you would have put them.",
        seen.map((c) => (c.at ? '· ' + c.text + ' (' + when(c.at) + ')' : '· ' + c.text + ' You walked past this one.')).join('\n'),
        saw >= 6 ? "You saw nearly all of them. I saw none. That tells you which of us is the navigator."
          : "You walked past some of them, and so did I. He hid them well, in plain sight, which is the best place.",
        holds('watch_page') ? "And the page the Servant tore from his watch book, the one you carry: ‘He came down.’ I read it again tonight. I think it was never only about me." : null,
        { from: 'aurelia', say: ['The mask I knew in 1970 set fires. This one lit lamps. It is not the same man. It is only the same mask.'] },
        "The page is in your notebook now: “The Man in the Mask”. He left the lamp hanging on the stair for us. Two hours of watch, and then we go down after it.",
        watch('two hours on the terrace, the mask on the pedestal')
      ]);
    }
  };

  // =========================================================================================
  // 83 · Down into the gorge: the lamp on its hook, the door under the first arch
  // =========================================================================================
  S[83] = {
    hermesInitial: (W) => clean([
      "We went down, Silvia. A stair cut in the rock, and at every turn the lamp hung waiting on an iron hook. He moved it ahead of us each time.",
      "At the bottom, the dry river, under snow. Above us the Southern Bridge, two rows of stone arches, and the gap in the middle where the keystone was.",
      "Under the first arch, in the rock, a door of bronze with six rings and no keyhole. The lamp hangs beside it. He is gone.",
      { from: 'aurelia', say: ['I wrote about this door. I used to come down and put my ear to it. It sounded like a shell.'] },
      { ask: [
        { text: "Where did he go?", silviaMsg: "Where did the man in the mask go, Hermes?",
          reply: ["His tracks go along the riverbed, downstream, and then up a gully into the dark.", "He left the lamp. I think that was the point."] },
        { text: "How do we open it?", silviaMsg: "How does a door with no keyhole open?",
          reply: ["Your page “The Fourth Door” says it opens to a name. And Aurelia says the door must be called first, the way she calls.", "Three short, a pause, two long. You know that call, Silvia."] }
      ] },
      "Tell me what to do."
    ]),
    choices: [
      {
        text: "I have “The Fourth Door” open. Knock.",
        silviaMsg: "I have “The Fourth Door” open, Hermes. Knock her call on the bronze. Then the rings are mine.",
        hermesReply: ["My knuckles are ready, and so is the cold. Yours are the rings."]
      },
      {
        text: "Hermes, hold the lamp for me.",
        silviaMsg: "Hold the lamp up for me, Hermes. I want to see every ring.",
        hermesReply: ["Holding it high. The rings shine like six moons in a row.", "Your hands, Silvia. Mine are for the lamp tonight."]
      },
      {
        text: "Aurelia, is this the door you wrote about?",
        silviaMsg: "Ask Aurelia if this is the door she wrote about, Hermes.",
        hermesReply: ["It is. She put her ear to it again, just now, and smiled. ‘It still sounds like a shell,’ she said.", "Then she stepped back and said, ‘The key is the one she answers to.’"]
      }
    ]
  };

  S[84] = {
    hermesFinal: "We are at the door, with the lamp. Open the Peaks on your Quest Map, Silvia, and open it."
  };

  // =========================================================================================
  // 85 · Inside the Vault of the Grand Eclipse
  // =========================================================================================
  S[85] = {
    hermesInitial: (W) => clean([
      "It is warm in here, Silvia. The first warm room since the desert.",
      "The book is signed. The last line of the Book of Seekers is not empty any more.",
      "The letter is on the lectern, and the envelope with our seal beside it. I have not touched either. They are not mine to touch.",
      { from: 'aurelia', say: ['The founders shut this door before either of us was born. It was waiting for someone. It was never us.'] },
      "And on the ceiling, a new constellation. It was not there when the founders shut this door. It has your name under it.",
      "I do not know what to say, which you will agree is new."
    ]),
    choices: [
      {
        text: "Thank you, Hermes. For everything.",
        silviaMsg: "Thank you, Hermes. For every step. For letting me walk them with you.",
        hermesReply: ["No, Silvia. Thank you. I walked. You saw.", "That is the whole of it. That is the whole of the Order, now that I think of it."]
      },
      {
        text: "What will you two do now?",
        silviaMsg: "What will you two do now, Hermes? You and Aurelia.",
        hermesReply: ["Sweep the dome. Turn the mirrors round. Put the case back on the shelf.", "And on clear nights, go up to the terrace and check her sums. All of them. Every one."]
      },
      {
        text: "Read me the last line of the Book.",
        silviaMsg: "Read me the last line of the Book of Seekers, Hermes.",
        hermesReply: ["Hermes, surveyor, 1970. Aurelia, keeper of the charts, 1970.", "And under them, with the half-light seal at the start of the line: your name, in your hand, and this year."]
      }
    ]
  };

  S[86] = {
    hermesFinal: (W) => clean([
      "The lamp is burning down, Silvia, and I find I do not mind.",
      "This wire will stay open. If you come back, the dome will be swept, the mirrors will face the right way, and there will be tea, terrible tea, but tea.",
      "The Order thanks its Keeper. So does an old surveyor who forgot his own name for fifty-five years, and found it in yours.",
      "Goodnight, Silvia. Over, and not out."
    ])
  };
})();
