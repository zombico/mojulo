// From control/ run node scripts/olympic-arena.mjs [path/to/solar.png].
import {parseArgs} from 'node:util';
import {announcerPlan,bindAnnouncer,announcerAudio} from '../lib/graph/broadcast/announcer.js';
import {voiceLines} from '../lib/graph/broadcast/commentary.js';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {exhibitionHighlights} from '../lib/graph/broadcast/exhibition.js';
import {holoChannelScript} from '../lib/graph/scene/channels/holo.js';
import {holoManifest,holoArenaData} from '../lib/graph/tabletop/holo-arena.js';
import {stadiumProgramme} from '../lib/graph/stadium/programme.js';
import {meetManifest,meetArenaData} from '../lib/graph/contest/meet-arena.js';
import {matchManifest,matchArenaData} from '../lib/graph/contest/match-arena.js';
import {teamManifest,teamArenaData} from '../lib/graph/contest/team-arena.js';
import {meetChannelScript,courtChannelScript,pitchChannelScript} from '../lib/graph/scene/channels/contest.js';
const types={
 holo:[holoManifest,holoArenaData,holoChannelScript,'HOLO_ARENA'],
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
 ['chess','Holo chess','holo',{game:'chess',ui:false},'Select a piece, then its destination'],
];
const events=schedule.map(([id,title,type,opts,keys])=>{
 const [manifest,data]=types[type];
 const spec=type==="holo"?{...opts,venue:"patron-dome",players:0,seed:3,title}:{...opts,venue:'olympic',players:0,seed:3,title,register:'realistic',broadcast:{package:'clean',names:type==='meet'?['Vale','Lin','Vega','Park']:['Sun','Sky']}};
 return {id,title,type,keys,manifest:manifest(spec),cfg:data(spec)};
});
const {values:opts,positionals}=parseArgs({allowPositionals:true,options:{
 voice:{type:'boolean'},'voice-plan':{type:'string'},register:{type:'string'},
 kokoro:{type:'string'},'voice-manifest':{type:'string'},
}});
const names=events.flatMap(e=>e.cfg.broadcast?.names||[]);
const plan=announcerPlan(names,opts.register?JSON.parse(readFileSync(opts.register,'utf8')):undefined);
if(opts['voice-plan']){
 writeFileSync(opts['voice-plan'],JSON.stringify(plan,null,2)+'\n');
 console.log('Prepared',plan.jobs.length,'calls for',plan.voice.voiceArg);
 process.exit(0);
}
if([opts.voice,opts.kokoro,opts['voice-manifest']].filter(Boolean).length>1)throw Error('Select one voice source');
const {stadium:S,slots}=stadiumProgramme(events,{preset:'olympic',seed:3});
const factories=Object.entries(types).map(([type,[,,emit,name]])=>{
 const cfg=events.find(e=>e.type===type).cfg;
 const source=(type==='meet'||type==='holo'?emit(cfg,{playback:true}):emit(cfg)).replace('const '+name+' = '+JSON.stringify(cfg).replace(/</g,'\\u003c')+';', 'const '+name+' = cfg;');
 if(!source.includes(' = cfg;'))throw Error('Channel template changed: '+type);
 return `${type}(cfg,window,scene,camera,wrap){
 const controls={};let __ctrlOwnsCamera,stepContest,stepCourt,stepPitch,stepHolo;
 ${source}
 return {step:stepContest||stepCourt||stepPitch||stepHolo,api:window.__mojMeet||window.__mojCourt||window.__mojPitch||window.__mojHolo};
 }`;
});
const programme=events.map(({manifest,...e},i)=>({...e,clips:exhibitionHighlights(e.type,e.cfg),...slots[i],fit:stadiumProgramme([events[i]]).stadium.field}));
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name+'.min.js',import.meta.url),'utf8');
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const mod=uri(vendor('three.module').replaceAll('"./three.core.min.js"', '"'+uri(vendor('three.core'))+'"'));
// Optional offline announcer. An authored recording bank can replace the synthetic takes.
const manifest=opts.kokoro?bindAnnouncer(plan,opts.kokoro):
 opts['voice-manifest']?JSON.parse(readFileSync(opts['voice-manifest'],'utf8')):null;
const voices=manifest?announcerAudio(manifest):{};
if(manifest){
 for(const job of plan.jobs)if(!voices[job.text])throw Error('Missing announcer line '+job.text);
 if(opts.kokoro)writeFileSync('Arena-Voice.json',JSON.stringify(manifest,null,2)+'\n');
}
if(opts.voice){
 const dir=mkdtempSync('announcer-');
 try{
  for(const text of voiceLines(names)){
   writeFileSync(dir+'/line.txt',text);
   const sound=execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i',
    'flite=textfile=line.txt:voice=rms','-af','atempo=1.09,volume=1.4','-b:a','56k','-f','mp3','pipe:1'],{cwd:dir});
   voices[text]='data:audio/mpeg;base64,'+sound.toString('base64');
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const art=positionals[0]?'data:image/png;base64,'+readFileSync(positionals[0]).toString('base64'):'';
let out=readFileSync(new URL('../lib/graph/stadium/olympic-arena.html',import.meta.url),'utf8');
// Inline the browser-safe ESM graph. Import maps deduplicate shared modules.
const root=new URL('../lib/graph/',import.meta.url);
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
for(const name of ['assembly','composition','grandstand','audience','race-director','ball-director'])bundle('stadium/'+name+'.js');
out=out.replace('/*modules*/',()=>JSON.stringify({imports}));
for(const [key,value] of Object.entries({vendor:mod,art,voices,announcer:manifest?.source||null,programme,field:S.field})){
 out=out.replace('/*'+key+'*/',()=>JSON.stringify(value).replace(/</g,'\\u003c'));
}
writeFileSync('Olympic-Arena.html',out.replace('/*channels*/',()=>factories.join(',\n')));
console.log(events.map(e=>e.title),Object.keys(imports).length,'modules');
