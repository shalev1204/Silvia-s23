"""Journey audit of Tower I (4-12-2026): shared pieces for the legs. Silvia's road from Wire 68 (the mirror whole) to the end,
played in order with real clicks where possible. Each leg starts from the state the previous leg saved.
    python3 journey.py LEG VIEW   (VIEW = mac | phone)"""
import json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402

SHOTS = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/journey_tower"
VIEWS = {"mac": (1440, 900), "phone": (390, 844)}
HOUR = 3600 * 1000


def start_state():
    st = H.peak_state()
    for k in ("order_peaks_march_bypassed", "order_sheet_seal_49"):
        st.pop(k, None)
    st["order_active_map_path"] = "stage"
    return st


def state_path(view, leg):
    return os.path.join(SHOTS, view, "state_after_%s.json" % leg)


def walk(p, view, leg, state, port):
    vw, vh = VIEWS[view]
    out = os.path.join(SHOTS, view, leg)
    w = H.walk(p, out, state, port, vw, vh)
    if view == "phone":
        pass
    return w


def results():
    res = []

    def check(name, ok, info=""):
        res.append((name, ok))
        print(("PASS " if ok else "FAIL ") + name + ("  " + str(info)[:400] if info not in ("", None) else ""))
        return ok
    return res, check


VIS_CHOICES = "[...document.querySelectorAll('#wire-choices-grid button')].filter(b => b.offsetParent && !b.disabled).map(b => b.innerText.replace(/\\s+/g, ' ').trim())"
OPEN_MODALS = "(() => [...document.querySelectorAll('.chasm-modal-backdrop')].filter(m => getComputedStyle(m).display !== 'none').map(m => m.id))()"
WIRE_TAIL = "(() => [...document.querySelectorAll('#view-field-wire .chat-bubble-wrap')].slice(-%d).map(b => b.innerText.replace(/\\s+/g, ' ').trim()))()"
BAR = "(() => { const b = document.getElementById('wire-completed-bar') || document.querySelector('.messenger-waypoint'); if (!b || getComputedStyle(b).display === 'none') return null; return { title: (b.querySelector('.messenger-waypoint-title') || {}).innerText, desc: (b.querySelector('.messenger-waypoint-desc') || {}).innerText }; })()"
DOME = ("(() => ({ path: document.documentElement.dataset.mapPath, rows: [...document.querySelectorAll('.td-row')].map(r => r.innerText.replace(/\\n+/g, ' | ')),"
        " title: (document.getElementById('insp-title') || {}).innerText || '', btn: (document.getElementById('insp-btn-primary') || {}).innerText || '',"
        " btnOff: (document.getElementById('insp-btn-primary') || { getAttribute() { return null; } }).getAttribute('aria-disabled'), count: (document.getElementById('path-count-peaks') || {}).innerText || '',"
        " gores: [...document.querySelectorAll('.td-gore')].map(g => g.getAttribute('class').replace('td-gore ', '')), crown: (document.querySelector('.td-crown') || { getAttribute() { return ''; } }).getAttribute('class') }))()")
TOAST = "(document.querySelector('.desert-toast-banner.show') || {}).textContent || ''"


def answer(w, i, shot=None, ms=9000):
    """Her reply i by a real tap, the way she would on a phone: back to the end of the conversation first (the deck folds
    while she reads back), then the reply."""
    pg = w.page
    w.js("(() => { const s = document.getElementById('wire-messages-stream'); if (s) s.scrollTop = s.scrollHeight; })()"); w.wait(1500)
    go = w.js("(() => { const b = document.querySelector('.wfb-go'); return b && b.offsetParent ? b.innerText : null; })()")
    if go:
        pg.click(".wfb-go", no_wait_after=True); w.wait(1500)
    if shot:
        w.shot(shot)
    pg.locator("#wire-choices-grid button:visible").nth(i).click(no_wait_after=True, timeout=120000); w.wait(ms)
