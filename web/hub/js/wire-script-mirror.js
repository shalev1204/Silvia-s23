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
// Canon kept here: the Mirror Speaker is only ever reflected; the leader of the Ashes is Pope-E (named on the page “The Ashes
// Before Christ”, and on the wire from 49; who wears the mask now is told only in Tower I), and he never harms anyone;
// the city and the house in the mirror are never written in plain letters (the Living Mirror holds them, reflected).
(function () {
  'use strict';
  const S = window.WIRE_SCRIPT;
  const clean = (list) => list.filter(Boolean);
  const interval = (what) => ({ from: 'quiet', say: 'Interval · ' + what });
  const has = (k) => { try { return localStorage.getItem(k) === 'true'; } catch (e) { return false; } };
  const clue = (id) => { try { return !!(JSON.parse(localStorage.getItem('order_ashes_clues') || '{}') || {})[id]; } catch (e) { return false; } };
  // (13-12, Pope-E) her theory of why the chief calls her the key (Wire 55, the ask '55:i:1'): the pick and its hour, for the reveal
  const theory = (i) => () => { try { localStorage.setItem('order_ashes_theory', JSON.stringify({ pick: i, at: Date.now() })); } catch (e) {} };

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
      "Morning, Silvia. Behind that little door in the gallery: a stair. And for once, it goes up.",
      W.chose(43, 2) ? "Aurelia hums as she climbs. The same tune she whispered across the gallery, I would swear to it."
        : "Aurelia hums as she climbs. An old tune, no words.",
      "Halfway up she stopped: ‘The dome turned. The whole roof turned, and I held the rail and laughed.’ Then nothing.",
      "Her memory comes back like a candle in a draught: a flicker, then dark.",
      { ask: [
        { text: "Does she know this stair?", silviaMsg: "Does Aurelia know this stair, Hermes?",
          reply: ["Her hand finds the loose step before her foot does.", "So, yes. Some part of her knows it."] },
        { text: "What do you hear up there?", silviaMsg: "What can you hear at the top of the stair?",
          reply: ["Ticking. A great many clocks, and not one agrees with another.", "Under it, very faint, a tune that stops after six notes."] },
        { text: "Did you sleep, Hermes?", silviaMsg: "Did you sleep at all on that cold floor, Hermes?",
          reply: ["Three hours, on stone. My spine has opinions this morning, and it shares them on every step."] }
      ] },
      "At the top, a door with a lute carved on it. Aurelia laid her palm flat on the lute and went silent.",
      "Two pages for you: “The Alpine Memories” is hers, from the observatory. “The Automaton Orchestra” is the room behind this door.",
      "I want to open it. I am also a little afraid of it. How do we go in, Silvia?"
    ]),
    choices: [
      {
        text: "I have “The Automaton Orchestra” open. Go in.",
        silviaMsg: "I have “The Automaton Orchestra” open in front of me. Go in, Hermes. I’m right here.",
        hermesReply: [
          "Then in we go. Not locked, only heavy, like everything the Order built.",
          "The ticking grows with every step. You read the page, Silvia. I will be the hands."
        ]
      },
      {
        text: "Ask Aurelia what the lute means.",
        silviaMsg: "Ask Aurelia what the lute on the door means to her.",
        onPick: (W) => W.hint('s23-score', 1),
        hermesReply: [
          "She traced the strings with one finger: ‘He played backwards to make me laugh. The last note first.’",
          "Who played, I asked. She looked at me like a stranger. Then she smiled, and it was gone.",
          "Your page says it too, Silvia: read the song from the opposite rim, from the last measure to the first."
        ]
      },
      {
        text: "You go first, Hermes. You can do this.",
        silviaMsg: "You go first, Hermes. You can do this. You’ve done harder things this month.",
        hermesReply: [
          "Harder, yes. Stranger, no. This tower seems to know me better than I know it.",
          "But an old man who waits at every door never sees the room. In I go.",
          "If I start chatting with the clocks, Silvia, tell me."
        ]
      }
    ]
  };

  S[46] = {
    hermesFinal: (W) => {
      const c = W.choice(45);
      return clean([
        "We’re in. On a little red velvet stage, three players of pear wood and brass, hands waiting in the air: lute, flute and dulcimer.",
        "Below them lies a bronze cylinder as long as a cart, over six bells. Its holes are nearly all empty. The raiders pulled every pin.",
        c === 1 ? "Aurelia can’t stop looking at the lutenist. ‘The last note first,’ she said again, to nobody."
          : c === 2 ? "I went first, as ordered. The lutenist turned its head to look at me. I did not scream. I may have squeaked."
          : null,
        "No pins, no music. Open Path III on your Quest Map and stand with me at the cylinder. Keep “The Automaton Orchestra” close."
      ]);
    }
  };

  // =========================================================================================
  // 47 · Station 23 debrief: the orchestra plays, the second note sealed with ash, Fragment IV and the Lutenist's Key
  // =========================================================================================
  S[47] = {
    hermesInitial: (W) => clean([
      "They played, Silvia. Lute, flute and dulcimer, your mirrored song from end to beginning. Then the dulcimer woman bowed, toward this wire.",
      "I held the mouthpiece up to the six bells for an encore. Keep this one beside you.",
      { tune: 'EDACAF', label: 'The answer of the orchestra, on its six bells' },
      "Aurelia sang under them, no words. On the last note she stopped dead, as if someone had called her name from the wings.",
      { ask: [
        { text: "How did fifty-year-old clockwork sound?", silviaMsg: "Honest answer, Hermes. Was the concert any good?",
          reply: ["A wheezy flute, one reed badly out of tune, and altogether breathtaking.", "Fifty-five winters in the dark would rattle anyone’s chest."] },
        { text: "Check on Aurelia. Why did she freeze?", silviaMsg: "Is Aurelia all right? You said she went quiet on the last note.",
          reply: ["She’s sitting on the edge of the stage, eyes shut, listening to the dust settle.", "She says the air remembers who used to wind it. I didn’t rush her."] },
        { text: "Wait, where were all the pins?", silviaMsg: "Where did the raiders dump the orchestra’s pins?",
          reply: ["In a sack by the side door, neat as buttons. Not one bent.", "Thieves don’t bag spare pins, Silvia. They took the song apart so someone would put it back."] }
      ] },
      "Then the cylinder turned a quarter on its own, and a drawer popped open in its end. Fragment IV: a bronze winged horse, rearing.",
      "Under the lutenist’s stool lay a brass winding key shaped like a lute, dropped there around 1971. It’s in my coat.",
      "And pinned under the fragment, smelling of smoke, another note sealed with ash. Same slanted ink: ‘You were never only the seeker.’"
    ]),
    choices: [
      {
        text: "Second note: who keeps writing straight to me?",
        silviaMsg: "‘Let her through.’ Now ‘You were never only the seeker.’ Who is writing to me, Hermes?",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note2'); },
        hermesReply: [
          "Same slanted hand as at the gate. Aurelia says nobody else uses that broken-circle seal of ash.",
          "‘Never only the seeker.’ That is no warning to a stranger, Silvia. It is about you.",
          "He packs the pins so nothing snaps. He writes about who you are to him. Both notes sit in my breast pocket now."
        ]
      },
      {
        text: "Aurelia knew every bar of that tune.",
        silviaMsg: "Don’t skip past that, Hermes. Aurelia knew that song before the drum turned. Ask her where from.",
        hermesReply: [
          "She looked up at the ceiling: ‘The observatory dome. You played it backwards on the little organ, to make me laugh.’",
          "Me? I remember no organ at all. Yet there it is on “The Alpine Memories”, beside a flower dated 23 September.",
          "She remembers our life one bar at a time. My thick skull is still tuning up."
        ]
      },
      {
        text: "Keep the Lutenist’s Key round your neck.",
        silviaMsg: "Don’t keep that key loose, Hermes. Tie it round your neck. The Order’s clockwork isn’t done with us.",
        hermesReply: [
          "On the cord now, beside my old compass key. Odd: the brass feels warm.",
          "Aurelia says the Order cut every master gear to one gauge. A key that wakes a lutenist can wake machines higher up.",
          "You think two rooms ahead of my doubts, Silvia. It is wonderfully restful."
        ]
      }
    ]
  };

  S[48] = {
    hermesFinal: (W) => {
      const c = W.choice(47);
      return clean([
        interval('the music room winds down'),
        "We’re bedding down in the orchestra pit. Every hour the wooden lutenist turns its head once, checks the room, and clicks back.",
        c === 0 ? "I laid both ash notes side by side under the lantern. Same ink. Same hand. Someone is counting the rooms with you."
          : c === 1 ? "Aurelia hummed the tune forwards once before she slept. I lay in the dark, trying to remember an organ under cold fingers."
          : c === 2 ? "The lute key hangs warm on my chest. Someone oiled its bit long before we came."
          : null,
        "No hour struck, yet the lutenist just turned to stare at the beams. Up in the rigging a chain groans. Something glints like a knife.",
        "Fragment IV, the winged horse, shines on Path III of your mirror map. Whatever is up there is awake."
      ]);
    }
  };

  // =========================================================================================
  // 49 · Station 24: the ropes above the stage, the iron curtain, and the page of the Ashes
  // =========================================================================================
  S[49] = {
    hermesInitial: (W) => clean([
      "Silvia, wake up. That chain? The Ashes are up in the fly tower, over the stage, cutting the ropes one by one.",
      "Each cut drops the iron curtain a little lower. When it touches the boards, the stage is sealed, and every room beyond it.",
      "They are not trying to hurt us. They are trying to shut a door.",
      { ask: [
        { text: "How long do we have?", silviaMsg: "How long before the curtain is down?",
          reply: ["One rope every half minute or so. Aurelia counted. She always counts."] },
        { text: "Why shut us out now?", silviaMsg: "Why would they shut the stage now, after holding doors open for us?",
          reply: ["I asked myself that all night.", "To make us earn the next room? To buy time? Perhaps both."] },
        { text: "Is anyone up there hurt?", silviaMsg: "Is anyone up there in danger, Hermes? Those ropes are high.",
          reply: ["They move up there like sailors. Someone trained them well.", "The only one in danger is my pride."] }
      ] },
      "Your page “The Ashes Before Christ” is about them: seal, fire, a golden feather in cold embers. And a note that calls you the key.",
      "At their camp the raiders spoke of their chief by one name only. I wrote it in my margin: Pope-E.",
      "“The Fly Tower” is the machine: plumb-bob, cradle, sacks and iron. Aurelia knows it. ‘I loaded that cradle once,’ she says. ‘In a hurry.’",
      "Snap. Another rope. We climb before that curtain lands, Silvia. Tell me how."
    ]),
    choices: [
      {
        text: "Both pages are open. Climb.",
        silviaMsg: "I have “The Fly Tower” and “The Ashes Before Christ” open. Climb, Hermes. Now.",
        hermesReply: [
          "Climbing. The ladder is older than I am, and it complains more.",
          "You watch the page, I will watch my feet. If I fall, Silvia, I shall fall with style."
        ]
      },
      {
        text: "Ask Aurelia about the cradle.",
        silviaMsg: "Ask Aurelia what she remembers about loading the cradle.",
        onPick: (W) => W.hint('s24-level', 1),
        hermesReply: [
          "Eyes shut: ‘The needle first. If it’s wrong, the teeth bite and nothing moves. Then the weights, until they weigh what the curtain weighs.’",
          "Your page, word for word: set the balance first, weigh the cradle second. She doesn’t know she is quoting it.",
          "She doesn’t remember why she was in a hurry. I would rather not guess."
        ]
      },
      {
        text: "Let me handle the clock. You just climb.",
        silviaMsg: "Leave the clock to me, Hermes. Don’t look down, don’t look at the curtain. Just climb.",
        hermesReply: [
          "Yes, captain. Not down. Not at the curtain. At a rung, then the next rung.",
          "My hands are shaking, Silvia, but they are holding on. That will have to do."
        ]
      }
    ]
  };

  S[50] = {
    hermesFinal: (W) => {
      const c = W.choice(49);
      return clean([
        "We’re on the fly gallery, high over the stage. Ropes everywhere, like the rigging of a ship that sank on dry land.",
        "West side: the cradle hangs empty. Beside it, a clinometer on a bronze arc, its plumb-bob swinging.",
        { from: 'live', say: ["East gallery. Hoods. A knife.", "Another rope gone. The curtain is down a hand’s breadth.", "I am at the west cradle. Say when."] },
        c === 2 ? "I am not looking at the curtain. You told me not to. I can hear it, though."
          : c === 1 ? "Aurelia went straight to the cradle and laid a hand on its chain, like greeting an old horse."
          : null,
        "Open Path III on your Quest Map, Silvia. Quick: the curtain will not wait for us."
      ]);
    }
  };

  // =========================================================================================
  // 51 · Station 24 debrief: the curtain rises, the Ashes go up into the dark, Aurelia's tally on the cradle, Fragment V
  // =========================================================================================
  S[51] = {
    hermesInitial: (W) => clean([
      "The curtain is up, Silvia! The cradle took the weight, the ratchet let go, and the iron wall rose like a theatre breathing in.",
      has('order_fly_tower_chief') || clue('chief_walk')
        ? "And Pope-E saw the raiders’ survey you made me hold up. He stood on the far gallery, looking, a long moment.\n\nThen he walked away. That walk, Silvia. I know that walk, and I cannot think from where."
        : "The Ashes went up the ladders into the dark of the roof, quick and quiet. Not one of them looked back.",
      { ask: [
        { text: "Did they get away?", silviaMsg: "Did they get away, Hermes?",
          reply: ["Through a hatch in the roof, into the morning. They left their knives behind, in a neat row.", "Tidy people. It is getting on my nerves."] },
        { text: "Are your hands all right?", silviaMsg: "Are your hands all right? The ropes must have burned.",
          reply: ["Two blisters and a splinter. Aurelia took the splinter out with a hairpin and no sympathy at all."] },
        { text: "What weighed the curtain?", silviaMsg: "How did you know what the curtain weighed?",
          reply: ["You read it off the plate on the curtain, Silvia, calm as a clerk. I only loaded the sacks."] }
      ] },
      "Then Aurelia found chalk on the cradle: three strokes thrice, a V, and 1970. Her own hand. She knew it before she read it.",
      "Fragment V lay in the sill under the curtain: a white stone stair under a lamp. And the brass plumb-bob came off in my hand.",
      "Three gifts from one tower of ropes. I am too tired to be clever, Silvia. You choose."
    ]),
    choices: [
      {
        text: "Ask Aurelia about the tally.",
        silviaMsg: "Ask Aurelia about her chalk marks. What was she counting in 1970?",
        hermesReply: [
          "Three sacks and an ingot. She loaded the cradle alone, at night, while Pope-E burned the ropes above her, as your page says. She counted so her hands wouldn’t shake.",
          "Then she looked at me: ‘You were not there. You were supposed to be there.’",
          "I don’t know where I was supposed to be, Silvia. I have spent fifty years trying not to know."
        ]
      },
      {
        text: "Keep the plumb-bob. It knows straight down.",
        silviaMsg: "Keep the plumb-bob, Hermes. Something that always knows straight down will be useful.",
        hermesReply: [
          "In my coat, with the key. My coat is turning into a museum.",
          "Every tower of the Order was built true to a plumb-line. At the last one, we may want to know which way is down.",
          "You plan further ahead than I do, Silvia. That used to be my job."
        ]
      },
      {
        text: "Hermes, sit down and breathe.",
        silviaMsg: "Hermes, sit down for a moment and breathe. You climbed a whole tower.",
        hermesReply: [
          "Sitting. Breathing. The boards up here are warm from the sun through the hatch.",
          "I thought: here is the room where I am too old. Then you said ‘ingot’, and I picked up the ingot.",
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
        "We sit on the gallery rail, boots dangling, like two truants hiding from the caretaker. Below, the empty stage breathes cold air.",
        c === 0 ? "Aurelia chalked a fifth stroke beside 1970. ‘You showed up this time,’ she told nobody."
          : c === 1 ? "The plumb-bob hangs from my thumb, pointing straight down with calm arrogance."
          : c === 2 ? "Still breathing, captain. The height is easier once the iron stops falling."
          : null,
        "Look behind the left wing. Three hidden brass lamps just lit themselves. And by the prompter’s box, a cup of tea, still steaming.",
        "Five minutes ago that cup was not there. Fragment V, the white stair, gleams in your mirror: five of nine. Someone is waiting backstage."
      ]);
    }
  };

  // =========================================================================================
  // 53 · Station 25: the shadow stage, three lamps, and the disc of the vow
  // =========================================================================================
  S[53] = {
    hermesInitial: (W) => clean([
      "Nobody came for the tea, Silvia. By morning it was cold.",
      (window.EclipseNotebook && window.EclipseNotebook.clue && window.EclipseNotebook.clue('camp_note'), null),
      "While we waited, Aurelia read the name in my margin of “The Ashes Before Christ”. Pope-E.",
      { from: 'aurelia', say: ['Pope-E.', 'In 1970 that name burned the ropes of this theatre. I watched him from the wings.', 'A long stride, a hitch on the left, as if every floor were his.'] },
      "That is the walk I keep knowing, Silvia. But her Pope-E would be an old man now. This one climbs like a boy.",
      "Behind the stage we found a smaller one.",
      "Three rows of benches, a linen screen rolled up, and those three lamps on their rail. Cold again by dawn.",
      "Aurelia sat before the screen a long while. Then: ‘We made a promise here. With a disc.’",
      "Your page “The Disc and the Vow” shows a bronze disc: twenty-four spokes, three little windows. She looked at it and said nothing.",
      "I engraved a disc too, Silvia. The twenty-four stars you set true in the Oracle’s chamber. I never knew there were two.",
      { ask: [
        { text: "Two discs?", silviaMsg: "Two discs, Hermes? Why two?",
          reply: ["She won’t say. She only smiles, like someone who already knows the end of the story.", "I have learned not to ask her twice."] },
        { text: "What is on the screen?", silviaMsg: "What is on the white screen?",
          reply: ["Nothing yet. It is still rolled up.", "The Ashes threw three brass figures down: a crescent moon with a face, a battlemented tower, a masked stranger in a plumed hat."] },
        { text: "Is she sad?", silviaMsg: "Is Aurelia sad, Hermes?",
          reply: ["No. She is listening hard to something only she can hear.", "I have stopped trying to listen with her. I hold her coat."] }
      ] },
      "“The Shadow Theatre” is the stage itself, and its seal is printed on the page. The door will want it first. How do we begin?"
    ]),
    choices: [
      {
        text: "The seal is ready. Let’s play the scenes.",
        silviaMsg: "I have “The Shadow Theatre” and its seal ready. Let’s play the scenes, Hermes.",
        hermesReply: [
          "A company of two old actors and one invisible director. The lamps are warm.",
          "Tell me where the moon goes, Silvia, and I will put it there."
        ]
      },
      {
        text: "Ask Aurelia about the vow.",
        silviaMsg: "Ask Aurelia what the vow was. The one with the disc.",
        onPick: (W) => W.hint('s25-set', 1),
        hermesReply: [
          "A word, she says. One word the shadows spoke when the tower and the moon stood together.",
          "She can’t recall it. ‘I will see it again,’ she says, ‘when the light passes through.’",
          "Your page says the same: hold it to the flame, and the light reads both faces at once. Before this tower, I would have laughed."
        ]
      },
      {
        text: "You made a disc, Hermes. Remember it.",
        silviaMsg: "You engraved a disc for her, Hermes. Try to remember why.",
        hermesReply: [
          "I am trying. The burin, the brass, a cold room. Wanting it to be perfect.",
          "Not giving it to her. I remember the bridge, and after the bridge, nothing for a very long time.",
          "Help me remember by doing it, Silvia. Perhaps my hands know what my head forgot."
        ]
      }
    ]
  };

  S[54] = {
    hermesFinal: (W) => {
      const c = W.choice(53);
      return clean([
        "We’re at the shadow stage. Three cold lamps on their rail, three brass figures where the Ashes threw them.",
        "Tell me where each lamp hangs and where each figure stands, Silvia. Let’s see what the light makes of them.",
        c === 1 ? "Aurelia sits on the first bench, very straight, as if the play were about to start. She is smiling."
          : c === 2 ? "My hands keep reaching for the tower figure before I tell them to. Perhaps they do remember."
          : null,
        "Open Path III on your Quest Map and set the scenes with me. Keep “The Shadow Theatre” and “The Disc and the Vow” close."
      ]);
    }
  };

  // =========================================================================================
  // 55 · Station 25 debrief: the word of the vow, the Twin Disc, Aurelia's second letter, Fragment VI
  // =========================================================================================
  S[55] = {
    hermesInitial: (W) => clean([
      "ALWAYS, Silvia. The tower and the crescent stood together, and the shadows said it: ALWAYS.",
      "Aurelia read it before you typed it, then laughed and cried at once. Now she is asking for the wire. She never has.",
      { from: 'aurelia', say: [
        "Silvia. This is Aurelia. He is holding the lamp for me and pretending not to read.",
        "‘You were always the treasure.’ That was the vow. He said it, and I cast it in bronze so he could never take it back.",
        "You found the word before I did. Thank you for bringing it back to me."
      ] },
      "The wire is mine again. She writes faster than I do. I did not read a word. Almost not a word.",
      { ask: [
        { text: "And you, Hermes?", silviaMsg: "And you, Hermes? What did you feel?",
          reply: ["As if someone read me a letter I wrote fifty years ago and never posted.", "I need a minute, Silvia."] },
        { text: "Hold her hand.", silviaMsg: "Hold her hand, Hermes. Don’t say anything clever.",
          reply: ["Holding it. Nothing clever. Nothing at all, in fact, which is a first."] },
        { text: "Does she remember more?", silviaMsg: "Does she remember more now?",
          reply: ["The cold room. The burin. Me, younger, with ink on my cuffs.", "Not the bridge. She stops before it every time, as if a wall stood there."] }
      ] },
      "Backstage, a card of soot sealed ⊖: ‘The key plays every part tonight.’ The key again. Why does he call you the key, Silvia?",
      { label: 'Your theory:', ask: [
        { text: "Because he knows me.", silviaMsg: "Because he knows me, Hermes. Somehow, he knows me.", onPick: theory(0),
          reply: ["Knows you? Then he knows more than any of us.", "I’ve written it in my margin, with today’s date. One day we’ll see who was right."] },
        { text: "Because I open the fourth door.", silviaMsg: "Because the fourth door opens for me and nobody else. His own note says so.", onPick: theory(1),
          reply: ["That is what the paper says. Paper rarely tells the whole of it.", "Noted in my margin, with today’s date."] },
        { text: "Because he means to use me.", silviaMsg: "Because he needs me to open what he can’t. He means to use me.", onPick: theory(2),
          reply: ["A thief who lights our lamps? An odd way to use someone.", "Still, it’s in my margin now, dated. We’ll see."] },
        { text: "Because he is one of us.", silviaMsg: "Because he’s one of us, Hermes. An Order man in an Ash mask.", onPick: theory(3),
          reply: ["His seal is ours, turned round. I hadn’t let myself think it.", "Dated, in my margin. I hope you’re wrong. I suspect you aren’t."] }
      ] },
      "The disc in the prompter’s box turned once, and its hood lifted. On old linen: Fragment VI, a fountain with snow on its rim.",
      "The disc came free in her hand. Scratched small on its back: “A. · Autumn 1970”. The twin of mine. She never told me.",
      "She put it in my hand without a word. Her letter of September 1970 is in your Chronicles. What do I touch first?"
    ]),
    choices: [
      {
        text: "Let Aurelia keep the twin disc.",
        silviaMsg: "Put that disc back in Aurelia’s hands, Hermes. She hid it fifty-six years. She chooses when it leaves.",
        hermesReply: [
          "I tried. She closed my scarred knuckles round it: ‘Two discs, one sky. Wait until both towers face north again.’",
          "So I carry hers beside mine. Borrowed, never owned.",
          "You keep handing the choice back to her, Silvia. She notices, every time."
        ]
      },
      {
        text: "You promised her ‘always’. Tell her again.",
        silviaMsg: "Don’t hide behind brass, old man. You told her ‘always’ once. Whisper it to her now.",
        hermesReply: [
          "Silvia, I am eighty-two years old and standing under dusty curtains…",
          "…I said it. Under my breath. Just loud enough for two.",
          "Ask me nothing about what happened next. Some moments don’t fit down a copper wire."
        ]
      },
      {
        text: "Let me break the seal on her letter first.",
        silviaMsg: "Hold still. I want to break the wax on her September 1970 letter in Chronicles first.",
        hermesReply: [
          "Yours to break. She wrote it for me, long ago, but you are the one who opened the box.",
          "I have not peeked once. Go and read what she hid from my stubborn corrections.",
          "Take your time, navigator. The three lamps are not going out yet."
        ]
      }
    ]
  };

  S[56] = {
    hermesFinal: (W) => {
      const c = W.choice(55);
      return clean([
        interval('three lamps burn low'),
        "Tonight’s haul, Silvia: one word, ALWAYS. One piece of the mirror, Fragment VI. And one secret, kept fifty-six years.",
        "Aurelia cast a twin of my disc in 1970 and hid it here. She never told me. Not once.",
        c === 1 ? "Every time I look over, she looks back as if fifty-five lost winters had folded neatly away."
          : c === 0 ? "Her disc sits beside my watch. They don’t hum like the glass. They lie together as if cut from one piece of bronze."
          : c === 2 ? "Tell me when you’ve read her letter, Silvia. I keep wondering what she didn’t want me to correct."
          : null,
        "And Pope-E? Only his shadow on the linen, turning to watch the benches, and his card of soot. ‘The key plays every part.’",
        "Behind the left wing, a corridor of dark mirrors. A hooded figure walks down it with a brass lantern. The same man, I think.",
        "Fragment VI, the snowy fountain, shines in your mirror: six of nine. When our lamps burn out, we follow him into the glass.",
        { from: 'aurelia', say: "Good night, Silvia. Remind him he snores in F sharp. He insists it’s baritone." }
      ]);
    }
  };

  // =========================================================================================
  // 57 · Station 26: the hall of glass, and the doctrine of the Mirror Speaker
  // =========================================================================================
  S[57] = {
    hermesInitial: (W) => clean([
      "The three lamps are out, Silvia, and so is my patience. Where we stand: six of nine pieces of the mirror.",
      "Past the wings there is a hall made of mirrors. Corridor after corridor. All of them us, all of them wrong.",
      "Fragment VII waits somewhere inside. So does the man with the lantern, I suspect. He likes to see if we follow.",
      "In 1998 I reached this door and wrote on your page: ‘Do not look for your own face in the mirror.’ I forget why.",
      "“The Doctrine of the Mirror Speaker” has my note and hers. “The Hall of Mirrors” is the plan: twenty paces, West gate to inner chamber.",
      { ask: [
        { text: "Why didn’t you go in, in 1998?", silviaMsg: "Why didn’t you go in, Hermes, in 1998?",
          reply: ["I saw myself in the first mirror. Old, and alone. I turned round.", "That is the whole story. I am not proud of it."] },
        { text: "Is the Speaker here?", silviaMsg: "Is the Mirror Speaker in the hall?",
          reply: ["Not that I can see. Aurelia says she shows herself only at the end of a hall like this.", "And only in the glass. I am not sure that is a comfort."] },
        { text: "Can you see the raiders?", silviaMsg: "Can you see the raiders in there?",
          reply: ["Not yet. Aurelia says they went through before us and took something. She won’t say what.", "I am trying very hard not to turn round."] }
      ] },
      { from: 'aurelia', say: [
        "I remember this hall the way one remembers a dream, Silvia. The right way is where his shadow walks in front of him.",
        "I will stand at the gate with my lamp and count. You tell him where to put his feet."
      ] },
      "I don’t trust my eyes in there, Silvia. They are eighty-two and easily flattered. Who steers me through?"
    ]),
    choices: [
      {
        text: "I have the plan. Walk where I say.",
        silviaMsg: "I have “The Hall of Mirrors” open. Walk where I say, Hermes, and look at the floor.",
        hermesReply: [
          "At the floor. Not at the glass. At the floor.",
          "You are the eyes, Silvia. I am a pair of very obedient boots."
        ]
      },
      {
        text: "You turned back once. Not this time.",
        silviaMsg: "You turned back at this door once, Hermes. Not this time. I am here.",
        hermesReply: [
          "No. Not this time.",
          "Strange. The old man in the first mirror looks less alone today. A lamp behind him. A woman’s hand on his shoulder.",
          "In we go."
        ]
      },
      {
        text: "Let Aurelia guide you. She remembers.",
        silviaMsg: "Let Aurelia guide you, Hermes. She remembers the way, even if only in pieces.",
        onPick: (W) => W.hint('s26-west', 1),
        hermesReply: [
          "She won’t come in. She will hold her lamp high at the West gate and count my paces out loud.",
          "‘Never the corridor that shows your eyes,’ she said. ‘Only the one that shows the lamps behind you.’",
          "Your page again, Silvia; she learned it here first. She counts, you check. I might even get through."
        ]
      }
    ]
  };

  S[58] = {
    hermesFinal: (W) => {
      const c = W.choice(57);
      return clean([
        "We are at the West gate of the hall.",
        { from: 'echo', say: "We are at the West gate of the hall." },
        "That one wasn’t me, Silvia. The glass threw my words back. If a line ever reaches you backwards, a mirror sent it.",
        c === 1 ? "The old man in the first mirror is still there. I nodded. He nodded back. We have an understanding."
          : c === 2 ? "Aurelia is at the gate with her lamp up, counting under her breath. I haven’t even moved."
          : null,
        "Twenty paces, not one more. Open Path III on your Quest Map, Silvia, and walk me through. Keep “The Hall of Mirrors” open."
      ]);
    }
  };

  // =========================================================================================
  // 59 · Station 26 debrief: the man in the glass, the golden feather, Fragment VII
  // =========================================================================================
  S[59] = {
    hermesInitial: (W) => clean([
      "We are through, Silvia. Twenty paces, every one of them yours. But I was not alone in there.",
      "Past the silver line, where the raiders took the lanterns, a man in a dark cloak walked ahead of me.",
      "Only in the glass, pane after pane; the corridor was empty. He never turned. In the bright door by the chamber he was gone.",
      "My twentieth pace landed on the chamber’s threshold. Across it lay a golden feather.",
      { ask: [
        { text: "Was it Pope-E?", silviaMsg: "Was it him, Hermes? Was it Pope-E?",
          reply: ["A masked man in the glass, walking the way he wanted us to walk. Yes, if mirrors ever told the truth.", "He went into the bright door, the one that lies, so that we would not. Again, Silvia."] },
        { text: "Did you see his face?", silviaMsg: "Did you see his face?",
          reply: ["Never. Only his back, his hood, and the way he walked.", "The walk Aurelia saw in 1970. On a man who should be old, and is not."] },
        { text: "Pick up the feather.", silviaMsg: "Pick up the feather, Hermes. Carefully.",
          reply: ["Done. Light as nothing, warm as a hand.", "It has a twin: the golden feather in your satchel since the very first day. I am sure of it."] }
      ] },
      "Fragment VII sat before a great mirror: a green copper roof under snow. A woman in grey drew one line in it. I turned. Nobody.",
      "Seven of nine. In 1998 I wrote on your page: ‘Only the light and the stage remain.’ I didn’t know I was writing to you."
    ]),
    choices: [
      {
        text: "He is not your enemy, Hermes.",
        silviaMsg: "He is not your enemy, Hermes. He keeps showing us the way.",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('reflection'); },
        hermesReply: [
          "He stole the Astrolabe, Silvia. Out of my own hands.",
          "And then he held every door. Hid the music instead of breaking it. Walked ahead of us in the glass so we wouldn’t get lost.",
          "All right. Not my enemy. Not yet my friend. ‘A man I need to meet.’"
        ]
      },
      {
        text: "Keep the feather for me.",
        silviaMsg: "Keep the feather for me, Hermes. I want it.",
        hermesReply: [
          "It is yours. I pressed it between my journal pages, where it cannot bend.",
          "Aurelia says it would make a good quill. ‘For signing something important.’ She won’t say what.",
          "You know what is worth keeping before I have even noticed it, Silvia."
        ]
      },
      {
        text: "Ask Aurelia about the black glass.",
        silviaMsg: "Ask Aurelia about the black glass by the chamber door.",
        hermesReply: [
          "She wouldn’t go near it. ‘No candle in it, so it looks like a way,’ she said. ‘The one lie that hides your face.’",
          "The Order set it by the door on purpose, she says: a trap for whoever trusts the glass that shows nothing.",
          "Then she said my name. My real name, very softly. And walked out before I could answer."
        ]
      }
    ]
  };

  S[60] = {
    hermesFinal: (W) => {
      const c = W.choice(59);
      return clean([
        interval('the glass is dark'),
        "We camp in the inner chamber, backs to the stone wall, so nobody in the glass can watch us blink.",
        c === 0 ? "‘A man I need to meet.’ The score so far: robbed my dome in September, never hurt us, led us past every false mirror."
          : c === 1 ? "The twin feather is in my journal now. The pages smell faintly of woodsmoke and frost."
          : c === 2 ? "She said my true name, the one I buried in 1971. For five seconds I was twenty-seven again."
          : null,
        "Fragment VII glints on Path III of your mirror map. Two shards left to the WHERE.",
        "Look up. Thirty paces above the stage, the lantern’s prisms just clicked half a notch. Amber light crossed our ceiling. Our next door."
      ]);
    }
  };

  // =========================================================================================
  // 61 · Station 27: the lantern in the dome, the iron pin of 1970, the terrace
  // =========================================================================================
  S[61] = {
    hermesInitial: (W) => clean([
      "Where we stand, Silvia: seven of nine pieces. Two more, and the mirror tells us the WHERE.",
      "A lantern hangs in the dome above the stage, thirty paces up. Eight sides, quartz prisms, a brass ring round its belly.",
      "Your page “The Kaleidoscope Lantern” tells it twice, in her hand and in mine.",
      "In 1970 she turned the prisms to the northern angle and dropped an iron pin into the gears.",
      "In 1998 I climbed up and found that pin still in the teeth, under twenty-eight years of dust. I did not pull it out.",
      "I don’t know why. I think I was waiting for her.",
      { ask: [
        { text: "Does she remember the pin?", silviaMsg: "Does Aurelia remember dropping the pin?",
          reply: ["Clearly. ‘So no stranger could turn the glass,’ she says. Then: ‘You were not a stranger. You should have pulled it.’", "I will be hearing that for the rest of my life."] },
        { text: "What is beyond the terrace?", silviaMsg: "What is beyond the terrace?",
          reply: ["The sky, the north, and somewhere north of that, the mountains.", "Your page “The Terrace Under the Stars” is hers: the terrace where she waited, once."] },
        { text: "Thirty paces up? Again?", silviaMsg: "Thirty paces up, Hermes? Again? Your knees!",
          reply: ["My knees have filed a formal complaint. I have filed it under ‘later’."] }
      ] },
      "She says the lantern is gentle. It wants to be turned, not fought. How shall we go up?"
    ]),
    choices: [
      {
        text: "Climb. I will read the rays.",
        silviaMsg: "Climb, Hermes. I have “The Kaleidoscope Lantern” open. I will read the rays for you.",
        hermesReply: [
          "Climbing. The stair winds round inside the dome, and the lantern turns above me like a slow glass bird.",
          "Read well, Silvia. I will turn whatever you tell me to turn."
        ]
      },
      {
        text: "Ask her about the terrace.",
        silviaMsg: "Ask Aurelia about the terrace. Who did she wait for there?",
        onPick: (W) => W.hint('s27-angle', 1),
        hermesReply: [
          "For me. On the night of the fire, with the lantern turned north to show me the way up.",
          "‘The northern angle,’ she said, ‘so that you would see it from the gorge.’ And I did not come.",
          "She says it without blame. That is worse, Silvia."
        ]
      },
      {
        text: "You couldn’t have known, Hermes.",
        silviaMsg: "You couldn’t have known she was waiting, Hermes. Don’t carry that up the stairs.",
        hermesReply: [
          "No, I could not. I keep telling myself that. It keeps not helping.",
          "But you are right. I won’t carry it up thirty paces. I leave it here, on the bottom step.",
          "Aurelia just picked it up and put it in her pocket. ‘I will hold it for a while.’ I let her."
        ]
      }
    ]
  };

  S[62] = {
    hermesFinal: (W) => {
      const c = W.choice(61);
      return clean([
        "We are at the lantern. Its prisms paint my sleeves and Aurelia’s face. Below it, a brass dial ringed with letters: the passage dial.",
        "When the light falls true, the terrace door opens. In the gear teeth sits the iron pin. Where she left it. Where I left it.",
        c === 1 ? "Aurelia’s hand is on the brass ring. ‘North,’ she says, as if telling it a secret."
          : c === 2 ? "I left it on the bottom step, as promised. Aurelia’s pocket looks heavier, though."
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
      "NORTH, Silvia. The prisms spelled it in amber on the passage dial, and the terrace door swung open on the night.",
      (has('order_kaleidoscope_lantern_answer') || localStorage.getItem('order_kaleidoscope_lantern_answer') === 'seen')   // (S27 stores 'seen')
        ? "And through the cracked lens of the Servant’s spectacles, the light split. A second word, under the first: ANSWER. Aurelia made me write it twice."
        : null,
      "More stars on this terrace than I’ve seen since the observatory. Aurelia’s hands went to two worn places on the parapet. They fit exactly.",
      { ask: [
        { text: "What does she see?", silviaMsg: "What does Aurelia see from the terrace?",
          reply: ["The north. A line of far mountains, with snow that catches the starlight.", "She says: ‘That is the way home.’ I did not ask whose home."] },
        { text: "Do you remember it too?", silviaMsg: "Do you remember this terrace too, Hermes?",
          reply: ["No. I was never up here. I was in the gorge, looking up at a light I did not understand.", "I understand it now. Fifty-six years late."] },
        { text: "Is it cold?", silviaMsg: "Is it cold up there? Put your coat round her.",
          reply: ["Freezing. My coat is round her. She says it smells of camel, lamp oil and me.", "She means it as a compliment. I think."] }
      ] },
      "Under a stone on the parapet: the third note sealed with ash. The circle and the line. ‘The last door does not need me. Walk.’",
      // (15-12, side quest «The copyist's hand», A-56) a nudge: the raiders' copy, shown to Hermes, reveals the margin line
      (!clue('margin_hand') && typeof window.getOwnedRelicIds === 'function' && window.getOwnedRelicIds().indexOf('raiders_survey') >= 0)
        ? "That slanted hand again. I’ve seen it somewhere else. Show me the raiders’ copy: Ask Hermes, then ‘Show Hermes something from the satchel’."
        : null,
      "Fragment VIII was in the lantern’s base: a lamp-post with two globes, in falling snow. And her third letter, August 1971, now in your Chronicles.",
      "The iron pin came out in my fingers when the lantern turned. She says it is mine now. What do we do first?"
    ]),
    choices: [
      {
        text: "Read the note to Aurelia.",
        silviaMsg: "Read the third note to Aurelia, Hermes. See what she says.",
        onPick: () => { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note3'); },
        hermesReply: [
          "I read it. She held it to the starlight and smiled, the way she smiles at the Servant when he hides a kindness.",
          "‘He is letting go,’ she said. ‘Whoever he is, he has brought you as far as he can.’",
          "Brought you, Silvia. Not us. I noticed that too."
        ]
      },
      {
        text: "Keep the pin. It belongs to both of you.",
        silviaMsg: "Keep the iron pin, Hermes. It belongs to both of you now.",
        hermesReply: [
          "It is in my coat with the key, the plumb-bob, the disc and the feather. I clank when I walk.",
          "She dropped it to keep strangers out. I left it to keep her in. Between us, a lantern stood still fifty-six years.",
          "You decided it belongs to both of us, so it does. That is how it works with you, Silvia."
        ]
      },
      {
        text: "Hermes, look at her, not at the mountains.",
        silviaMsg: "Hermes, stop looking at the mountains. Look at her.",
        hermesReply: [
          "I am looking.",
          "She is older than in my memory, and more herself. The starlight is kind to us both.",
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
        "Neither of us will go back inside. One shared coat, a freezing parapet, and the lantern wheeling over our heads like a tethered star.",
        { from: 'aurelia', say: "I told that lantern ‘north’ in 1970 and it stayed shut. It took you to wake it, Silvia." },
        c === 0 ? "‘The last door does not need me. Walk.’ In the frost it isn’t a taunt. It’s a promise, stepping out of your light."
          : c === 1 ? "The iron pin warms in my palm. Half a century in rust, and still unbroken."
          : c === 2 ? "Still watching her, not the mountains. She caught me twice and pretended to study Orion."
          : null,
        "Far north, near the snowline, a tiny firelight just woke and began to climb. Below us, every footlight on the great stage flared gold.",
        "Fragment VIII shines in Path III: the lamp-post in the snow. Eight of nine. The last shard waits on that stage. Then the mirror speaks."
      ]);
    }
  };

  // =========================================================================================
  // 65 · Station 28: the great stage, the frame, the Mirror Speaker's liturgy
  // =========================================================================================
  S[65] = {
    hermesInitial: (W) => clean([
      "Where we stand, Silvia: eight pieces of the mirror in my scarf, three letters from Aurelia, three notes sealed with ash.",
      "The great stage is lit. Every lamp in the tower at once, and nobody to light them.",
      "In the middle stands a frame of gilded wood, taller than a door, and empty. Nine places in it, of nine shapes.",
      "In its black the grey gown waits. For the first time she does not draw her line. She holds out her hand, palm up.",
      { ask: [
        { text: "Does she speak?", silviaMsg: "Does the Mirror Speaker say anything?",
          reply: ["Not yet. She is looking past me, at the wire. At you."] },
        { text: "Is Aurelia afraid?", silviaMsg: "Is Aurelia afraid?",
          reply: ["No. She stands very straight, the way she stood in the Oracle’s chamber.", "I am afraid enough for both of us."] },
        { text: "Where are the Ashes?", silviaMsg: "Where are the Ashes now?",
          reply: ["Gone from the tower. Not a hood, not a footprint, not a smell of smoke.", "For the first time since the plateau, Silvia, nobody is behind us."] }
      ] },
      "The ninth piece is on this stage. The WHEN is yours already; set the ninth, and the mirror gives you the WHERE.",
      "Your page “The Stage of the Mirror Speaker” has her liturgy. “Back to the Peaks” has the road after.",
      "They went into the frame in an order once. The order we found them, I think. But my hand shouldn’t set them, Silvia."
    ]),
    choices: [
      {
        text: "I will set them. Lay them out for me.",
        silviaMsg: "I will set them myself, Hermes. Lay all nine out where I can see them.",
        hermesReply: [
          "On my scarf, in a row: the moon, the window, the arch, the horse, the stair, the fountain, the roof, the lamp-post, the door.",
          "The Mirror Speaker has stepped back in the frame to give you room. Your hands, Silvia. I hold the lamp."
        ]
      },
      {
        text: "Hermes, you have earned this too.",
        silviaMsg: "You have earned this too, Hermes. Every room. Don’t stand at the back.",
        hermesReply: [
          "Beside the frame, then, not behind it. A great promotion for an old man who turned back at a door in 1998.",
          "But you set them, Silvia. I carried them; you won them. The frame knows the difference."
        ]
      },
      {
        text: "Ask Aurelia what the frame remembers.",
        silviaMsg: "Ask Aurelia what she remembers about this frame.",
        onPick: (W) => W.hint('s28-frame', 1),
        hermesReply: [
          "The mirror stood here once, whole, she says. The Order broke it in nine so that no single hand could use it.",
          "‘Each piece goes back in the order it was won. Each one knows its place by what it shows.’",
          "Then: ‘Let her do it. She has done everything else.’"
        ]
      }
    ]
  };

  S[66] = {
    hermesFinal: (W) => {
      const c = W.choice(65);
      return clean([
        "The nine pieces lie on my scarf at the foot of the frame. Each one holds a little corner of somewhere far away.",
        c === 1 ? "I am standing beside the frame, as you said. My knees are shaking, but they are shaking at the front."
          : c === 2 ? "Aurelia’s hand is on my arm. ‘In the order they were won,’ she whispers. ‘Not one before its time.’"
          : null,
        "In the empty frame the Mirror Speaker waits: a grey reflection with nothing to reflect.",
        "Open Path III on your Quest Map, Silvia. One last time."
      ]);
    }
  };

  // =========================================================================================
  // 67 · Station 28 debrief: the mirror whole, the place it shows, the climber far behind
  // =========================================================================================
  S[67] = {
    hermesInitial: (W) => clean([
      "It is whole, Silvia. The ninth piece went in, and the cracks closed like water.",
      "The glass doesn’t show the stage now. It shows a great stone house at night: arches, lamps, snow on the roof, people going in.",
      "The Mirror Speaker stood before it, and for one breath she was not grey. She drew her line under the picture, and was gone.",
      { from: 'quiet', say: 'The line is quiet' },
      { from: 'speaker', say: "Walk into the snow, untroubled." },
      "Silvia, did something just come down the wire? I didn’t send it. The key moved by itself.",
      { ask: [
        { text: "What did she say?", silviaMsg: "Did the Mirror Speaker say anything at the end?",
          reply: ["Five words, and she sent them to you herself. Backwards, like everything she does. Turn the glass and read them.", "Aurelia says it comes from the end of her liturgy, the one on your page."] },
        { text: "Where is that house?", silviaMsg: "Where is that house, Hermes?",
          reply: ["Its name is written under it in the glass, and now on your Quest Map, where the mirror hangs. Yours to read first.", "Your page “The Stage of the Mirror Speaker” already knew: north, through the alpine pass."] },
        { text: "Is Aurelia crying?", silviaMsg: "Is Aurelia crying?",
          reply: ["Yes. So am I. Neither of us is going to mention it."] }
      ] },
      { from: 'aurelia', say: [
        "Silvia. Aurelia. I took the wire from him; he never saw my hand move.",
        "For the first time in fifty-five years I saw myself in the glass: an old woman with snow in her hair, beside him.",
        "Whatever waits at the top of the mountain, I am not afraid of it now.",
        "You put the picture back together. I can do the same with what I remember."
      ] },
      "She gave the wire back and dried her eyes on my scarf. Then, far behind the house, I saw a white mountain road.",
      "Pope-E is climbing it, north, toward my tower. On his back, a bundle bright as brass. The Astrolabe. What now, Silvia?"
    ]),
    choices: [
      {
        text: "We follow him to the peaks.",
        silviaMsg: "We follow him, Hermes. To the peaks, to Tower I. All three of us.",
        hermesReply: [
          "All three of us. Aurelia is already packing. She packs faster than anyone I have ever known.",
          "“Back to the Peaks” has the road: north through the pass, the sighting line over the shoulder of Tower I. At first light, the snow.",
          "I am going home, Silvia. I never thought I would say that without being afraid."
        ]
      },
      {
        text: "Hermes, you were right to keep going.",
        silviaMsg: "You were right to keep going, Hermes. Every time you doubted, you kept going.",
        hermesReply: [
          "I doubted at every door in this tower. You noticed every time, and said nothing, or exactly the right thing.",
          "I did not keep going, Silvia. You kept me going. I just had the legs.",
          "Tomorrow, north: the observatory, and the man with the Astrolabe. I will doubt that too. And go anyway."
        ]
      },
      {
        text: "Ask Aurelia if she remembers the bridge.",
        silviaMsg: "Ask Aurelia if she remembers the bridge now. Gently.",
        hermesReply: [
          "I asked, gently. She looked north for a long time.",
          "‘Not yet,’ she said. ‘It is waiting for me at the top of the mountain. I will remember it there.’",
          "Then she took my hand: ‘And you will be there when I do.’ This time I will, Silvia."
        ]
      }
    ]
  };

  S[68] = {
    hermesFinal: (W) => {
      const c = W.choice(67), l = lean(W);
      return clean([
        "Nobody pretends to sleep. Far behind the house in the mirror, the man in the blackened silver mask just crested the ridge with our Astrolabe.",
        l === 'a' ? "You listened for Aurelia’s broken threads instead of forcing the lock, Silvia. And she brought nearly all of herself back."
          : l === 'h' ? "At every dark stair my knees and my pride wanted to stop. You kept me walking. I’ll take that nerve onto the pass."
          : "You called every shot in Tower III before I finished hesitating. Aurelia swears the founders would have handed you the key on day one.",
        c === 0 ? "Aurelia repacked twice: twin disc, iron pin, and the golden feather from my journal. ‘For signing something important.’ I stand guard."
          : c === 1 ? "Every door I nearly left bolted stands wide open behind us."
          : c === 2 ? "‘Waiting for me at the top.’ She said it without a tremor. I waited fifty-five years for the truth. I can wait one pass."
          : null,
        "Nine of nine. The WHERE is spoken. At dawn, 354° into the frost: Tower I, where it all began. And the last door."
      ]);
    }
  };

  window.WireMirror = { lean: () => lean(window.WireScript), where };
})();
