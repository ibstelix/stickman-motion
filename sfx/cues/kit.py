"""Drum kit and chords shared by the cue sheets (from claude-motion, MIT)."""

import math
import random

from sfx import dsp
from sfx.synth import SR

BEAT = 0.5
RNG = random.Random(7)

# F - Dm - Bb - C, une mesure (2 s) chacun.
CHORDS = [
    [174.61, 261.63, 349.23, 440.0, 523.25],
    [146.83, 220.0, 293.66, 349.23, 440.0],
    [116.54, 233.08, 293.66, 349.23, 466.16],
    [130.81, 196.0, 261.63, 329.63, 392.0],
]
ROOTS = [43.65, 36.71, 58.27, 65.41]


def kick():
    n = int(0.42 * SR)
    out, ph = [], 0.0
    for i in range(n):
        tt = i / SR
        f = 46 + 110 * math.exp(-tt / 0.035)
        ph += 2 * math.pi * f / SR
        s = math.sin(ph) * math.exp(-tt / 0.16)
        if i < 220:
            s += RNG.uniform(-1, 1) * 0.35 * (1 - i / 220)
        out.append(math.tanh(1.8 * s))
    return out


def snare():
    n = int(0.3 * SR)
    nz = dsp.biquad(dsp.noise(RNG, n), dsp.bp(2600, 0.7))
    out = []
    for i in range(n):
        tt = i / SR
        tone = math.sin(2 * math.pi * 196 * tt) * math.exp(-tt / 0.04)
        out.append(0.9 * nz[i] * math.exp(-tt / 0.07) * 2.2 + 0.5 * tone)
    return out


def hat(open_=False):
    n = int((0.22 if open_ else 0.06) * SR)
    nz = dsp.biquad(dsp.noise(RNG, n), dsp.hp(7500))
    tau = 0.08 if open_ else 0.014
    return [nz[i] * math.exp(-(i / SR) / tau) * 1.6 for i in range(n)]


def bass(freq, dur):
    n = int(dur * SR)
    x = dsp.saw(freq, n)
    x = dsp.biquad(x, dsp.lp(320, 1.1))
    a = int(0.006 * SR)
    return [v * min(1, i / a) * math.exp(-(i / SR) / 0.22) for i, v in enumerate(x)]


