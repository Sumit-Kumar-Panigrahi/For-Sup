"""
Generate original, royalty-free instrumental audio for the experience.

Outputs:
  public/media/audio/birthday/birthday-tune.wav   — original music-box waltz in C major
  public/media/audio/song/poetry-ambience.wav     — quiet, breathing ambient pad
  public/media/audio/sfx/*.wav                    — short cinematic interface sounds

These are original synthesized compositions written for this project. They are
not the traditional "Happy Birthday" melody and contain no third-party or
copyrighted recordings. Replace the files in public/media/audio/ with your own
recordings whenever you like; no component changes are required.

Requires: Python 3 + numpy
Run from the project root:
  python scripts/generate-audio.py              # everything
  python scripts/generate-audio.py --only sfx   # just the interface sounds
"""

from __future__ import annotations

import argparse
import math
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 22050
BIRTHDAY_OUT = ROOT / "public" / "media" / "audio" / "birthday" / "birthday-tune.wav"
AMBIENCE_OUT = ROOT / "public" / "media" / "audio" / "song" / "poetry-ambience.wav"
SFX_DIR = ROOT / "public" / "media" / "audio" / "sfx"


def hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def mix_note(
    buf: np.ndarray,
    start_s: float,
    dur_s: float,
    midi: float,
    amp: float,
    *,
    pan: float = 0.0,
    voice: str = "bell",
) -> None:
    """Add a synthesized note to a stereo float buffer."""
    start = int(start_s * SR)
    end = min(len(buf), start + int(dur_s * SR))
    if end <= start or start < 0:
        return
    t = np.arange(end - start) / SR
    f = hz(midi)

    if voice == "bell":
        env = (1.0 - np.exp(-t / 0.006)) * np.exp(-t * 3.4)
        wave_ = (
            np.sin(2 * np.pi * f * t)
            + 0.32 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 6.0)
            + 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 10.0)
            + 0.05 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 16.0)
        )
    elif voice == "pad":
        env = np.minimum(1.0, t / 0.35) * np.minimum(
            1.0, np.maximum(0.0, (dur_s - t) / 0.6)
        )
        wobble = 1.0 + 0.012 * np.sin(2 * np.pi * 0.31 * t)
        wave_ = (
            np.sin(2 * np.pi * f * t)
            + 0.28 * np.sin(2 * np.pi * 2.0 * f * t + 0.6)
            + 0.12 * np.sin(2 * np.pi * 3.0 * f * t + 1.1)
        ) * wobble
    elif voice == "bass":
        env = (1.0 - np.exp(-t / 0.02)) * np.exp(-t * 1.5)
        wave_ = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    else:  # soft flute-like lead
        env = np.minimum(1.0, t / 0.05) * np.exp(-t * 1.1)
        wave_ = (
            np.sin(2 * np.pi * f * t)
            + 0.18 * np.sin(2 * np.pi * 2 * f * t)
            + 0.06 * np.sin(2 * np.pi * 3 * f * t)
        )

    signal = amp * env * wave_
    left = signal * math.sqrt((1.0 - pan) * 0.5) * 1.2
    right = signal * math.sqrt((1.0 + pan) * 0.5) * 1.2
    buf[start:end, 0] += left
    buf[start:end, 1] += right


def echoes(buf: np.ndarray, delay_s: float, feedback: float, mix: float) -> np.ndarray:
    """Simple multi-tap stereo echo for an intimate room sound."""
    d = int(delay_s * SR)
    wet = np.zeros_like(buf)
    source = buf.copy()
    for tap in range(1, 5):
        gain = mix * (feedback ** (tap - 1))
        shift = d * tap
        if shift >= len(buf):
            break
        wet[shift:] += source[:-shift] * gain
        if tap == 1:
            wet[shift:, 0] += source[:-shift, 1] * gain * 0.25
            wet[shift:, 1] += source[:-shift, 0] * gain * 0.25
    return buf + wet


def shape(buf: np.ndarray, fade_in_s: float, fade_out_s: float, peak: float) -> np.ndarray:
    n = len(buf)
    env = np.ones(n)
    a = int(fade_in_s * SR)
    b = int(fade_out_s * SR)
    if a > 0:
        env[:a] = np.linspace(0.0, 1.0, a) ** 1.5
    if b > 0:
        env[-b:] = np.linspace(1.0, 0.0, b) ** 1.5
    buf = buf * env[:, None]
    maximum = float(np.max(np.abs(buf))) or 1.0
    return buf * (peak / maximum)


def write_wav(path: Path, buf: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(buf, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes, {len(buf) / SR:.1f}s)")


# ---------------------------------------------------------------------------
# Birthday tune — gentle music-box waltz, 3/4, C major: C | Am | F | G
# ---------------------------------------------------------------------------
def build_birthday_tune() -> np.ndarray:
    bpm = 104.0
    beat = 60.0 / bpm
    bar = beat * 3.0
    bars = 20
    total_s = bars * bar + 2.4
    buf = np.zeros((int(total_s * SR), 2), dtype=np.float64)

    chords = {
        "C": [48, 55, 60, 64, 67, 72],
        "Am": [45, 52, 57, 60, 64, 69],
        "F": [41, 48, 53, 57, 60, 65],
        "G": [43, 50, 55, 59, 62, 67],
    }
    progression = ["C", "Am", "F", "G"]

    melodies = {
        "A": {
            "C": [76, 79, 84],
            "Am": [81, 76, 72],
            "F": [77, 81, 84],
            "G": [74, 79, 83],
        },
        "B": {
            "C": [79, 84, 88],
            "Am": [84, 81, 76],
            "F": [84, 81, 77],
            "G": [83, 79, 86],
        },
        "A2": {
            "C": [84, 79, 76],
            "Am": [76, 72, 69],
            "F": [72, 77, 81],
            "G": [74, 79, 86],
        },
    }

    for bar_idx in range(bars):
        chord_name = progression[bar_idx % 4]
        notes = chords[chord_name]
        t0 = bar_idx * bar

        for i, midi in enumerate(notes[:4]):
            mix_note(buf, t0, bar * 1.06, midi, 0.055, pan=-0.35 + i * 0.22, voice="pad")

        mix_note(buf, t0, beat * 2.4, notes[0] - 12, 0.11, pan=0.0, voice="bass")

        arp = [notes[2], notes[3], notes[4], notes[5], notes[4], notes[3]]
        for i, midi in enumerate(arp):
            mix_note(
                buf,
                t0 + i * (beat * 0.5),
                beat * 1.35,
                midi + 12,
                0.055 if i % 2 else 0.07,
                pan=(-0.28 if i % 2 == 0 else 0.28),
                voice="bell",
            )

        if bar_idx >= 4:
            section = "A" if bar_idx < 12 else ("B" if bar_idx < 16 else "A2")
            melody = melodies[section][chord_name]
            for i, midi in enumerate(melody):
                offset = i * beat + (0.02 if i == 1 else 0.0)
                mix_note(
                    buf,
                    t0 + offset,
                    beat * 2.2,
                    midi,
                    0.115 if section != "B" else 0.105,
                    pan=0.0,
                    voice="lead",
                )
                mix_note(
                    buf,
                    t0 + offset,
                    beat * 1.2,
                    midi + 12,
                    0.022,
                    pan=(0.18 if i % 2 else -0.18),
                    voice="bell",
                )
                if section == "A2":
                    mix_note(
                        buf,
                        t0 + offset,
                        beat * 1.8,
                        midi - 3,
                        0.042,
                        pan=-0.22,
                        voice="lead",
                    )

        if bar_idx % 2 == 1:
            mix_note(
                buf,
                t0 + beat * 2.5,
                beat * 1.6,
                notes[4] + 24,
                0.018,
                pan=(0.32 if bar_idx % 4 == 1 else -0.32),
                voice="bell",
            )

    end_t = bars * bar + 0.1
    for i, midi in enumerate([48, 55, 60, 64, 67, 72, 76]):
        mix_note(buf, end_t, 2.3, midi, 0.05, pan=-0.3 + i * 0.1, voice="pad")
    mix_note(buf, end_t, 2.0, 84, 0.06, pan=0.0, voice="bell")

    buf = echoes(buf, 0.27, 0.42, 0.16)
    return shape(buf, 1.0, 2.0, 0.82)


# ---------------------------------------------------------------------------
# Poetry ambience — quiet, slowly breathing pad with soft air
# ---------------------------------------------------------------------------
def build_poetry_ambience() -> np.ndarray:
    dur_s = 36.0
    n = int(dur_s * SR)
    t = np.arange(n) / SR
    buf = np.zeros((n, 2), dtype=np.float64)

    voices = [
        (36, 0.10, 0.0),
        (48, 0.075, -0.25),
        (55, 0.060, 0.25),
        (64, 0.045, -0.15),
        (67, 0.040, 0.18),
        (74, 0.026, -0.3),
        (76, 0.020, 0.3),
    ]
    for i, (midi, amp, pan) in enumerate(voices):
        f = hz(midi)
        lfo = 0.62 + 0.38 * np.sin(2 * np.pi * (0.035 + i * 0.004) * t + i * 1.7)
        detune = 1.0 + 0.0016 * np.sin(2 * np.pi * 0.07 * t + i)
        wave_ = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.0 * f * detune * t + 0.4)
        signal = amp * lfo * wave_
        buf[:, 0] += signal * math.sqrt((1.0 - pan) * 0.5) * 1.2
        buf[:, 1] += signal * math.sqrt((1.0 + pan) * 0.5) * 1.2

    rng = np.random.default_rng(18012007)
    kernel = np.ones(190) / 190.0
    air_l = np.convolve(rng.standard_normal(n), kernel, mode="same")
    air_r = np.convolve(rng.standard_normal(n), kernel, mode="same")
    air_env = 0.55 + 0.45 * np.sin(2 * np.pi * 0.025 * t + 0.8)
    buf[:, 0] += air_l * 0.11 * air_env
    buf[:, 1] += air_r * 0.11 * air_env

    for bt, midi in zip([3.5, 11.0, 19.25, 27.5], [72, 76, 79, 74]):
        mix_note(buf, bt, 5.0, midi, 0.035, pan=(0.22 if midi % 2 else -0.22), voice="bell")

    buf = echoes(buf, 0.42, 0.35, 0.12)
    return shape(buf, 3.0, 3.0, 0.42)


# ---------------------------------------------------------------------------
# Interface sound effects — short, soft, cinematic. Every file is an original
# synthesis (band-limited noise + sine bells). Nothing is sampled or downloaded.
# ---------------------------------------------------------------------------
def _seconds(dur_s: float) -> int:
    return int(round(dur_s * SR))


def _place(buf: np.ndarray, start_s: float, signal: np.ndarray, pan: float = 0.0) -> None:
    """Add a mono signal into a stereo buffer at `start_s` with equal-power panning."""
    start = int(round(start_s * SR))
    if start >= len(buf):
        return
    end = min(len(buf), start + len(signal))
    piece = signal[: end - start]
    buf[start:end, 0] += piece * math.sqrt((1.0 - pan) * 0.5) * 1.2
    buf[start:end, 1] += piece * math.sqrt((1.0 + pan) * 0.5) * 1.2


def band_noise(dur_s: float, lo: float, hi: float, seed: int, *, tilt: float = 0.0) -> np.ndarray:
    """Band-limited white noise built in the frequency domain (smooth edges)."""
    n = max(8, _seconds(dur_s))
    rng = np.random.default_rng(seed)
    spectrum = np.fft.rfft(rng.standard_normal(n))
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    band = np.zeros_like(freqs)
    lo_edge = max(1.0, lo * 0.78)
    hi_edge = min(SR * 0.48, hi * 1.28)
    mask = (freqs >= lo_edge) & (freqs <= hi_edge)
    # Raised-cosine fades at both band edges keep the noise free of clicks.
    rise = (freqs >= lo_edge) & (freqs < lo)
    fall = (freqs > hi) & (freqs <= hi_edge)
    band[mask] = 1.0
    band[rise] = 0.5 - 0.5 * np.cos(np.pi * (freqs[rise] - lo_edge) / max(1e-6, lo - lo_edge))
    band[fall] = 0.5 + 0.5 * np.cos(np.pi * (freqs[fall] - hi) / max(1e-6, hi_edge - hi))
    if tilt:
        band *= np.power(np.maximum(freqs, 20.0) / 1000.0, tilt)
    out = np.fft.irfft(spectrum * band, n)
    peak = float(np.max(np.abs(out))) or 1.0
    return out / peak


def envelope(t: np.ndarray, attack_s: float, decay_rate: float, dur_s: float, release_s: float = 0.0) -> np.ndarray:
    """Fast-attack / exponential-decay envelope with an optional cosine release."""
    attack = np.clip(t / max(attack_s, 1e-4), 0.0, 1.0)
    attack = 0.5 - 0.5 * np.cos(np.pi * attack)
    env = attack * np.exp(-np.maximum(t - attack_s, 0.0) * decay_rate)
    if release_s > 0:
        tail = np.clip((dur_s - t) / release_s, 0.0, 1.0)
        env *= 0.5 - 0.5 * np.cos(np.pi * tail)
    return env


def swelled_noise(
    dur_s: float,
    lo: float,
    hi: float,
    seed: int,
    *,
    peak_at: float = 0.4,
    tilt: float = 0.0,
) -> np.ndarray:
    """Noise shaped like a breath: rises to `peak_at` (0–1) then falls away."""
    n = _seconds(dur_s)
    t = np.arange(n) / SR
    x = t / dur_s
    up = np.clip(x / max(peak_at, 1e-3), 0.0, 1.0)
    down = np.clip((1.0 - x) / max(1.0 - peak_at, 1e-3), 0.0, 1.0)
    env = np.sin(0.5 * np.pi * up) ** 2 * np.sin(0.5 * np.pi * down) ** 1.6
    return band_noise(dur_s, lo, hi, seed, tilt=tilt) * env


def tone(dur_s: float, freq: float, *, decay_rate: float, attack_s: float = 0.004, partials=((1.0, 1.0),)) -> np.ndarray:
    """A soft sine bell with optional partials (ratio, amplitude)."""
    n = _seconds(dur_s)
    t = np.arange(n) / SR
    wave_ = np.zeros(n)
    for ratio, amp in partials:
        wave_ += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * decay_rate * (0.6 + 0.35 * ratio))
    return wave_ * envelope(t, attack_s, 0.0, dur_s, release_s=min(0.08, dur_s * 0.3))


def glide(dur_s: float, f_start: float, f_end: float, *, attack_s: float = 0.01, decay_rate: float = 0.0) -> np.ndarray:
    """Sine sweep with an exponential frequency path."""
    n = _seconds(dur_s)
    t = np.arange(n) / SR
    k = math.log(max(f_end, 1.0) / max(f_start, 1.0)) / max(dur_s, 1e-4)
    phase = 2 * np.pi * f_start * (np.exp(k * t) - 1.0) / k if abs(k) > 1e-6 else 2 * np.pi * f_start * t
    wave_ = np.sin(phase)
    return wave_ * envelope(t, attack_s, decay_rate, dur_s, release_s=dur_s * 0.4)


def pan_buf(dur_s: float) -> np.ndarray:
    return np.zeros((_seconds(dur_s), 2), dtype=np.float64)


BELL_PARTIALS = ((1.0, 1.0), (2.0, 0.28), (3.01, 0.10))


def build_page_turn_forward() -> np.ndarray:
    buf = pan_buf(0.62)
    # Paper sliding up and over, then settling with a light flick.
    _place(buf, 0.0, swelled_noise(0.34, 1100, 6200, seed=11, peak_at=0.55, tilt=-0.25) * 0.85, pan=-0.25)
    _place(buf, 0.12, swelled_noise(0.4, 700, 3600, seed=12, peak_at=0.35, tilt=-0.4) * 0.65, pan=0.3)
    _place(buf, 0.3, swelled_noise(0.22, 1600, 7200, seed=13, peak_at=0.3, tilt=-0.2) * 0.34, pan=0.1)
    # Soft low body so it feels printed and warm rather than hissy.
    _place(buf, 0.02, glide(0.2, 190, 130, decay_rate=22.0) * 0.2, pan=0.0)
    return shape(buf, 0.012, 0.12, 0.62)


def build_page_turn_back() -> np.ndarray:
    buf = pan_buf(0.56)
    _place(buf, 0.0, swelled_noise(0.3, 1500, 6800, seed=21, peak_at=0.3, tilt=-0.2) * 0.5, pan=0.25)
    _place(buf, 0.06, swelled_noise(0.42, 650, 3400, seed=22, peak_at=0.6, tilt=-0.45) * 0.85, pan=-0.28)
    _place(buf, 0.3, swelled_noise(0.22, 260, 1200, seed=23, peak_at=0.45, tilt=-0.5) * 0.4, pan=-0.05)
    _place(buf, 0.04, glide(0.22, 150, 110, decay_rate=20.0) * 0.2, pan=0.0)
    return shape(buf, 0.015, 0.14, 0.56)


def build_chapter_transition() -> np.ndarray:
    """The story climax: an airy rise that blooms into a warm bell arpeggio."""
    dur = 2.1
    buf = pan_buf(dur)
    # Rising air
    _place(buf, 0.0, swelled_noise(0.95, 500, 5200, seed=31, peak_at=0.72, tilt=-0.28) * 0.75, pan=0.0)
    _place(buf, 0.05, glide(0.9, 180, 720, attack_s=0.3, decay_rate=0.6) * 0.16, pan=-0.2)
    _place(buf, 0.1, glide(0.95, 270, 1080, attack_s=0.36, decay_rate=0.7) * 0.12, pan=0.24)
    # Warm low swell — like the room opening up.
    for midi, amp, pan in [(48, 0.3, 0.0), (55, 0.2, -0.3), (64, 0.16, 0.3)]:
        _place(buf, 0.12, tone(1.9, hz(midi), decay_rate=1.4, attack_s=0.42, partials=((1.0, 1.0), (2.0, 0.22))) * amp, pan=pan)
    # Bell arpeggio climbing C major: C5 E5 G5 B5 C6 E6
    notes = [(0.38, 72, 0.34, -0.32), (0.54, 76, 0.32, 0.3), (0.7, 79, 0.32, -0.2),
             (0.86, 83, 0.28, 0.22), (1.02, 84, 0.42, 0.0), (1.2, 88, 0.3, 0.14), (1.38, 91, 0.2, -0.16)]
    for start, midi, amp, pan in notes:
        _place(buf, start, tone(1.15, hz(midi), decay_rate=4.6, attack_s=0.005, partials=BELL_PARTIALS) * amp, pan=pan)
        _place(buf, start, tone(0.6, hz(midi + 12), decay_rate=7.5, attack_s=0.004) * amp * 0.24, pan=-pan * 0.6)
    # Shimmer dust after the bloom.
    _place(buf, 0.72, swelled_noise(1.3, 4200, 9500, seed=32, peak_at=0.16, tilt=-0.1) * 0.2, pan=0.0)
    buf = echoes(buf, 0.21, 0.36, 0.16)
    return shape(buf, 0.02, 0.55, 0.7)


def build_stage_whoosh() -> np.ndarray:
    """A soft cinematic move between pages/stages."""
    dur = 1.15
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(dur * 0.86, 260, 3600, seed=41, peak_at=0.46, tilt=-0.45) * 0.9, pan=0.0)
    _place(buf, 0.08, swelled_noise(0.7, 900, 5200, seed=42, peak_at=0.5, tilt=-0.3) * 0.34, pan=-0.25)
    _place(buf, 0.2, glide(0.66, 150, 88, attack_s=0.26, decay_rate=1.8) * 0.3, pan=0.1)
    _place(buf, 0.52, tone(0.62, hz(79), decay_rate=5.0, attack_s=0.02, partials=BELL_PARTIALS) * 0.16, pan=0.18)
    return shape(buf, 0.03, 0.3, 0.5)


def build_fireworks_to_story() -> np.ndarray:
    """Fireworks → Story: one soft, warm bloom as night dissolves into paper.

    A single cohesive cue (no whoosh, no impact, no arpeggio): a wide Cadd9 pad
    opens with a slow breath-like onset, a whisper of low warm air carries the
    change of scene, three mellow glass-bell tones settle over a long satin
    echo and a trace of shimmer dust. Its swell lines up with the Story page
    fading in (~0.5 s) and it has fully faded out well before a chapter of
    narration could begin.
    """
    dur = 2.3
    buf = pan_buf(dur)

    # Warm pad (Cadd9) spread across the stereo field, entering very softly.
    pad_notes = [
        (48, 0.2, 0.0, 0.0, 0.06),
        (55, 0.15, -0.26, 0.03, 0.07),
        (60, 0.11, 0.24, 0.05, 0.07),
        (64, 0.1, -0.14, 0.06, 0.07),
        (74, 0.07, 0.18, 0.08, 0.07),
    ]
    pad_env = ((1.0, 1.0), (2.0, 0.16), (3.0, 0.05))
    for midi, amp, pan, start, attack in pad_notes:
        _place(
            buf,
            start,
            tone(dur - start - 0.12, hz(midi), decay_rate=1.2, attack_s=attack, partials=pad_env) * amp,
            pan=pan,
        )

    # Two barely-there rising sine cushions give a gentle upward lift.
    _place(buf, 0.0, glide(1.2, hz(60), hz(67), attack_s=0.6, decay_rate=0.8) * 0.065, pan=-0.08)
    _place(buf, 0.08, glide(1.1, hz(67), hz(72), attack_s=0.55, decay_rate=0.8) * 0.048, pan=0.12)

    # Warm air: slow, dark and soft — a breath of room tone, never a sweep.
    _place(buf, 0.0, swelled_noise(1.55, 210, 1250, seed=131, peak_at=0.36, tilt=-0.6) * 0.15, pan=0.0)

    # Three mellow glass-bell tones (C major add9) with a soft 28 ms onset.
    bells = [(0.34, 79, 0.22, -0.2), (0.64, 86, 0.16, 0.22), (1.0, 84, 0.12, -0.08)]
    for start, midi, amp, pan in bells:
        _place(
            buf,
            start,
            tone(1.3, hz(midi), decay_rate=3.3, attack_s=0.028, partials=((1.0, 1.0), (2.0, 0.18), (3.0, 0.04))) * amp,
            pan=pan,
        )
        _place(buf, start, tone(0.75, hz(midi + 12), decay_rate=6.0, attack_s=0.03) * amp * 0.14, pan=-pan * 0.6)

    # A trace of high shimmer in the tail (very quiet, diffuse).
    _place(buf, 0.52, swelled_noise(1.55, 4600, 8600, seed=132, peak_at=0.24, tilt=-0.14) * 0.042, pan=0.06)

    buf = echoes(buf, 0.24, 0.3, 0.13)
    return shape(buf, 0.07, 0.72, 0.5)


def build_photo_arrive() -> np.ndarray:
    """A soft vintage shutter and a print sliding into place."""
    buf = pan_buf(0.68)
    _place(buf, 0.0, swelled_noise(0.04, 1800, 7200, seed=51, peak_at=0.18, tilt=0.0) * 0.5, pan=0.0)
    _place(buf, 0.035, glide(0.07, 420, 190, attack_s=0.002, decay_rate=42.0) * 0.34, pan=0.0)
    _place(buf, 0.08, swelled_noise(0.36, 500, 2600, seed=52, peak_at=0.42, tilt=-0.4) * 0.6, pan=-0.15)
    _place(buf, 0.16, swelled_noise(0.3, 1400, 5200, seed=53, peak_at=0.35, tilt=-0.25) * 0.26, pan=0.22)
    _place(buf, 0.34, tone(0.42, hz(84), decay_rate=6.5, attack_s=0.004, partials=BELL_PARTIALS) * 0.14, pan=0.12)
    return shape(buf, 0.008, 0.14, 0.5)


def build_book_open() -> np.ndarray:
    """An elegant book opening: paper creak, soft flutter and a warm chord."""
    dur = 1.3
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(0.6, 220, 1500, seed=61, peak_at=0.42, tilt=-0.5) * 0.7, pan=-0.2)
    _place(buf, 0.14, swelled_noise(0.46, 1200, 5600, seed=62, peak_at=0.38, tilt=-0.25) * 0.34, pan=0.25)
    _place(buf, 0.26, swelled_noise(0.34, 900, 4200, seed=63, peak_at=0.3, tilt=-0.3) * 0.2, pan=-0.1)
    for midi, amp, pan, start in [(60, 0.22, -0.25, 0.2), (67, 0.2, 0.25, 0.26), (72, 0.22, 0.0, 0.32), (76, 0.12, 0.15, 0.42)]:
        _place(buf, start, tone(1.0, hz(midi), decay_rate=2.9, attack_s=0.06, partials=((1.0, 1.0), (2.0, 0.2))) * amp, pan=pan)
    buf = echoes(buf, 0.19, 0.3, 0.1)
    return shape(buf, 0.02, 0.35, 0.55)


def build_vinyl_open() -> np.ndarray:
    """A warm needle-drop: soft crackle and an inviting jazz-seventh chord."""
    dur = 1.35
    buf = pan_buf(dur)
    # Warm chord (Fmaj7-ish): F3 A3 C4 E4.
    for i, (midi, amp, pan) in enumerate([(53, 0.26, -0.28), (57, 0.2, 0.26), (60, 0.2, -0.12), (64, 0.16, 0.2), (69, 0.1, 0.0)]):
        _place(buf, 0.06 + i * 0.035, tone(dur - 0.1, hz(midi), decay_rate=2.2, attack_s=0.07, partials=((1.0, 1.0), (2.0, 0.16))) * amp, pan=pan)
    # Needle drop thump.
    _place(buf, 0.0, glide(0.14, 130, 62, attack_s=0.004, decay_rate=24.0) * 0.34, pan=0.0)
    # Vinyl surface crackle: tiny sparse ticks over a soft hiss.
    n = _seconds(dur)
    rng = np.random.default_rng(71)
    crackle = np.zeros(n)
    ticks = rng.integers(0, int(0.95 * SR), size=34)
    for idx, tick in enumerate(ticks):
        length = min(n - tick, int(0.012 * SR))
        if length <= 0:
            continue
        tt = np.arange(length) / SR
        crackle[tick:tick + length] += rng.standard_normal(length) * np.exp(-tt * rng.uniform(260, 520)) * rng.uniform(0.25, 0.6)
    crackle = np.convolve(crackle, np.hanning(5) / np.hanning(5).sum(), mode="same")
    _place(buf, 0.0, crackle * 0.16, pan=0.2)
    _place(buf, 0.0, swelled_noise(dur * 0.9, 3000, 8000, seed=72, peak_at=0.16, tilt=-0.2) * 0.12, pan=-0.15)
    buf = echoes(buf, 0.17, 0.28, 0.09)
    return shape(buf, 0.015, 0.4, 0.55)


def build_gallery_open() -> np.ndarray:
    """A gentle gallery transition: airy lift, soft shutter and two chimes."""
    dur = 1.05
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(0.7, 380, 4600, seed=81, peak_at=0.44, tilt=-0.32) * 0.66, pan=0.0)
    _place(buf, 0.04, glide(0.56, 170, 300, attack_s=0.2, decay_rate=1.6) * 0.16, pan=-0.2)
    _place(buf, 0.2, swelled_noise(0.035, 2000, 7600, seed=82, peak_at=0.2) * 0.3, pan=0.2)
    _place(buf, 0.36, tone(0.66, hz(84), decay_rate=5.6, attack_s=0.006, partials=BELL_PARTIALS) * 0.26, pan=-0.18)
    _place(buf, 0.5, tone(0.6, hz(88), decay_rate=6.0, attack_s=0.006, partials=BELL_PARTIALS) * 0.2, pan=0.22)
    buf = echoes(buf, 0.18, 0.3, 0.1)
    return shape(buf, 0.02, 0.32, 0.56)


def build_lightbox_open() -> np.ndarray:
    buf = pan_buf(0.5)
    _place(buf, 0.0, swelled_noise(0.44, 420, 4800, seed=91, peak_at=0.5, tilt=-0.25) * 0.8, pan=0.0)
    _place(buf, 0.03, glide(0.32, 240, 760, attack_s=0.08, decay_rate=3.4) * 0.26, pan=0.12)
    _place(buf, 0.1, tone(0.36, hz(86), decay_rate=7.5, attack_s=0.006, partials=BELL_PARTIALS) * 0.16, pan=-0.14)
    return shape(buf, 0.012, 0.16, 0.5)


def build_lightbox_close() -> np.ndarray:
    buf = pan_buf(0.46)
    _place(buf, 0.0, swelled_noise(0.4, 380, 4200, seed=95, peak_at=0.22, tilt=-0.3) * 0.72, pan=0.0)
    _place(buf, 0.0, glide(0.3, 640, 210, attack_s=0.02, decay_rate=5.2) * 0.26, pan=-0.1)
    return shape(buf, 0.01, 0.2, 0.44)


def build_sparkle() -> np.ndarray:
    """A birthday sparkle: a rising mist of soft bells in C major."""
    dur = 1.75
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(1.2, 3000, 9500, seed=101, peak_at=0.12, tilt=-0.08) * 0.16, pan=0.0)
    _place(buf, 0.0, glide(0.5, 340, 1250, attack_s=0.12, decay_rate=2.4) * 0.12, pan=0.0)
    sparkles = [
        (0.06, 84, 0.4, -0.3), (0.14, 88, 0.34, 0.26), (0.23, 91, 0.32, -0.12),
        (0.33, 96, 0.3, 0.3), (0.44, 91, 0.24, -0.24), (0.56, 96, 0.26, 0.14),
        (0.68, 100, 0.2, -0.1), (0.84, 96, 0.18, 0.22),
    ]
    for start, midi, amp, pan in sparkles:
        _place(buf, start, tone(1.0, hz(midi), decay_rate=5.4, attack_s=0.004, partials=BELL_PARTIALS) * amp, pan=pan)
        _place(buf, start, tone(0.42, hz(midi + 12), decay_rate=9.0, attack_s=0.003) * amp * 0.3, pan=-pan * 0.5)
    buf = echoes(buf, 0.16, 0.34, 0.13)
    return shape(buf, 0.012, 0.5, 0.62)


def build_candle_blow() -> np.ndarray:
    """A gentle breath puff that lands on a tiny sparkle chime."""
    dur = 0.95
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(0.42, 260, 2100, seed=111, peak_at=0.3, tilt=-0.55) * 0.85, pan=0.0)
    _place(buf, 0.05, swelled_noise(0.36, 900, 4200, seed=112, peak_at=0.28, tilt=-0.3) * 0.26, pan=-0.16)
    _place(buf, 0.34, tone(0.6, hz(88), decay_rate=5.8, attack_s=0.01, partials=BELL_PARTIALS) * 0.3, pan=0.12)
    _place(buf, 0.46, tone(0.5, hz(92), decay_rate=6.6, attack_s=0.01, partials=BELL_PARTIALS) * 0.22, pan=-0.18)
    _place(buf, 0.58, tone(0.42, hz(96), decay_rate=7.4, attack_s=0.01, partials=BELL_PARTIALS) * 0.16, pan=0.1)
    buf = echoes(buf, 0.17, 0.3, 0.1)
    return shape(buf, 0.015, 0.26, 0.56)


def build_click() -> np.ndarray:
    """A tiny warm wooden tick for buttons."""
    dur = 0.11
    buf = pan_buf(dur)
    _place(buf, 0.0, swelled_noise(0.022, 1500, 6000, seed=121, peak_at=0.15, tilt=-0.3) * 0.5, pan=0.0)
    _place(buf, 0.0, glide(0.09, 1250, 720, attack_s=0.0015, decay_rate=52.0) * 0.7, pan=0.0)
    _place(buf, 0.0, glide(0.08, 380, 240, attack_s=0.002, decay_rate=42.0) * 0.34, pan=0.0)
    return shape(buf, 0.002, 0.035, 0.5)


SFX_BUILDERS = {
    "page-turn-forward.wav": build_page_turn_forward,
    "page-turn-back.wav": build_page_turn_back,
    "chapter-transition.wav": build_chapter_transition,
    "stage-whoosh.wav": build_stage_whoosh,
    "fireworks-to-story.wav": build_fireworks_to_story,
    "photo-arrive.wav": build_photo_arrive,
    "book-open.wav": build_book_open,
    "vinyl-open.wav": build_vinyl_open,
    "gallery-open.wav": build_gallery_open,
    "lightbox-open.wav": build_lightbox_open,
    "lightbox-close.wav": build_lightbox_close,
    "sparkle.wav": build_sparkle,
    "candle-blow.wav": build_candle_blow,
    "click.wav": build_click,
}


def generate_sfx() -> None:
    for filename, builder in SFX_BUILDERS.items():
        write_wav(SFX_DIR / filename, builder())


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate original audio assets for the experience.")
    parser.add_argument("--only", choices=("all", "music", "sfx"), default="all")
    args = parser.parse_args()
    if args.only in ("all", "music"):
        write_wav(BIRTHDAY_OUT, build_birthday_tune())
        write_wav(AMBIENCE_OUT, build_poetry_ambience())
    if args.only in ("all", "sfx"):
        generate_sfx()


if __name__ == "__main__":
    main()
