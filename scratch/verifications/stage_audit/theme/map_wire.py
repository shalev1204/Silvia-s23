"""The Velvet Stage map, its tower tab, a node card and the Field Wire inside Tower III, as Silvia would see them.
usage: map_wire.py <outdir> [vw vh] [wire_step]"""
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8939; SP = sys.argv[1]; VW = int(sys.argv[2]) if len(sys.argv) > 2 else 1440; VH = int(sys.argv[3]) if len(sys.argv) > 3 else 900
STEP = sys.argv[4] if len(sys.argv) > 4 else "48"
H.serve(PORT, [])
extra = {"order_field_wire_step": STEP, "order_stage_curtain_seen": "true"}
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state("s23", extra=extra), PORT, VW, VH, fast=True)
    w.open(); w.wait(1500)
    w.js("window.switchMapPath && window.switchMapPath('stage', true)"); w.wait(1500)
    w.js("(c => c && c.remove())(document.querySelector('#stage-map-canvas-wrap > .stage-curtain'))")
    print("map path:", w.js("document.documentElement.dataset.mapPath"))
    w.shot("map_top")
    w.js("(e => e && e.scrollIntoView({block:'start'}))(document.getElementById('stage-map-canvas-wrap'))"); w.wait(600); w.shot("map_mirror")
    w.js("(e => e && e.scrollIntoView({block:'center'}))(document.querySelector('.stage-mirror-programme'))"); w.wait(400); w.shot("map_programme")
    w.js("(b => b && b.click())([...document.querySelectorAll('.stage-mirror-tabs button')].pop())"); w.wait(800); w.shot("map_tower")
    w.js("(b => b && b.click())([...document.querySelectorAll('.stage-mirror-tabs button')][0])"); w.wait(400)
    w.js("(e => e && e.scrollIntoView({block:'center'}))(document.querySelector('.star-inspector-panel'))"); w.wait(400); w.shot("node_card")
    w.js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); w.wait(2500)
    print("wire:", w.js("(w => w && {cls: w.className, mood: w.dataset.mood})(document.querySelector('.messenger-app-window'))"))
    w.shot("wire")
    w.js("(b => b && b.scrollTo(0, b.scrollHeight))(document.querySelector('.messenger-chat-body'))"); w.wait(500); w.shot("wire_low")
    print("errors:", [e for e in w.errors if 'favicon' not in e][:8])
    w.close()
