import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const name=process.argv.includes('--runoff')?'runoff':'stream';
const code=execFileSync(file('../../node_modules/.bin/esbuild'),[file(name+'-view.mjs'),'--bundle','--minify'],{encoding:'utf8'});
writeFileSync(process.argv[2]||'Splitwater.html',readFileSync(file(name+'.html'),'utf8').replace('/*APP*/',()=>code));
