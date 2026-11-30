# -*- coding: utf-8 -*-
"""Pastes the smoke sections of Tower I into scripts/audit/web_smoke.py (idempotent)."""
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
HERE = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(ROOT, "scripts", "audit", "web_smoke.py")
s = open(p, encoding="utf-8").read()
SECTIONS = [("peaksmap", "test_peaks_map", os.path.join(HERE, "smoke_peaks.py"), None),
            ("s29", "test_cold_dome", os.path.join(HERE, "..", "s29", "smoke_section.py"), "74"),
            ("s30", "test_burnt_chart", os.path.join(HERE, "..", "s30", "smoke_section.py"), "75")]
for key, fn, path, num in SECTIONS:
    body = open(path, encoding="utf-8").read()
    body = body[body.index("def %s(" % fn):].rstrip() + "\n\n\n"      # the notes above the function stay in its folder
    if num:
        body = body.replace('print("\\nNN. ', 'print("\\n%s. ' % num, 1)
    if "def %s(" % fn in s:
        a = s.index("def %s(" % fn); b = s.index("\ndef ", a + 5) + 1
        s = s[:a] + body + s[b:]
    else:
        anchor = "def test_stage_frame(browser):\n"
        assert s.count(anchor) == 1
        s = s.replace(anchor, body + anchor)
    reg = '    "%s": %s,\n' % (key, fn)
    if reg not in s:
        anchor = '    "stageframe": test_stage_frame,\n'
        assert s.count(anchor) == 1
        s = s.replace(anchor, anchor + reg)
open(p, "w", encoding="utf-8").write(s)
print("ok")
