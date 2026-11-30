# Station 21 · The Camera Obscura · signature gesture: TURN THE LENS

Files changed: `web/hub/js/stations/s21-camera-obscura.js`, `web/hub/css/stations/s21b-camera-3d.css`. Nothing else.

## What it is
A brass lens stands in the scene, in the middle of the floor under the picture (built from the JS into `.chasm3d-hud`:
`.camera3d-beam`, `.camera3d-lens`, `.camera3d-lens-tip`). She presses on it and circles it with the mouse or one finger.
- 1:1: the hand's angle about the centre of the lens is added to the picture's angle (relative, so she can grab anywhere).
- Soft detents at 0 (upright) and 180 (upside down, like the journal page): within 10 degrees the ring leans into the notch
  (`soften`), `SEAT` = 2.5 degrees is "seated" (the mark and the stud glow).
- Inertia: on release it keeps its speed (capped at 420 deg/s), friction 3.5/s; within 14 degrees of a notch a spring seats it.
- Light: a fan of rays from the glass to the four corners of the picture, wherever they stand; outside the picture always,
  across it only while the ring moves. The glass brightens as the picture comes true. The 3D lens in the shutter turns too.
- Sound: `StageFrame.sound('lens_slide')` when the picture comes sharp (fallback: the room's `cue('lens')`), a softer, lower
  one at the 180 notch (fallback `cue('tick')`); the room's 15-degree ticks as before.
- Reduced motion: no ghost, no coasting (a ring left within 14 degrees of a notch is seated at once). lowPower: no blur on the beam.

## Taught
Key `order_camera_gesture_seen` = `true` (set after 25 degrees of her own turning). Until then, on every opening after the
curtain: a finger of light takes the stud and carries it to the mark once, a dotted arrow stays, and a chip says "Turn the lens".

## What moved to make room (same two files)
- The play camera stands 8 % of the visible height lower (`shotFor('wall')`), so the picture hangs higher and the floor is free.
- In this room only: the calm panel's notice and the subtitle sit at `bottom: 46px` on wide screens; on a phone the subtitle
  runs the width of the stage.
- How to play, page 2: one new line, and the old paragraph reworded (the panel ring is now "the small ring in the panel").

## Hook (added, nothing removed)
`window.__camera.lens()` → `{ rect, shown, held, coasting, vel, seat, seen, teaching, ghost, slides }`.

## Probes (all with real pointer events)
- `probe_gesture.py [views] [port]`: mouse on 1440×900, touch (CDP) on 390×844. `S21_CALM=1` for reduced motion.
- `probe_states.py [port]`: ghost frames, film, How to play, reduced motion, wheel zoom, no WebGL, room won.
- `probe_fps.py [port]`: frame rate while turning, normal and lowPower.
- `smoke_gesture.py` (`test_camera_gesture`, 14 checks) and `run_smoke_gesture.py [port]` to prove it.
