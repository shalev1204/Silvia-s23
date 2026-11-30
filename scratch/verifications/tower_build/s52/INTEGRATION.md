# Node 52 · The Fourth Door (Tower I, the last room of the game) · integration notes for the lead

Files (all new): `web/hub/js/stations/s52-fourth-door.js`, `web/hub/css/stations/s52-fourth-door.css`,
`scratch/verifications/tower_build/s52/` (`modal.html`, `manifest.json`, `probe.py`, `smoke_section.py`, `run_smoke_section.py`).
No existing file was changed. No art file was written: the bridge, the gorge, the door, the Vault, the book, the ceiling and
the figure of stars are all drawn by the script. `web/assets/vault/` was not created (see §10, the letter).

Flags: `order_fourth_door_completed` (the door is open) and `order_game_finished_at` (ms timestamp; the end of the game) ·
opener `window.PEAK_OPENERS[52]` (also `window.openFourthDoorModal`) · card `window.PEAK_CARDS[52]()` →
`{ title, sub, state: 'open' | 'won' | 'shut', note }` · hook `window.__fourthdoor`.
Door: tester, or `order_alignment_completed === 'true'` and `EclipsePeakWatch.remaining(52) === 0`. No seal.
Map path: only `switchMapPath('peaks', true)` and `#peaks-map-canvas-wrap` (both guarded), as in Stations 29–31.

## How it plays

1. **Opening film** (once; skippable): the foot of the gorge at night in snow, the Southern Bridge overhead (two tiers of
   stone arches, the middle one of the top tier broken), the lamp on its iron hook under the first arch, the bronze door
   in its stone portal. Then the room, at the door.
2. **The call.** Aurelia hums it (the same call `tower-frame.js` hums): three short, a pause, two long. Silvia knocks it
   back: a tap is short, a knock held until the bronze hums (≥ 320 ms) is long. Mouse/finger on the door, the Space bar,
   or the Knock button in the panel; "Hum it again" replays. Marks under the call strip show each knock as she makes it.
   A wrong rhythm: nothing moves, Aurelia hums again.
3. **Six rings.** Each ring wakes and shows a number 1–26 on a brass plate (no letters anywhere). Drag a ring round
   (1:1 with detents and a little inertia), the wheel, or the panel (pick 1–6, − / +; keys 1–6 and ↑/↓). "Try the door"
   (Enter): a wrong name shivers the door; at the 3rd try Hermes: “Not a word. A name. Whose?”; at the 6th: “Yours. In the
   Order’s numbers.” Her name, letter by letter in the values she deduced in the Cipher Ledger, opens it. **The room never
   shows, says or hints a value**: the hints point at the Ledger. Once open, the panel shows "·" instead of the numbers.
4. **Door film**: the door swings in; Hermes goes in first with the lamp; Aurelia lights the founders' three lamps.
5. **The Vault** (cedar ceiling with a tondo, ashlar walls, a lectern, a shelf, a table): the **Book of Seekers** is shut
   with a brass clasp. The clasp takes one door token (`red_cord`, `servant_coin` or `statue_seal`, via `RelicUse.ask`;
   the token is **spent** with the tag “KEPT BY THE BOOK”). Without a token, Hermes lays in his own small brass ◐.
   The book opens on three lines: Hermes · surveyor · 1970 / Aurelia · keeper of the charts · 1970 / ◐ (empty).
6. **She signs** the last line (a pad: finger, mouse or pen; or "Write it for me"); “· keeper · 2026” follows her name.
   The ceiling draws **her constellation**, chosen once by the tone of her journey (`EclipseJourney.profile().tone`):
   The Hearth (warm), The Shield (protective), The Arrow (tactical), The Scale (analytic), with "Silvia" under it.
7. **What she can look at, in any order**: the letter (folded and sealed until the photograph exists), the sealed
   envelope “To be opened on the day.” (with Aurelia's line), the sky, the glass (the back of the Meridian Dial: a line of
   the Mirror Speaker written backwards; "Turn it round"), and **Hermes's last transmission** (written from her journey:
   days since 1 Sept, rooms, the name she gave him, and her tone).
8. **The end**: “The Order thanks its Keeper.” A card with her constellation, Aurelia, the Mirror Speaker, Hermes, her
   figures (days · rooms · notes from Hermes, the last left out when 0), the three lines of the book with her signature.
   "Stay in the Vault" / "Close the door gently". Coming back opens straight on the Vault as she left it.

Reduced motion: no films (cuts with a line of text), no inertia, no camera glides. Keyboard: everything (Tab, Space,
1–6, ↑/↓, Enter, Escape). Escape closes, in order: the page view → the relic tray → the film → the pad → a card → the end
card → How to play → the room. Without WebGL, a flat fallback with the same panel.

## 1. index.html

In `<head>`, with the other station styles:
```html
  <link rel="stylesheet" href="./hub/css/stations/s52-fourth-door.css">
```
The modal: the whole of `scratch/verifications/tower_build/s52/modal.html`, with the other game modals (before
`./hub/js/hint-ladder.js`). It carries `is-peak-room`, ids prefixed `fourthdoor`.
The script, after the Station 31 script (it needs `hint-ladder.js`, `relic-use.js`, `calm-panel.js`, the engine,
`journey-profile.js` and `tower-frame.js` before it):
```html
  <script src="./hub/js/stations/s52-fourth-door.js"></script>
```
`sw.js` / the offline list: the two files above. Art asked for and not found yet (the room degrades without it, and does
not request the letter at all while `LETTER.ready` is false): `./assets/journal/the-fourth-door.webp` (the printed page 28B).

## 2. Relics

**None given.** The sealed envelope stays in the Vault, never in the satchel (guide 08 §5).
**Spent here:** one door token, her choice (`red_cord`, `servant_coin`, `statue_seal`), with `RelicUse.spend(id, { tag:
'KEPT BY THE BOOK', origin: 'Tower I · the Vault of the Grand Eclipse', lore })`. The token lines:
- red_cord: “The red cord goes into the hollow, and the clasp lets go of it with a sigh, as if it had been holding its breath.”
- servant_coin: “The Servant's coin fits the hollow exactly. Hermes: ‘Never spent, only lent. He would like that it ends here.’”
- statue_seal: “The keepers' seal drops into the hollow, and the clasp opens. Aurelia: ‘Doors in the Order remember their keys.’”
- none: “Hermes takes the small brass ◐ he has carried since 1970 and lays it in the hollow. The clasp opens. ‘Keep it there,’ he says. ‘It was always meant for this.’”
**Read here, not spent:** `meridian_dial` (if she has it, Aurelia stands it on the cedar table; the glass card says so).
Key `order_vault_clasp` keeps which one opened the clasp (`'hermes'` for his ◐).

## 3. Hints (in the script; for review)

`s52-call` · “the call on the bronze” (group `peaks`; one fail per wrong rhythm):
1. Listen to Aurelia hum it, Silvia, and knock it back to the door. It is the call from her letter: the bronze knows it.
2. Three short knocks, a pause, then two long ones. A short knock is a tap. A long knock is a knock you hold, until the bronze hums under your hand.
3. Press the door and let go quickly, three times. Wait a breath. Then press and hold, until it hums, and let go; and once more. The Space bar knocks the same way, and so does the button in the panel.

`s52-name` · “the six rings” (active once called; one fail per wrong try):
1. Hermes: “Not a word. A name. Whose?”
2. Hermes: “Yours. In the Order's numbers.”
3. Open your Cipher Ledger, Silvia. One ring for each letter of your name, from left to right, each turned to the number your own sums gave that letter. Aurelia and I never knew them. You did.

No level shows, says or marks a value (Rule 9).

## 4. Ask Hermes (`FIELD_INQUIRIES`, group `peaks`)

```js
        {
          id: "inq-door-name",
          title: "Why does the door open to a name?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a word can be overheard, Silvia, a number can be stolen and a star can be found in any almanac. The founders wanted a door that only the next keeper could open, and they did not know yet who that would be. So they wrote it in the Order's numbers and left the rings blank. For fifty-five years I believed the name was lost. Aurelia says it was never lost. It was only waiting to be born."
        },
        {
          id: "inq-door-book",
          title: "What is the Book of Seekers?",
          category: "Tower I",
          group: "peaks",
          answer: "The founders' register, Silvia. One line for each keeper the Order ever had. There were only ever two: mine, and Aurelia's, in the autumn of 1970, in brown ink gone gold. The third line was ruled the same night and left empty, with a small ◐ at the start of it. Aurelia said a book should always end on a line that is waiting. It waited a long time."
        },
```
Unlock: the first when `order_fourth_door_called === 'true'`; the second when `order_fourth_door_completed === 'true'`.

## 5. Notebook

`field-journal.js` → `PAGES.s52`:
```js
        s52: {
          note: 'Tower I, the foot of the gorge, under the first arch of the Southern Bridge. A door of bronze with six rings and no keyhole. Silvia knocked Aurelia’s call, turned the rings to her own name, and signed the last line of the Book of Seekers.',
          quote: 'It does not open to a word, a number or a star. It opens to a name.',
          earned: ['The Vault of the Grand Eclipse', 'Her line in the Book of Seekers', 'A constellation of her own']
        },
```
(`sketch`: none made; take one from the probe's `mac/23_21_end.png` or `mac/10_10_vault.png` if wanted.)
`previously.js`:
```js
        s52: 'Under the broken arch of the Southern Bridge, Silvia knocked Aurelia’s call on a bronze door and turned its six rings to her own name. Inside, in the Vault of the Grand Eclipse, she signed the last line of the Book of Seekers, and the Order thanked its Keeper.',
```
The page slug the room uses is `the-fourth-door` (`./assets/journal/the-fourth-door.webp`); see §10.

## 6. Sound

`ambience.js` → `BEDS` (no wind, rumble or crackle layers inside; the outside is in snow but the bed is one for the room):
```js
        'modal-fourth-door': { name: 'the vault of the grand eclipse', drone: [0.045, 65.41, 98], drips: [0.015, 0.06], music: 'vault' },
```
The room sets `EclipseAmbience.intensity()`: 0.22 at the call, 0.35 on the rings, 0.55 in the Vault. It does not switch the
music itself: for the end, the lead may play the `keeper` piece once when the end card first opens (e.g.
`EclipseAmbience.sting('keeper')` once that file exists; the moment is `order_game_finished_at` being set, or a
`.fourthdoor-end.is-first` appearing). Not wired, to keep 404s out of the room until the file is there.

Recorded effects asked of `TowerFrame.sound` (each with a synth fallback through `EclipseAmbience.sfx`; the room is complete
with the sound off): `knock_bronze` (each knock), `breath`, `ring_nudged` (a ring moves a click), `dial_click`,
`ring_true`, `door_opens`, `brazier_hiss` (the lamps), `case_open` (the clasp), `lines_meet`, `chart_whole` (her sky; the
end), `mirror_catch` (the glass), `watch_bell` (the last transmission). Aurelia's hum is `TowerFrame.call(...)`.
With the sound off: the call strip shows the rhythm as marks, a long knock lights the ring under the hand, and every
spoken line is in the subtitle and on the Field Wire box.

`game-radio.js` → add `'modal-fourth-door'` to the Tower I set, and to `OPEN`:
```js
        'modal-fourth-door': ['We are down, Silvia. A bronze door under the first arch, and Aurelia has her hand flat on it.',
                              'Six rings and no keyhole. I have a feeling it is not waiting for me.'],
```
After fails 1 / 3 / 5: 'It did not answer. Listen to her hum it once more.' · 'Not a word. A name. Whose?' ·
'Yours. In the Order’s numbers. Your Ledger knows them; I never did.'
When she is silent: 'Take your time. This door has waited fifty-five years. It can wait for you to finish your tea.'

## 7. Field Wire beats 83–86 (facts for the lead's voice)

- **83 · The way down.** After the Alignment, the stair down the gorge ends at the dry riverbed, right under the first arch
  of the Southern Bridge (two tiers of stone arches; the middle arch of the top tier broken since 1971). Snow. **The man
  in the mask went down first**: he left his lamp on an iron hook beside the door and went on. He is never seen or
  named; Hermes says only “the man in the mask”. (The one unnamed ◐ bubble of guide 08 §4 fits here, for his note.)
- **84 · The door.** Bronze in a dressed-stone portal, six rings in a row, a boss above them, no keyhole. “IT OPENS TO A
  NAME” is cut on the leaf. Aurelia lays her hand flat on it: it knows her call (the call from her letter).
- **85 · The Vault.** Warm, cedar-scented; the founders' three lamps still had oil, Aurelia lights them. The Book of
  Seekers on a lectern, the clasp, the three lines, her signature, her constellation on the ceiling. On the shelf the
  letter and the sealed envelope (“To be opened on the day.”); on the table the Meridian Dial with the Mirror Speaker's
  line in its glass. Aurelia's line, word for word: «Three answers. None of them was ever a ticket. They were the way here.»
- **86 · The last transmission.** Hermes's farewell in her tone (the room composes it; the Wire can echo it), signed
  “◐ The Eclipse Order · 22:22”. Then: “The Order thanks its Keeper.”
- **Telemetry line:** «THE FOURTH DOOR OPENS TO A NAME · THE BOOK OF SEEKERS HAS A THIRD LINE · THE ORDER THANKS ITS KEEPER».

## 8. Tester and smoke

Tester, to mark the room played (not finished): `order_fourth_door_called = 'true'`, `order_fourth_door_completed = 'true'`,
`order_vault_opened = 'true'`, `order_fourth_door_cine_intro = 'seen'`, `order_fourth_door_cine_open = 'seen'`,
`order_fourth_door_howto = 'seen'`, `order_fourth_door_gesture_seen = 'true'`. To mark the game finished, also
`order_vault_clasp = 'hermes'`, `order_vault_tone = 'warm'`, `order_vault_signature` (any PNG data URL, or leave it and
sign by hand), `order_game_finished_at = <ms>`. To replay from the start remove all `order_fourth_door_*`, `order_vault_*`,
`order_game_finished_at` and `order_hint_s52-call_*`, `order_hint_s52-name_*` (a spent token does not come back).
Key `order_fourth_door_rings` holds where the rings stand (JSON of six positions); `order_fourth_door_tries` the count.

Smoke: `smoke_section.py` holds `test_fourth_door(browser)` (uses `stage_page`, `stage_wire_seed`, `check`, `WEB`, and `os`,
`re`, `time`). It knocks the call with the real Space bar and turns the rings with real keys (the hook's `gap()` only says
how many clicks each ring is from its place). Run alone: `python3 scratch/verifications/tower_build/s52/run_smoke_section.py`
(port 8952; serves the room through the harness until index.html holds it). Last run: 24 checks, `FAILURES: []`.
Probe: `python3 scratch/verifications/tower_build/s52/probe.py [film|mac|phone|reduced|keys]` (port 8952): all parts green
(film 7, mac 29, phone 11, reduced, keys; 0 failed, no console errors).

Hook `window.__fourthdoor`: `state()` · `knocks` · `card` · `rings()` (where to press each ring, `held`) · `gap()` · `boss()` · `door()` ·
`act(name)` (screen point of a Vault object) · `knock(long)` · `call()` · `turn(i, d)` · `select(i)` · `tryDoor()` ·
`solve()` · `enter()` · `clasp(id)` · `sign()` · `view(key)` · `world()` · `gestureSeen()` · `cine()` / `skipCine()` ·
`frames(n)` · `closeCard()` · `hideEnd()`. Nothing in it prints a ring's target value.

## 9. New lore for the Operator's approval

1. The door stands **under the first arch of the Southern Bridge**, by the dry riverbed; the bridge is of stone, two tiers,
   middle arch of the top tier broken since 1971 (see §10 for the conflict with 28B and with Station 31's bridge).
2. **The man in the mask went down first** and left his lamp on an iron hook beside the door.
3. “**IT OPENS TO A NAME**” cut on the bronze leaf.
4. **The clasp of the Book of Seekers takes a door token**, spent with the tag “KEPT BY THE BOOK”, and the four token lines (§2).
5. **Hermes's small brass ◐**, carried since 1970, which closes the clasp if she has no token.
6. Her line in the book reads “◐ Silvia · keeper · 2026” (the other two: “surveyor”, “keeper of the charts”, 1970).
7. **Her constellation** on the ceiling, by tone: The Hearth / The Shield / The Arrow / The Scale, with its legend.
8. The four Aurelia lines and four Mirror Speaker lines by tone (in `TONES`), and Aurelia's approved line on the envelope (§7, 85).
9. The glass of the Meridian Dial holds the Mirror Speaker's line, written backwards. **The tactical mirror line is mine**:
   “You moved like one who had read the last page first. You had.”
10. Hermes's farewell, built from her journey (four tone variants, line 140–146 of the script).

## 10. Open questions and risks

1. **The letter**: `LETTER = { img: './assets/vault/letter.jpg', ready: false, text: '' }`. When Carles's letter is
   photographed, put it at `web/assets/vault/letter.jpg`, set `ready: true` (and `text` for "Read as text"). Until then
   the card shows it folded: “A letter in a hand you know. It is waiting for you in his.”
2. **Which bridge?** Printed 28B says “Below the bridge of the northern tower”; the design (and this room) say the Southern
   Bridge with its broken stone arch. One of the two should give way before printing.
3. **Station 31b builds a rope bridge**, against the stone-bridge canon this room shows overhead. Worth aligning.
4. **The page slug** `the-fourth-door` is my guess for the printed page's image; rename to match the journal's naming.
5. **The `keeper` music** is not played by the room (see §6).
6. A spent token does not come back: if the lead wants the tester to replay the clasp with a token, it must re-grant it.
7. Look: the bronze leaf reads a little flat and orange in the film; the fallen stones are pale. Acceptable; noted.

Screenshots (scratchpad): `tower/s52/film/`, `tower/s52/mac/`, `tower/s52/phone/`, `tower/s52/reduced/`, `tower/s52/keys/`.
