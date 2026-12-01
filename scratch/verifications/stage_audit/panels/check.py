"""After the fix: S20 (gate shut, then glass), S21 and S22 panels, with their heads, the 📖 page button and the caption above the pane."""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8936; SP = sys.argv[1]; VW = int(sys.argv[2]) if len(sys.argv) > 2 else 1440; VH = int(sys.argv[3]) if len(sys.argv) > 3 else 900
H.serve(PORT, [])
extra = {"order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_camera_howto": "seen", "order_camera_cine_intro": "seen",
         "order_gallery_howto": "seen", "order_gallery_cine_intro": "seen", "order_masks_gate_awake": "", "order_masks_carved": "", "order_masks_gate_completed": "",
         "order_stage_pause_skipped_41": "true", "order_stage_pause_skipped_42": "true", "order_whispering_gallery_focus": "", "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_camera_changes": "", "order_camera_found": ""}
INFO = """() => { const m = [...document.querySelectorAll('.chasm-modal-backdrop')].find((x) => getComputedStyle(x).display !== 'none'); if (!m) return null;
  const v = (n) => n && n.offsetParent !== null;
  const head = [...m.querySelectorAll('.calm-now .calm-head')].filter(v).map((h) => h.innerText.replace(/\\s+/g, ' '));
  const book = m.querySelector('.calm-bubble .calm-book'); const notesPill = m.querySelector('.calm-notes .station-page-pill');
  const cap = m.querySelector('.masks3d-glass-cap'), hmb = m.querySelector('.masks-hm-lens');
  let hit = null; if (v(cap) && hmb) { const a = cap.getBoundingClientRect(), b = m.querySelector('.masks-hm').getBoundingClientRect(); hit = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  return { id: m.id, head, book: !!book && v(book), bookLabel: book && book.getAttribute('aria-label'), notesPill: !!notesPill, capOverMirror: hit, count: (document.getElementById('masks-draw-count') || {}).innerText }; }"""
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra=extra), PORT, VW, VH, fast=True)
    w.open()
    w.js("window.STAGE_OPENERS[40]()"); w.wait(5000); w.shot("s20_gate"); print("S20 gate", w.page.evaluate(INFO))
    w.page.fill("#masks-key-input", "silver"); w.page.click("#btn-masks-speak"); w.wait(9000); w.shot("s20_glass"); print("S20 glass", w.page.evaluate(INFO))
    w.js("localStorage.setItem('order_masks_gate_completed','true')"); w.page.reload(); w.wait(3000)
    w.js("window.STAGE_OPENERS[41]()"); w.wait(5000); w.shot("s21"); print("S21", w.page.evaluate(INFO))
    w.js("localStorage.setItem('order_camera_obscura_completed','true')"); w.page.reload(); w.wait(3000)
    w.js("window.STAGE_OPENERS[42]()"); w.wait(5000); w.shot("s22"); print("S22", w.page.evaluate(INFO))
    w.js("localStorage.setItem('order_whispering_gallery_focus','true')"); w.page.reload(); w.wait(3000)
    w.js("window.STAGE_OPENERS[42]()"); w.wait(5000); w.shot("s22_bells"); print("S22 bells", w.page.evaluate(INFO))
    print("ERRORS", w.errors[:6]); w.close()
