"""One room of Tower I in the journey, from the Wire beat before it to the watch after it, starting from the state the previous leg saved.
python3 leg_room.py ROOM VIEW PORT     ROOM = s29 | s30 | s31 | s52
The Wire is answered with real clicks; the map card's button opens the room; the film is skipped with Escape and the How to play
is paged with its own buttons; the puzzle itself is solved with the room's debug hook (said in the log); the reward's
"Hermes is calling" button goes back to the Wire. The watches are skipped with the time seeds (order_peak_won_at_<node>)."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOM = sys.argv[1]; VIEW = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 9310
PREV = {"s29": "a2", "s30": "s29", "s31": "s30", "s52": "s31"}[ROOM]
NODE = {"s29": 49, "s30": 50, "s31": 51, "s52": 52}[ROOM]
WIRE_IN = {"s29": 71, "s30": 75, "s31": 79, "s52": 83}[ROOM]
CHOICE_IN = {"s29": 2, "s30": 0, "s31": 2, "s52": 0}[ROOM]
CHOICE_OUT = {"s29": 1, "s30": 0, "s31": 1, "s52": 2}[ROOM]
MODAL = {"s29": "modal-cold-dome", "s30": "modal-burnt-chart", "s31": "modal-alignment", "s52": "modal-fourth-door"}[ROOM]
HOOK = {"s29": "window.__colddome", "s30": "window.__burntchart", "s31": "window.__alignment", "s52": "window.__fourthdoor"}[ROOM]
J.H.serve(PORT, [])
res, check = J.results()
state = json.load(open(J.state_path(VIEW, PREV)))
vw, vh = J.VIEWS[VIEW]
if NODE > 49:   # the watch after the room before: over (time seed), so the journey goes on
    state["order_peak_won_at_%d" % (NODE - 1)] = str(int(time.time() * 1000 - 3.2 * J.HOUR))


def until(w, expr, secs=20):
    for _ in range(int(secs * 4)):
        if w.js(expr):
            return True
        w.wait(250)
    return False


def visible_click(w, sel, i=0):
    w.page.locator(sel).filter(visible=True).nth(i).click() if hasattr(w.page.locator(sel), "filter") else w.page.locator(sel + ":visible").nth(i).click()


def skip_film(w):
    """The film's own Skip button, as she would press it (Escape only if the button is gone)."""
    sel = "#%s .chasm3d-cine .cine-skip" % MODAL
    if w.js("(() => { const b = document.querySelector('%s'); return !!(b && b.offsetParent); })()" % sel):
        w.page.click(sel, no_wait_after=True, timeout=10000)
    w.wait(1200)


with sync_playwright() as p:
    w = J.walk(p, VIEW, ROOM, state, PORT)
    pg = w.page
    w.open(); w.js("window.__eclipseOrderOn = true")
    w.note("%s: the Wire before the room" % ROOM)
    w.wire(); w.wait(12000)
    print("step:", w.get("order_field_wire_step"), "bar:", w.js(J.BAR))
    # a chapter that ends here: its ceremony, by real clicks (as on Wire 68)
    if w.js("(() => { const b = document.getElementById('btn-wire-ceremony'); return !!(b && !b.hidden && b.offsetParent); })()"):
        w.shot("ceremony_bar"); pg.click("#btn-wire-ceremony", no_wait_after=True); w.wait(2500); w.shot("ceremony_1")
        for i in range(12):
            nxt = w.js("(() => { const b = [...document.querySelectorAll('.wire-ceremony button, .wc-overlay button, [class*=ceremony] button')].filter(b => b.offsetParent); return b.map(x => x.innerText.trim()); })()")
            print(" ceremony buttons:", nxt)
            if not nxt:
                break
            pg.click("text=" + nxt[-1], no_wait_after=True) if nxt[-1] else None
            w.wait(2000); w.shot("ceremony_%d" % (i + 2))
        w.wait(12000)
        print("after the ceremony: step", w.get("order_field_wire_step"), "bar:", w.js(J.BAR))
    print("choices:", w.js(J.VIS_CHOICES))
    w.shot("wire_%d" % WIRE_IN)
    if w.get("order_field_wire_step") != str(WIRE_IN) or not w.js(J.VIS_CHOICES):
        print("tail:", w.js(J.WIRE_TAIL % 3))
    check("the Wire stands at step %d with her replies" % WIRE_IN, w.get("order_field_wire_step") == str(WIRE_IN) and len(w.js(J.VIS_CHOICES)) == 3, w.get("order_field_wire_step"))
    # one optional ask, by a real click
    ASKS = "[...document.querySelectorAll('#view-field-wire .wire-ask-chip, #view-field-wire button')].filter(b => b.offsetParent && b.innerText.includes('💬'))"
    ask = w.js("(() => { const b = %s; return b.length ? b[b.length - 1].innerText : null; })()" % ASKS)
    if ask:
        w.js("(() => { const b = %s; b[b.length - 1].click(); })()" % ASKS); w.wait(7000)
        print("asked:", ask, "->", w.js(J.WIRE_TAIL % 1))
    J.answer(w, CHOICE_IN, "deck_in", 10000)
    print("after answer: step", w.get("order_field_wire_step"), "bar:", w.js(J.BAR))
    w.shot("wire_%d_answered" % WIRE_IN)
    bar = w.js(J.BAR) or {}
    check("the Wire then waits for the room (step %d)" % (WIRE_IN + 1), w.get("order_field_wire_step") == str(WIRE_IN + 1) and "Awaits" in (bar.get("title") or ""), bar)
    # to the map by the bar's own button
    pg.click("#btn-wire-to-map"); w.wait(4500)
    d = w.js(J.DOME); print("dome:", d); w.shot("map_before")
    if ROOM == "s29":
        check("the Cold Dome waits for its seal", d["rows"][0].endswith("Its seal is on the page") and d["btnOff"] == "true", d["rows"][0] + " / " + d["btn"])
        # the wrong rooms: the gore of S30 and a direct opener of S31
        pg.click(".td-gore[data-node='50']"); w.wait(700); print("toast 50:", w.js(J.TOAST))
        w.js("window.PEAK_OPENERS[51] && window.PEAK_OPENERS[51]()"); w.wait(1200)
        check("the order gate keeps S31 shut", MODAL not in w.js(J.OPEN_MODALS) and "modal-alignment" not in w.js(J.OPEN_MODALS), w.js(J.OPEN_MODALS))
        # she scans the seal printed on “The Cold Dome”
        pg.goto(w.base + "/index.html?seal=KKMKJGMV", wait_until="load"); w.wait(3500); w.recap(); w.js("window.__eclipseOrderOn = true")
        print("seal toast:", w.js(J.TOAST)); w.shot("seal_scanned")
        d = w.js(J.DOME); print("dome after seal:", d)
    else:
        nxt = NODE + 1
        if nxt <= 52:
            w.js("n => window.PEAK_OPENERS[n] && window.PEAK_OPENERS[n]()", nxt); w.wait(1200)
            check("the order gate keeps node %d shut" % nxt, all(m == "" for m in []) and not [m for m in w.js(J.OPEN_MODALS) if m != MODAL], w.js(J.OPEN_MODALS))
    d = w.js(J.DOME); print("card shown:", d["title"], "/", d["btn"], d["btnOff"])
    check("the map shows the card of this room, ready to enter", "ENTER" in d["btn"].upper() and d["btnOff"] != "true", d["title"] + " / " + d["btn"])
    if ROOM == "s29":
        pg.click("#insp-btn-primary", no_wait_after=True)        # the card's own button
    else:
        pg.click(".td-gore[data-node='%d'], .td-crown[data-node='%d']" % (NODE, NODE), no_wait_after=True)   # the gore of the dome (opens the room at once)
    w.wait(1500); w.shot("iris")
    w.wait(2500); w.shot("film")
    check("the room opens", MODAL in w.js(J.OPEN_MODALS), w.js(J.OPEN_MODALS))
    if w.js(HOOK + ".cine()"):
        skip_film(w)
    howto = w.js("(() => { const h = document.querySelector('#%s [id$=\"3d-howto\"]'); return h && !h.hidden ? h.innerText.slice(0, 300) : null; })()" % MODAL)
    print("how to:", (howto or "")[:200].replace("\n", " | "))
    w.shot("howto")
    for _ in range(8):
        b = w.js("(() => { const h = document.querySelector('#%s [id$=\"3d-howto\"]'); if (!h || h.hidden) return null; const b = [...h.querySelectorAll('button')].filter(x => x.offsetParent && /next|begin|start|play/i.test(x.innerText + x.id)); return b.length ? b[b.length - 1].id || b[b.length - 1].innerText : null; })()" % MODAL)
        if not b:
            break
        w.js("(() => { const h = document.querySelector('#%s [id$=\"3d-howto\"]'); const b = [...h.querySelectorAll('button')].filter(x => x.offsetParent && /next|begin|start|play/i.test(x.innerText + x.id)); b[b.length - 1].click(); })()" % MODAL); w.wait(300)
    w.wait(1500); w.shot("room")
    w.note("%s: solved with the room's debug hook %s" % (ROOM, HOOK))
    if ROOM == "s29":
        w.js(HOOK + ".setDome(0)"); until(w, HOOK + ".state().slitDone", 15); w.wait(2500)
        for a, b in (("I", "IV"), ("IV", "VII"), ("VII", "V"), ("V", "shelf")):
            w.js("([a, b]) => %s.aimAt(a, b)" % HOOK, [a, b]); w.wait(500)
        w.shot("solving")
        until(w, HOOK + ".state().done", 15)
    elif ROOM == "s30":
        for pid in [x["id"] for x in w.js(HOOK + ".pieces()")]:
            w.js("id => %s.lay(id)" % HOOK, pid); w.wait(400)
        w.shot("solving")
        until(w, HOOK + ".state().done", 15)
    elif ROOM == "s31":
        print("satchel:", w.js("window.getOwnedRelicIds ? window.getOwnedRelicIds() : null"))
        w.js(HOOK + ".hang(false)"); w.wait(1500); w.js(HOOK + ".still(true)"); w.wait(1500)
        w.js(HOOK + ".seatDial(false)"); w.wait(1500); w.js(HOOK + ".setRing(1, 354)"); w.wait(800)
        w.js(HOOK + ".setClock(1)")
        until(w, HOOK + ".state().hisHand", 10); w.js(HOOK + ".endHisMove()"); w.wait(2500)
        until(w, HOOK + ".state().pinOut", 10); w.wait(1500)
        w.js(HOOK + ".setRing(1, 354)"); w.wait(800)
        print("pin:", w.js(HOOK + ".pinTo('middle')")); w.wait(1500)
        w.shot("pin_set")
        # the bridge memory, played with the real mouse
        w.note("s31b: the bridge memory, played with the real mouse")
        if until(w, "!!(window.BridgeMemory && window.BridgeMemory.playing())", 12):
            S = "window.__bridgememory.state()"
            w.wait(4000); w.shot("bridge_fire")
            cx, cy = vw // 2, int(vh * 0.62)
            for _ in range(240):
                s = w.js(S)
                if s["stage"] in ("break", "throw", "fall", "lines") or not s["playing"]:
                    break
                if s["stage"] == "run":
                    ph = s["wave"]["phase"]
                    if ph == "warn" and s["holding"]:
                        pg.mouse.up()
                    elif ph != "warn" and not s["holding"]:
                        pg.mouse.move(cx, cy); pg.mouse.down()
                w.wait(150)
            w.shot("bridge_run")
            pg.mouse.up()
            until(w, S + ".stage === 'throw' && " + S + ".sub === 'aim'", 15); w.wait(600); w.shot("bridge_throw")
            for attempt in range(3):
                s = w.js(S)
                if s["stage"] != "throw":
                    break
                ax, ay = cx, int(vh * 0.48)
                pg.mouse.move(ax, ay); pg.mouse.down()
                for k in range(1, 11):
                    pg.mouse.move(ax - 40 * k / 10, ay + int(vh * 0.28) * k / 10); w.wait(30)
                w.wait(200); pg.mouse.up(); w.wait(3000)
            w.shot("bridge_after_throw")
            until(w, S + ".stage === 'lines'", 20); w.wait(2500); w.shot("bridge_lines")
            for _ in range(12):
                if not w.js("window.BridgeMemory.playing()"):
                    break
                pg.mouse.click(cx, int(vh * 0.55)); w.wait(2500)
            print("bridge memory:", w.js("localStorage.getItem('order_bridge_memory')"), "alignment memory:", w.get("order_alignment_memory"))
        else:
            print("no BridgeMemory playing; stand-in?", w.js("!!document.querySelector('.alignment-memory.is-on')"))
            if until(w, "!!document.querySelector('.alignment-memory-back')", 8):
                pg.click(".alignment-memory-back", force=True)
        w.wait(1500); w.shot("after_memory")
        until(w, HOOK + ".state().discs", 10)
        for _ in range(60):
            if w.js(HOOK + ".state().lastDone"):
                break
            w.js(HOOK + ".endHisMove()"); w.wait(250)
        w.js(HOOK + ".setRing(2, 41)"); w.wait(800); w.js(HOOK + ".setRing(1, 354)"); w.wait(2500)
        if w.js(HOOK + ".cine()"):
            w.shot("lines_film"); skip_film(w)
        until(w, HOOK + ".state().phase === 'lift'", 10)
        w.js(HOOK + ".lift(1)"); until(w, HOOK + ".state().done", 10)
        print("s31 state:", str(w.js(HOOK + ".state()"))[:300])
    elif ROOM == "s52":
        pg.focus("#fourthdoor3d-stage"); w.wait(2600)
        kb = pg.keyboard
        for _ in range(3): kb.down(" "); w.wait(90); kb.up(" "); w.wait(190)
        w.wait(380); kb.down(" "); w.wait(560); kb.up(" "); w.wait(260); kb.down(" "); w.wait(560); kb.up(" ")
        w.wait(3400); print("called:", w.js(HOOK + ".state()")["called"]); w.shot("called")
        for i in range(6):
            kb.press(str(i + 1)); g = w.js(HOOK + ".gap()")[i]
            for _ in range(abs(g)): kb.press("ArrowUp" if g > 0 else "ArrowDown"); w.wait(20)
        w.wait(3000)
        if w.js(HOOK + ".cine()"):
            w.shot("door_film"); skip_film(w)
        w.shot("vault")
        print("vault state:", w.js(HOOK + ".state()"))
    check("the room is won", w.js(HOOK + ".state().done"), w.js(HOOK + ".state()"))
    if ROOM != "s52":
        w.wait(3000)
        if w.js(HOOK + ".cine()"):
            w.shot("closing_film"); skip_film(w)
        until(w, HOOK + ".rewardOpen()", 12); w.wait(5000)
        w.shot("reward")
        rw = w.js("(() => { const r = document.querySelector('#%s .chasm3d-reward'); return r ? r.innerText.replace(/\\s+/g, ' ') : ''; })()" % MODAL)
        print("reward:", rw[:700])
        imgs = w.js("[...document.querySelectorAll('#%s .chasm3d-reward img')].map(i => [i.getAttribute('src'), i.naturalWidth])" % MODAL)
        print("reward images:", imgs)
        print("satchel:", w.js("window.getOwnedRelicIds ? window.getOwnedRelicIds() : null"))
        # the satchel button of the game window
        sb = w.js("(() => { const b = document.querySelector('#%s .gf-satchel'); return b ? !!b.offsetParent : null; })()" % MODAL)
        print("satchel button in the game window:", sb)
        print("room still open before the reward button:", MODAL in w.js(J.OPEN_MODALS)); pg.click("#%s .chasm3d-reward-wire" % MODAL, no_wait_after=True, timeout=30000); w.wait(2500)
        for _ in range(4):   # the card of each relic won: "Add to inventory"
            add = w.js("(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && /add to inventory/i.test(b.innerText)); if (!b.length) return null; const t = (b[0].closest('[class*=overlay], [class*=modal], [role=dialog]') || document.body).innerText.replace(/\\s+/g, ' ').slice(0, 300); b[0].click(); return t; })()")
            if not add:
                break
            print("artifact card:", add); w.shot("artifact_card"); w.wait(2500)
        w.wait(10000)
        print("view after the reward:", w.js("document.body.getAttribute('data-active-view')"))
    else:
        # the Vault: the book, the letter, the envelope, the sky, the glass, the transmission, the thanks
        if w.js("!!document.getElementById('btn-fourthdoor-clasp') && !!document.getElementById('btn-fourthdoor-clasp').offsetParent"):
            pg.click("#btn-fourthdoor-clasp"); w.wait(1200); w.shot("clasp_tray")
            if w.js("window.RelicUse && window.RelicUse.isOpen()"):
                items = w.js("[...document.querySelectorAll('#relic-tray .rt-item')].map(i => i.dataset.relic)"); print("tray:", items)
                tok = [x for x in items if x in ("red_cord", "servant_coin", "statue_seal")]
                if tok:
                    pg.click("#relic-tray .rt-item[data-relic='%s']" % tok[0]); w.wait(2500)
                else:
                    pg.click(".relic-tray .rt-cancel"); w.wait(900)
            print("clasp:", w.get("order_vault_clasp"))
        for bid in ("btn-fourthdoor-sign",):
            if w.js("!!document.getElementById('%s') && !!document.getElementById('%s').offsetParent" % (bid, bid)):
                pg.click("#" + bid); w.wait(700); w.shot("sign_pad")
                if w.js("!!document.querySelector('.fdp-type')"):
                    pg.click(".fdp-type"); w.wait(200)
                pg.click(".fdp-ok"); w.wait(6500); w.shot("signed_sky")
                pg.keyboard.press("Escape"); w.wait(600)
        for bid in ("letter", "envelope", "sky", "glass", "transmission"):
            sel = "#btn-fourthdoor-" + bid
            if not w.js("!!document.querySelector('%s') && !!document.querySelector('%s').offsetParent" % (sel, sel)):
                sel = "#btn-fourthdoor-m-" + bid
            if w.js("!!document.querySelector('%s') && !!document.querySelector('%s').offsetParent" % (sel, sel)):
                pg.click(sel); w.wait(1500); w.shot("vault_" + bid)
                print(bid, ":", w.js("(document.querySelector('.fourthdoor-card') || {innerText: ''}).innerText.replace(/\\s+/g, ' ')")[:900])
                if bid != "transmission":
                    pg.keyboard.press("Escape"); w.wait(600)
            else:
                print("no button for", bid)
        if w.js("!!document.querySelector('.fdc-thanks')"):
            pg.click(".fdc-thanks"); w.wait(2500)
        w.shot("the_end")
        print("end:", w.js("(document.querySelector('.fourthdoor-end') || {innerText: ''}).innerText.replace(/\\s+/g, ' ')")[:800])
        print("finished_at:", w.get("order_game_finished_at"))
        if w.js("!!document.querySelector('.fde-leave')"):
            pg.click(".fde-leave"); w.wait(1500)
        w.shot("after_leave")
        if MODAL in w.js(J.OPEN_MODALS):
            pg.keyboard.press("Escape"); w.wait(1500)
        w.wire(); w.wait(12000)
    w.note("%s: the Wire after the room" % ROOM)
    print("step after room:", w.get("order_field_wire_step"), "view:", w.js("document.body.getAttribute('data-active-view')"))
    w.shot("wire_%d" % (WIRE_IN + 2))
    print("tail:", w.js(J.WIRE_TAIL % 6))
    print("choices:", w.js(J.VIS_CHOICES))
    if w.js(J.VIS_CHOICES):
        J.answer(w, CHOICE_OUT, "deck_out", 14000)
    w.shot("wire_%d" % (WIRE_IN + 3))
    print("step:", w.get("order_field_wire_step"), "bar:", w.js(J.BAR))
    print("tail:", w.js(J.WIRE_TAIL % 4))
    # the map after the room
    if w.js("!!document.getElementById('btn-wire-to-map') && !!document.getElementById('btn-wire-to-map').offsetParent"):
        pg.click("#btn-wire-to-map"); w.wait(4500)
        d = w.js(J.DOME); print("dome after:", d); w.shot("map_after")
        if NODE < 52:
            pg.click(".td-gore[data-node='%d'], .td-crown[data-node='%d']" % (NODE + 1, NODE + 1)); w.wait(900)
            print("next card:", w.js(J.DOME)["btn"], "| toast:", w.js(J.TOAST),
                  "| lore:", w.js("(document.getElementById('insp-lore') || document.querySelector('.inspector-lore') || {}).innerText || ''")[:300])
            w.shot("map_next_card")
    w.save_state(J.state_path(VIEW, ROOM))
    w.flush()
    errs = [e for e in w.errors]
    print("errors:", errs)
    print("RESULT:", "ALL PASS" if all(ok for _, ok in res) else "FAILS: " + "; ".join(n for n, ok in res if not ok))
    w.close()
