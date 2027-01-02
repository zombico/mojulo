// Run against the installed package in a disposable home.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-09-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server = await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
const {readFileSync,writeFileSync} = await import('node:fs');
const rows=[];
const tasks=JSON.parse(readFileSync(new URL('tasks.json',import.meta.url)));
const extra=JSON.parse(readFileSync(new URL('probes.json',import.meta.url)));
for (const [expected,intent] of [['journey',tasks.crossing],['model',tasks.backlog],...extra]){
  const response=await server.getRegisteredTool('forward_context').handler({dependencies:{intent}},{});
  const {tool,pack,field,relation,choices,matched,inspect}=JSON.parse(response.content[0].text);
  rows.push({intent,expected,tool,field,pack,relation,choices:choices?.map(c=>c.tool??c),matched,
    hasRead:inspect?.work?.from==='REFERENCE',bytes:Buffer.byteLength(response.content[0].text)});
}
writeFileSync(resolve(process.argv[3]),JSON.stringify(rows,null,2)+'\n');
process.exit(0);
