---
name: stickman-animation
description: >
  Make short stick-figure (stickman) explainer and ad videos with Remotion: a
  procedural IK skeleton, pose blending, themed branding, timeline-synced
  procedural sound, 9:16 / 4:5 / 1:1 output, and a visual self-review loop.
  Use when asked for a stickman / stick-figure animation, an animated explainer
  of a product, service or concept, or a short social video "with little
  characters".
---

# Stickman animation

One film = one story of 15 to 35 seconds, ONE hero moment, characters animated
by code (no stock art), and an end card. The toolkit already exists: never
redraw the skeleton, write poses and staging.

## Find or create the toolkit

The toolkit is the `stickman-motion` project (Remotion 4 + React + a Python
sound engine). If the current directory has `src/stickman/rig.tsx`, use it.
Otherwise create a project from the copy shipped with this plugin: it is two
levels above this skill's base directory (the folder holding `package.json`,
`src/`, `sfx/`). Copy it (without `node_modules/` and `out/`) to a new folder,
then `npm install`. Requirements: Node 18+, Python 3 (stdlib only), ffmpeg.

## The toolkit

| File | What it gives you |
|---|---|
| `src/stickman/rig.tsx` | skeleton, poses, drawing, effects, captions, stage, end card |
| `src/theme.tsx` | `Theme` (brand colours, fonts, name, URL, optional logo) + `NIGHT` and `DAY` presets |
| `src/demo/Demo.tsx` | a complete 22 s film ("the bridge"): copy techniques from it |
| `src/template/Film.tsx` | a minimal film to start from |
| `sfx/` + `sfx/cues/demo.py` | procedural music and sound effects, mastered to −14 LUFS |
| `scripts/sheet.mjs` | contact sheets (frames at given times) for the review loop |

### Skeleton

A figure is a `Pose`: hip, torso `lean`, `face` (1 right, −1 left), TARGETS
for both hands and feet, `eyeDy`, `mood` (`neutral | happy | scared | sad`).
Elbows and knees come from two-bone IK: **place hands and feet, never angles.**

- Sizes: torso 118, head radius 34, arms 64+62, legs 80+80, hip 154 px above
  the ground. Ground `GROUND = 1200`; every pose takes an optional `ground`.
- `hands[1]` is the front hand that holds things: draw the object at `inHand(p)`.
- Ready poses: `stand`, `gait` (walk/run by phase), `walk(x0,x1,t0,t1,t)`,
  `run(...)`, `airborne`, `think` (hand on head), `scared`, `sad`, `cheer`
  (or one hop with `once`), `reach` (bend towards a target, k 0..1), `give`,
  `onPhone`, `wave`, `sit` (on a seat), `sitGround`.
- **Animate with `sequence(t, [[t0, pose], [t1, pose], …], fade)`**: each
  segment is a function of time, cross-faded with the previous one (0.14 s).
  Changing `face` between two segments reads as a turn.
- Draw: `<Figures>` (full-stage SVG) containing `<Shadow>` and
  `<Stickman p scale color eye opacity>`. `scale` = pop-in spring, or smaller
  figures for a crowd (0.7 fits six).
- Props and effects: `Token` (coin/point, any colour, `mixColor` to change
  colour while moving), `Phone`, `Confetti`, `Bubble` ("?", "!", "♥" above a
  head via `aboveHead(p)`), `Speech`, `Caption`, `Background`, `Ground`,
  `EndCard`.

A missing pose (juggling, riding, throwing, stumbling…) is written **in the
film file** by composing `stand` + `shoulder`/`head` + `add`. Move it into
`rig.tsx` only when a second film needs it, without changing existing
signatures.

## Method

1. **Story before code.** A real-life problem → the product arrives → ONE hero
   moment (an object drops from the sky, bursts, fills up, lifts someone) →
   one to three facts → end card. Comic for everyday products; gentle and
   reassuring for insurance, health or money worries (a mishap, never a death).
2. **Every on-screen claim has a source** the user can check (their code,
   site, docs). Write the sources in the film's header comment. Anything not
   verified goes in the final report, never invented on screen.
3. **Timeline JSON first** (`timeline-<film>.json`, fps 30): every named
   instant drives both the picture and the sound.
4. **Brand**: add a `Theme` in `src/theme.tsx`. To match an existing brand,
   read its site: theme variables and `theme-color` in its CSS, its fonts
   (put the files in `public/` and load them with `FontFace` +
   `delayRender`), its logo in `public/` (`theme.logo`). Light background:
   dark figures, white `eye`, `grain: 0`.
5. **Film**: copy `src/template/Film.tsx`, register it in `src/Root.tsx`, one
   `<Composition>` per size (1080×1920, 1080×1350, 1080×1080), same component.
6. **Sound**: copy `sfx/cues/demo.py` to `sfx/cues/<film>.py` (same TIMELINE),
   `node scripts/py.mjs -m sfx sfx/cues/<film>.py` → WAV in `public/`, then
   `<Audio src={staticFile('<film>.wav')} />`.
7. **Review loop (mandatory)**: `npx remotion render <Id> out/<x>-draft.mp4
   --scale=0.5 --crf=28`, then `node scripts/sheet.mjs --video
   out/<x>-draft.mp4 --name <x> <t1> <t2> …`, **look at the sheets**, fix,
   repeat until a full pass is clean. Check the 1:1 and 4:5 cuts too.
8. **Finals**: `--crf=18`, one file per size; loudness check
   `ffmpeg -i <mp4> -af ebur128 -f null -` (≈ −14 LUFS); `npx tsc --noEmit`;
   delete drafts.

Several films at once: one agent per one or two films, in parallel, with stub
components already registered in `Root.tsx` (fixed export names) so that no
agent edits shared files. Render with `--concurrency=3`.

## Rules learned the hard way

- **One caption = one line.** A wrapped headline collides with the next one:
  split it into two `Caption`s or lower the size (≈ 0.5 em per bold character).
- **Safe band**: the stage is 1080×1920; `Stage` centres it, so 4:5 shows
  y = 285..1635 and 1:1 shows y = 420..1500. Keep everything readable inside
  the 1:1 band if you ship square.
- An object changing hands glides for 0.1–0.15 s between the two positions
  instead of jumping.
- To reach far, bend (`reach`: lower hip, bigger lean); otherwise IK stops short.
- No synthetic voice-over unless the user asks: on-screen text carries the story.
- Respect the brand's legal wording exactly (licences, intermediaries,
  disclaimers): copy it from the user, never paraphrase or upgrade it.

## Report

Per film: the story in 3–5 lines, every on-screen line with its source, the
files produced, and **what remains to be validated** (unverified facts,
example amounts, invented wording).
