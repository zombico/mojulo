import { freeze } from '../layers.js';

// Realistic fallbacks. Tells gather upward and leave the low end clear.
// Strikes start immediately and fall away. The sample resolver wraps these
// gestures when a matching master is installed.
export const BOSS = freeze({
  label: 'Boss warnings and strikes',
  cues: {
    'boss-crouch': [
      { type: 'burst', decay: 0.12, filterEnv: { from: 420, to: 1800, decay: 0.1 }, vol: 0.32 },
      { type: 'sweep', wave: 'triangle', from: 'D3', to: 'A3', dur: 0.18, vol: 0.24 },
      { type: 'burst', at: 0.034, decay: 0.035, highpass: 2200, vol: 0.18 },
      { type: 'thump', at: 0.075, from: 'D3', to: 'D2', decay: 0.074, vol: 0.15 },
    ],
    'boss-lunge': [
      { type: 'thump', from: 'E3', to: 'A1', decay: 0.14, vol: 0.48 },
      { type: 'burst', decay: 0.23, filterEnv: { from: 3200, to: 320, decay: 0.2 }, vol: 0.64 },
      { type: 'burst', decay: 0.027, highpass: 4800, vol: 0.27 },
      { type: 'sweep', at: 0.014, wave: 'triangle', from: 'B3', to: 'F3', dur: 0.075, vol: 0.16 },
    ],
    'boss-windup': [
      { type: 'burst', decay: 0.19, filterEnv: { from: 1250, to: 4800, decay: 0.16 }, vol: 0.36 },
      { type: 'sweep', wave: 'triangle', from: 'A4', to: 'E5', dur: 0.16, vol: 0.14 },
      { type: 'burst', at: 0.09, decay: 0.055, highpass: 3600, vol: 0.18 },
      { type: 'sweep', at: 0.055, wave: 'sine', from: 'E3', to: 'A3', dur: 0.12, vol: 0.16 },
    ],
    'great-swing': [
      { type: 'burst', decay: 0.32, filterEnv: { from: 5200, to: 480, decay: 0.25 }, vol: 0.76 },
      { type: 'sweep', wave: 'triangle', from: 'B3', to: 'F2', dur: 0.21, vol: 0.27 },
      { type: 'burst', decay: 0.036, highpass: 4700, vol: 0.31 },
      { type: 'thump', at: 0.024, from: 'B2', to: 'E2', decay: 0.09, vol: 0.26 },
    ],
  },
});
