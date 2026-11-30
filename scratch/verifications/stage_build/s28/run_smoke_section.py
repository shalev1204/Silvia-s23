"""Runs the smoke of Station 28 inside web_smoke's own namespace (its new_page, check, seeds), against the stage_build harness
(every room is integrated now, so the Hub is served as it is): the room's own section, test_mirror_stage (taken from
smoke_section.py, the same text the lead pasted into web_smoke.py), and the gesture's section, test_mirror_stage_gesture
(smoke_gesture.py). Args: [PORT 8909] [WHICH room|gesture|both]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8909
WHICH = sys.argv[2] if len(sys.argv) > 2 else "both"
H.serve(PORT, [])
ws.BASE = f"http://127.0.0.1:{PORT}"
exec(open(os.path.join(HERE, "smoke_section.py"), encoding="utf-8").read(), ws.__dict__)
exec(open(os.path.join(HERE, "smoke_gesture.py"), encoding="utf-8").read(), ws.__dict__)
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    if WHICH in ("room", "both"):
        ws.test_mirror_stage(b)
    if WHICH in ("gesture", "both"):
        ws.test_mirror_stage_gesture(b)
    b.close()
print("FAILURES:", ws.failures)
