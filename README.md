# stickman-motion

Stick-figure explainer videos made with code. Characters, poses, timing and
sound come from TypeScript and Python, so the whole film can be versioned,
re-themed and rendered again in a few minutes. The project is also a
**Claude Code plugin**: its skill writes these films for you, then reviews them
frame by frame.

![demo](docs/demo.gif)

- **An IK skeleton.** You place the hands and feet and two-bone IK solves the
  elbows and knees. It comes with ready-made poses: stand, walk, run, jump,
  think, scared, sad, cheer, reach, give, phone, wave, sit.
- **Pose blending.** `sequence(t, [[t0, pose], …])` cross-fades one segment
  into the next, and a change of facing reads as a turn.
- **Themes.** Brand colours, fonts, name, URL and logo live in one object, so
  the same film can be re-skinned. Two presets are included: `NIGHT` and `DAY`.
- **Every format from one stage.** The 1080×1920 stage is centred to render
  9:16, 4:5 and 1:1.
- **Procedural sound.** Music and effects are generated in Python (standard
  library only) from the same timeline JSON as the picture, then mastered to
  −14 LUFS.
- **A review loop.** Contact sheets let you, or Claude, check frames before
  rendering the finals.

## Quick start

Requirements: Node 18+, Python 3, ffmpeg.

```bash
npm install
npm run sfx          # generate public/demo.wav from timeline.json
npm run studio       # preview in Remotion Studio
npm run render       # out/demo.mp4 (9:16)
npm run render:4x5   # out/demo-4x5.mp4
npm run render:1x1   # out/demo-1x1.mp4
```

## Make your own film

1. Add your brand to `src/theme.tsx`. Copy `NIGHT` or `DAY` and change the
   colours, `name`, `url` and optionally `logo` (a file in `public/`).
2. Copy `src/template/Film.tsx` and register it in `src/Root.tsx`, with one
   `<Composition>` per output size.
3. Put your times in a timeline JSON file. Copy `sfx/cues/demo.py` and point it
   at that file to get matching sound.
4. Run a draft render, make contact sheets with
   `node scripts/sheet.mjs --video out/draft.mp4 2.0 5.5 9.1`, fix what you
   see, then render the finals.

`src/demo/Demo.tsx` is a complete 22-second film to learn from. It has a failed
jump, a climb back up, a bridge falling from the sky, and a coin that changes
colour as it rolls across.

```tsx
const hero = (t: number) =>
  sequence(t, [
    [0,   (u) => stand(300, u, 1)],
    [3.5, (u) => think(300, u, 1)],                // scratches his head
    [4.0, (u) => walk(300, 560, 4.0, 5.0, u)],     // walks, no foot sliding
    [5.2, (u) => cheer(560, u, 5.2, 1)],           // jumps for joy
  ]);
```

## Use it with Claude Code

Install it as a plugin:

```
/plugin marketplace add ibstelix/stickman-motion
/plugin install stickman-motion@stickman-motion
```

Then ask, for example: *« Make a 20-second stickman video explaining how our
app splits a restaurant bill, in our brand colours »*. The
`stickman-animation` skill follows this sequence:

1. writes the story, built around one key moment;
2. lists the source of every claim the film makes;
3. builds the theme and the timeline;
4. animates the film;
5. generates the sound;
6. reviews contact sheets until a full pass is clean;
7. renders every format and reports what still needs a human check.

If you open this repository itself in Claude Code, the skill is already
available through `.claude/skills/`.

## Layout

```
src/stickman/rig.tsx    skeleton, poses, props, effects, captions, stage, end card
src/theme.tsx           Theme type + NIGHT / DAY presets
src/demo/Demo.tsx       complete example film
src/template/Film.tsx   minimal starting point
sfx/                    procedural sound engine (stdlib Python)
sfx/cues/               cue sheets (demo.py, kit.py drums & chords)
scripts/sheet.mjs       contact sheets for the review loop
skills/                 the Claude Code skill
.claude-plugin/         plugin + marketplace manifests
```

## License

MIT. The sound engine and a few helpers come from
[claude-motion](https://github.com/whaleyxbt/claude-motion), which is also
under the MIT License. See `THIRD_PARTY_NOTICES.md`.
