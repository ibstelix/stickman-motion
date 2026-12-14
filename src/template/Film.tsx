// MINIMAL FILM — copy to src/<your-film>/Film.tsx, give it its own timeline JSON,
// register it in src/Root.tsx (one <Composition> per output size), then replace
// the story. See src/demo/Demo.tsx for a complete film.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Grain} from '../components/primitives';
import {POP} from '../lib';
import {Background, Bubble, Caption, Confetti, EndCard, Figures, Ground, Pose, Shadow, Stage, Stickman, Token, aboveHead, cheer, inHand, s, sequence, stand, think, walk} from '../stickman/rig';
import {Theme, ThemeProvider, useTheme} from '../theme';

// Normally imported from a JSON file so the sound cue sheet shares the same times.
const T = {hook: {a: 0.3, exit: 3.5}, hero: {walk: 4.0, boom: 5.2, exit: 8.0}, end: {logo: 9.0}, duration: 13, fps: 30};
export const T_TEMPLATE = T;

const hero = (t: number): Pose =>
  sequence(t, [
    [0, (u) => stand(300, u, 1)],
    [T.hook.exit, (u) => think(300, u, 1)],
    [T.hero.walk, (u) => walk(300, 560, T.hero.walk, T.hero.walk + 1, u)],
    [T.hero.boom, (u) => cheer(560, u, T.hero.boom, 1)],
    [T.hero.exit, (u) => stand(560, u, 1)],
  ]);

const Film: React.FC = () => {
  const th = useTheme();
  const f = useCurrentFrame();
  const t = f / T.fps;
  const {width, height} = useVideoConfig();
  const p = hero(t);
  const appear = s(f, T.hook.a, POP);
  const world = 1 - Math.min(1, Math.max(0, (t - (T.end.logo - 0.5)) / 0.4));
  return (
    <AbsoluteFill style={{overflow: 'hidden', fontFamily: th.font, color: th.text}}>
      <Background t={t} flash={T.hero.boom} />
      <Stage width={width} height={height}>
        <div style={{position: 'absolute', inset: 0, opacity: world}}>
          <Ground t={t} />
          <Figures>
            <Shadow p={p} scale={appear} />
            <Stickman p={p} scale={appear} />
          </Figures>
          <Token at={inHand(p)} scale={appear} />
          <Bubble t={t} t0={T.hook.exit + 0.2} t1={T.hero.walk} at={aboveHead(p)} sign="?" />
          <Confetti t={t} t0={T.hero.boom} x={560} y={900} seed={3} />
        </div>
        <Caption t={t} t0={T.hook.a} t1={T.hook.exit} top={470}>
          One line, only one.
        </Caption>
        <EndCard f={f} t={t} t0={T.end.logo} l1="First line," l2="second line." />
      </Stage>
      {th.grain > 0 && <Grain frame={f} opacity={th.grain} />}
    </AbsoluteFill>
  );
};

export const Template: React.FC<{theme: Theme}> = ({theme}) => (
  <ThemeProvider theme={theme}>
    <Film />
  </ThemeProvider>
);
