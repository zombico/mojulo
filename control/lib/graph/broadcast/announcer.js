import {resolveVoiceRegister} from '../voice/voice-register.js';
import {voiceLines} from './commentary.js';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {saveRecording,decodeWav} from '../face-acting/recordings.js';
import {voiceOf} from '../exhibit/narration.js';

// A portable worker request. The engine does not install or start Kokoro.
export function announcerPlan(names,register){
  const voice=resolveVoiceRegister(register?.manifest??register??{
    bank:'en-male',title:'Arena announcer',speed:1.07,
    axes:{confidence:.8,depth:.4},
  });
  if(voice.language!=='en'||!Object.keys(voice.weights).every(id=>/^[ab][mf]_/.test(id)))throw Error('The current commentary is in English');
  const jobs=voiceLines(names).map(text=>({text,voice:voice.voiceArg,speed:voice.speed}));
  return {voice,jobs};
}

// Accept only the line, register and audio requested. Never follow a path supplied
// by a worker handback. Store the original WAV as a standard Mojulo recording.

export function bindAnnouncer(plan,directory){
  const takes={};
  let model;
  const files=plan.jobs.map(({text,voice,speed},i)=>{
    const meta=JSON.parse(readFileSync(join(directory,i+'.json'),'utf8'));
    const file=join(directory,i+'.wav');
    if(!meta.ok||meta.text!==text||meta.voice!==voice||meta.speed!==speed||
       meta.file!==i+'.wav'||!meta.model||model&&meta.model!==model){
      throw Error('Wrong Kokoro take for line '+i+' ('+text+')');
    }
    model=meta.model;
    const bytes=readFileSync(file);
    const {sampleRate,channels,samples}=decodeWav(bytes);
    const rms=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length);
    if(meta.bytes!==bytes.length||sampleRate!==meta.sample_rate||channels!==1||
        !(meta.seconds>0)||Math.abs(samples.length/sampleRate-meta.seconds)>.001||
        !(rms>.001)||!Number.isFinite(rms)||!(meta.rms>0)||Math.abs(rms-meta.rms)>.001){
      throw Error('Invalid or silent Kokoro take for line '+i+' ('+text+')');
    }
    return {file,text};
  });
  for(const {file,text} of files){
    const {id,seconds}=saveRecording(file);
    takes[text]={recording:id,seconds};
  }
  return {source:'kokoro',model,voice:plan.voice,takes};
}

export function announcerAudio(manifest){
  const voices={};
  for(const [text,take] of Object.entries(manifest.takes)){
    const src=voiceOf(take.recording);
    if(!src)throw Error('Missing announcer recording '+take.recording);
    voices[text]=src;
  }
  return voices;
}

// Index a worker's saved takes by the actual blend, pace and line. Recasting a
// register or changing a name cannot accidentally retrieve the old announcer.
import {createHash} from 'node:crypto';
import {mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {recordingDir,RECORDING_ID} from '../face-acting/recordings.js';
const boothFile=({voiceArg,speed},text)=>join(recordingDir(),'announcers',
  createHash('sha256').update(JSON.stringify([voiceArg,speed,text])).digest('hex')+'.json');

export function indexAnnouncer(manifest){
  mkdirSync(join(recordingDir(),'announcers'),{recursive:true});
  for(const [text,take] of Object.entries(manifest.takes)){
    writeFileSync(boothFile(manifest.voice,text),JSON.stringify(take));
  }
}
export function availableCalls(names,register){
  const {voice,jobs}=announcerPlan(names,register);
  const voices={};
  for(const {text} of jobs){
    const path=boothFile(voice,text);
    if(!existsSync(path))continue;
    const {recording}=JSON.parse(readFileSync(path,'utf8'));
    const src=RECORDING_ID.test(recording)&&voiceOf(recording);
    if(src)voices[text]=src;
  }
  return voices;
}
