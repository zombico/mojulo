import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const wind=read('../../lib/graph/vegetation/wind.js');
// Both functions are standalone by design, as in the vegetation page emitter.
function inline(name){
  const src=wind.match(new RegExp('export (function '+name+'\\([\\s\\S]*?\\n})'));
  if(!src)throw Error('Missing vegetation kernel '+name);
  return src[1];
}
const source=read('campfire.html');
const kernel=source.slice(source.indexOf('function fireKernel('),source.indexOf('const K=fireKernel('));
if(!kernel.includes('const {config,parts,limbs}'))throw Error('Rebuild campfire.html first');
const html=read('wind-fire.template.html').replace('/*kernels*/',()=>[kernel,inline('windField'),inline('debrisKernel')].join('\n'));
writeFileSync(new URL('wind-fire.html',import.meta.url),html);
