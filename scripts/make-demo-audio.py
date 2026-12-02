"""Generate the demo sounds in public/audio/.

These are original synthesized test signals (soft chords and bell tones) created only to
demonstrate the player. They are not recordings of any literary work and carry no third-party
rights. Requires numpy and ffmpeg.  Run: python3 scripts/make-demo-audio.py
"""
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
OUT.mkdir(parents=True, exist_ok=True)

# (root frequency, chord intervals in semitones, bell rhythm in seconds, length)
PRESETS = [
    (110.0, [0, 7, 12, 15], 2.4, 48),
    (98.0, [0, 5, 12, 16], 3.0, 44),
    (130.81, [0, 7, 10, 14], 2.0, 46),
    (87.31, [0, 7, 12, 19], 3.6, 50),
    (116.54, [0, 3, 7, 12], 2.7, 42),
    (103.83, [0, 5, 9, 14], 2.2, 45),
]


def semi(f, s):
    return f * 2 ** (s / 12)


def make(idx, root, chord, step, seconds):
    rng = np.random.default_rng(idx)
    t = np.arange(int(SR * seconds)) / SR
    sig = np.zeros_like(t)
    # Drone pad: detuned partials with slow swells.
    for k, s in enumerate(chord):
        f = semi(root, s)
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * (0.05 + 0.02 * k) * t + k)
        for det in (-0.6, 0.6):
            sig += 0.06 * swell * np.sin(2 * np.pi * (f + det) * t)
    # Soft bells on a pentatonic scale above the drone.
    scale = [0, 2, 4, 7, 9, 12, 14, 16]
    n = int(seconds / step)
    for i in range(n):
        start = i * step + rng.uniform(-0.15, 0.15)
        if start < 0.5 or start > seconds - 2:
            continue
        f = semi(root * 4, scale[rng.integers(len(scale))])
        idx0 = int(start * SR)
        tt = np.arange(int(SR * 2.5)) / SR
        env = np.exp(-tt * 2.2) * (1 - np.exp(-tt * 200))
        bell = env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt))
        end = min(idx0 + len(tt), len(sig))
        sig[idx0:end] += 0.09 * bell[: end - idx0]
    # Fade in / out and normalise.
    fade = int(SR * 2)
    sig[:fade] *= np.linspace(0, 1, fade)
    sig[-fade:] *= np.linspace(1, 0, fade)
    sig /= np.max(np.abs(sig)) * 1.25
    pcm = (sig * 32767).astype(np.int16)

    wav = OUT / f"demo-{idx}.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    mp3 = OUT / f"demo-{idx}.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "64k",
         "-metadata", "title=SADO-KHONA demo sound", "-metadata", "artist=SADO-KHONA (generated test signal)", str(mp3)],
        check=True,
    )
    wav.unlink()
    print(mp3.name, f"{seconds}s", mp3.stat().st_size // 1024, "KB")


for i, p in enumerate(PRESETS, start=1):
    make(i, *p)
