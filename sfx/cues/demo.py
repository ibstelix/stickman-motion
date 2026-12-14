"""Music and sound effects for the Demo: 120 BPM, F major. Times: timeline.json.

    python3 -m sfx sfx/cues/demo.py

Cartoon tone: running footsteps, a falling glissando, a two-note "?",
the bridge lands on an impact, the coin rolls tick-tick and every arrival chimes.
"""

import importlib.util
import os

from sfx.synth import blip, chime, click, envelope, impact, pad, pop, riser, whoosh

_spec = importlib.util.spec_from_file_location("kit_cue", os.path.join(os.path.dirname(__file__), "kit.py"))
_film = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_film)
kick, snare, hat, bass, CHORDS, ROOTS = _film.kick, _film.snare, _film.hat, _film.bass, _film.CHORDS, _film.ROOTS

TIMELINE = "timeline.json"
OUT = "public/demo.wav"
TARGET_LUFS = -14.0
BEAT = 0.5
FA = [174.61, 261.63, 349.23, 440.0, 523.25, 698.46, 880.0]
GAMME = [698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.9]


def score(mix, tl):
    hk, sa, po, al, re, en = tl["hook"], tl["jump"], tl["bridge"], tl["send"], tl["back"], tl["end"]
    dur = tl["duration"]
    put = mix.put

    # pad: ducked over the gap, full from the bridge on
    chords, t, i = [(0, CHORDS[0])], 2.0, 1
    while t < en["logo"]:
        chords.append((t, CHORDS[i % 4]))
        t += 2.0
        i += 1
    chords.append((en["logo"], FA))
    vol = envelope([(0, 0.8), (sa["fall"], 0.8), (sa["fall"] + 0.4, 0.25), (po["land"] - 0.1, 0.25), (po["land"], 1), (dur - 2.5, 1), (dur, 0)])
    mix.put_stereo(0, *pad(dur, chords, volume=vol), gain=0.035)

    plein = [(po["land"], en["logo"] - 0.3)]
    doux = [(hk["l1"], sa["fall"])]

    def dans(t, zones):
        return any(a - 1e-6 <= t < z - 1e-6 for a, z in zones)

    K, S, HC, HO = kick(), snare(), hat(), hat(True)
    for j in range(int(dur / BEAT * 2) + 1):
        t = j * BEAT / 2
        on = j % 2 == 0
        if dans(t, plein):
            if on:
                put(t, K, 0.5)
                if int(round(t / BEAT)) % 2 == 1:
                    put(t, S, 0.18, 0.05)
            else:
                put(t, HO if j % 4 == 1 else HC, 0.08, 0.3)
                bar = int(t // 2.0) % 4
                put(t, bass(ROOTS[bar] * 2, 0.22), 0.3)
        elif dans(t, doux):
            if on and int(round(t / BEAT)) % 2 == 0:
                put(t, K, 0.22)
            if not on:
                put(t, HC, 0.06, 0.3)

    # hook: islands rise, both figures pop in
    put(hk["islands"] + 0.02, blip(87.3, dur=0.9, tau=0.3), 0.22)
    put(hk["islands"] + 0.05, whoosh(0.45, 300, 1600, peak=0.5), 0.1)
    put(hk["left"], pop(700, 420), 0.2, -0.5)
    put(hk["l1"] + 0.3, chime([1046.5, 1318.5], dur=0.6, tau=0.2), 0.08, -0.5)
    put(hk["right"], pop(760, 460), 0.2, 0.5)

    # the run and the failed jump
    n = 0
    t = sa["run"] + 0.09
    while t < sa["takeoff"]:
        put(t, click(900 + 120 * (n % 2), dur=0.04), 0.13, -0.4 + 0.08 * n)
        t += 1 / 5.6
        n += 1
    put(sa["takeoff"] - 0.02, pop(500, 1300, dur=0.22), 0.2, 0.0)
    put(sa["shock"], pop(1400, 900), 0.14, 0.5)
    put(sa["shock"] + 0.02, blip(1760.0, dur=0.25, tau=0.08), 0.08, 0.5)
    put(sa["takeoff"] + 0.3, whoosh(1.1, 2600, 180, peak=0.25), 0.2, 0.1)  # falling glissando
    put(sa["hands"] + 0.24, click(700, dur=0.05), 0.16, -0.2)
    put(sa["hands"] + 0.3, click(760, dur=0.05), 0.14, -0.2)
    put(sa["climb"], whoosh(0.4, 400, 1400, peak=0.5), 0.1, -0.2)
    put(sa["up"], pop(600, 380), 0.12, -0.3)
    # the "?"
    put(sa["think"], blip(783.99, dur=0.3, tau=0.1), 0.12, -0.3)
    put(sa["think"] + 0.22, blip(1174.66, dur=0.45, tau=0.15), 0.12, -0.3)

    # the bridge drops
    put(po["drop"] - 0.05, riser(0.6, 300, 4200), 0.16)
    put(po["drop"], whoosh(0.6, 3200, 500, peak=0.7), 0.14)
    put(po["land"] - 0.01, impact(), 0.34)
    put(po["land"], kick(), 0.5)
    put(po["land"] + 0.02, chime([698.46, 880.0, 1046.5, 1396.9], dur=1.6, tau=0.6), 0.14)

    # the coin rolls across, then back
    for sens, d0, a0, pan0 in ((1, al["drop"], al["arrive"], -0.6), (-1, re["drop"], re["arrive"], 0.6)):
        put(d0, click(2000, dur=0.03), 0.12, pan0)
        steps = 12
        for k in range(steps):
            tt = d0 + 0.1 + k * (a0 - d0 - 0.15) / steps
            put(tt, click(2400 + 60 * k, dur=0.02), 0.05, pan0 - sens * 1.2 * k / steps)
        for k, note in enumerate(GAMME[:4] if sens > 0 else list(reversed(GAMME[:4]))):
            put(d0 + 0.15 + k * 0.25, blip(note, dur=0.35, tau=0.1), 0.05, pan0 - sens * 0.3 * k)
        put(a0, pop(1100, 700), 0.18, -pan0)
        put(a0 + 0.03, chime([1046.5, 1318.5, 1568.0, 2093.0], dur=1.2, tau=0.45), 0.13, -pan0)
        for k in range(8):
            put(a0 + 0.06 + k * 0.035, pop(1500 + 220 * k, 900, dur=0.07), 0.035, -pan0 * 0.6)
    put(re["cap"], whoosh(0.35, 700, 2400, peak=0.5), 0.07)

    put(en["logo"] - 0.6, whoosh(0.45, 2800, 500, peak=0.5), 0.12)

    # end card
    put(en["logo"] - 0.01, impact(0.85), 0.26)
    put(en["logo"], kick(), 0.45)
    put(en["logo"] + 0.05, chime([349.23, 523.25, 698.46, 880.0, 1046.5], dur=3.0, tau=1.2), 0.18)
    put(en["logo"] + 0.62, blip(87.3, dur=1.2, tau=0.5), 0.24)
    put(en["logo"] + 1.4, pop(1300, 650), 0.2)
    put(en["logo"] + 2.0, click(2200, dur=0.03), 0.06)
