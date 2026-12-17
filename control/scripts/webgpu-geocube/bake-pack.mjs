import { bakePack } from './pack.mjs';
const [PACK, NAME, destination] = process.argv.slice(2).filter(arg => !['--room-light', '--wide-plank'].includes(arg));
if (!PACK || !NAME) { console.error('usage: node bake-pack.mjs <pack>/mojulo <name> [<out>] [--room-light] [--wide-plank]'); process.exit(1); }
console.log(JSON.stringify(await bakePack(PACK, NAME, destination, {widePlank: process.argv.includes('--wide-plank'), roomLight: process.argv.includes('--room-light')})));
