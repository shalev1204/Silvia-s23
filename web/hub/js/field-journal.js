    // Hermes's Field Notebook (docs/IDEAS_BACKLOG.md #2), a tab of Chronicles (14-12). One page per solved game of the
    // Desert Path, in Hermes's voice: when Silvia solved it (and how long after he got there), what it gave, how she
    // solved it (misses and Hermes's notes from the hint ladder), a sketch and a line he sent on the Field Wire.
    // State: order_journal = { gameId: { at, fails, notes, arrived } }, written the moment a game is seen going from
    // unsolved to solved (it travels with the cloud save). A game already solved when the notebook first saw it gets
    // an undated page. A tester reset that unsolves a game tears its page out.
    window.EclipseNotebook = (function () {
      'use strict';
      var KEY = 'order_journal';
      var POLL_MS = 1500;
      var HINT_PREFIX = { cairn1: 'cairn1-', chasm: 's10-', playa: 's11-', lexicon: 's12-', clepsydra: 's13-' };
      // Walks that end at a game: start key and hours (a skipped walk has no arrival time)
      var WALKS = {
        chasm: ['order_chasm_march_start', 'order_chasm_march_bypassed', 26],
        playa: ['order_playa_march_start', 'order_playa_march_bypassed', 10],
        s14: ['order_monolith_march_start', 'order_monolith_march_bypassed', 12],
        s15: ['order_labyrinth_march_start', 'order_labyrinth_march_bypassed', 6],
        s16: ['order_cairn4_march_start', 'order_cairn4_march_bypassed', 18],
        s17: ['order_cairn5_march_start', 'order_cairn5_march_bypassed', 18],
        s18: ['order_stele_march_start', 'order_stele_march_bypassed', 6],
        s20: ['order_masks_march_start', 'order_masks_march_bypassed', 18]
      };
      var T = './assets/thumbnails/';
      var PAGES = {
        cairn1: {
          note: 'Wash River, at dawn. Four river stones lifted and set down again on Silvia’s word, and the base opened. A sandstone disc, a sun above a wavy line: the Wash River seal, now in my satchel.',
          quote: 'The last stone settled and the whole base gave a soft click, as if the river itself had exhaled.',
          earned: ['Seal of Cairn I'], sketch: './assets/chat/sketch_cairn_one.webp'
        },
        chasm: {
          note: 'The Whispering Chasm. A maze of red walls that whispered at every fork. Silvia had the whole map on her sheet; I had only the next turn. Six relics, six runes, and I came out at the Oasis Gate with water in my skins.',
          earned: ['The way through the gorge', 'The Nomad\'s Passphrase', 'A new glyph: X'], ledger: ['The Line of the Gate'], sketch: './assets/chat/sketch_chasm_mouth.webp'
        },
        playa: {
          note: 'The Salt Playa. Every slab looked solid, and half of them were not. Silvia read the facets and I walked where she said: seven stones, the letters of CRYSTAL for the post of the Order, and then the Great Salt Sump at noon, where I was only her eyes. On the far shore a marker of the Order kept a line to check and a little brass balance.',
          quote: 'If we had walked where the salt looked firmest, I would be in the brine.',
          earned: ['A safe road across the salt', 'The keyword CRYSTAL', 'The Surveyor\'s Balance', 'A new glyph: Q'], ledger: ['The Line of the Salt', 'The Line of the Shore'], sketch: T + 'salt_playa_preview.webp'
        },
        lexicon: {
          note: 'Camp VII, among the nomad steles, by moonlight. Two of the riders stayed behind: one asleep by the fire, one walking a round with a torch past the stones. Silvia read the ten words and I brushed them clean between his turns; PHOENIX freed the needle and 194° rang the bronze like a bell. It woke the camp, and I ran through the old walls by the letters of the sigil. At the cold hearth the raider\'s knife had cut their name: the BC Ashes.',
          quote: 'On the hearth stone their name is scratched under a bird of fire: the BC Ashes.',
          earned: ['The Desert Sigil: PHOENIX', 'The Al-Qibla bearing: 194° SSW, and 14° NNE to Tower II', 'Their name: the BC Ashes', 'A new glyph: Z'], ledger: ['The Stargazer Proportion', 'The Line of the Dial'], sketch: T + 'desert_lexicon_preview.webp'
        },
        clepsydra: {
          note: 'Camp VIII, at noon. The heat built four basins and I nearly believed them. Silvia kept the one story the page allowed at each, engraved the sum, and the basins went out. Under a falcon cut in the rock the cleft was cold. Four skins full, a brass falcon in the cache, and two lines to check: P − A = 14 and Q + Z = 19. The camel tracks did not stop.',
          quote: 'The basins went out like a lamp. The cleft under the beak is cold.',
          earned: ['The four water skins', 'The falcon weight'], ledger: ['The Falcon Inscription', 'The Line of the Cleft'], sketch: T + 'oasis_clepsydra_preview.webp'
        },
        // the gates: what was said on the steps, from the road she took (gates-road.js keeps the flags)
        gates: {
          get note() {
            var f = jsonOf('order_gates_flags'), tone = get('order_gates_path') || 'humble', out = [];
            out.push('The gates of Tower II, at last light. ' + ({
              bold: 'Silvia sent me up the steps hard, and the old Servant of the Oracle made me earn every one of them.',
              observer: 'Silvia had me look before I spoke, and the old Servant of the Oracle took note of it.'
            }[tone] || 'Silvia sent me up the steps with my hat in my hand, and the old Servant of the Oracle answered in kind.'));
            if (f.recognized) out.push('He remembered me: the boy with the star-charts and lamp oil on his sleeves.');
            if (f.testPassed) out.push(f.tlook ? 'He asked how many points the star on his staff had. I could not be sure in that light; Silvia counted eight.' : 'He asked how many points the star on his staff had, and Silvia counted eight before I had even looked.');
            else if (f.stumbled) out.push('He asked how many points the star on his staff had, and we missed it twice.');
            if (f.duel === 'won') out.push('Silvia beat him at his own riddles. He asked us to tell no one, and I have written it only here.');
            else if (f.duel === 'lost') out.push('He beat us at his riddles, and took my lamp oil for it.');
            if (f.gaveOil) out.push('My lamp oil went into the fire dying by his column.');
            if (f.lieCaught) out.push('Silvia caught him in his one lie, and he paid it with a bronze coin.');
            else if (f.angered) out.push('Silvia called a true word of his a lie. He has not forgotten it.');
            else if (f.lieHeard) out.push('He told us the bronze doors open at dawn. I have written it down as he said it.');
            if (f.warned) out.push('He told us of the riders who climbed his stairs two nights before, asking after his charts and his well.');
            if (f.statues) out.push('The two stone keepers in the niches are owed a falcon and an ibis.');
            if (f.blessing) out.push('He tied a red cord round my wrist for the road.');
            if (f.secret) out.push('And because Silvia had earned it, he told us what the Oracle values most: she listens longer than she speaks.');
            out.push('The first seal sits in the arch. The bronze doors stay shut until all five are home.');
            return out.join(' ');
          },
          quote: 'Go. The desert is patient.', quoteSrc: ' (the Servant, on the steps)',
          get earned() {
            var f = jsonOf('order_gates_flags'), out = ['The first seal, set in the arch', 'The road to Cairn II: 14° NNE'];
            if (f.blessing) out.push('The red cord');
            if (f.coin) out.push('The Servant’s coin');
            if (f.secret) out.push('What the Oracle values most');
            return out;
          },
          sketch: T + 'tower2_gates_preview.webp', scene: true   // a meeting, not a puzzle: no misses to count
        },
        s14: {
          note: 'The Sun Monolith, Cairn II. The sun walked across the dial and the lid gave way. On the rim of the niche, a smear of cobalt blue. I know that blue.',
          quote: 'Someone who did not force the stone. Someone who knew how to wait for the sun.',
          earned: ['Seal of Cairn II'], ledger: ['The Deneb Line', 'The Cygnus Line'], sketch: T + 'sun_monolith_preview.webp'
        },
        s15: {
          note: 'The Sandstone Labyrinth, Cairn III. Torches in the passages, and Silvia always one turn ahead of them. The seal is wrapped in my scarf, and they never saw my face.',
          quote: 'Either the sun is cooking my mind, or someone walks these cairns ahead of me.',
          // the finds of the dark go into the log only if she sent him to them
          get earned() {
            var f = []; try { f = JSON.parse(localStorage.getItem('order_labyrinth_finds') || '[]') || []; } catch (e) { f = []; }
            var out = ['Seal of Cairn III'];
            if (f.indexOf('lamp') >= 0) out.push('The Founders’ Lamp');
            if (f.indexOf('survey') >= 0) out.push('The Raiders’ Copy of the Survey');
            if (f.indexOf('chalk') >= 0) out.push('My own chalk of 1998, found again');
            return out;
          },
          ledger: ['The West Wind Line', 'The Wind Rose Line'], sketch: T + 'sandstone_labyrinth_preview.webp'
        },
        s16: {
          note: 'Cairn IV, between the singing pillars. The song opened the chamber, and in the throat of the Left pillar lay a pebble painted with a gold star on blue.',
          quote: 'SUN, ECHO, STONE: the cairns are instruments, and the Order measured the desert with them.',
          earned: ['Seal of Cairn IV', 'The Tuning Pebble'], ledger: ['The Rising Echo', 'The Falling Echo'], sketch: T + 'cairn_iv_preview.webp'
        },
        s17: {
          note: 'The Arch of the Solstice, Cairn V. A November sun in a courtyard built for June, and Silvia made it reach the altar anyway. Five seals sewn into my coat.',
          quote: 'The smoke still standing over Tower II like a black tree.',
          earned: ['Seal of Cairn V', 'The Signal Mirror'], ledger: ['The First Line of Light', 'The Second Line of Light'], sketch: T + 'solstice_arch_preview.webp'
        },
        s18: {
          note: 'Tower II, in flames. The stele first, then the knocks, then the burning atrium, flagstone by flagstone. At the end of it, the Servant, alive by the well.',
          quote: 'She came from the edge of the sky with a disc in her arms and no name.',
          earned: ['The Servant’s Key'], ledger: ['The Line of the Well', 'The Line of the Hatch'], sketch: T + 'polybius_stele_preview.webp'
        },
        s19: {
          note: 'The inner chamber of Tower II. Behind the door, humming, was Aurelia. Fifty-five years. And her disc gave Silvia the first truth.',
          quote: 'When she says my name she says it carefully, the way you carry something full to the brim.',
          earned: ['The Gilded Star', 'The WHEN', 'Two new glyphs: I and J'], ledger: ['The Line of the Heart', 'The Line of the Shared Cell'], sketch: T + 'oracle_horizon_preview.webp'
        },
        s20: {
          note: 'Tower III, the Gate of a Thousand Masks. The wall opened like a curtain, and the first piece of the Mirror Speaker’s mirror is in my hands.',
          quote: 'Cold, heavy, with a little moon in it that is not in the sky.',
          earned: ['Fragment I of the mirror', 'A new glyph: W'], sketch: T + 'masks_gate_preview.webp'
        },
        s21: {
          note: 'Tower III, the Camera Obscura. A hole in a wall, and the whole city hanging upside down in the dark. Silvia knew which chimney was new.',
          quote: 'A fire like that is not lit by people who want to hide.',
          earned: ['Fragment II of the mirror', 'A new glyph: N'], sketch: T + 'camera_obscura_preview.webp'
        },
        s22: {
          note: 'Tower III, the Whispering Gallery. A bronze rose lost in the dark, a string of ten varas, and the Ashes whispering at the far end. Silvia knew where to stand.',
          quote: 'A mirror gives everything back, but the last thing first.',
          earned: ['Fragment III of the mirror', 'Aurelia’s three words: “Listen, and answer.”', 'A new glyph: S'], sketch: T + 'whispering_gallery_preview.webp'
        },
s23: {
          note: 'Tower III, the Automaton Orchestra. Three clockwork players on a little stage, a drum with every pin pulled out, and six bolts on the door. Silvia read the old song from the opposite rim.',
          quote: 'Played the right way round, a song only remembers. Played from the end, it opens.',
          earned: ['Fragment IV of the mirror', 'The Lutenist’s Key', 'A second note sealed with ash', 'A new glyph: U'], sketch: T + 'automaton_orchestra_preview.webp'
        },
s24: {
          note: 'Tower III, the Fly Tower. The Ashes were cutting the lines of the iron curtain over our heads, one by one. Silvia read the arc, settled the bob, and counted out the weight in the old numbers. The curtain went up like a breath.',
          quote: 'A still bob tells the truth. A swinging one only tells you that you are in a hurry.',
          earned: ['Fragment V of the mirror', 'The brass plumb-bob', 'Aurelia’s tally on the cradle: III · III · III · V, 1970', 'A new glyph: Y'], sketch: T + 'fly_tower_preview.webp'
        },
s27: {
          note: 'Tower III, the Kaleidoscope Lantern. A round gallery thirty paces above the stage, and Aurelia’s iron pin still in the gears. Silvia rocked it free in time with the old drum, hung the weights where the page draws them, and turned the amber light north. Then the glass showed the terrace of 1970: cracked slabs, smoke, our people carrying the charts out of the fire, and Aurelia at the parapet. Far below, in the gorge, a small lamp looked up at the light. Last, the five prisms spelt their word on the passage dial.',
          quote: 'North. For once, the needle and the light agreed.',
          earned: ['Fragment VIII of the mirror', 'Aurelia’s iron pin', 'A note under a stone: “The last door does not need me. Walk.”', 'A new glyph: M'], sketch: T + 'kaleidoscope_lantern_preview.webp'
        },
s28: {
          note: 'Tower III, the stage at the top. The mirror of the tower in its great gilt frame, broken into nine. Silvia laid the pieces back from memory, each in the gap of its room, and answered the Mirror Speaker as her mirror, rose for rose, until the ninth was whole. Each piece laid gave one more line of the liturgy on her page. The whole glass showed a house in the snow; she counted the five arches of its loggia, it spoke its name, and she set the Meridian Dial true.',
          quote: 'The mirror never forgets what it has once reflected.',
          earned: ['Fragment IX of the mirror', 'The Meridian Dial', 'The name the glass spoke'], sketch: T + 'mirror_stage_preview.webp'
        },
s25: {
          note: 'Tower III, the Shadow Theatre. Three lamps on a rail, a linen screen, and brass figures the Ashes had thrown down. Silvia set the stage from the old engraving, and then she played the play in the prompter’s book, scene by scene, until a moon of brass sat its shadow on a tower and the linen wrote with light. ALWAYS. Aurelia did not say a word until the disc turned.',
          quote: 'A shadow is only light that has been refused. Refuse it carefully and it will write for you.',
          earned: ['Fragment VI of the mirror', 'The Twin Disc · “A. · Autumn 1970”', 'Aurelia’s second letter', 'A new glyph: L'], sketch: T + 'shadow_theatre_preview.webp'
        },
s26: {
          note: 'Tower III, the Hall of Mirrors. Every pane gave me back another Hermes with another candle. Silvia counted me through it in Venetian paces, by lantern and by shadow, and where the raiders had taken the light she folded the hall in half. Twenty paces, and the twentieth on the threshold.',
          quote: 'Never trust the corridor that shows you your own face.',
          earned: ['Fragment VII of the mirror', 'The twin of the golden feather', 'A man in the glass, walking ahead, who never turned round', 'A new glyph: H'], sketch: T + 'hall_of_mirrors_preview.webp'
        },
        s29: {
          note: 'Tower I, my own dome, dark and cold, with the braziers of the Ashes smoking on the floor and every mirror turned to the wall. Silvia pushed the dome round to the north and carried one thread of Polaris from glass to glass, past the broken one, into the burning-glass of the chart shelf.',
          quote: 'A mirror gives back twice what you turn it. So turn it gently.',
          earned: ['The chart case, shut since 1971', 'A lamp still burning up the terrace stair', 'A new glyph: A'], sketch: T + 'cold_dome_preview.webp'
        },
        s30: {
          note: 'Tower I, the chart room. Eight burnt pieces of one round chart on the light table, six brass studs under them, and no names left on the vellum. Silvia knew each star by its neighbours.',
          quote: 'II looks to us at 41°. He never checks my sums.',
          earned: ['The Vow Chart', 'Aurelia’s line in the margin: the bearing of Tower II', 'A new glyph: E'], sketch: T + 'burnt_chart_preview.webp'
        },
        s31: {
          note: 'Tower I, the roof terrace, in snow. The Astrolabe on my pedestal, and across it a man in a mask who said nothing and moved one ring at a time. Silvia stilled the plumb line, set 354 and 41, and held one ring with Aurelia’s pin.',
          quote: 'Three lines, one point. He drew it for me once on a frosted window.',
          earned: ['The Astrolabe', 'The Mask of Ash', 'Where the rule points: under the first arch', 'Two new glyphs: O and T'], sketch: T + 'alignment_preview.webp'
        },
        s32: {
          note: 'Tower I, the foot of the gorge, under the first arch of the Southern Bridge. A door of bronze with six rings and no keyhole. Silvia knocked Aurelia’s call, turned the rings to her own name, and signed the last line of the Book of Seekers.',
          quote: 'It does not open to a word, a number or a star. It opens to a name.',
          earned: ['The Vault of the Grand Eclipse', 'Her line in the Book of Seekers', 'A constellation of her own'], sketch: T + 'fourth_door_preview.webp'
        }
      };

      // The scenes between the games (not puzzles, so not on the tester's list of games): a page after the game they
      // follow, written from what Silvia chose in them. No misses or notes to count: the page tells her choices instead.
      var HINT_TITLE = { 's14-shadow': 'the walking sun', 's14-sigil': 'the sigil of the seven noons', 's16-song': 'the song of the pillars', 's16-sigil': 'the sigil of the seven echoes' };
      function noteFor(id) { return 'A note waiting at the next cairn: “' + HINT_TITLE[id] + '”'; }
      var SCENES = [
        {
          id: 'erg', after: 'gates', key: 'order_night_erg', tag: 'On the road', label: 'The Night on the Erg', hour: 'The Great Erg, 02:40',
          page: function (s) {
            var open = {
              ghost: 'Deep in the night a camel made of moonlight crossed my road, and its prints glowed in the sand behind it.',
              dark: 'No lamp and no oil: only the Pole Star, and Silvia on the wire.'
            }[s.kind] || 'Deep in the night a nomad came out of the dark. His lamp had died, and he asked me for oil.';
            var how = {
              share: 'Silvia had me share half of mine. He walked on with a light, and told me how to read the first mark of the Monolith.',
              all: 'Silvia had me give him all of it. I walked the rest of the night with no lamp at all, and he left me two clues for the Monolith.',
              refuse: 'Silvia kept every drop for us. He walked on alone into the dark. I still think of him.',
              follow: 'Silvia had me follow it, slowly, and it led me to a carved stone.',
              watch: 'Silvia had me keep still, and it drew a straight line in the sand toward the dawn.',
              call: 'Silvia had me call out to it. At the sound of a voice it was gone, and I walked the rest of the night alone.',
              right: 'Silvia put the Pole Star at my left shoulder, 14° to the right of it, and I walked true until dawn.',
              keep: 'We walked straight at the Pole Star, true north instead of north-north-east, and the night cost me half a skin of water.',
              left: 'We walked west of north, and the night cost me half a skin of water.'
            }[s.choice] || '';
            return { note: open + (how ? ' ' + how : ''), earned: (s.boons || []).filter(function (b) { return HINT_TITLE[b]; }).map(noteFor) };
          }
        },
        {
          id: 'dream', after: 's15', key: 'order_stones_dream', tag: 'A dream', label: 'The Memory of the Stones', hour: 'The night after Cairn III',
          page: function (s) {
            var out = ['I slept by the third cairn and dreamed the autumn of 1998 from end to end: the Wash, the ridge, the plateau, and three mounds of mine raised on the Order’s own foundations.'];
            var why = { seeker: 'for whoever would come after me', thread: 'so that I could find my own way back', grief: 'because I could not leave that gorge without a marker for Aurelia' }[s.why];
            if (why) out.push('Silvia told me why I built the first one: ' + why + '.');
            var radio = { alone: 'that I was not alone out there', under: 'to look under the stones', walk: 'to keep walking, because someone would follow' }[s.radio];
            if (radio) out.push('In the dream, a voice on the old receiver told me ' + radio + '.');
            var end = { hands: 'my hands remembered before I did', never: 'I was never lost: I was surveying for the Order the whole time', finish: 'I must finish what I began' }[s.end];
            if (end) out.push('And when I asked what to do with all of it, she said ' + end + '.');
            var n = Array.isArray(s.found) ? s.found.length : 0;
            return {
              note: out.join(' '), quote: 'I was never marking my own trail.', quoteSrc: ' (when he woke)',
              earned: ['A copper plate at 112°', 'A watcher on the ridge'].concat(n >= 10 ? ['Every piece of the memory, all ten'] : n ? [n + ' of the 10 pieces of the memory'] : []),
              sketch: T + 'stones_dream_preview.webp'
            };
          }
        },
        {
          id: 'spyglass', after: 's15', key: 'order_bridge_spyglass', tag: 'On the road', label: 'The Spyglass on the Natural Bridge', hour: 'Dawn, on the Natural Bridge',
          page: function (s) {
            var SEEN = { wagons: 'the wagon wedged on the terraces', oilcloth: 'the burned mark of the Ashes on the oilcloth', stone: 'the survey stone 980', boulders: 'the boulders of 1971', tower: 'the far speck of Tower II on the horizon', pillars: 'the singing pillars of Cairn IV', hairpin: 'four men leaving the wagons on foot' };
            var seen = Array.isArray(s.seen) ? s.seen : [];
            var list = ['wagons', 'oilcloth', 'hairpin', 'stone', 'boulders', 'tower', 'pillars'].filter(function (k) { return seen.indexOf(k) >= 0; }).map(function (k) { return SEEN[k]; });
            var out = ['At dawn I lay on the Natural Bridge with my spyglass, and Silvia read the gorge with me' + (list.length ? ': ' + (list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0]) + '.' : '.')];
            if (seen.indexOf('blue') >= 0) out.push('She found what I had missed: on the western survey stone, a smear of blue no wider than my thumb. Somebody crossed this bridge before me, and wanted it known.');
            out.push({
              cross: 'Then she sent me across in the open while the four were still climbing. They are behind me now, on my tracks.',
              hide: 'Then she had me lie under the lip of the bridge while the four walked over my head. One of them limps. Now I walk behind them.',
              trail: 'Then she had me lay a false trail toward stone 980, and I crossed behind their backs. My cloak owes me a patch.'
            }[s.choice] || '');
            var earned = [];
            if (seen.indexOf('pillars') >= 0) earned.push(noteFor('s16-song'));
            if (s.choice === 'hide') earned.push(noteFor('s16-sigil'));
            return { note: out.join(' ').trim(), earned: earned, sketch: T + 'bridge_spyglass_preview.webp' };
          }
        },
        {
          // The reveal of Tower I (Field Wire 82): every sign the man in the mask left on the Stage Path, with the hour she
          // first saw it (order_ashes_clues). The texts and the list live in hub/js/wire-script-peaks.js (window.PeaksWire).
          id: 'mask', after: 's31', key: 'order_ashes_clues', tag: 'Station 31', label: 'The Man in the Mask', hour: 'The terrace, when the mask was set down',
          done: function () { return (parseInt(get('order_field_wire_step') || '0', 10) || 0) >= 82; },
          page: function () {
            var W = window.PeaksWire, list = W ? W.clues() : [], saw = list.filter(function (c) { return c.at; }).length;
            var th = W && W.theory ? W.theory() : null;   // her theory in the Shadow Theatre (Wire 55), 13-12
            return {
              note: 'He set the mask down on the empty pedestal, face up, and went down into the gorge with the lamp, and never turned round. I did not know. I am an old fool with a notebook, so here is the notebook: every sign he left us on the road, with the hour Silvia first saw it. ' +
                (saw >= 6 ? 'She saw nearly all of them. I saw none.' : 'Some of them we both walked past. He hid them in plain sight, which is the best place.') +
                (th ? ' ' + th.guess + ' ' + th.reply : ''),
              quote: 'You were never only the seeker. You were always the treasure.', quoteSrc: ' (inside the mask, signed C.)',
              earned: list.map(function (c) { return c.text + (c.at ? ' · ' + W.when(c.at) : ' · She walked past this one.'); })
            };
          }
        }
      ];

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function jsonOf(k) {
        try { var o = JSON.parse(get(k) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
      }
      function sceneDone(sc) { return sc.done ? !!sc.done() : !!jsonOf(sc.key).done; }
      function load() {
        var j = null;
        try { j = JSON.parse(get(KEY) || 'null'); } catch (e) { j = null; }
        return j && typeof j === 'object' ? j : {};
      }
      function save(j) { try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) {} }
      function games() { return window.TesterDesert ? window.TesterDesert.games : []; }
      function isDone(id) { return !!(window.TesterDesert && window.TesterDesert.isDone(id)); }
      function num(k) { return parseInt(get(k) || '0', 10) || 0; }

      // Misses and Hermes's notes, summed over the game's puzzles on the hint ladder
      // The two games with three hearts keep how many times Hermes had to begin again (tries - 1)
      var WALK_STATE = { playa: 'order_playa_walk', lexicon: 'order_lexicon_walk', s14: 'order_monolith_walk' };
      function restarts(id) {
        var s = null;
        try { s = JSON.parse(get(WALK_STATE[id]) || 'null'); } catch (e) { s = null; }
        return WALK_STATE[id] && s && s.tries > 1 ? s.tries - 1 : 0;
      }
      function effort(id) {
        var prefix = HINT_PREFIX[id] || id + '-', fails = 0, notes = 0;
        (window.EclipseHints ? window.EclipseHints.ids() : []).forEach(function (h) {
          if (h.indexOf(prefix) !== 0) return;
          fails += num('order_hint_' + h + '_fails');
          notes += num('order_hint_' + h + '_level');
        });
        return { fails: fails, notes: notes, restarts: restarts(id) };
      }
      function arrival(id) {
        var w = WALKS[id];
        if (!w || get(w[1]) === 'true') return null;
        var start = num(w[0]);
        var hours = id === 's14' && window.GatesRoad && window.GatesRoad.marchHours ? window.GatesRoad.marchHours() : w[2];
        return start > 1e12 ? start + hours * 3600 * 1000 : null;   // the tester's "complete" writes a start of 1
      }

      // ---- Watching for games that become solved (and for tester resets that unsolve them), and for scenes lived
      var seenDone = {};
      games().forEach(function (g) { seenDone[g.id] = isDone(g.id); });
      SCENES.forEach(function (sc) { seenDone[sc.id] = sceneDone(sc); });
      function watch() {
        var j = load(), changed = false;
        games().forEach(function (g) {
          var done = isDone(g.id);
          if (done && !seenDone[g.id] && !(j[g.id] && j[g.id].at)) {
            var e = effort(g.id);
            j[g.id] = { at: Date.now(), fails: e.fails, notes: e.notes, restarts: e.restarts, arrived: arrival(g.id) };
            changed = true;
          } else if (!done && j[g.id]) {
            delete j[g.id];
            changed = true;
          }
          seenDone[g.id] = done;
        });
        SCENES.forEach(function (sc) {
          var done = sceneDone(sc);
          if (done && !seenDone[sc.id] && !(j[sc.id] && j[sc.id].at)) { j[sc.id] = { at: Date.now() }; changed = true; }
          else if (!done && j[sc.id]) { delete j[sc.id]; changed = true; }
          seenDone[sc.id] = done;
        });
        if (changed) save(j);
        if (changed || !rendered) render();
      }

      // ---- The pages
      function when(ms) {
        var d = new Date(ms);
        try {
          return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' +
            d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        } catch (e) { return d.toDateString(); }
      }
      function span(ms) {
        var min = Math.round(ms / 60000);
        if (min < 60) return min + ' min';
        var h = Math.floor(min / 60);
        if (h >= 48) return Math.round(h / 24) + ' days';
        return h + ' h' + (min % 60 ? ' ' + String(min % 60).padStart(2, '0') + ' min' : '');
      }
      function how(r) {
        var miss = r.fails === 1 ? 'one miss' : r.fails + ' misses';
        var notes = r.notes === 1 ? 'one of my notes' : r.notes + ' of my notes';
        var text = r.fails === 0 && r.notes === 0 ? 'Solved at the first try, without a single note from me.'
          : r.fails === 0 ? 'Solved without a single miss, with ' + notes + '.'
          : 'Solved after ' + miss + (r.notes ? ', with ' + notes + '.' : ', without a single note from me.');
        if (r.restarts) text += ' I had to begin again ' + (r.restarts === 1 ? 'once' : r.restarts === 2 ? 'twice' : r.restarts + ' times') + ' on the way.';
        if (r.arrived && r.at > r.arrived) text += ' ' + span(r.at - r.arrived) + ' after I got there.';
        return text;
      }
      function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
      }

      var rendered = false;
      // One page: a sketch, the date (or, for a scene she lived before the notebook saw it, the hour of the story),
      // the title, Hermes's note, a line he said, what it gave and, for a game, how she solved it.
      // (14-12, Chronicles in tabs) An older page can be folded to one line (date · station · title) that opens on a tap.
      function page(id, tag, label, p, r, hour, fold) {
        var art = el('article', 'notebook-page' + (p.sketch ? '' : ' notebook-page--plain'));
        art.setAttribute('data-game', id);
        var leaf = el('div', 'notebook-leaf');
        if (fold) {
          art.classList.add('is-older');
          if (!fold.open) art.classList.add('is-folded');
          var row = el('button', 'notebook-row');
          row.type = 'button';
          row.setAttribute('aria-expanded', fold.open ? 'true' : 'false');
          var d = r && r.at ? short(r.at) : '';
          row.appendChild(el('span', 'notebook-row-date', d));   // (empty for a page before the notebook: the columns stay in line)
          row.appendChild(el('span', 'notebook-row-tag', tag));
          row.appendChild(el('span', 'notebook-row-title', label));
          row.appendChild(el('span', 'notebook-row-chev', '›'));
          row.addEventListener('click', function () {
            var open = art.classList.toggle('is-folded') === false;
            row.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) opened[id] = true; else delete opened[id];
          });
          art.appendChild(row);
        }
        if (p.sketch) {
          var fig = el('div', 'notebook-sketch');
          var img = el('img');
          img.src = p.sketch;
          img.alt = 'Hermes’s sketch: ' + label;
          img.loading = 'lazy';
          img.decoding = 'async';
          fig.appendChild(img);
          leaf.appendChild(fig);
        }
        var body = el('div', 'notebook-body');
        body.appendChild(el('div', 'notebook-date', r && r.at ? when(r.at) : hour || 'Before this notebook was opened'));
        body.appendChild(el('h3', 'notebook-title', tag + ' · ' + label));
        if (p.note) body.appendChild(el('p', 'notebook-note', p.note));
        if (p.quote) {
          var q = el('blockquote', 'notebook-quote', '“' + p.quote + '”');
          q.appendChild(el('span', 'notebook-quote-src', p.quoteSrc || ' (on the Field Wire)'));
          body.appendChild(q);
        }
        var gains = (p.earned || []).slice();
        if (p.ledger) gains.push('Cipher Ledger: ' + p.ledger.join(' · '));
        if (gains.length) {
          var ul = el('ul', 'notebook-earned');
          gains.forEach(function (x) { ul.appendChild(el('li', null, x)); });
          body.appendChild(ul);
        }
        if (!hour && !p.scene && r && r.at) body.appendChild(el('p', 'notebook-how', how(r)));
        leaf.appendChild(body);
        art.appendChild(leaf);
        return art;
      }
      function short(ms) {
        try { return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
      }

      // The paths of the road, for the filter: the Desert, the Stage (Tower III) and Tower I
      var PATHS = [['all', 'All'], ['desert', 'Desert'], ['stage', 'Tower III'], ['tower', 'Tower I']];
      function pathOf(id) {
        var m = /^s(\d+)$/.exec(id), n = m ? parseInt(m[1], 10) : 0;
        return n >= 29 ? 'tower' : n >= 20 ? 'stage' : 'desert';
      }
      var LATEST = 3;              // the newest pages stay open; the older ones fold to a line
      var filter = 'all', showAll = false, opened = {};

      // Every page in story order ({ id, tag, label, p, r, hour }), the reveal of Tower I apart (it has a tab of its own)
      function entries() {
        var j = load(), out = [];
        games().forEach(function (g) {
          if (!isDone(g.id)) return;
          out.push({ id: g.id, tag: g.tag, label: g.label, p: PAGES[g.id] || {}, r: j[g.id], hour: null });
          SCENES.forEach(function (sc) {
            if (sc.after !== g.id || sc.id === 'mask' || !sceneDone(sc)) return;
            var p = null;
            try { p = sc.page(jsonOf(sc.key)); } catch (e) { p = null; }   // a damaged save loses one page, not the notebook
            if (!p) return;
            out.push({ id: sc.id, tag: sc.tag, label: sc.label, p: p, r: j[sc.id], hour: sc.hour });
          });
        });
        return out;
      }
      var MASK = SCENES.filter(function (sc) { return sc.id === 'mask'; })[0];
      function hasMask() { return isDone(MASK.after) && sceneDone(MASK); }

      function render() {
        var box = document.getElementById('field-notebook');
        if (!box) return;
        rendered = true;
        var all = entries();
        var list = box.querySelector('.notebook-pages');
        list.textContent = '';
        // the filter shows only the paths she has pages from, and only once there are two of them
        var have = { all: true };
        all.forEach(function (e) { have[pathOf(e.id)] = true; });
        if (!have[filter]) filter = 'all';
        var bar = box.querySelector('.notebook-filter');
        if (bar) {
          bar.textContent = '';
          var kinds = PATHS.filter(function (x) { return have[x[0]]; });
          bar.hidden = kinds.length < 3;
          kinds.forEach(function (x) {
            var b = el('button', 'notebook-chip' + (x[0] === filter ? ' is-on' : ''), x[1]);
            b.type = 'button';
            b.setAttribute('data-path', x[0]);
            b.setAttribute('aria-pressed', x[0] === filter ? 'true' : 'false');
            b.addEventListener('click', function () {
              if (filter === x[0]) return;
              filter = x[0]; showAll = false;
              render();
            });
            bar.appendChild(b);
          });
        }
        // newest first: the latest pages open, the older ones one line each
        var shown = all.filter(function (e) { return filter === 'all' || pathOf(e.id) === filter; }).reverse();
        shown.forEach(function (e, i) {
          var fold = i < LATEST ? null : { open: showAll || !!opened[e.id] };
          list.appendChild(page(e.id, e.tag, e.label, e.p, e.r, e.hour, fold));
        });
        var more = box.querySelector('.notebook-all');
        if (more) {
          more.hidden = shown.length <= LATEST;
          more.textContent = showAll ? 'Fold the older pages' : 'Show all ' + shown.length + ' pages';
          more.setAttribute('aria-expanded', showAll ? 'true' : 'false');
          if (!more.dataset.wired) {
            more.dataset.wired = '1';
            more.addEventListener('click', function () {
              showAll = !showAll;
              if (!showAll) opened = {};
              render();
              if (!showAll) { try { box.scrollIntoView({ block: 'start', behavior: 'instant' }); } catch (e) {} }
            });
          }
        }
        box.querySelector('.notebook-empty').style.display = all.length ? 'none' : '';
        // The Man in the Mask: its own tab in Chronicles, once Station 31 is won and the mask set down
        var mbox = document.getElementById('chron-mask-page');
        if (mbox) {
          mbox.textContent = '';
          if (hasMask()) {
            var mp = null;
            try { mp = MASK.page(jsonOf(MASK.key)); } catch (e) { mp = null; }
            if (mp) mbox.appendChild(page(MASK.id, MASK.tag, MASK.label, mp, load()[MASK.id], MASK.hour));
          }
        }
        ids = all.map(function (e) { return e.id; });
      }
      var ids = [];

      // The clues left by the leader of the Ashes on the Stage Path (docs/STAGE_PATH_BIBLE.md §9): the first
      // moment each one was on screen (order_ashes_clues), for the notebook page of the reveal in Tower I.
      // Nothing shows them before then.
      var CLUES_KEY = 'order_ashes_clues';
      function clue(id) {
        var c = null;
        try { c = JSON.parse(get(CLUES_KEY) || 'null'); } catch (e) { c = null; }
        if (!c || typeof c !== 'object') c = {};
        if (c[id]) return;
        c[id] = Date.now();
        try { localStorage.setItem(CLUES_KEY, JSON.stringify(c)); } catch (e) {}
      }

      watch();
      setInterval(watch, POLL_MS);

      // (14-12) for the tabs of Chronicles: the pages on show (story order) and whether the reveal of Tower I is written
      return { render: render, pages: function () { return load(); }, clue: clue, ids: function () { return ids.slice(); }, hasMask: hasMask };
    })();
