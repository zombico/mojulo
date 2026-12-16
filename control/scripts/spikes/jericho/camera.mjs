// node scripts/spikes/jericho/camera.mjs [camera.html]
import fs from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const {renderRoom}=await import('../../../lib/graph/rehearsal/camera.js');
const cast=JSON.parse(fs.readFileSync(new URL('cast.json',import.meta.url)));
const study='camera';
const output=process.argv[2] || 'camera.html';
fs.writeFileSync(output,await renderRoom(cast, study));
process.exit();
