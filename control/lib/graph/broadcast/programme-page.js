import {exhibitionHighlights} from './exhibition.js';
// The single-event World export and multi-event gallery share a page compiler.
import {safeJson} from '../scene/emit-util.js';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {moduleDir} from '../../module-dir.js';
import {holoChannelScript} from '../scene/channels/holo.js';
import {holoManifest,holoArenaData} from '../tabletop/holo-arena.js';
import {stadiumProgramme} from '../stadium/programme.js';
import {meetManifest,meetArenaData} from '../contest/meet-arena.js';
import {matchManifest,matchArenaData} from '../contest/match-arena.js';
import {teamManifest,teamArenaData} from '../contest/team-arena.js';
import {meetChannelScript,courtChannelScript,pitchChannelScript} from '../scene/channels/contest.js';
const types={
 holo:[holoManifest,holoArenaData,holoChannelScript,'HOLO_ARENA'],
 meet:[meetManifest,meetArenaData,meetChannelScript,'MEET_ARENA'],
 court:[matchManifest,matchArenaData,courtChannelScript,'COURT_ARENA'],
 pitch:[teamManifest,teamArenaData,pitchChannelScript,'PITCH_ARENA'],
};

const root=new URL('../',pathToFileURL(moduleDir(import.meta.url,'lib/graph/broadcast')+'/'));

export function programmeEvent(id,title,type,spec,keys=''){
 const [manifest,data]=types[type];
 return {id,title,type,keys,manifest:manifest(spec),cfg:data(spec)};
}

export function emitProgramme(events,{venue={preset:'olympic',seed:3},art='',voices={},source=null,production=null}={}){
const options={direction:'realistic',commentary:true,highlights:true,crowd:'adaptive',...production,
  single:!!production,venue};
const {stadium:S,slots}=stadiumProgramme(events,venue);
const factories=Object.entries(types).filter(([k])=>events.some(e=>e.type===k)).map(([type,[,,emit,name]])=>{
 const cfg=events.find(e=>e.type===type).cfg;
 const source=(type==='meet'||type==='holo'?emit(cfg,{playback:true}):emit(cfg)).replace('const '+name+' = '+safeJson(cfg)+';', 'const '+name+' = cfg;');
 if(!source.includes(' = cfg;'))throw Error('Channel template changed: '+type);
 return `${type}(cfg,window,scene,camera,wrap){
 const controls={};let __ctrlOwnsCamera,stepContest,stepCourt,stepPitch,stepHolo;
 ${source}
 return {step:stepContest||stepCourt||stepPitch||stepHolo,api:window.__mojMeet||window.__mojCourt||window.__mojPitch||window.__mojHolo};
 }`;
});
const programme=events.map(({manifest,...e},i)=>({...e,clips:options.highlights?exhibitionHighlights(e.type,e.cfg):[],...slots[i],fit:stadiumProgramme([events[i]]).stadium.field}));
const vendor=name=>readFileSync(new URL('../../public/vendor/three/'+name+'.min.js',root),'utf8');
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const mod=uri(vendor('three.module').replaceAll('"./three.core.min.js"', '"'+uri(vendor('three.core'))+'"'));
let out=readFileSync(new URL('stadium/olympic-arena.html',root),'utf8');
// Inline the browser-safe ESM graph. Import maps deduplicate shared modules.

const imports={};
function bundle(path){
 const key='arena/'+path.replace('../motion/','motion/');
 if(Object.hasOwn(imports,key))return key;
 imports[key]='';
 const url=new URL(path,root);
 const src=readFileSync(url,'utf8').replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,(_,before,relative,after)=>{
   const dep=new URL(relative,url);
   if(dep.href===new URL('../motion/easing.js',root).href)return before+bundle('../motion/easing.js')+after;
   if(!dep.href.startsWith(root.href))throw Error('Unexpected browser dependency '+dep);
   return before+bundle(dep.href.slice(root.href.length))+after;
 });
 imports[key]=uri(src);
 return key;
}
bundle('broadcast/highlights.js');
bundle('broadcast/commentary.js');
bundle('broadcast/session.js');
for(const name of ['assembly','composition','grandstand','audience','race-director','ball-director'])bundle('stadium/'+name+'.js');
out=out.replace('/*modules*/',()=>JSON.stringify({imports}));
for(const [key,value] of Object.entries({vendor:mod,art,voices,announcer:source,production:options,programme,field:S.field})){
 out=out.replace('/*'+key+'*/',()=>safeJson(value));
}
return out.replace('/*channels*/',()=>factories.join(',\n'));
}

export function emitWorldProgramme(channel){
  const {programme,...cfg}=channel;
  const {options,names,...event}=programme;
  if(event.type!=='holo')cfg.broadcast={...cfg.broadcast,names};
  return emitProgramme([{...event,cfg,keys:''}],options);
}
