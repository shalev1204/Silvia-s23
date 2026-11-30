"""Runs smoke_section.py's test_cold_dome inside the namespace of scripts/audit/web_smoke.py (its new_page, check, seeds), against the
tower_build harness, which serves the Hub with Station 29 put into index.html on the fly. Args: [PORT 8929]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8929
H.serve(PORT, ["s29"])
ws.BASE = f"http://127.0.0.1:{PORT}"
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    exec(open(os.path.join(HERE, "smoke_section.py"), encoding="utf-8").read(), ws.__dict__)
    ws.test_cold_dome(b)
    b.close()
print("FAILURES:", ws.failures)
