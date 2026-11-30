"""Lead: paste a room's smoke_gesture.py into scripts/audit/web_smoke.py and register it. Idempotent.
Usage: python3 integrate_gesture.py s24 [s23 ...]   (the test function is the one def test_*_gesture in the file)"""
import os, re, sys

ROOT = "/Users/carlespujol/Documents/Silvia's23"
SB = os.path.join(ROOT, "scratch/verifications/stage_build")
P = os.path.join(ROOT, "scripts/audit/web_smoke.py")


def run(rid):
    code = open(os.path.join(SB, rid, "smoke_gesture.py"), encoding="utf-8").read().rstrip("\n")
    fns = re.findall(r"^def (test_\w+)\(browser\)", code, re.M)
    assert fns, "no test function in " + rid
    s = open(P, encoding="utf-8").read()
    if ("def %s(" % fns[0]) in s:
        print(rid, "gesture smoke already in: skipped"); return
    a = "\n\n# Chromium flags: the 3D rooms are WebGL"
    assert s.count(a) == 1
    s = s.replace(a, "\n\n\n" + code + a)
    a = '    "stageframe": test_stage_frame,\n'
    assert s.count(a) == 1
    s = s.replace(a, a + "".join('    "%sgesture%s": %s,\n' % (rid, "" if i == 0 else str(i + 1), fn) for i, fn in enumerate(fns)))
    open(P, "w", encoding="utf-8").write(s)
    print(rid, "gesture smoke integrated:", ", ".join(fns))


if __name__ == "__main__":
    for r in sys.argv[1:]:
        run(r)
