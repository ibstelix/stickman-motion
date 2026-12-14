import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timeline from '../../timeline.json';
import {Grain} from '../components/primitives';
import {POP} from '../lib';
import {
  Background,
  Bubble,
  Caption,
  Confetti,
  EndCard,
  Figures,
  GROUND,
  P,
  Pose,
  STAGE_H,
  STAGE_W,
  Shadow,
  Stage,
  Stickman,
  Token,
  aboveHead,
  add,
  airborne,
  cheer,
  clamp01,
  easeIn,
  easeInOut,
  easeOut,
  inHand,
  lerp,
  mix,
  mixColor,
  prog,
  pt,
  reach,
  s,
  sequence,
  shoulder,
  stand,
  standY,
  think,
  scared,
  gait,
} from '../stickman/rig';
import {Theme, ThemeProvider, useTheme} from '../theme';

/*
 * DEMO — "The bridge". ~22 s, 30 fps, 120 BPM.
 * Two islands and a gap. He tries to jump across with his coin, falls, climbs
 * back, scratches his head. Your product drops from the sky and becomes the
 * bridge: the coin rolls across (changing colour), then comes back.
 * Replace the copy and the theme with your own product.
 */

export const T_DEMO = timeline;
const TL = timeline;
const HK = TL.hook;
const JU = TL.jump;
const BR = TL.bridge;
const SE = TL.send;
const BK = TL.back;
const EN = TL.end;

const EDGE_L = 380;
const EDGE_R = 700;
const DECK = 1196;
const DECK_LOW = 1246;
const R = 30;
const COIN_Y = DECK - 10 - R;
const COIN_L = 412;
const COIN_R = 660;
const UP = standY();

/* ------------------------------------------------------------ poses specific to this film */

const hang = (hipY: number, t: number, hands: 'up' | 'edge'): Pose => {
  const hip = pt(EDGE_L + 24 + Math.sin(t * 5) * 3, hipY);
  const b = {hip, lean: 0.06, face: -1};
  const sh = shoulder(b);
  const edge: [P, P] = [pt(EDGE_L - 34, GROUND + 2), pt(EDGE_L - 8, GROUND + 2)];
  const up: [P, P] = [add(sh, 18 + Math.sin(t * 20) * 10, -118), add(sh, -6 + Math.sin(t * 20 + 2) * 10, -124)];
  return {
    ...b,
    hands: hands === 'edge' ? edge : up,
    feet: [add(hip, -16 + Math.sin(t * 6) * 12, 152), add(hip, 14 + Math.sin(t * 6 + 2) * 12, 150)],
    eyeDy: -4,
    mood: 'scared',
  };
};

const climb = (t: number): Pose => {
  const p = prog(t, JU.climb, JU.up - 0.05, easeInOut);
  const hip = pt(lerp(EDGE_L + 24, 300, p), lerp(GROUND + 232, UP, easeOut(p)) - Math.sin(Math.PI * p) * 46);
  const b = {hip, lean: 0.55 * Math.sin(Math.PI * p), face: -1};
  const sh = shoulder(b);
  const edge: [P, P] = [pt(EDGE_L - 34, GROUND + 2), pt(EDGE_L - 8, GROUND + 2)];
  const free: [P, P] = [add(sh, 22, 118), add(sh, -46, 92)];
  const hanging: [P, P] = [add(hip, -16, 152), add(hip, 14, 150)];
  const onGround: [P, P] = [pt(hip.x - 21, GROUND), pt(hip.x + 21, GROUND)];
  const km = prog(p, 0.45, 0.85);
  const kp = prog(p, 0.4, 0.9);
  return {
    ...b,
    hands: [mix(edge[0], free[0], km), mix(edge[1], free[1], km)],
    feet: [mix(hanging[0], onGround[0], kp), mix(hanging[1], onGround[1], kp)],
    eyeDy: 0,
    mood: 'neutral',
  };
};

const X_L = 170;
const poseLeft = (t: number): Pose =>
  sequence(t, [
    [0, (u) => stand(X_L, u, 1)],
    [JU.run, (u) => gait(lerp(X_L, 352, clamp01((u - JU.run) / (JU.takeoff - JU.run))), (u - JU.run) * Math.PI * 2 * 2.8, 1, 62, 48, 0.3)],
    [JU.takeoff, (u) => airborne(pt(352 + 250 * (u - JU.takeoff), UP - 900 * (u - JU.takeoff) + 1600 * (u - JU.takeoff) ** 2), 1, u - JU.takeoff)],
    [JU.hands, (u) => hang(lerp(GROUND + 560, GROUND + 240, prog(u, JU.hands, JU.hands + 0.25, easeOut)), u, 'up')],
    [JU.hands + 0.25, (u) => hang(GROUND + 236, u, 'edge')],
    [JU.climb, climb],
    [JU.up, (u) => stand(300, u, -1)],
    [JU.up + 0.15, (u) => think(300, u, 1)],
    [JU.exit, (u) => stand(300, u, 1, u > BR.drop - 0.1 ? -9 : 0)],
    [BR.land, (u) => cheer(300, u, BR.land, 1, 46, true)],
    [BR.land + 0.45, (u) => stand(300, u, 1)],
    [SE.drop - 0.4, (u) => reach(330, u, 1, prog(u, SE.drop - 0.4, SE.drop - 0.02, easeInOut) * (1 - prog(u, SE.drop + 0.08, SE.drop + 0.45)), pt(COIN_L, COIN_Y))],
    [SE.drop + 0.45, (u) => stand(330, u, 1)],
    [SE.joy, (u) => cheer(330, u, SE.joy, 1)],
    [BK.cap - 0.1, (u) => stand(330, u, 1)],
    [BK.arrive - 0.35, (u) => reach(330, u, 1, prog(u, BK.arrive - 0.35, BK.arrive - 0.02, easeInOut), pt(COIN_L, COIN_Y))],
    [BK.joy, (u) => cheer(330, u, BK.joy, 1)],
    [BK.exit, (u) => stand(330, u, 1)],
  ]);

const X_R = 870;
const X_R2 = 760;
const poseRight = (t: number): Pose =>
  sequence(t, [
    [0, (u) => stand(X_R, u, -1)],
    [JU.shock, (u) => scared(X_R, u, -1)],
    [JU.up - 1.2, (u) => stand(X_R, u, -1)],
    [BR.land, (u) => cheer(X_R, u, BR.land, -1, 46, true)],
    [BR.land + 0.45, (u) => stand(X_R, u, -1)],
    [SE.drop + 0.2, (u) => {
      const k = clamp01((u - SE.drop - 0.2) / 0.5);
      return gait(lerp(X_R, X_R2, k), (u - SE.drop - 0.2) * Math.PI * 4, -1, 34 * Math.sin(Math.PI * k), 22, 0.06);
    }],
    [SE.drop + 0.75, (u) => stand(X_R2, u, -1)],
    [SE.arrive - 0.3, (u) => reach(X_R2, u, -1, prog(u, SE.arrive - 0.3, SE.arrive - 0.02, easeInOut), pt(COIN_R, COIN_Y))],
    [SE.joy, (u) => cheer(X_R2, u, SE.joy, -1)],
    [BK.drop - 0.3, (u) => reach(X_R2, u, -1, prog(u, BK.drop - 0.3, BK.drop - 0.02, easeInOut) * (1 - prog(u, BK.drop + 0.08, BK.drop + 0.4)), pt(COIN_R, COIN_Y))],
    [BK.drop + 0.4, (u) => stand(X_R2, u, -1)],
    [BK.joy, (u) => cheer(X_R2, u, BK.joy, -1)],
    [BK.exit, (u) => stand(X_R2, u, -1)],
  ]);

/* ------------------------------------------------------------ the coin */

type Coin = {at: P; tint: number; rot: number};
const coin = (t: number, l: Pose, r: Pose): Coin => {
  const roll = (a: number, b: number, t0: number, t1: number, ta: number, tb: number): Coin => {
    const k = prog(t, t0, t1, easeInOut);
    const x = lerp(a, b, k);
    return {at: pt(x, COIN_Y), tint: lerp(ta, tb, prog(k, 0.3, 0.75)), rot: ((x - a) / R) * (180 / Math.PI)};
  };
  const held = (p: Pose, tint: number): Coin => ({at: inHand(p), tint, rot: 0});
  const glide = (a: Coin, b: Coin, k: number): Coin => ({at: mix(a.at, b.at, k), tint: lerp(a.tint, b.tint, k), rot: lerp(a.rot, b.rot, k)});
  const go = roll(COIN_L, COIN_R, SE.drop + 0.06, SE.arrive, 0, 1);
  const ret = roll(COIN_R, COIN_L, BK.drop + 0.06, BK.arrive, 1, 0);
  if (t < SE.drop) return held(l, 0);
  if (t < SE.arrive) return glide(held(l, 0), go, prog(t, SE.drop, SE.drop + 0.12));
  if (t < BK.drop) return glide(go, held(r, 1), prog(t, SE.arrive, SE.arrive + 0.1));
  if (t < BK.arrive) return glide(held(r, 1), ret, prog(t, BK.drop, BK.drop + 0.12));
  return glide(ret, held(l, 0), prog(t, BK.arrive, BK.arrive + 0.1));
};

/* ------------------------------------------------------------ set */

const Islands: React.FC<{t: number}> = ({t}) => {
  const th = useTheme();
  const dy = (1 - prog(t, HK.islands, HK.islands + 0.55, easeOut)) * 520;
  const island = (x0: number, x1: number, color: string, label: string, cx: number) => (
    <div style={{position: 'absolute', left: x0, top: GROUND + dy, width: x1 - x0, height: STAGE_H - GROUND + 40}}>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${th.ground} 0%, transparent 78%)`, borderRadius: 18}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 9, borderRadius: 9, background: color, boxShadow: `0 0 34px ${color}`}} />
      <div style={{position: 'absolute', left: cx - x0 - 250, width: 500, top: 64, textAlign: 'center', fontFamily: th.fontDisplay, fontSize: 46, fontWeight: 800, color}}>{label}</div>
    </div>
  );
  return (
    <>
      {island(-40, EDGE_L, th.left, 'Here', 190)}
      {island(EDGE_R, STAGE_W + 40, th.right, 'There', 890)}
    </>
  );
};

const Bridge: React.FC<{t: number}> = ({t}) => {
  const th = useTheme();
  if (t < BR.drop) return null;
  const k = prog(t, BR.drop, BR.land, easeIn);
  const u = t - BR.land;
  const bounce = u > 0 ? -Math.sin(u * 22) * Math.exp(-u * 9) * 20 : 0;
  const goOn = prog(t, SE.drop, SE.drop + 0.2) * (1 - prog(t, SE.arrive, SE.arrive + 0.5));
  const backOn = prog(t, BK.drop, BK.drop + 0.2) * (1 - prog(t, BK.arrive, BK.arrive + 0.5));
  const st = {fill: 'none', strokeWidth: 22, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return (
    <svg width={STAGE_W} height={STAGE_H} style={{position: 'absolute', inset: 0, overflow: 'visible', transform: `translateY(${(1 - k) * -1400 + bounce}px) rotate(${(1 - k) * -22}deg)`, transformOrigin: '540px 1220px'}}>
      <defs>
        <linearGradient id="br" x1="370" x2="710" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={th.accent} />
          <stop offset="1" stopColor={th.accent2} />
        </linearGradient>
      </defs>
      <path d={`M368 ${DECK} H708 L684 ${DECK - 28}`} {...st} stroke="url(#br)" style={{filter: `drop-shadow(0 0 ${14 + 30 * goOn}px ${th.accent})`}} />
      <path d={`M712 ${DECK_LOW} H372 L396 ${DECK_LOW + 28}`} {...st} stroke="url(#br)" style={{filter: `drop-shadow(0 0 ${14 + 30 * backOn}px ${th.accent2})`}} />
    </svg>
  );
};

/* ------------------------------------------------------------ film */

const Film: React.FC = () => {
  const th = useTheme();
  const f = useCurrentFrame();
  const t = f / TL.fps;
  const {width, height} = useVideoConfig();
  const l = poseLeft(t);
  const r = poseRight(t);
  const el = s(f, HK.left, POP);
  const er = s(f, HK.right, POP);
  const c = coin(t, l, r);
  const world = 1 - prog(t, EN.logo - 0.6, EN.logo - 0.1, easeInOut);
  const u = t - BR.land;
  const shake = u > 0 && u < 0.4 ? Math.sin(u * 70) * 14 * (1 - u / 0.4) : 0;
  const overGap = (p: Pose) => p.hip.x < EDGE_L - 6 || p.hip.x > EDGE_R + 6;
  return (
    <AbsoluteFill style={{overflow: 'hidden', fontFamily: th.font, color: th.text}}>
      <Background t={t} flash={BR.land} />
      <Stage width={width} height={height}>
        <div style={{position: 'absolute', inset: 0, opacity: world, transform: `translateY(${shake}px)`}}>
          <Islands t={t} />
          <Bridge t={t} />
          <Figures>
            <Shadow p={l} scale={el} visible={overGap(l)} />
            <Shadow p={r} scale={er} />
            <Stickman p={r} scale={er} />
            <Stickman p={l} scale={el} />
          </Figures>
          <Token at={c.at} color={mixColor(th.left, th.right, c.tint)} rot={c.rot} scale={s(f, HK.l1 + 0.3, POP)} />
          <Bubble t={t} t0={JU.think} t1={JU.exit} at={aboveHead(l, 26)} sign="?" />
          <Bubble t={t} t0={JU.shock} t1={JU.up - 1.2} at={aboveHead(r, 10)} sign="!" color={th.accent2} />
          <Confetti t={t} t0={SE.arrive} x={COIN_R + 60} y={COIN_Y - 40} seed={3} />
          <Confetti t={t} t0={BK.arrive} x={COIN_L - 60} y={COIN_Y - 40} seed={11} />
        </div>
        <Caption t={t} t0={HK.l1} t1={HK.exit} top={470}>
          Your coin is <span style={{color: th.left}}>here.</span>
        </Caption>
        <Caption t={t} t0={HK.l2} t1={HK.exit} top={570} size={70}>
          Your friend is <span style={{color: th.right}}>there.</span>
        </Caption>
        <Caption t={t} t0={JU.cap} t1={JU.exit} top={470} size={92}>
          In between…
        </Caption>
        <Caption t={t} t0={JU.cap + 0.45} t1={JU.exit} top={570} size={92}>
          <span style={{color: th.dim}}>nothing.</span>
        </Caption>
        <Caption t={t} t0={BR.cap} t1={BR.exit} top={470} size={92}>
          <span style={{color: th.accent}}>{th.name}</span>
        </Caption>
        <Caption t={t} t0={BR.cap + 0.15} t1={BR.exit} top={570} size={84}>
          builds the bridge.
        </Caption>
        <Caption t={t} t0={SE.cap} t1={BK.exit} top={470} size={84}>
          <span style={{color: th.left}}>Here</span> → <span style={{color: th.right}}>there</span>
        </Caption>
        <Caption t={t} t0={BK.cap} t1={BK.exit} top={575} size={84}>
          and back again.
        </Caption>
        <EndCard f={f} t={t} t0={EN.logo} l1="Your money," l2={<>wherever <span style={{color: th.warm}}>they are.</span></>} note="A stickman-motion demo." />
      </Stage>
      <Audio src={staticFile('demo.wav')} />
      {th.grain > 0 && <Grain frame={f} opacity={th.grain} />}
    </AbsoluteFill>
  );
};

/** The demo, themed. Pass any Theme (see src/theme.tsx). */
export const Demo: React.FC<{theme: Theme}> = ({theme}) => (
  <ThemeProvider theme={theme}>
    <Film />
  </ThemeProvider>
);
