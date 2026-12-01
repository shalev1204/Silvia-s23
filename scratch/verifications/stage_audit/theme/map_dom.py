"""Lists the visible pieces of the Velvet Stage map (view-trail), or of the Field Wire with a third argument "wire", with their font, colour and background.
usage: map_dom.py <outdir> [wire]"""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8940; SP = sys.argv[1]
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state("s23", extra={"order_field_wire_step": "48"}), PORT, 1440, 900, fast=True)
    w.open(); w.wait(1500)
    w.js("window.switchMapPath && window.switchMapPath('stage', true)"); w.wait(1500)
    w.js("(c => c && c.remove())(document.querySelector('#stage-map-canvas-wrap > .stage-curtain'))")
    WIRE = len(sys.argv) > 2 and sys.argv[2] == 'wire'
    if WIRE: w.js("document.querySelector('[data-view=view-field-wire]').click()"); w.wait(2500)
    rows = w.js("""(() => { const out = {}; const root = document.querySelector(%s) || document.body;
      for (const e of root.querySelectorAll('*')) { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
        if (e.closest('.chasm3d-modal, .modal-overlay, [id^=modal-], svg')) continue;
        const cs = getComputedStyle(e); const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        const bg = cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 70) : (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : '');
        const bd = cs.borderTopWidth !== '0px' ? cs.borderTopColor : '';
        if (!own && !bg && !bd) continue;
        const key = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).join('.') : '');
        if (out[key]) continue;
        out[key] = [own ? cs.fontFamily.split(',')[0] : '', own ? cs.color : '', bg, bd, own ? e.textContent.trim().slice(0, 30) : ''].join(' | '); }
      return out; })()""" % ("'#view-field-wire'" if WIRE else "'.game-hub-container'"))
    for k, v in rows.items(): print(k[:110], '::', v)
    w.close()
