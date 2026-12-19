import {readFileSync,writeFileSync} from 'node:fs';
import {registerMojuloLoader} from '../register-loader.mjs';
await registerMojuloLoader();
const {joinedPage}=await import('../../lib/graph/face-acting/sand/joined.js');
writeFileSync(process.argv[3],joinedPage(JSON.parse(readFileSync(process.argv[2],'utf8'))));
