// node scripts/spikes/jericho/contact.mjs [contact.html]
import fs from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const {renderRoom}=await import('../../../lib/graph/rehearsal/contact.js');
const cast=JSON.parse(fs.readFileSync(new URL('cast.json',import.meta.url)));
const study='contact';
const output=process.argv[2] || 'contact.html';
fs.writeFileSync(output,await renderRoom(cast, study));
process.exit();
