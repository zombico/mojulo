import {it,expect} from 'vitest';
import {announcerPlan,bindAnnouncer} from './announcer.js';
import {resolveVoiceRegister} from '../voice/voice-register.js';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

it('resolves one English voice for every distinct booth line',()=>{
  const {jobs,voice}=announcerPlan(['Sky','Sky']);
  expect(voice.voiceArg).toBe('am_michael:0.72,am_fenrir:0.18,am_onyx:0.1');
  expect(jobs.filter(j=>j.text==='Goal for Sky!')).toHaveLength(1);
  expect(jobs.every(j=>j.voice===voice.voiceArg&&j.speed===voice.speed)).toBe(true);
});

it('accepts a get_voice result without overriding artist settings or derived speed',()=>{
  const manifest={bank:'en-male',axes:{confidence:.25}};
  expect(announcerPlan([],{manifest}).voice).toEqual(resolveVoiceRegister(manifest));
  expect(()=>announcerPlan([],{bank:'jp-female'})).toThrow('English');
});

it('refuses a stale worker line before binding a recording',()=>{
  const dir=mkdtempSync(join(tmpdir(),'announcer-'));
  try{
    writeFileSync(join(dir,'0.json'),JSON.stringify({ok:true,text:'Wrong call'}));
    expect(()=>bindAnnouncer(announcerPlan([]),dir)).toThrow('Wrong Kokoro take');
  }finally{rmSync(dir,{recursive:true,force:true})}
});
