import {simulator} from '../../simulator.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const w=simulator('../../Mandala.html')();
writeFileSync('terrain.gz',gzipSync(JSON.stringify(w.state())));
