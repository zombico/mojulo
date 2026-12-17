// From control/ run node scripts/olympic-arena.mjs [path/to/solar.png].
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {stadiumProgramme} from '../lib/graph/stadium/programme.js';
import {bowlOf} from '../lib/graph/stadium/bowl-plan.js';
import {bowlFaces} from '../lib/graph/stadium/bowl.js';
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
// Two rows of cheap spectator silhouettes per paired tread, batched with the bowl.
let seed=S.seed;
const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function fan([a,b,c,d]){
 const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
 for(const t of [.25,.75]){
  const u=mix(a,d,t),v=mix(b,c,t),len=Math.hypot(v[0]-u[0],v[1]-u[1]);
  const n=Math.round(len/.72);
  for(let j=0;j<n;j++){
   if(roll()>S.bowl.crowd)continue;
   const [x,y,z]=mix(u,v,(j+.5)/n),h=.65+roll()*.22;
   const point=(w,k)=>[x+w*(v[0]-u[0])/len,y+w*(v[1]-u[1])/len,z+k];
   const shirt=[0x183162,0xf5bb29,0x456994,0xc03f48,0xefece4,0x166a89][Math.floor(roll()*6)];
   face([point(-.27,0),point(.27,0),point(.19,h),point(-.19,h)],shirt);
   face([point(-.12,h),point(.12,h),point(.1,h+.23),point(-.1,h+.23)],roll()<.5?0x533830:0xd99574);
  }
 }
}
for(const {corners,fill,glow,seating} of bowl.faces){
 if(seating)fan(corners);
 if(glow && fill===S.colours.screen) screens.push(corners);
 face(corners,parseInt(fill.slice(1),16));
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
for(const [key,value] of Object.entries({vendor:mod,art,programme,screens,packed:bytes.toString('base64'),count:xyz.length})){
 out=out.replace('/*'+key+'*/',()=>JSON.stringify(value).replace(/</g,'\\u003c'));
}
writeFileSync('Olympic-Arena.html',out.replace('/*channels*/',()=>factories.join(',\n')));
console.log(S.field,bowl.faces.length,screens.length);
