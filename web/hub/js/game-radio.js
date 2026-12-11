    // Hermes on the radio, inside the games (GAME_MASTER_GUIDE H-07 #5). While a station is open he speaks a short line
    // now and then, as if from the other end of the wire: when she arrives, after some of her misses, when he writes her
    // a note under the puzzle (hint-ladder.js announces 'eclipse-hint'), and once if she goes quiet for a long while.
    // He never gives anything away: the notes under the puzzle stay the only help. One line at a time, at the top of the
    // window, away from the subtitles; never over a film, a how-to, the satchel tray or a reward. A 📻 button in the
    // header lets her turn him off (order_radio_quiet) and on again. Story scenes (gates, Erg, dream, spyglass) are left out.
    (function () {
      'use strict';
      var QUIET = 'order_radio_quiet';
      var F = !!window.__radioFast;   // the smoke test does not wait a person's minutes
      var GAP_MS = F ? 400 : 18000, SHOW_MS = F ? 900 : 6500, OPEN_MS = F ? 200 : 2800, IDLE_MS = F ? 2500 : 80000;
      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function quiet() { return get(QUIET) === 'true'; }

      // The station games, each with how Hermes greets it (he is there; she guides him)
      var STAGE = { 'modal-hall-of-mirrors': 1, 'modal-shadow-theatre': 1, 'modal-mirror-stage': 1, 'modal-kaleidoscope-lantern': 1, 'modal-fly-tower': 1, 'modal-automaton-orchestra': 1, 'modal-masks-gate': 1, 'modal-camera-obscura': 1, 'modal-whispering-gallery': 1 };
      var PEAKS = { 'modal-fourth-door': 1, 'modal-alignment': 1, 'modal-cold-dome': 1, 'modal-burnt-chart': 1 };   // Tower I, the return
      var OPEN = {
        'modal-cairn-one': ['I am at the foundations, Silvia. Three of them, and the stones are heavy. Tell me which one to lift.',
                            'Never a big stone on a small one. I will not argue with the river.'],
        'modal-whispering-chasm': ['The chasm is whispering again. Walk me through it, one step at a time.'],
        'modal-salt-playa': ['Salt as far as I can see, white as paper. My eyes ache. Be my eyes, Silvia.'],
        'modal-desert-lexicon': ['The ruins are full of words, old ones. Read them with me.'],
        'modal-oasis-clepsydra': ['The water clock is dry, and every vessel waits for its hour. I will pour where you tell me.'],
        'modal-oasis-visions': ['The oasis plays tricks in this heat. Tell me what is real.'],
        'modal-sun-monolith': ['The Monolith is casting its long shadow. Today the sun is our tool, Silvia.'],
        'modal-sandstone-labyrinth': ['It is dark in here, and every wall looks like the last one. Keep your head clear. I will keep my feet quiet.'],
        'modal-cairn-four': ['The pillars are humming. Listen with me: the canyon always answers.'],
        'modal-solstice-arch': ['The arch is cold at this hour. Whatever we do, we do it before the sun clears the rim.'],
        'modal-polybius-stele': ['Rows and columns of worn letters. I need your patient eyes, Silvia. Mine are tired.'],
        'modal-oracle-horizon': ['She is right here, Silvia. Speak gently. I will repeat every word you send.'],
        'modal-masks-gate': [
          { who: 'Hermes', text: 'Twelve carved faces staring back, and someone stoked the hearth before we arrived. Careful, Silvia.' },
          { who: 'Aurelia', text: 'I knew this gate when the paint was wet. Look for the smile that lies.' }
        ],
        'modal-camera-obscura': [
          { who: 'Hermes', text: 'Total dark, and the city outside is hanging upside down across our wall. Tell me where to train the glass.' },
          { who: 'Aurelia', text: 'Flip the sky back on its feet, little bird. Something on that square moves only when watched.' }
        ],
        'modal-whispering-gallery': [
          { who: 'Hermes', text: 'Every breath slides round the stone rim and meets its own echo halfway. Watch which ring answers.' },
          { who: 'Aurelia', text: 'Stone remembers voices longer than paper. Catch the note before it crosses mine.' }
        ],
        // (11-12) a list, or a function that picks the lines for where she is in the game
        'modal-automaton-orchestra': function () {
          var act2 = false; try { act2 = localStorage.getItem('order_orchestra_act') === '2'; } catch (e) {}
          return act2 ? [
            { who: 'Hermes', text: 'Their song is pinned. Now the door wants its own.' },
            { who: 'Aurelia', text: 'Your page knows which one. Read it again.' }
          ] : [
            { who: 'Hermes', text: 'A music room, Silvia. And an empty drum.' },
            { who: 'Aurelia', text: 'The players still remember their song. Watch them.' }
          ];
        },
        // (11-12, clear game) the Fly Tower greets her by its part: the beam, the scenery, the curtain, or won
        'modal-fly-tower': function () {
          var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
          var a = g('order_fly_tower_act'), H = function (t) { return { who: 'Hermes', text: t }; }, A = function (t) { return { who: 'Aurelia', text: t }; };
          if (g('order_fly_tower_completed') === 'true') return [H('The curtain stays up tonight, Silvia.'), A('My old chalk tally is still on the cradle.')];
          if (a === '3') return g('order_fly_tower_stage') > '0'
            ? [H('The curtain hangs on its notch. Keep hauling.'), A('Short pulls, little bird. Keep the bob still.')]
            : [H('Now the curtain itself. Load its plate, then haul.'), A('Short pulls, little bird. Keep the bob still.')];
          if (a === '2') return g('order_fly_tower_flown') === '1'
            ? [H('The clouds are up. Now the painted sky.'), A('Its plate was hiding under the clouds.')]
            : [H('The brake is off. Now the fallen scenery.'), A('Each piece has a plate. Match it with weights.')];
          return [H('They are cutting the curtain’s lines! Level the beam, Silvia.'), A('Your page names the mark, little bird. Read it.')];
        },
        // (11-12, clear game) the greeting follows the part of the room she is in
        'modal-kaleidoscope-lantern': function () {
          var g = function (k) { try { return localStorage.getItem('order_kaleidoscope_lantern_' + k); } catch (e) { return null; } };
          var w = []; try { w = JSON.parse(g('weights') || '[]') || []; } catch (e) {}
          if (g('completed') === 'true') return [
            { who: 'Hermes', text: 'The terrace door is open, Silvia. Stars everywhere.' },
            { who: 'Aurelia', text: 'You lit our way again, little bird.' }
          ];
          if (g('north') === 'true') return (parseInt(g('terrace') || '0', 10) || 0) >= 3 ? [
            { who: 'Hermes', text: 'Five rays wait on the dial, Silvia.' },
            { who: 'Aurelia', text: 'Set them on the gold band. Read me the word.' }
          ] : [
            { who: 'Hermes', text: 'The night of the fire is still in the glass.' },
            { who: 'Aurelia', text: 'Light our way across the terrace, little bird.' }
          ];
          if (g('pin') === 'true') return w.length >= 4 ? [
            { who: 'Hermes', text: 'Level now. Which arch is north, Silvia?' },
            { who: 'Aurelia', text: 'I turned the glass to the northern angle.' }
          ] : [
            { who: 'Hermes', text: 'The pin is out, but the lantern hangs crooked.' },
            { who: 'Aurelia', text: 'Its weights fell. My page shows where they hung.' }
          ];
          return [
            { who: 'Hermes', text: 'A lantern over the void, Silvia. Its ring is jammed.' },
            { who: 'Aurelia', text: 'Hear the old drum tick? Rock the ring with it.' }
          ];
        },
        // (11-12, clear game) Station 28 greets her where she is: the pieces, her hands, the arches, the dial
        'modal-mirror-stage': function () {
          var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
          var n = parseInt(g('order_mirror_stage_set') || '0', 10) || 0, arches = 0;
          try { arches = (JSON.parse(g('order_mirror_stage_arches') || '[]') || []).length; } catch (e) {}
          var H = function (t) { return { who: 'Hermes', text: t }; }, A = function (t) { return { who: 'Aurelia', text: t }; };
          if (g('order_mirror_stage_completed') === 'true') return [H('Still on the stage. The house still shines in the glass.'), A('The needle still points north, through the pass.')];
          if (n >= 9 && arches >= 5) return [H('The glass has spoken. The dial is in her hand.'), A('Set the bearing your page gives. Then let go.')];
          if (n >= 9) return [H('The mirror is whole. It shows a house in snow.'), A('Your page says what to count. Count with me.')];
          if (n === 8 && (parseInt(g('order_mirror_stage_sym') || '0', 10) || 0) >= 3) return [H('The ninth piece lies whole on the velvet.'), A('She made it with your hands. Lay it, Silvia.')];
          if (n === 8) return [H('Eight are in. A woman in grey, in the side mirror.'), A('Watch her hands, little bird. Be her mirror.')];
          if (n > 0) return [H('The frame waits where we left it.'), A('The next gap glows. Which room does it show?')];
          return [H('A real stage, Silvia. And the mirror, in nine pieces.'), A('Each glowing gap shows a room. Remember its gift.')];
        },
        // (11-12, clear game) the Shadow Theatre greets her by its part: the stage, the play, the memories, the word, or won
        'modal-shadow-theatre': function () {
          var g = function (k) { try { return localStorage.getItem('order_shadow_theatre_' + k); } catch (e) { return null; } };
          var L = function (h, a) { return [{ who: 'Hermes', text: h }, { who: 'Aurelia', text: a }]; };
          var k = parseInt(g('scenes') || '0', 10) || 0, t = parseInt(g('tableaux') || '0', 10) || 0;
          if (g('completed') === 'true') return L('We stayed until the lamps burned low, Silvia.', 'I keep the disc in my lap. Light them once more.');
          if (k >= 3 && t >= 3) return L('Six letters, Silvia. Say them as one word.', 'Two from each scene, in the play’s order.');
          if (k >= 3) return L('Her memory is on the linen again.', 'Lay the shadows on my drawing, little bird.');
          if (g('set') === 'true') return L('The book is open at Scene ' + ['I', 'II', 'III'][k] + '.', 'Set each line, then ring. Read the letters fast.');
          return L('A little shadow theatre, Silvia. Three cold lamps.', 'Your page draws the stage. Set it as it was.');
        },
        // (11-12, clear game) the greeting follows the part of the hall she is in
        'modal-hall-of-mirrors': function () {
          var g = function (k) { try { return localStorage.getItem('order_hall_of_mirrors_' + k); } catch (e) { return null; } };
          var L = function (h, a) { return [{ who: 'Hermes', text: h }, { who: 'Aurelia', text: a }]; };
          if (g('completed') === 'true') return L('We rested in the chamber, under the feather’s light.', 'The line on the great mirror is still there.');
          if (g('act') === '3') {
            if (g('door') === 'true') return L('The plain door gave. Now the Order’s count: twenty paces.', 'From my lamp at the gate. I will count aloud.');
            if ((parseInt(g('chase') || '0', 10) || 0) >= 4) return L('Two doors at the east end. The glass lies about one.', 'Choose slowly, little bird. A wrong door costs a candle.');
            return L('Someone walks in the glass ahead of me, Silvia.', 'Watch the panes. When he shows, bring the candle.');
          }
          if (g('act') === '2' || g('axis') === 'true') return L('Back on the silver axis. Three mirrors still hang wrong.', 'Each mirror has a twin across the axis.');
          return L('A hall of glass, Silvia. Twenty paces to the chamber.', 'Lift his candle before each step. The glass will answer.');
        },
        // (11-12, clear game) the greeting follows the part she is in: the dome, the mirrors, the burning-glass, or the shelf open
        'modal-cold-dome': function () {
          var g = function (k) { try { return localStorage.getItem('order_cold_dome_' + k); } catch (e) { return null; } };
          var L = function (h, a) { return [{ who: 'Hermes', text: h }, { who: 'Aurelia', text: a }]; };
          if (g('completed') === 'true') return L('The shelf stands open. The case is safe.', 'And the lamp on the stair still burns.');
          if (g('act') === '3' && g('slit') === 'true') return L('Her light is in the glass. Keep it there.', 'Watch the mirrors, little bird. The frost comes back.');
          if (g('slit') === 'true') return L('Polaris is still in the slit, Silvia.', 'Carry her thread from glass to glass, to the shelf.');
          return L('My own observatory, open to the wind. Turn the dome north.', 'Fifty-five years since I stood under this iron curve.');
        },
        // (11-12, clear game) the greeting follows the part she is in: the pieces, the night, the dome, or the chart won
        'modal-burnt-chart': function () {
          var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
          var placed = 0; try { placed = (JSON.parse(g('order_burnt_chart_placed') || '[]') || []).length; } catch (e) {}
          if (g('order_burnt_chart_completed') === 'true') return [
            { who: 'Hermes', text: 'The chart lies whole. Look up at our sky whenever you like.' },
            { who: 'Aurelia', text: 'And my line is still there, in the margin.' }
          ];
          if (placed >= 8 && g('order_burnt_chart_act') === '3') return [
            { who: 'Hermes', text: 'Our night is on the dome. Find me its six stars.' },
            { who: 'Aurelia', text: 'Know each one by its neighbours, Silvia.' }
          ];
          if (placed >= 8) return [
            { who: 'Hermes', text: 'The chart is whole, but the glass shows another night.' },
            { who: 'Aurelia', text: 'Turn it back to 23 September. Watch the needle.' }
          ];
          return [
            { who: 'Hermes', text: 'Eight burnt pieces of one sky. I never had the heart.' },
            { who: 'Aurelia', text: 'Lay each pin-hole on a stud. The light will show you.' }
          ];
        },
        // (11-12, clear game) the greeting follows where she is on the terrace
        'modal-alignment': function () {
          var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
          if (g('order_alignment_completed') === 'true') return [
            { who: 'Hermes', text: 'Only his mask on the stone now.' },
            { who: 'Aurelia', text: 'It is not the same man. Not any more.' }
          ];
          if (g('order_alignment_last_move') === 'done') return [
            { who: 'Hermes', text: 'The glass is still frosted, Silvia.' },
            { who: 'Aurelia', text: 'Three lines, one point. Draw them.' }
          ];
          if (g('order_alignment_discs') === 'joined') return [
            { who: 'Hermes', text: 'Her disc lies on mine. One ring left.' },
            { who: 'Aurelia', text: 'Hold it true until he lets go.' }
          ];
          if (g('order_alignment_plumb') === 'still') return [
            { who: 'Hermes', text: 'The bob is still. Now the two bearings.' },
            { who: 'Aurelia', text: 'Watch his glove, little bird, not the rings.' }
          ];
          return [
            { who: 'Hermes', text: 'Quiet, Silvia. He is across the terrace, watching.' },
            { who: 'Aurelia', text: 'The plumb line first. Then the bearings.' }
          ];
        },
        // (11-12) the greeting follows where she is: the call, the rings, the Vault, or the Vault after the end
        'modal-fourth-door': function () {
          var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
          if (g('order_game_finished_at')) return [
            { who: 'Hermes', text: 'The lamps are still lit, Silvia. Welcome back.' },
            { who: 'Aurelia', text: 'Stay as long as you like. It is yours.' }
          ];
          if (g('order_fourth_door_completed') === 'true') return [
            { who: 'Hermes', text: 'Warm in here, after all that snow.' },
            { who: 'Aurelia', text: 'Take your time, Silvia. Nothing here will close.' }
          ];
          if (g('order_fourth_door_called') === 'true') return [
            { who: 'Hermes', text: 'The six rings are awake. Not a letter on them.' },
            { who: 'Aurelia', text: 'The key is the one she answers to.' }
          ];
          return [
            { who: 'Hermes', text: 'A bronze door, six rings, and no keyhole.' },
            { who: 'Aurelia', text: 'It knows my call. Listen, then knock it back.' }
          ];
        }
      };
      var ROOM_MISS = {
        'modal-masks-gate': [
          { who: 'Hermes', text: 'That face stays shut. Check the chisel mark along its cheek.' },
          { who: 'Aurelia', text: 'Wrong jaw, wrong brow. The gate knows flattery from truth.' }
        ],
        'modal-camera-obscura': [
          { who: 'Hermes', text: 'Blurred glass. Remember the world through a pinhole is inverted twice.' },
          { who: 'Aurelia', text: 'Not that roof — the shadow leans the other way at dusk.' }
        ],
        'modal-whispering-gallery': [
          { who: 'Hermes', text: 'That voice dies in the mortar. Shift your ear one arch over.' },
          { who: 'Aurelia', text: 'Empty stone. Listen for the echo that arrives half a beat late.' }
        ],
        'modal-automaton-orchestra': [
          { who: 'Hermes', text: 'Flat brass — the pin slipped the score. Read the rest again.' },
          { who: 'Aurelia', text: 'No, that chord belonged to a different winter. Try the bar before it.' }
        ],
        'modal-fly-tower': [
          { who: 'Hermes', text: 'Wrong rope — I felt an iron weight shift in the dark above us.' },
          { who: 'Aurelia', text: 'Slack line! Ease off before the batten drops.' }
        ],
        'modal-kaleidoscope-lantern': [
          { who: 'Hermes', text: 'The colours scatter across the dark. One notch back on the prism.' },
          { who: 'Aurelia', text: 'Not that facet — the red glass must cross the silver beam.' }
        ],
        'modal-mirror-stage': [
          { who: 'Hermes', text: 'That shard refuses the frame. Feel the bevel on its left edge.' },
          { who: 'Aurelia', text: 'Wait — that reflection belongs to another room. Turn it round.' }
        ],
        'modal-shadow-theatre': [
          { who: 'Hermes', text: 'The silhouette blurs on the linen. Move the lamp closer or trade the cut-out.' },
          { who: 'Aurelia', text: 'Not that pose. The tower stood taller than that in my sketch.' }
        ],
        'modal-hall-of-mirrors': [
          { who: 'Hermes', text: 'Cold glass — another phantom corridor. Follow the real candle flame.' },
          { who: 'Aurelia', text: 'Do not step through that pane! Its reflection lacks a shadow.' }
        ],
        'modal-cold-dome': [
          { who: 'Hermes', text: 'Blind mirror — the starlight missed the shutter slit. Count the brass teeth.' },
          { who: 'Aurelia', text: 'Too far east. Our old dome always leaned half a breath left.' }
        ],
        'modal-burnt-chart': [
          { who: 'Hermes', text: 'Not that one. Let the light draw its figure, and check it against your page.' },
          { who: 'Aurelia', text: 'Look at the ink grain, Silvia — my cross-hatching never crossed a meridian like that.' }
        ],
        'modal-fourth-door': [
          { who: 'Hermes', text: 'The bronze ring grinds and stops. Check the outer ring against your notes.' },
          { who: 'Aurelia', text: 'Do not force the rings — watch how the shadow on the bronze refuses to line up.' }
        ]
      };
      var ROOM_IDLE = {
        'modal-masks-gate': [
          { who: 'Hermes', text: 'No rush. I am checking whether the ash on this sill is still warm.' },
          { who: 'Aurelia', text: 'Take your time — these carved mouths have kept quiet for half a century.' }
        ],
        'modal-camera-obscura': [
          { who: 'Hermes', text: 'I can still smell tallow in the lens hood. Wait while your eyes adjust.' },
          { who: 'Aurelia', text: 'The upside-down sky moves slower than we think. Watch the spires.' }
        ],
        'modal-whispering-gallery': [
          { who: 'Hermes', text: 'Do you hear it? Someone is tapping stone on the far side — three taps, then silence.' },
          { who: 'Aurelia', text: 'Steady. Even quiet air carries secrets across this vault.' }
        ],
        'modal-automaton-orchestra': [
          { who: 'Hermes', text: 'The brass violinist still holds horsehair on her bow. Ready on your beat.' },
          { who: 'Aurelia', text: 'Whenever you find the measure, Silvia, I will count time with you.' }
        ],
        'modal-fly-tower': [
          { who: 'Hermes', text: 'Snow on the wind up here. My hand is on the rope.' },
          { who: 'Aurelia', text: 'Stuck? Read your page again, little bird.' }
        ],
        'modal-kaleidoscope-lantern': [
          { who: 'Hermes', text: 'Dust motes are spinning in the warm lens beam like tiny planets.' },
          { who: 'Aurelia', text: 'Look at the dark floor below us — even unlit, it waits for the pattern.' }
        ],
        'modal-mirror-stage': [
          { who: 'Hermes', text: 'Nine shards, three towers, and one bright centre I cannot explain.' },
          { who: 'Aurelia', text: 'Take every seam slowly, Silvia. This mirror has waited since 1971.' }
        ],
        'modal-shadow-theatre': [
          { who: 'Hermes', text: 'The cotton screen glows pale gold in the dark. I have all the figures lined up.' },
          { who: 'Aurelia', text: 'No hurry. Some stories take a moment to cast the right silhouette.' }
        ],
        'modal-hall-of-mirrors': [
          { who: 'Hermes', text: 'Careful — even my reflection seems a fraction slow to blink here.' },
          { who: 'Aurelia', text: 'Check the candle height in each pane before we move a boot.' }
        ],
        'modal-cold-dome': [
          { who: 'Hermes', text: 'Snow drifts through the cracked shutter right onto my desk. Ready when you are.' },
          { who: 'Aurelia', text: 'Fifty-five winters under frost, and the brass gears still turn true.' }
        ],
        'modal-burnt-chart': [
          { who: 'Hermes', text: 'My thumb still knows the ridge where the fire caught this page.' },
          { who: 'Aurelia', text: 'Breathe gently over the ash, Silvia. We have time to read every star.' }
        ],
        'modal-fourth-door': [
          { who: 'Hermes', text: 'Aurelia has both palms on the bronze now. Something warm answers beneath her fingers.' },
          { who: 'Aurelia', text: 'Six rings. Every door we walked through is listening from the other side.' }
        ]
      };
      var MISS = {
        desert: ['Not that one. No harm done. Again.',
                 'The desert forgives a wrong step if you take the next one slowly.',
                 'Breathe, Silvia. I am in no hurry, and the sand is not either.',
                 'Wrong, but now we know one more thing that is not the answer.',
                 'Close, I think. Try it another way.'],
        stage: ['Not that. The theatre is patient; it has waited fifty years.',
                'Every actor misses a line at the first rehearsal. Again.',
                'A miss. Nobody is watching but me, and I am on your side.',
                'Breathe. The mirror will still be here when you are ready.'],
        peaks: ["Not that way. This house has waited fifty-five years; it can wait for one more try.", "A miss. Light is patient, Silvia. It will go wherever you send it.", "Gently. A mirror gives back twice what you turn it, and twice what you hurry it.", "Look at what stands round it, Silvia, not at the thing itself."]
      };
      var IDLE = {
        desert: ['Still with me? Take your time. I am resting my feet.',
                 'No rush. I am sketching the place in the notebook while you think.'],
        stage: ['I am waiting in the wings for your cue. Take all the time you need.',
                'No rush. The theatre is quiet, and so am I.'],
        peaks: ["No rush. I am counting the rivets of my own dome, to see what they took.", "Aurelia is warming her hands at their brazier. She says it is the only good thing they left."]
      };
      var NOTE = {
        1: 'I wrote you a note under the puzzle. Read it when you want, not before.',
        2: 'Another note under the puzzle. It is the rule of the thing, the way I understand it.',
        3: 'One last note under the puzzle: the first step, done together. The rest is yours.'
      };

      // ---- state of the open game
      var cur = null;       // { modal, id, idleSaid, misses, lastAct }
      var last = 0, hideT = 0, idleT = 0, openT = 0, waitT = 0;
      var said = {};        // the greeting is said once per station per visit to the page
      var nth = 0;
      function pick(list) { nth++; return list[nth % list.length]; }
      // rooms where Hermes keeps quiet after his greeting (S31: the masked man hears everything): no idle or miss lines
      var HUSHED = { 'modal-alignment': 1 };
      function path(id) { return PEAKS[id] ? 'peaks' : STAGE[id] ? 'stage' : 'desert'; }
      function shown(el) { return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }

      // something else has the screen: a film, a how-to, the satchel tray, a reward, or the game's own film shot
      function busy(modal) {
        var cine = document.getElementById('cinematic-layer');
        if (cine && !cine.hidden) return true;
        if (window.RelicUse && window.RelicUse.isOpen()) return true;
        if (modal.querySelector('.chasm3d-stage.is-cine')) return true;
        if (shown(document.getElementById('modal-item-acquired'))) return true;
        var blockers = modal.querySelectorAll('.chasm3d-howto:not([hidden]), [role="region"][id$="-howto"]:not([hidden]), [id$="-victory"]:not([hidden]), .chasm3d-reward.is-on');
        for (var i = 0; i < blockers.length; i++) if (shown(blockers[i])) return true;
        return false;
      }

      // ---- the line on screen
      function strip(modal) {
        // over the 3D scene when there is one (centred on what she watches, clear of the side panel), else under the header
        var stage = modal.querySelector('.chasm3d-stage'), win = stage || modal.firstElementChild;
        if (!win) return null;
        var s = win.querySelector(':scope > .game-radio');
        if (!s) {
          s = document.createElement('div');
          s.className = 'game-radio';
          s.setAttribute('role', 'status');
          s.setAttribute('aria-live', 'polite');
          s.innerHTML = '<span class="gr-ico" aria-hidden="true">📻</span><span class="gr-who">Hermes</span><span class="gr-text"></span>';
          win.appendChild(s);
        }
        var head = stage ? null : win.querySelector('[class*="header-bar"]');
        s.style.top = (stage ? 12 : (head ? head.offsetHeight : 56) + 10) + 'px';
        return s;
      }
      function say(entry, force) {
        var who = 'Hermes', text = entry;
        if (entry && typeof entry === 'object') {
          who = entry.who || 'Hermes';
          text = entry.text;
        }
        if (!cur || !text || quiet()) return false;
        var now = Date.now();
        // a clear game (clear-ui.js): the line goes to the big Wire over the scene, which keeps its own pace and queue
        if (window.ClearUI && window.ClearUI.on(cur.modal)) {
          if (!force && now - last < GAP_MS) return false;
          last = now;
          armIdle();
          return window.ClearUI.wire(cur.modal, { who: who, text: text, kind: entry && entry.kind, n: entry && entry.n, low: !!(entry && entry.low) });
        }
        if (!force && now - last < GAP_MS) return false;
        if (busy(cur.modal)) return false;
        // a subtitle is on: a line that must be said waits for it, any other is let go
        if (shown(cur.modal.querySelector('.chasm3d-subtitle.is-on')) || shown(cur.modal.querySelector('.calm-toast.is-on'))) {   // or a notice of the game (calm-panel.js)
          if (force) { clearTimeout(waitT); waitT = setTimeout(function () { say({ who: who, text: text }, true); }, 2500); }
          return false;
        }
        var s = strip(cur.modal);
        if (!s) return false;
        var whoEl = s.querySelector('.gr-who');
        if (whoEl) whoEl.textContent = who;
        s.classList.toggle('is-aurelia', who === 'Aurelia');
        s.querySelector('.gr-text').textContent = text;
        s.classList.remove('is-on'); void s.offsetWidth; s.classList.add('is-on');
        last = now;
        var fx = window.sfx;
        try { if (fx && fx.playTelegraphArrival) fx.playTelegraphArrival(); } catch (e) {}
        clearTimeout(hideT);
        clearTimeout(waitT);
        if (cur) armIdle();
        hideT = setTimeout(function () { s.classList.remove('is-on'); }, onFor(text));
        window.__radioLines = (window.__radioLines || []).concat(text).slice(-20);   // for the smoke test
        return true;
      }
      function onFor(text) {
        var t = (text && typeof text === 'object') ? text.text : text;
        return SHOW_MS + (F ? 0 : Math.min(4000, String(t || '').length * 25));
      }
      function hush() {
        clearTimeout(hideT); clearTimeout(idleT); clearTimeout(openT); clearTimeout(waitT);
        if (cur) { var s = cur.modal.querySelector('.game-radio'); if (s) s.classList.remove('is-on'); }
      }

      // ---- what makes him speak
      // a greeting and an idle line are small talk: on a clear game's Wire they never push out a line the room is waiting to say
      function low(e) { if (!e) return e; return typeof e === 'object' ? Object.assign({}, e, { low: true }) : { who: 'Hermes', text: e, low: true }; }
      function greet(tries) {
        if (!cur || said[cur.id]) return;
        if (busy(cur.modal) && tries < 12) { openT = setTimeout(function () { greet(tries + 1); }, 2000); return; }
        var lines = OPEN[cur.id] || [];
        if (typeof lines === 'function') lines = lines() || [];
        if (say(low(lines[0]), true)) {
          said[cur.id] = true;
          if (lines[1]) openT = setTimeout(function () { if (cur) say(low(lines[1]), true); }, onFor(lines[0]) + (F ? 200 : 1500));
        }
      }
      function armIdle() {
        clearTimeout(idleT);
        if (!cur || cur.idleSaid || HUSHED[cur.id]) return;
        // counted from her last touch or his last line, whichever came later
        var since = function () { return Math.max(last, cur ? cur.lastAct : 0); };
        idleT = setTimeout(function () {
          if (!cur || cur.idleSaid || document.visibilityState === 'hidden') return;
          if (Date.now() - since() < IDLE_MS - 50) { armIdle(); return; }
          if (say(low(pick(ROOM_IDLE[cur.id] || IDLE[path(cur.id)])))) cur.idleSaid = true; else armIdle();
        }, Math.max(200, since() + IDLE_MS - Date.now()));
      }
      function onAct() { if (cur) { cur.lastAct = Date.now(); armIdle(); } }
      window.addEventListener('eclipse-hint', function (e) {
        var d = e.detail || {};
        if (!cur) return;
        // a clear game: the hint itself goes on the Wire, sealed in gold (clear-ui.js); its station's own lines answer the misses
        if (window.ClearUI && window.ClearUI.on(cur.modal)) {
          if (d.kind === 'level' && d.text) { clearTimeout(openT); window.ClearUI.wire(cur.modal, { who: 'Hermes', text: d.text, kind: 'hint', n: d.n }); }
          return;
        }
        if (d.kind === 'level' && NOTE[d.n]) { clearTimeout(openT); say(NOTE[d.n], true); return; }
        if (d.kind === 'fail' && !HUSHED[cur.id]) {
          cur.misses++;
          // the first miss, the third, the fifth: not every one (a radio that talks at each slip is a nag)
          if (cur.misses === 1 || cur.misses === 3 || cur.misses === 5) say(pick(ROOM_MISS[cur.id] || MISS[path(cur.id)]));
        }
      });

      // ---- the games open and close
      function opened(modal) {
        if (cur && cur.modal === modal) return;
        hush();
        cur = { modal: modal, id: modal.id, idleSaid: false, misses: 0, lastAct: Date.now(), beats: {} };
        // in the Cold Dome the ghost hand shows the first touch: his greeting waits until it has gone
        openT = setTimeout(function () { greet(0); }, OPEN_MS + (!F && modal.id === 'modal-cold-dome' ? 7000 : 0));
        armIdle();
      }
      function closed(modal) {
        if (!cur || cur.modal !== modal) return;
        hush();
        if (window.ClearUI && window.ClearUI.on(modal)) window.ClearUI.clearWire(modal);
        cur = null;
      }
      function isOpen(modal) { return getComputedStyle(modal).display !== 'none'; }

      // the 📻 switch in the header, next to the ✕ (inside the 3D tools when the game has them)
      function paintToggle(b) {
        var off = quiet();
        b.setAttribute('aria-pressed', off ? 'false' : 'true');
        b.setAttribute('aria-label', off ? 'Let Hermes speak on the radio' : 'Turn Hermes’s radio off');
        b.title = off ? 'Hermes’s radio: off' : 'Hermes’s radio: on';
        b.classList.toggle('is-off', off);
      }
      function toggles() { return document.querySelectorAll('.gr-toggle'); }
      function addToggle(modal) {
        var head = modal.querySelector('[class*="header-bar"]');
        var close = head && head.querySelector('[class*="close-btn"]');
        if (!head || !close || head.querySelector('.gr-toggle')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gf-btn gr-toggle';
        b.textContent = '📻';
        b.addEventListener('click', function () {
          set(QUIET, quiet() ? 'false' : 'true');
          [].forEach.call(toggles(), paintToggle);
          if (quiet()) hush();
          else if (cur) { last = 0; say('I am back on the wire, Silvia.', true); }
        });
        var tools = head.querySelector('.gf-tools');
        if (tools) tools.insertBefore(b, tools.firstChild);
        else head.insertBefore(b, close);
        paintToggle(b);
      }

      function init() {
        Object.keys(OPEN).forEach(function (id) {
          var modal = document.getElementById(id);
          if (!modal) return;
          addToggle(modal);
          new MutationObserver(function () { if (isOpen(modal)) opened(modal); else closed(modal); })
            .observe(modal, { attributes: true, attributeFilter: ['style'] });
          ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { modal.addEventListener(ev, onAct, { passive: true }); });
          if (isOpen(modal)) opened(modal);
        });
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') armIdle(); });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();

      function beat(key, entry, opts) {
        if (!cur || !entry || quiet() || HUSHED[cur.id]) return false;
        var k = String(key || '');
        if (k && cur.beats && cur.beats[k]) return false;
        var force = !!(opts && opts.force);
        var minGap = F ? 0 : 9000;
        if (!force && Date.now() - last < minGap) return false;
        var spoke = say(entry, true);
        if (spoke && k && cur && cur.beats) cur.beats[k] = true;
        return spoke;
      }

      window.GameRadio = { say: function (t) { return say(t, true); }, quiet: quiet, hush: hush, beat: beat };
      window.EclipseRadio = { beat: beat, say: function (t) { return say(t, true); }, quiet: quiet };
    })();
