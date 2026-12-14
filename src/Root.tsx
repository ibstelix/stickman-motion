import React from 'react';
import {Composition} from 'remotion';
import {Demo, T_DEMO} from './demo/Demo';
import {DAY, NIGHT} from './theme';

const frames = Math.round(T_DEMO.duration * T_DEMO.fps);

export const Root: React.FC = () => (
  <>
    <Composition id="Demo" component={Demo} durationInFrames={frames} fps={T_DEMO.fps} width={1080} height={1920} defaultProps={{theme: NIGHT}} />
    <Composition id="Demo4x5" component={Demo} durationInFrames={frames} fps={T_DEMO.fps} width={1080} height={1350} defaultProps={{theme: NIGHT}} />
    <Composition id="Demo1x1" component={Demo} durationInFrames={frames} fps={T_DEMO.fps} width={1080} height={1080} defaultProps={{theme: NIGHT}} />
    <Composition id="DemoDay" component={Demo} durationInFrames={frames} fps={T_DEMO.fps} width={1080} height={1920} defaultProps={{theme: DAY}} />
  </>
);
