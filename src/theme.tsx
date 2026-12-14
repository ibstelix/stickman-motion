import React, {createContext, useContext} from 'react';

/**
 * A theme is your brand: colours, fonts, name and URL. Every stickman component
 * reads it from context, so one film can be re-skinned by swapping the theme.
 * Add a theme for your brand next to the two presets below.
 */
export type Theme = {
  name: string; // brand name shown on the end card
  url: string; // call to action on the end card
  logo?: string; // optional file in public/ (staticFile path), replaces the name
  bg: string;
  glow: string; // radial glow behind the scene
  text: string;
  dim: string; // secondary text
  figure: string; // stick-figure stroke
  eye: string; // eyes and mouth (contrast against `figure`)
  accent: string; // primary brand colour (buttons, bridges)
  accent2: string; // second brand colour (gradients)
  left: string; // "side A" colour (e.g. one wallet, one team)
  right: string; // "side B" colour
  warm: string; // highlights, "?" bubbles
  good: string; // success
  ground: string;
  font: string;
  fontDisplay: string;
  grain: number; // film grain opacity (0 on light themes)
};

export const NIGHT: Theme = {
  name: 'Your Brand',
  url: 'yourbrand.com',
  bg: '#0f172a',
  glow: 'rgba(99,102,241,0.35)',
  text: '#f8fafc',
  dim: 'rgba(226,232,240,0.72)',
  figure: '#e2e8f0',
  eye: '#0f172a',
  accent: '#6366f1',
  accent2: '#f43f5e',
  left: '#22d3ee',
  right: '#fb923c',
  warm: '#fbbf24',
  good: '#34d399',
  ground: '#1e293b',
  font: '"Inter Variable", system-ui, sans-serif',
  fontDisplay: '"Inter Variable", system-ui, sans-serif',
  grain: 0.07,
};

export const DAY: Theme = {
  ...NIGHT,
  bg: '#f8fafc',
  glow: 'rgba(37,99,235,0.16)',
  text: '#0f172a',
  dim: 'rgba(15,23,42,0.66)',
  figure: '#1e293b',
  eye: '#ffffff',
  accent: '#2563eb',
  accent2: '#f97316',
  left: '#0ea5e9',
  right: '#f97316',
  warm: '#f59e0b',
  good: '#16a34a',
  ground: '#e2e8f0',
  grain: 0,
};

const Ctx = createContext<Theme>(NIGHT);
export const ThemeProvider: React.FC<{theme: Theme; children: React.ReactNode}> = ({theme, children}) => <Ctx.Provider value={theme}>{children}</Ctx.Provider>;
export const useTheme = () => useContext(Ctx);
