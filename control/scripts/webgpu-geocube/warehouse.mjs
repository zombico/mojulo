// Regression fixtures through the same handoff used by the Unreal project writer.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerMojuloLoader } from '../register-loader.mjs';

const [folder, kit = 'bay-utility'] = process.argv.slice(2);
if (!folder) throw Error('Provide an output folder');
const out = resolve(folder);
// The handoff writer reads its project templates relative to control.
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
await registerMojuloLoader();
const { resolveHandoff } = await import('../../lib/graph/scene/handoff.js');
const { handoffUnrealFiles } = await import('../../lib/graph/scene/handoff-unreal.js');
const outdoor = kit === 'island-noon';
const dungeon = kit === 'gothic-stone' || kit === 'catacomb';
const manifest = dungeon ? (await import('../../lib/graph/era/entries.js')).starter(kit) : outdoor
  ? { kind: 'geocube', cube: kit, show: 'trail', seed: 1 }
  : { kind: 'stage', kit, rooms: [{ id: 'hall', x: -7, y: 0, w: 14, d: 30, h: 8 }] };
const handoff = await resolveHandoff({ ref: outdoor ? 'sk_field' : dungeon ? 'sk_crypt' : 'sk_bay', title: kit, manifest },
  outdoor ? { land: 'field', copies: 'list', stones: 'scatter' } : {});
for (const { file, data } of handoffUnrealFiles(handoff)) {
  if (!file.startsWith('mojulo/')) continue;
  const dest = join(out, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, data);
}
