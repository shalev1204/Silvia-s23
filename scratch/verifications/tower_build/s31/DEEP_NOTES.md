# S31 · The Alignment · deep pass notes (4 Dec)

Played with `deep_look.py before` (first visit, real pointer, Mac 1440x900 and phone 390x844). Pictures: `…/scratchpad/tower/deep_s31/before/`.

## Step 1 · what is flat today
- **Time to the first touch that counts: 23.8 s (Mac), 25.0 s (phone).** The film runs 20.9 s (three shots of 6–6.5 s, a
  full sentence on each), then How to play opens by itself: 4 pages, 184 words. Skip exists from the start.
- **Words on screen while playing:** scene overlays 17–48 words, panel 92–125 words. Up to five boxes on the scene at once:
  the toast (top left), the subtitle (bottom), the status chip, the read-out, the ghost hand's label, plus the radio chip.
  The panel repeats the three printed lines as three tall rows under a four-line instruction.
- **Text that a picture could say:** "The plumb-bob hangs over the middle of the rings, and swings" (it is on screen) ·
  "The numbers on the frame stop drifting. The middle ring has an empty seat…" (the seat glows) · "His hand has moved the
  middle ring off its mark. You can set it again: nothing is lost" · "The iron pin is through the middle ring. He will not
  touch it. You can pull the pin out and move it" · the lens: two sentences of warning, nothing on the scene.
- **Actions with a thin answer:** the bob crossing the centre has a light and no sound (no rhythm to feel); a ring nearing
  its bearing gives nothing until the exact degree; the pin goes in with a click and no weight on the scene; the lift has
  one sound at the press and then silence; his sand-glass is a small object and a chip: the last seconds are not felt.
- **His hand does not telegraph:** it reaches in 0.7 s. `him.nod` exists in the frame and is never set.
- **Known overlap (Mac):** the ghost label «Press a ring · turn it round» sits on the subtitle.
- **Flat next to the photographs:** the reward draws the Astrolabe on a canvas while `item_astrolabe.png` exists; the
  Joined Discs are granted and never shown; bob, dial, pin and disc arrive as sentences, not as objects.
- **The moment:** the three lines meeting. Today: a dispatch at once ("All three. At one moment…"), the film starts with
  the bed still playing, and each of its four shots carries a full sentence. No silence, no swell.
- Not mine, seen: on the terrace the radio chip says S29's line "A miss. Light is patient, Silvia…" and, during the lift,
  "No rush. I am counting the rivets of my own dome…" (game-radio.js).

## Step 2 · plan
1. Film 20.9 s → ~11 s, lines ≤ 9 words; no How to play by itself (ghost hands teach: the hook, the bob, a ring).
2. One task line on the panel (≤ 14 words); the three printed lines stay under Notes; rows become three small picks
   with the object's photograph. Dispatch lines ≤ 90 characters. Feedback toasts ≤ 10 words or dropped.
3. Feel: a tick each time the bob crosses the centre; pitch and light rise in the last 6° before a bearing; a magnet of 2°
   when a ring is let go; the pin lands with sparks and a jolt; the lift hums and brightens; the sand-glass ticks and the
   stage frosts over in its last 5 s; his glove lifts and hovers before it reaches; he nods when a ring is held against him.
4. Lens: a glint on the named ring and the glove over it; six words instead of two sentences.
5. The mark: last ring true → the music steps out, one second of nothing, his hands lift, the beams run out one by one
   with three notes, the music comes back. Words around it: two short lines and Aurelia's printed one.
6. Photographs: object cards on the scene (bob, dial, pin, twin disc, lens), the Astrolabe and the Joined Discs in the
   reward, frost_glass.webp as the frost of the stage and as the «frosted window» of the reward's drawing.

## Built (5 Dec) · what to know before touching the room again
- New key `order_alignment_held` (rings held against his hand; read by the reward). No other key changed.
- `lensWarn()` now runs for everyone: his glove chooses its ring TELE = 2.6 s before a move (LENS_TELE = 5 s with the lens, plus
  the glint and Hermes's line). `hisMove()` reads that choice; if she is holding that very ring he draws back (`blocked()`),
  the sand starts again, and the pin is still offered. The last move of all is never announced and cannot be stopped, only delayed.
- How to play no longer opens by itself (`finishOpen`); `order_alignment_howto` is still written on the first visit.
- Hook additions: `state().next / tele / heldAgainst / ghost / mark / cold / near`.
- Probes: `probe.py` (port 8981, plays the stand-in memory), `lens_probe.py` (8935), `deep_probe.py` (8982), `deep_look.py`
  (8980, words and pictures per phase), `deep_reward_look.py` (8983), `deep_memory_look.py` (8984, the real bridge memory by mouse).
  Run them one at a time: a loaded machine makes the timing checks (the bob, the half lift, the 25 s of sand) miss.
