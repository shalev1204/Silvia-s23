"""Lead: integrate a built Stage room (S23-S28) into the real Hub, from lead/rooms/<sNN>.py (data copied from sNN/INTEGRATION.md).
Idempotent: a room whose modal is already in index.html is skipped. Every insertion asserts its anchor.
Usage: python3 integrate.py s23 [s24 ...]"""
import importlib.util, json, os, re, sys

ROOT = "/Users/carlespujol/Documents/Silvia's23"
SB = os.path.join(ROOT, "scratch/verifications/stage_build")
W = os.path.join(ROOT, "web")


def rd(p):
    return open(os.path.join(W, p), encoding="utf-8").read()


def wr(p, s):
    open(os.path.join(W, p), "w", encoding="utf-8").write(s)


def ins_before(s, anchor, text, start=0, what=""):
    i = s.find(anchor, start)
    assert i >= 0, "anchor not found: " + (what or anchor[:60])
    return s[:i] + text + s[i:]


def close_of(s, opener, closer="\n      };"):
    i = s.find(opener)
    assert i >= 0, "opener not found: " + opener
    j = s.find(closer, i)
    assert j >= 0
    return j


def load_room(rid):
    spec = importlib.util.spec_from_file_location(rid, os.path.join(SB, "lead/rooms", rid + ".py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def integrate(rid):
    R = load_room(rid)
    man = json.load(open(os.path.join(SB, rid, "manifest.json")))
    modal = open(os.path.join(SB, rid, "modal.html"), encoding="utf-8").read().rstrip("\n") + "\n\n"

    # ---- index.html: modal before hint-ladder.js, css after the last station css, js after the last station script
    s = rd("index.html")
    if R.MODAL_ID in s:
        print(rid, "already integrated: skipped"); return
    s = ins_before(s, '  <script src="./hub/js/hint-ladder.js"></script>', modal)
    css = "".join('  <link rel="stylesheet" href="%s">\n' % c for c in man["css"])
    last_css = max(m.end() for m in re.finditer(r'  <link rel="stylesheet" href="\./hub/css/stations/s2\d[^"]*">\n', s))
    s = s[:last_css] + css + s[last_css:]
    js = "".join('  <script src="%s"></script>\n' % j for j in man["js"])
    last_js = max(m.end() for m in re.finditer(r'  <script src="\./hub/js/stations/s2\d[^"]*"></script>\n', s))
    s = s[:last_js] + js + s[last_js:]
    wr("index.html", s)

    # ---- hub-core.js
    H = "hub/js/hub-core.js"
    s = rd(H)
    # relic definitions: before water_skins, after the mirror fragments
    a = s.find('lore: "It answered the tune played backwards.')
    assert a >= 0
    s = ins_before(s, "        water_skins: {", R.RELICS.rstrip("\n") + "\n", a, "SATCHEL_RELICS")
    # relic extras: last entry of RELIC_EXTRAS
    a = "        }\n      };\n\n      function getRelicExtra(id) {"
    assert s.count(a) == 1
    s = s.replace(a, "        },\n" + R.EXTRAS.rstrip(",\n") + "\n      };\n\n      function getRelicExtra(id) {")
    # derived satchel flags, inventory order, mirror count
    def add_to_line(s, must, items):
        lines = s.split("\n")
        idx = [i for i, l in enumerate(lines) if all(m in l for m in must)]
        assert len(idx) == 1, ("line", must, len(idx))
        l = lines[idx[0]]
        k = l.rfind("]")
        lines[idx[0]] = l[:k] + "".join(", " + x for x in items) + l[k:]
        return "\n".join(lines)
    s = add_to_line(s, ["['order_whispering_gallery_completed', 'mirror_fragment_3']"], ["['%s', '%s']" % (R.FLAG, r) for r in R.RELIC_IDS])
    s = add_to_line(s, ["'servant_spectacles'", "'mirror_fragment_3'"], ["'%s'" % r for r in R.RELIC_IDS])
    s = add_to_line(s, ["const mirrorOwned = ["], ["'%s'" % R.FRAGMENT])
    # Ask Hermes
    a = "\n      ];\n      window.FIELD_INQUIRIES = FIELD_INQUIRIES;"
    assert s.count(a) == 1
    s = s.replace(a, ",\n" + R.INQUIRIES.strip().rstrip(",") + a)
    # requirement key, then the requirements
    j = s.rfind("\n      };", 0, s.find("const INQUIRY_REQUIREMENTS = {"))
    for rk in getattr(R, "REQ_KEYS", [R.REQ_KEY]):
        if ("        %s: { key:" % rk[0]) not in s:
            j = s.rfind("\n      };", 0, s.find("const INQUIRY_REQUIREMENTS = {"))
            s = s[:j] + ",\n        %s: { key: '%s', label: '%s' }" % rk + s[j:]
    j = close_of(s, "const INQUIRY_REQUIREMENTS = {")
    s = s[:j] + "".join(",\n        '%s': '%s'" % kv for kv in R.REQS) + s[j:]
    # journal sheets
    for sid, entry in R.SHEETS:
        if ("        '%s': {" % sid) in s:
            continue
        j = close_of(s, "const JOURNAL_SHEETS = {")
        s = s[:j] + ",\n        '%s': %s" % (sid, entry) + s[j:]
    # tester row
    a = "{ id: '%s', station:" % rid
    k = s.find(a); assert k >= 0
    e = s.find("keys: [] }", k); assert e >= 0 and e - k < 300
    s = s[:e] + "complete: %s,\n            keys: %s }" % (json.dumps(R.TESTER_COMPLETE).replace('"', "'"), json.dumps(R.TESTER_KEYS).replace('"', "'")) + s[e + len("keys: [] }"):]
    wr(H, s)

    # ---- field-journal.js PAGES
    s = rd("hub/js/field-journal.js")
    a = "\n      };\n\n      // The scenes between the games"
    assert s.count(a) == 1
    s = s.replace(a, ",\n" + R.PAGE.strip().rstrip(",") + a)
    wr("hub/js/field-journal.js", s)
    # ---- previously.js
    s = rd("hub/js/previously.js")
    a = "\n      };\n      var DO_WORDS"
    assert s.count(a) == 1
    assert "'" not in R.PREVIOUSLY
    s = s.replace(a, ",\n        %s: '%s'" % (rid, R.PREVIOUSLY) + a)
    wr("hub/js/previously.js", s)
    # ---- ambience.js
    s = rd("hub/js/ambience.js")
    s = ins_before(s, "        // Field Wire sits last so any open station modal keeps priority", "        '%s': %s,\n" % (R.MODAL_ID, R.BED))
    wr("hub/js/ambience.js", s)
    # ---- game-radio.js
    s = rd("hub/js/game-radio.js")
    a = "'modal-whispering-gallery': 1"
    assert a in s
    s = s.replace("var STAGE = { ", "var STAGE = { '%s': 1, " % R.MODAL_ID, 1)
    a = "\n      };\n      var MISS = {"
    assert s.count(a) == 1
    s = s.replace(a, ",\n        '%s': %s" % (R.MODAL_ID, json.dumps(R.RADIO_OPEN, ensure_ascii=False)) + a)
    wr("hub/js/game-radio.js", s)
    print(rid, "integrated")


if __name__ == "__main__":
    for r in sys.argv[1:]:
        integrate(r)
