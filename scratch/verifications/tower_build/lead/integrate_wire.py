# -*- coding: utf-8 -*-
"""Lead: wire the Field Wire of Tower I (steps 69 to 86) into hub-core.js, index.html, sw.js and wire-ceremony.js.

The texts live in web/hub/js/wire-script-peaks.js. This script only adds the steps, the climb (march leg 70), the doors
of the rooms (the watch of each, from hub/js/peak-watch.js), the telemetry lines, the chapters and the tester rows.
Idempotent: every patch checks its marker first. Run from the repo root: python3 scratch/verifications/tower_build/lead/integrate_wire.py
"""
import sys

ROOT = '.'


def patch(path, pairs, marker):
    p = ROOT + '/' + path
    s = open(p, encoding='utf-8').read()
    if marker in s:
        print('already', path, marker[:40])
        return
    for a, b in pairs:
        n = s.count(a)
        if n != 1:
            sys.exit('anchor x%d in %s: %r' % (n, path, a[:90]))
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)
    print('patched', path)


def thread_entries():
    out = []
    def room(step, comment, choices):
        out.append('        {\n          // %s\n          step: %d,\n          hermesInitial: "…",\n          choices: [\n%s\n          ]\n        },' % (
            comment, step, ',\n'.join('            {\n              id: "choice-%d-%s",\n              text: "…",\n              silviaMsg: "…",\n              hermesReply: "…"\n            }' % (step, c) for c in choices)))
    def done(step, comment):
        out.append('        {\n          // %s\n          step: %d,\n          completed: true,\n          hermesFinal: "…"\n        },' % (comment, step))
    room(69, 'Tower I, the return (texts in wire-script-peaks.js): dawn at Tower III, the white dove, north on 354°', ['north', 'lead', 'arm'])
    done(70, 'the climb up the Chasm Pass (march leg 70, three hours): the dove comes back, the package under the stone')
    room(71, 'Station 29: the observatory at dusk, the mirrors turned to the wall, the lamp on the terrace', ['turn', 'house', 'aurelia'])
    done(72, 'the way in: the crank and the first mirror')
    room(73, 'Station 29 debrief: the cedar shelf opens, the chart case, a blue thumbprint', ['stair', 'sit', 'dome'])
    done(74, 'the watch: two hours at the foot of the terrace stair')
    room(75, 'Station 30: who opens the case (she, Hermes or Aurelia)', ['silvia', 'hermes', 'aurelia'])
    done(76, 'the way in: eight pieces on the light table')
    room(77, 'Station 30 debrief: the sky of the vow mended, 41° in the margin', ['sums', 'date', 'moment'])
    done(78, 'the watch: three hours, the lamp on the terrace')
    room(79, 'Station 31: the terrace, the Astrolabe and the man in the mask', ['walk', 'speak', 'aurelia'])
    done(80, 'the way in: the line goes quiet')
    room(81, 'Station 31 debrief: the bridge of 1971, the two discs, the Astrolabe in her hands', ['yours', 'thanks', 'mask'])
    done(82, 'the mask set down, the note inside it, and the notebook of the clues (the reveal); then the watch')
    room(83, 'down into the gorge: the lamp on its hook, the door under the first arch of the Southern Bridge', ['knock', 'lamp', 'aurelia'])
    done(84, 'the way in: the door and the lamp')
    room(85, 'inside the Vault of the Grand Eclipse', ['thanks', 'now', 'book'])
    done(86, 'the last words on the wire: the Order thanks its Keeper')
    return '\n'.join(out)


HUB = 'web/hub/js/hub-core.js'
patch(HUB, [
    # 1. the steps of the thread
    ("""          hermesFinal: "We sleep under the whole mirror. Fragment IX is set: nine of nine. At first light we turn north, toward Tower I."
        }
      ];""",
     """          hermesFinal: "We sleep under the whole mirror. Fragment IX is set: nine of nine. At first light we turn north, toward Tower I."
        },
""" + thread_entries().rstrip(',') + """
      ];"""),
    # 2. the rooms of Tower I as the wire walks them, and the last step
    ("""      const WIRE_LAST_STEP = 68;   // the last step of the expedition thread (end of Station 28, the Stage of the Mirror Speaker)""",
     """      // The rooms of Tower I (the return), as the wire walks them: the same four steps a room; the door of each waits for its watch
      // (hub/js/peak-watch.js), and the first for the climb up the Chasm Pass (march leg 70)
      const PEAK_WIRE_ROOMS = [
        { node: 49, station: 29, start: 71, flag: 'order_cold_dome_completed', name: 'The Cold Dome', prev: '',
          awaits: 'Open the Peaks on the Quest Map and turn the dome with Hermes. Keep the page “The Cold Dome” close.' },
        { node: 50, station: 30, start: 75, flag: 'order_burnt_chart_completed', name: 'The Burnt Chart', prev: 'The Chart Case Is Found',
          awaits: 'Open the Peaks on the Quest Map and mend the chart on the light table. Keep the page “The Burnt Chart” close.' },
        { node: 51, station: 31, start: 79, flag: 'order_alignment_completed', name: 'The Alignment', prev: 'The Sky of the Vow Is Mended',
          awaits: 'Open the Peaks on the Quest Map and set the three rings of the Astrolabe. Keep the page “The Burnt Chart” open at the Alignment.' },
        { node: 52, station: 0, start: 83, flag: 'order_fourth_door_completed', name: 'The Fourth Door', prev: 'The Astrolabe Is Yours',
          awaits: 'Open the Peaks on the Quest Map, knock on the bronze and turn the six rings. Keep the page “The Fourth Door” close.' }
      ];
      const WIRE_LAST_STEP = 86;   // the last step of the expedition thread (the Vault of the Grand Eclipse, Tower I)"""),
    # 3. chapters: 69 is reached now, and the Fourth Door opens the last one
    ("""        49: 'The Machinery of the Stage', 57: 'The Hall of Glass', 65: 'The Mirror Speaker', 69: 'Back to the Peaks · Tower I' };   // 69 is never reached on the wire: its ceremony closes the Stage Path""",
     """        49: 'The Machinery of the Stage', 57: 'The Hall of Glass', 65: 'The Mirror Speaker', 69: 'Back to the Peaks · Tower I', 83: 'The Fourth Door · The Vault' };"""),
    ("""        7: { prize: 'The mirror whole · the WHERE', note: 'Nine pieces set in the order they were won, and the house in the glass.', relics: ['mirror_fragment_9', 'meridian_dial'] }
      };""",
     """        7: { prize: 'The mirror whole · the WHERE', note: 'Nine pieces set in the order they were won, and the house in the glass.', relics: ['mirror_fragment_9', 'meridian_dial'] },
        8: { prize: 'The Astrolabe', note: 'A cold dome lit by one star, a sky mended on the light table, three lines that met, and a mask set down.', relics: ['chart_case', 'vow_chart', 'astrolabe', 'ash_mask'] }
      };"""),
    # 4. the light of the chat: night on the mountain, the lamp in the Vault
    ("""        if (step >= 45 && step <= 68) return ['velvet', 'ropes', 'linen', 'glass', 'prism', 'limelight'][Math.floor((step - 45) / 4)];""",
     """        if (step >= 45 && step <= 68) return ['velvet', 'ropes', 'linen', 'glass', 'prism', 'limelight'][Math.floor((step - 45) / 4)];
        if (step >= 69 && step <= 84) return 'night';   // Tower I: snow and stars"""),
    # 5. dividers
    ("""        61: 'Tower III · The Kaleidoscope Lantern', 63: 'Tower III · The Terrace Under the Stars', 65: 'Tower III · The Great Stage', 67: 'Tower III · The Mirror Made Whole' };""",
     """        61: 'Tower III · The Kaleidoscope Lantern', 63: 'Tower III · The Terrace Under the Stars', 65: 'Tower III · The Great Stage', 67: 'Tower III · The Mirror Made Whole',
        69: 'Tower III · The Morning of the Dove', 71: 'Tower I · The Cold Dome', 73: 'Tower I · The Cedar Shelf', 75: 'Tower I · The Light Table', 77: 'Tower I · The Sky of the Vow',
        79: 'Tower I · The Roof Terrace', 81: 'Tower I · Three Lines, One Point', 83: 'The Gorge · Under the First Arch', 85: 'The Vault of the Grand Eclipse' };"""),
    # 6. telemetry
    ("""        68: () => '✦ THE MIRROR RESTORED · 9 / 9 · THE WHERE: ' + ((window.StageMirror && window.StageMirror.reflectedName) ? window.StageMirror.reflectedName() : 'IN THE GLASS') + ' · THE STAGE PATH IS COMPLETE ✦'
      };""",
     """        68: () => '✦ THE MIRROR RESTORED · 9 / 9 · THE WHERE: ' + ((window.StageMirror && window.StageMirror.reflectedName) ? window.StageMirror.reflectedName() : 'IN THE GLASS') + ' · THE STAGE PATH IS COMPLETE ✦',
        70: () => '✦ NORTH ON 354° · UP THE CHASM PASS TO TOWER I (3 H) · FRESH SNOW · ONE SET OF TRACKS AHEAD ✦',
        72: () => '✦ THE ALPINE OBSERVATORY · SEVEN MIRRORS TURNED TO THE WALL · “THE COLD DOME” READY · A LAMP ON THE TERRACE ✦',
        74: () => '✦ THE CEDAR SHELF OPENED · THE CHART CASE FOUND · A NEW GLYPH: A · WATCH OF 2 H ✦',
        76: () => '✦ THE LIGHT TABLE · EIGHT BURNT PIECES · “THE BURNT CHART” READY · KNOW A STAR BY ITS NEIGHBOURS ✦',
        78: () => '✦ THE SKY OF 23 SEPTEMBER 1970 MENDED · TOWER II LOOKS TO TOWER I AT 41° · A NEW GLYPH: E · WATCH OF 3 H ✦',
        80: () => '✦ THE ROOF TERRACE · THE ASTROLABE ON ITS PEDESTAL · A MAN IN A MASK · THE LINE GOES QUIET ✦',
        82: () => '✦ THREE LINES, ONE POINT · THE ASTROLABE RECOVERED · NEW GLYPHS: O AND T · THE MASK SET DOWN · “THE MAN IN THE MASK” IN THE NOTEBOOK · WATCH OF 2 H ✦',
        84: () => '✦ THE FOURTH DOOR · UNDER THE FIRST ARCH OF THE SOUTHERN BRIDGE · SIX RINGS, NO KEYHOLE · IT OPENS TO A NAME ✦',
        86: () => '✦ THE VAULT OF THE GRAND ECLIPSE IS OPEN · THREE PATHS WALKED · THE ORDER THANKS ITS KEEPER ✦'
      };"""),
    # 7. relic chips
    ("""        48: 'mirror_fragment_4', 52: 'mirror_fragment_5', 56: 'mirror_fragment_6', 60: 'mirror_fragment_7', 64: 'mirror_fragment_8', 68: 'mirror_fragment_9' };""",
     """        48: 'mirror_fragment_4', 52: 'mirror_fragment_5', 56: 'mirror_fragment_6', 60: 'mirror_fragment_7', 64: 'mirror_fragment_8', 68: 'mirror_fragment_9',
        74: 'chart_case', 78: 'vow_chart', 82: 'astrolabe' };"""),
    # 8. the climb
    ("""      const masksMarch = makeMarch(18, { start: 'order_masks_march_start', bypassed: 'order_masks_march_bypassed', done: 'order_masks_gate_completed' });""",
     """      const masksMarch = makeMarch(18, { start: 'order_masks_march_start', bypassed: 'order_masks_march_bypassed', done: 'order_masks_gate_completed' });
      // Tower I: the climb up the Chasm Pass, three hours from her answer at step 69 (hub/js/peak-watch.js reads the same keys)
      const peaksMarch = makeMarch(() => (window.EclipsePeakWatch && window.EclipsePeakWatch.CLIMB_HOURS) || 3,
        { start: 'order_peaks_march_start', bypassed: 'order_peaks_march_bypassed', done: 'order_cold_dome_completed', onStart: () => { if (window.TowerDome && window.TowerDome.refresh) setTimeout(window.TowerDome.refresh, 0); } });
      window.isPeaksMarchOver = peaksMarch.over;
      window.skipPeaksMarch = peaksMarch.skip;"""),
    ("""        34: {
          step: 34, march: masksMarch, doneKey: 'order_masks_gate_completed',""",
     """        70: {
          step: 70, march: peaksMarch, doneKey: null,   // the climb ends at the door of the dome; the room is step 72
          walkingTitle: '✦ Up the Chasm Pass · North on 354° to Tower I ✦',
          walkingDesc: 'Hermes and Aurelia are climbing the pass in fresh snow, on the bearing of 354°. Keep the page “Back to the Peaks” close.',
          etaLabel: 'ARRIVAL AT THE OBSERVATORY',
          arrivedTitle: 'The Alpine Observatory · Hermes Is Calling',
          arrivedDesc: 'Hermes and Aurelia are at the door of the dome. Answer him on the Field Wire.'
        },
        34: {
          step: 34, march: masksMarch, doneKey: 'order_masks_gate_completed',"""),
    ("""      const MARCH_STARTED_BY_ANSWER = { 9: monolithMarch, 13: labyrinthMarch, 17: cairnFourMarch, 21: solsticeMarch, 25: steleMarch, 29: oracleStair, 33: masksMarch };""",
     """      const MARCH_STARTED_BY_ANSWER = { 9: monolithMarch, 13: labyrinthMarch, 17: cairnFourMarch, 21: solsticeMarch, 25: steleMarch, 29: oracleStair, 33: masksMarch, 69: peaksMarch };"""),
    ("""          if (localStorage.getItem(leg.doneKey) !== 'true') {
            showWaypointBar(leg.arrivedTitle, leg.arrivedDesc, leg.step);
            return true;
          }
          return false;""",
     """          if (leg.doneKey && localStorage.getItem(leg.doneKey) !== 'true') {
            showWaypointBar(leg.arrivedTitle, leg.arrivedDesc, leg.step);
            return true;
          }
          return false;"""),
    # 9. the doors on the wire
    ("""        if (wireCurrentStep >= WIRE_LAST_STEP) {
          // the mirror is whole: the book of the Stage Path closes (wire-ceremony.js, 69), and the wire waits for Tower I
          if (window.WireCeremony && window.WireCeremony.has(69) && !wireChapterClosed(69)) { showChapterClose(69); return; }
          showWaypointBar('The Mirror Is Whole · 9 of 9', 'The Stage Path is complete. Next: back to the peaks, to Tower I and the Alpine Observatory. That road is not open yet.', WIRE_LAST_STEP);
          return;
        }""",
     """        // Tower I, the return: the mirror is whole, the book of the Stage Path closes (wire-ceremony.js, 69) and the dove flies north
        if (wireCurrentStep === 68) advanceTo(69);
        if (wireCurrentStep === 70) {
          if (showMarchLeg(MARCH_LEGS[70])) return;
          advanceTo(71);   // at the door of the dome, at dusk
        }
        {
          const watchFor = (node) => (window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(node) : '');
          const room = PEAK_WIRE_ROOMS.find((r) => wireCurrentStep === r.start - 1 || wireCurrentStep === r.start + 1);
          if (room && wireCurrentStep === room.start - 1 && room.node !== 49) {
            const wait = watchFor(room.node);
            if (wait) {
              showWaypointBar(room.prev, '🕯 Watch. Next: ' + room.name + (room.station ? ' (Station ' + room.station + ')' : '') + '. The watch ends in ' + wait + '.', wireCurrentStep);
              if (window.__wireDoorTimer) clearInterval(window.__wireDoorTimer);
              window.__wireDoorTimer = setInterval(() => {
                if (!wireCompletedBar || wireCompletedBar.style.display === 'none' || !watchFor(room.node)) {
                  clearInterval(window.__wireDoorTimer); window.__wireDoorTimer = null;
                  if (!watchFor(room.node)) renderWireChoices();
                }
              }, 30000);
              return;
            }
            advanceTo(room.start);
          } else if (room && wireCurrentStep === room.start + 1) {
            if (localStorage.getItem(room.flag) !== 'true') {
              showWaypointBar(room.name + (room.station ? ' · Station ' + room.station : '') + ' Awaits', room.awaits, wireCurrentStep);
              return;
            }
            advanceTo(room.start + 2);
          }
        }
        if (wireCurrentStep >= WIRE_LAST_STEP) {
          showWaypointBar('The Order Thanks Its Keeper', 'The three paths are walked and the Vault of the Grand Eclipse is open. The Hub stays open as a keepsake: every room can be played again.', WIRE_LAST_STEP);
          return;
        }"""),
    # 10. the tester: where the chat stands for the rooms of Tower I
    ("""          const a28 = isDone('s28'), a27 = isDone('s27'),""",
     """          const p52 = isDone('s52'), p31 = isDone('s31'), p30 = isDone('s30'), p29 = isDone('s29');
          const a28 = isDone('s28'), a27 = isDone('s27'),"""),
    ("""          const floor = a28 ? 67 :""", """          const floor = p52 ? 85 : p31 ? 81 : p30 ? 77 : p29 ? 73 : a28 ? 67 :"""),
    ("""          const cap = a28 ? 68 :""", """          const cap = p52 ? 86 : p31 ? 82 : p30 ? 78 : p29 ? 74 : a28 ? 72 :"""),
    ("""          s26: { wire: 58, node: 46 }, s27: { wire: 62, node: 47 }, s28: { wire: 66, node: 48 }
        };""",
     """          s26: { wire: 58, node: 46 }, s27: { wire: 62, node: 47 }, s28: { wire: 66, node: 48 },
          s29: { wire: 72, node: 49, walk: 'order_peaks_march_bypassed' }, s30: { wire: 76, node: 50 }, s31: { wire: 80, node: 51 }, s52: { wire: 84, node: 52 }
        };"""),
    ("""'order_oracle_stair_bypassed', 'order_masks_march_bypassed'];""", """'order_oracle_stair_bypassed', 'order_masks_march_bypassed', 'order_peaks_march_bypassed'];"""),
    # 11. the voice with no name: the note inside the mask
    ("""      const WIRE_VOICES = { aurelia: 'AURELIA', speaker: 'THE MIRROR SPEAKER', echo: 'HERMES · IN THE GLASS', live: 'HERMES · LIVE', quiet: '' };""",
     """      const WIRE_VOICES = { aurelia: 'AURELIA', speaker: 'THE MIRROR SPEAKER', echo: 'HERMES · IN THE GLASS', live: 'HERMES · LIVE', quiet: '', sealed: '◐' };"""),
], "const PEAK_WIRE_ROOMS")

patch('web/index.html', [
    ("""  <script src="./hub/js/wire-script-mirror.js"></script>""",
     """  <script src="./hub/js/wire-script-mirror.js"></script>
  <script src="./hub/js/wire-script-peaks.js"></script>"""),
], 'wire-script-peaks.js')

patch('web/sw.js', [
    ("""  "./hub/js/wire-script-mirror.js",""", """  "./hub/js/wire-script-mirror.js",
  "./hub/js/wire-script-peaks.js","""),
], 'wire-script-peaks.js')

patch('web/hub/js/wire-ceremony.js', [
    ("""          'At the top of the mountain someone is keeping the dome cold and waiting for the key. The road opens when the snow allows.'
        ]
      }
    }
  };""",
     """          'At the top of the mountain someone is keeping the dome cold and waiting for the key. The road opens when the snow allows.'
        ]
      }
    },
    83: {
      close: {
        num: 'IX', title: 'Back to the Peaks', place: 'Tower I · The Alpine Observatory',
        epilogue: [
          'A dark dome lit by one star, carried from glass to glass to a cedar shelf that had waited fifty-five years.',
          'A sky of September mended on the light table, with a bearing in the margin that nobody had ever checked.',
          'Three lines that met on a frozen terrace, a bridge remembered at last, and a mask set down on an empty pedestal.',
          'The Astrolabe is home, in the hands of the one it was waiting for.'
        ],
        prize: 'The Astrolabe'
      },
      open: {
        num: 'X', title: 'The Fourth Door', place: 'Under the First Arch · The Vault of the Grand Eclipse',
        prologue: [
          'Down a stair cut in the rock, a lamp waits at every turn, moved ahead by a hand nobody saw.',
          'At the foot of the gorge, under the first arch of the Southern Bridge, a door of bronze with six rings and no keyhole.',
          'The founders shut it before Hermes or Aurelia was born. It does not open to a word, a number or a star.'
        ]
      }
    }
  };"""),
], '    83: {')
