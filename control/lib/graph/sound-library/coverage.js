import { PATCHES } from '../beats/audio-patches.js';
import { instrumentInventory, audioMode } from './library.js';

export function coverage() {
  const mode = audioMode();
  const groups = [...instrumentInventory().values()].map(({ roots, ...g }) => {
    const patches = Object.keys(PATCHES).filter(k => PATCHES[k].library === g.name);
    const state = !patches.length ? 'unmapped' : !g.available ? 'missing' : mode === 'synth' ? 'disabled' : 'ready';
    return { ...g, patches, state, ...(roots.length ? { midi: [Math.min(...roots), Math.max(...roots)] } : {}) };
  });
  return { mode, pitched: groups.filter(g => g.pitched && g.state === 'ready').length,
    pieces: groups.filter(g => !g.pitched && g.state === 'ready').length, groups };
}
