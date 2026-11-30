# The bridge memory (s31b): integration notes for the lead

Not a station: a scene that Station 31 calls in the middle of its game. No node, no flag of its own but `order_bridge_memory = 'seen'`,
no modal, no reward, no relic, no glyph, no hints. Port 8932 · hook `window.__bridgememory`.

Files: `web/hub/js/stations/s31b-bridge-memory.js`, `web/hub/css/stations/s31b-bridge-memory.css`, and in this folder `manifest.json`,
`modal.html` (empty on purpose), `probe.py` (`mac | keys | phone | reduced | flat`), `smoke_section.py` (`test_bridge_memory`),
`run_smoke_section.py`, `look.py` (stills of each beat pinned through the hook; delete at will).

## 1. index.html

- **CSS**, at the end of `<head>`: `<link rel="stylesheet" href="./hub/css/stations/s31b-bridge-memory.css">`
- **Script**, before the Station 31 script (it only needs THREE, `EclipsePaint`, `EclipseScenery`, `EclipseFX`, which are resolved at
  `play()`, not at load): `<script src="./hub/js/stations/s31b-bridge-memory.js"></script>`
- **No markup.** `play()` appends `<div id="bridge-memory" class="bm-root" role="dialog" aria-modal="true">` to `document.body`
  (z-index 1000200, above `.previously-overlay`) and removes it when it ends.
- **Offline list:** the two files above. The scene asks the server for nothing else (no picture, no font of its own).

## 2. The contract (what Station 31 calls)

```js
window.BridgeMemory.play({ onDone: function (r) { /* r = { throws: <number>, skipped: <boolean> } */ }, from: 's31' })   // → true, or false if it already plays
window.BridgeMemory.playing()   // true while the overlay is up
window.BridgeMemory.seen()      // localStorage.order_bridge_memory === 'seen'
window.BridgeMemory.reset()     // forgets it (and takes a playing scene away at once, without calling onDone): for the tester
```
- `onDone` is called once, after the overlay, its listeners, its frame loop, its WebGL context (`renderer.dispose()` +
  `forceContextLoss()`) and its loop sound are gone. `throws` counts every throw (short ones too; 1 with the plates' button; 0 when
  skipped). `order_bridge_memory = 'seen'` is written just before.
- **The caller pauses its own room** (its frame loop and its clock: the masked man must not move a ring during the memory). The scene
  hushes the Hub's music itself (`EclipseAmbience.hush(true)`, restored at the end if it was the one to hush it) and respects the mute.
- While it plays, every key is swallowed in the capture phase on `window` (nothing underneath hears Escape, Space or the arrows), the
  focus is kept inside the overlay and given back to whatever had it. Escape does nothing on a first visit; on a later one it skips,
  like the «Skip» button (top right, shown only when `seen()` was already true at `play()`).
- It opens by itself over any page state: the first half second is the room going to white (so call it at the peak of your tremor),
  and it ends with the white clearing back to the room over 1.4 s.
- Modes: `live` (3D); `still` (reduced motion: four plates rendered from the same 3D scene, no loop, no shake, no slow motion);
  `flat` (no WebGL, or the engine missing: the four plates painted on a 2D canvas).

## 3. How it plays (about 60 s at an easy pace; one 1024 shadow map, off on low-power devices; frame rate not measured)

Noon, autumn 1971: a red sandstorm and an earthquake at once. Red-brown dusty sky, hard warm light, pale sandstone. The Southern Bridge
is dressed stone, two rows of round arches one above the other like an aqueduct (five bays of 8 m, 40 m long, the deck 32 m above
the dry riverbed), stone paving between two low parapets. The observatory stands on its crag at her end; smoke and a little fire come
out of its high turret only (the dome is not ablaze). Hermes waits on the far pier of the middle arch, 23.6 m out.

| Beat | Time | What |
|---|---|---|
| The fire | 0–5.1 s | White, then a wide shot from inside the gorge: the two rows of arches, the dune in the riverbed, the observatory on its crag with the high turret smoking, two small figures on the deck. «Autumn 1971.» from 1.7 to 4.5 s. A blink, and the camera is behind her on the bridge: the case on her back, the disc held to her chest, Hermes ahead with his arms out |
| The run | ≈ 15 s | Hold anywhere (or Space / ↑). 1.8 m/s, her feet on the paving. Tremors at 17 %, 29 % and 41 % of the bridge: 1.5 s of warning (rumble, dust out of the joints of the arches, Hermes bracing, the edges of the picture shake from its first moment), 1.8 s of shaking, 0.9 s easing. Let go: she steadies herself with a hand on the stone parapet. Run into it: one stumble, 1.1 m lost, 1.3 s down; never twice in a tremor |
| The break | 2.4 s | At 21.4 m, three strides from him: the keystone of the middle arch breaks (flash, jolt, dust and grit); the stones of the middle bay sink under her and a gap opens at the far pier; time falls to 4 %; the camera goes from her shoulder to her eyes; the case is in her right hand, the disc in her left arm; he stands on the edge above her, both arms out; one high note |
| The throw | hers | Drag back and let go (pull = 30 % of the short side of the screen for full power; dragging left throws right), or hold Space (1.2 s to full) and let go. An arc of light shows the flight: pale and short when it will not reach, gold to his arms (and a glow on him) when it will. Needs power ≥ 0.5; each short throw lowers it (0.4, 0.3, 0.12). Short: 1.5 s of flight (it drops into the gorge), then 2 s of «steadying» (the picture blurs and breathes, the case comes back along its own path) |
| The fall | 7.3 s | Caught (thud, a puff of dust at his chest). At 0.55 s he throws himself down at the edge, an arm over it; at 0.9 s the middle span goes, block by block (voussoirs, spandrels, paving and parapet each fall at their own pace); at 1.15 s his hand brushes her coat (a short whoosh). The camera sinks and tilts up 64°, drifting out from the bridge: the far pier and its next arch from below, the red sky with the sun a pale coin, his small figure at the edge. Her loose maps (eight sheets) leave her coat and whirl up in the dust from 1.0 s. Her hand with the case and then the disc sink out of frame (no body is ever shown). «Aurelia!» written small above him from 2.9 to 6.2 s. From 4.3 s the sand of the riverbed rises over everything (a warm dust layer, the dune: never a hurt), white from 4.9 s |
| The lines | ≤ 4 × 7.6 s | White to a pale sand ground (3 s), then four lines, one at a time; each fades in (1.6 s), stays until a press (pointer, Space, Enter) or 6 s (a hairline under it runs out), fades (0.9 s) |
| Back | 1.4 s | The pale ground clears to the room |

Ghost hands (shown when she has not yet done the thing; on a first visit after 0.9 s, on a later one after 3.5 s): «Hold to run · or hold
Space», «Let go» (only on the first tremor of a first visit, and only if she is still running into it), «Draw back, then let go · or hold
Space, then let go» (the sub-line only on devices with a pointer that hovers).

The four plates (reduced motion, rendered from the 3D scene; without WebGL, painted in 2D): 1 the gorge, the two rows of arches and the
smoking turret, with the date · 2 along the deck between the parapets, her from behind with a hand on the parapet, the case on her back,
Hermes ahead · 3 the broken edge with Hermes on it, arms out, the gap and the falling blocks, her hands with the case and the disc
(«Throw the case») · 4 looking up as she falls: the far arches against the red sky, Hermes at the edge, falling stones and sheets, dust.

## 4. Sound

Every cue goes through `TowerFrame.sound(name, opts) || <synth>` and is logged in `__bridgememory.state().heard`.

| Name asked of TowerFrame | When | Synth behind it (EclipseAmbience.sfx) | What is seen at the same instant |
|---|---|---|---|
| `bridge_run_loop` (`loop: true`, started when she runs, `.stop()` when she stops): running feet on stone, blown sand | the run | `steleKnock` on every footfall | her legs, the case swinging on her back, sand streaming across the deck |
| `tremor` | start of each warning | `stone` 3.6 s + `groan` 2.4 s | dust from the joints of the arches, the picture's edges shaking, Hermes bracing, her hand going to the parapet |
| `stone_break` | the keystone breaks; again, lower (`rate 0.7`), when the span goes | `crack` + `stone` 1.6 s + `thud`; `groan` + `whoosh` | flash, jolt, dust and grit; the middle bay falling block by block |
| `case_throw` | each throw | `whoosh` | the case in flight with a small light on it |
| `case_caught` | the catch | `thud` + `bell` 1318 Hz | a puff of dust at his chest, the case in his arms |
| `shout`, `high_note`, `name_call` | his shout the wind takes (4.6 s) · the frozen instant · the name | `echo` 330 Hz · `bell` 2093 Hz, 7 s · `echo` 392 Hz | his arm waving · time stopped · «Aurelia!» |

`rope_snap` is no longer asked for. `shout`, `high_note` and `name_call` are **not in `TowerFrame.SOUNDS`**, so today they always fall to
the synth. If Antigravity records them, add the three names to that list (see §7). A stumble plays `thud` + a small `crack`; his hand on
her coat, a short `whoosh` (0.35 s); the dune, a long `whoosh` (1.6 s); the steadying, one soft `bell` (523 Hz). No ibex sound.

## 5. Every line of text in the scene

On screen:
- «Autumn 1971.» (the opening)
- «Aurelia!» (his call, small, above him at the broken edge)
- Aurelia (kicker «AURELIA»): «I went back into the fire for his charts. I would go back again.» · «He called my name from the edge until
  dark. I heard every time. I could not make a sound.» · «The Servant found me days later, walking the dry river with the disc in my
  arms, and I did not know my own name. I know it now.»
- Hermes (kicker «HERMES · ON THE FIELD WIRE»): «I thought the gorge had kept you. It only kept you waiting.»
- Ghost labels: «Hold to run» / «or hold Space» · «Let go» · «Draw back, then let go» / «or hold Space, then let go»
- Buttons: «Skip» (later visits) · «Go on» and «Throw the case» (the plates)

For a screen reader only (`aria-live`, never visible; `NARR` in the script):
- «A memory. Autumn 1971, at noon. The ground is shaking and a red sandstorm fills the sky. Behind her, smoke pours from the high turret of the observatory. Ahead runs the Southern Bridge, two rows of stone arches over the gorge, and Hermes is out on it, beyond the middle arch.»
- «Press and hold, or hold Space, to run across. When the ground shakes, let go, and she steadies herself against the stone parapet.»
- «She runs along the bridge with the chart case on her back and the disc held to her chest. The ground shakes, and she steadies herself against the stone parapet.» (second plate)
- «Three steps from him, the keystone of the middle arch breaks. The stones under her drop away. Time almost stops. The chart case is in her hand, the disc is held to her chest, and he is right there, both arms out.»
- «Draw back and let go to throw the case to him. On a keyboard, hold Space, then let go.»
- «The case falls short. The memory steadies, and the moment comes again.»
- «He has the case. He reaches for her and only brushes her coat. She falls with the disc in her arms; her loose maps whirl away in the red dust, and far above, a voice calls one name.»
- each of the four lines, prefixed «Aurelia: » or «Hermes: »; the dialog's label is «A memory: the Southern Bridge, autumn 1971».

## 6. Tester and smoke

- Tester: `localStorage.order_bridge_memory = 'seen'` marks it as lived; `BridgeMemory.reset()` clears it. To watch it from the tester
  panel: `BridgeMemory.play({})`.
- Smoke: `smoke_section.py` → `test_bridge_memory(browser)` (51 checks; it moves the scene with `__bridgememory.frames(n)`, so it has
  no fixed waits; the run and both throws are real mouse input; then keys only; then reduced motion and no WebGL).
  `python3 scratch/verifications/tower_build/s31b/run_smoke_section.py` runs it on port 8932 (it serves the Hub with or without the
  harness patch, by whether index.html already names the script).
- Hook: `state()` (stage, sub, mode, u, speed, wave {n, phase}, tremor, grip, stumbles, slow, power, angle, need, throws, short, line,
  white, dawn, dust, ghost, skip, heard[], seen{}), `stage()`, `frames(n, dt)`, `go('fire'|'bridge'|'run'|'wave'|'break'|'throw'|'fall'|'white'|'lines'|'clear')`,
  `hold(on)`, `advance()`, `throwAt(power 0..1, angle°)` → true if it will reach, `plateThrow()`, `skip()`, `force('still'|'flat'|null)`,
  `hermesAt()`, `world()` (camera, her, hands, case, him, keystone height, sheets in the air), `last()`, `lines`, `narration`,
  `data` (length 40, bays 5, rows 2, keystone 20, start, breakAt, him, waves).

## 7. Asked of shared files (nothing is required for the scene to work)

- `tower-frame.js` `SOUNDS`: add `'shout', 'high_note', 'name_call'` if they are recorded.
- Field Wire 81 (yours): the scene ends on Hermes's line; the Wire should not repeat it. `BridgeMemory.seen()` and the `throws` you get
  back are there if a beat wants them («You threw it twice, he says you always did.» is NOT written: only a possibility).
- Station 31: after `onDone`, give the focus back to your stage (the scene restores the element that had it at `play()`).

## 8. Lore: what the scene follows, and what it adds

It follows the Master Bible §2.C and §12.A and guide/08 §1.6 and §2.4 as the Operator set them for this rework: noon, autumn 1971, an
earthquake and a red sandstorm at once; the fire in the observatory's high turret (she had gone back through the smoke for the disc
and his charts); the Southern Bridge of dressed stone in two rows of round arches; the keystone of the middle arch breaking three steps
from him; the case thrown and caught; his hand only brushing her coat; the fall with the disc, onto the dune of the dry riverbed; the
loose maps lost to the wind; his calling until dark; the Servant finding her days later in the dry river, without her name. Never
night, never snow; no rope, plank or lantern anywhere.

What the scene adds, for the Operator's approval:
1. **«Aurelia!»** written on screen (“his voice calls a name once”): it is the visual half of the sound.
2. **What she wears**: a dark wool coat, a single long braid tied with a blue ribbon, a **lapis-blue scarf** that streams in the wind
   (her colour since the desert). No face is ever modelled: her head is hair all round.
3. **Hermes at twenty-something**: a dark coat, dark hair, no face. He calls her on with one arm, braces when the ground shakes, opens
   both arms at the break, holds the case to his chest, then throws himself down at the edge with an arm over it.
4. **The disc** is drawn as an engraved brass disc (rings and a ring of 24 marks, a half-dark centre ◐), with no scale or jargon.
5. **The loose maps**: eight pale sheets with dotted lines; they are hers, not the charts in the case (the case reaches him whole).
6. **The kicker «Hermes · on the Field Wire»** under the last line (“in his Field Wire voice”).
7. **Where the observatory stands**: on the crag at her end of the bridge, seen beside the bridge head in the opening shot.

## 9. Open questions and risks

- **Length of the run.** About fifteen seconds of holding with three stops. If it should be shorter, `VMAX` (1.8 m/s) and `WAVES` are
  constants at the top of the script; `UB` (where the keystone breaks) follows from where Hermes stands.
- **Three steps is close.** In the frozen instant Hermes is 2.2 m away and above her (the stones under her have sunk about a metre), so
  he fills much of the picture; the wide shot and the run carry the scale of the bridge.
- **Faces of rock in facets.** The look is the engine's low-poly paint under hard noon light (Lambert, not the soft toon ramp of the
  rooms). It is a different look from Stations 29–30 on purpose (“an old memory”).
- **Her hands** in the frozen instant are simple (two sleeves, two palms, the case, the disc). A modelled pair of hands would help.
- **Low-power devices** (≤ 4 cores): no shadow, half the particles and blown sand. Not measured on a real phone.
- **The voice.** With recordings, `name_call` should be a young man's voice, once, far off, with the echo of a gorge.
- If `play()` is called while the page has no user gesture yet, the synth stays silent (browser rule); the picture carries everything.
