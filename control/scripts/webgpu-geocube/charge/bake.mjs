import {readFileSync,writeFileSync} from 'node:fs';
import {kernel} from './wake.mjs';
import {sampleTaiji} from '../../../lib/graph/polygonizer/taiji.js';
const here=p=>new URL(p,import.meta.url);
const {strands}=sampleTaiji({yin:{x:0,y:0,z:0},yang:{x:0,y:0,z:1},twist:1.65,radius:2,profile:'capsule',crossSections:96});
const guide=Object.values(strands).map(line=>line.map(({x,y})=>[+x.toFixed(5),+y.toFixed(5)]));
const page=readFileSync(here('room.html'),'utf8').replace('/*kernel*/',()=>kernel+'\nconst guide='+JSON.stringify(guide)+';');
writeFileSync(here('Power-Wake.html'),page);
