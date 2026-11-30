"""Lead: paste a room's smoke_section.py into scripts/audit/web_smoke.py, register its tests in SECTIONS and its
"seen" keys in new_page's cine_seen defaults. Idempotent. Usage: python3 integrate_smoke.py s23 [s24 ...]"""
import os, re, sys

ROOT = "/Users/carlespujol/Documents/Silvia's23"
SB = os.path.join(ROOT, "scratch/verifications/stage_build")
P = os.path.join(ROOT, "scripts/audit/web_smoke.py")
# section key -> test function, and the cine/howto keys a fresh page should treat as seen
ROOMS = {
    "s23": ([("s23", "test_automaton_orchestra")], ["order_orchestra_cine_intro", "order_orchestra_howto"]),
    "s24": ([("s24", "test_fly_tower")], ["order_fly_tower_cine_intro", "order_fly_tower_howto"]),
    "s25": ([("s25", "test_shadow_theatre")], ["order_shadow_theatre_cine_intro", "order_shadow_theatre_howto"]),
    "s26": ([("s26", "test_hall_of_mirrors")], ["order_mirrors_cine_intro", "order_mirrors_howto", "order_mirrors_cine_outro"]),
    "s27": ([("s27", "test_kaleidoscope_lantern"), ("s27key", "test_kaleidoscope_lantern_key")],
            ["order_kaleidoscope_lantern_cine_intro", "order_kaleidoscope_lantern_howto", "order_kaleidoscope_lantern_cine_outro"]),
    "s28": ([("s28", "test_mirror_stage")], ["order_mirror_stage_cine_intro", "order_mirror_stage_howto"]),
}


def run(rid):
    tests, seen = ROOMS[rid]
    s = open(P, encoding="utf-8").read()
    if tests and ("def %s(" % tests[0][1]) in s:
        print(rid, "smoke already in: skipped"); return
    code = open(os.path.join(SB, rid, "smoke_section.py"), encoding="utf-8").read().rstrip("\n")
    for _, fn in tests:
        assert ("def %s(" % fn) in code, fn
    a = "\n\n# Chromium flags: the 3D rooms are WebGL"
    assert s.count(a) == 1
    s = s.replace(a, "\n\n\n" + code + a)
    a = '"wirechat": test_wire_chapters, "wiremarch": test_wire_march_events, "wireux": test_wire_ux,\n'
    assert s.count(a) == 1
    s = s.replace(a, a + "    " + ", ".join('"%s": %s' % t for t in tests) + ",\n")
    a = '"order_camera_cine_intro": "seen", "order_camera_howto": "seen",'
    assert s.count(a) == 1
    s = s.replace(a, a + "\n                         " + ", ".join('"%s": "seen"' % k for k in seen) + ",")
    open(P, "w", encoding="utf-8").write(s)
    print(rid, "smoke integrated:", ", ".join(t[0] for t in tests))


if __name__ == "__main__":
    for r in sys.argv[1:]:
        run(r)
