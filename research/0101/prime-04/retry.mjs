// If the host terminated an individual rehearsal, release the registry before
// repeating the same request with the package's own rehearsal handler.
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
process.chdir(process.argv[2]);
const load=p=>import(new URL(p,pathToFileURL(process.cwd()+'/')));
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const {SketchRepository:repo}=await load('lib/db/repositories/sketches.js');
const {rehearse}=await load('lib/mcp/tools/rehearsal.js');
const req=JSON.parse(readFileSync(0,'utf8'));
const r=await rehearse(req,{game:ref=>repo.getByRef(ref).manifest});
await new Promise(resolve=>process.stdout.write(JSON.stringify(r,null,2),resolve));
process.exit();
