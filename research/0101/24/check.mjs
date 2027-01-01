import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {earthField} from '../../../control/lib/graph/materials/earth-field.js';
import {readEarth,earthReport,earthOnLevel} from '../../../control/lib/graph/materials/earth.js';
import {earthStride} from '../../../control/lib/graph/scene/channels/earth.js';
const ref=n=>readFileSync(new URL(n,import.meta.url),'utf8').trim().split('\n').slice(1).map(l=>l.split(',').map(Number));
const t=ref('../../1228b/earth-07/reference/scale.csv'),r=ref('../../1228b/earth-08/reference/audit.csv');
const tests=[];
for(const [i,force] of [.72,.60,1.48,1.13,1.43,.63].entries()){
 const [site,x,y,,,,down,up,area]=t[i],field=earthField(readEarth({seed:24+i,softness:force,moisture:[.35,0,0,.56,.78,.28][i]}));
 const hit=field.press(x,y);
 const cause=['fall','rain','wind','retreat','dry','colonize'][i];
 const cfg=readEarth({seed:24+i,history:[cause]});
 const a=earthReport(cfg).againstEmptyHistory;
 assert(a.changedOver1mmM2>0 && hit.depthMM>0 && hit.rimMM>0);
 tests.push({site,force,cause,depthMM:[down,hit.depthMM],lipMM:[up,hit.rimMM],loweredCM2:[area,hit.loweredCM2],heightChangedM2:[r[i][2],a.changedOver1mmM2],wetterM2:[r[i][3],a.wetterOverPoint01M2]});
}
const field=x=>earthField(readEarth(x),192);
for(const bad of [{seed:-1},{stuff:true},{softness:-1},{moisture:3},{slope:2},{history:['fall','fall']},{history:['unknown']},{history:['constructor']},null,[]])assert.throws(()=>readEarth(bad));
const check=field({history:['rain','dry']}),copy=field({history:['rain','dry']});
assert.deepEqual(check.height,copy.height);
assert.notDeepEqual(check.height,field({history:['dry','rain']}).height);
assert.notDeepEqual(check.height,field({seed:25,history:['rain','dry']}).height);
assert.equal(field({softness:0}).press(0,0).depthMM,0);
assert.equal(check.press(.07,0,0,0).depthMM,0);
const hits=[],step=earthStride([0,0,0],(...hit)=>hits.push(hit));
const go=(y,z,grounded)=>step({grounded,transform:{pos:[0,y,z]}});
go(0,0,false);go(.8,.12,true);go(3,0,true);assert.equal(hits.length,0);
go(0,0,true);go(.3,0,true);go(.3,0,true);assert.equal(hits.length,1);
go(.65,0,true);assert.equal(hits.length,2);go(.7,.01,false);go(.8,0,true);assert.equal(hits.length,3);
const patch={entities:[{pilotable:true,id:'me',rule:{type:'platform'}}],faces:[{group:'floor',corners:[[0,0,0],[5,0,0],[5,6,0],[0,6,0]]}],earthMatter:{floor:1}};
assert.deepEqual(earthOnLevel(patch).origin,[2.5,3,0]);patch.faces[0].corners[1][2]=1;assert.throws(()=>earthOnLevel(patch));
const output=JSON.stringify({pairs:'archive, portable; same 4.2 m width. Distinct initial beds.',tests,depthMAE:tests.reduce((v,t)=>v+Math.abs(t.depthMM[0]-t.depthMM[1]),0)/6},null,2);
const contact=field({moisture:.15,stones:0,slope:.07,history:['retreat']});
const initial=contact.balance();
let sum=0,returned=0;
for(let y of [.06,1.53,.21,1.8]){
 const hit=contact.press(0,y);
 sum+=hit.picked-hit.left;returned+=hit.left;
 assert.equal(contact.balance().total,initial.total);
 assert.equal(sum,contact.balance().boots);
}
assert(returned>0);

assert.deepEqual(JSON.parse(output),JSON.parse(readFileSync(new URL('measurements.json',import.meta.url))));
console.log('PASS · six loads, six histories, repeatability, contact, ground validation and water balance');
