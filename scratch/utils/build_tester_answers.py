"""Assembles web/hub/js/tester-answers-data.js (the Carles-only 'Answers' panel) from the per-station JSON files a research pass wrote.
Usage: python3 scratch/utils/build_tester_answers.py DIR_WITH_JSON  -> checks the shape and every modal id, then writes the data file."""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1]
data = {}
for p in sorted(glob.glob(os.path.join(src, "*.json"))):
    part = json.load(open(p, encoding="utf-8"))
    for k, v in part.items():
        assert k not in data, "duplicate " + k
        data[k] = v
html = open(os.path.join(ROOT, "web", "index.html"), encoding="utf-8").read()
bad = []
for k, v in data.items():
    if 'id="%s"' % k not in html: bad.append(k + ": no such modal")
    if not v.get("title") or not v.get("parts"): bad.append(k + ": no title or parts")
    for p in v.get("parts", []):
        if not (isinstance(p.get("part"), str) and isinstance(p.get("answer"), str) and p["answer"].strip()): bad.append(k + ": bad part " + str(p)[:60])
    for key in ("extras", "unsure"):
        v.setdefault(key, [])
        if not all(isinstance(t, str) for t in v[key]): bad.append(k + ": bad " + key)
assert not bad, "\n".join(bad)
out = ("    // Answers for the Carles-only Answers button (hub/js/tester-answers.js). Loaded ONLY for the Operator. Built by scratch/utils/build_tester_answers.py\n"
       "    // from the checking code of each game; each room's `unsure` lists what was read in code but not played.\n"
       "    window.TESTER_ANSWERS = " + json.dumps(data, ensure_ascii=False, indent=1, sort_keys=False) + ";\n")
open(os.path.join(ROOT, "web", "hub", "js", "tester-answers-data.js"), "w", encoding="utf-8").write(out)
print(len(data), "games:", ", ".join(data))
