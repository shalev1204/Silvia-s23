"""Runs the smoke of the bridge memory (smoke_section.py: test_bridge_memory) inside web_smoke's own namespace (its new_page, stage_page,
check, seeds), against the tower_build harness, which serves the Hub with this scene put into index.html on the fly.
Once the lead has integrated the scene, serve with H.serve(PORT, []) instead.  Args: [PORT 8932]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..")); sys.path.insert(0, os.path.join(ROOT, "scripts", "audit"))
import harness as H  # noqa: E402
import web_smoke as ws  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8932
integrated = "s31b-bridge-memory.js" in open(os.path.join(ROOT, "web", "index.html"), encoding="utf-8").read()
H.serve(PORT, [] if integrated else ["s31b"])
ws.BASE = f"http://127.0.0.1:{PORT}"
for name in ("math", "time", "json", "os", "re"):
    ws.__dict__.setdefault(name, __import__(name))
exec(open(os.path.join(HERE, "smoke_section.py"), encoding="utf-8").read(), ws.__dict__)
with sync_playwright() as p:
    b = p.chromium.launch(args=H.W.CHROMIUM_ARGS)
    ws.test_bridge_memory(b)
    b.close()
print("FAILURES:", ws.failures)
