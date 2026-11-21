    // Show Hermes (GAME_MASTER_GUIDE H-07 #7): from the Ask Hermes tab, Silvia hands Hermes anything in the satchel
    // and he answers on the wire. What he says follows the story: before the Oracle remembers, after, and on the Stage;
    // and it follows her own road (the gates, the night on the Erg, the dream, the spyglass).
    // Every first showing is remembered (order_wire_shown) and announced as a 'wire-show' event for later rooms.
    // Needs RelicUse (relic-use.js) and WireTalk (hub-core.js). Nothing here can be lost, spent or spoiled.
    (function () {
      'use strict';
      var KEY = 'order_wire_shown';
      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function json(k, d) { try { var v = JSON.parse(get(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
      function shownList() { var l = json(KEY, []); return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string'; }) : []; }
      function owned() { return typeof window.getOwnedRelicIds === 'function' ? window.getOwnedRelicIds() : []; }
      function card(id) { return (typeof window.getRelicCard === 'function' && window.getRelicCard(id)) || { id: id, name: id }; }
      var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

      // Where the story is, read fresh each time
      function context() {
        var road = window.GatesRoad;
        var have = owned();
        return {
          revealed: get('order_oracle_horizon_completed') === 'true',        // the Oracle has remembered: she is Aurelia
          stage: !!json('order_desert_farewell', {}).done,                   // the Desert Path is walked; Tower III is open
          flags: road && road.flags ? road.flags() : {},
          tone: road && road.tone ? road.tone() : null,
          night: json('order_night_erg', {}),
          dream: json('order_stones_dream', {}),
          spy: json('order_bridge_spyglass', {}),
          has: function (id) { return have.indexOf(id) >= 0; },
          seals: have.filter(function (id) { return /^seal_cairn_[1-5]$/.test(id); }).length,
          frags: have.filter(function (id) { return /^mirror_fragment_\d$/.test(id); }).length
        };
      }

      // What Hermes says for each relic: a list of short messages (wire style: short lines, more turns)
      var SEAL_LINES = {
        1: 'From under the third stone, in the dry river. My hands were shaking that morning. Yours were steady.',
        2: 'From the Ridge of the Sun. The day had to walk across the stone before the four shadows woke.',
        3: 'The spiral on its face is the true road of the labyrinth, read from the outside in. I still dream of that dark.',
        4: 'The pillars’ song, written down in stone. Run a thumb along the grooves and you can almost hear the canyon.',
        5: 'The last of the five, from under the Solar Altar. The day I held it, the Cairns were answered.'
      };
      var LINES = {
        gilded_feather: function (c) {
          if (c.has('mirror_fragment_1')) return [
            'The feather from the pigeon that carried your journal over the Alps.',
            'Have you looked at the frame of the mirror on our map? A gold feather sits on it now. Its twin.',
            'I sent one bird with one feather. Somebody in Tower III kept the other, somebody who knew which bird was mine.'
          ];
          return [
            'The feather from the pigeon that carried your journal over the Alps.',
            'I dipped its tip in the observatory’s gold myself, the week before the raid.',
            'Keep it close to the journal, Silvia. Feathers like that tend to come in pairs.'
          ];
        },
        order_wax_seal: function () { return [
          'The seal that held your journal shut: a half-lit sun inside the ring of the Astrolabe. ◐',
          'The Order has closed its letters that way for a hundred years.',
          'When we come to the last door, look for that sun again. Doors in the Order remember their seals.'
        ]; },
        flint_tinder: function (c) { return [
          'The flint from the wash. Twenty-eight years under a boulder, and it struck on the first try.',
          c.stage ? 'I have not needed a fire since her hearth at Tower II. I keep it anyway. A desert habit.'
                  : 'On this march it has been the difference between cold and sleep, more nights than I told you.'
        ]; },
        surveyor_compass: function () { return [
          'My compass of 1998. Let it settle and it still finds 112°.',
          'In the storm it was all I had. These days I trust it a little less than I trust you.'
        ]; },
        spyglass_lens: function (c) {
          var l = [
            'The scorched lens the raiders’ scouts dropped on the bluff.',
            'Look at the grinding. It is not cut for spying on camps. It is cut to follow one thing across the sky: the Grand Eclipse.'
          ];
          if (c.revealed) l.push('She saw it on my belt and went quiet. Then she said: “Keep it for the last door. That glass was ground in your observatory, Hermes.”');
          else l.push('Why would the BC Ashes carry glass made for an eclipse? Keep it safe. I want to know who ground it.');
          return l;
        },
        tuning_pebble: function (c) {
          if (c.revealed) return [
            'The pebble from the pillar. I asked her about it, that night at Tower II.',
            'Every autumn she walked out to the canyon and sang. One year the left pillar sang her code back wrong, by one note.',
            'She wedged this pebble in its throat until it sang true. “In case you ever came that way,” she said.',
            'Forty-five autumns, Silvia. Just in case.'
          ];
          return [
            'The pebble from the throat of the left pillar. The bronze reeds are ancient. The pebble is not.',
            'A gold star on lapis, painted by a hand that takes its time.',
            'Someone tuned that canyon, Silvia. I think they tuned it for me.'
          ];
        },
        signal_mirror: function (c) {
          if (c.revealed) return [
            'The mirror from under the fifth seal. It was hers.',
            'She kept it bright for forty-five years and left it where only the five seals could lead.',
            'Three short, a pause, two long. I flashed her own code at her window, with her own mirror, and she answered.'
          ];
          return [
            'The mirror from under the Seal of Cairn V, polished by a recent hand.',
            'Three short flashes, a pause, two long. The light at Tower II answered it.',
            'I still do not know whose light that was. I mean to find out.'
          ];
        },
        red_cord: function (c) { return [
          'The Servant’s red cord. It has not left my wrist since the gates.',
          '“It will not stop the sun; it will remind you who waits.” I thought he meant the Oracle.',
          c.revealed ? 'He did. And he meant you too. Two people waited for me on this road.'
                     : 'Now I am not so sure. Maybe he meant you.',
          'One knot is tied looser than the rest. I have never asked him why.'
        ]; },
        servant_coin: function (c) { return [
          'The coin the old man gives only to those who catch his lie.',
          '“The keepers must lie once to every visitor, and almost nobody notices.”',
          c.stage ? 'Once to every visitor, Silvia. I keep wondering who will lie to us in Tower III.'
                  : 'He told me to listen for the stone that knocks. I am listening.'
        ]; },
        statue_seal: function () { return [
          'The sixth seal, paid to the two stone keepers with a falcon and an ibis.',
          '“It opens nothing new,” they told us. But as we walked away, the left statue said one thing more: a sixth door will open.',
          'I have counted the doors of Tower II, Silvia. There are five.'
        ]; },
        water_skins: function () { return [
          'The four skins from the cleft under the stone falcon.',
          'The wells were a mirage. Without these, the Great Erg would have kept me.'
        ]; },
        falcon_weight: function (c) { return [
          'The falcon of the water clock, with its wings folded and a notch on its crown.',
          c.has('statue_seal') ? 'The keepers took it as half their price, and gave it back to us once the seal was paid. Courteous stones.'
                               : 'The nomads did not leave it in the cleft by chance. Somewhere a stone is still waiting for this weight.'
        ]; },
        ibis_figure: function () { return [
          'The brass ibis from under the Monolith slab. Everyone thought that slab was a trap. It was a lock.',
          'Its twin is a falcon. The nomads cast them as a pair, and pairs want to be together.'
        ]; },
        lamp_oil: function (c) {
          if (c.night && c.night.choice === 'share') return [
            'Half a seal of oil. The other half lit a stranger to a well on the Erg.',
            'He paid in secrets: the morning shadow of the Monolith. A good price for a little light.'
          ];
          return [
            'The oil from the nomads’ cache. The only light we have for the night roads.',
            'Feed a fire with it, wager it, or share it in the dark. Each one is a different kind of night.'
          ];
        },
        founders_lamp: function () { return [
          'The founders’ lamp from the labyrinth. The oil is still thick as honey.',
          'They left lamps for whoever came after them. I like to think whoever comes after us will find one of ours.'
        ]; },
        raiders_survey: function (c) {
          var l = [
            'The raiders’ copy of the founders’ survey, all five cairns ringed in soot.',
            'Look at the hand that copied it: neat, patient, the letters of an old school. That is not a raider’s hand.'
          ];
          if (c.stage) l.push('Their leader, the one who pointed at the wheel on the terraces, carried it rolled in oilcloth. The BC Ashes are not finished with us. I would know that walk anywhere.');
          else l.push('Someone copied it for them, Silvia. Someone who knew the Order’s survey well enough to copy it right.');
          return l;
        },
        servant_key: function (c) {
          if (c.revealed) return [
            'The Servant’s key. It opened the inner stair, down to her.',
            'He would not take it back. “Doors in the Order remember their keys,” he said.',
            'I have no idea yet what that means. I suspect we will find out.'
          ];
          return [
            'The Servant’s key, still warm from his hand when he gave it to me.',
            'An eye on its bow, five rows of five. It opens the inner stair of Tower II.'
          ];
        },
        gilded_star: function (c) {
          var l = [
            'The star she painted while I told her of the road: lapis, then gold, then a touch of white on every point.',
            '“For the navigator who brought him back.” She painted it for you, Silvia. Not for me.'
          ];
          if (c.dream && c.dream.end === 'hands') l.push('Her hands were blue to the wrist when she gave it to me. You told me once the dream ended in hands. It did.');
          return l;
        },
        // the two gifts of the farewell at the gates (D-23)
        watch_page: function () {
          var line = { plain: 'He came down.', late: 'He came down. It took him twenty-eight years.', two: 'He came down, and he was not alone.' }[json('order_desert_farewell', {}).book];
          var l = ['The page from his watch-book. October 1998, in his tiny hand, and under it mine.'];
          if (line) l.push('“' + line + '” You chose the words. My pen only went where you sent it.');
          l.push('That autumn I watched a bearded man from a ridge and wrote him down as the Oracle. He was watching me back, and wrote me down too.');
          l.push('Keep it with “The Desert Oracle” in your journal. Two notes of one dusk, from both ends of it.');
          return l;
        },
        servant_spectacles: function (c) {
          return [
            'His spectacles. He took them off at the gates and put them in my hand, still warm.',
            'Hold the cracked lens up to a lamp, Silvia. The flame comes out twice, a hair apart.',
            c.stage ? '“In a theatre, look twice at everything,” he said. A strange thing to say to a surveyor. Less strange in this building.'
                    : '“In a theatre, look twice at everything,” he said. I have never been inside a theatre in my life.'
          ];
        }
      };
      function sealLines(n, c) {
        var l = ['The Seal of Cairn ' + ROMAN[n] + '. ' + SEAL_LINES[n]];
        if (c.revealed) l.push('All five went home to the gates of Tower II, and the gates knew every one of them.');
        else l.push(c.seals >= 5 ? 'Five of five, Silvia. The Cairns are answered.' : c.seals + ' of five. The rest are still out there in the sand.');
        return l;
      }
      function fragmentLines(n, c) {
        var l = ['Fragment ' + ROMAN[n] + ' of the Mirror. ' + c.frags + ' of nine.'];
        l.push(n === 1 ? 'The edge is clean. Somebody in Tower III looks after these pieces.'
          : n === 2 ? 'Tilt it to the window. The city from the dark room is still faintly in the glass.'
          : 'When the mirror is whole, it will show us the WHERE. Until then, every piece is a promise.');
        return l;
      }
      function linesFor(id, c) {
        var m = /^seal_cairn_([1-5])$/.exec(id); if (m) return sealLines(+m[1], c);
        m = /^mirror_fragment_(\d)$/.exec(id); if (m) return fragmentLines(+m[1], c);
        if (LINES[id]) return LINES[id](c);
        return ['I know this one, Silvia. I just do not have the right words for it tonight.'];
      }
      var AGAIN = [
        'You showed me this one already. I remember every word I said.',
        'This again? I am not tired of it. Some things are worth looking at twice.',
        'Yes, I remember. I keep it in my head the way you keep it in the satchel.'
      ];
      var OPEN = ['Hermes, look what I have: ', 'Do you remember this? ', 'I was going through the satchel. '];
      function shortName(id) { return String(card(id).name || id).split(' · ')[0]; }

      function show(id) {
        if (!window.WireTalk || window.WireTalk.busy()) return false;
        var list = shownList(), first = list.indexOf(id) < 0;
        var c = context();
        var n = list.length;
        var silvia = OPEN[n % OPEN.length] + shortName(id) + '.';
        var lines = first ? linesFor(id, c) : [AGAIN[n % AGAIN.length]];
        var ok = window.WireTalk.exchange(silvia, lines, { tag: id, step: 'show:' + id + (first ? '' : ':again' + n) });
        if (!ok) return false;
        if (first) { list.push(id); set(KEY, JSON.stringify(list)); }
        try { window.dispatchEvent(new CustomEvent('wire-show', { detail: { id: id, first: first } })); } catch (e) {}
        sync();
        return true;
      }

      function open() {
        if (!window.RelicUse || (window.WireTalk && window.WireTalk.busy())) return;
        var ids = owned();
        window.RelicUse.ask({
          who: 'Show Hermes',
          ask: 'Show me something from the satchel, Silvia. I would like to see it again.',
          want: ids,
          cancel: 'Never mind',
          onRight: function (id) { show(id); }
        });
      }

      // the button in the Ask Hermes panel: off while Hermes is typing, hidden while the satchel is empty
      var btn = null;
      function sync() {
        if (!btn) return;
        var busy = !!(window.WireTalk && window.WireTalk.busy());
        btn.hidden = !owned().length;
        btn.disabled = busy;
        var count = btn.querySelector('.wsh-count');
        if (count) {
          var mine = owned(), shown = shownList().filter(function (id) { return mine.indexOf(id) >= 0; }).length;
          count.textContent = mine.length ? shown + ' / ' + mine.length : '';
        }
        if (busy) setTimeout(sync, 400);
      }
      function init() {
        btn = document.getElementById('btn-wire-show');
        if (!btn || btn.__wired) return;
        btn.__wired = true;
        btn.addEventListener('click', open);
        var tab = document.getElementById('tab-wire-inquiries');
        if (tab) tab.addEventListener('click', function () { setTimeout(sync, 0); });
        sync();
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();

      window.WireShow = { show: show, open: open, shown: shownList, linesFor: function (id) { return linesFor(id, context()); } };
    })();
