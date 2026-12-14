import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Mask} from '../components/primitives';
import {POP, SLAM, clamp01, easeIn, easeInOut, easeOut, lerp, prog, rand, smooth, sp} from '../lib';
import {useTheme} from '../theme';

/*
 * STICKMAN RIG
 * A figure is a Pose: hip position, torso lean, facing (1 right, -1 left),
 * TARGETS for both hands and both feet, eye offset and mood. Elbows and knees
 * are solved with two-bone IK, so you place hands and feet, never angles.
 * Animate with `sequence(t, [[t0, pose(t)], ...])`: consecutive segments are
 * cross-faded, a change of facing reads as a turn.
 *
 * Stage: 1080 x 1920 (9:16). The 4:5 cut (1080 x 1350) shows the band
 * y = 285..1635 and the 1:1 cut y = 420..1500 when the stage is centred
 * (see `Stage`). Keep everything that must be read inside the 1:1 band.
 * Every pose takes an optional `ground` (y of the feet), 1200 by default.
 */

export const FPS = 30;
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const GROUND = 1200;
export const s = (f: number, t: number, cfg = {}) => sp(f, t, cfg, FPS);

export type P = {x: number; y: number};
export type Mood = 'neutral' | 'happy' | 'scared' | 'sad';
export type Pose = {
  hip: P;
  lean: number;
  face: number;
  hands: [P, P]; // [0] back hand, [1] front hand (the one that holds things)
  feet: [P, P];
  eyeDy: number;
  mood: Mood;
};

export const TORSO = 118;
export const HEAD = 34;
export const ARM = [64, 62];
export const LEG = [80, 80];
export const HIP_HEIGHT = 154;
export const standY = (ground = GROUND) => ground - HIP_HEIGHT;

export const pt = (x: number, y: number): P => ({x, y});
export const add = (a: P, dx: number, dy: number): P => ({x: a.x + dx, y: a.y + dy});
export const mix = (a: P, b: P, k: number): P => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k)});

export const shoulder = (p: {hip: P; lean: number; face: number}) => pt(p.hip.x + Math.sin(p.lean) * p.face * TORSO, p.hip.y - Math.cos(p.lean) * TORSO);
export const head = (p: {hip: P; lean: number; face: number}) => {
  const k = (TORSO + HEAD + 12) / TORSO;
  const sh = shoulder(p);
  return pt(p.hip.x + (sh.x - p.hip.x) * k, p.hip.y + (sh.y - p.hip.y) * k);
};
/** Where to draw an object held in the front hand. */
export const inHand = (p: Pose, dy = -26) => add(p.hands[1], p.face * 8, dy);
/** Top of the head, for bubbles. */
export const aboveHead = (p: Pose, dx = 20) => add(head(p), dx * p.face, -50);

/** Two-bone IK; `pref` picks which way the elbow / knee bends. */
export const ik = (root: P, target: P, a: number, b: number, pref: (j: P) => number): [P, P] => {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const d = Math.hypot(dx, dy);
  const dc = Math.min(Math.max(d, Math.abs(a - b) + 1), a + b - 0.5);
  const base = Math.atan2(dy, dx);
  const off = Math.acos(Math.min(1, Math.max(-1, (a * a + dc * dc - b * b) / (2 * a * dc))));
  const j1 = pt(root.x + a * Math.cos(base + off), root.y + a * Math.sin(base + off));
  const j2 = pt(root.x + a * Math.cos(base - off), root.y + a * Math.sin(base - off));
  const j = pref(j1) >= pref(j2) ? j1 : j2;
  return [j, pt(root.x + dc * Math.cos(base), root.y + dc * Math.sin(base))];
};

export const blend = (a: Pose, b: Pose, k: number): Pose => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    hip: mix(a.hip, b.hip, k),
    lean: lerp(a.lean, b.lean, k),
    face: k < 0.5 ? a.face : b.face,
    hands: [mix(a.hands[0], b.hands[0], k), mix(a.hands[1], b.hands[1], k)],
    feet: [mix(a.feet[0], b.feet[0], k), mix(a.feet[1], b.feet[1], k)],
    eyeDy: lerp(a.eyeDy, b.eyeDy, k),
    mood: k < 0.5 ? a.mood : b.mood,
  };
};

/** Segments [start, pose(t)]; consecutive segments cross-fade over `fade` seconds. */
export const sequence = (t: number, segs: [number, (t: number) => Pose][], fade = 0.14): Pose => {
  let i = 0;
  while (i + 1 < segs.length && t >= segs[i + 1][0]) i++;
  const cur = segs[i][1](t);
  if (i === 0) return cur;
  const u = (t - segs[i][0]) / fade;
  return u >= 1 ? cur : blend(segs[i - 1][1](t), cur, smooth(u));
};

/* ------------------------------------------------------------ poses */

export const stand = (x: number, t: number, face: number, eyeDy = 0, ground = GROUND): Pose => {
  const hip = pt(x, standY(ground) + Math.sin(t * 2.6 + x) * 2.5);
  const b = {hip, lean: 0.04, face};
  const sh = shoulder(b);
  return {...b, hands: [add(sh, -face * 22, 118), add(sh, face * 46, 92)], feet: [pt(x - 21, ground), pt(x + 21, ground)], eyeDy, mood: 'neutral'};
};

/** Gait at phase `ph`. Walk: stride 34, lift 22, lean 0.06. Run: 62, 48, 0.3. */
export const gait = (x: number, ph: number, face: number, stride = 34, lift = 22, lean = 0.06, ground = GROUND): Pose => {
  const hip = pt(x, standY(ground) + 3 - (stride / 6) * Math.abs(Math.cos(ph)));
  const b = {hip, lean, face};
  const sh = shoulder(b);
  const foot = (q: number) => pt(x + face * Math.sin(q) * stride, ground - Math.max(0, Math.cos(q)) * lift);
  return {
    ...b,
    hands: [add(sh, -face * Math.sin(ph) * stride * 0.75, 96), add(sh, face * (Math.sin(ph) * stride * 0.75 + 14), 88)],
    feet: [foot(ph), foot(ph + Math.PI)],
    eyeDy: 0,
    mood: 'neutral',
  };
};

/** Walk from x0 to x1 between t0 and t1 (phase locked to distance, no foot sliding). */
export const walk = (x0: number, x1: number, t0: number, t1: number, t: number, ground = GROUND): Pose => {
  const k = clamp01((t - t0) / (t1 - t0));
  const x = lerp(x0, x1, easeInOut(k));
  const ramp = Math.min(1, Math.sin(Math.PI * k) * 3);
  return gait(x, (Math.abs(x - x0) / 136) * Math.PI * 2, x1 >= x0 ? 1 : -1, 34 * ramp, 22 * ramp, 0.06, ground);
};

/** Run from x0 to x1 between t0 and t1. */
export const run = (x0: number, x1: number, t0: number, t1: number, t: number, ground = GROUND): Pose => {
  const k = clamp01((t - t0) / (t1 - t0));
  const x = lerp(x0, x1, k);
  const ramp = Math.min(1, k * 8, (1 - k) * 8);
  return gait(x, (Math.abs(x - x0) / 250) * Math.PI * 2, x1 >= x0 ? 1 : -1, 62 * ramp, 48 * ramp, 0.3 * ramp, ground);
};

/** In the air, flailing (falls, jumps). `u` = seconds since take-off. */
export const airborne = (hip: P, face: number, u: number): Pose => {
  const b = {hip, lean: -0.18, face};
  const sh = shoulder(b);
  return {
    ...b,
    hands: [add(sh, -face * 58 + Math.sin(u * 22) * 24, -64 + Math.cos(u * 22) * 30), add(sh, face * 60 + Math.sin(u * 22 + 2) * 24, -80 + Math.cos(u * 22 + 2) * 30)],
    feet: [add(hip, face * 34 + Math.sin(u * 18) * 22, 128), add(hip, -face * 20 + Math.sin(u * 18 + 3) * 22, 136)],
    eyeDy: 3,
    mood: 'scared',
  };
};

/** Scratching the head (pair with a "?" Bubble). */
export const think = (x: number, t: number, face: number, ground = GROUND): Pose => {
  const p = stand(x, t, face, 0, ground);
  const h = head(p);
  return {...p, lean: 0.02, hands: [add(h, -face * 30 + Math.sin(t * 17) * 6, -24), p.hands[1]], eyeDy: -5};
};

/** Hands on cheeks, shivering. */
export const scared = (x: number, t: number, face: number, ground = GROUND): Pose => {
  const p = stand(x + Math.sin(t * 40) * 2, t, face, 0, ground);
  const b = {...p, lean: -0.1};
  const h = head(b);
  return {...b, hands: [add(h, -24, 20), add(h, 24, 20)], mood: 'scared', eyeDy: 2};
};

/** Slumped shoulders, head down. */
export const sad = (x: number, t: number, face: number, ground = GROUND): Pose => {
  const p = stand(x, t * 0.5, face, 8, ground);
  const b = {...p, lean: 0.22, hip: add(p.hip, 0, 6)};
  const sh = shoulder(b);
  return {...b, hands: [add(sh, -face * 6, 124), add(sh, face * 10, 124)], mood: 'sad'};
};

/** Arms up, hopping. `once` = a single small hop that settles. */
export const cheer = (x: number, t: number, t0: number, face: number, height = 64, once = false, ground = GROUND): Pose => {
  const u = t - t0;
  const amp = once ? Math.exp(-u * 5) : 1;
  const hop = Math.abs(Math.sin(u * Math.PI * 2.4)) * height * amp;
  const hip = pt(x, standY(ground) - hop);
  const b = {hip, lean: 0.02, face};
  const sh = shoulder(b);
  const feetY = Math.min(ground, hip.y + 150);
  return {...b, hands: [add(sh, -54, -108 + Math.sin(u * 14) * 10), add(sh, 54, -112 + Math.sin(u * 14 + 1) * 10)], feet: [pt(x - 18, feetY), pt(x + 18, feetY)], eyeDy: -3, mood: 'happy'};
};

/** Bend over and reach the front hand to `target` (k = 0..1). */
export const reach = (x: number, t: number, face: number, k: number, target: P, ground = GROUND): Pose => {
  const hip = pt(x, standY(ground) + 50 * k);
  const b = {hip, lean: 0.06 + 0.72 * k, face};
  const sh = shoulder(b);
  return {...b, hands: [add(sh, -face * 34, 100), mix(add(sh, face * 46, 92), target, k)], feet: [pt(x - 24, ground), pt(x + 24, ground)], eyeDy: 6 * k, mood: 'neutral'};
};

/** Hold the front hand out at chest height towards `target` (give, show). */
export const give = (x: number, t: number, face: number, k: number, target: P, ground = GROUND): Pose => {
  const p = stand(x, t, face, 0, ground);
  return {...p, lean: 0.04 + 0.12 * k, hands: [p.hands[0], mix(p.hands[1], target, k)]};
};

/** Looking at a phone held in both hands (draw it with <Phone at={inHand(p, -10)} />). */
export const onPhone = (x: number, t: number, face: number, ground = GROUND): Pose => {
  const p = stand(x, t, face, 0, ground);
  const sh = shoulder(p);
  const tap = Math.max(0, Math.sin(t * 9)) * 6;
  return {...p, lean: 0.1, hands: [add(sh, face * 30, 66 - tap), add(sh, face * 48, 70)], eyeDy: 9};
};

/** Waving with the front hand. */
export const wave = (x: number, t: number, face: number, ground = GROUND): Pose => {
  const p = stand(x, t, face, -2, ground);
  const sh = shoulder(p);
  return {...p, hands: [p.hands[0], add(sh, face * (40 + Math.sin(t * 14) * 22), -96)], mood: 'happy'};
};

/** Sitting on the ground, legs forward (after a fall, or resting). */
export const sitGround = (x: number, t: number, face: number, mood: Mood = 'sad', ground = GROUND): Pose => {
  const hip = pt(x, ground - 14);
  const b = {hip, lean: 0.12 + Math.sin(t * 1.5) * 0.02, face};
  const sh = shoulder(b);
  return {...b, hands: [add(hip, -face * 40, 6), add(sh, face * 30, 100)], feet: [pt(x + face * 120, ground), pt(x + face * 150, ground)], eyeDy: 4, mood};
};

/** Sitting on a seat at height `seatY` (chair, bench, motorbike). */
export const sit = (x: number, seatY: number, t: number, face: number, ground = GROUND): Pose => {
  const hip = pt(x, seatY);
  const b = {hip, lean: 0.06 + Math.sin(t * 2) * 0.01, face};
  const sh = shoulder(b);
  return {...b, hands: [add(sh, -face * 10, 110), add(sh, face * 56, 84)], feet: [pt(x + face * 70, ground), pt(x + face * 96, ground)], eyeDy: 0, mood: 'neutral'};
};

/* ------------------------------------------------------------ drawing */

export const Stickman: React.FC<{p: Pose; scale?: number; color?: string; eye?: string; opacity?: number}> = ({p, scale = 1, color, eye, opacity = 1}) => {
  const th = useTheme();
  if (scale <= 0.001) return null;
  const c = color ?? th.figure;
  const e = eye ?? th.eye;
  const sh = shoulder(p);
  const h = head(p);
  const elbow = (j: P) => j.y;
  const knee = (j: P) => (j.x - p.hip.x) * p.face;
  const [e0, h0] = ik(sh, p.hands[0], ARM[0], ARM[1], elbow);
  const [e1, h1] = ik(sh, p.hands[1], ARM[0], ARM[1], elbow);
  const [k0, f0] = ik(p.hip, p.feet[0], LEG[0], LEG[1], knee);
  const [k1, f1] = ik(p.hip, p.feet[1], LEG[0], LEG[1], knee);
  const stroke = {fill: 'none', stroke: c, strokeWidth: 14, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const limb = (a: P, b: P, d: P) => `M${a.x} ${a.y} L${b.x} ${b.y} L${d.x} ${d.y}`;
  const ox = (p.feet[0].x + p.feet[1].x) / 2;
  const oy = Math.max(p.feet[0].y, p.feet[1].y);
  const eyeAt = add(h, p.face * 13, -4 + p.eyeDy);
  const mouth = (up: boolean) =>
    `M${h.x + p.face * 2 - 9} ${h.y + (up ? 10 : 19)} Q${h.x + p.face * 6} ${h.y + (up ? 22 : 11)} ${h.x + p.face * 10 + 9} ${h.y + (up ? 10 : 19)}`;
  return (
    <g transform={`translate(${ox} ${oy}) scale(${scale}) translate(${-ox} ${-oy})`} opacity={opacity}>
      <path d={limb(p.hip, k1, f1)} {...stroke} opacity={0.75} />
      <path d={limb(sh, e0, h0)} {...stroke} opacity={0.75} />
      <path d={`M${p.hip.x} ${p.hip.y} L${sh.x} ${sh.y}`} {...stroke} />
      <path d={limb(p.hip, k0, f0)} {...stroke} />
      <path d={limb(sh, e1, h1)} {...stroke} />
      <circle cx={h.x} cy={h.y} r={HEAD} fill={c} />
      <circle cx={eyeAt.x} cy={eyeAt.y} r={5} fill={e} />
      {p.mood === 'happy' && <path d={mouth(true)} fill="none" stroke={e} strokeWidth={4.5} strokeLinecap="round" />}
      {p.mood === 'sad' && <path d={mouth(false)} fill="none" stroke={e} strokeWidth={4.5} strokeLinecap="round" />}
      {p.mood === 'scared' && <ellipse cx={h.x + p.face * 10} cy={h.y + 15} rx={5} ry={7} fill={e} />}
    </g>
  );
};

/** Ground shadow; hide it over a gap with `visible={false}`. */
export const Shadow: React.FC<{p: Pose; scale?: number; ground?: number; visible?: boolean}> = ({p, scale = 1, ground = GROUND, visible = true}) => {
  const lift = standY(ground) - p.hip.y;
  if (!visible || p.hip.y > ground || scale <= 0) return null;
  const k = clamp01(1 - lift / 220) * scale;
  return <ellipse cx={p.hip.x} cy={ground + 4} rx={52 * k} ry={9 * k} fill="rgba(0,0,0,0.28)" />;
};

/** A full-stage SVG layer to draw stickmen in. */
export const Figures: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={STAGE_W} height={STAGE_H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    {children}
  </svg>
);

export const mixColor = (a: string, b: string, k: number) => {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`;
};

/** A round token (coin, point, drop of value) centred at `at`. */
export const Token: React.FC<{at: P; color?: string; label?: string; scale?: number; rot?: number; r?: number; glow?: number}> = ({at, color, label = '$', scale = 1, rot = 0, r = 30, glow = 0}) => {
  const th = useTheme();
  const c = color ?? th.warm;
  if (scale <= 0.001) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: at.x - r,
        top: at.y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), ${c} 55%)`,
        boxShadow: `0 0 ${24 + 30 * glow}px ${c}, inset 0 0 0 4px rgba(255,255,255,0.35)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: th.fontDisplay,
        fontWeight: 800,
        fontSize: r * 1.06,
        color: '#fff',
        transform: `scale(${scale}) rotate(${rot}deg)`,
      }}
    >
      {label}
    </div>
  );
};

/** A small phone centred at `at`. */
export const Phone: React.FC<{at: P; scale?: number; screen?: string; rot?: number}> = ({at, scale = 1, screen, rot = -8}) => {
  const th = useTheme();
  if (scale <= 0.001) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: at.x - 26,
        top: at.y - 44,
        width: 52,
        height: 88,
        borderRadius: 10,
        background: th.bg,
        border: `4px solid ${th.figure}`,
        boxShadow: `0 0 26px ${screen ?? th.accent}`,
        transform: `scale(${scale}) rotate(${rot}deg)`,
        overflow: 'hidden',
      }}
    >
      <div style={{position: 'absolute', inset: 5, borderRadius: 5, background: `linear-gradient(160deg, ${screen ?? th.accent}, ${th.accent2})`}} />
    </div>
  );
};

/* ------------------------------------------------------------ effects */

export const Confetti: React.FC<{t: number; t0: number; x: number; y: number; seed: number; n?: number}> = ({t, t0, x, y, seed, n = 30}) => {
  const th = useTheme();
  const u = t - t0;
  if (u < 0 || u > 1.6) return null;
  const cols = [th.warm, th.accent2, th.accent, th.left, th.right];
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const a = -Math.PI / 2 + (rand(i * 2.1 + seed) - 0.5) * 2.4;
        const v = 520 + rand(i * 4.7 + seed) * 520;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + Math.cos(a) * v * u,
              top: y + Math.sin(a) * v * u + 900 * u * u,
              width: 16,
              height: 10,
              borderRadius: 2,
              background: cols[i % cols.length],
              opacity: 1 - clamp01((u - 1.0) / 0.6),
              transform: `rotate(${rand(i + seed) * 360 + u * 600}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

/** A big sign ("?", "!", "♥") popping above a head; `at` = aboveHead(p). */
export const Bubble: React.FC<{t: number; t0: number; t1: number; at: P; sign: string; color?: string}> = ({t, t0, t1, at, sign, color}) => {
  const th = useTheme();
  const c = color ?? th.warm;
  const k = s(Math.round(t * FPS), t0, POP) * (1 - prog(t, t1 - 0.2, t1));
  if (k <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: at.x - 80,
        top: at.y - 150,
        width: 160,
        textAlign: 'center',
        fontFamily: th.fontDisplay,
        fontSize: 130,
        fontWeight: 900,
        color: c,
        textShadow: `0 0 40px ${c}`,
        transform: `scale(${k}) rotate(${Math.sin(t * 6) * 8}deg)`,
        transformOrigin: '50% 100%',
      }}
    >
      {sign}
    </div>
  );
};

/** Speech bubble with text, pointing down at `at`. */
export const Speech: React.FC<{t: number; t0: number; t1: number; at: P; children: React.ReactNode; width?: number}> = ({t, t0, t1, at, children, width = 360}) => {
  const th = useTheme();
  const k = s(Math.round(t * FPS), t0, POP) * (1 - prog(t, t1 - 0.2, t1));
  if (k <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: at.x - width / 2,
        top: at.y - 150,
        width,
        padding: '18px 24px',
        borderRadius: 28,
        background: th.text,
        color: th.bg,
        fontFamily: th.font,
        fontWeight: 700,
        fontSize: 38,
        textAlign: 'center',
        transform: `scale(${k})`,
        transformOrigin: '50% 120%',
        boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
      }}
    >
      {children}
    </div>
  );
};

/* ------------------------------------------------------------ text, background, stage, end card */

/** One masked headline line. Keep it to ONE line: split long text into two Captions. */
export const Caption: React.FC<{t: number; t0: number; t1?: number; top: number; size?: number; color?: string; children: React.ReactNode}> = ({t, t0, t1 = 999, top, size = 84, color, children}) => {
  const th = useTheme();
  const k = prog(t, t0, t0 + 0.55, easeOut);
  const out = prog(t, t1 - 0.3, t1, easeIn);
  if (k <= 0 || out >= 1) return null;
  return (
    <div style={{position: 'absolute', top, left: 50, right: 50, textAlign: 'center', fontFamily: th.fontDisplay, fontWeight: 800, fontSize: size, letterSpacing: '-0.04em', lineHeight: 1.05, color: color ?? th.text}}>
      <Mask k={k} out={out}>
        {children}
      </Mask>
    </div>
  );
};

/** Themed background; `flash` = time of the hero moment (glow that decays). */
export const Background: React.FC<{t: number; flash?: number}> = ({t, flash = 999}) => {
  const th = useTheme();
  const fl = t >= flash ? Math.exp(-(t - flash) * 2.5) : 0;
  return (
    <AbsoluteFill style={{background: th.bg}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 45% at 50% 50%, ${th.glow} 0%, transparent 74%)`, opacity: 0.8 + 0.6 * fl}} />
    </AbsoluteFill>
  );
};

/** A glowing ground line from x0 to x1 that draws itself in from t0. */
export const Ground: React.FC<{t: number; t0?: number; x0?: number; x1?: number; ground?: number; color?: string}> = ({t, t0 = 0, x0 = 60, x1 = 1020, ground = GROUND, color}) => {
  const th = useTheme();
  const c = color ?? th.accent;
  const w = (x1 - x0) * prog(t, t0, t0 + 0.6, easeOut);
  return <div style={{position: 'absolute', left: (x0 + x1) / 2 - w / 2, top: ground - 2, width: w, height: 8, borderRadius: 8, background: c, boxShadow: `0 0 30px ${c}`}} />;
};

/**
 * The 1080 x 1920 stage, centred in any output size (9:16, 4:5, 1:1).
 * Draw everything in stage coordinates inside it.
 */
export const Stage: React.FC<{width: number; height: number; children: React.ReactNode}> = ({width, height, children}) => {
  const scale = width / STAGE_W;
  const dy = (height - STAGE_H * scale) / 2;
  return <div style={{position: 'absolute', left: 0, top: dy, width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: '0 0'}}>{children}</div>;
};

/** End card: brand name (or logo), two lines, call to action, small note. */
export const EndCard: React.FC<{f: number; t: number; t0: number; l1: React.ReactNode; l2?: React.ReactNode; note?: React.ReactNode}> = ({f, t, t0, l1, l2, note}) => {
  const th = useTheme();
  if (t < t0 - 0.1) return null;
  const pop = s(f, t0, SLAM);
  const ring = clamp01((t - t0) / 0.8);
  const k1 = prog(t, t0 + 0.5, t0 + 1.2, easeOut);
  const k2 = prog(t, t0 + 0.62, t0 + 1.32, easeOut);
  const kc = s(f, t0 + 1.4, POP);
  const kn = prog(t, t0 + 2.0, t0 + 2.6, easeOut);
  return (
    <>
      <div style={{position: 'absolute', left: 240, top: 420, width: 600, height: 600, borderRadius: '50%', border: `${8 * (1 - ring) + 1}px solid ${th.warm}`, transform: `scale(${0.3 + ring * 1.6})`, opacity: 1 - ring}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(0.4, 1, pop)})`, opacity: clamp01(pop * 2)}}>
        {th.logo ? (
          <Img src={staticFile(th.logo)} style={{maxWidth: 760, maxHeight: 220}} />
        ) : (
          <div style={{fontFamily: th.fontDisplay, fontWeight: 900, fontSize: 120, letterSpacing: '-0.05em', color: th.text}}>{th.name}</div>
        )}
      </div>
      <div style={{position: 'absolute', top: 900, left: 50, right: 50, textAlign: 'center', fontFamily: th.fontDisplay, fontWeight: 800, fontSize: 80, letterSpacing: '-0.04em', lineHeight: 1.06, color: th.text}}>
        <Mask k={k1}>{l1}</Mask>
        {l2 && (
          <>
            <br />
            <Mask k={k2}>{l2}</Mask>
          </>
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 1170,
          left: 210,
          width: 660,
          height: 108,
          borderRadius: 108,
          background: `linear-gradient(90deg, ${th.accent}, ${th.accent2})`,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: th.fontDisplay,
          fontSize: 46,
          fontWeight: 700,
          opacity: clamp01(kc * 1.5),
          transform: `scale(${lerp(0.7, 1, kc)})`,
        }}
      >
        {th.url}
      </div>
      {note && (
        <div style={{position: 'absolute', top: 1320, left: 80, right: 80, textAlign: 'center', fontFamily: th.font, fontSize: 32, fontWeight: 500, lineHeight: 1.35, color: th.dim, opacity: kn}}>
          {note}
        </div>
      )}
    </>
  );
};

export {easeIn, easeInOut, easeOut, prog, lerp, clamp01};
