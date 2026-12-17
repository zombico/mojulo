import {directed} from './production.js';
import {availableCalls} from './announcer.js';

// Only an explicit exhibition requests a dedicated programme. Keep the regular
// stage payload for captures, previews, geometry consumers and every native game.
export function worldProgramme(manifest,payload,lookup){
  const type=['meet','court','pitch','holo'].find(k=>directed(manifest[k]?.broadcast));
  if(!type)return null;
  if(manifest.kind!=='stadium')throw Error('Directed exhibitions require a stadium venue');
  const raw=manifest[type],cfg=payload[type],b=raw.broadcast;
  const names=Array.from({length:cfg.lanes??2},(_,i)=>cfg.broadcast?.names?.[i]||'CPU '+(i+1));
  const ref=b.commentary?.voice?.ref;
  const register=ref?lookup(ref)?.manifest:null;
  if(ref&&register?.kind!=='voice-register')throw Error('Expected a voice register at '+ref);
  const voices=b.commentary?availableCalls(names,register):{};
  const {direction,highlights=false,commentary=false,crowd}=b;
  const production={direction:direction??'realistic',highlights,commentary:!!commentary,crowd:crowd??'adaptive'};
  const id=type==='meet'?(raw.event==='longJump'?'jump':raw.event):type==='holo'?'chess':raw.sport;
  const {field,camera,title,kind}=manifest;
  return {id,title:title||cfg.title||id,type,manifest:{field,camera,title,kind,preset:manifest.preset},
    names,options:{venue:raw.venue,production,voices,source:Object.keys(voices).length?'kokoro':null}};
}
