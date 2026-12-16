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

import {validateRig,bindLayered} from '@/lib/graph/polygonizer/station-loft-rig.js';
import {shapeNape} from './nape.mjs';
import {cervicalSplit} from '@/lib/graph/polygonizer/figure-vajra.js';

// The cervical rig splits a head aim across both joints. Axial turns have
// separate controls. Positive yaw here is a lateral bend.
const poses = {
  Rest: {},
  'Look up 24°': {head:{pitch:24}},
  'Look down 30°': {head:{pitch:-30}},
  'Turn +50°': {neck:{turn:16},head:{turn:34}},
  'Turn −50°': {neck:{turn:-16},head:{turn:-34}},
  'Tilt back 40°': {head:{pitch:40}},
  'Turn 62° and lift 21°': {neck:{turn:22},head:{turn:40,pitch:21,yaw:4}},
  'Side tilt 20°': {head:{yaw:-20}},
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
  const R = validateRig(recipe.rig), skin = bindLayered(base,recipe,R);
  assert(R.cervical);
  const {pointIds} = base;
  const draw = pose => {
    // Raw angles bypass the automatic split used by direction targets.
    const [neck,head] = cervicalSplit(pose);
    const split = {neck:{...neck,turn:pose.neck?.turn||0},head:{...head,turn:pose.head?.turn||0}};
    const {mesh} = poseLayered(base,recipe,split,{R,skin});
    return joinNeck(mesh,layeredShadingNormals(mesh,recipe,heroShade(hero)));
  };
  const rest = draw({});
  const landmarks = ['neck/st1.front','neck/st1.back','neck/st1.sideR','neck/st1.sideL']
    .map(id=>pointIds.indexOf(id));
  for (const [label,pose] of Object.entries(poses)) {
    const before = label==='Rest' ? rest : draw(pose);
    const after = shapeNape(pointIds,rest,before);
    for (const v of landmarks) {
      assert(v>=0);
      assert.deepEqual(after.vertices[v],rest.vertices[v]);
    }
    const drift = Math.max(...landmarks.map(v=>Math.hypot(...before.vertices[v].map((x,k)=>x-rest.vertices[v][k]))));
    console.log(cast,label,'max root displacement (mm)',(drift*1000).toFixed(1),'→ 0');
    labels.push([cast,label].join(' · '));
    data.push([before,after].map(draw => {
      const values = [];
      draw.faces.forEach((tri,i) => {
        if (!/^(neck|face|cranium|earL|earR|torso|upperArmL|upperArmR)\//.test(pointIds[tri[0]])) return;
        if (!tri.some(v=>Math.abs(draw.vertices[v][2]-z)<.32)) return;
        tri.forEach((v,k) => values.push(
          ...draw.vertices[v].map((x,a)=>Math.round(10000*(a===2?x-z:x))),
          ...draw.shading[i][k].map(x=>Math.round(10000*x)),162,175,183));
      });
      return gzipSync(Buffer.from(new Int16Array(values).buffer),{level:1}).toString('base64');
    }));
  }
}
const html = readFileSync(new URL('./viewer.html',import.meta.url),'utf8')
  .replace(/<option>.*?<\/select>/,labels.map(s=>'<option>'+s+'</option>').join('')+'</select>')
  .replace('Before','Joined base').replace('Study','Anchored base · shaped nape')
  .replace('38,pitch=-.1','90,pitch=0').replace('[0,0,.004,7.35]','[0,0,.073,5.25]')
  .replace('Neck study','Head movement').replace('__DATA__',JSON.stringify(data));
writeFileSync('Neck-Motion.html',html);
