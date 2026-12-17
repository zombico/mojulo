// From control/ run node scripts/olympic-arena.mjs [path/to/solar.png].
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {stadiumProgramme} from '../lib/graph/stadium/programme.js';
import {bowlOf} from '../lib/graph/stadium/bowl-plan.js';
import {bowlFaces,ringPoint} from '../lib/graph/stadium/bowl.js';
import {LIGHT} from '../lib/graph/roads/road-faces.js';
import {meetManifest,meetArenaData} from '../lib/graph/contest/meet-arena.js';
import {matchManifest,matchArenaData} from '../lib/graph/contest/match-arena.js';
import {teamManifest,teamArenaData} from '../lib/graph/contest/team-arena.js';
import {meetChannelScript,courtChannelScript,pitchChannelScript} from '../lib/graph/scene/channels/contest.js';
const types={
 meet:[meetManifest,meetArenaData,meetChannelScript,'MEET_ARENA'],
 court:[matchManifest,matchArenaData,courtChannelScript,'COURT_ARENA'],
 pitch:[teamManifest,teamArenaData,pitchChannelScript,'PITCH_ARENA'],
};
const schedule=[
 ['sprint','100 m','meet',{event:'sprint',distance:100},'After the start, hold F to run'],
 ['hurdles','110 m hurdles','meet',{event:'hurdles'},'After the start, hold F to run · automatic hurdles'],
 ['jump','Long jump','meet',{event:'longJump'},'After the start, hold F to run · G to jump'],
 ['tennis','Tennis','court',{sport:'tennis',sets:1,surface:'hard'},'WASD to move · F to swing'],
 ['soccer','Football','pitch',{sport:'soccer',periods:1,seconds:60},'WASD to move · tap F to pass · hold F to shoot'],
];
const events=schedule.map(([id,title,type,opts,keys])=>{
 const [manifest,data]=types[type];
 const spec={...opts,venue:'olympic',players:0,seed:3,title,register:'realistic',broadcast:{package:'clean',names:type==='meet'?['Vale','Lin','Vega','Park']:['Sun','Sky']}};
 return {id,title,type,keys,manifest:manifest(spec),cfg:data(spec)};
});
const {stadium:S,slots}=stadiumProgramme(events,{preset:'olympic',seed:3});
const bowl=bowlFaces(bowlOf(S),{centre:[0,0],half:[S.field.w/2,S.field.d/2],light:LIGHT,look:S.look,tagSeats:true,infield:corners=>({corners,fill:"#428451"})});
const xyz=[],rgb=[],screens=[];
const treads=[];
const B=bowlOf(S);
const ring=(k,o,h)=>ringPoint([0,0],bowl.half,B.shape,o,k*2*Math.PI/B.segs,h);
const boxes=B.gap+B.tiers[0].rows*B.tiers[0].tread+B.concourse;
const level=1.1+B.tiers[0].rows*B.tiers[0].rise+B.boxes;
const plan=Array.from({length:B.segs},(_,k)=>{
 const rim=i=>ring(i,bowl.outer+.5,bowl.roofZ+.25);
 const eave=i=>ring(i,bowl.inner,bowl.roofZ-1.44);
 const ledge=i=>ring(i,boxes-.2,level);
 const boards=i=>ring(i,B.gap-.62,.61);
 return {a:rim(k),b:eave(k),c:rim(k+1),d:eave(k+1),foot:ring(k,bowl.outer+1.2,0),
  lip:ledge(k),edge:ledge(k+1),base:boards(k),wall:boards(k+1),portal:k%12===6};
});
for(const {corners,fill,glow,seating} of bowl.faces){
 if(seating)treads.push(corners);
 if(glow && fill===S.colours.screen) screens.push(corners);
 face(corners,seating?0x213965:parseInt(fill.slice(1),16));
}
function face(corners,c){
 for(let i=2;i<corners.length;i++)for(const p of [corners[0],corners[i-1],corners[i]]){
   xyz.push(...p);rgb.push(c>>16,c>>8&255,c&255);
 }
}
const bytes=gzipSync(Buffer.concat([Buffer.from(new Float32Array(xyz).buffer),Buffer.from(rgb)]));
const factories=Object.entries(types).map(([type,[,,emit,name]])=>{
 const cfg=events.find(e=>e.type===type).cfg;
 const source=emit(cfg).replace('const '+name+' = '+JSON.stringify(cfg).replace(/</g,'\\u003c')+';', 'const '+name+' = cfg;');
 if(!source.includes(' = cfg;'))throw Error('Channel template changed: '+type);
 return `${type}(cfg,window,scene,camera,wrap){
 const controls={};let __ctrlOwnsCamera,stepContest,stepCourt,stepPitch;
 ${source}
 return {step:stepContest||stepCourt||stepPitch,api:window.__mojMeet||window.__mojCourt||window.__mojPitch};
 }`;
});
const programme=events.map(({manifest,...e},i)=>({...e,...slots[i]}));
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name+'.min.js',import.meta.url),'utf8');
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const mod=uri(vendor('three.module').replaceAll('"./three.core.min.js"', '"'+uri(vendor('three.core'))+'"'));
const art=process.argv[2]?'data:image/png;base64,'+readFileSync(process.argv[2]).toString('base64'):'';
let out=readFileSync(new URL('../lib/graph/stadium/olympic-arena.html',import.meta.url),'utf8');
const moduleText=name=>readFileSync(new URL('../lib/graph/stadium/'+name+'.js',import.meta.url),'utf8');
out=out.replace('/*grandstand*/',()=>moduleText('grandstand').replaceAll('export function','function'))
 .replace('/*audience*/',()=>moduleText('audience').replaceAll('export function','function'));
for(const [key,value] of Object.entries({plan,treads,occupancy:B.crowd,seed:S.seed,vendor:mod,art,programme,screens,packed:bytes.toString('base64'),count:xyz.length})){
 out=out.replace('/*'+key+'*/',()=>JSON.stringify(value).replace(/</g,'\\u003c'));
}
writeFileSync('Olympic-Arena.html',out.replace('/*channels*/',()=>factories.join(',\n')));
console.log(S.field,bowl.faces.length,screens.length);
