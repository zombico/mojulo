import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {auditLayered,compileLayered} from '@/lib/graph/polygonizer/station-loft.js';
import {heroRecord,expandLayeredManifest} from '@/lib/mcp/tools/layered.js';
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js';
import {layeredShadingNormals} from '@/lib/graph/polygonizer/station-loft-shade.js';
import {heroShade} from '@/lib/graph/polygonizer/tiered-form.js';
import {fit} from './neckfit.mjs';
import {joinNeck} from './bridge.mjs';

const poses = {
  Rest: {},
  'Chin lift': {head:{pitch:18}},
  Tilt: {neck:{yaw:7},head:{yaw:12,pitch:6},shR:{yaw:-45,pitch:18,roll:10}},
};
const data = [], labels = [];
for (const cast of ['female','male']) {
  const hero = heroRecord({cast,head:'anime',animeStyle:'modern-anime',
    look:cast==='male'?'lead':'heroine',hair:'none',
    outfit:{type:'outfit',style:'casual',laws:20},palette:{Top:'#48718c'}});
  const {recipe} = expandLayeredManifest({kind:'layered',hero});
  fit(recipe.parts);
  const base = compileLayered(recipe);
  assert(Object.values(auditLayered(base)).every(a=>a.pass));
  const z = cast==='male'?1.51:1.4;
  for (const [label,pose] of Object.entries(poses)) {
    const {mesh} = poseLayered(base,recipe,pose);
    const shading = layeredShadingNormals(mesh,recipe,heroShade(hero));
    const joined = joinNeck(mesh,shading);
    for (const clay of [true,false]) {
      labels.push([cast,clay?'Clay':'Tee',label].join(' · '));
      data.push([{...mesh,shading},joined].map(draw => {
        const values = [];
        draw.faces.forEach((tri,i) => {
          if (clay && recipe.parts[mesh.provenance[tri[0]].part]?.garment) return;
          if (!tri.some(v=>Math.abs(draw.vertices[v][2]-z)<.255)) return;
          const color = clay ? 0xa2afb7 : parseInt((recipe.palette[draw.groups[i]]||'#999999').slice(1),16);
          tri.forEach((v,k) => values.push(
            ...draw.vertices[v].map((x,a)=>Math.round(10000*(a===2?x-z:x))),
            ...draw.shading[i][k].map(x=>Math.round(10000*x)),color>>16,(color>>8)&255,color&255));
        });
        return gzipSync(Buffer.from(new Int16Array(values).buffer)).toString('base64');
      }));
    }
    console.log(cast,label,'joined',joined.faces.length,'faces');
  }
}
const html = readFileSync(new URL('./viewer.html',import.meta.url),'utf8')
  .replace(/<option>.*?<\/select>/,labels.map(s=>'<option>'+s+'</option>').join('')+'</select>')
  .replace('Before','Fitted · separate surfaces').replace('Study','Joined surface')
  .replace('Neck study','Neck surface comparison').replace('__DATA__',JSON.stringify(data));
writeFileSync('Joined-Neck.html',html);
