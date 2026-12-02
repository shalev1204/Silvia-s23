"""Shared harness for building the Stage Path rooms (Stations 23 to 28) without touching web/index.html.

Each room lives in its own files (web/hub/js/stations/sNN-*.js, web/hub/css/stations/sNN-*.css) plus a folder here,
scratch/verifications/stage_build/sNN/, with:
  modal.html     the markup of its modal, exactly as it will later be pasted into web/index.html
  manifest.json  {"css": ["./hub/css/stations/sNN-x.css", ...], "js": ["./hub/js/stations/sNN-x.js", ...]}
                 (paths as index.html would write them; "js" may list a data file before the station script)

serve(port, ["s23"]) serves web/ like the smoke's server, but gives the browser an index.html with those rooms put in:
the modal just before the scripts of the Hub start, the css at the end of <head>, the scripts right after Station 22's.
stage_walk(...) returns a Walk (scratch/verifications/desert_audit/walk_common.py) on that server, seeded with a state.
Nothing is written to web/index.html: the lead integrates the rooms there at the end."""
import functools, http.server, json, os, sys, threading
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..", "desert_audit"))
from walk_common import Walk, W  # noqa: E402

WEB = os.path.join(ROOT, "web")
MODAL_ANCHOR = '  <script src="./hub/js/hint-ladder.js"></script>'          # the first script that needs the modals in the page
SCRIPT_ANCHOR = '  <script src="./hub/js/stations/s22-whispering-gallery.js"></script>'


def patched_index(stations):
    html = open(os.path.join(WEB, "index.html"), encoding="utf-8").read()
    assert html.count(MODAL_ANCHOR) == 1 and html.count(SCRIPT_ANCHOR) == 1 and html.count("</head>") == 1, "index.html changed: fix the anchors in harness.py"
    modals, css, js = "", "", ""
    for s in stations:
        d = os.path.join(HERE, s)
        man = json.load(open(os.path.join(d, "manifest.json"), encoding="utf-8"))
        modals += "\n" + open(os.path.join(d, "modal.html"), encoding="utf-8").read().rstrip() + "\n"
        css += "".join('  <link rel="stylesheet" href="%s">\n' % c for c in man.get("css", []))
        js += "".join('  <script src="%s"></script>\n' % j for j in man.get("js", []))
    html = html.replace("</head>", css + "</head>")
    html = html.replace(MODAL_ANCHOR, modals + MODAL_ANCHOR)
    html = html.replace(SCRIPT_ANCHOR, SCRIPT_ANCHOR + "\n" + js.rstrip("\n"))
    return html.encode("utf-8")


def serve(port, stations):
    headers = W.read_headers()

    class Handler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path.split("?")[0] in ("/", "/index.html"):
                body = patched_index(stations)   # read again on every load, so an edit to modal.html shows on reload
                self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body))); self.send_header("Cache-Control", "no-store"); self.end_headers()
                self.wfile.write(body); return
            return super().do_GET()

        def end_headers(self):
            for k, v in headers.items():
                self.send_header(k, v)
            super().end_headers()

        def log_message(self, *a):
            pass

        def handle(self):
            try:
                super().handle()
            except (ConnectionResetError, BrokenPipeError):
                pass

    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 256

    server = Server(("127.0.0.1", port), functools.partial(Handler, directory=WEB))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def stage_walk(p, out, state, port, vw=1440, vh=900, fast=True):
    """A Walk on the patched Hub. The service worker is blocked, so a reload never serves a cached, unpatched index."""
    w = Walk.__new__(Walk)
    w.out = out; os.makedirs(out, exist_ok=True); w.errors = []; w.n = 0
    w.b = p.chromium.launch(args=W.CHROMIUM_ARGS)
    w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block")
    w.ctx.set_default_timeout(60000); w.ctx.set_default_navigation_timeout(120000)
    w.page = w.ctx.new_page(); pg = w.page
    pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
    pg.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
    pg.on("response", lambda r: w.errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
    import walk_common
    if fast:
        pg.add_init_script("window.__wireFast = true")
    pg.add_init_script(walk_common.SEED % json.dumps(state))
    pg.add_init_script(walk_common.LOG_JS)
    w.base = f"http://127.0.0.1:{port}"
    w.logf = open(os.path.join(out, "log.txt"), "a", encoding="utf-8")
    return w


def stage_state(*done, extra=None):
    """A journey for the Stage Path, built from the smoke's own seeds: the Desert Path finished, the farewell at the gates lived,
    the Field Wire at step 44, and the rooms named in `done` won ('s20'...'s28'; s20 to s22 are always won).
    Films and how-tos are NOT marked as seen: she meets them as they are (mark them in `extra` when a probe needs them out of the way)."""
    import time
    now = int(time.time() * 1000)
    st = {**W.SILVIA, **W.DESERT_BASE, **W.DESERT_DONE, **W.ORACLE_SEED_EXTRA, **W.WIRE_PASSED,
          "order_story_monolith_v1": "done", "order_story_dream_v2": "done", "order_story_dream_v3": "done", "order_story_stage_v4": "done", "order_story_stage_v5": "done",
          "order_oracle_horizon_completed": "true", "order_active_map_path": "stage",
          "order_masks_gate_awake": "true", "order_masks_carved": "3", "order_masks_march_bypassed": "true", "order_sheet_seal_41": "true",
          "order_whispering_gallery_focus": "true",
          "order_field_wire_step": "44", "order_field_wire_choices": json.dumps([2, 0, 1, 0] + [0] * 40),
          "order_journal": json.dumps({k: {"at": now - (30 - i) * 3600 * 1000, "fails": i, "notes": 0} for i, k in enumerate(["s20", "s21", "s22"])})}
    flags = {"s20": "order_masks_gate_completed", "s21": "order_camera_obscura_completed", "s22": "order_whispering_gallery_completed",
             "s23": "order_automaton_orchestra_completed", "s24": "order_fly_tower_completed", "s25": "order_shadow_theatre_completed",
             "s26": "order_hall_of_mirrors_completed", "s27": "order_kaleidoscope_lantern_completed", "s28": "order_mirror_stage_completed"}
    for d in ("s20", "s21", "s22") + tuple(done):
        st[flags[d]] = "true"
    st.update(extra or {})
    return st
