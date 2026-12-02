#!/usr/bin/env python3
"""
Compose and render all 8 Tower Path original acoustic pieces (48 kHz stereo WAV, 60 BPM, peak < -3 dB).
Key: A minor for pass, dome, chart, alignment, bridge; A major for vault, keeper, door_opens.
All melodies kept sparse and low in the mix to leave room for the game's 5-note call.
"""

import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from tower_music_engine import (
    SR,
    mix_stereo,
    synth_glass,
    synth_celesta,
    synth_muted_string,
    synth_alpine_horn,
    synth_soft_bell,
    synth_alpine_wind_loop,
    synth_metal_creak,
    synth_1971_cataclysm_loop,
    synth_bronze_click,
    make_stereo_ir,
    apply_reverb,
    master_and_write_wav,
)

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "music"))
os.makedirs(OUT_DIR, exist_ok=True)

BEAT = 1.0   # 60 BPM exact -> 1 beat = 1.000 s
BAR = 4.0    # 4/4 bar = 4.000 s


def _add_chord_strings(buf, notes, t0, dur, vel=0.55, attack=0.9, release=1.5,
                       pans=None, tremolo=False, seed=100, wrap=True):
    if pans is None:
        pans = np.linspace(-0.55, 0.55, len(notes))
    for i, (nt, pn) in enumerate(zip(notes, pans)):
        s = synth_muted_string(nt, dur, vel=vel, attack=attack, release=release,
                               tremolo=tremolo, seed=seed + i * 17)
        mix_stereo(buf, s, t0, pan=float(pn), gain=1.0, wrap=wrap)


# -------------------------------------------------------------------------
# 1. pass.wav — 104 s (26 bars @ 60 BPM), A minor
#    Slow walking pulse in low strings, winter wind in texture, one far horn call.
# -------------------------------------------------------------------------
def compose_pass():
    dur = 104.0  # 26 bars (within 90-120 s)
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Organic snowy pass winter wind seamlessly wrapped across the 104 s loop
    buf += synth_alpine_wind_loop(dur, intensity=0.11, seed=101)

    # Harmonic map (26 bars, starts & ends on solemn A minor):
    # Each entry: (bar_start, n_bars, bass_walk_pair, pad_strings)
    prog = [
        (0,  4, ("A1", "E2"), ["A2", "E3", "C4"]),
        (4,  4, ("F1", "C2"), ["F2", "C3", "A3"]),
        (8,  4, ("D2", "A2"), ["D3", "A3", "F3"]),
        (12, 2, ("E1", "B1"), ["E2", "B2", "G3"]),
        (14, 4, ("A1", "E2"), ["A2", "E3", "B3"]),
        (18, 4, ("G1", "D2"), ["G2", "D3", "B3"]),
        (22, 2, ("F1", "C2"), ["F2", "C3", "E3"]),
        (24, 2, ("A1", "E2"), ["A2", "E3", "C4"]),
    ]

    for b0, nb, (b_lo, b_hi), chord in prog:
        t_sec = b0 * BAR
        # Slow walking pulse in low cello/contrabass (1 steady footstep every 2 beats = half notes at 60 BPM)
        for bi in range(nb):
            bt = (b0 + bi) * BAR
            s1 = synth_muted_string(b_lo, 1.45, vel=0.58, attack=0.16, release=0.55, seed=1000 + b0 * 10 + bi * 2)
            s2 = synth_muted_string(b_hi, 1.35, vel=0.44, attack=0.18, release=0.55, seed=1001 + b0 * 10 + bi * 2)
            mix_stereo(buf, s1, bt + 0.0, pan=-0.22, gain=1.0, wrap=True)
            mix_stereo(buf, s2, bt + 2.0, pan=-0.12, gain=0.88, wrap=True)
        # Soft sustained muted viola/cello harmonic cloud
        _add_chord_strings(buf, chord, t_sec, nb * BAR - 0.4, vel=0.34, attack=1.4, release=2.0, seed=1200 + b0 * 9)

    # Very sparse distant glass shimmer (2 single high notes in the dusk mist)
    for t_g, nt, pn in [(16.0, "E5", 0.35), (48.0, "C5", -0.32), (80.0, "A4", 0.28)]:
        mix_stereo(buf, synth_glass(nt, 4.5, vel=0.30, attack=1.1, release=3.2, seed=1500 + int(t_g)), t_g, pan=pn, wrap=True)

    # ONE far alpine horn call emerging at bar 14 (t = 56s) across the snowy valley (3 noble slow notes: E4 -> A3 -> E4)
    horn_call = [(56.5, "E3", 3.6, 0.58), (60.6, "C4", 2.4, 0.50), (63.4, "B3", 2.2, 0.48), (66.0, "A3", 5.2, 0.60)]
    for i, (th, nt, dh, vh) in enumerate(horn_call):
        h = synth_alpine_horn(nt, dh, vel=vh, attack=0.45, release=1.8, seed=1700 + i)
        mix_stereo(buf, h, th, pan=0.42, gain=0.95, wrap=True)
        # Faint alpine ridge echo 2.1s later from opposite canyon wall
        mix_stereo(buf, h, th + 2.1, pan=-0.52, gain=0.22, wrap=True)

    # Very soft low bell toll on bars 0 and 14
    mix_stereo(buf, synth_soft_bell("A2", 7.0, vel=0.34, major=False, seed=1801), 0.0, pan=-0.35, wrap=True)
    mix_stereo(buf, synth_soft_bell("A2", 7.0, vel=0.30, major=False, seed=1802), 56.0, pan=-0.35, wrap=True)

    ir = make_stereo_ir(rt60=4.2, predelay_ms=34.0, dark_hz=2300.0, width=0.90, seed=11)
    wet = apply_reverb(buf, ir, wet=0.42, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "pass.wav"), wet, target_rms_db=-22.5, peak_ceiling_db=-4.5, is_loop=True)


# -------------------------------------------------------------------------
# 2. dome.wav — 112 s (28 bars @ 60 BPM), A minor
#    Dark, cold round room: almost nothing, single glass notes far apart, faint creak of metal, patience.
# -------------------------------------------------------------------------
def compose_dome():
    dur = 112.0  # 28 bars
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Very faint room air (nearly silent cold stone dome)
    buf += synth_alpine_wind_loop(dur, intensity=0.025, seed=201)

    # Ultra-sparse single bowed crystal glass notes spaced 7 to 12 seconds apart
    glass_notes = [
        (2.0,  "A4", 5.0, 0.52, -0.25),
        (14.0, "E5", 4.5, 0.42,  0.32),
        (27.0, "C5", 5.5, 0.46, -0.18),
        (41.0, "B4", 4.8, 0.38,  0.28),
        (55.0, "A4", 6.0, 0.50,  0.00),
        (69.0, "F4", 5.2, 0.44, -0.36),
        (82.0, "E4", 5.8, 0.48,  0.22),
        (96.0, "C5", 5.0, 0.40, -0.24),
        (106.0, "A4", 4.5, 0.45, 0.14),
    ]
    for i, (tg, nt, dg, vg, pn) in enumerate(glass_notes):
        mix_stereo(buf, synth_glass(nt, dg, vel=vg, attack=1.1, release=3.8, seed=2100 + i), tg, pan=pn, wrap=True)

    # Whisper-quiet deep cello pedal sighs (barely breathing in the dark)
    for idx, (tc, nt, dc) in enumerate([(0.0, "A1", 12.0), (48.0, "E2", 10.0), (88.0, "A1", 14.0)]):
        mix_stereo(buf, synth_muted_string(nt, dc, vel=0.22, attack=2.8, release=3.5, seed=2200 + idx), tc, pan=0.0, wrap=True)

    # Faint cold thermal metal creaks of the iron/copper observatory dome (4 sparse events)
    for i, (tk, dk, pn) in enumerate([(20.5, 2.3, -0.55), (49.2, 2.8, 0.48), (76.0, 2.1, -0.42), (101.5, 2.5, 0.52)]):
        mix_stereo(buf, synth_metal_creak(dk, vel=0.32, seed=2300 + i), tk, pan=pn, wrap=True)

    # Two very soft distant low bronze bells (patience, passing of cold minutes)
    mix_stereo(buf, synth_soft_bell("A2", 8.0, vel=0.26, major=False, seed=2401), 0.0, pan=0.20, wrap=True)
    mix_stereo(buf, synth_soft_bell("E2", 8.0, vel=0.22, major=False, seed=2402), 56.0, pan=-0.20, wrap=True)

    # Long cold round stone-and-copper dome reverb (circular so zero cutoff)
    ir = make_stereo_ir(rt60=5.4, predelay_ms=28.0, dark_hz=2600.0, width=0.95, seed=22)
    wet = apply_reverb(buf, ir, wet=0.52, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "dome.wav"), wet, target_rms_db=-24.0, peak_ceiling_db=-5.0, is_loop=True)


# -------------------------------------------------------------------------
# 3. chart.wav — 96 s (24 bars @ 60 BPM), A minor
#    Mending something old by lamplight: warm celesta figures, tender, careful.
# -------------------------------------------------------------------------
def compose_chart():
    dur = 96.0  # 24 bars
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # 24-bar tender harmonic sequence (2 bars per chord, starts & returns gently on Am9)
    chords = [
        ("Am",  ["A2", "E3", "C4"], ["A3", "E4", "B4", "C5", "E4", "B4"]),
        ("F",   ["F2", "C3", "A3"], ["F3", "C4", "A4", "G4", "C4", "A4"]),
        ("Dm7", ["D2", "A2", "F3"], ["D3", "A3", "F4", "E4", "A3", "D4"]),
        ("E",   ["E2", "B2", "G#3"], ["E3", "B3", "E4", "D4", "B3", "G#3"]),
        ("Am",  ["A2", "E3", "C4"], ["A3", "E4", "C5", "B4", "E4", "A4"]),
        ("C",   ["C2", "G2", "E3"], ["C3", "G3", "E4", "D4", "G3", "C4"]),
        ("Dm",  ["D2", "A2", "F3"], ["D3", "A3", "F4", "E4", "C4", "A3"]),
        ("Esus",["E2", "B2", "E3"], ["E3", "A3", "B3", "E4", "B3", "G#3"]),
        ("F",   ["F2", "C3", "A3"], ["F3", "C4", "A4", "E4", "C4", "A3"]),
        ("G",   ["G2", "D3", "B3"], ["G3", "D4", "B4", "A4", "D4", "G3"]),
        ("Dm7", ["D2", "A2", "F3"], ["D3", "A3", "C4", "E4", "A3", "F3"]),
        ("Am",  ["A2", "E3", "C4"], ["A3", "E4", "C5", "B4", "E4", "A3"]),
    ]

    for c_idx, (cname, st_notes, cel_fig) in enumerate(chords):
        t0 = c_idx * 2 * BAR
        # Warm muted chamber strings gently breathing underneath
        _add_chord_strings(buf, st_notes, t0, 2 * BAR - 0.3, vel=0.38, attack=1.2, release=1.8, seed=3000 + c_idx * 13)
        # Careful, delicate celesta figures (like laying burnt vellum fragments gently onto a light table)
        # Spaced rhythm with breathing space so it never crowds the game's 5-note call!
        offsets = [0.0, 1.0, 2.0, 3.5, 5.0, 6.5]
        for k, (off, cnt) in enumerate(zip(offsets, cel_fig)):
            vel = 0.56 if k in (0, 2) else 0.44
            pan = -0.18 + 0.08 * (k % 5)
            mix_stereo(buf, synth_celesta(cnt, dur=2.8, vel=vel, seed=3200 + c_idx * 20 + k), t0 + off, pan=pan, wrap=True)
        # Occasional soft glass halo on every 3rd chord
        if c_idx % 3 == 0:
            mix_stereo(buf, synth_glass(cel_fig[2], 5.5, vel=0.26, attack=1.2, release=2.8, seed=3500 + c_idx), t0 + 1.5, pan=-0.28, wrap=True)

    # Very soft low bell marking the cycle start and midpoint
    mix_stereo(buf, synth_soft_bell("A2", 6.5, vel=0.25, major=False, seed=3601), 0.0, pan=0.15, wrap=True)
    mix_stereo(buf, synth_soft_bell("E2", 6.5, vel=0.22, major=False, seed=3602), 48.0, pan=-0.15, wrap=True)

    ir = make_stereo_ir(rt60=2.9, predelay_ms=18.0, dark_hz=3200.0, width=0.78, seed=33)
    wet = apply_reverb(buf, ir, wet=0.34, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "chart.wav"), wet, target_rms_db=-22.0, peak_ceiling_db=-4.5, is_loop=True)


# -------------------------------------------------------------------------
# 4. alignment.wav — 104 s (26 bars @ 60 BPM), A minor
#    Tension held very still: high string tremolo, slow glass chords, two people watching without moving.
# -------------------------------------------------------------------------
def compose_alignment():
    dur = 104.0  # 26 bars
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Continuous delicate high muted string tremolo held suspended across the entire 104 s piece (E5 + A5 alternating gently)
    trem_spans = [
        (0.0,  28.0, "E5", -0.32),
        (24.0, 32.0, "A5",  0.32),
        (52.0, 28.0, "E5", -0.28),
        (76.0, 32.0, "F5",  0.28),  # subtle half-step tension before gliding back to E5 at loop seam
        (96.0, 12.0, "E5", -0.32),
    ]
    for i, (ts, ds, nt, pn) in enumerate(trem_spans):
        mix_stereo(buf, synth_muted_string(nt, ds, vel=0.30, attack=2.5, release=3.2, tremolo=True, seed=4000 + i),
                   ts, pan=pn, wrap=True)

    # Deep motionless contrabass/cello anchor (A1 / F1 / E1 held still)
    bass_spans = [(0.0, 32.0, "A1"), (32.0, 24.0, "F1"), (56.0, 24.0, "E1"), (80.0, 24.0, "A1")]
    for i, (tb, db, nb) in enumerate(bass_spans):
        mix_stereo(buf, synth_muted_string(nb, db, vel=0.36, attack=2.4, release=2.8, seed=4100 + i), tb, pan=0.0, wrap=True)

    # Slow, crystalline glass harmonica dyads/chords (wide, motionless, held 8-12 seconds each)
    glass_chords = [
        (4.0,  10.0, ["A3", "E4", "B4"]),
        (18.0, 10.0, ["C4", "E4", "A4"]),
        (34.0, 11.0, ["F3", "C4", "E4"]),
        (50.0, 10.0, ["E3", "B3", "F4"]),
        (66.0, 11.0, ["D3", "A3", "E4"]),
        (82.0, 10.0, ["E3", "B3", "G4"]),
        (94.0, 10.0, ["A3", "E4", "B4"]),
    ]
    for ci, (tc, dc, gnotes) in enumerate(glass_chords):
        pans = [-0.45, 0.05, 0.48]
        for ni, (gn, pn) in enumerate(zip(gnotes, pans)):
            mix_stereo(buf, synth_glass(gn, dc, vel=0.40, attack=1.8, release=3.5, seed=4200 + ci * 10 + ni),
                       tc + ni * 0.35, pan=pn, wrap=True)

    # Two faint single low bells far apart (holding breath)
    mix_stereo(buf, synth_soft_bell("A2", 7.5, vel=0.24, major=False, seed=4301), 12.0, pan=-0.38, wrap=True)
    mix_stereo(buf, synth_soft_bell("E2", 7.5, vel=0.22, major=False, seed=4302), 64.0, pan=0.38, wrap=True)

    ir = make_stereo_ir(rt60=4.6, predelay_ms=26.0, dark_hz=2900.0, width=0.92, seed=44)
    wet = apply_reverb(buf, ir, wet=0.46, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "alignment.wav"), wet, target_rms_db=-22.5, peak_ceiling_db=-4.5, is_loop=True)


# -------------------------------------------------------------------------
# 5. bridge.wav — 60 s (15 bars @ 60 BPM), A minor -> ends on UNRESOLVED chord
#    Memory of autumn noon 1971: earthquake, red sandstorm, fire, run across stone bridge & fall.
#    Fast muted strings under ONE long glass note; ends on unresolved chord (E7b9sus / Fmaj7#11).
# -------------------------------------------------------------------------
def compose_bridge():
    dur = 60.0  # 15 bars @ 60 BPM (prompt: "This one may run 60 s.")
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Deep earthquake rumble + red sandstorm + distant fire crackle tucked underneath
    buf += synth_1971_cataclysm_loop(dur, intensity=0.14, seed=501)

    # ONE long haunting crystal glass note (E5) piercing straight across the whole memory (held & breathing)
    # Split into 3 seamlessly crossfaded continuous glass bows so it never wavers or drops out!
    for idx, ts in enumerate([0.0, 20.0, 40.0]):
        mix_stereo(buf, synth_glass("E5", 22.0, vel=0.44, attack=2.5, release=4.5, seed=5100 + idx), ts, pan=0.0, wrap=True)

    # Fast urgent muted strings (running 16th/8th-note spiccato ostinato at 60 BPM -> 4 notes/sec = 16th-note pulse!)
    # Bars 0-11: frantic running across the stone bridge (Am -> F -> Dm -> E7 -> Am -> Bb/A -> Dm -> F)
    # Bars 12-14: the bridge breaks & the fall — swelling into an UNRESOLVED suspended chord (F + B + E + G# over E1)!
    bar_ostinato = [
        ("A2", "E3", "C3", "E3"),  # bar 0 Am
        ("A2", "E3", "C3", "E3"),  # bar 1 Am
        ("F2", "C3", "A2", "C3"),  # bar 2 F
        ("F2", "C3", "A2", "C3"),  # bar 3 F
        ("D2", "A2", "F2", "A2"),  # bar 4 Dm
        ("D2", "A2", "F2", "A2"),  # bar 5 Dm
        ("E2", "B2", "G#2","B2"),  # bar 6 E
        ("E2", "B2", "G#2","B2"),  # bar 7 E
        ("A2", "E3", "C3", "E3"),  # bar 8 Am
        ("A2", "F3", "D3", "F3"),  # bar 9 Dm/A (urgent tremor)
        ("F2", "C3", "A2", "C3"),  # bar 10 F
        ("D2", "A2", "F2", "A2"),  # bar 11 Dm
        ("F2", "B2", "E3", "B2"),  # bar 12 unresolved tension building
        ("E2", "B2", "F3", "B2"),  # bar 13 bridge cracking (Phrygian E-F clash)
        ("E2", "B2", "F3", "G#2"), # bar 14 UNRESOLVED final bar (suspended E7b9)
    ]

    for b_idx, pat in enumerate(bar_ostinato):
        bt = b_idx * BAR
        # Urgent 8th-note & 16th-note muted spiccato driving pulse
        step = 0.25  # 4 notes per beat at 60 BPM = crisp running pulse!
        n_steps = int(BAR / step)
        # In bar 14 (last bar), thin slightly at the very end as the unresolved chord hangs in the air
        for s_i in range(n_steps):
            if b_idx == 14 and s_i >= 10:
                continue
            nt = pat[s_i % 4]
            accent = 0.56 if (s_i % 4 == 0) else (0.42 if (s_i % 2 == 0) else 0.34)
            pan = -0.35 if (s_i % 2 == 0) else 0.35
            st = synth_muted_string(nt, 0.14, vel=accent, spiccato=True, seed=5200 + b_idx * 30 + s_i)
            mix_stereo(buf, st, bt + s_i * step, pan=pan, wrap=True)

        # Low ominous cello/bass sustained anchor every 2 bars
        if b_idx in (0, 2, 4, 6, 8, 10):
            root = pat[0].replace("2", "1")
            mix_stereo(buf, synth_muted_string(root, 7.6, vel=0.52, attack=0.5, release=1.2, seed=5600 + b_idx),
                       bt, pan=-0.10, wrap=True)

    # Final 3 bars (t=48..60s): dramatic unresolved sustained string chord (E1 + B2 + F3 + G#3 + D4 -> E7b9 unresolved!)
    _add_chord_strings(buf, ["E1", "B2", "F3", "G#3", "D4"], 49.5, 9.5, vel=0.46, attack=1.6, release=1.8, seed=5700, wrap=True)
    # Distant alarmed low bell toll at the quake (bar 8) and the fall (bar 13)
    mix_stereo(buf, synth_soft_bell("A2", 6.0, vel=0.38, major=False, seed=5801), 32.0, pan=-0.42, wrap=True)
    mix_stereo(buf, synth_soft_bell("E2", 7.0, vel=0.42, major=False, seed=5802), 52.0, pan=0.42, wrap=True)

    ir = make_stereo_ir(rt60=3.4, predelay_ms=22.0, dark_hz=2500.0, width=0.88, seed=55)
    wet = apply_reverb(buf, ir, wet=0.36, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "bridge.wav"), wet, target_rms_db=-21.0, peak_ceiling_db=-4.2, is_loop=True)


# -------------------------------------------------------------------------
# 6. vault.wav — 96 s (24 bars @ 60 BPM), A MAJOR!
#    A small warm room found at last: A major, celesta and strings, simple and full, lullaby with no words.
# -------------------------------------------------------------------------
def compose_vault():
    dur = 96.0  # 24 bars
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Original tender A-major lullaby progression (24 bars = 2 x 12-bar stanzas, gentle rocking rhythm)
    # Stanza: A -> D/A -> A -> E/G# -> F#m7 -> Dmaj7 -> Bm7 -> E7sus4 -> A -> D -> E -> A
    stanza = [
        (["A1", "A2", "E3", "C#4"], ["A3", "E4", "C#5", "B4", "A4", "E4"]),
        (["A1", "D2", "A2", "F#3"], ["D4", "F#4", "A4", "B4", "A4", "F#4"]),
        (["A1", "A2", "E3", "C#4"], ["E4", "A4", "C#5", "E5", "C#5", "A4"]),
        (["G#1","E2", "B2", "E3"],  ["B3", "E4", "G#4", "B4", "G#4", "E4"]),
        (["F#1","F#2","C#3","A3"],  ["F#3","C#4","A4", "G#4", "F#4", "C#4"]),
        (["D1", "D2", "A2", "F#3"], ["D3", "A3", "F#4", "E4", "D4", "A3"]),
        (["B1", "B2", "F#3","D4"],  ["B3", "D4", "F#4", "A4", "F#4", "D4"]),
        (["E1", "E2", "B2", "A3"],  ["E3", "B3", "E4", "A4", "G#4", "E4"]),
        (["A1", "A2", "E3", "C#4"], ["A3", "C#4","E4", "A4", "E4", "C#4"]),
        (["D1", "D2", "A2", "F#3"], ["D4", "F#4","A4", "C#5", "A4", "F#4"]),
        (["E1", "E2", "B2", "G#3"], ["E3", "B3", "G#4", "F#4", "E4", "B3"]),
        (["A1", "A2", "E3", "C#4"], ["A3", "E4", "C#5", "A4", "E4", "C#4"]),
    ]

    for rep in range(2):
        for s_i, (st_ch, cel_notes) in enumerate(stanza):
            b_idx = rep * 12 + s_i
            t0 = b_idx * BAR
            # Warm full muted string cushion (intimate room embrace)
            _add_chord_strings(buf, st_ch, t0, BAR - 0.15, vel=0.48, attack=0.85, release=1.45,
                               pans=[-0.50, -0.18, 0.20, 0.52], seed=6000 + b_idx * 19)
            # Gentle lullaby rocking celesta arpeggio (warm, simple, low-to-mid register, unhurried)
            times = [0.0, 0.75, 1.5, 2.25, 3.0, 3.5] if rep == 0 else [0.0, 1.0, 2.0, 3.0]
            use_notes = cel_notes[:len(times)]
            for k, (off, cn) in enumerate(zip(times, use_notes)):
                vel = 0.52 if k == 0 else 0.40
                mix_stereo(buf, synth_celesta(cn, dur=2.6, vel=vel, seed=6300 + b_idx * 15 + k),
                           t0 + off, pan=-0.16 + 0.08 * k, wrap=True)
            # Soft warm glass shimmer on every 4th bar
            if s_i % 4 == 0:
                mix_stereo(buf, synth_glass("E5" if rep == 0 else "C#5", 5.0, vel=0.24, attack=1.4, release=2.6, seed=6700 + b_idx),
                           t0 + 0.5, pan=0.25 if rep == 0 else -0.25, wrap=True)

    # Warm soft A-major bronze bell on bars 0 and 12
    mix_stereo(buf, synth_soft_bell("A2", 6.5, vel=0.26, major=True, seed=6801), 0.0, pan=-0.22, wrap=True)
    mix_stereo(buf, synth_soft_bell("A2", 6.5, vel=0.24, major=True, seed=6802), 48.0, pan=0.22, wrap=True)

    ir = make_stereo_ir(rt60=2.6, predelay_ms=16.0, dark_hz=3400.0, width=0.80, seed=66)
    wet = apply_reverb(buf, ir, wet=0.34, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "vault.wav"), wet, target_rms_db=-21.5, peak_ceiling_db=-4.5, is_loop=True)


# -------------------------------------------------------------------------
# 7. keeper.wav — 112 s (28 bars @ 60 BPM), A MAJOR!
#    The end of the journey: the SAME lullaby as vault.wav, slower (half-time) and wider,
#    with the distant alpine horn answering from far off.
# -------------------------------------------------------------------------
def compose_keeper():
    dur = 112.0  # 28 bars (within 90-120 s)
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # SAME lullaby harmonic arc as vault.wav, stretched to majestic slow 2-bar harmonic breaths (28 bars total)
    wide_stanza = [
        (0,  2, ["A1", "A2", "E3", "C#4", "E4"], ["A3", "E4", "C#5", "B4"]),
        (2,  2, ["A1", "D2", "A2", "F#3", "D4"], ["D4", "F#4", "A4", "F#4"]),
        (4,  2, ["A1", "A2", "E3", "C#4", "E4"], ["E4", "A4", "C#5", "A4"]),
        (6,  2, ["G#1","E2", "B2", "E3",  "B3"], ["B3", "E4", "G#4", "E4"]),
        (8,  2, ["F#1","F#2","C#3","A3",  "E4"], ["F#3","C#4", "A4", "G#4"]),
        (10, 2, ["D1", "D2", "A2", "F#3", "A3"], ["D3", "A3", "F#4", "E4"]),
        (12, 2, ["B1", "B2", "F#3","D4",  "A3"], ["B3", "D4", "F#4", "A4"]),
        (14, 2, ["E1", "E2", "B2", "A3",  "E4"], ["E3", "B3", "E4", "G#4"]),
        (16, 2, ["A1", "A2", "E3", "C#4", "E4"], ["A3", "C#4", "E4", "A4"]),
        (18, 2, ["D1", "D2", "A2", "F#3", "C#4"],["D4", "F#4", "A4", "C#5"]),
        (20, 2, ["F#1","F#2","C#3","A3",  "E4"], ["F#3","C#4", "A4", "E4"]),
        (22, 2, ["D1", "D2", "A2", "F#3", "D4"], ["D3", "A3", "F#4", "D4"]),
        (24, 2, ["E1", "E2", "B2", "G#3", "E4"], ["E3", "B3", "G#4", "E4"]),
        (26, 2, ["A1", "A2", "E3", "C#4", "E4"], ["A3", "E4", "C#5", "A4"]),
    ]

    for idx, (b0, nb, st_ch, cel_notes) in enumerate(wide_stanza):
        t0 = b0 * BAR
        # Wide panoramic muted strings (spanning full stereo field -0.78 to +0.78)
        _add_chord_strings(buf, st_ch, t0, nb * BAR - 0.25, vel=0.44, attack=1.6, release=2.4,
                           pans=[-0.78, -0.40, 0.0, 0.42, 0.78], seed=7000 + idx * 23)
        # Slower half-time celesta lullaby (one tender note every 2 beats!)
        for k, cn in enumerate(cel_notes):
            vel = 0.46 if k == 0 else 0.36
            mix_stereo(buf, synth_celesta(cn, dur=3.8, vel=vel, seed=7300 + idx * 11 + k),
                       t0 + k * 2.0, pan=-0.22 + 0.14 * k, wrap=True)
        # Gentle luminous glass harmonica bloom on key resolutions
        if idx in (0, 5, 8, 13):
            mix_stereo(buf, synth_glass("E5" if idx in (0, 8) else "A4", 7.5, vel=0.28, attack=1.8, release=3.6, seed=7500 + idx),
                       t0 + 1.0, pan=0.35 if idx % 2 == 0 else -0.35, wrap=True)

    # Distant alpine horn answering the lullaby from across the high snowy peaks (3 tender calls in A major!)
    horn_phrases = [
        # Answer 1 (over F#m -> D, bars 8-11)
        [(33.0, "E3", 3.5, 0.50), (37.0, "F#3", 2.8, 0.46), (40.2, "A3", 5.4, 0.54)],
        # Answer 2 (over A -> D, bars 16-19)
        [(65.0, "C#4", 3.2, 0.48), (68.8, "B3", 2.6, 0.44), (72.0, "A3", 5.8, 0.54)],
        # Answer 3 (over E -> A resolution, bars 24-27)
        [(97.5, "E3", 3.4, 0.48), (101.4, "B3", 2.8, 0.46), (104.6, "A3", 5.8, 0.56)],
    ]
    for p_i, phrase in enumerate(horn_phrases):
        side = 0.56 if p_i % 2 == 0 else -0.56
        for n_i, (th, nt, dh, vh) in enumerate(phrase):
            h = synth_alpine_horn(nt, dh, vel=vh, attack=0.52, release=2.0, seed=7700 + p_i * 10 + n_i)
            mix_stereo(buf, h, th, pan=side, gain=0.88, wrap=True)
            mix_stereo(buf, h, th + 2.4, pan=-side * 0.85, gain=0.18, wrap=True)

    # Soft resonant A-major bells anchoring the wide space
    mix_stereo(buf, synth_soft_bell("A2", 8.0, vel=0.28, major=True, seed=7901), 0.0, pan=-0.45, wrap=True)
    mix_stereo(buf, synth_soft_bell("E2", 8.0, vel=0.24, major=True, seed=7902), 56.0, pan=0.45, wrap=True)
    mix_stereo(buf, synth_soft_bell("A2", 8.0, vel=0.26, major=True, seed=7903), 104.0, pan=0.0, wrap=True)

    ir = make_stereo_ir(rt60=4.6, predelay_ms=30.0, dark_hz=3100.0, width=0.96, seed=77)
    wet = apply_reverb(buf, ir, wet=0.46, circular=True)
    return master_and_write_wav(os.path.join(OUT_DIR, "keeper.wav"), wet, target_rms_db=-21.5, peak_ceiling_db=-4.5, is_loop=True)


# -------------------------------------------------------------------------
# 8. door_opens.wav — 6.0 s EXACT, NOT looped
#    Six soft bronze clicks in a row, then ONE deep warm chord in A major.
# -------------------------------------------------------------------------
def compose_door_opens():
    dur = 6.0
    buf = np.zeros((int(dur * SR), 2), dtype=np.float32)

    # Six soft bronze dial clicks in a deliberate row (t = 0.20, 0.58, 0.96, 1.34, 1.72, 2.10 s)
    # Subtle rising harmonic bronze resonances culminating on the 6th unlocking click
    click_pitches = [0.89, 0.94, 1.00, 1.06, 1.12, 1.26]
    click_pans = [-0.28, -0.17, -0.06, 0.06, 0.17, 0.28]
    for i in range(6):
        tc = 0.20 + i * 0.38
        vel = 0.56 if i < 5 else 0.72
        clk = synth_bronze_click(pitch_scale=click_pitches[i], vel=vel, seed=8000 + i * 7)
        mix_stereo(buf, clk, tc, pan=click_pans[i], gain=0.85, wrap=False)

    # One deep, warm, luminous A-major chord blooming at t = 2.45 s and decaying naturally to silence by 6.0 s
    t_ch = 2.45
    _add_chord_strings(buf, ["A1", "E2", "A2", "C#3", "E3", "A3"], t_ch, 1.95, vel=0.68,
                       attack=0.45, release=1.45, pans=[-0.60, -0.35, -0.12, 0.14, 0.38, 0.62],
                       seed=8100, wrap=False)
    # Warm celesta + bowed glass harmonic crown on A major
    mix_stereo(buf, synth_celesta("C#4", dur=2.2, vel=0.52, seed=8201), t_ch + 0.08, pan=-0.22, wrap=False)
    mix_stereo(buf, synth_celesta("E4",  dur=2.2, vel=0.50, seed=8202), t_ch + 0.14, pan=0.22, wrap=False)
    mix_stereo(buf, synth_glass("A4", 1.5, vel=0.42, attack=0.50, release=1.4, seed=8203), t_ch + 0.12, pan=0.0, wrap=False)
    # Soft warm A-major bronze bell resonant bloom
    mix_stereo(buf, synth_soft_bell("A2", 3.4, vel=0.50, major=True, seed=8204), t_ch + 0.02, pan=0.0, wrap=False)

    ir = make_stereo_ir(rt60=2.4, predelay_ms=16.0, dark_hz=3200.0, width=0.85, seed=88)
    wet = apply_reverb(buf, ir, wet=0.38, circular=False)
    return master_and_write_wav(os.path.join(OUT_DIR, "door_opens.wav"), wet, target_rms_db=-19.0, peak_ceiling_db=-3.8, is_loop=False)


def main():
    tracks = [
        ("pass.wav",       compose_pass),
        ("dome.wav",       compose_dome),
        ("chart.wav",      compose_chart),
        ("alignment.wav",  compose_alignment),
        ("bridge.wav",     compose_bridge),
        ("vault.wav",      compose_vault),
        ("keeper.wav",     compose_keeper),
        ("door_opens.wav", compose_door_opens),
    ]
    for name, fn in tracks:
        peak_db, seam, dur = fn()
        print(f"  ✓ {name:16s}  dur={dur:6.2f}s  peak={peak_db:6.2f} dB  seam={seam:.5f}")


if __name__ == "__main__":
    main()
