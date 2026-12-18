// From control/ run node scripts/olympic-arena.mjs [path/to/solar.png].
import {parseArgs} from 'node:util';
import {registerMojuloLoader} from './register-loader.mjs';
await registerMojuloLoader();
const {announcerPlan,bindAnnouncer,announcerAudio,indexAnnouncer}=await import('../lib/graph/broadcast/announcer.js');
import {voiceLines} from '../lib/graph/broadcast/commentary.js';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
const {emitProgramme,programmeEvent}=await import('../lib/graph/broadcast/programme-page.js');
const schedule=[
 ['sprint','100 m','meet',{event:'sprint',distance:100},'After the start, hold F to run'],
 ['hurdles','110 m hurdles','meet',{event:'hurdles'},'After the start, hold F to run · automatic hurdles'],
 ['jump','Long jump','meet',{event:'longJump'},'After the start, hold F to run · G to jump'],
 ['tennis','Tennis','court',{sport:'tennis',sets:1,surface:'hard'},'WASD to move · F to swing'],
 ['soccer','Football','pitch',{sport:'soccer',periods:1,seconds:60},'WASD to move · tap F to pass · hold F to shoot'],
 ['chess','Holo chess','holo',{game:'chess',ui:false},'Select a piece, then its destination'],
];
const events=schedule.map(([id,title,type,opts,keys])=>{
 const spec=type==="holo"?{...opts,venue:"patron-dome",players:0,seed:3,title}:{...opts,venue:'olympic',players:0,seed:3,title,register:'realistic',broadcast:{package:'clean',names:type==='meet'?['Vale','Lin','Vega','Park']:['Sun','Sky']}};
 return programmeEvent(id,title,type,spec,keys);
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
// Optional offline announcer. An authored recording bank can replace the synthetic takes.
const manifest=opts.kokoro?bindAnnouncer(plan,opts.kokoro):
 opts['voice-manifest']?JSON.parse(readFileSync(opts['voice-manifest'],'utf8')):null;
const voices=manifest?announcerAudio(manifest):{};
if(manifest){
 for(const job of plan.jobs)if(!voices[job.text])throw Error('Missing announcer line '+job.text);
 indexAnnouncer(manifest);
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
writeFileSync('Olympic-Arena.html',emitProgramme(events,{art,voices,source:manifest?.source}));
console.log(events.map(e=>e.title));
