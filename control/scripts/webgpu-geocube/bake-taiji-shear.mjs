// Refresh just the embedded kernels. The page remains a standalone exhibit.
import {readFileSync,writeFileSync} from 'node:fs';
import {taijiRate,taijiOrbit,TAIJI_WGSL} from '../../lib/graph/effects/taiji-field.js';
const page=new URL('taiji-shear.html',import.meta.url);
let html=readFileSync(page,'utf8');
for(const [name,body] of [['CPU',[taijiRate,taijiOrbit].join('\n')],['GPU',TAIJI_WGSL.trim()]]) {
  const start='// BEGIN '+name+' KERNEL\n',end='// END '+name+' KERNEL';
  const a=html.indexOf(start), b=html.indexOf(end);
  if(a<0||b<a)throw Error('Missing '+name+' markers');
  html=html.slice(0,a+start.length)+body+'\n'+html.slice(b);
}
writeFileSync(page,html);
