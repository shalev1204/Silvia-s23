"""Runs smoke_gesture.py's test_orchestra_gesture inside web_smoke's own namespace, against the stage_build harness (the room is
integrated in web/index.html now, so nothing is patched in). Args: [PORT 8904]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8904
H.serve(PORT, [])
ws.BASE = f"http://127.0.0.1:{PORT}"
exec(open(os.path.join(HERE, "smoke_gesture.py"), encoding="utf-8").read(), ws.__dict__)
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    ws.test_orchestra_gesture(b)
    b.close()
print("FAILURES:", ws.failures)
