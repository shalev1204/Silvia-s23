"""S21 robustness probe (04-12-2026): the brass lens and the panel ring under a slow machine and under interrupted gestures.
Args: [PORT 8962] [CASES all|comma list] [VIEWS mac,phone]. Env: SOFT=1 (software GL, a few fps), THR=4 (CDP CPU throttle),
CALM=1 (reduced motion). Screenshots go to the scratchpad (OUT)."""
import json, math, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audit")); sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "desert_audit"))
import web_smoke as S  # noqa: E402
import harness as H  # noqa: E402
import walk_common  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8962
CASES = (sys.argv[2] if len(sys.argv) > 2 else "all").split(",")
VIEWS = (sys.argv[3] if len(sys.argv) > 3 else "mac,phone").split(",")
SOFT, THR, CALM = bool(os.environ.get("SOFT")), float(os.environ.get("THR", "1")), bool(os.environ.get("CALM"))
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s21"
TAG = ("soft_" if SOFT else "") + (f"thr{int(THR)}_" if THR > 1 else "") + ("calm_" if CALM else "")
os.makedirs(OUT, exist_ok=True)
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:500]))
    if not ok: fails.append(what)

SAMPLER = """(() => { const out = []; let go = true; const f = (t) => { if (!go) return; out.push([Math.round(t), +window.__camera.angle().toFixed(2), window.__camera.lens().held ? 1 : 0]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__s21Stop = () => { go = false; return out; }; })()"""

class Room:
    def __init__(self, p, view, extra=None, done=False):
        vw, vh = SIZES[view]; self.view = view; self.touch = view == "phone"
        self.b = p.chromium.launch(args=[] if SOFT else S.CHROMIUM_ARGS)
        self.ctx = self.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block", has_touch=self.touch,
                                      is_mobile=self.touch, device_scale_factor=2 if self.touch else 1)
        self.page = self.ctx.new_page(); self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append("JS error: " + str(e)[:300]))
        self.page.on("console", lambda m: self.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
        st = H.stage_state(extra=dict({"order_camera_howto": "seen", "order_camera_cine_intro": "seen", "order_camera_gesture_seen": "true"}, **(extra or {})))
        if not done:
            for k in ("order_camera_obscura_completed", "order_camera_obscura_fails", "order_camera_obscura_found"): st.pop(k, None)
        self.page.add_init_script("window.__wireFast = true")
        self.page.add_init_script(walk_common.SEED % json.dumps(st))
        if CALM: self.page.emulate_media(reduced_motion="reduce")
        self.cdp = self.ctx.new_cdp_session(self.page)
        if THR > 1: self.cdp.send("Emulation.setCPUThrottlingRate", {"rate": THR})
        self.page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load"); self.page.wait_for_timeout(3000)
        for _ in range(10):
            if self.js("!!document.querySelector('.previously-overlay')"):
                self.js("document.querySelector('.previously-overlay button').click()"); self.wait(800); break
            self.wait(300)
        self.n = 0
    def js(self, e): return self.page.evaluate(e)
    def wait(self, ms): self.page.wait_for_timeout(ms)
    def shot(self, name):
        self.n += 1; path = os.path.join(OUT, f"{TAG}{self.view}_{name}.png"); self.page.screenshot(path=path); return path
    def open(self, ms=5000):
        self.js("window.STAGE_OPENERS[41]()"); self.wait(ms)
        for _ in range(30):
            L = self.js("window.__camera.lens()")
            if L["shown"] and L["rect"] and L["rect"][2] > 50: break
            self.wait(300)
        self.lens()
    def lens(self):
        L = self.js("window.__camera.lens()"); r = L["rect"]
        self.cx, self.cy, self.R = r[0] + r[2] / 2, r[1] + r[3] / 2, r[2] * 0.36
        return L
    def pt(self, deg): return (self.cx + self.R * math.sin(math.radians(deg)), self.cy - self.R * math.cos(math.radians(deg)))
    # one finger or the mouse
    def down(self, deg, tid=1, extra=()):
        x, y = self.pt(deg)
        if self.touch: self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": tid}] + list(extra)})
        else: self.page.mouse.move(x, y); self.page.mouse.down()
    def move(self, deg, tid=1):
        x, y = self.pt(deg)
        if self.touch: self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "id": tid}]})
        else: self.page.mouse.move(x, y)
    def up(self):
        if self.touch: self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else: self.page.mouse.up()
    def angle(self): return self.js("window.__camera.angle()")
    def turn(self, a0, a1, step=5):
        """a hand turn from a0 to a1 degrees round the lens; returns how far the picture turned (signed, settled)"""
        before = self.angle(); self.down(a0); self.wait(40)
        n = max(1, int(abs(a1 - a0) / step))
        for i in range(1, n + 1): self.move(a0 + (a1 - a0) * i / n); self.wait(14)
        self.wait(150); after = self.angle(); held = self.js("window.__camera.lens()")["held"]; self.up(); self.wait(300)
        return ((after - before + 180) % 360) - 180, held
    def close(self): self.b.close()

def unwrap(trace):
    """the angles of a trace, unwrapped (so 350 -> 10 reads +20)"""
    out, prev = [], None
    for a in trace:
        if prev is None: out.append(a)
        else:
            d = ((a - prev + 180) % 360) - 180; out.append(out[-1] + d)
        prev = a
    return out

def case_fastcircle(p, view):
    """a quick full turn of the hand, carried in big steps (what a slow machine delivers): the picture must follow the hand's
    way round, never run backwards"""
    r = Room(p, view); r.open()
    r.js(SAMPLER)
    start = 180; r.down(start); r.wait(60)
    # 4 steps of 100 degrees each, one per frame or so at a few fps: clockwise
    for k in range(1, 5):
        r.move(start + 100 * k); r.wait(120 if not SOFT else 260)
    r.wait(150); held = r.angle(); r.up(); r.wait(2500)
    tr = r.js("window.__s21Stop()")
    u = unwrap([t[1] for t in tr if t[2]])
    back = sum(1 for i in range(1, len(u)) if u[i] - u[i - 1] < -3)
    gone = (u[-1] - u[0]) if u else 0
    fr = [tr[i + 1][0] - tr[i][0] for i in range(len(tr) - 1)]
    print(f"  {view}: frames {len(tr)} mean gap {sum(fr) / max(1, len(fr)):.0f}ms; held angle {held}; unwrapped travel {gone:.0f} (hand 400); backward steps {back}; final {r.angle()}")
    check(back == 0 and gone > 300, f"{view}: a fast clockwise turn in 100-degree steps turns the picture clockwise all the way", (gone, back, u[:40]))
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.shot("fastcircle"); r.close()

def case_coast(p, view):
    """let go while turning, a little before the mark: it coasts, is drawn into the notch and stops, without ringing round it"""
    r = Room(p, view); r.open()
    r.js("window.__camera.setAngle(270)"); r.wait(200)
    r.js(SAMPLER); r.down(270); r.wait(40)
    for d in range(270, 340, 5):
        r.move(d); r.wait(14)
    r.up(); r.wait(3500)
    tr = r.js("window.__s21Stop()")
    u = unwrap([((t[1] + 180) % 360) - 180 for t in tr if not t[2]])   # degrees from upright, signed, after she let go
    over = max([x for x in u if x > 0] or [0]); swings = sum(1 for i in range(2, len(u)) if (u[i] - u[i - 1]) * (u[i - 1] - u[i - 2]) < 0 and abs(u[i] - u[i - 1]) > 0.3)
    print(f"  {view}: coast trace {[round(x, 1) for x in u[:60]]}")
    print(f"  {view}: overshoot past upright {over:.2f} deg, swings {swings}, final {r.angle()}, coasting {r.js('window.__camera.lens()')['coasting']}")
    # (how far it coasts depends on how fast the probe's hand really was, so a busy machine may leave it short of the notch;
    # the flick case checks the seating with the hand's own times)
    check(over < 6 and swings <= 2 and not r.js("window.__camera.lens()")["coasting"], f"{view}: the coast comes to rest without ringing round the notch", (over, swings, r.angle()))
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_hover_after_lost_up(p, view):
    """the button is let go where the page never hears it (another window took the focus): the next plain move of the mouse
    must not keep turning the picture"""
    if view == "phone": return
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(200); r.wait(60)
    a0 = r.angle()
    # the mouse comes back over the page with no button held (the mouseup went to another window)
    for d in (230, 260, 290):
        x, y = r.pt(d); r.cdp.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x, "y": y, "buttons": 0, "button": "none"}); r.wait(60)
    a1 = r.angle(); L = r.lens()
    print(f"  {view}: angle while held {a0}, after three moves with no button {a1}, still held {L['held']}")
    check(abs(((a1 - a0 + 180) % 360) - 180) < 2 and not L["held"], f"{view}: a move with no button held lets go of the lens (no ghost drag)", (a0, a1, L))
    # and the ring of the panel likewise
    rb = r.js("(() => { const b = document.getElementById('camera-ring').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width / 2]; })()")
    if rb[2] > 5:
        x0, y0 = rb[0], rb[1] - rb[2] * 0.8
        r.page.mouse.move(x0, y0); r.page.mouse.down(); r.wait(40); r.page.mouse.move(rb[0] + rb[2] * 0.8, rb[1]); r.wait(60); b0 = r.angle()
        r.cdp.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": rb[0], "y": rb[1] + rb[2] * 0.8, "buttons": 0, "button": "none"}); r.wait(80)
        b1 = r.angle()
        check(abs(((b1 - b0 + 180) % 360) - 180) < 2, f"{view}: the panel ring also lets go on a move with no button", (b0, b1))
        r.page.mouse.up()
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_escape_reopen(p, view):
    """Escape (Mac) or the close button (phone) while the lens is held, then the room again: the lens answers the hand"""
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(220); r.wait(60)
    if view == "mac": r.page.keyboard.press("Escape")
    else: r.js("document.getElementById('btn-close-camera').click()")
    r.wait(400); r.up(); r.wait(300)
    closed = r.js("getComputedStyle(document.getElementById('modal-camera-obscura')).display") == "none"
    r.open(4000); r.lens()
    d, held = r.turn(180, 250)
    print(f"  {view}: closed {closed}; reopened, a 70-degree turn of the hand turned the picture {d:.1f}, held {held}")
    check(closed and abs(d - 70) < 3 and held, f"{view}: closed mid-turn and reopened, the lens still turns", (closed, d, held))
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.shot("reopen"); r.close()

def case_howto_mid(p, view):
    """How to play opened while the lens is held (keyboard H... or the help button by script): the drag must not keep turning
    the picture behind the page, and after it closes the lens works"""
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(210); r.wait(60)
    r.js("document.getElementById('btn-camera-howto').click()")
    r.wait(400); a0 = r.angle(); shown = r.js("(() => { const h = document.getElementById('camera3d-howto'); return !!(h && !h.hidden); })()")
    r.move(260); r.wait(100); a1 = r.angle(); r.up(); r.wait(200)
    r.shot("howto_mid")
    print(f"  {view}: how to play shown {shown}; angle when it opened {a0}, after the hand moved on behind it {a1}")
    check(shown and abs(a1 - a0) < 1 and not r.js("window.__camera.lens()")["held"], f"{view}: How to play lets go of the lens (nothing turns behind it)", (a0, a1))
    r.page.keyboard.press("Escape"); r.wait(400)
    d, held = r.turn(180, 240)
    check(abs(d - 60) < 3, f"{view}: after How to play the lens still turns", d)
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_twofingers(p, view):
    """phone: a second finger lands while the first turns; the first lifts; a pointercancel; the lens is free afterwards"""
    if view != "phone": return
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(200); r.wait(40)
    x2, y2 = r.pt(90)
    r.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": r.pt(210)[0], "y": r.pt(210)[1], "id": 1}, {"x": x2, "y": y2, "id": 2}]}); r.wait(60)
    r.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": r.pt(220)[0], "y": r.pt(220)[1], "id": 1}, {"x": x2 + 30, "y": y2 + 30, "id": 2}]}); r.wait(60)
    a0 = r.angle()
    r.cdp.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []}); r.wait(300)
    L = r.lens()
    print(f"  {view}: with two fingers angle {a0}; after touchCancel held {L['held']}")
    check(not L["held"], f"{view}: a cancelled touch lets go of the lens", L)
    d, held = r.turn(180, 250)
    check(abs(d - 70) < 3, f"{view}: after two fingers and a cancel the lens turns again", d)
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_resize(p, view):
    """Mac to phone size (and back) while the lens is held and while it coasts: nothing sticks, and it works after"""
    if view != "mac": return
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(220); r.wait(60)
    r.page.set_viewport_size({"width": 390, "height": 844}); r.wait(900)
    r.page.mouse.up(); r.wait(300)
    r.lens(); r.shot("resized_phone")
    d, held = r.turn(180, 250)
    check(abs(d - 70) < 3, "resized to a phone mid-turn: the lens turns after", d)
    r.page.set_viewport_size({"width": 1440, "height": 900}); r.wait(900); r.lens(); r.shot("resized_back")
    a = r.angle(); r.turn(0, -a + 2); r.wait(2500)
    check(r.angle() == 0 and r.js("window.__camera.sharp()"), "back on the Mac, turned to the mark: upright and sharp", r.angle())
    check(not r.errors, "no JS errors", r.errors[:3]); r.close()

def case_keys(p, view):
    """keyboard path at any frame rate: arrows, Home, then point by Enter on the hideout: the room is won"""
    if view != "mac": return
    r = Room(p, view); r.open()
    r.page.focus("#camera-ring"); r.page.keyboard.press("Home"); r.wait(300)
    check(r.angle() == 0 and r.js("window.__camera.sharp()"), "Home stands the picture upright", r.angle())
    r.js("document.querySelector('[data-place=\"house_d\"]').focus()"); r.page.keyboard.press("Enter"); r.wait(9000)
    done = r.js("localStorage.getItem('order_camera_obscura_completed')")
    r.shot("won_keys")
    check(done == "true", "Enter on the narrow house wins the room", done)
    r.wait(6000); r.shot("reward"); check(not r.errors, "no JS errors", r.errors[:3]); r.close()

def case_revisit(p, view):
    """after the win: the lens is away, the ring does nothing, Escape closes, no errors"""
    r = Room(p, view, done=True); r.js("window.STAGE_OPENERS[41]()"); r.wait(4500)
    L = r.js("window.__camera.lens()")
    r.shot("revisit")
    rb = r.js("(() => { const b = document.getElementById('camera-ring').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width / 2]; })()")
    a0 = r.angle()
    if rb[2] > 5 and not r.touch:
        r.page.mouse.move(rb[0], rb[1] - rb[2] * 0.8); r.page.mouse.down(); r.page.mouse.move(rb[0] + rb[2] * 0.8, rb[1]); r.page.mouse.up()
    check(not L["shown"] and r.angle() == a0 == 0, f"{view}: revisit: no lens, the picture stays upright", (L, a0, r.angle()))
    r.page.keyboard.press("Escape"); r.wait(300); r.page.keyboard.press("Escape"); r.wait(500)
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_reload(p, view):
    """reload while the lens is held and part-way: the room opens again clean (upside down, lens free)"""
    r = Room(p, view); r.open()
    r.down(180); r.wait(40); r.move(230); r.wait(60)
    r.page.reload(wait_until="load"); r.wait(3000)
    if r.js("!!document.querySelector('.previously-overlay')"): r.js("document.querySelector('.previously-overlay button').click()"); r.wait(600)
    r.up(); r.open(4500)
    L = r.lens(); a = r.angle()
    d, held = r.turn(180, 230)
    check(a == 180 and not L["held"] and abs(d - 50) < 3, f"{view}: reloaded mid-turn, the room opens clean and the lens turns", (a, d, L))
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_flick(p, view):
    """a flick toward the mark on a machine whose frames are slow: the events carry the hand's own times (14 ms apart, let go while
    moving) but reach the page late; the ring must still coast into the notch and stand upright"""
    if view != "mac": return
    import time
    r = Room(p, view); r.open()
    r.js("window.__camera.setAngle(300)"); r.wait(300)
    t0 = time.time(); k = [0]
    def ev(kind, deg, buttons=1):
        x, y = r.pt(deg); k[0] += 1
        prm = {"type": kind, "x": x, "y": y, "button": "left", "buttons": buttons, "clickCount": 1, "timestamp": t0 + k[0] * 0.014}
        if kind == "mouseMoved" and not buttons: prm["button"] = "none"
        r.cdp.send("Input.dispatchMouseEvent", prm)
    r.js(SAMPLER); r.js("window.__ts = []; ['pointermove', 'pointerup'].forEach((k) => document.addEventListener(k, (e) => window.__ts.push([k, Math.round(e.timeStamp), Math.round(performance.now())]), true))")
    ev("mouseMoved", 300, 0); ev("mousePressed", 300)
    for d in range(304, 344, 4): ev("mouseMoved", d); time.sleep(0.12)   # the page hears each move 120 ms late
    ev("mouseReleased", 344, 0)
    r.wait(3000)
    tr = r.js("window.__s21Stop()")
    print(f"  {view}: flick: final {r.angle()}, lens {r.js('window.__camera.lens()')}; event times (timeStamp, heard at): {r.js('window.__ts.slice(-4)')}")
    check(r.angle() == 0 and r.js("window.__camera.sharp()"), f"{view}: a flick toward the mark, heard late, still coasts it upright", r.angle())
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_endwall(p, view):
    """after the find, through the film of the dark glass and back to the wall: the wall always shows the city (the drawing or
    the 3D one), never a blank square of light"""
    r = Room(p, view); r.open()
    r.js("window.__camera.setAngle(0)"); r.wait(300); r.js("window.__camera.pick('house_d')")
    blank, n, shots, away = 0, 0, 0, []
    for i in range(80):
        st = r.js("(() => { const G = window.__camera.gfx(), pic = document.getElementById('camera3d-picture'); return [window.__camera.world().phase, pic.classList.contains('is-away'), +G.cityPlane.material.opacity.toFixed(2), !!document.querySelector('#modal-camera-obscura .drw-relics, .reward-screen.is-on')]; })()")
        n += 1
        if i > 24 and st[0] == "wall" and st[1]: away.append(i)   # (past the hand on the wall: the old rule hid the 3D city here too)
        if st[0] == "wall" and st[1] and st[2] == 0:
            blank += 1
            if shots < 2: shots += 1; r.shot(f"endwall_blank_{i}")
        if i in (20, 50, 70): r.shot(f"endwall_{i}")
        r.wait(250)
    print(f"  {view}: samples {n}, blank wall samples {blank}; wall-phase samples with the drawing away after the film (blank under the old rule): {away}")
    check(blank == 0, f"{view}: after the find the wall is never blank", blank)
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

def case_toast(p, view):
    """the notice of the panel (a wrong place, then the find) stays inside the stage, wrapped, on a phone as on a Mac"""
    r = Room(p, view); r.open()
    r.js("window.__camera.setAngle(180)"); r.js("window.__camera.pick('house_d')"); r.wait(700)   # 'still blurred': a long line
    q = "(() => { const t = document.querySelector('#modal-camera-obscura .calm-toast.is-on'), s = document.getElementById('camera3d-stage').getBoundingClientRect(); if (!t) return null; const b = t.getBoundingClientRect(); return [Math.round(b.left - s.left), Math.round(s.right - b.right), Math.round(b.height), t.innerText.slice(0, 60)]; })()"
    a = r.js(q); r.shot("toast_blurred")
    r.js("window.__camera.setAngle(0)"); r.wait(300); r.js("window.__camera.pick('house_d')"); r.wait(900)
    b = r.js(q); r.shot("toast_found")
    print(f"  {view}: toast (left gap, right gap, height, text): blurred {a}; found {b}")
    check(all(x is None or (x[0] >= 0 and x[1] >= 0) for x in (a, b)), f"{view}: the notice stays inside the stage", (a, b))
    check(not r.errors, f"{view}: no JS errors", r.errors[:3]); r.close()

ALL = {"toast": case_toast, "endwall": case_endwall, "flick": case_flick, "fastcircle": case_fastcircle, "coast": case_coast, "lostup": case_hover_after_lost_up, "escape": case_escape_reopen, "howto": case_howto_mid,
       "twofingers": case_twofingers, "resize": case_resize, "keys": case_keys, "revisit": case_revisit, "reload": case_reload}
with sync_playwright() as p:
    for view in VIEWS:
        for name, fn in ALL.items():
            if "all" in CASES or name in CASES:
                print(f"== {name} ({view}) {TAG}")
                try: fn(p, view)
                except Exception as e: check(False, f"{name} {view}: probe crashed", repr(e)[:400])
print("FAILS:", len(fails), fails)
