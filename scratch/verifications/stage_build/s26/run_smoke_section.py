"""Runs smoke_section.py's test_hall_of_mirrors inside web_smoke's own namespace (its new_page, check, seeds), against the
stage_build harness (web/index.html patched on the fly with S26), so the section is proven before the lead pastes it.
Args: [PORT 8846]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8846
H.serve(PORT, [])   # the room is in web/index.html now: serving it again would load its script twice
ws.BASE = f"http://127.0.0.1:{PORT}"
exec(open(os.path.join(HERE, "smoke_section.py"), encoding="utf-8").read(), ws.__dict__)
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    ws.test_hall_of_mirrors(b)
    b.close()
print("FAILURES:", ws.failures)
