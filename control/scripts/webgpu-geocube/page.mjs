// Bundle selected baked packs with the shared viewer, using the same asset keys.
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

export function writePage(root,selection,output,taiji = {}){
const names = [...new Set((selection || "").split(","))];
if (!output || names.some(name => !/^[\w-]+$/.test(name))) throw Error('usage: node standalone.mjs <root> <pack-name[,other]> <output.html>');
const files = { 'packs/index.json': Buffer.from(JSON.stringify(names)).toString('base64') };
function include(dir) {
  if (!lstatSync(join(root, dir)).isDirectory()) throw Error('Expected pack directory');
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const key = dir + '/' + entry.name;
    if (entry.isDirectory()) include(key);
    if (entry.isFile() && /\.(bin|png|jpe?g|json)$/i.test(key)) {
      files[key] = readFileSync(join(root, key)).toString('base64');
    }
  }
}
for (const name of names) {
  include('packs/' + name);
  for (const ext of ['json', 'bin']) {
    if (!Object.hasOwn(files, 'packs/' + name + '/scene.' + ext)) throw Error('Incomplete pack ' + name);
  }
}
let viewer = readFileSync(new URL('./geocube.html', import.meta.url), 'utf8');
for (const slot of ['init','compute','draw']) {
  const hook = '// @taiji-'+slot+'\n';
  if (!viewer.includes(hook)) throw Error('Missing viewer hook '+slot);
  viewer = viewer.replace(hook, () => taiji[slot] ? taiji[slot]+'\n' : '');
}
const marker = 'const embeddedPack = null;';
if (!viewer.includes(marker)) throw Error('Missing pack marker');
// Deduplicate shared textures while retaining the exported asset names.
const ids=new Map(),keys=Object.entries(files).map(([key,data])=>{
  if(!ids.has(data))ids.set(data,ids.size);
  return [key,ids.get(data)];
});
const payload=JSON.stringify([[...ids.keys()],keys]).replaceAll('<','\\u003c');
const expression='((values,keys)=>Object.fromEntries(keys.map(([k,i])=>[k,values[i]])))(...'+payload+')';
writeFileSync(output,viewer.replace(marker,()=> 'const embeddedPack = '+expression+';'));
}
