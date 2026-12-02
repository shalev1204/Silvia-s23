#!/usr/bin/env python3
"""
Tower Path Foley & Sound Effects Engine (34 dry, close-miked 48 kHz WAVs)
=========================================================================
All effects are original physical-modeling / modal / granular foley syntheses:
- 48,000 Hz 16-bit PCM WAV (mono for crisp close-miked dry foley; stereo for spacious loops/whooshes where helpful)
- Peak strictly below -3.0 dB (target -4.5 dB to -6.5 dB)
- Leading silence strictly < 50 ms (audible onset within 5-25 ms of sample 0)
- Zero music, zero voice, clean click-free starts/ends
- Circular periodic wrapping on all 3 loopable SFX (dome_turn_loop, ring_turn_loop, bridge_run_loop)
"""

import math
import os
import wave
import numpy as np

SR = 48000
OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sfx"))
os.makedirs(OUT_DIR, exist_ok=True)


# -------------------------------------------------------------------------
# DSP Primitives
# -------------------------------------------------------------------------

def bp(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    n = len(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    h_lp = 1.0 / (1.0 + (f / max(hi, 1.0)) ** (2 * order))
    h_hp = 1.0 / (1.0 + (max(lo, 0.5) / np.maximum(f, 0.1)) ** (2 * order))
    h_hp[0] = 0.0
    return np.fft.irfft(np.fft.rfft(x) * (h_lp * h_hp), n=n).astype(np.float32)


def lp(x: np.ndarray, cut: float, order: int = 2) -> np.ndarray:
    n = len(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    h = 1.0 / (1.0 + (f / max(cut, 1.0)) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x) * h, n=n).astype(np.float32)


def hp(x: np.ndarray, cut: float, order: int = 2) -> np.ndarray:
    n = len(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    h = 1.0 / (1.0 + (max(cut, 0.5) / np.maximum(f, 0.1)) ** (2 * order))
    h[0] = 0.0
    return np.fft.irfft(np.fft.rfft(x) * h, n=n).astype(np.float32)


def modal_ring(n: int, modes, seed: int = 1, attack_s: float = 0.002) -> np.ndarray:
    """Sum of exponentially decaying modal sinusoids: modes = [(freq_hz, amp, tau_s), ...]."""
    rng = np.random.default_rng(seed)
    t = np.arange(n, dtype=np.float32) / SR
    att = 1.0 - np.exp(-t / max(attack_s, 1e-4))
    y = np.zeros(n, dtype=np.float32)
    for freq, amp, tau in modes:
        if freq >= SR * 0.46:
            continue
        ph = float(rng.uniform(0, 2 * math.pi))
        y += amp * np.sin(2 * math.pi * freq * t + ph) * np.exp(-t / max(tau, 1e-4))
    return (y * att).astype(np.float32)


def add_at(buf: np.ndarray, sig: np.ndarray, t_s: float, gain: float = 1.0, wrap: bool = False):
    N = len(buf)
    i0 = int(round(t_s * SR))
    L = len(sig)
    if wrap:
        i0 = i0 % N
        if i0 + L <= N:
            buf[i0:i0 + L] += sig * gain
        else:
            k = N - i0
            buf[i0:N] += sig[:k] * gain
            rem = L - k
            pos = 0
            while rem > 0:
                c = min(rem, N)
                buf[:c] += sig[k + pos:k + pos + c] * gain
                pos += c
                rem -= c
    else:
        if i0 >= N or i0 + L <= 0:
            return
        s0 = max(0, -i0)
        d0 = max(0, i0)
        cnt = min(L - s0, N - d0)
        buf[d0:d0 + cnt] += sig[s0:s0 + cnt] * gain


def add_st(buf: np.ndarray, sig: np.ndarray, t_s: float, pan: float = 0.0, gain: float = 1.0, wrap: bool = False):
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (math.pi * 0.25)
    add_at(buf[:, 0], sig, t_s, gain * math.cos(ang), wrap=wrap)
    add_at(buf[:, 1], sig, t_s, gain * math.sin(ang), wrap=wrap)


def tiny_room(x: np.ndarray, rt60: float = 0.22, wet: float = 0.14, seed: int = 9) -> np.ndarray:
    """Ultra-short close-room reflection (keeps SFX dry & tactile while preventing sterile digital dryness)."""
    rng = np.random.default_rng(seed)
    m = int(rt60 * SR)
    t = np.arange(m, dtype=np.float32) / SR
    ir = rng.standard_normal(m).astype(np.float32) * np.exp(-t * 6.9 / max(rt60, 0.05))
    ir = lp(ir, 3200.0)
    ir /= (np.sqrt(np.mean(ir ** 2)) * 22.0 + 1e-9)
    nfft = 1 << int(math.ceil(math.log2(len(x) + m)))
    w = np.fft.irfft(np.fft.rfft(x, n=nfft) * np.fft.rfft(ir, n=nfft), n=nfft)[:len(x)]
    return (x + wet * w).astype(np.float32)


def write_sfx(filename: str, data: np.ndarray, target_peak_db: float = -4.5, is_loop: bool = False):
    """DC-clean, normalize strictly below -3 dB, ensure clean start/end, write 48 kHz 16-bit WAV."""
    x = np.asarray(data, dtype=np.float64)
    assert np.isfinite(x).all(), f"Non-finite sample in {filename}"
    if x.ndim == 1:
        x = x - np.mean(x)
        x = hp(x.astype(np.float32), 22.0, order=1).astype(np.float64)
        ch = 1
    else:
        x = x - np.mean(x, axis=0, keepdims=True)
        for c in range(2):
            x[:, c] = hp(x[:, c].astype(np.float32), 22.0, order=1).astype(np.float64)
        ch = 2

    if not is_loop:
        # Micro 4 ms fade-in and 25 ms fade-out so zero click at file boundaries
        n_in = min(int(0.004 * SR), len(x) // 8)
        n_out = min(int(0.028 * SR), len(x) // 4)
        fi = np.linspace(0.0, 1.0, n_in)
        fo = np.linspace(1.0, 0.0, n_out) ** 1.5
        if ch == 1:
            x[:n_in] *= fi
            x[-n_out:] *= fo
        else:
            x[:n_in, :] *= fi[:, None]
            x[-n_out:, :] *= fo[:, None]

    pk = float(np.max(np.abs(x)) + 1e-12)
    target_lin = 10.0 ** (target_peak_db / 20.0)
    x *= (target_lin / pk)

    # Double-check ceiling strictly < -3.0 dB
    peak_db = 20.0 * math.log10(float(np.max(np.abs(x)) + 1e-12))
    assert peak_db < -3.0, f"{filename} peak too hot: {peak_db}"

    pcm = np.clip(np.round(x * 32767.0), -32768, 32767).astype("<i2")
    out_path = os.path.join(OUT_DIR, filename)
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(ch)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return peak_db


# -------------------------------------------------------------------------
# FRAME (6)
# -------------------------------------------------------------------------

def sfx_iris_open():
    dur = 1.5; N = int(dur * SR); rng = np.random.default_rng(101)
    y = np.zeros(N, dtype=np.float32); t = np.arange(N, dtype=np.float32) / SR
    # Brass cam ring initial unlatch click at 0.015 s
    add_at(y, modal_ring(int(0.14 * SR), [(520, 0.7, 0.03), (1180, 0.5, 0.025), (2420, 0.35, 0.015)], seed=102), 0.012, 0.75)
    # 12 overlapping machined brass leaves sliding simultaneously in a rising mechanical sweep
    for k in range(12):
        t0 = 0.02 + k * 0.072 + rng.uniform(-0.008, 0.008)
        ld = 0.34 + rng.uniform(0.0, 0.12)
        ln = int(ld * SR); lt = np.arange(ln, dtype=np.float32) / SR
        # Sliding brass-on-brass friction + resonant plate scrape
        fr = bp(rng.standard_normal(ln).astype(np.float32), 1200 + k * 90, 4200 + k * 140, order=2)
        env = np.sin(math.pi * (lt / ld)) ** 1.2
        # Subtle stick-slip brass leaf rattle
        slip = 0.65 + 0.35 * np.sin(2 * math.pi * (28 + k * 3.1) * lt)
        ring = modal_ring(ln, [(860 + k * 48, 0.25, 0.07), (2150 + k * 95, 0.18, 0.045)], seed=110 + k)
        add_at(y, (fr * env * slip * 0.65 + ring * 0.40), t0, 0.36)
    # Heavy outer brass housing stop detent at 1.18 s
    add_at(y, modal_ring(int(0.28 * SR), [(310, 0.9, 0.065), (740, 0.55, 0.045), (1680, 0.35, 0.028)], seed=130), 1.16, 0.85)
    add_at(y, bp(rng.standard_normal(int(0.05 * SR)).astype(np.float32), 400, 2400) * np.exp(-np.linspace(0, 8, int(0.05 * SR))), 1.16, 0.65)
    return write_sfx("iris_open.wav", tiny_room(y, 0.18, 0.12, seed=101), -4.5)


def sfx_iris_close():
    dur = 1.2; N = int(dur * SR); rng = np.random.default_rng(141)
    y = np.zeros(N, dtype=np.float32)
    add_at(y, modal_ring(int(0.10 * SR), [(640, 0.6, 0.025), (1490, 0.4, 0.018)], seed=142), 0.010, 0.65)
    # 12 brass leaves converging inward (pitch drops slightly as aperture closes)
    for k in range(12):
        t0 = 0.018 + k * 0.058 + rng.uniform(-0.006, 0.006)
        ld = 0.26 + rng.uniform(0.0, 0.08)
        ln = int(ld * SR); lt = np.arange(ln, dtype=np.float32) / SR
        fr = bp(rng.standard_normal(ln).astype(np.float32), 2400 - k * 95, 5200 - k * 140, order=2)
        env = np.sin(math.pi * (lt / ld)) ** 1.1
        ring = modal_ring(ln, [(1420 - k * 52, 0.24, 0.055), (2750 - k * 85, 0.16, 0.035)], seed=150 + k)
        add_at(y, (fr * env * 0.68 + ring * 0.38), t0, 0.35)
    # Crisp final closure snap of all 12 brass blades seating shut at 0.88 s
    add_at(y, modal_ring(int(0.28 * SR), [(260, 1.0, 0.075), (610, 0.65, 0.05), (1540, 0.45, 0.03), (3200, 0.22, 0.018)], seed=170), 0.88, 0.95)
    add_at(y, bp(rng.standard_normal(int(0.04 * SR)).astype(np.float32), 600, 3600) * np.exp(-np.linspace(0, 9, int(0.04 * SR))), 0.88, 0.78)
    return write_sfx("iris_close.wav", tiny_room(y, 0.16, 0.10, seed=141), -4.5)


def sfx_frost_clear():
    dur = 2.0; N = int(dur * SR); rng = np.random.default_rng(201)
    y = np.zeros(N, dtype=np.float32); t = np.arange(N, dtype=np.float32) / SR
    # Very fine crystalline ice micro-crackles across glass pane
    for k in range(135):
        t0 = 0.01 + (k / 135.0) * 1.78 + rng.uniform(-0.015, 0.015)
        t0 = max(0.006, min(dur - 0.06, t0))
        ln = int(rng.uniform(0.008, 0.035) * SR)
        lt = np.arange(ln, dtype=np.float32) / SR
        f1 = rng.uniform(3200, 9800)
        f2 = f1 * rng.uniform(1.32, 1.85)
        snap = (np.sin(2 * math.pi * f1 * lt) * 0.65 + np.sin(2 * math.pi * f2 * lt) * 0.35) * np.exp(-lt / rng.uniform(0.002, 0.008))
        grain = bp(rng.standard_normal(ln).astype(np.float32), 3800, 12500) * np.exp(-lt / 0.004)
        env_arc = math.sin(math.pi * (t0 / dur)) ** 0.55
        add_at(y, (snap * 0.55 + grain * 0.65) * env_arc, t0, rng.uniform(0.25, 0.95))
    # Delicate watery thaw shimmer whisper rising in second half
    shimmer = bp(rng.standard_normal(N).astype(np.float32), 2600, 8800, order=2)
    y += shimmer * (np.sin(math.pi * (t / dur)) ** 0.9) * 0.18
    return write_sfx("frost_clear.wav", y, -5.2)


def sfx_breath():
    dur = 1.0; N = int(dur * SR); rng = np.random.default_rng(221)
    t = np.arange(N, dtype=np.float32) / SR
    white = rng.standard_normal(N).astype(np.float32)
    # Slow exhale in cold alpine air: soft low-mid mouth warmth + airy high-band cold mist, zero vocal cord pitch
    f1 = bp(white, 280, 680, order=2)
    f2 = bp(rng.standard_normal(N).astype(np.float32), 950, 2100, order=2)
    f3 = bp(rng.standard_normal(N).astype(np.float32), 2400, 5600, order=2)
    # Immediate soft onset (< 20 ms), peak at 0.28 s, long gentle tapering exhale
    env = (1.0 - np.exp(-t / 0.045)) * np.exp(-((np.maximum(0.0, t - 0.22)) / 0.36) ** 1.45)
    y = (0.55 * f1 + 0.35 * f2 + 0.22 * f3) * env
    return write_sfx("breath.wav", y, -5.8)


def sfx_call_glass():
    """Five strokes on a small crystal bell: three short, a pause, two long (3.0 s)."""
    dur = 3.0; N = int(dur * SR)
    y = np.zeros(N, dtype=np.float32)
    # Small crystal bell modes (clear, pure, A5 = 880 Hz base, slightly bright crystal overtones)
    def crystal_tap(d, tau_scale, f0=880.0, seed=1):
        ln = int(d * SR)
        modes = [
            (f0,          1.00, 0.45 * tau_scale),
            (f0 * 2.002,  0.22, 0.26 * tau_scale),
            (f0 * 2.756,  0.34, 0.19 * tau_scale),
            (f0 * 4.08,   0.12, 0.11 * tau_scale),
            (f0 * 5.404,  0.08, 0.07 * tau_scale),
        ]
        # Crisp tiny glass striker tick
        rng = np.random.default_rng(seed)
        lt = np.arange(ln, dtype=np.float32) / SR
        tick = bp(rng.standard_normal(ln).astype(np.float32), 3400, 9200) * np.exp(-lt / 0.0025) * 0.42
        return modal_ring(ln, modes, seed=seed, attack_s=0.0012) + tick

    # Three short (0.015, 0.29, 0.565) -- pause (0.565..1.20) -- two long (1.20, 1.88)
    strokes = [
        (0.015, 0.34, 0.35, 880.0, 0.80, 241),
        (0.290, 0.34, 0.35, 880.0, 0.78, 242),
        (0.565, 0.42, 0.42, 880.0, 0.84, 243),
        (1.200, 0.95, 1.10, 880.0, 0.88, 244),
        (1.880, 1.10, 1.35, 880.0, 0.92, 245),
    ]
    for ts, sd, tscale, f0, g, sd_i in strokes:
        add_at(y, crystal_tap(sd, tscale, f0=f0, seed=sd_i), ts, g)
    return write_sfx("call_glass.wav", tiny_room(y, 0.24, 0.14, seed=249), -4.5)


def sfx_watch_bell():
    """One small cold bell, far away (2.0 s)."""
    dur = 2.0; N = int(dur * SR)
    y = np.zeros(N, dtype=np.float32)
    f0 = 1046.5  # cold high silver-bronze C6
    modes = [
        (f0 * 0.500, 0.28, 0.78),
        (f0 * 1.000, 1.00, 0.62),
        (f0 * 1.002, 0.42, 0.58),  # subtle cold beating
        (f0 * 1.189, 0.26, 0.42),
        (f0 * 1.500, 0.22, 0.34),
        (f0 * 2.000, 0.30, 0.28),
        (f0 * 2.995, 0.10, 0.15),
    ]
    bell = modal_ring(N, modes, seed=260, attack_s=0.008)
    # Distant cold alpine air filtering & soft distant reflection (starts immediately at t=0.012 s!)
    add_at(y, lp(bell, 2600.0), 0.012, 0.85)
    add_at(y, lp(bell, 1600.0), 0.18, 0.22)
    return write_sfx("watch_bell.wav", tiny_room(y, 0.65, 0.28, seed=261), -5.0)


# -------------------------------------------------------------------------
# THE COLD DOME (7)
# -------------------------------------------------------------------------

def sfx_dome_turn_loop():
    """4.0 s loopable: heavy observatory dome turning on iron wheels, slow rumble."""
    dur = 4.0; N = int(dur * SR); rng = np.random.default_rng(301)
    t = np.arange(N, dtype=np.float32) / SR
    # Periodic low iron-on-track rolling rumble (integer cycles across 4.0 s -> seamless!)
    rumb = bp(rng.standard_normal(N).astype(np.float32), 34, 145, order=2)
    mid_roll = bp(rng.standard_normal(N).astype(np.float32), 140, 480, order=2)
    grit = bp(rng.standard_normal(N).astype(np.float32), 650, 2100, order=2)
    # Slow iron wheel rotation cadence (2 full wheel turns in 4.0 s)
    mod1 = 0.78 + 0.22 * np.sin(2 * math.pi * (2.0 / dur) * t)
    mod2 = 0.82 + 0.18 * np.sin(2 * math.pi * (4.0 / dur) * t + 1.1)
    y = 0.85 * rumb * mod1 + 0.38 * mid_roll * mod2 + 0.12 * grit * mod1
    # Regular slow cast-iron gear rack teeth clicks (16 evenly spaced ticks over 4.0 s -> 4/sec)
    for k in range(16):
        t0 = k * (dur / 16.0) + 0.02
        tk = modal_ring(int(0.09 * SR), [(185, 0.7, 0.028), (420, 0.45, 0.018), (920, 0.25, 0.012)], seed=310 + k)
        add_at(y, tk, t0, 0.28 + 0.08 * (k % 2), wrap=True)
    # Faint periodic iron flange groan (twice per loop)
    for k, ts in enumerate([0.65, 2.65]):
        ln = int(0.85 * SR); lt = np.arange(ln, dtype=np.float32) / SR
        fg = 152.0 * (1.0 - 0.04 * (lt / 0.85))
        groan = (np.sin(2 * math.pi * np.cumsum(fg) / SR) + 0.4 * np.sin(2 * math.pi * np.cumsum(fg * 2.13) / SR))
        groan *= (np.sin(math.pi * (lt / 0.85)) ** 1.6) * 0.09
        add_at(y, groan, ts, 1.0, wrap=True)
    return write_sfx("dome_turn_loop.wav", y, -5.0, is_loop=True)


def sfx_dome_stop():
    """1.0 s: dome settling to a stop with a low clunk."""
    dur = 1.0; N = int(dur * SR); rng = np.random.default_rng(331)
    t = np.arange(N, dtype=np.float32) / SR
    # Decelerating iron wheel rumble 0..0.38 s
    roll = bp(rng.standard_normal(N).astype(np.float32), 38, 220) * np.exp(-((t / 0.34) ** 2.2)) * 0.65
    y = roll.copy()
    # Heavy low iron-frame clunk at 0.34 s + tiny recoil settle clunk at 0.54 s
    clunk1 = modal_ring(int(0.55 * SR), [(68, 1.0, 0.14), (118, 0.85, 0.10), (235, 0.55, 0.06), (540, 0.28, 0.03)], seed=332)
    imp = lp(rng.standard_normal(int(0.05 * SR)).astype(np.float32), 680) * np.exp(-np.linspace(0, 7, int(0.05 * SR)))
    add_at(y, clunk1 * 0.95, 0.34, 1.0)
    add_at(y, imp, 0.34, 0.85)
    add_at(y, clunk1 * 0.32, 0.54, 0.9)
    return write_sfx("dome_stop.wav", tiny_room(y, 0.25, 0.16, seed=333), -4.5)


def sfx_mirror_turn():
    """0.6 s: brass mirror turning on a stiff pivot."""
    dur = 0.6; N = int(dur * SR); rng = np.random.default_rng(351)
    t = np.arange(N, dtype=np.float32) / SR
    # Stiff brass pivot stick-slip micro-squeak + dry metal rotation friction
    f_gl = 680.0 - 110.0 * (t / dur) + 28.0 * np.sin(2 * math.pi * 16.0 * t)
    ph = 2 * math.pi * np.cumsum(f_gl) / SR
    stick = np.maximum(0.0, 0.45 + 0.55 * np.sin(2 * math.pi * 24.0 * t)) ** 1.5
    squeak = (0.65 * np.sin(ph) + 0.35 * np.sin(2.38 * ph + 0.4) + 0.18 * np.sin(3.91 * ph)) * stick
    scrape = bp(rng.standard_normal(N).astype(np.float32), 950, 3800)
    env = np.maximum(0.0, np.sin(math.pi * (t / dur))) ** 0.85
    y = (squeak * 0.36 + scrape * 0.55) * env
    # Subtle brass stop click near end
    add_at(y, modal_ring(int(0.09 * SR), [(980, 0.6, 0.02), (2180, 0.4, 0.015)], seed=352), 0.49, 0.55)
    return write_sfx("mirror_turn.wav", tiny_room(y, 0.14, 0.10, seed=353), -4.8)


def sfx_mirror_catch():
    """0.8 s: soft bright ping as light lands on glass."""
    dur = 0.8; N = int(dur * SR)
    modes = [
        (1760.0, 1.00, 0.24),
        (2637.0, 0.52, 0.19),
        (3520.0, 0.34, 0.14),
        (4850.0, 0.18, 0.09),
        (6120.0, 0.09, 0.05),
    ]
    y = np.zeros(N, dtype=np.float32)
    add_at(y, modal_ring(N - 480, modes, seed=361, attack_s=0.004), 0.010, 1.0)
    return write_sfx("mirror_catch.wav", tiny_room(y, 0.22, 0.16, seed=362), -4.8)


def sfx_light_dies():
    """0.8 s: dull, short crack of light scattering on broken glass."""
    dur = 0.8; N = int(dur * SR); rng = np.random.default_rng(371)
    y = np.zeros(N, dtype=np.float32)
    # Sharp brittle dry glass crack at 0.010 s
    ln = int(0.045 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    crack = bp(rng.standard_normal(ln).astype(np.float32), 1400, 7600) * np.exp(-lt / 0.006)
    add_at(y, crack, 0.010, 1.0)
    # Dull deadened dissonant broken-glass shard chatter dying fast
    for k in range(14):
        ts = 0.018 + k * 0.022 + rng.uniform(0, 0.014)
        f = rng.uniform(1350, 4400)
        sh = modal_ring(int(0.06 * SR), [(f, 0.6, 0.014), (f * 1.43, 0.4, 0.009)], seed=380 + k)
        add_at(y, sh, ts, rng.uniform(0.18, 0.55) * math.exp(-k * 0.18))
    # Short dull low thump underneath (extinguished)
    add_at(y, modal_ring(int(0.18 * SR), [(190, 0.8, 0.045), (340, 0.4, 0.025)], seed=399), 0.012, 0.55)
    return write_sfx("light_dies.wav", y, -4.6)


def sfx_brazier_hiss():
    """1.5 s: embers hissing as snow falls on them."""
    dur = 1.5; N = int(dur * SR); rng = np.random.default_rng(401)
    t = np.arange(N, dtype=np.float32) / SR
    # Sizzling steam hiss bursts (snowflakes landing on hot iron & red coals)
    sizzle = bp(rng.standard_normal(N).astype(np.float32), 2400, 11500, order=2)
    # Immediate burst at t=0.01s + 3 cascading steam puffs
    env = (
        0.95 * np.exp(-((np.maximum(0.0, t - 0.02)) / 0.34) ** 1.3) * (1.0 - np.exp(-t / 0.012))
        + 0.70 * np.exp(-((t - 0.46) / 0.24) ** 2)
        + 0.55 * np.exp(-((t - 0.88) / 0.26) ** 2)
        + 0.35 * np.exp(-((t - 1.18) / 0.18) ** 2)
    )
    y = sizzle * env * 0.72
    # Hot coal micro-pops & charcoal crackles
    for k in range(42):
        ts = rng.uniform(0.015, 1.32)
        ln = int(rng.uniform(0.005, 0.018) * SR)
        pop = bp(rng.standard_normal(ln).astype(np.float32), 900, 5800) * np.exp(-np.linspace(0, 7, ln))
        add_at(y, pop, ts, rng.uniform(0.15, 0.65))
    return write_sfx("brazier_hiss.wav", y, -4.8)


def sfx_shelf_unlock():
    """2.0 s: hot glass tick, then an old wooden shelf lock sliding open."""
    dur = 2.0; N = int(dur * SR); rng = np.random.default_rng(421)
    y = np.zeros(N, dtype=np.float32)
    # 1. Crisp hot thermal glass tick at 0.015 s
    tick = modal_ring(int(0.16 * SR), [(2840, 0.9, 0.018), (4620, 0.55, 0.012), (6900, 0.25, 0.008)], seed=422)
    add_at(y, tick, 0.015, 0.88)
    # 2. Brass lock bolt unlatching click at 0.46 s
    bolt = modal_ring(int(0.14 * SR), [(480, 0.9, 0.032), (1120, 0.65, 0.022), (2350, 0.4, 0.014)], seed=423)
    add_at(y, bolt, 0.46, 0.85)
    add_at(y, bp(rng.standard_normal(int(0.03 * SR)).astype(np.float32), 700, 3200) * np.exp(-np.linspace(0, 8, int(0.03 * SR))), 0.46, 0.75)
    # 3. Old dry oak shelf sliding open (0.62..1.72 s): wood-on-wood scrape + low hollow timber resonance
    sl_n = int(1.10 * SR); st = np.arange(sl_n, dtype=np.float32) / SR
    wood_fr = bp(rng.standard_normal(sl_n).astype(np.float32), 180, 1450, order=2)
    wood_hi = bp(rng.standard_normal(sl_n).astype(np.float32), 1400, 3600, order=2)
    w_env = np.sin(math.pi * (st / 1.10)) ** 0.75 * (0.75 + 0.25 * np.sin(2 * math.pi * 6.5 * st))
    add_at(y, (wood_fr * 0.85 + wood_hi * 0.28) * w_env, 0.62, 0.65)
    # 4. Wooden stop knock as shelf reaches open position at 1.70 s
    thump = modal_ring(int(0.22 * SR), [(135, 1.0, 0.055), (275, 0.6, 0.032), (520, 0.25, 0.018)], seed=424)
    add_at(y, thump, 1.70, 0.82)
    return write_sfx("shelf_unlock.wav", tiny_room(y, 0.20, 0.12, seed=425), -4.5)


# -------------------------------------------------------------------------
# THE BURNT CHART (5)
# -------------------------------------------------------------------------

def sfx_case_open():
    """1.5 s: tin tube uncapped, a hollow pop and a rustle of vellum."""
    dur = 1.5; N = int(dur * SR); rng = np.random.default_rng(451)
    y = np.zeros(N, dtype=np.float32)
    # 1. Tin cap twisting off (0.01..0.34 s)
    tw_n = int(0.33 * SR); tt = np.arange(tw_n, dtype=np.float32) / SR
    tin_sc = bp(rng.standard_normal(tw_n).astype(np.float32), 1600, 5600) * np.sin(math.pi * (tt / 0.33))
    tin_ring = modal_ring(tw_n, [(620, 0.35, 0.09), (1480, 0.25, 0.06)], seed=452)
    add_at(y, tin_sc * 0.55 + tin_ring * 0.35, 0.010, 0.70)
    # 2. Hollow cylindrical tin-tube suction POP at 0.36 s (Helmholtz tube mode ~290 Hz + upward pitch chirp!)
    pn = int(0.22 * SR); pt = np.arange(pn, dtype=np.float32) / SR
    f_pop = 210.0 + 185.0 * (1.0 - np.exp(-pt / 0.014))
    pop = np.sin(2 * math.pi * np.cumsum(f_pop) / SR) * np.exp(-pt / 0.032)
    pop += 0.35 * np.sin(2 * math.pi * (f_pop * 2.12) * pt) * np.exp(-pt / 0.018)
    pop_air = bp(rng.standard_normal(pn).astype(np.float32), 450, 2600) * np.exp(-pt / 0.015) * 0.45
    add_at(y, pop + pop_air, 0.36, 1.05)
    # 3. Stiff antique vellum rustling out of tube (0.56..1.42 s)
    rn = int(0.86 * SR); rt = np.arange(rn, dtype=np.float32) / SR
    rustle = bp(rng.standard_normal(rn).astype(np.float32), 1400, 6800, order=2)
    crinkle_mod = (0.45 + 0.55 * np.abs(np.sin(2 * math.pi * 5.2 * rt + 0.4 * np.sin(2 * math.pi * 11 * rt)))) * np.sin(math.pi * (rt / 0.86)) ** 0.7
    add_at(y, rustle * crinkle_mod, 0.56, 0.55)
    return write_sfx("case_open.wav", tiny_room(y, 0.16, 0.10, seed=453), -4.5)


def sfx_piece_lift():
    """0.4 s: stiff piece of vellum lifted off glass."""
    dur = 0.4; N = int(dur * SR); rng = np.random.default_rng(471)
    t = np.arange(N, dtype=np.float32) / SR
    # Crisp light paper peel/flex off smooth glass
    peel = bp(rng.standard_normal(N).astype(np.float32), 1800, 7400, order=2)
    body = bp(rng.standard_normal(N).astype(np.float32), 420, 1400, order=2)
    env = np.exp(-((t - 0.11) / 0.095) ** 2) + 0.45 * np.exp(-((t - 0.24) / 0.07) ** 2)
    # Tiny crisp corner flex snap at 0.04 s
    y = (peel * 0.78 + body * 0.32) * env
    add_at(y, bp(rng.standard_normal(int(0.025 * SR)).astype(np.float32), 1200, 5200) * np.exp(-np.linspace(0, 7, int(0.025 * SR))), 0.025, 0.55)
    return write_sfx("piece_lift.wav", y, -5.2)


def sfx_piece_slide():
    """0.6 s: vellum sliding on glass."""
    dur = 0.6; N = int(dur * SR); rng = np.random.default_rng(481)
    t = np.arange(N, dtype=np.float32) / SR
    # Smooth dry parchment sliding friction on cold glass
    slide = bp(rng.standard_normal(N).astype(np.float32), 1500, 6200, order=2)
    warm = bp(rng.standard_normal(N).astype(np.float32), 450, 1500, order=2)
    env = np.sin(math.pi * (t / dur)) ** 0.7 * (0.82 + 0.18 * np.sin(2 * math.pi * 7.5 * t))
    y = (slide * 0.75 + warm * 0.28) * env
    return write_sfx("piece_slide.wav", y, -5.5)


def sfx_piece_set():
    """0.5 s: piece laid down and small brass tick as a hole meets its stud."""
    dur = 0.5; N = int(dur * SR); rng = np.random.default_rng(491)
    y = np.zeros(N, dtype=np.float32)
    # 1. Soft stiff vellum lay-down tap on glass (0.015..0.22 s)
    ln = int(0.20 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    lay = bp(rng.standard_normal(ln).astype(np.float32), 900, 4800) * np.sin(math.pi * (lt / 0.20)) ** 1.1
    add_at(y, lay, 0.015, 0.55)
    # 2. Small crisp brass pin-stud tick at 0.21 s
    tick = modal_ring(int(0.18 * SR), [(1980, 0.9, 0.026), (3420, 0.6, 0.018), (5680, 0.3, 0.011)], seed=492)
    imp = bp(rng.standard_normal(int(0.018 * SR)).astype(np.float32), 2200, 8200) * np.exp(-np.linspace(0, 8, int(0.018 * SR)))
    add_at(y, tick, 0.21, 0.85)
    add_at(y, imp, 0.21, 0.45)
    return write_sfx("piece_set.wav", tiny_room(y, 0.14, 0.10, seed=493), -4.8)


def sfx_chart_whole():
    """2.5 s: eight soft ticks in a quick rising row, then paper settling."""
    dur = 2.5; N = int(dur * SR); rng = np.random.default_rng(501)
    y = np.zeros(N, dtype=np.float32)
    # 8 soft brass stud ticks in a quick rising row (t = 0.02 .. 1.21 s, ~0.17 s apart)
    for k in range(8):
        ts = 0.02 + k * 0.165
        f0 = 1480.0 * (1.06 ** k)
        tk = modal_ring(int(0.22 * SR), [(f0, 0.85, 0.032), (f0 * 1.62, 0.48, 0.022), (f0 * 2.45, 0.24, 0.014)], seed=510 + k)
        add_at(y, tk, ts, 0.62 + 0.04 * k)
    # Warm full-sheet vellum settling flat on the light table (1.36..2.42 s)
    sn = int(1.06 * SR); st = np.arange(sn, dtype=np.float32) / SR
    pap = bp(rng.standard_normal(sn).astype(np.float32), 1100, 5400) * (np.sin(math.pi * (st / 1.06)) ** 0.9) * (0.65 + 0.35 * np.sin(2 * math.pi * 4.0 * st))
    low_pat = bp(rng.standard_normal(sn).astype(np.float32), 180, 580) * np.exp(-((st - 0.55) / 0.22) ** 2) * 0.42
    add_at(y, pap * 0.55 + low_pat, 1.36, 0.85)
    return write_sfx("chart_whole.wav", tiny_room(y, 0.18, 0.12, seed=520), -4.6)


# -------------------------------------------------------------------------
# THE ALIGNMENT (10)
# -------------------------------------------------------------------------

def sfx_ring_turn_loop():
    """2.0 s loopable: fine brass ring turning, a ratchet of tiny clicks."""
    dur = 2.0; N = int(dur * SR); rng = np.random.default_rng(541)
    y = np.zeros(N, dtype=np.float32)
    # Continuous subtle precision brass-on-brass sleeve friction (periodic FFT -> zero seam)
    y += bp(rng.standard_normal(N).astype(np.float32), 1600, 4800) * 0.14
    # Exact 24 crisp precision ratchet micro-clicks over 2.0 s (12/sec, exact periodic spacing)
    for k in range(24):
        ts = k * (dur / 24.0) + 0.008
        f_var = 2400.0 + (k % 3) * 140.0
        clk = modal_ring(int(0.045 * SR), [(f_var, 0.85, 0.009), (f_var * 1.84, 0.45, 0.005)], seed=550 + k)
        imp = bp(rng.standard_normal(int(0.012 * SR)).astype(np.float32), 2600, 9000) * np.exp(-np.linspace(0, 8, int(0.012 * SR)))
        g_k = 0.85 if k % 4 == 0 else 0.68
        add_at(y, clk, ts, 0.72 * g_k, wrap=True)
        add_at(y, imp, ts, 0.48 * g_k, wrap=True)
    return write_sfx("ring_turn_loop.wav", y, -5.0, is_loop=True)


def sfx_ring_true():
    """0.8 s: one clean bright click as a ring reaches its mark."""
    dur = 0.8; N = int(dur * SR); rng = np.random.default_rng(581)
    y = np.zeros(N, dtype=np.float32)
    # Crisp machined spring-detent click + clean bright brass bell-like micro-ring
    imp = bp(rng.standard_normal(int(0.02 * SR)).astype(np.float32), 2400, 9600) * np.exp(-np.linspace(0, 9, int(0.02 * SR)))
    ring = modal_ring(int(0.72 * SR), [(1320, 0.65, 0.14), (2640, 0.90, 0.10), (4180, 0.45, 0.06), (6200, 0.20, 0.03)], seed=582)
    add_at(y, imp, 0.012, 0.75)
    add_at(y, ring, 0.012, 0.88)
    return write_sfx("ring_true.wav", tiny_room(y, 0.18, 0.12, seed=583), -4.5)


def sfx_ring_nudged():
    """0.7 s: ring pushed off its mark by another hand, a short scrape."""
    dur = 0.7; N = int(dur * SR); rng = np.random.default_rng(591)
    y = np.zeros(N, dtype=np.float32)
    # Initial knock off detent at 0.012 s + dry brass-on-brass forced scrape (0.03..0.46 s)
    add_at(y, modal_ring(int(0.09 * SR), [(580, 0.8, 0.022), (1380, 0.5, 0.014)], seed=592), 0.012, 0.80)
    sn = int(0.45 * SR); st = np.arange(sn, dtype=np.float32) / SR
    scrape = bp(rng.standard_normal(sn).astype(np.float32), 1100, 4400) * np.sin(math.pi * (st / 0.45)) ** 0.75
    grate = np.sin(2 * math.pi * (920 - 240 * (st / 0.45)) * st) * np.sin(math.pi * (st / 0.45)) * 0.22
    add_at(y, scrape * 0.78 + grate, 0.035, 0.90)
    return write_sfx("ring_nudged.wav", tiny_room(y, 0.15, 0.10, seed=593), -4.6)


def sfx_plumb_swing():
    """1.5 s: small weight swinging on a chain, two passes."""
    dur = 1.5; N = int(dur * SR); rng = np.random.default_rng(601)
    t = np.arange(N, dtype=np.float32) / SR
    y = np.zeros(N, dtype=np.float32)
    # Two subtle pendulum passes (peaking at 0.34 s and 1.02 s) — delicate air pass + fine chain-link clinks
    for p_i, tc in enumerate([0.34, 1.02]):
        sw = bp(rng.standard_normal(N).astype(np.float32), 380, 1800) * np.exp(-((t - tc) / 0.18) ** 2)
        y += sw * (0.42 if p_i == 0 else 0.34)
        # Fine brass chain links clicking gently through the bottom of each swing
        for k in range(7):
            tk = tc - 0.16 + k * 0.052 + rng.uniform(-0.01, 0.01)
            f = rng.uniform(4200, 7800)
            lnk = modal_ring(int(0.035 * SR), [(f, 0.8, 0.008), (f * 1.47, 0.45, 0.005)], seed=610 + p_i * 20 + k)
            add_at(y, lnk, max(0.012, tk), rng.uniform(0.28, 0.65) * (1.0 - 0.18 * p_i))
    # Immediate tiny starting chain shift at 0.018 s so leading silence < 25 ms
    add_at(y, modal_ring(int(0.03 * SR), [(5100, 0.6, 0.007)], seed=605), 0.018, 0.42)
    return write_sfx("plumb_swing.wav", tiny_room(y, 0.15, 0.10, seed=606), -5.0)


def sfx_plumb_still():
    """0.8 s: chain going quiet with one tiny tick."""
    dur = 0.8; N = int(dur * SR); rng = np.random.default_rng(631)
    y = np.zeros(N, dtype=np.float32)
    # Two fading tiny chain micro-clinks at 0.015 s and 0.16 s, then one clean final tiny tick at 0.44 s
    for ts, f, g, sd in [(0.015, 5200, 0.42, 632), (0.16, 4800, 0.28, 633), (0.44, 3450, 0.92, 634)]:
        tk = modal_ring(int(0.14 * SR), [(f, 0.9, 0.016), (f * 1.68, 0.45, 0.010)], seed=sd)
        add_at(y, tk, ts, g)
    return write_sfx("plumb_still.wav", tiny_room(y, 0.14, 0.10, seed=635), -5.2)


def sfx_pin_set():
    """0.6 s: iron pin pushed home in brass."""
    dur = 0.6; N = int(dur * SR); rng = np.random.default_rng(651)
    y = np.zeros(N, dtype=np.float32)
    # Tight metallic slide (0.01..0.20 s) -> solid iron-into-brass seated snap at 0.21 s
    sn = int(0.19 * SR); st = np.arange(sn, dtype=np.float32) / SR
    slide = bp(rng.standard_normal(sn).astype(np.float32), 1800, 5800) * np.sin(math.pi * (st / 0.19))
    add_at(y, slide, 0.012, 0.48)
    seat = modal_ring(int(0.28 * SR), [(420, 0.9, 0.038), (1180, 0.8, 0.028), (2760, 0.55, 0.018), (4900, 0.3, 0.010)], seed=652)
    imp = bp(rng.standard_normal(int(0.025 * SR)).astype(np.float32), 1100, 6200) * np.exp(-np.linspace(0, 8, int(0.025 * SR)))
    add_at(y, seat, 0.21, 0.85)
    add_at(y, imp, 0.21, 0.72)
    return write_sfx("pin_set.wav", tiny_room(y, 0.14, 0.10, seed=653), -4.5)


def sfx_tremor():
    """3.0 s: short deep tremor in rock, loose stones, glass rattling."""
    dur = 3.0; N = int(dur * SR); rng = np.random.default_rng(671)
    t = np.arange(N, dtype=np.float32) / SR
    # Deep bedrock rumble envelope (starts immediately, peaks around 0.75-1.6 s, fades naturally)
    env = (1.0 - np.exp(-t / 0.08)) * np.exp(-((np.maximum(0.0, t - 0.85)) / 1.15) ** 1.65)
    rumble = bp(rng.standard_normal(N).astype(np.float32), 28, 125, order=2) * env * 1.10
    mid_rock = bp(rng.standard_normal(N).astype(np.float32), 120, 420, order=2) * env * 0.45
    y = rumble + mid_rock
    # Loose pebbles & small stones clattering on stone floor
    for k in range(55):
        ts = rng.uniform(0.04, 2.55)
        w_e = math.exp(-((max(0.0, ts - 0.9)) / 1.1) ** 2)
        f = rng.uniform(450, 2200)
        peb = modal_ring(int(0.05 * SR), [(f, 0.7, 0.010), (f * 1.55, 0.4, 0.006)], seed=680 + k)
        add_at(y, peb, ts, rng.uniform(0.15, 0.55) * w_e)
    # Sympathetic high glass panes rattling during tremor peak
    for k in range(38):
        ts = rng.uniform(0.18, 2.20)
        f = rng.uniform(2600, 6400)
        gl = modal_ring(int(0.06 * SR), [(f, 0.6, 0.015), (f * 1.38, 0.35, 0.009)], seed=740 + k)
        add_at(y, gl, ts, rng.uniform(0.12, 0.38))
    return write_sfx("tremor.wav", tiny_room(y, 0.35, 0.18, seed=790), -4.2)


def sfx_lines_meet():
    """2.5 s: three rising glass tones that join in one."""
    dur = 2.5; N = int(dur * SR)
    t = np.arange(N, dtype=np.float32) / SR
    y = np.zeros(N, dtype=np.float32)
    # Three crystal glass tones entering sequentially (E5=659.25, F#5/G5=784 -> gliding cleanly into unified A5=880 Hz!)
    def glass_glide(t_start, f_start, f_end, glide_at, dur_g, seed):
        ln = int(dur_g * SR); lt = np.arange(ln, dtype=np.float32) / SR
        # Smooth sigmoid glide from f_start to f_end around glide_at
        u = 1.0 / (1.0 + np.exp(-(lt - glide_at) / 0.14))
        freq = f_start + (f_end - f_start) * u
        ph = 2 * math.pi * np.cumsum(freq) / SR
        env = (1.0 - np.exp(-lt / 0.04)) * np.exp(-np.maximum(0.0, lt - (dur_g - 0.75)) / 0.32)
        sig = (0.78 * np.sin(ph) + 0.16 * np.sin(2.001 * ph + 0.3) + 0.08 * np.sin(2.756 * ph + 1.1) * np.exp(-lt / 0.5)) * env
        add_at(y, sig, t_start, 0.55)

    glass_glide(0.012, 587.33, 880.0, 0.95, 2.45, 801)   # D5 -> A5
    glass_glide(0.320, 659.25, 880.0, 0.68, 2.15, 802)   # E5 -> A5
    glass_glide(0.640, 783.99, 880.0, 0.42, 1.83, 803)   # G5 -> A5
    # Crisp luminous convergence shimmer at t = 1.18 s when all three lock into unison A5
    add_at(y, modal_ring(int(1.25 * SR), [(880.0, 0.55, 0.48), (1760.0, 0.25, 0.32), (2640.0, 0.12, 0.20)], seed=804, attack_s=0.04), 1.15, 0.65)
    return write_sfx("lines_meet.wav", tiny_room(y, 0.32, 0.20, seed=805), -4.5)


def sfx_astrolabe_lift():
    """1.2 s: heavy brass instrument lifted from stone."""
    dur = 1.2; N = int(dur * SR); rng = np.random.default_rng(821)
    y = np.zeros(N, dtype=np.float32)
    # 1. Heavy brass foot micro-scrape detaching from stone pedestal (0.01..0.34 s)
    ln = int(0.33 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    scrape = bp(rng.standard_normal(ln).astype(np.float32), 240, 2200) * np.sin(math.pi * (lt / 0.33)) ** 0.7
    add_at(y, scrape, 0.012, 0.72)
    # 2. Deep brass body release resonance + fine plumb-chain clink as it lifts free
    add_at(y, modal_ring(int(0.75 * SR), [(245, 0.85, 0.16), (510, 0.55, 0.12), (1140, 0.32, 0.08)], seed=822), 0.18, 0.68)
    for k, ts in enumerate([0.36, 0.48, 0.64, 0.82]):
        f = rng.uniform(3600, 6200)
        add_at(y, modal_ring(int(0.08 * SR), [(f, 0.6, 0.018), (f * 1.52, 0.35, 0.010)], seed=830 + k), ts, 0.38 - 0.06 * k)
    return write_sfx("astrolabe_lift.wav", tiny_room(y, 0.20, 0.12, seed=825), -4.6)


def sfx_mask_down():
    """1.0 s: metal mask set down gently on stone."""
    dur = 1.0; N = int(dur * SR); rng = np.random.default_rng(851)
    y = np.zeros(N, dtype=np.float32)
    # Gentle first touch of thin tarnished silver shell on stone at 0.015 s + tiny rocking settle at 0.22 s
    def silver_tap(g, fscale, sd):
        m = modal_ring(int(0.55 * SR), [
            (460 * fscale, 0.70, 0.09),
            (1190 * fscale, 0.90, 0.14),
            (2310 * fscale, 0.55, 0.11),
            (3740 * fscale, 0.32, 0.06),
        ], seed=sd, attack_s=0.002)
        st = bp(rng.standard_normal(int(0.025 * SR)).astype(np.float32), 600, 3200) * np.exp(-np.linspace(0, 8, int(0.025 * SR)))
        out = m * 0.82; add_at(out, st, 0.0, 0.52)
        return out * g
    add_at(y, silver_tap(1.0, 1.00, 852), 0.015, 1.0)
    add_at(y, silver_tap(0.45, 1.04, 853), 0.23, 1.0)
    add_at(y, silver_tap(0.18, 1.07, 854), 0.39, 1.0)
    return write_sfx("mask_down.wav", tiny_room(y, 0.22, 0.14, seed=855), -4.8)


# -------------------------------------------------------------------------
# THE BRIDGE (4)
# -------------------------------------------------------------------------

def sfx_bridge_run_loop():
    """3.0 s loopable: running feet on old stone paving, wind full of blown sand."""
    dur = 3.0; N = int(dur * SR); rng = np.random.default_rng(901)
    t = np.arange(N, dtype=np.float32) / SR
    # Continuous periodic gritty blown-sand wind (integer cycles -> seamless loop)
    wind_lo = bp(rng.standard_normal(N).astype(np.float32), 220, 780)
    sand_hi = bp(rng.standard_normal(N).astype(np.float32), 1800, 6800)
    w_mod = 0.72 + 0.28 * np.sin(2 * math.pi * (2.0 / dur) * t + 0.4)
    y = (wind_lo * 0.35 + sand_hi * 0.22) * w_mod

    # 9 brisk running footsteps on hollow stone slabs over 3.0 s (3 steps/sec -> exact periodic cadence!)
    for k in range(9):
        ts = k * (dur / 9.0) + 0.015 + rng.uniform(-0.008, 0.008)
        # Heel-toe double impact on stone + dry blown-sand grit crunch
        fn = int(0.12 * SR); ft = np.arange(fn, dtype=np.float32) / SR
        heel = lp(rng.standard_normal(fn).astype(np.float32), 520) * np.exp(-ft / 0.014) * 0.95
        grit = bp(rng.standard_normal(fn).astype(np.float32), 1600, 6500) * np.exp(-ft / 0.022) * 0.48
        slab = modal_ring(fn, [(165 + (k % 3) * 18, 0.65, 0.028), (380 + (k % 2) * 35, 0.38, 0.016)], seed=910 + k)
        step = heel + grit + slab * 0.55
        add_at(y, step, ts, 0.90 if k % 2 == 0 else 0.78, wrap=True)
    return write_sfx("bridge_run_loop.wav", y, -4.5, is_loop=True)


def sfx_stone_break():
    """1.5 s: stone keystone cracking, then heavy arch falling away into a gorge."""
    dur = 1.5; N = int(dur * SR); rng = np.random.default_rng(931)
    t = np.arange(N, dtype=np.float32) / SR
    y = np.zeros(N, dtype=np.float32)
    # 1. Sharp violent dry granite keystone split crack at 0.010 s
    cn = int(0.14 * SR); ct = np.arange(cn, dtype=np.float32) / SR
    crack = bp(rng.standard_normal(cn).astype(np.float32), 650, 5400) * np.exp(-ct / 0.018)
    snap_lo = modal_ring(cn, [(140, 1.0, 0.055), (320, 0.75, 0.032), (780, 0.45, 0.018)], seed=932)
    add_at(y, crack * 1.1 + snap_lo * 0.9, 0.010, 1.0)
    # 2. Heavy stone arch shearing & plunging downward into deep gorge (receding low-passed rumble + tumbling blocks)
    fall_env = np.clip((t - 0.14) / 0.12, 0.0, 1.0) * np.exp(-np.maximum(0.0, t - 0.28) / 0.58)
    y += bp(rng.standard_normal(N).astype(np.float32), 38, 340) * fall_env * 0.95
    for k in range(28):
        ts = 0.14 + k * 0.044 + rng.uniform(0, 0.02)
        dist_atten = math.exp(-k * 0.075)
        f = rng.uniform(110, 880) * (1.0 - 0.35 * (k / 28.0))
        blk = modal_ring(int(0.09 * SR), [(f, 0.85, 0.025), (f * 1.72, 0.4, 0.014)], seed=940 + k)
        gr = bp(rng.standard_normal(int(0.05 * SR)).astype(np.float32), 300, 2600 * dist_atten + 400) * np.exp(-np.linspace(0, 6, int(0.05 * SR)))
        g_b = dist_atten * rng.uniform(0.45, 0.95)
        add_at(y, blk, ts, 0.65 * g_b)
        add_at(y, gr, ts, 0.55 * g_b)
    return write_sfx("stone_break.wav", tiny_room(y, 0.45, 0.22, seed=970), -4.2)


def sfx_case_throw():
    """1.0 s: whoosh of something long thrown hard."""
    dur = 1.0; N = int(dur * SR); rng = np.random.default_rng(981)
    t = np.arange(N, dtype=np.float32) / SR
    # Dynamic band-swept cylindrical air whoosh with subtle spinning flutter (3 rotations/sec)
    lo_air = bp(rng.standard_normal(N).astype(np.float32), 160, 680)
    mid_air = bp(rng.standard_normal(N).astype(np.float32), 620, 1950)
    hi_air = bp(rng.standard_normal(N).astype(np.float32), 1800, 4800)
    # Rapid throw acceleration peaking around t = 0.24 s then receding
    env_main = (1.0 - np.exp(-t / 0.035)) * np.exp(-((np.maximum(0.0, t - 0.18)) / 0.34) ** 1.6)
    spin = 0.72 + 0.28 * np.sin(2 * math.pi * 6.5 * t)
    # Early bright snap, later darker Doppler receding air
    hi_w = np.exp(-t / 0.24)
    y = (lo_air * 0.75 + mid_air * (0.85 * hi_w + 0.25) + hi_air * 0.42 * hi_w) * env_main * spin
    return write_sfx("case_throw.wav", y, -4.6)


def sfx_case_caught():
    """0.6 s: tin tube caught against a coat."""
    dur = 0.6; N = int(dur * SR); rng = np.random.default_rng(991)
    y = np.zeros(N, dtype=np.float32)
    # 1. Heavy wool coat cushioned thump at 0.012 s
    ln = int(0.18 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    thump = lp(rng.standard_normal(ln).astype(np.float32), 260) * np.exp(-lt / 0.028) * 1.1
    cloth = bp(rng.standard_normal(ln).astype(np.float32), 450, 2400) * np.exp(-lt / 0.035) * 0.55
    # 2. Muted hollow tin cylinder resonance + tiny brass strap-ring clink
    tin = modal_ring(int(0.24 * SR), [(245, 0.85, 0.048), (520, 0.52, 0.032), (1090, 0.25, 0.018)], seed=992)
    ring_clink = modal_ring(int(0.14 * SR), [(2850, 0.45, 0.024), (4420, 0.25, 0.015)], seed=993)
    add_at(y, thump + cloth, 0.012, 1.0)
    add_at(y, tin, 0.016, 0.78)
    add_at(y, ring_clink, 0.09, 0.36)
    return write_sfx("case_caught.wav", tiny_room(y, 0.14, 0.08, seed=994), -4.5)


# -------------------------------------------------------------------------
# THE FOURTH DOOR (2)
# -------------------------------------------------------------------------

def sfx_knock_bronze():
    """0.4 s: one knuckle knock on a thick bronze door."""
    dur = 0.4; N = int(dur * SR); rng = np.random.default_rng(1011)
    y = np.zeros(N, dtype=np.float32)
    # Dense fleshy-bone knuckle impact + heavy damped thick-cast bronze plate modes
    ln = int(0.035 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    knuckle = bp(rng.standard_normal(ln).astype(np.float32), 280, 2200) * np.exp(-lt / 0.0065)
    bronze = modal_ring(int(0.36 * SR), [
        (168, 1.00, 0.075),
        (338, 0.78, 0.055),
        (565, 0.48, 0.040),
        (940, 0.30, 0.026),
        (1580, 0.16, 0.016),
    ], seed=1012, attack_s=0.0015)
    add_at(y, knuckle, 0.010, 0.72)
    add_at(y, bronze, 0.010, 0.95)
    return write_sfx("knock_bronze.wav", tiny_room(y, 0.18, 0.12, seed=1013), -4.5)


def sfx_dial_click():
    """0.3 s: one notch of a heavy bronze dial."""
    dur = 0.3; N = int(dur * SR); rng = np.random.default_rng(1021)
    y = np.zeros(N, dtype=np.float32)
    # Heavy bronze pawl snap (double micro-impulse 7 ms apart) + compact weighted bronze ring
    ln = int(0.04 * SR); lt = np.arange(ln, dtype=np.float32) / SR
    imp1 = bp(rng.standard_normal(ln).astype(np.float32), 650, 4200) * np.exp(-lt / 0.004)
    imp2 = bp(rng.standard_normal(ln).astype(np.float32), 900, 4800) * np.exp(-lt / 0.005)
    bronze = modal_ring(int(0.24 * SR), [
        (215, 0.90, 0.038),
        (495, 0.72, 0.032),
        (1140, 0.42, 0.022),
        (2380, 0.22, 0.012),
    ], seed=1022, attack_s=0.001)
    add_at(y, imp1, 0.008, 0.85)
    add_at(y, imp2, 0.015, 0.58)
    add_at(y, bronze, 0.015, 0.92)
    return write_sfx("dial_click.wav", tiny_room(y, 0.12, 0.08, seed=1023), -4.5)


ALL_SFX = [
    # FRAME
    ("iris_open.wav",       1.5, False, sfx_iris_open),
    ("iris_close.wav",      1.2, False, sfx_iris_close),
    ("frost_clear.wav",     2.0, False, sfx_frost_clear),
    ("breath.wav",          1.0, False, sfx_breath),
    ("call_glass.wav",      3.0, False, sfx_call_glass),
    ("watch_bell.wav",      2.0, False, sfx_watch_bell),
    # THE COLD DOME
    ("dome_turn_loop.wav",  4.0, True,  sfx_dome_turn_loop),
    ("dome_stop.wav",       1.0, False, sfx_dome_stop),
    ("mirror_turn.wav",     0.6, False, sfx_mirror_turn),
    ("mirror_catch.wav",    0.8, False, sfx_mirror_catch),
    ("light_dies.wav",      0.8, False, sfx_light_dies),
    ("brazier_hiss.wav",    1.5, False, sfx_brazier_hiss),
    ("shelf_unlock.wav",    2.0, False, sfx_shelf_unlock),
    # THE BURNT CHART
    ("case_open.wav",       1.5, False, sfx_case_open),
    ("piece_lift.wav",      0.4, False, sfx_piece_lift),
    ("piece_slide.wav",     0.6, False, sfx_piece_slide),
    ("piece_set.wav",       0.5, False, sfx_piece_set),
    ("chart_whole.wav",     2.5, False, sfx_chart_whole),
    # THE ALIGNMENT
    ("ring_turn_loop.wav",  2.0, True,  sfx_ring_turn_loop),
    ("ring_true.wav",       0.8, False, sfx_ring_true),
    ("ring_nudged.wav",     0.7, False, sfx_ring_nudged),
    ("plumb_swing.wav",     1.5, False, sfx_plumb_swing),
    ("plumb_still.wav",     0.8, False, sfx_plumb_still),
    ("pin_set.wav",         0.6, False, sfx_pin_set),
    ("tremor.wav",          3.0, False, sfx_tremor),
    ("lines_meet.wav",      2.5, False, sfx_lines_meet),
    ("astrolabe_lift.wav",  1.2, False, sfx_astrolabe_lift),
    ("mask_down.wav",       1.0, False, sfx_mask_down),
    # THE BRIDGE
    ("bridge_run_loop.wav", 3.0, True,  sfx_bridge_run_loop),
    ("stone_break.wav",     1.5, False, sfx_stone_break),
    ("case_throw.wav",      1.0, False, sfx_case_throw),
    ("case_caught.wav",     0.6, False, sfx_case_caught),
    # THE FOURTH DOOR
    ("knock_bronze.wav",    0.4, False, sfx_knock_bronze),
    ("dial_click.wav",      0.3, False, sfx_dial_click),
]


def main():
    for fn, exp_dur, is_loop, builder in ALL_SFX:
        pk = builder()
        # Strict automated verification on every generated WAV!
        path = os.path.join(OUT_DIR, fn)
        with wave.open(path, "rb") as wf:
            sr = wf.getframerate(); ch = wf.getnchannels(); nf = wf.getnframes()
            raw = np.frombuffer(wf.readframes(nf), dtype="<i2").astype(np.float64) / 32768.0
            if ch == 2:
                raw = raw.reshape(-1, 2)
        dur = nf / float(sr)
        assert sr == 48000, f"{fn}: sr={sr}"
        assert abs(dur - exp_dur) < 0.005, f"{fn}: dur={dur} != {exp_dur}"
        assert pk < -3.0, f"{fn}: peak={pk}"
        # Leading silence strictly < 50 ms (check first sample exceeding -40 dB = 0.01)
        abs_sig = np.abs(raw) if raw.ndim == 1 else np.max(np.abs(raw), axis=1)
        above = np.nonzero(abs_sig >= 0.01)[0]
        lead_ms = (above[0] / float(sr)) * 1000.0 if len(above) else 999.0
        assert lead_ms < 50.0, f"{fn}: leading silence {lead_ms:.1f} ms >= 50 ms!"
        seam = float(np.max(np.abs(raw[-1] - raw[0]))) if is_loop else 0.0
        if is_loop:
            assert seam < 0.025, f"{fn}: loop seam {seam:.5f} too large!"
        print(f"  ✓ {fn:20s}  {dur:4.1f}s  peak={pk:6.2f} dB  lead={lead_ms:4.1f}ms" + (f"  seam={seam:.5f}" if is_loop else ""))
    print(f"\nALL {len(ALL_SFX)} SFX verified PASS!")


if __name__ == "__main__":
    main()
