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
const {writeFileSync}=await import('node:fs');
const {listHostProfiles}=await load('lib/mcp/hosts/registry.js');
const mcp=server.SERVER_INSTRUCTIONS+server.PACKS_INSTRUCTIONS_ADDENDUM;
const cli=mcp+server.cliInstructionsAddendum({hostIds:listHostProfiles().map(p=>p.id)});
for(const [port,intro] of Object.entries({MCP:mcp,CLI:cli}))
  writeFileSync(resolve(process.argv[3],port+'.txt'),intro.trim());
process.exit(0);
