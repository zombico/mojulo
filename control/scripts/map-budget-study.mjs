// Run from control with node --expose-gc scripts/map-budget-study.mjs.
// Isolate live JS heap at a tile boundary. This does not measure export peak RSS.
import { createHash } from 'node:crypto';
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
if (!global.gc) throw Error('Run with --expose-gc');
const { gridScene } = await import('../lib/graph/level/grid-scene.js');
const { WORLD_KINDS } = await import('../lib/graph/worlds/world-kinds.js');
const { isekaiTileCasters } = await import('../lib/graph/era/isekai.js');
const { stageKit, resolveKitId } = await import('../lib/graph/era/stage.js');
const kit = 'isekai-meadow', style = stageKit(resolveKitId(kit)).style;
const rows = ['########', '~~~~~~~~'];
let tiles = 0;
const heap = () => { global.gc(); return process.memoryUsage().heapUsed; };
const start = heap();
const payload = gridScene({ kind: 'map', level: { kit, seed: 9183, grid: { tile: 24, rows } } }, {}, {
  tileCasters: (manifest) => isekaiTileCasters({ style, ...manifest }),
  buildStage(manifest) {
    if (++tiles === rows.length * rows[0].length) console.log('Before last tile, heap growth in bytes', heap() - start);
    const tile = WORLD_KINDS.stage.resolve(manifest, {});
    if (tiles !== rows.length * rows[0].length) return tile;
    // The last tile has no building shadows. Its first face read begins placement in both versions.
    let sampled = false;
    return { ...tile, get faces() {
      if (!sampled) {
        sampled = true;
        console.log('At last placement, heap growth in bytes', heap() - start);
      }
      return tile.faces;
    } };
  },
});
console.log('Tiles', tiles, 'page SHA-256', createHash('sha256').update(JSON.stringify(payload)).digest('hex'));
