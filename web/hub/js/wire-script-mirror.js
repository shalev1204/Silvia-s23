window.WIRE_SCRIPT = window.WIRE_SCRIPT || {};
// Field Wire script, steps 45 to 68: the upper rooms of Tower III, from the Automaton Orchestra to the Stage of the Mirror Speaker
// (Stations 23 to 28). Format: see hub/js/hub-core.js, "The script of the Field Wire". Four steps for each room: the departure
// with her replies, the way in, the balance after the room, and the close of the day (A-48).
// Every room also has a form of its own on the wire (A-61; the voices are in hub-core.js, wireSeq): the orchestra's answer comes as a
// tune she can play (47), Hermes reports live from the fly gallery (50), Aurelia writes in her own hand from the Shadow Theatre on
// (55, 56, 57, 64), the glass repeats Hermes backwards (58), and at the end the line goes quiet and the Mirror Speaker writes (67).
// Between two rooms the line marks the interval, as the candles of Tower III burn down.
// The axis of these talks (A-48): Hermes doubts, Aurelia remembers in pieces, and Silvia decides. Each of her answers leans on one
// of them, or on herself; the lean is kept by the save (her picks) and Hermes feels it at the end of the Stage Path.
// Canon kept here: the Mirror Speaker is only ever reflected; the leader of the Ashes is never named and never harms anyone;
// the city and the house in the mirror are never written in plain letters (the Living Mirror holds them, reflected).
(function () {
  'use strict';
  const S = window.WIRE_SCRIPT;
  const clean = (list) => list.filter(Boolean);
  const interval = (what) => ({ from: 'quiet', say: 'Interval · ' + what });
  const has = (k) => { try { return localStorage.getItem(k) === 'true'; } catch (e) { return false; } };
  const clue = (id) => { try { return !!(JSON.parse(localStorage.getItem('order_ashes_clues') || '{}') || {})[id]; } catch (e) { return false; } };

  // Which way each of her answers leans (h: she steadies Hermes's doubt, a: she trusts Aurelia's memory, s: she decides alone).
  const LEAN = {
    45: ['s', 'a', 'h'], 47: ['h', 'a', 's'],
    49: ['s', 'a', 'h'], 51: ['a', 's', 'h'],
    53: ['s', 'a', 'h'], 55: ['a', 'h', 's'],
    57: ['s', 'h', 'a'], 59: ['h', 's', 'a'],
    61: ['s', 'a', 'h'], 63: ['a', 's', 'h'],
    65: ['s', 'h', 'a']
  };
  const lean = (W) => {
    const n = { h: 0, a: 0, s: 0 };
    Object.keys(LEAN).forEach((k) => { const c = W.choice(+k); if (c != null && LEAN[k][c]) n[LEAN[k][c]]++; });
    return n.s >= n.h && n.s >= n.a ? 's' : n.a > n.h ? 'a' : 'h';
  };
  const where = () => (window.StageMirror && window.StageMirror.reflectedName ? window.StageMirror.reflectedName() : '');

  // =========================================================================================
  // 45 · Station 23: the little door of the gallery, a stair going up, and a tune Aurelia half remembers
  // =========================================================================================
  S[45] = {
    hermesInitial: (W) => clean([
      "Morning, Silvia. Behind the little door of the gallery there is a stair, and for once it goes up.",
      W.chose(43, 2) ? "Aurelia was humming as she climbed. The same tune she whispered toward the east end, I am almost sure."
        : "Aurelia was humming as she climbed. A tune with no words, very old.",
      "Halfway up she stopped and said: ‘The dome turned. The whole roof of the observatory turned, and I held the rail and laughed.’",
      "Then nothing more. She remembers the way a candle comes back on: a flicker, then dark.",
      { ask: [
        { text: "Does she know this stair?", silviaMsg: "Does Aurelia know this stair, Hermes?",
          reply: ["Her hand finds the loose step before her foot does. So, yes. Some part of her knows it."] },
        { text: "What do you hear up there?", silviaMsg: "What can you hear at the top of the stair?",
          reply: ["Ticking. A great many clocks, not one of them agreeing with the others.", "And under the ticking, very faint, a tune that stops after six notes."] },
        { text: "Did you sleep, Hermes?", silviaMsg: "Did you sleep at all on that cold floor, Hermes?",
          reply: ["Three hours, on the stone. My spine has opinions this morning, and it shares them with every step."] }
      ] },
      "At the top there is a door with a lute carved on it. Aurelia put her palm flat on the lute and went quiet.",
      "Your pages, Silvia: “The Alpine Memories” is hers, from the observatory, and “The Automaton Orchestra” is the room behind this door.",
      "I would like to open it. I would like even more to know what is waiting behind it. Tell me how we go in."
    ]),
    choices: [
      {
        text: "I have “The Automaton Orchestra” open. Go in.",
        silviaMsg: "I have “The Automaton Orchestra” open in front of me. Go in, Hermes. I am with you.",
        hermesReply: [
          "Then in we go. The door is not locked; it is only heavy, like everything the Order built.",
          "The ticking gets louder with every step. Stay on the wire, Silvia: you read the page, and I will be the hands."
        ]
      },
      {
        text: "Ask Aurelia what the lute means.",
        silviaMsg: "Ask Aurelia what the lute on the door means to her.",
        onPick: (W) => W.hint('s23-score', 1),
        hermesReply: [
          "I asked. She traced the strings with one finger and said: ‘He played backwards to make me laugh. The last note first.’",
          "Who played, I asked. She looked at me as if I were a stranger who had asked a rude question. Then she smiled, and it was gone.",
          "Your page says the same thing in its own way, Silvia: read the song from the opposite rim, from the last measure to the first."
        ]
      },
      {
        text: "You go first, Hermes. You can do this.",
        silviaMsg: "You go first, Hermes. You can do this. You have done harder things this month.",
        hermesReply: [
          "Harder things, yes. Stranger ones, no. I keep thinking this tower knows me better than I know it.",
          "But you are right: an old man who waits at every door never sees the room. In I go.",
          "If I start to talk nonsense to the clocks, Silvia, tell me so."
        ]
      }
    ]
  };

  S[46] = {
    hermesFinal: (W) => {
      const c = W.choice(45);
      return clean([
        "We are inside. A music room with a little stage of red velvet, and on it three musicians made of pear wood and brass, under dust sheets.",
        "A lutenist, a flautist and a woman at a dulcimer. Their faces are painted, and very calm. Their hands wait in the air.",
        "Under the front of their stage a great bronze cylinder lies on its side, as long as a cart, over a row of six bells. It is covered in little holes, and almost every hole is empty.",
        c === 1 ? "Aurelia has not stopped looking at the lutenist. ‘The last note first,’ she said again, to nobody."
          : c === 2 ? "I went first, as you said. The lutenist turned its head to look at me. I did not scream. I may have squeaked."
          : null,
        "The raiders pulled the pins out of the cylinder, Silvia, every one, and the orchestra cannot play a note without them.",
        "Open Path III on your Quest Map and stand with me at the cylinder. Keep the page “The Automaton Orchestra” close."
      ]);
    }
  };

  // =========================================================================================
  // 47 · Station 23 debrief: the orchestra plays, the second note sealed with ash, Fragment IV and the Lutenist's Key
  // =========================================================================================
  S[47] = {
    hermesInitial: (W) => clean([
      "They played, Silvia. All three. The lute, the flute and the dulcimer, the mirrored song from end to beginning.",
      "When the final note died away, the pear-wood dulcimer player dipped her hammers in a slow bow — aimed straight toward this wire, as if she knew whose hands set the brass.",
      "I held the mouthpiece up to the six bells for an encore. Keep this beside you, Silvia.",
      { tune: 'EDACAF', label: 'The answer of the orchestra, on its six bells' },
      "Aurelia sang softly underneath them — no lyrics, just the melody — and on that final note she stopped dead as if somebody had murmured her own name from the wings.",
      { ask: [
        { text: "How did fifty-year-old clockwork sound?", silviaMsg: "Honest answer, Hermes — was the concert any good?",
          reply: ["Slightly wheezy on the flute, outrageously out of pitch on one reed, and altogether breathtaking.", "Fifty-five winters in the dark would make anyone’s chest rattle a bit."] },
        { text: "Check on Aurelia — why did she freeze?", silviaMsg: "Is Aurelia alright? You said she went quiet on the last note.",
          reply: ["Sitting on the crimson stage lip with her eyes shut, listening to the dust settle.", "She says the air still remembers who used to wind it. I didn’t rush her."] },
        { text: "Wait — where were all the brass pins?", silviaMsg: "Where did the raiders dump the orchestra pins?",
          reply: ["Neat as buttons inside a burlap sack by the side door. Not one bent, not one tossed down a stairwell.", "They dismantled the song so someone would have to re-assemble it, Silvia — not to break it. Thieves don’t bag up spare pins."] }
      ] },
      "As the melody finished, the great cylinder turned one quarter-turn on its own and popped open a secret end drawer. Inside rested Fragment IV: a bronze winged horse, rearing.",
      "Under the lutenist’s wooden stool glinted an old brass winding key shaped like a lute — dropped there around 1971. Straight into my coat.",
      "Pinned under the fragment waited another smoke-scented slip sealed in ash. Six words, slanted ink: ‘You were never only the seeker.’",
      "Three mysteries on velvet and one puzzled old surveyor. Pick where we pull the thread."
    ]),
    choices: [
      {
        text: "Second note: who keeps writing straight to me?",
        silviaMsg: "Two notes now, both to me: ‘Let her through’, and now ‘You were never only the seeker.’ Who is watching us, Hermes?",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note2'); },
        hermesReply: [
          "Same crisp, slightly slanted penmanship as at the gate. Aurelia says nobody else uses that broken-circle ash seal.",
          "‘Never only the seeker.’ Think about that phrasing, Silvia. He isn’t warning a stranger away. He is telling you something about yourself.",
          "First he bags the clockwork pins gently so nothing snaps; now he leaves notes about who you really are to him. Straight into my breast pocket with the first note."
        ]
      },
      {
        text: "Aurelia knew every bar of that tune.",
        silviaMsg: "Don’t skim past that, Hermes — Aurelia knew that song before the drum even turned. Ask her where she heard it.",
        hermesReply: [
          "She tilted her chin toward the ceiling and answered softly: ‘The observatory dome. You used to play it backwards on the small chamber organ just to watch me laugh.’",
          "Me, Silvia. I couldn’t carry a tune in a bucket now, and I remember zero chamber organs — yet there it sits on your page “The Alpine Memories”, dated beside a flower from 23 September.",
          "She is remembering our life one measure at a time, and waiting patiently for my thick skull to catch up."
        ]
      },
      {
        text: "Keep the Lutenist’s Key round your neck.",
        silviaMsg: "Don’t pocket that key loose, Hermes. Tie it round your neck — the Order’s clockwork isn’t done with us yet.",
        hermesReply: [
          "Looping it onto the cord beside my old compass key right now. Oddest thing: the brass feels warm in my palm.",
          "Aurelia nodded once: the Order’s old workshops cut every master pinion on the same gauge. A key that wakes a sleeping lutenist can wake machinery higher up.",
          "You call every move two rooms ahead of my doubts, Silvia. It is remarkably soothing to travel with someone sharper than me."
        ]
      }
    ]
  };

  S[48] = {
    hermesFinal: (W) => {
      const c = W.choice(47);
      return clean([
        interval('the music room winds down'),
        "We set down in the velvet orchestra pit beneath the motionless trio. Every hour on the hour the wooden lutenist swivels its painted head once to check the room, then clicks back.",
        c === 0 ? "I held both ash notes side by side under the lantern. Same ink. Same steady hand. Someone out there is counting the rooms with you."
          : c === 1 ? "Aurelia whispered the melody forward once before she slept. I lay staring at the dark ceiling trying to remember how an organ keyboard feels beneath cold fingers."
          : c === 2 ? "The brass lute key hangs warm against my sternum. Someone oiled its bit long before we reached the gate."
          : null,
        "Stop — look up! The wooden lutenist just clicked halfway round without the hour striking, and stared straight at the ceiling beams above us. Far overhead in the dark rigging, iron chains groaned once… and something metal glinted like a knife.",
        "Fragment IV shines in the mirror on Path III — that bronze winged horse rearing in gold. Whatever waits above the ceiling isn’t sleeping."
      ]);
    }
  };

  // =========================================================================================
  // 49 · Station 24: the ropes above the stage, the iron curtain, and the page of the Ashes
  // =========================================================================================
  S[49] = {
    hermesInitial: (W) => clean([
      "Silvia, wake up. The ropes have been creaking all night, and at dawn I understood why.",
      "The Ashes are up in the fly tower, above the stage, cutting the ropes one by one. Each cut lets the iron curtain drop a little lower.",
      "When it touches the boards the stage is sealed, and the rooms beyond it with it. They are not trying to hurt us. They are trying to shut a door.",
      { ask: [
        { text: "How long do we have?", silviaMsg: "How long before the curtain is down?",
          reply: ["One rope every half minute or so. Aurelia counted. She always counts."] },
        { text: "Why shut us out now?", silviaMsg: "Why would they shut the stage now, after holding doors open for us?",
          reply: ["I have asked myself that all night.", "Perhaps they want us to earn the next room. Perhaps they want time. Perhaps both."] },
        { text: "Is anyone up there hurt?", silviaMsg: "Is anyone up there in danger, Hermes? Those ropes are high.",
          reply: ["They move up there like sailors. Whoever trained them trained them well.", "The only one in danger is my pride."] }
      ] },
      "Your page “The Ashes Before Christ” is about them, Silvia. Their seal, their fire, a golden feather in cold embers, and a note that calls you the key.",
      "And “The Fly Tower” is the machine itself: the plumb-bob, the cradle, the sacks and the iron. Aurelia says she knows it. ‘I loaded that cradle once,’ she says, ‘in a hurry.’",
      "We have to go up before the curtain comes down. Tell me how."
    ]),
    choices: [
      {
        text: "Both pages are open. Climb.",
        silviaMsg: "I have “The Fly Tower” and “The Ashes Before Christ” open. Climb, Hermes. Now.",
        hermesReply: [
          "Climbing. The ladder is older than I am, and it complains more.",
          "You watch the page; I will watch my feet. If I fall, Silvia, it will be with great dignity."
        ]
      },
      {
        text: "Ask Aurelia about the cradle.",
        silviaMsg: "Ask Aurelia what she remembers about loading the cradle.",
        onPick: (W) => W.hint('s24-level', 1),
        hermesReply: [
          "She closed her eyes. ‘The needle first. If the needle is wrong, the teeth bite and nothing moves. Then the weights, until they weigh what the curtain weighs.’",
          "That is your page, word for word: set the balance first, weigh the cradle second. She does not know she is quoting it.",
          "She does not remember why she was in a hurry. I think I would rather not guess."
        ]
      },
      {
        text: "Let me handle the clock. You just climb.",
        silviaMsg: "Leave the clock to me, Hermes. Don’t look down, don’t look at the curtain. Just climb.",
        hermesReply: [
          "Yes, captain. Not looking down. Not looking at the curtain. Looking at a rung, and then at the next rung.",
          "My hands are shaking, Silvia, but they are holding on. That will have to be enough."
        ]
      }
    ]
  };

  S[50] = {
    hermesFinal: (W) => {
      const c = W.choice(49);
      return clean([
        "We are on the fly gallery, high over the stage. Ropes everywhere, like the rigging of a ship that sank on dry land.",
        "On the west side the counterweight cradle hangs empty, and beside it a clinometer on a bronze arc, its plumb-bob swinging.",
        { from: 'live', say: ["East gallery. Hoods. A knife.", "Another rope gone. The curtain is down a hand’s breadth.", "I am at the west cradle. Say when."] },
        c === 2 ? "I am not looking at the curtain. You told me not to. I can hear it, though."
          : c === 1 ? "Aurelia has gone straight to the cradle and put her hand on its chain, as if greeting an old horse."
          : null,
        "Open Path III on your Quest Map, Silvia, and be quick: the curtain will not wait for us."
      ]);
    }
  };

  // =========================================================================================
  // 51 · Station 24 debrief: the curtain rises, the Ashes go up into the dark, Aurelia's tally on the cradle, Fragment V
  // =========================================================================================
  S[51] = {
    hermesInitial: (W) => clean([
      "The curtain is up, Silvia. The cradle took the weight, the ratchet let go, and the whole iron wall rose like a theatre breathing in.",
      has('order_fly_tower_chief') || clue('chief_walk')
        ? "And their leader. You made me hold up the raiders’ survey, and he stopped on the far gallery and looked at it a long moment. Then he walked away. That walk. I know that walk, Silvia, and I cannot think from where."
        : "The Ashes went up the ladders into the dark of the roof, quick and quiet. Not one of them looked back.",
      { ask: [
        { text: "Did they get away?", silviaMsg: "Did they get away, Hermes?",
          reply: ["Through a hatch in the roof, into the morning. They left the knives behind, neatly, in a row.", "Tidy people. It is getting on my nerves."] },
        { text: "Are your hands all right?", silviaMsg: "Are your hands all right? The ropes must have burned.",
          reply: ["Two blisters and a splinter. Aurelia took the splinter out with a hairpin and no sympathy at all."] },
        { text: "What weighed the curtain?", silviaMsg: "How did you know what the curtain weighed?",
          reply: ["You read it to me from the plate on the curtain, Silvia, as calm as a clerk. I only loaded the sacks."] }
      ] },
      "Then Aurelia found chalk marks on the side of the cradle. A little tally, four strokes and a cross, and a date: 1970. Her hand. She knew it before she read it.",
      "Fragment V was wedged in the cradle’s pulley, a stair of white stone under a lamp. And the brass plumb-bob of the clinometer came away in my hand when the ratchet released.",
      "Three things again, Silvia, and I am too tired to be clever about any of them. You choose."
    ]),
    choices: [
      {
        text: "Ask Aurelia about the tally.",
        silviaMsg: "Ask Aurelia about her chalk marks. What was she counting in 1970?",
        hermesReply: [
          "Sacks, she says. She was loading the cradle alone, at night, while the ropes above her burned. Four sacks and an ingot, and she counted them so her hands would not shake.",
          "Then she looked at me and said: ‘You were not there. You were supposed to be there.’",
          "I do not know what I was supposed to be at, Silvia. I have been trying for fifty years not to know."
        ]
      },
      {
        text: "Keep the plumb-bob. It knows straight down.",
        silviaMsg: "Keep the plumb-bob, Hermes. Something that always knows straight down will be useful.",
        hermesReply: [
          "It is in my coat, with the key. My coat is turning into a museum.",
          "You are right, though. Every tower of the Order was built true to a plumb-line. When we reach the last one, we may want to know which way is down.",
          "You are planning further ahead than I am, Silvia. That used to be my job."
        ]
      },
      {
        text: "Hermes, sit down and breathe.",
        silviaMsg: "Hermes, sit down for a moment and breathe. You climbed a whole tower.",
        hermesReply: [
          "Sitting. Breathing. The boards up here are warm from the morning sun through the hatch.",
          "I thought the curtain would beat us. For a moment I thought: here is the room where I am too old. And then you said ‘ingot’, and I picked up the ingot.",
          "Thank you, Silvia. I mean it."
        ]
      }
    ]
  };

  S[52] = {
    hermesFinal: (W) => {
      const c = W.choice(51);
      return clean([
        interval('the iron curtain is up'),
        "We sit dangling our boots over the fly gallery rail like two truants hiding from the caretaker. Far below, the empty stage breathes cold draft air through the wings.",
        c === 0 ? "Aurelia drew out her chalk and quietly added a fifth tally stroke beside 1970. ‘You showed up this time,’ she told nobody."
          : c === 1 ? "The brass plumb-bob hangs quiet from my thumb, pointing true north-down with calm arrogance."
          : c === 2 ? "Still breathing steadily, Captain. Oddly enough, the altitude gets easier once the iron stops falling."
          : null,
        "Wait — look down behind the left proscenium wing! One by one, without anyone striking a match, three brass oil lamps on a hidden rail just flared to life in the dark — and beside the prompter’s box sits a ceramic cup that wasn’t there five minutes ago, still rising with faint steam.",
        "Fragment V gleams in the mirror: that white stone stair lit from above. Five of nine. Whoever poured that tea is already waiting backstage."
      ]);
    }
  };

  // =========================================================================================
  // 53 · Station 25: the shadow stage, three lamps, and the disc of the vow
  // =========================================================================================
  S[53] = {
    hermesInitial: (W) => clean([
      "Silvia, behind the stage there is a smaller one: three rows of benches, a linen screen rolled up under the arch, and three oil lamps on an iron rail, cold. Nobody has lit them in a long time.",
      "Aurelia sat in front of the screen for a long time without speaking. Then she said: ‘We made a promise here. With a disc.’",
      "Your page “The Disc and the Vow” shows a bronze disc with twenty-four spokes and three little windows. Aurelia looked at it for a long time and said nothing at all.",
      "And I engraved one too. The one with twenty-four stars that you set true in the Oracle’s chamber. I did not know there were two.",
      { ask: [
        { text: "Two discs?", silviaMsg: "Two discs, Hermes? Why two?",
          reply: ["She will not say. She only smiled, the way she does when she already knows the end of a story.", "I have learned not to ask her twice."] },
        { text: "What is on the screen?", silviaMsg: "What is on the white screen?",
          reply: ["Nothing yet: it is still rolled up. The Ashes came through here and threw the three brass figures down on the boards: a crescent moon with a face, a tower with battlements, and a masked stranger in a plumed hat."] },
        { text: "Is she sad?", silviaMsg: "Is Aurelia sad, Hermes?",
          reply: ["No. She is listening very hard to something only she can hear.", "I have stopped trying to listen with her. I hold her coat."] }
      ] },
      "And “The Shadow Theatre” is the stage itself, Silvia. Its seal is printed on the page: the door will want it before it lets us play.",
      "Tell me how we begin."
    ]),
    choices: [
      {
        text: "The seal is ready. Let’s play the scenes.",
        silviaMsg: "I have “The Shadow Theatre” and its seal ready. Let’s play the scenes, Hermes.",
        hermesReply: [
          "Then we are a company of two old actors and one invisible director. The lamps are warm.",
          "Tell me where to put the moon, Silvia, and I will put it there."
        ]
      },
      {
        text: "Ask Aurelia about the vow.",
        silviaMsg: "Ask Aurelia what the vow was. The one with the disc.",
        onPick: (W) => W.hint('s25-set', 1),
        hermesReply: [
          "She says it was a word. One word, which the shadows spoke when the tower and the moon stood together.",
          "She does not remember the word. ‘I will see it again,’ she says, ‘when the light passes through.’",
          "Your page says the same: hold it to the flame, and the light reads both faces at once. I would not have believed it, before this tower."
        ]
      },
      {
        text: "You made a disc, Hermes. Remember it.",
        silviaMsg: "You engraved a disc for her, Hermes. Try to remember why.",
        hermesReply: [
          "I am trying. I remember the burin, and the brass, and a cold room. I remember wanting it to be perfect.",
          "I do not remember giving it to her. I remember the bridge, and after the bridge nothing for a very long time.",
          "Help me remember the rest by doing it, Silvia. Perhaps my hands know what my head forgot."
        ]
      }
    ]
  };

  S[54] = {
    hermesFinal: (W) => {
      const c = W.choice(53);
      return clean([
        "We are at the shadow stage. The three lamps hang cold on their rail, and the brass figures lie where the Ashes threw them.",
        "Tell me where each lamp hangs and where each figure stands, Silvia, and we will see what the light makes of them.",
        c === 1 ? "Aurelia has sat down on the first bench, very straight, as if the play were about to begin. She is smiling."
          : c === 2 ? "My hands keep reaching for the tower figure before I tell them to. Perhaps they do remember."
          : null,
        "Open Path III on your Quest Map, Silvia, and set the scenes with me. Keep “The Shadow Theatre” and “The Disc and the Vow” close."
      ]);
    }
  };

  // =========================================================================================
  // 55 · Station 25 debrief: the word of the vow, the Twin Disc, Aurelia's second letter, Fragment VI
  // =========================================================================================
  S[55] = {
    hermesInitial: (W) => clean([
      "ALWAYS, Silvia. When the tower and the crescent stood together, the shadows said ALWAYS.",
      "Aurelia read it aloud before you typed it. Then she sat down on the boards and laughed and cried at the same time, which I have only ever seen her do once before.",
      "She is asking for the wire, Silvia. She has never asked before. I am giving it to her.",
      { from: 'aurelia', say: [
        "Silvia. This is Aurelia. He is holding the lamp for me and pretending not to read.",
        "‘You were always the treasure.’ That was the vow. He said it, and I cast it in bronze so that he could never take it back.",
        "You found the word before I did. Thank you for bringing it back to me."
      ] },
      "She has given the wire back. She wrote faster than I do, and I did not read a word. Almost not a word.",
      { ask: [
        { text: "And you, Hermes?", silviaMsg: "And you, Hermes? What did you feel?",
          reply: ["As if someone had read me a letter I wrote fifty years ago and never posted.", "I am going to need a minute, Silvia."] },
        { text: "Hold her hand.", silviaMsg: "Hold her hand, Hermes. Don’t say anything clever.",
          reply: ["I am holding it. I said nothing clever. I said nothing at all, which is a first."] },
        { text: "Does she remember more?", silviaMsg: "Does she remember more now?",
          reply: ["The cold room. The burin. Me, younger, with ink on my cuffs.", "Not the bridge. She stops before the bridge, every time, as if there were a wall there."] }
      ] },
      "The bronze disc in the hood of the prompter’s box turned once, and the hood lifted. Inside, on a fold of old linen, lay Fragment VI: a fountain with snow on its rim.",
      "The disc came free in Aurelia’s hand. On its back, scratched small: “A. · Autumn 1970”. The twin of mine, Silvia, cast by her in bronze. She never told me. She put it in my hand without a word.",
      "A letter, too, in her old hand, from September 1970. It is in your Chronicles now.",
      "Every piece of our life is suddenly sitting on one table, Silvia. What do I touch first?"
    ]),
    choices: [
      {
        text: "Let Aurelia keep the twin disc.",
        silviaMsg: "Put that bronze disc right back in Aurelia’s hands, Hermes. She kept it hidden fifty-six years — let her choose when it leaves.",
        hermesReply: [
          "I tried. She closed both my scarred knuckles around it: ‘Two discs, one sky. Wait until both towers face north again.’",
          "So I carry hers beside mine, Silvia — borrowed, never owned.",
          "Notice how you always hand the choice back to her? She catches every time you do."
        ]
      },
      {
        text: "You promised her ‘always’. Tell her again.",
        silviaMsg: "Don’t hide behind brass, old man. You told her ‘always’ once — whisper it to her now.",
        hermesReply: [
          "Silvia, I am eighty-two years old and standing under dusty stage curtains…",
          "…I said it. Under my breath. Just loud enough for two.",
          "Ask me nothing else about what happened next. Some moments don’t belong to a copper wire."
        ]
      },
      {
        text: "Let me break the seal on her letter first.",
        silviaMsg: "Hold still — I want to break the wax on her September 1970 letter in Chronicles first.",
        hermesReply: [
          "Yours to break. She wrote those lines for me and folded them against a fire, yet you were the one who unlocked the box.",
          "I haven’t sneaked a single glance. Go read what she hid from my stubborn corrections.",
          "Take your time, navigator. The three shadow lamps aren’t going out yet."
        ]
      }
    ]
  };

  S[56] = {
    hermesFinal: (W) => {
      const c = W.choice(55);
      return clean([
        interval('three lamps burn low'),
        "Aurelia refuses to leave the tiny shadow stage tonight, so we spread our coats in the front row while the crescent and tower shadows hold steady on white linen.",
        c === 1 ? "Every time I glance over, Aurelia looks at me as though fifty-five vanished winters just folded neatly out of sight."
          : c === 0 ? "Her twin bronze disc sits tucked beside my watch. They don’t hum like mirror glass — they rest against each other as if machined from one billet."
          : c === 2 ? "Tell me the instant you read her letter, Silvia. I haven’t stopped wondering what she didn’t want me to correct."
          : null,
        "Hold still — look through the crack behind the left wing! Across a corridor lined floor-to-ceiling with dark mirrors, a single hooded silhouette is strolling away holding a brass lantern… keeping his stride slow, matching our pace so we don’t miss the threshold.",
        "Fragment VI glints in the mirror: that snow-rimmed fountain. Six of nine. That hall of mirrors opens the second our three lamps go dark.",
        { from: 'aurelia', say: "Good night, Silvia. Remind him he snores in F sharp — he insists it’s baritone." }
      ]);
    }
  };

  // =========================================================================================
  // 57 · Station 26: the hall of glass, and the doctrine of the Mirror Speaker
  // =========================================================================================
  S[57] = {
    hermesInitial: (W) => clean([
      "Silvia, beyond the wings there is a hall made of mirrors. Corridor after corridor, all of them us, all of them wrong.",
      "In 1998 I came as far as this door, alone, and wrote on the page you hold: ‘Do not look for your own face in the mirror.’ I do not remember why.",
      "Your page “The Doctrine of the Mirror Speaker” has my note and hers. And “The Hall of Mirrors” is the plan: twenty paces from the West gate to the inner chamber.",
      { ask: [
        { text: "Why didn’t you go in, in 1998?", silviaMsg: "Why didn’t you go in, Hermes, in 1998?",
          reply: ["I saw myself in the first mirror, old and alone, and I turned round.", "That was the whole story, and I am not proud of it."] },
        { text: "Is the Speaker here?", silviaMsg: "Is the Mirror Speaker in the hall?",
          reply: ["Not that I can see. Aurelia says she shows herself only at the end of a hall like this, and only in the glass.", "I am not sure that is a comfort."] },
        { text: "Can you see the raiders?", silviaMsg: "Can you see the raiders in there?",
          reply: ["Not yet. Aurelia says they went through before us and took something with them. She did not say what.", "I am trying very hard not to turn round."] }
      ] },
      { from: 'aurelia', say: [
        "I remember this hall the way one remembers a dream, Silvia. The right way is the one where his shadow walks in front of him.",
        "I will stand at the gate with my lamp and count. You tell him where to put his feet."
      ] },
      "I do not trust my eyes in there, Silvia. How do we go in?"
    ]),
    choices: [
      {
        text: "I have the plan. Walk where I say.",
        silviaMsg: "I have “The Hall of Mirrors” open. Walk where I say, Hermes, and look at the floor.",
        hermesReply: [
          "At the floor. Not at the glass. At the floor.",
          "You are the eyes, Silvia. I will be a pair of very obedient boots."
        ]
      },
      {
        text: "You turned back once. Not this time.",
        silviaMsg: "You turned back at this door once, Hermes. Not this time. I am here.",
        hermesReply: [
          "No. Not this time.",
          "It is strange: the old man in the first mirror looks less alone today. There is a lamp behind him, and a woman with her hand on his shoulder.",
          "In we go."
        ]
      },
      {
        text: "Let Aurelia guide you. She remembers.",
        silviaMsg: "Let Aurelia guide you, Hermes. She remembers the way, even if only in pieces.",
        onPick: (W) => W.hint('s26-west', 1),
        hermesReply: [
          "She will not come in. She will stand at the West gate with her lamp held high and count my paces out loud. ‘Never the corridor that shows your eyes,’ she said. ‘Only the one that shows the lamps behind you.’",
          "That is your page again, Silvia. She learned it here, before it was ever printed.",
          "She will count, and you will check her. Between the two of you I might even get through."
        ]
      }
    ]
  };

  S[58] = {
    hermesFinal: (W) => {
      const c = W.choice(57);
      return clean([
        "We are at the West gate of the hall. My candle is in a hundred mirrors, and so am I, and so is she.",
        { from: 'echo', say: "We are at the West gate of the hall." },
        "That last one was not mine, Silvia. The glass sent it after me. If a line ever reaches you backwards, it came out of a mirror.",
        "Twenty paces, Aurelia says. Not one more, and not one less.",
        c === 1 ? "The old man in the first mirror is still there. I nodded to him. He nodded back. We have an understanding."
          : c === 2 ? "Aurelia is at the West gate with her lamp up, counting under her breath before I have even moved."
          : null,
        "Open Path III on your Quest Map, Silvia, and walk me through. Twenty paces. Keep “The Hall of Mirrors” open."
      ]);
    }
  };

  // =========================================================================================
  // 59 · Station 26 debrief: the man in the glass, the golden feather, Fragment VII
  // =========================================================================================
  S[59] = {
    hermesInitial: (W) => clean([
      "We are through, Silvia. Twenty paces, and every one of them yours.",
      "Past the silver line, where the raiders had carried off the lanterns, a man in a dark cloak walked ahead of me. In the glass only, Silvia: the corridor itself was empty. He never once turned.",
      "He went along the north wall into one of the mirrored alcoves, and there he was gone. My twentieth pace landed on the threshold of the chamber, and across it lay a golden feather.",
      { ask: [
        { text: "Was it the leader of the Ashes?", silviaMsg: "Was it him, Hermes? The leader of the Ashes?",
          reply: ["A masked man in the glass, walking the way he wanted us to walk. I would say yes, if mirrors ever told the truth.", "He was showing us the way, Silvia. Again."] },
        { text: "Did you see his face?", silviaMsg: "Did you see his face?",
          reply: ["Never. Only his back, his hood and the way he walked.", "I have seen that walk before. I wish I knew where."] },
        { text: "Pick up the feather.", silviaMsg: "Pick up the feather, Hermes. Carefully.",
          reply: ["I did. It is light as nothing and warm as a hand.", "It has a twin: the golden feather in your satchel since the very first day. I am sure of it."] }
      ] },
      "Fragment VII stood on a stone pedestal in the chamber, in front of a great mirror: a green copper roof under snow. For a moment a woman in grey was in that mirror, drawing one straight line on the glass. When I turned round, there was nobody.",
      "Seven of nine, Silvia. On your page I wrote, in 1998, ‘Only the light and the stage remain.’ I did not know then that I was writing to you."
    ]),
    choices: [
      {
        text: "He is not your enemy, Hermes.",
        silviaMsg: "He is not your enemy, Hermes. He keeps showing us the way.",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('reflection'); },
        hermesReply: [
          "He stole the Astrolabe, Silvia. He took it from my own hands.",
          "And then he held every door. He hid the music instead of breaking it. He walked ahead of us in the glass so we would not lose our way.",
          "All right. Not my enemy. Not yet my friend. I will settle for ‘a man I need to meet’."
        ]
      },
      {
        text: "Keep the feather for me.",
        silviaMsg: "Keep the feather for me, Hermes. I want it.",
        hermesReply: [
          "It is yours. I have put it between the pages of my journal, where it cannot bend.",
          "Aurelia says a feather like that makes a good quill. ‘For signing something important,’ she said, and would not say what.",
          "You decide what is worth keeping before I have even noticed it, Silvia."
        ]
      },
      {
        text: "Ask Aurelia about the black glass.",
        silviaMsg: "Ask Aurelia about the black glass by the chamber door.",
        hermesReply: [
          "She would not go near it. ‘It shows no candle, so it looks like a way,’ she said. ‘It is the only lie in the hall that does not show you your own face.’",
          "She says the Order set it by the door on purpose, for whoever had learned to trust the glass that shows nothing.",
          "Then she said my name, my real name, very softly, and walked out of the chamber before I could answer."
        ]
      }
    ]
  };

  S[60] = {
    hermesFinal: (W) => {
      const c = W.choice(59);
      return clean([
        interval('the glass is dark'),
        "We make camp inside the inner mirror chamber — strictly with our backs pressed against the stone wall so nobody in the glass watches us blink.",
        c === 0 ? "‘Not yet my friend — a man I need to meet.’ Look at the scoreboard, Silvia: he robbed my dome in September, has never once harmed us, and led us past every false mirror in a labyrinth."
          : c === 1 ? "Every time I slip that twin golden feather between my journal pages, the paper smells faintly of woodsmoke and frost."
          : c === 2 ? "She spoke my true name — the one I buried under mountain dust in 1971 — and for five seconds I stood twenty-seven years old again."
          : null,
        "Wait — tilt your chin up! High above the dark proscenium, somewhere inside the lantern cupola thirty paces overhead, cut quartz prisms just groaned and clicked half a notch… throwing one narrow blade of amber light across our ceiling like a signal flare.",
        "Fragment VII locks into the mirror: a green copper roof dusted with snow. Seven of nine. Only two shards left between us and the WHERE."
      ]);
    }
  };

  // =========================================================================================
  // 61 · Station 27: the lantern in the dome, the iron pin of 1970, the terrace
  // =========================================================================================
  S[61] = {
    hermesInitial: (W) => clean([
      "Silvia, there is a lantern hanging in the dome above the stage, thirty paces up. Eight sides, prisms of quartz, and a brass ring round its belly.",
      "Your page “The Kaleidoscope Lantern” tells it twice, in her hand and in mine. In 1970 she turned the prisms to the northern angle and dropped an iron pin into the gears.",
      "In 1998 I climbed up and found that pin still in the teeth, under twenty-eight years of dust. I did not pull it out. I do not know why. I think I was waiting for her.",
      { ask: [
        { text: "Does she remember the pin?", silviaMsg: "Does Aurelia remember dropping the pin?",
          reply: ["Yes. Clearly. ‘So no stranger could turn the glass,’ she says. Then: ‘You were not a stranger. You should have pulled it.’", "I am going to be told that for the rest of my life, I think."] },
        { text: "What is beyond the terrace?", silviaMsg: "What is beyond the terrace?",
          reply: ["The sky, and the north, and somewhere north of that, the mountains.", "Your page “The Terrace Under the Stars” is hers: the terrace where she waited, once."] },
        { text: "Thirty paces up? Again?", silviaMsg: "Thirty paces up, Hermes? Again? Your knees!",
          reply: ["My knees have filed a formal complaint. I have filed it under ‘later’."] }
      ] },
      "The lantern is gentle, she says. It wants to be turned, not fought.",
      "How shall we go up?"
    ]),
    choices: [
      {
        text: "Climb. I will read the rays.",
        silviaMsg: "Climb, Hermes. I have “The Kaleidoscope Lantern” open. I will read the rays for you.",
        hermesReply: [
          "Climbing. The stair winds round the inside of the dome, and the lantern turns slowly above me like a slow, glass bird.",
          "Read well, Silvia. I will turn whatever you tell me to turn."
        ]
      },
      {
        text: "Ask her about the terrace.",
        silviaMsg: "Ask Aurelia about the terrace. Who did she wait for there?",
        onPick: (W) => W.hint('s27-angle', 1),
        hermesReply: [
          "She says she waited for me, on the night of the fire, with the lantern turned north so that its beam would show me the way up.",
          "‘The northern angle,’ she said, ‘so that you would see it from the gorge.’ And I did not come.",
          "She says it without blame. That is worse, Silvia."
        ]
      },
      {
        text: "You couldn’t have known, Hermes.",
        silviaMsg: "You couldn’t have known she was waiting, Hermes. Don’t carry that up the stairs.",
        hermesReply: [
          "No. I could not have known. I keep telling myself that, and it keeps not helping.",
          "But you are right: I will not carry it up thirty paces. I will leave it here on the bottom step.",
          "Aurelia just picked it up and put it in her pocket. ‘I will hold it for a while,’ she says. I let her."
        ]
      }
    ]
  };

  S[62] = {
    hermesFinal: (W) => {
      const c = W.choice(61);
      return clean([
        "We are at the lantern, under the crown of the dome. The prisms throw colours across my sleeves and over Aurelia’s face.",
        "Below the lantern, a dial of brass with letters round it: the passage dial. When the light falls true on it, the terrace door opens.",
        "And there, in the teeth of the gear train, the iron pin. Rusty, small, exactly where she left it and exactly where I left it again.",
        c === 1 ? "Aurelia has put her hand on the brass ring. ‘North,’ she says, as if telling it a secret."
          : c === 2 ? "I left it on the bottom step, as promised. Aurelia’s pocket is heavier, though. I can tell."
          : null,
        "Open Path III on your Quest Map, Silvia, and turn the lantern with me. Keep “The Kaleidoscope Lantern” close."
      ]);
    }
  };

  // =========================================================================================
  // 63 · Station 27 debrief: the word of the light, the terrace, the third note, Aurelia's third letter, Fragment VIII
  // =========================================================================================
  S[63] = {
    hermesInitial: (W) => clean([
      "NORTH, Silvia. The prisms spelled it on the passage dial in amber light, and the terrace door swung open on the night.",
      (has('order_kaleidoscope_lantern_answer') || localStorage.getItem('order_kaleidoscope_lantern_answer') === 'seen')   // (S27 stores 'seen')
        ? "And through the cracked lens of the Servant’s spectacles the light split in two, and spelled a second word under the first: ANSWER. Aurelia made me write it down twice."
        : null,
      "The terrace is a ledge of stone under more stars than I have seen since the observatory. Aurelia walked straight to the parapet and put her hands on it, in two worn places that fit them exactly.",
      { ask: [
        { text: "What does she see?", silviaMsg: "What does Aurelia see from the terrace?",
          reply: ["The north. A line of mountains, very far, with snow on them that catches the starlight.", "She says: ‘That is the way home.’ I did not ask whose home."] },
        { text: "Do you remember it too?", silviaMsg: "Do you remember this terrace too, Hermes?",
          reply: ["No. I was never here. I was in the gorge, looking up, at a light I did not understand.", "I understand it now. Fifty-five years late."] },
        { text: "Is it cold?", silviaMsg: "Is it cold up there? Put your coat round her.",
          reply: ["Freezing. My coat is round her. She says it smells of camel and lamp oil and me. She says it as a compliment, I think."] }
      ] },
      "On the parapet, under a stone, the third note sealed with ash. The circle and the line. ‘The last door does not need me. Walk.’",
      "Fragment VIII was in the lantern’s base: a lamp-post with two globes, in falling snow. And her third letter, from August 1971. It is in your Chronicles, Silvia.",
      "The iron pin came out of the gears in my fingers when the lantern turned. She says it is mine now. What do we do first?"
    ]),
    choices: [
      {
        text: "Read the note to Aurelia.",
        silviaMsg: "Read the third note to Aurelia, Hermes. See what she says.",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note3'); },
        hermesReply: [
          "I read it. She took the paper, held it to the starlight, and smiled the way she smiles at the Servant when he is being kind and pretending not to be.",
          "‘He is letting go,’ she said. ‘Whoever he is, he has brought you as far as he can, and now he is letting go.’",
          "Brought you, Silvia. Not us. I noticed that too."
        ]
      },
      {
        text: "Keep the pin. It belongs to both of you.",
        silviaMsg: "Keep the iron pin, Hermes. It belongs to both of you now.",
        hermesReply: [
          "It is in my coat with the key, the plumb-bob, the disc and the feather. I clank when I walk.",
          "She dropped it to keep strangers out. I left it to keep her in. Between us we kept a lantern still for fifty-five years.",
          "You decided it belongs to both of us, so it does. That is how it works with you, Silvia."
        ]
      },
      {
        text: "Hermes, look at her, not at the mountains.",
        silviaMsg: "Hermes, stop looking at the mountains. Look at her.",
        hermesReply: [
          "I am looking.",
          "She is older than in my memory and more herself than in my memory. The starlight is very kind to both of us.",
          "Thank you, Silvia. Some things a man only does when he is told to."
        ]
      }
    ]
  };

  S[64] = {
    hermesFinal: (W) => {
      const c = W.choice(63);
      return clean([
        interval('the lantern turns'),
        "Neither of us will climb back inside. One shared greatcoat, freezing stone parapet, and the octagonal lantern wheeling slowly over our crowns like a tethered star.",
        { from: 'aurelia', say: "I told that lantern ‘north’ in 1970 and it stood stubbornly shut. It took you to wake it, Silvia." },
        c === 0 ? "‘The last door does not need me. Walk.’ Look how strange his third note feels in frost: not a taunt, not a boast — a promise stepping out of your light."
          : c === 1 ? "Aurelia’s bent iron pin warms against my palm. Half a century wedged in rust, and still unbroken."
          : c === 2 ? "Still watching her rather than the mountains. She caught me twice and pretended to study Orion instead."
          : null,
        "Look out across the black alpine range to the north, Silvia — far up near the snowline, one tiny steady point of firelight just winked awake, climbing higher. And right beneath our boots, down on the great stage, every single footlight in the entire tower just flared bright gold at once!",
        "Fragment VIII shines in Path III — that snowy double-globe lamp-post. Eight of nine. One final shard stands on the stage below, and the mirror will finally speak."
      ]);
    }
  };

  // =========================================================================================
  // 65 · Station 28: the great stage, the frame, the Mirror Speaker's liturgy
  // =========================================================================================
  S[65] = {
    hermesInitial: (W) => clean([
      "Silvia, the great stage is lit. Every lamp in the tower, it seems, all at once, and nobody to light them.",
      "In the middle of the boards stands a frame of carved and gilded wood, taller than a door, and empty. Nine places in it, of nine shapes.",
      "In the black of the empty frame the grey gown is waiting. For the first time she does not draw her line. She holds out her hand, palm up, toward the frame.",
      { ask: [
        { text: "Does she speak?", silviaMsg: "Does the Mirror Speaker say anything?",
          reply: ["Not yet. She is looking past me, at the wire. At you."] },
        { text: "Is Aurelia afraid?", silviaMsg: "Is Aurelia afraid?",
          reply: ["No. She is standing very straight, the way she stood in the Oracle’s chamber.", "I am afraid enough for both of us."] },
        { text: "Where are the Ashes?", silviaMsg: "Where are the Ashes now?",
          reply: ["Gone from the tower. Not a hood, not a footprint, not a smell of smoke.", "For the first time since the plateau, Silvia, I feel nobody behind us."] }
      ] },
      "Your page “The Stage of the Mirror Speaker” has her liturgy on it, and “Back to the Peaks” has the road after. I have the eight fragments in my scarf; the ninth is here, on the stage, waiting.",
      "The pieces went into the frame in an order once. I think it is the order we found them. But it is not my hand that should set them, Silvia."
    ]),
    choices: [
      {
        text: "I will set them. Lay them out for me.",
        silviaMsg: "I will set them myself, Hermes. Lay all nine out where I can see them.",
        hermesReply: [
          "Laid out on the boards, on my scarf, in a row: the moon, the window, the arch, the horse, the stair, the fountain, the roof, the lamp-post, the door.",
          "The Mirror Speaker has stepped back in the frame, to give you room. Your hands, Silvia. I will hold the lamp."
        ]
      },
      {
        text: "Hermes, you have earned this too.",
        silviaMsg: "You have earned this too, Hermes. Every room. Don’t stand at the back.",
        hermesReply: [
          "I will stand beside the frame, then, not behind it. That is a great promotion for an old man who turned back at a door in 1998.",
          "But you set them, Silvia. I have carried them; you won them. That is the difference, and the frame knows it."
        ]
      },
      {
        text: "Ask Aurelia what the frame remembers.",
        silviaMsg: "Ask Aurelia what she remembers about this frame.",
        onPick: (W) => W.hint('s28-frame', 1),
        hermesReply: [
          "She says the mirror stood here once, whole, and the Order broke it in nine so that no single hand could use it.",
          "‘Each piece goes back in the order it was won,’ she says, ‘and each one knows its own place by what it shows.’",
          "Then she said: ‘Let her do it. She has done everything else.’"
        ]
      }
    ]
  };

  S[66] = {
    hermesFinal: (W) => {
      const c = W.choice(65);
      return clean([
        "The nine pieces lie on my scarf at the foot of the frame. Each one holds its little picture, and each picture is a corner of somewhere far away.",
        c === 1 ? "I am standing beside the frame, as you said. My knees are shaking, but they are shaking at the front."
          : c === 2 ? "Aurelia is beside me, her hand on my arm. ‘In the order they were won,’ she whispers. ‘Not one before its time.’"
          : null,
        "In the empty frame the Mirror Speaker waits, a grey reflection with nothing to reflect. Open Path III on your Quest Map, Silvia, one last time."
      ]);
    }
  };

  // =========================================================================================
  // 67 · Station 28 debrief: the mirror whole, the place it shows, the climber far behind
  // =========================================================================================
  S[67] = {
    hermesInitial: (W) => clean([
      "It is whole, Silvia. The ninth piece went in, and the lines between the pieces closed like water.",
      "The mirror does not show the stage any more. It shows a great house of stone at night, with arches and lamps and snow on its roof, and people going in.",
      "The Mirror Speaker stood in the glass in front of it, and for one breath she was not grey. Then she drew her line, slowly, under the whole picture, and was gone.",
      { from: 'quiet', say: 'The line is quiet' },
      { from: 'speaker', say: "Walk into the snow, untroubled." },
      "Silvia, did something come down the wire just now? I did not send it. The key moved by itself.",
      { ask: [
        { text: "What did she say?", silviaMsg: "Did the Mirror Speaker say anything at the end?",
          reply: ["Five words, and she sent them to you herself, backwards, the way she does everything. Turn the glass and read them.", "Aurelia says that is the last line of her liturgy, the one on your page."] },
        { text: "Where is that house?", silviaMsg: "Where is that house, Hermes?",
          reply: ["Its name is written under it in the glass, and on your Quest Map now, where the mirror hangs. Read it there, Silvia. It is yours to read first.", "Your page “The Stage of the Mirror Speaker” already knew: north, through the alpine pass."] },
        { text: "Is Aurelia crying?", silviaMsg: "Is Aurelia crying?",
          reply: ["Yes. So am I. Neither of us is going to mention it."] }
      ] },
      "She has asked for the wire again, Silvia. I did not even see her hand move.",
      { from: 'aurelia', say: [
        "Silvia. Aurelia. The glass is whole, and for the first time in fifty-five years I saw myself in it: an old woman with snow in her hair, standing beside him.",
        "Whatever waits at the top of the mountain, I am not afraid of it now. You put the picture back together. I can do the same with what I remember."
      ] },
      "She gave the wire back and wiped her eyes on my scarf, the one the fragments lay on. Nothing in this tower is wasted.",
      "And then, Silvia, far behind the house, very small, on a white mountain road: a figure climbing. A man with a mask and a bundle on his back that catches the light like brass. The Astrolabe.",
      "He was going up toward the snow. Toward the north. Toward my tower.",
      "So now we know where, and we know who is waiting there. What do you want me to do?"
    ]),
    choices: [
      {
        text: "We follow him to the peaks.",
        silviaMsg: "We follow him, Hermes. To the peaks, to Tower I. All three of us.",
        hermesReply: [
          "All three of us. Aurelia is already packing; she packs faster than anyone I have ever known.",
          "Your page “Back to the Peaks” has the road: north through the pass, with the sighting line over the shoulder of Tower I. At first light we ride toward the snow.",
          "I am going home, Silvia. I never thought I would say that and not be afraid."
        ]
      },
      {
        text: "Hermes, you were right to keep going.",
        silviaMsg: "You were right to keep going, Hermes. Every time you doubted, you kept going.",
        hermesReply: [
          "I doubted at every door in this tower. You noticed every time and said nothing, or said exactly the right thing.",
          "I did not keep going, Silvia. You kept me going. I just had the legs.",
          "Tomorrow we go north, to the observatory, to the man with the Astrolabe. I will doubt that too, and go anyway."
        ]
      },
      {
        text: "Ask Aurelia if she remembers the bridge.",
        silviaMsg: "Ask Aurelia if she remembers the bridge now. Gently.",
        hermesReply: [
          "I asked, gently. She looked north for a long time.",
          "‘Not yet,’ she said. ‘It is at the top of the mountain, waiting for me. I will remember it there.’",
          "Then she took my hand and said: ‘And you will be there when I do.’ This time I will, Silvia."
        ]
      }
    ]
  };

  S[68] = {
    hermesFinal: (W) => {
      const c = W.choice(67), l = lean(W);
      return clean([
        "Nobody even pretends to sleep tonight. We sit cross-legged in the footlights under the mended mirror, watching snow drift across that distant lit façade inside the silver.",
        l === 'a' ? "Every step through this sanctuary, Silvia, you listened for Aurelia’s broken threads instead of forcing the lock — and she brought nearly all of herself back."
          : l === 'h' ? "At every dark stairwell in this tower my knees and pride both wanted to stop. You kept me walking, navigator — I’ll hold onto that nerve on the pass tomorrow."
          : "You called every shot in Tower III before I had finished hesitating. Aurelia swears the founders would have handed you the key on day one.",
        c === 0 ? "Aurelia repacked everything twice — twin disc, iron pin, golden feather stowed tight inside her own satchel while I stand guard."
          : c === 1 ? "Looking back at every door I nearly left bolted… every last one stands wide behind us."
          : c === 2 ? "‘Waiting for me at the top.’ She said it without a tremor. I waited fifty-five years for the truth; I can wait one three-hour pass in the snow."
          : null,
        "Look at that distant white switchback reflected behind the house in the glass: the man in the blackened silver mask just crested the ridge with our brass Astrolabe strapped high on his back.",
        "Nine of nine, Silvia. The WHERE is spoken. At dawn we set off on 354° into the frost, straight toward where this whole story began — Tower I, and the last door he swore doesn’t need him."
      ]);
    }
  };

  window.WireMirror = { lean: () => lean(window.WireScript), where };
})();
