"""Runs the two Station 27 sections of scripts/audit/web_smoke.py (test_kaleidoscope_lantern, test_kaleidoscope_lantern_key) and, with
the word "gesture", smoke_gesture.py's test_kaleidoscope_lantern_gesture inside web_smoke's own namespace (its new_page, check, seeds),
against the stage_build harness. The room is integrated in web/index.html, so the harness serves it as it is: H.serve(PORT, []).
Args: [PORT 8908] [gesture | only-gesture]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8908
MODE = [a for a in sys.argv[1:] if not a.isdigit()]
H.serve(PORT, [])
ws.BASE = f"http://127.0.0.1:{PORT}"
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    if "only-gesture" not in MODE:
        ws.test_kaleidoscope_lantern(b)
        ws.test_kaleidoscope_lantern_key(b)
    if MODE:
        exec(open(os.path.join(HERE, "smoke_gesture.py"), encoding="utf-8").read(), ws.__dict__)
        ws.test_kaleidoscope_lantern_gesture(b)
    b.close()
print("FAILURES:", ws.failures)
