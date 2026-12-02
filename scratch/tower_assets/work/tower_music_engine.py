#!/usr/bin/env python3
"""
Tower Path Acoustic Observatory Music Engine (48 kHz stereo, pure NumPy)
========================================================================
Physical-modeling chamber instruments for a winter night in a ruined alpine observatory:
- Bowed crystal glasses / glass harmonica
- Warm wooden-body celesta
- Small muted string ensemble (con sordino: violin, viola, cello, contrabass; sostenuto, walking, tremolo, spiccato)
- Distant alpine horn (natural horn in A with mountain valley warmth)
- Very soft low observatory bronze bells (minor & major tierce tuning)
- Organic winter mountain wind, faint cold dome metal creaks, 1971 quake/sand/fire texture, bronze vault clicks
- Circular stereo FFT room/hall/mountain convolution reverb (mathematically click-free seamless loops)
"""

import math
import wave
import numpy as np

SR = 48000


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def note_to_midi(name: str) -> int:
    """Convert e.g. 'A3', 'C#4', 'Bb2' to MIDI note number."""
    base = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[name[0].upper()]
    idx = 1
    if len(name) > 2 and name[1] in ("#", "b"):
        base += 1 if name[1] == "#" else -1
        idx = 2
    octv = int(name[idx:])
    return (octv + 1) * 12 + base


def _one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    """Fast vectorized FFT low-pass filter (smooth 2nd-order Butterworth magnitude)."""
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    H = 1.0 / (1.0 + (freqs / max(cutoff_hz, 1.0)) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * H, n=n).astype(np.float32)


def _bandpass_fft(x: np.ndarray, lo_hz: float, hi_hz: float, order: int = 2) -> np.ndarray:
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    h_lp = 1.0 / (1.0 + (freqs / max(hi_hz, 1.0)) ** (2 * order))
    h_hp = 1.0 / (1.0 + (max(lo_hz, 0.5) / np.maximum(freqs, 0.1)) ** (2 * order))
    h_hp[0] = 0.0
    return np.fft.irfft(np.fft.rfft(x) * (h_lp * h_hp), n=n).astype(np.float32)


def _pan_gains(pan: float):
    """Equal-power stereo pan in [-1, 1]."""
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (math.pi * 0.25)
    return math.cos(ang), math.sin(ang)


def mix_stereo(buf: np.ndarray, sig: np.ndarray, start_s: float, pan: float = 0.0,
               gain: float = 1.0, wrap: bool = True):
    """Mix mono or stereo signal into stereo buffer buf[N, 2] with optional circular wrap-around."""
    N = buf.shape[0]
    i0 = int(round(start_s * SR))
    if sig.ndim == 1:
        gl, gr = _pan_gains(pan)
        st = np.column_stack([sig * (gain * gl), sig * (gain * gr)]).astype(np.float32)
    else:
        st = (sig * gain).astype(np.float32)
    L = st.shape[0]
    if wrap:
        i0 = i0 % N
        if i0 + L <= N:
            buf[i0:i0 + L] += st
        else:
            first = N - i0
            buf[i0:N] += st[:first]
            rem = L - first
            # Handle signals even longer than N safely
            pos = 0
            while rem > 0:
                chunk = min(rem, N)
                buf[:chunk] += st[first + pos:first + pos + chunk]
                pos += chunk
                rem -= chunk
    else:
        if i0 >= N or i0 + L <= 0:
            return
        s0 = max(0, -i0)
        d0 = max(0, i0)
        cnt = min(L - s0, N - d0)
        buf[d0:d0 + cnt] += st[s0:s0 + cnt]


# -------------------------------------------------------------------------
# 1. BOWED CRYSTAL GLASS / GLASS HARMONICA
# -------------------------------------------------------------------------

def synth_glass(note, dur: float, vel: float = 0.65, attack: float = 0.55,
                release: float = 2.6, seed: int = 1) -> np.ndarray:
    """Bowed crystal glass / Franklin glass harmonica: luminous pure fundamental + faint rim shimmer."""
    rng = np.random.default_rng(seed)
    f0 = midi_to_hz(note_to_midi(note) if isinstance(note, str) else note)
    total = dur + release
    n = int(round(total * SR))
    t = np.arange(n, dtype=np.float32) / SR

    # Subtle natural wet-finger pitch drift & micro-tremolo
    drift = 1.0 + 0.0007 * np.sin(2 * math.pi * (0.28 + rng.uniform(0, 0.14)) * t + rng.uniform(0, 6.28))
    # Dual very slightly detuned crystal modes for living beating shimmer
    ph1 = 2 * math.pi * f0 * np.cumsum(drift) / SR
    ph2 = 2 * math.pi * (f0 * 1.00085) * np.cumsum(drift) / SR

    # Crystal glass partials: pure fundamental + faint 2.756 rim mode + subtle 2nd harmonic
    env_main = np.ones(n, dtype=np.float32)
    na = max(1, int(attack * SR))
    nr = max(1, int(release * SR))
    if na < n:
        env_main[:na] = 0.5 - 0.5 * np.cos(math.pi * np.linspace(0, 1, na, dtype=np.float32))
    # Gentle breathing sustain swell
    sustain_swell = 0.90 + 0.10 * np.sin(math.pi * np.clip(t / max(dur, 0.1), 0, 1))
    env_main *= sustain_swell
    # Exponential crystal ring-down during release
    rel_start = max(0, n - nr)
    tr = np.linspace(0, release, n - rel_start, dtype=np.float32)
    env_main[rel_start:] *= np.exp(-3.2 * tr / max(release, 0.1)) * (np.maximum(0.0, np.cos(0.5 * math.pi * np.clip(tr / release, 0, 1))) ** 0.3)

    body = (0.72 * np.sin(ph1) + 0.28 * np.sin(ph2 + 0.4)) * env_main
    # Delicate crystal glass rim overtone (decays faster)
    p_rim = np.sin(2 * math.pi * (f0 * 2.756) * t + rng.uniform(0, 6.28)) * np.exp(-2.2 * t / max(dur, 0.5)) * env_main * 0.055
    p_oct = np.sin(2 * math.pi * (f0 * 2.001) * t + 0.9) * env_main * 0.045

    # Soft wet-finger glass friction whisper during attack/bowing
    noise = rng.standard_normal(n).astype(np.float32)
    friction = _bandpass_fft(noise, min(f0 * 2.2, 1600), min(f0 * 4.5, 4200), order=2)
    f_env = np.exp(-1.8 * t / max(attack * 2.5, 0.5)) * env_main
    sig = (body + p_rim + p_oct + 0.014 * friction * f_env) * (0.28 * vel)
    return sig.astype(np.float32)


# -------------------------------------------------------------------------
# 2. CELESTA (WARM FELT HAMMER ON STEEL BAR + WOODEN RESONATOR)
# -------------------------------------------------------------------------

def synth_celesta(note, dur: float = 2.6, vel: float = 0.7, seed: int = 2) -> np.ndarray:
    """Intimate antique celesta: soft felt thump, crystalline bell fundamental, warm wooden box."""
    rng = np.random.default_rng(seed)
    f0 = midi_to_hz(note_to_midi(note) if isinstance(note, str) else note)
    n = int(round((dur + 1.8) * SR))
    t = np.arange(n, dtype=np.float32) / SR

    # Soft felt attack (6 ms)
    att = 1.0 - np.exp(-t / 0.005)
    # Partials typical of Mustel celesta steel plates over wooden resonators
    partials = [
        (1.000, 1.00, 1.45),
        (2.001, 0.19, 3.10),
        (3.004, 0.065, 5.20),
        (4.018, 0.028, 7.80),
        (5.985, 0.012, 11.5),
    ]
    sig = np.zeros(n, dtype=np.float32)
    for ratio, amp, decay in partials:
        if f0 * ratio > 15000:
            continue
        ph = rng.uniform(0, 2 * math.pi)
        # Subtle warmth: higher notes decay slightly faster
        d_rate = decay * (0.75 + 0.25 * (f0 / 523.0) ** 0.5)
        sig += amp * np.sin(2 * math.pi * (f0 * ratio) * t + ph) * np.exp(-d_rate * t)

    # Felt hammer mechanical thump (warm woody transient)
    thump_n = rng.standard_normal(n).astype(np.float32)
    thump = _bandpass_fft(thump_n, 220, 1100, order=2) * np.exp(-t / 0.016) * 0.09

    # Tail fade to strict zero
    fade = np.ones(n, dtype=np.float32)
    nf = int(0.25 * SR)
    fade[-nf:] = 0.5 + 0.5 * np.cos(math.pi * np.linspace(0, 1, nf, dtype=np.float32))
    out = (sig * att + thump) * fade * (0.26 * vel)
    return _one_pole_lp(out, 6200.0)


# -------------------------------------------------------------------------
# 3. SMALL MUTED STRING GROUP (CON SORDINO)
# -------------------------------------------------------------------------

def synth_muted_string(note, dur: float, vel: float = 0.65, attack: float = 0.65,
                       release: float = 1.2, tremolo: bool = False,
                       spiccato: bool = False, seed: int = 3) -> np.ndarray:
    """Con sordino chamber string section (3 slightly detuned bowed voices with wooden body formants)."""
    rng = np.random.default_rng(seed)
    f0 = midi_to_hz(note_to_midi(note) if isinstance(note, str) else note)
    if spiccato:
        attack = 0.025
        release = 0.22
    total = dur + release
    n = int(round(total * SR))
    t = np.arange(n, dtype=np.float32) / SR

    # Con sordino harmonic weights (mute damps harsh upper harmonics > 7)
    max_h = min(14, int(5200.0 / max(f0, 40.0)))
    sig = np.zeros(n, dtype=np.float32)

    # 3 ensemble players slightly detuned in pitch & vibrato phase
    detunes = [-4.2, 0.0, 4.6] if not spiccato else [-2.5, 2.8]
    for v_i, cents in enumerate(detunes):
        fv = f0 * (2.0 ** (cents / 1200.0))
        vib_rate = 4.6 + rng.uniform(-0.35, 0.35)
        vib_depth = 0.0028 if not spiccato else 0.0008
        # Vibrato blooms gently after bow catches string
        vib_env = np.clip((t - attack * 0.5) / 0.8, 0.0, 1.0)
        freq_t = fv * (1.0 + vib_depth * vib_env * np.sin(2 * math.pi * vib_rate * t + rng.uniform(0, 6.28)))
        phase = 2 * math.pi * np.cumsum(freq_t) / SR
        v_sig = np.zeros(n, dtype=np.float32)
        for h in range(1, max_h + 1):
            # Bowed string sawtooth rolloff softened by mute (1 / h^1.35) + wood formant bump
            fh = fv * h
            formant = 1.0 + 0.55 * math.exp(-((fh - 460.0) / 220.0) ** 2) + 0.30 * math.exp(-((fh - 1150.0) / 380.0) ** 2)
            mute_cut = 1.0 / (1.0 + (fh / 1850.0) ** 2.4)
            amp = (1.0 / (h ** 1.32)) * formant * mute_cut
            v_sig += amp * np.sin(h * phase + rng.uniform(0, 6.28))
        sig += v_sig / len(detunes)

    # Subtle bow-hair rosin air
    rosin = _bandpass_fft(rng.standard_normal(n).astype(np.float32), max(f0 * 1.5, 450), 2600, order=2)
    sig += rosin * (0.032 if tremolo else 0.018)

    # Envelope
    env = np.ones(n, dtype=np.float32)
    na = max(1, int(attack * SR))
    nr = max(1, int(release * SR))
    if na < n:
        env[:na] = 0.5 - 0.5 * np.cos(math.pi * np.linspace(0, 1, na, dtype=np.float32))
    rel_start = max(0, n - nr)
    tr = np.linspace(0, 1, n - rel_start, dtype=np.float32)
    env[rel_start:] *= np.maximum(0.0, 0.5 + 0.5 * np.cos(math.pi * tr)) ** 1.4

    if spiccato:
        # Short crisp bowed bounce
        env *= np.exp(-3.8 * t / max(dur + 0.08, 0.1))

    if tremolo:
        # Unmeasured delicate high string tremolo (~11-13 Hz soft bow-reversal shimmer)
        tr_rate = 11.4 + rng.uniform(-0.8, 0.8)
        tr_mod = 0.78 + 0.22 * np.sin(2 * math.pi * tr_rate * t + rng.uniform(0, 6.28))
        tr_mod *= 0.88 + 0.12 * np.sin(2 * math.pi * 0.43 * t + rng.uniform(0, 6.28))
        env *= tr_mod

    out = sig * env * (0.24 * vel)
    return _one_pole_lp(out, 2400.0 if not tremolo else 3400.0)


# -------------------------------------------------------------------------
# 4. DISTANT ALPINE HORN (ALPHORN / NATURAL HORN IN A)
# -------------------------------------------------------------------------

def synth_alpine_horn(note, dur: float, vel: float = 0.65, attack: float = 0.38,
                      release: float = 1.4, seed: int = 4) -> np.ndarray:
    """Warm, noble distant alpine wooden horn: mellow low-passed brass harmonic series."""
    rng = np.random.default_rng(seed)
    f0 = midi_to_hz(note_to_midi(note) if isinstance(note, str) else note)
    total = dur + release
    n = int(round(total * SR))
    t = np.arange(n, dtype=np.float32) / SR

    # Gentle natural pitch scoop on attack (authentic horn lip-settle)
    scoop = 1.0 - 0.008 * np.exp(-t / 0.11)
    vib = 1.0 + 0.0022 * np.clip((t - 0.5) / 1.0, 0, 1) * np.sin(2 * math.pi * 4.2 * t + rng.uniform(0, 6.28))
    phase = 2 * math.pi * f0 * np.cumsum(scoop * vib) / SR

    # Warm wooden-bore Alphorn harmonic profile (rich 1st-4th, softly rolled off above 1000 Hz)
    weights = [1.0, 0.78, 0.54, 0.34, 0.18, 0.09, 0.04, 0.015]
    sig = np.zeros(n, dtype=np.float32)
    # Brightness swells gently with breath dynamics
    breath = np.maximum(0.0, np.sin(math.pi * np.clip(t / max(dur, 0.2), 0, 1))) ** 0.55
    for idx, w in enumerate(weights):
        h = idx + 1
        # Higher harmonics bloom slightly more at peak breath
        dyn = np.maximum(0.0, 0.55 + 0.45 * breath) ** (idx * 0.45)
        sig += w * dyn * np.sin(h * phase + 0.12 * idx)

    # Subtle distant air breath noise
    air = _bandpass_fft(rng.standard_normal(n).astype(np.float32), 260, 1100, order=2) * 0.015

    env = np.ones(n, dtype=np.float32)
    na = max(1, int(attack * SR))
    nr = max(1, int(release * SR))
    if na < n:
        env[:na] = 0.5 - 0.5 * np.cos(math.pi * np.linspace(0, 1, na, dtype=np.float32))
    rel_start = max(0, n - nr)
    tr = np.linspace(0, 1, n - rel_start, dtype=np.float32)
    env[rel_start:] *= np.maximum(0.0, 0.5 + 0.5 * np.cos(math.pi * tr)) ** 1.3
    # Natural gentle musical arch
    arch = 0.76 + 0.24 * np.sin(math.pi * np.clip(t / max(dur, 0.2), 0, 1))

    out = (sig + air) * env * arch * (0.20 * vel)
    # Distant alpine air absorption (rolls off > 1350 Hz)
    return _one_pole_lp(out, 1350.0)


# -------------------------------------------------------------------------
# 5. VERY SOFT LOW OBSERVATORY BELL (DISTANT WOOL-MALLET BRONZE)
# -------------------------------------------------------------------------

def synth_soft_bell(note, dur: float = 6.5, vel: float = 0.45, major: bool = False, seed: int = 5) -> np.ndarray:
    """Soft distant low bronze bell struck with wool mallet (no harsh metallic clang)."""
    rng = np.random.default_rng(seed)
    f0 = midi_to_hz(note_to_midi(note) if isinstance(note, str) else note)
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR

    tierce = 1.2599 if major else 1.1892  # major 3rd in A major, minor 3rd in A minor
    partials = [
        (0.500, 0.55, 0.42),   # warm deep hum tone
        (1.000, 1.00, 0.65),   # prime
        (tierce, 0.24, 1.05),  # tierce
        (1.498, 0.22, 1.35),   # quint
        (2.000, 0.30, 1.75),   # nominal
        (2.996, 0.06, 2.80),   # upper shimmer
    ]
    att = 1.0 - np.exp(-t / 0.028)  # soft felt/wool mallet
    sig = np.zeros(n, dtype=np.float32)
    for ratio, amp, dec in partials:
        ph = rng.uniform(0, 2 * math.pi)
        # Tiny beating doublet for real cast bronze asymmetry
        sig += amp * (0.72 * np.sin(2 * math.pi * f0 * ratio * t + ph)
                      + 0.28 * np.sin(2 * math.pi * (f0 * ratio * 1.0014) * t + ph + 1.1)) * np.exp(-dec * t)

    fade = np.ones(n, dtype=np.float32)
    nf = int(0.5 * SR)
    fade[-nf:] = 0.5 + 0.5 * np.cos(math.pi * np.linspace(0, 1, nf, dtype=np.float32))
    out = sig * att * fade * (0.20 * vel)
    return _one_pole_lp(out, 1800.0)


# -------------------------------------------------------------------------
# 6. ORGANIC TEXTURES: ALPINE WIND, METAL CREAK, 1971 QUAKE/SAND, BRONZE CLICK
# -------------------------------------------------------------------------

def synth_alpine_wind_loop(dur_s: float, intensity: float = 0.14, seed: int = 10) -> np.ndarray:
    """Seamlessly looping stereo mountain-pass winter wind (periodic Fourier envelope -> zero seam!)."""
    rng = np.random.default_rng(seed)
    N = int(round(dur_s * SR))
    t = np.arange(N, dtype=np.float32) / SR
    out = np.zeros((N, 2), dtype=np.float32)
    for ch in range(2):
        white = rng.standard_normal(N).astype(np.float32)
        # Periodic FFT filtering guarantees 100% circular continuity across t=0 / t=dur_s!
        low_gust = _bandpass_fft(white, 140, 440, order=2)
        mid_howl = _bandpass_fft(rng.standard_normal(N).astype(np.float32), 420, 920, order=3)
        snow_air = _bandpass_fft(rng.standard_normal(N).astype(np.float32), 1600, 3800, order=2)
        # Strictly integer-cycle slow gusts so start == end
        ph1 = ch * 1.3
        g1 = 0.55 + 0.45 * np.sin(2 * math.pi * (3.0 / dur_s) * t + ph1)
        g2 = 0.50 + 0.50 * np.sin(2 * math.pi * (5.0 / dur_s) * t + 1.9 + ch * 0.9)
        g3 = 0.60 + 0.40 * np.sin(2 * math.pi * (2.0 / dur_s) * t + 0.6)
        out[:, ch] = (0.72 * low_gust * g1 + 0.24 * mid_howl * g2 + 0.08 * snow_air * g3) * intensity
    return out


def synth_metal_creak(dur: float = 2.4, vel: float = 0.22, seed: int = 20) -> np.ndarray:
    """Subtle distant cold copper/iron dome thermal contraction creak (stick-slip modal resonance)."""
    rng = np.random.default_rng(seed)
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR
    # Slow downward pitch glide of an expanding/contracting iron rib
    f_base = rng.uniform(145.0, 240.0)
    glide = f_base * (1.0 - 0.12 * (t / dur) + 0.025 * np.sin(2 * math.pi * 2.1 * t))
    ph = 2 * math.pi * np.cumsum(glide) / SR
    # Stick-slip micro-pulses
    pulse = np.clip(0.5 + 0.5 * np.sin(2 * math.pi * (11.0 + 4.0 * np.sin(2 * math.pi * 0.8 * t)) * t), 0, 1) ** 1.6
    sig = (0.65 * np.sin(ph) + 0.35 * np.sin(2.41 * ph + 0.6) + 0.18 * np.sin(3.87 * ph)) * pulse
    env = np.maximum(0.0, np.sin(math.pi * (t / dur))) ** 1.8
    out = _bandpass_fft(sig * env, 110, 950, order=2) * (0.14 * vel)
    return out.astype(np.float32)


def synth_1971_cataclysm_loop(dur_s: float, intensity: float = 0.16, seed: int = 30) -> np.ndarray:
    """Subtle stereo earthquake rumble + red sandstorm + distant fire crackle under bridge.wav."""
    rng = np.random.default_rng(seed)
    N = int(round(dur_s * SR))
    t = np.arange(N, dtype=np.float32) / SR
    out = np.zeros((N, 2), dtype=np.float32)
    for ch in range(2):
        rumble = _bandpass_fft(rng.standard_normal(N).astype(np.float32), 34, 105, order=2)
        sand = _bandpass_fft(rng.standard_normal(N).astype(np.float32), 550, 2400, order=2)
        # Integer-cycle swells so it loops seamlessly
        q_env = 0.45 + 0.55 * (0.5 + 0.5 * np.sin(2 * math.pi * (2.0 / dur_s) * t + ch * 0.5)) ** 1.4
        s_env = 0.55 + 0.45 * np.sin(2 * math.pi * (4.0 / dur_s) * t + 1.1 + ch * 1.2)
        out[:, ch] = (0.78 * rumble * q_env + 0.18 * sand * s_env) * intensity
    # Subtle distant fire ember crackles (very soft, tucked deep behind strings)
    for k in range(38):
        pos = int(rng.integers(0, N - 400))
        clen = int(rng.integers(60, 180))
        pop = rng.standard_normal(clen).astype(np.float32) * np.exp(-np.linspace(0, 7, clen, dtype=np.float32))
        pop = _bandpass_fft(pop, 900, 3200, order=1) * (0.045 * intensity)
        ch = int(rng.integers(0, 2))
        out[pos:pos + clen, ch] += pop
    return out


def synth_bronze_click(pitch_scale: float = 1.0, vel: float = 0.72, seed: int = 40) -> np.ndarray:
    """Soft antique bronze vault dial click: tactile mechanical detent + tiny warm bronze ring."""
    rng = np.random.default_rng(seed)
    dur = 0.34
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR
    # Mechanical bronze tumbler detent transient (two micro-impacts 8 ms apart)
    imp1 = rng.standard_normal(n).astype(np.float32) * np.exp(-t / 0.0045)
    t2 = np.maximum(0.0, t - 0.009)
    imp2 = (t >= 0.009) * rng.standard_normal(n).astype(np.float32) * np.exp(-t2 / 0.007)
    mech = _bandpass_fft(imp1 * 0.85 + imp2 * 0.55, 650, 3400, order=2)
    # Warm resonant bronze housing ring (A-major harmonic kinship!)
    f1 = 440.0 * pitch_scale
    ring = (
        0.55 * np.sin(2 * math.pi * f1 * t) * np.exp(-t / 0.075)
        + 0.32 * np.sin(2 * math.pi * (f1 * 1.498) * t + 0.5) * np.exp(-t / 0.055)
        + 0.18 * np.sin(2 * math.pi * (f1 * 2.24) * t + 1.2) * np.exp(-t / 0.032)
        + 0.10 * np.sin(2 * math.pi * (f1 * 3.12) * t + 2.1) * np.exp(-t / 0.018)
    )
    body_thud = np.sin(2 * math.pi * (165.0 * pitch_scale) * t) * np.exp(-t / 0.020) * 0.35
    out = (0.55 * mech + 0.28 * ring + body_thud) * vel
    return _one_pole_lp(out, 4600.0)


# -------------------------------------------------------------------------
# 7. CIRCULAR STEREO FFT CONVOLUTION REVERB (ZERO-SEAM LOOPS + NON-LOOP)
# -------------------------------------------------------------------------

def make_stereo_ir(rt60: float = 3.6, predelay_ms: float = 24.0, dark_hz: float = 2800.0,
                   width: float = 0.85, seed: int = 100) -> np.ndarray:
    """Generates a natural, lush acoustic room/observatory/alpine stereo impulse response."""
    rng = np.random.default_rng(seed)
    ir_len = int(round(min(rt60 * 1.25, 6.5) * SR))
    t = np.arange(ir_len, dtype=np.float32) / SR
    ir = np.zeros((ir_len, 2), dtype=np.float32)

    # Exponential RT60 decay envelope (-60 dB at rt60)
    tau = rt60 / 6.907755
    env = np.exp(-t / tau)
    # Smooth onset after predelay
    pd = int(round(predelay_ms * 0.001 * SR))
    ramp = int(round(0.035 * SR))
    env[:pd] = 0.0
    if pd + ramp < ir_len:
        env[pd:pd + ramp] *= np.linspace(0, 1, ramp, dtype=np.float32) ** 1.5

    # Early reflections (stone dome / timber chamber / alpine valley echoes)
    early_ms = [18, 29, 43, 61, 79, 103, 134, 172]
    for idx, ems in enumerate(early_ms):
        ep = int(round(ems * 0.001 * SR))
        if ep < ir_len:
            amp = 0.36 * (0.82 ** idx)
            pan = (-1.0 if idx % 2 == 0 else 1.0) * (0.4 + 0.5 * (idx / len(early_ms)))
            gl, gr = _pan_gains(pan * width)
            ir[ep, 0] += amp * gl * rng.choice([-1.0, 1.0])
            ir[ep, 1] += amp * gr * rng.choice([-1.0, 1.0])

    # Diffuse late tail (decorrelated stereo)
    n_l = rng.standard_normal(ir_len).astype(np.float32) * env
    n_r = rng.standard_normal(ir_len).astype(np.float32) * env
    # Slightly cross-blend for cohesive stereo width
    mid = 0.5 * (n_l + n_r)
    side = 0.5 * (n_l - n_r) * width
    ir[:, 0] += _one_pole_lp(mid + side, dark_hz) * 0.06
    ir[:, 1] += _one_pole_lp(mid - side, dark_hz) * 0.06

    # Fade end of IR cleanly to 0
    nf = min(int(0.25 * SR), ir_len // 4)
    ir[-nf:, :] *= np.linspace(1, 0, nf, dtype=np.float32)[:, None]
    # Normalize IR energy cleanly
    rms = float(np.sqrt(np.mean(ir ** 2)) + 1e-9)
    ir /= (rms * 18.0)
    return ir


def apply_reverb(dry: np.ndarray, ir: np.ndarray, wet: float = 0.36, circular: bool = True) -> np.ndarray:
    """Applies stereo FFT convolution reverb. circular=True wraps tail seamlessly for loops!"""
    N = dry.shape[0]
    M = ir.shape[0]
    wet_sig = np.zeros_like(dry, dtype=np.float32)
    if circular:
        # Circular convolution of length N (M <= N) -> mathematically 100% seamless loop!
        ir_pad = np.zeros((N, 2), dtype=np.float32)
        use = min(M, N)
        ir_pad[:use] = ir[:use]
        for ch in range(2):
            W = np.fft.rfft(dry[:, ch]) * np.fft.rfft(ir_pad[:, ch])
            wet_sig[:, ch] = np.fft.irfft(W, n=N).astype(np.float32)
    else:
        nfft = 1 << int(math.ceil(math.log2(N + M)))
        for ch in range(2):
            W = np.fft.rfft(dry[:, ch], n=nfft) * np.fft.rfft(ir[:, ch], n=nfft)
            wet_sig[:, ch] = np.fft.irfft(W, n=nfft)[:N].astype(np.float32)
    return (dry * (1.0 - 0.35 * wet) + wet_sig * wet).astype(np.float32)


def master_and_write_wav(path: str, stereo: np.ndarray, target_rms_db: float = -22.5,
                         peak_ceiling_db: float = -4.2, is_loop: bool = True):
    """Gentle acoustic mastering: DC remove, RMS target, transparent soft-knee limiter, 48 kHz 16-bit WAV."""
    x = stereo.astype(np.float64)
    assert np.isfinite(x).all(), f"Non-finite audio samples detected before mastering {path}"
    # Remove any DC offset
    x -= np.mean(x, axis=0, keepdims=True)
    # Gentle sub-25 Hz high-pass (only preserves clean bass)
    N = x.shape[0]
    freqs = np.fft.rfftfreq(N, 1.0 / SR)
    hp = 1.0 / (1.0 + (24.0 / np.maximum(freqs, 0.1)) ** 4)
    hp[0] = 0.0
    for ch in range(2):
        x[:, ch] = np.fft.irfft(np.fft.rfft(x[:, ch]) * hp, n=N)

    # Scale to target RMS
    rms = float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    cur_rms_db = 20.0 * math.log10(rms)
    gain = 10.0 ** ((target_rms_db - cur_rms_db) / 20.0)
    x *= gain

    # Cap peak strictly below peak_ceiling_db (always safely below -3.0 dB!)
    ceil_lin = 10.0 ** (peak_ceiling_db / 20.0)
    peak = float(np.max(np.abs(x)) + 1e-12)
    if peak > ceil_lin:
        x *= (ceil_lin / peak)

    # For non-loop sting, ensure clean 25 ms fade-out at exact end to prevent end click
    if not is_loop:
        nf = int(0.08 * SR)
        x[-nf:, :] *= np.linspace(1.0, 0.0, nf)[:, None] ** 1.5

    final_peak_db = 20.0 * math.log10(float(np.max(np.abs(x)) + 1e-12))
    seam = float(np.max(np.abs(x[-1] - x[0]))) if is_loop else 0.0

    pcm = np.clip(np.round(x * 32767.0), -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return final_peak_db, seam, N / float(SR)
