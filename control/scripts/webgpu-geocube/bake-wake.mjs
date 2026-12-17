import {readFileSync,writeFileSync} from 'node:fs';
import {sampleTaiji} from '../../lib/graph/polygonizer/taiji.js';
import {vayoPoints} from '../../lib/graph/rupa/vayo.js';
const here=p=>new URL(p,import.meta.url),read=p=>readFileSync(here(p),'utf8');
const wind=read('../../lib/graph/vegetation/wind.js');
function inline(name){
 const src=wind.match(new RegExp('export (function '+name+'\\([\\s\\S]*?\\n})'));
 if(!src)throw Error('Missing vegetation kernel '+name);
 return src[1];
}
const turn=vayoPoints.toString().match(/const turn = .*?;/)?.[0];
if(!turn?.includes('Math.exp'))throw Error('Check the Vayo swirl kernel');
const {strands}=sampleTaiji({yin:{x:0,y:0,z:0},yang:{x:0,y:0,z:1},twist:.68,radius:2,profile:'capsule',crossSections:100});
const guide=Object.values(strands).map(path=>path.map(({x,y})=>[+x.toFixed(5),+y.toFixed(5)]));
if(guide.length!==2||guide[0].length!==101)throw Error('Unexpected strand layout');
const html=read('wake.template.html').replace('/*kernels*/',()=>[inline('windField'),inline('debrisKernel'),turn,'const guide='+JSON.stringify(guide)+';'].join('\n'));
writeFileSync(here('Taiji-Wake.html'),html);
