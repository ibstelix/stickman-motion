// Mask and Grain. Adapted from claude-motion (MIT, (c) 2026 whaleyxbt).
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';

/** Masked line reveal: `k` 0→1 slides the content up into view, `out` 0→1 slides it out. */
export const Mask: React.FC<{k: number; out?: number; children: React.ReactNode; tilt?: number}> = ({k, out = 0, children, tilt = 5}) => (
  <span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', padding: '0.06em 0.06em 0.16em', margin: '-0.06em -0.06em -0.16em'}}>
    <span style={{display: 'inline-block', transform: `translateY(${(1 - k - out) * 118}%) rotate(${(1 - k) * tilt}deg)`, transformOrigin: '0% 100%'}}>{children}</span>
  </span>
);

/** Film grain overlay (use a low opacity on light backgrounds, or none). */
export const Grain: React.FC<{frame: number; opacity?: number}> = ({frame, opacity = 0.07}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity}}>
      <svg width={width} height={height}>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(frame / 2) % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={width} height={height} filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
