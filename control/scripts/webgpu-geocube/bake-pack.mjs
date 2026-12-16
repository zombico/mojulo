import { bakePack } from './pack.mjs';
const [PACK, NAME, destination] = process.argv.slice(2).filter(arg => arg !== '--room-light');
if (!PACK || !NAME) { console.error('usage: node bake-pack.mjs <pack>/mojulo <name> [<out>] [--room-light]'); process.exit(1); }
console.log(JSON.stringify(await bakePack(PACK, NAME, destination, {roomLight: process.argv.includes('--room-light')})));
