import { describe, it, expect } from 'vitest';
import { buildTabletop } from './tabletop-kernel.js';
import { buildTabletopMind } from './tabletop-mind.js';
import { tabletopGame } from './tabletop.js';
import { replayMoves } from './tabletop-page.js';
import { CHESS } from './games/chess.js';

const MINI = {
  board: { shape: 'square', cols: 5, rows: 5 },
  players: [{ id: 'blue', facing: 'N' }, { id: 'red', facing: 'S' }],
  royal: true,
  pieces: { K: { name: 'king', shape: 'king', royal: true, rules: [{ vec: ['N', 'NE'] }] }, R: { name: 'rook', shape: 'rook', value: 5, rules: [{ vec: 'N', range: 'any' }] } },
  setup: { blue: { K: ['C1'], R: ['A1', 'E1'] }, red: { K: ['C5'], R: ['A5', 'E5'] } },
  cap: 40,
};

describe('move replay', () => {
  const T = buildTabletop();
  it('replays the seven-ply exhibition without invoking a mind during playback', () => {
    const { K } = tabletopGame(MINI), M = buildTabletopMind(T), line = [];
    let S = T.start(K);
    while (line.length < 10 && !T.outcome(K, S, T.legal(K, S))) {
      const { move } = M.think(K, S, { ...M.LEVELS.easy, seed: 3 + line.length });
      line.push({ s: S.side, action: JSON.stringify(move) });
      S = T.apply(K, S, move);
    }
    expect(line.length).toBe(7);
    const replay = replayMoves(T, K, JSON.parse(JSON.stringify(line)));
    expect(replay.S).toEqual(S);
    expect(T.outcome(K, replay.S, T.legal(K, replay.S))).toMatchObject({ winner: 0, reason: 'mate' });
    expect(() => replayMoves(T, K, [...line, line[0]])).toThrow(/unexpected turn/);
  });
  it('retains both clocks on a partial undo and validates the action and time', () => {
    const { K } = tabletopGame({ ...CHESS, clock: { base: 1000, inc: 100, delay: 50 } });
    let S = T.start(K);
    const line = [250, 350, 100, 400].map((ms) => {
      const m = T.legal(K, S)[0], entry = { s: S.side, action: JSON.stringify(m), ms };
      S = T.apply(K, S, m, { ms });
      return entry;
    });
    expect(replayMoves(T, K, line.slice(0, 2)).S.clock).toEqual([900, 800]);
    expect(replayMoves(T, K, line).S).toEqual(S);
    expect(() => replayMoves(T, K, [{ ...line[0], ms: -1 }])).toThrow(/elapsed/);
    expect(() => replayMoves(T, K, [{ ...line[0], action: '{}' }])).toThrow(/illegal/);
  });
});
