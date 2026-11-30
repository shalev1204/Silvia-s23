# -*- coding: utf-8 -*-
"""Lead: put Station 31 (The Alignment), the bridge memory (s31b) and the Fourth Door (node 52) into the real Hub.
Data copied from s31/, s31b/ and s52/INTEGRATION.md. Idempotent, like integrate_rooms.py (whose helpers it reuses).
    python3 scratch/verifications/tower_build/lead/integrate_rooms2.py"""
import json, os, re, shutil, sys

sys.path.insert(0, os.path.dirname(__file__))
from integrate_rooms import ROOT, TB, W, rd, wr, once, add_to_line  # noqa: E402

RELICS = '''        astrolabe: {
          id: "astrolabe",
          name: "The Astrolabe",
          category: "Instrument of the Order",
          image: "assets/items/item_astrolabe.jpg",
          origin: "The roof terrace of the Alpine Observatory · Tower I · Station 31",
          summary: "The stolen instrument of the Order: three brass rings over a frame cut in degrees, a sighting rule and a plumb line. It measures six stars by itself.",
          lore: "Taken from the observatory in the spring of 2026 and carried across the desert ahead of Hermes. On the roof terrace of Tower I Silvia set its three rings true at one moment, against a hand that kept moving them, and lifted it from the stone. Its rule had already swung by itself, and pointed down into the gorge."
        },
        ash_mask: {
          id: "ash_mask",
          name: "The Mask of Ash",
          category: "Trace of the Ashes",
          image: "assets/items/item_ash_mask.jpg",
          origin: "The empty pedestal · the roof terrace of Tower I · Station 31",
          summary: "A calm mask of blackened silver, with closed eyes and no mouth. The seal of the Ashes, a circle cut by a line, is engraved small on its brow.",
          lore: "The man in the mask never spoke on the terrace and never came closer. When the three lines met he took the mask off, set it down on the stone where the Astrolabe had stood, and went down the gorge stair with his lantern, without turning round."
        },
'''
EXTRAS = '''        astrolabe: {
          filterGroup: 'relic',
          nodeId: 51,
          inscription: "Three brass rings, a frame cut in degrees, a rule on its pin · the plumb line wound round the crane.",
          hermesNote: () => "It is in your hands, Silvia. Fifty-five years I kept it, and one season he did. It was waiting for you all along."
        },
        ash_mask: {
          filterGroup: 'relic',
          nodeId: 51,
          inscription: "Blackened silver, closed eyes, no mouth · the circle cut by a line, small on the brow.",
          hermesNote: () => "He set it down face up, Silvia, as you would set down a cup you had finished with. I have looked inside it more than once."
        }'''
INQUIRIES = '''        {
          id: "inq-align-plumb",
          title: "Why must the plumb line be set first?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a bearing is an angle on a level plate, Silvia, and a plate is only level when something tells it where down is. The founders hung a bob over the centre of the Astrolabe for that. While it swings, the inner ring rocks on its pivots and every number on the frame is a little wrong, and wrong differently each moment. Still the bob and this tower is set: one line of the three, the one that goes straight down. The other two can only be trusted after it."
        },
        {
          id: "inq-align-mask",
          title: "Why did he move the rings, and never touch us?",
          category: "Tower I",
          group: "peaks",
          answer: "I have asked myself that every hour since. He had the Astrolabe for a season and could have kept it, or thrown it into the gorge. He set it on my pedestal instead, lit a lamp so that we would find it, and waited. He moved one ring at a time, slowly, so that you could see his hand. That is not how a thief behaves, Silvia. That is how an examiner behaves. One of his notes said the fourth door yields to no one but the key. I think he wanted to see the key turn."
        },
        {
          id: "inq-door-name",
          title: "Why does the door open to a name?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a word can be overheard, Silvia, a number can be stolen and a star can be found in any almanac. The founders wanted a door that only the next keeper could open, and they did not know yet who that would be. So they wrote it in the Order's numbers and left the rings blank. For fifty-five years I believed the name was lost. Aurelia says it was never lost. It was only waiting to be born."
        },
        {
          id: "inq-door-book",
          title: "What is the Book of Seekers?",
          category: "Tower I",
          group: "peaks",
          answer: "The founders' register, Silvia. One line for each keeper the Order ever had. There were only ever two: mine, and Aurelia's, in the autumn of 1970, in brown ink gone gold. The third line was ruled the same night and left empty, with a small ◐ at the start of it. Aurelia said a book should always end on a line that is waiting. It waited a long time."
        }'''
REQ_KEYS = [("align", "order_alignment_completed", "Station 31"), ("door", "order_fourth_door_completed", "the Fourth Door")]
REQS = [("inq-align-plumb", "chart"), ("inq-align-mask", "align"), ("inq-door-name", "align"), ("inq-door-book", "door")]
RELEVANT = '''        else if (done('order_fourth_door_completed')) ['inq-door-book', 'inq-door-name', 'inq-align-mask', 'inq-chart-night'].forEach((x) => tags.add(x));
        else if (done('order_alignment_completed')) ['inq-door-name', 'inq-align-mask', 'inq-align-plumb', 'inq-chart-night'].forEach((x) => tags.add(x));
        else if (done('order_burnt_chart_completed')) ['inq-align-plumb', 'inq-chart-night', 'inq-chart-studs', 'inq-dome-shelf'].forEach((x) => tags.add(x));
'''
PAGES = '''        s31: {
          note: 'Tower I, the roof terrace, in snow. The Astrolabe on my pedestal, and across it a man in a mask who said nothing and moved one ring at a time. Silvia stilled the plumb line, set 354 and 41, and held one ring with Aurelia’s pin.',
          quote: 'Three lines, one point. He drew it for me once on a frosted window.',
          earned: ['The Astrolabe', 'The Mask of Ash', 'Where the rule points: under the first arch']
        },
        s52: {
          note: 'Tower I, the foot of the gorge, under the first arch of the Southern Bridge. A door of bronze with six rings and no keyhole. Silvia knocked Aurelia’s call, turned the rings to her own name, and signed the last line of the Book of Seekers.',
          quote: 'It does not open to a word, a number or a star. It opens to a name.',
          earned: ['The Vault of the Grand Eclipse', 'Her line in the Book of Seekers', 'A constellation of her own']
        }'''
PREVIOUSLY = [
    ("s31", "On the roof terrace of Tower I, Silvia set the three rings of the Astrolabe true at one moment while a man in a mask kept moving them. Three lines of light met, the rule pointed down into the gorge, and he left his mask on the empty pedestal."),
    ("s52", "Under the broken arch of the Southern Bridge, Silvia knocked Aurelia’s call on a bronze door and turned its six rings to her own name. Inside, in the Vault of the Grand Eclipse, she signed the last line of the Book of Seekers, and the Order thanked its Keeper."),
]
# no recorded score yet (PROMPT T3): the composed night song, as in Stations 29 and 30
BEDS = '''        'modal-alignment': { name: 'terrace at night', drone: [0.035, 55, 82.41], music: 'night' },
        'modal-fourth-door': { name: 'the vault of the grand eclipse', drone: [0.045, 65.41, 98], drips: [0.015, 0.06], music: 'night' },
'''
RADIO_OPEN = {
    "modal-alignment": ["Quietly, Silvia. He hears everything and answers nothing.",
                        "The plumb line first. Then the bearings. I will not speak unless I must."],
    "modal-fourth-door": ["We are down, Silvia. A bronze door under the first arch, and Aurelia has her hand flat on it.",
                          "Six rings and no keyhole. I have a feeling it is not waiting for me."],
}
TESTER_ROWS = [
    "          { id: 's31', station: 31, node: 51, label: 'The Alignment', flag: 'order_alignment_completed', complete: [['order_alignment_plumb', 'still'], ['order_alignment_dial', 'set'], ['order_alignment_pin_out', 'true'], ['order_alignment_pin', 'middle'], ['order_alignment_first_pin', 'middle'], ['order_alignment_memory', 'seen'], ['order_bridge_memory', 'seen'], ['order_alignment_discs', 'joined'], ['order_alignment_last_move', 'done'], ['order_alignment_cine_intro', 'seen'], ['order_alignment_howto', 'seen'], ['order_alignment_gesture_seen', 'true'], ['order_glyph_o', 's31'], ['order_glyph_t', 's31']],\n"
    "            keys: ['order_alignment_plumb', 'order_alignment_dial', 'order_alignment_pin', 'order_alignment_pin_out', 'order_alignment_first_pin', 'order_alignment_memory', 'order_alignment_memory_throws', 'order_alignment_discs', 'order_alignment_last_move', 'order_alignment_moves', 'order_alignment_misses', 'order_alignment_noclock', 'order_alignment_lent', 'order_alignment_howto', 'order_alignment_cine_intro', 'order_alignment_gesture_seen', 'order_bridge_memory', 'order_glyph_o', 'order_glyph_t'] }",
    "          { id: 's52', tag: 'Tower I', station: 32, node: 52, label: 'The Fourth Door', flag: 'order_fourth_door_completed', complete: [['order_fourth_door_called', 'true'], ['order_vault_opened', 'true'], ['order_fourth_door_cine_intro', 'seen'], ['order_fourth_door_cine_open', 'seen'], ['order_fourth_door_howto', 'seen'], ['order_fourth_door_gesture_seen', 'true']],\n"
    "            keys: ['order_fourth_door_called', 'order_vault_opened', 'order_fourth_door_cine_intro', 'order_fourth_door_cine_open', 'order_fourth_door_howto', 'order_fourth_door_gesture_seen', 'order_fourth_door_rings', 'order_fourth_door_tries', 'order_vault_clasp', 'order_vault_tone', 'order_vault_signature', 'order_game_finished_at'] }",
]


def main():
    # ---------------- stand-in relic pictures (dark, like chart_case), until Antigravity's photographs arrive
    for rid in ("astrolabe", "ash_mask"):
        dst = os.path.join(W, "assets", "items", "item_%s.jpg" % rid)
        if not os.path.exists(dst):
            shutil.copyfile(os.path.join(W, "assets", "items", "item_chart_case.jpg"), dst)

    # ---------------- index.html
    s = rd("index.html")
    for rid, modal_id, node in (("s31", "modal-alignment", 51), ("s52", "modal-fourth-door", 52)):
        if ('id="%s"' % modal_id) in s:
            continue
        mans = [json.load(open(os.path.join(TB, d, "manifest.json"))) for d in (["s31b", "s31"] if rid == "s31" else ["s52"])]
        modal = open(os.path.join(TB, rid, "modal.html"), encoding="utf-8").read().rstrip("\n") + "\n\n"
        assert modal.count('id="%s"' % modal_id) == 1 and "is-peak-room" in modal and ('data-peak-node="%d"' % node) in modal, rid
        s = once(s, "\x00", '  <script src="./hub/js/hint-ladder.js"></script>', modal)
        css = "".join('  <link rel="stylesheet" href="%s">\n' % c for m in mans for c in m["css"])
        last = max(m.end() for m in re.finditer(r'  <link rel="stylesheet" href="\./hub/css/stations/s[23]\d[^"]*">\n', s))
        s = s[:last] + css + s[last:]
        js = "".join('  <script src="%s"></script>\n' % j for m in mans for j in m["js"])
        last = max(m.end() for m in re.finditer(r'  <script src="\./hub/js/stations/s[23]\d[^"]*"></script>\n', s))
        s = s[:last] + js + s[last:]
        print(rid, "in index.html")
    wr("index.html", s)

    # ---------------- hub-core.js
    H = "hub/js/hub-core.js"
    s = rd(H)
    if "        astrolabe: {\n          id:" not in s:
        a = s.find("        vow_chart: {\n          id:"); assert a >= 0
        i = s.find("        },\n", a) + len("        },\n")
        s = s[:i] + RELICS + s[i:]
    if "astrolabe: {\n          filterGroup" not in s:
        a = "        }\n      };\n\n      function getRelicExtra(id) {"
        assert s.count(a) == 1
        s = s.replace(a, "        },\n" + EXTRAS + "\n      };\n\n      function getRelicExtra(id) {")
    s = add_to_line(s, ["['order_burnt_chart_completed', 'vow_chart']"], ["['order_alignment_completed', 'astrolabe']", "['order_alignment_completed', 'ash_mask']"])
    s = add_to_line(s, ["'feather_twin', 'chart_case', 'vow_chart'"], ["'astrolabe'", "'ash_mask'"])
    s = once(s, 'id: "inq-align-plumb"', "\n      ];\n      window.FIELD_INQUIRIES = FIELD_INQUIRIES;", ",\n" + INQUIRIES)
    for k, flag, label in REQ_KEYS:
        if ("        %s: { key:" % k) not in s:
            j = s.rfind("\n      };", 0, s.find("const INQUIRY_REQUIREMENTS = {")); assert j > 0
            s = s[:j] + ",\n        %s: { key: '%s', label: '%s' }" % (k, flag, label) + s[j:]
    for q, k in REQS:
        if ("        '%s': '" % q) not in s:
            i = s.find("const INQUIRY_REQUIREMENTS = {"); j = s.find("\n      };", i); assert i >= 0 and j > i
            s = s[:j] + ",\n        '%s': '%s'" % (q, k) + s[j:]
    s = once(s, "done('order_fourth_door_completed')) ['inq-door-book'",
             "        else if (done('order_mirror_stage_completed')) ['inq-chart-night', 'inq-chart-studs', 'inq-dome-shelf', 'inq-three-towers']", RELEVANT)
    for row in TESTER_ROWS:
        if row.split(", station")[0].strip() in s:
            continue
        a = "\n        ];\n        PEAK_TESTER_ROOMS.forEach((r) => GAMES.push({"
        assert s.count(a) == 1
        s = s.replace(a, ",\n" + row + a)
    s = s.replace("          id: r.id, tag: 'Station ' + r.station, label: r.label + ' · Tower I', flag: r.flag, built: true,",
                  "          id: r.id, tag: r.tag || 'Station ' + r.station, label: r.label + ' · Tower I', flag: r.flag, built: true,")
    s = s.replace("        // Tower I, the return (Stations 29 to 31) for the tester", "        // Tower I, the return (Stations 29 to 31 and the Fourth Door) for the tester")
    wr(H, s)

    # ---------------- notebook, previously, sound
    s = rd("hub/js/field-journal.js")
    s = once(s, "        s31: {\n          note:", "\n      };\n\n      // The scenes between the games", ",\n" + PAGES)
    wr("hub/js/field-journal.js", s)
    s = rd("hub/js/previously.js")
    for rid, text in PREVIOUSLY:
        assert "'" not in text
        s = once(s, "        %s: '" % rid, "\n      };\n      var DO_WORDS", ",\n        %s: '%s'" % (rid, text))
    wr("hub/js/previously.js", s)
    s = rd("hub/js/ambience.js")
    s = once(s, "'modal-alignment':", "        // Field Wire sits last so any open station modal keeps priority", BEDS)
    wr("hub/js/ambience.js", s)
    s = rd("hub/js/game-radio.js")
    for mid in RADIO_OPEN:
        if ("'%s': 1" % mid) not in s:
            s = s.replace("      var PEAKS = { ", "      var PEAKS = { '%s': 1, " % mid, 1)
    for mid, lines in RADIO_OPEN.items():
        s = once(s, "        '%s': [" % mid, "\n      };\n      var MISS = {", ",\n        '%s': %s" % (mid, json.dumps(lines, ensure_ascii=False)))
    wr("hub/js/game-radio.js", s)
    print("rooms 31 and 52 integrated")


if __name__ == "__main__":
    main()
