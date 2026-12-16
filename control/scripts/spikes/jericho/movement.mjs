// node scripts/spikes/jericho/movement.mjs [output.html]
import fs from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const {renderRoom}=await import('../../../lib/graph/rehearsal/movement.js');
const cast=JSON.parse(fs.readFileSync(new URL('cast.json',import.meta.url)));
const study=process.argv.includes('--parkour') ? 'traversal' : 'movement';
const output=process.argv.slice(2).find(a=>!a.startsWith('--')) || (study==='traversal'?'parkour':study)+'.html';
fs.writeFileSync(output,await renderRoom(cast, study));
process.exit();
