"""S25 audit probe (03-12-2026): the two films of the Shadow Theatre, each shot photographed at its start, middle and end, so
it can be checked that every shot shows what its subtitle says. The opening film on a fresh room; the closing film from the
word (the three scenes already played). Args: OUT [VIEW mac|phone] [PORT 8861]."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; VIEW = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8861
H.serve(PORT, [])
vw, vh = {"mac": (1440, 900), "phone": (390, 844)}[VIEW]
OPEN = [5.5, 5.5, 5.5]; CLOSE = [5.0, 5.0, 4.6, 5.2]
with sync_playwright() as p:
    for film in ("open", "close"):
        extra = {"order_sheet_seal_45": "true", "order_radio_quiet": "true"}
        if film == "close":
            extra.update({"order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_set": "true", "order_shadow_theatre_scenes": "3",
                          "order_shadow_theatre_stage": '{"lamps":[{"h":1,"lit":false},{"h":3,"lit":true},{"h":5,"lit":false}],"moon":{"n":9,"up":true,"lv":0},"tower":{"n":11,"up":true},"mask":{"n":14,"up":true}}'})
        w = H.stage_walk(p, os.path.join(OUT, VIEW, film), H.stage_state("s23", "s24", extra=extra), PORT, vw, vh)
        w.open(); js = w.js
        stage = w.page.locator("#shadow3d-stage")
        js("window.STAGE_OPENERS[45]()")
        if film == "close":
            w.wait(2000); js("window.__shadow.speak('ALWAYS')"); w.wait(400)
            for _ in range(40):
                if js("window.__shadow.cine()"): break
                w.wait(50)
        durs = OPEN if film == "open" else CLOSE
        t0 = time.time()
        marks = []
        acc = 0
        for i, d in enumerate(durs):
            for f, tag in ((0.12, "a"), (0.5, "b"), (0.92, "c")):
                marks.append((acc + d * f, f"{film}_{i + 1}{tag}"))
            acc += d
        for at, name in marks:
            dt = at - (time.time() - t0)
            if dt > 0: w.wait(int(dt * 1000))
            stage.screenshot(path=os.path.join(w.out, name + ".png"))
            print(name, round(time.time() - t0, 2), js("(document.getElementById('shadow3d-subtitle') || {}).textContent || ''")[:70])
        print(film, "errors", [e for e in w.errors if "favicon" not in e][:5])
        w.close()
