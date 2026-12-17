// Study 31. Index recipe evidence in an untrusted static export without running its build or game.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function recover(root) {
  const dir = join(realpathSync(root), 'recipe');
  if (!lstatSync(dir).isDirectory()) throw Error('Expected a local recipe directory');
  let budget = 64 * 1024 * 1024;
  const sources = [];
  function read(name) {
    const path = join(dir, name + '.json');
    const stat = lstatSync(path);
    if (!stat.isFile() || (budget -= stat.size) < 0) throw Error('Expected regular recipes totalling at most 64 MiB');
    const bytes = readFileSync(path);
    sources.push({ path: 'recipe/' + name + '.json', sha256: createHash('sha256').update(bytes).digest('hex') });
    return JSON.parse(bytes.toString('utf8'));
  }
  const game = read('game');
  if (game.kind !== 'game' || !Array.isArray(game.levels) || !game.levels.length) throw Error('Expected a game with referenced levels');
  const refs = new Set();
  const levels = game.levels.map(({ref, title, gate}) => {
    if (typeof ref !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(ref) || refs.has(ref)) throw Error('Invalid or repeated level ref');
    refs.add(ref);
    const level = read(ref);
    if (level.game?.levelRef !== ref) throw Error('Level contract mismatch: ' + ref);
    const scans = [];
    const mechanics = (level.game.mechanics ?? []).map((m, index) => {
      if (m.kind === 'objectives') {
        m.tasks.forEach((task, i) => {
          if (task.kind !== 'scan') return;
          const gauge = level.camera?.scanTimes?.[i] ?? null;
          scans.push({
            task: task.id, seconds: task.seconds, gauge,
            agrees: gauge === null ? null : gauge === task.seconds,
            rulePath: '/game/mechanics/' + index + '/tasks/' + i + '/seconds',
            gaugePath: '/camera/scanTimes/' + i,
          });
        });
      }
      return {kind: m.kind, tasks: m.tasks?.length};
    });
    return {ref, title, gate, terrain: level.cube?.from, camera: level.camera?.rule, mechanics, scans};
  });
  return {
    evidence: 'recipe-only', title: game.title, slices: game.store?.slices?.map(s => s.name),
    levels, sources, unknown: ['original decision history', 'creator approval', 'runtime parity', 'rebuild parity'],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw Error('Supply an exported game directory');
  console.log(JSON.stringify(recover(process.argv[2])));
}
