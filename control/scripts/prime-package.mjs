// Prime's standalone npm archive carries the same reviewed files as the
// matching runtime. The separately staged recovery kit supplies its own.
import { readFileSync, existsSync, rmSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const pkg=JSON.parse(readFileSync(join(root,'package.json')));
const dest=join(root,'prime-runtime');
if (pkg.dependencies['@mojulo/world-runtime']) {
  if (existsSync(dest)) throw Error('Unexpected bundled runtime in a separately staged installation.');
} else if (process.argv[2]==='clean') {
  if (existsSync(dest)) {
    const info=JSON.parse(readFileSync(join(dest,'package.json')));
    if (!lstatSync(dest).isDirectory() || info.name!=='@mojulo/world-runtime' || info.version!==pkg.version)
      throw Error('Unrecognized runtime directory. Check the staging folder.');
    rmSync(dest,{recursive:true});
  }
} else {
  const builder=join(root,'../packages/world-runtime/pack.mjs');
  if (!existsSync(builder)) throw Error('Use a complete Prime checkout to build the Studio package.');
  execFileSync(process.execPath,[builder,'--studio-bundle'],{cwd:root,stdio:'inherit'});
}
