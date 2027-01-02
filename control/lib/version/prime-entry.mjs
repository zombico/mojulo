// No third-party imports. These checks must work before npm install.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../module-dir.js';

export const root = join(moduleDir(import.meta.url,'lib/version'),'../..');
const local = createRequire(join(root,'package.json'));
const manifest = JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
export const build = manifest.version;
const shell = s => process.platform === 'win32' ? '"'+s+'"' : "'"+s.replaceAll("'","'\\''")+"'";
export const localCommand = (args='') => [shell(process.execPath),shell(join(root, 'scripts/mcp-stdio.mjs')),args].filter(Boolean).join(' ');

export function diagnostics() {
  const problems=[];
  const required=Object.keys(manifest.dependencies);
  for (const name of required) {
    try { local.resolve(name); }
    catch (e) {
      // Packages with import-only exports may be installed without a require entry.
      if (e.code!=='ERR_PACKAGE_PATH_NOT_EXPORTED') problems.push(name);
    }
  }
  if (!problems.includes('better-sqlite3')) {
    try { const Database=local('better-sqlite3'); new Database(':memory:').close(); }
    catch { problems.push('better-sqlite3 (native binding)'); }
  }
  return problems;
}

export function repair(problems) {
  const source=existsSync(join(root,'../.git'));
  const fix=source ? 'Install the checkout dependencies with npm ci --prefix '+shell(root)+'.' :
    'Reinstall the matching local Prime archive in its original project.';
  return ['Mojulo '+build+' · setup required · Node '+process.versions.node,
    'Unavailable dependencies · '+problems.join(', '),fix,
    'For saved worlds use Node 24 or newer. Keep the same MOJULO_HOME.',
    'Check again with '+localCommand('orient')].join('\n');
}
