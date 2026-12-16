// The same printable designs used by the SVG tools. Local fronts face south.
import { composeSign } from '../signboards/compose.js';
import { muralFaces } from '../muralizer/mesh.js';
import { graffitiFaces } from '../graffiti/mesh.js';
import { streamOf } from '../city/plan/dice.js';

const yaw = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
const prints = {
  shift: () => composeSign({ style: 'pasteup', text: 'SHIFT', columns: 3, rows: 1, width: 2.14, height: 1.16 }),
  drive: () => composeSign({ style: 'pasteup', text: 'DRIVE', background: '#176758', columns: 3, rows: 1, width: 2.14, height: 1.16 }),
  crew: () => muralFaces([{ subject: 'crew', width: 2.22 }]),
  heron: () => muralFaces([{ subject: 'heron', width: 2.22 }]),
  tag: () => graffitiFaces([{ text: 'LOOP', style: 'tag', width: 1.38 }]),
};

export function streetArt(seed) {
  const groups = new Map();
  function place(key, [x,y,z], side, depth, lift) {
    if (!groups.has(key)) groups.set(key, []);
    const list = groups.get(key), rotZ = yaw[side];
    if (list.length < 16) list.push({ pos: [x + depth * Math.sin(rotZ), y - depth * Math.cos(rotZ), z + lift], rotZ });
  }
  return {
    panel(block, side, pos, index) {
      const first = Math.floor(streamOf(seed, 'pasteup', block.id + side)() * 3);
      if (index === first) place(block.ring === 'outskirts' ? 'heron' : 'crew', pos, side, .045, .76);
      if (index === first+1 || index === first+2) place(block.ring === 'core' ? 'shift' : 'drive', pos, side, .045, .58);
    },
    pier(pos, axis, offset) {
      if (streamOf(seed, 'pier-tag', pos.join(','))() < .32)
        place('tag', pos, axis === 'x' ? (offset > 0 ? 'n' : 's') : (offset > 0 ? 'e' : 'w'), .815, .78);
    },
    repeats(near, kit) {
      return Array.from(groups, ([key, transforms]) => ({ group: 'geocity:street-art-' + key,
        template: prints[key](), transforms, near: Math.min(near, 65), compact: true, occlude: false, ...kit }));
    },
  };
}
