# -*- coding: utf-8 -*-
"""Lead: put the built rooms of Tower I (Stations 29 and 30) into the real Hub. Data copied from sNN/INTEGRATION.md.
Idempotent: every block carries a marker and is skipped when the marker is already there; every anchor is asserted.
    python3 scratch/verifications/tower_build/lead/integrate_rooms.py"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
TB = os.path.join(ROOT, "scratch", "verifications", "tower_build")
W = os.path.join(ROOT, "web")


def rd(p): return open(os.path.join(W, p), encoding="utf-8").read()
def wr(p, s): open(os.path.join(W, p), "w", encoding="utf-8").write(s)


def once(s, marker, anchor, new, where="before"):
    """Insert `new` before/after the single `anchor`, unless `marker` is already in the file."""
    if marker in s:
        return s
    assert s.count(anchor) == 1, ("anchor", anchor[:70], s.count(anchor))
    return s.replace(anchor, new + anchor if where == "before" else anchor + new)


def add_to_line(s, must, items):
    lines = s.split("\n")
    idx = [i for i, l in enumerate(lines) if all(m in l for m in must)]
    assert len(idx) == 1, ("line", must, len(idx))
    l = lines[idx[0]]
    items = [x for x in items if x not in l]
    k = l.rfind("]")
    lines[idx[0]] = l[:k] + "".join(", " + x for x in items) + l[k:]
    return "\n".join(lines)


ROOMS = [
    dict(id="s29", node=49, station=29, modal="modal-cold-dome", flag="order_cold_dome_completed", label="The Cold Dome", glyph="a",
         complete=[["order_cold_dome_slit", "true"], ["order_cold_dome_stats", '{"turns":4,"deaths":0,"way":["I","IV","VII","V"]}'], ["order_glyph_a", "s29"]],
         keys=["order_cold_dome_slit", "order_cold_dome_mirrors", "order_cold_dome_finds", "order_cold_dome_stats", "order_cold_dome_lamp", "order_cold_dome_howto",
               "order_cold_dome_cine_intro", "order_cold_dome_gesture_seen", "order_cold_dome_dome_pushed", "order_glyph_a"],
         relic="chart_case"),
    dict(id="s30", node=50, station=30, modal="modal-burnt-chart", flag="order_burnt_chart_completed", label="The Burnt Chart", glyph="e",
         complete=[["order_burnt_chart_placed", '["polaris","vega","deneb","altair","arcturus","aldebaran","plough","cass"]'], ["order_burnt_chart_cine_intro", "seen"],
                   ["order_burnt_chart_howto", "seen"], ["order_burnt_chart_gesture_seen", "true"], ["order_glyph_e", "s30"]],
         keys=["order_burnt_chart_placed", "order_burnt_chart_wrong_rests", "order_burnt_chart_spectacles", "order_burnt_chart_howto", "order_burnt_chart_cine_intro",
               "order_burnt_chart_gesture_seen", "order_glyph_e"],
         relic="vow_chart"),
]

RELICS = '''        chart_case: {
          id: "chart_case",
          name: "The Chart Case",
          category: "Order Relic",
          image: "assets/items/item_chart_case.jpg",
          origin: "The chart shelf of the Alpine Observatory · Tower I · Station 29",
          summary: "A cylindrical case of tin with brass caps and a leather strap, scorched along one side.",
          lore: "Aurelia carried it out of the fire in 1971, with the charts of the Order inside. It stood in the shelf behind the burning-glass for fifty-five years, until Silvia carried one thread of starlight across the dome to open it."
        },
        vow_chart: {
          id: "vow_chart",
          name: "The Vow Chart",
          category: "Chart of the Order",
          image: "assets/items/item_vow_chart.jpg",
          origin: "The chart room · Tower I · Station 30",
          summary: "A round star chart on vellum, burnt into eight pieces and mended on the light table.",
          lore: "The star chart Aurelia carried out of the fire in 1971: the sky of the night of 23 September 1970. In the margin, in her hand: “II looks to us at 41°. He never checks my sums. A.”"
        },
'''
EXTRAS = '''        chart_case: {
          filterGroup: 'relic',
          nodeId: 49,
          inscription: "Tin, brass caps, a strap mended twice · one side black from the fire of 1971.",
          hermesNote: () => "She will not let me carry it, Silvia. I do not blame her. I have not dared to ask what is still inside."
        },
        vow_chart: {
          filterGroup: 'relic',
          nodeId: 50,
          inscription: "Vellum, brown ink she ground herself · eight pieces, joined along their burns.",
          hermesNote: () => "I checked every one of her sums, Silvia. For fifty-five years. She was right each time."
        }'''
INQUIRIES = '''        {
          id: "inq-dome-twice",
          title: "Why does the beam turn twice as fast as the mirror?",
          category: "Tower I",
          group: "peaks",
          answer: "Because light leaves a mirror at the same angle at which it came. Turn the glass by one degree, and the light arrives one degree steeper and leaves one degree steeper: two degrees in all. Every surveyor of the Order learns it the first week, and forgets it the first night at the instrument. Aurelia says I used to tell her so at breakfast: a mirror gives back twice what you turn it. So turn it gently."
        },
        {
          id: "inq-dome-shelf",
          title: "What was in the chart shelf?",
          category: "Tower I",
          group: "peaks",
          answer: "One thing that matters: the chart case. Tin, with brass caps and a leather strap, scorched along one side. Aurelia carried it out of the fire in 1971, and it has stood behind the burning-glass ever since. The shelf was made to open to light and to nothing else, so that no hand in a hurry could ever open it. The Ashes tried iron, and the marks are on the door. You tried a star."
        },
        {
          id: "inq-chart-studs",
          title: "Why six studs, and why these six stars?",
          category: "Tower I",
          group: "peaks",
          answer: "Because the Astrolabe measures six stars by itself, Silvia, and no more: Polaris, Vega, Deneb, Altair, Arcturus, Aldebaran. The founders set one brass stud in the light table for each, so that any chart of the northern sky could be laid true in the dark. A chart with a pin-hole through each of the six sits on the studs like a coat on its pegs. The names on this one were burnt away, so we know each star as sailors do, by its neighbours."
        },
        {
          id: "inq-chart-night",
          title: "What night does the chart show?",
          category: "Tower I",
          group: "peaks",
          answer: "The evening of the twenty-third of September 1970. I gave Aurelia the disc that night, on the terrace, and she drew the sky before she slept, so that neither of us could say afterwards that it had been cloudy. She ground the ink herself. In the fire of 1971 she went back for the chart case and for nothing else."
        }'''
REQ_KEYS = [("dome", "order_cold_dome_completed", "Station 29"), ("chart", "order_burnt_chart_completed", "Station 30")]
REQS = [("inq-dome-twice", "mirrorstage"), ("inq-dome-shelf", "dome"), ("inq-chart-studs", "dome"), ("inq-chart-night", "chart")]
RELEVANT = '''        else if (done('order_mirror_stage_completed') && !done('order_cold_dome_completed')) ['inq-dome-twice', 'inq-mstage-house', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (done('order_mirror_stage_completed') && !done('order_burnt_chart_completed')) ['inq-chart-studs', 'inq-dome-shelf', 'inq-dome-twice'].forEach((x) => tags.add(x));
        else if (done('order_mirror_stage_completed')) ['inq-chart-night', 'inq-chart-studs', 'inq-dome-shelf', 'inq-three-towers'].forEach((x) => tags.add(x));
'''
PAGES = '''        s29: {
          note: 'Tower I, my own dome, dark and cold, with the braziers of the Ashes smoking on the floor and every mirror turned to the wall. Silvia pushed the dome round to the north and carried one thread of Polaris from glass to glass, past the broken one, into the burning-glass of the chart shelf.',
          quote: 'A mirror gives back twice what you turn it. So turn it gently.',
          earned: ['The chart case, shut since 1971', 'A lamp still burning up the terrace stair'], sketch: T + 'cold_dome_preview.webp'
        },
        s30: {
          note: 'Tower I, the chart room. Eight burnt pieces of one round chart on the light table, six brass studs under them, and no names left on the vellum. Silvia knew each star by its neighbours.',
          quote: 'II looks to us at 41°. He never checks my sums.',
          earned: ['The Vow Chart', 'Aurelia’s line in the margin: the bearing of Tower II']
        }'''
PREVIOUSLY = [
    ("s29", "In the dark dome of Tower I, Silvia turned the slit to the north until Polaris stood in it, and carried her thread of light from mirror to mirror into the burning-glass of the chart shelf. Inside stood the case Aurelia carried out of the fire in 1971. Up the terrace stair, a lamp is still burning."),
    ("s30", "In the chart room of Tower I, Silvia mended the chart Aurelia had carried out of the fire: eight burnt pieces, six stars known by their neighbours, each pin-hole on its stud. In the margin, in Aurelia’s hand, was the bearing of Tower II."),
]
# no recorded track yet (the score of Tower I is with Antigravity, PROMPT T3): a composed night song until it is installed
BEDS = '''        'modal-cold-dome': { name: 'the cold dome', drone: [0.045, 61.7, 92.5], drips: [0.02, 0.08], music: 'night' },
        'modal-burnt-chart': { name: 'chart room at night', drone: [0.045, 73.42, 110], drips: [0.02, 0.08], music: 'night' },
'''
RADIO_OPEN = {
    "modal-cold-dome": ["This is my house, Silvia, and I am ashamed of it tonight. Help me set one thing right.",
                        "Seven mirrors, and I ground every one of them. Six still know their work."],
    "modal-burnt-chart": ["Eight pieces, Silvia, and I am afraid to breathe on them. Tell me which star is which. Aurelia will lay them.",
                          "The lamp under the glass is the one I used to draw by. It still draws. Slide them gently."],
}
RADIO_MISS = ["Not that way. This house has waited fifty-five years; it can wait for one more try.",
              "A miss. Light is patient, Silvia. It will go wherever you send it.",
              "Gently. A mirror gives back twice what you turn it, and twice what you hurry it.",
              "Look at what stands round it, Silvia, not at the thing itself."]
RADIO_IDLE = ["No rush. I am counting the rivets of my own dome, to see what they took.",
              "Aurelia is warming her hands at their brazier. She says it is the only good thing they left."]


def glyph_art(letter):
    """The drawing of a letter in the Order's alphabet, from assets/general/glyphs/ecl-<letter>.svg, in the shape glyph-card.js keeps."""
    src = open(os.path.join(ROOT, "assets", "general", "glyphs", "ecl-%s.svg" % letter), encoding="utf-8").read()
    inner = re.search(r"<svg[^>]*>(.*)</svg>", src, re.S).group(1)
    inner = re.sub(r"\s*\n\s*", "", inner).strip()
    assert "'" not in inner
    return "'" + inner.replace('stroke="currentColor"', "' + D + '") + "'"


def main():
    # ---------------- index.html
    s = rd("index.html")
    for R in ROOMS:
        if 'id="%s"' % R["modal"] in s:
            continue
        man = json.load(open(os.path.join(TB, R["id"], "manifest.json")))
        modal = open(os.path.join(TB, R["id"], "modal.html"), encoding="utf-8").read().rstrip("\n") + "\n\n"
        if "data-peak-node" not in modal:
            assert modal.count('id="%s"' % R["modal"]) == 1
            modal = modal.replace('id="%s"' % R["modal"], 'id="%s" data-peak-node="%d"' % (R["modal"], R["node"]))
        assert "is-peak-room" in modal
        s = once(s, "\x00", '  <script src="./hub/js/hint-ladder.js"></script>', modal)
        css = "".join('  <link rel="stylesheet" href="%s">\n' % c for c in man["css"])
        last = max(m.end() for m in re.finditer(r'  <link rel="stylesheet" href="\./hub/css/stations/s[23]\d[^"]*">\n', s))
        s = s[:last] + css + s[last:]
        js = "".join('  <script src="%s"></script>\n' % j for j in man["js"])
        last = max(m.end() for m in re.finditer(r'  <script src="\./hub/js/stations/s[23]\d[^"]*"></script>\n', s))
        s = s[:last] + js + s[last:]
        print(R["id"], "in index.html")
    wr("index.html", s)

    # ---------------- hub-core.js
    H = "hub/js/hub-core.js"
    s = rd(H)
    if "        chart_case: {\n          id:" not in s:
        a = s.find('lore: "It answered the tune played backwards.'); assert a >= 0
        i = s.find("        water_skins: {", a); assert i >= 0
        s = s[:i] + RELICS + s[i:]
    if "chart_case: {\n          filterGroup" not in s:
        a = "        }\n      };\n\n      function getRelicExtra(id) {"
        assert s.count(a) == 1
        s = s.replace(a, "        },\n" + EXTRAS + "\n      };\n\n      function getRelicExtra(id) {")
    s = add_to_line(s, ["['order_whispering_gallery_completed', 'mirror_fragment_3']"], ["['%s', '%s']" % (R["flag"], R["relic"]) for R in ROOMS])
    s = add_to_line(s, ["'servant_spectacles'", "'mirror_fragment_3'"], ["'%s'" % R["relic"] for R in ROOMS])
    s = once(s, "{ id: 'peaks', label:", "        { id: 'stage', label: 'The Stage' },\n", "        { id: 'peaks', label: 'The Peaks' },\n", "after")
    s = once(s, 'id: "inq-dome-twice"', "\n      ];\n      window.FIELD_INQUIRIES = FIELD_INQUIRIES;", ",\n" + INQUIRIES)
    for k, flag, label in REQ_KEYS:
        if ("        %s: { key:" % k) not in s:
            j = s.rfind("\n      };", 0, s.find("const INQUIRY_REQUIREMENTS = {")); assert j > 0
            s = s[:j] + ",\n        %s: { key: '%s', label: '%s' }" % (k, flag, label) + s[j:]
    for q, k in REQS:
        if ("        '%s': '" % q) not in s:
            i = s.find("const INQUIRY_REQUIREMENTS = {"); j = s.find("\n      };", i); assert i >= 0 and j > i
            s = s[:j] + ",\n        '%s': '%s'" % (q, k) + s[j:]
    s = once(s, "['inq-dome-twice', 'inq-mstage-house'", "        else ['inq-mstage-pieces', 'inq-mstage-house', 'inq-lantern-terrace', 'inq-three-towers'].forEach((x) => tags.add(x));\n", RELEVANT)
    rows = ",\n".join("          { id: '%s', station: %d, node: %d, label: '%s', flag: '%s', complete: %s,\n            keys: %s }"
                      % (R["id"], R["station"], R["node"], R["label"], R["flag"],
                         "[" + ", ".join("['%s', '%s']" % (k, v) for k, v in R["complete"]) + "]",
                         "[" + ", ".join("'%s'" % k for k in R["keys"]) + "]") for R in ROOMS)
    TESTER = ("        // Tower I, the return (Stations 29 to 31) for the tester, as the rooms of Tower III above\n"
              "        const PEAK_TESTER_ROOMS = [\n" + rows + "\n        ];\n"
              "        PEAK_TESTER_ROOMS.forEach((r) => GAMES.push({\n"
              "          id: r.id, tag: 'Station ' + r.station, label: r.label + ' · Tower I', flag: r.flag, built: true,\n"
              "          complete() { (r.complete || []).forEach((kv) => set(kv[0], kv[1])); set(r.flag, 'true'); },\n"
              "          reset() { dels([r.flag, 'order_peak_won_at_' + r.node, 'order_peak_watch_skipped_' + (r.node + 1)].concat(r.keys || [])); }\n"
              "        }));\n")
    s = once(s, "const PEAK_TESTER_ROOMS = [", "        // A reset game also forgets the hints its puzzles had climbed to (hub/js/hint-ladder.js)\n", TESTER)
    wr(H, s)

    # ---------------- glyph-card.js: the four glyphs of Tower I, as the alphabet draws them
    s = rd("hub/js/glyph-card.js")
    for L in "AEOT":
        if ("\n    %s: '" % L) not in s:
            a = "\n  };\n  const KEY = "
            assert s.count(a) == 1
            head = s[:s.index(a)].rstrip()
            s = head + ("" if head.endswith(",") else ",") + "\n    %s: %s," % (L, glyph_art(L.lower())) + s[s.index(a):]
    wr("hub/js/glyph-card.js", s)

    # ---------------- notebook, previously, sound
    s = rd("hub/js/field-journal.js")
    s = once(s, "        s29: {\n", "\n      };\n\n      // The scenes between the games", ",\n" + PAGES)
    wr("hub/js/field-journal.js", s)
    s = rd("hub/js/previously.js")
    for rid, text in PREVIOUSLY:
        assert "'" not in text
        s = once(s, "        %s: '" % rid, "\n      };\n      var DO_WORDS", ",\n        %s: '%s'" % (rid, text))
    wr("hub/js/previously.js", s)
    s = rd("hub/js/ambience.js")
    s = once(s, "'modal-cold-dome':", "        // Field Wire sits last so any open station modal keeps priority", BEDS)
    wr("hub/js/ambience.js", s)
    s = rd("hub/js/game-radio.js")
    s = once(s, "var PEAKS = {", "      var OPEN = {\n", "      var PEAKS = { " + ", ".join("'%s': 1" % R["modal"] for R in ROOMS) + " };   // Tower I, the return\n")
    if "PEAKS[id] ? 'peaks'" not in s:
        a = "      function path(id) { return STAGE[id] ? 'stage' : 'desert'; }"
        assert s.count(a) == 1
        s = s.replace(a, "      function path(id) { return PEAKS[id] ? 'peaks' : STAGE[id] ? 'stage' : 'desert'; }")
    for mid, lines in RADIO_OPEN.items():
        s = once(s, "        '%s': [" % mid, "\n      };\n      var MISS = {", ",\n        '%s': %s" % (mid, json.dumps(lines, ensure_ascii=False)))
    if "        peaks: [" not in s:
        for name, lines in (("MISS", RADIO_MISS), ("IDLE", RADIO_IDLE)):
            i = s.find("      var %s = {" % name); j = s.find("\n      };", i); assert i >= 0 and j > i
            s = s[:j] + ",\n        peaks: %s" % json.dumps(lines, ensure_ascii=False) + s[j:]
    wr("hub/js/game-radio.js", s)
    print("rooms integrated")


if __name__ == "__main__":
    main()
