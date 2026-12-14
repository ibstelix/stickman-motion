// Timing helpers. Adapted from claude-motion (MIT, (c) 2026 whaleyxbt).
import {Easing, spring, SpringConfig} from 'remotion';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};

export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.6, 0, 0.9, 0.35);

/** 0..1 progress of `t` between t0 and t1 (seconds), eased. */
export const prog = (t: number, t0: number, t1: number, ease: (x: number) => number = easeInOut) => ease(clamp01((t - t0) / (t1 - t0)));

/** Spring that starts at `startSec`. */
export const sp = (frame: number, startSec: number, config: Partial<SpringConfig> = {}, fps = 30) => {
  const fr = frame - startSec * fps;
  if (fr <= 0) return 0;
  return spring({frame: fr, fps, config: {damping: 14, mass: 0.8, stiffness: 140, ...config}});
};

/** Deterministic pseudo-random in [0,1). */
export const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Spring presets. */
export const POP = {damping: 10, stiffness: 230, mass: 0.7};
export const SLAM = {damping: 13, stiffness: 260, mass: 1.1};
