import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';

// Two original AI-generated illustrations for the civilian opening. Read only
// at export time. A stripped kit can still use the vector timetable design.
export function dispatchArt(supplied, ownTitle) {
  const art = { ...supplied };
  const add = (key, file, focus) => {
    if (art[key]) return;
    try {
      const bytes = readFileSync(join(moduleDir(import.meta.url, 'lib/graph/game'), 'dispatch', file));
      art[key] = { image: 'data:image/webp;base64,' + bytes.toString('base64'), focus };
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  };
  if (!ownTitle) add('screen.title', 'field.webp', [.85, .42]);
  if (!art['screen.loading']) add('loading', 'transit.webp', [.82, .53]);
  return Object.keys(art).length ? art : null;
}
