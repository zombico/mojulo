// Opt-in authoring pass. Compile once, before normalizing for any playback target.
import { buildBeatsKernel } from './beats-kernel.js';
import { expandBeatsManifest, midiOf } from './beats-authoring.js';
import { normalizeBeatsManifest, validateBeatsManifest } from './beats-manifest.js';
import { PATCHES } from './audio-patches.js';

const kernel = buildBeatsKernel();
// Minimum onset gaps in ms for foundation and supporting voices, then
// distance in semitones within which a support note competes with a lead.
const styles = {
  acid:[190,160,4], ambient:[370,450,7], orchestral:[140,175,3],
  jazz:[105,110,2], rock:[120,135,3], cinematic:[240,270,5],
};
const roles = ['foundation','pulse','harmony','melody','response','texture'];
const states = { soundtrack:1.3, combat:1, boss:.8 };
const pitch = n => typeof n === 'number' ? 69+12*Math.log2(n/440) : midiOf(n);
const check = (ok, message) => { if (!ok) throw new Error(message); };
function valid(m) {
  const result = validateBeatsManifest(m);
  check(result.ok, result.errors.join('; '));
}
function anchors(rule) {
  if (rule.anchors === undefined) return [];
  check(rule.role === 'foundation' && Array.isArray(rule.anchors) && rule.anchors.length,
    'anchors need a foundation and [[quarter, pitch], ...]');
  return rule.anchors.map((pair,i) => {
    check(Array.isArray(pair) && pair.length === 2 && Number.isFinite(pair[0]) &&
      (i ? pair[0] > rule.anchors[i-1][0] : pair[0] === 0) && midiOf(pair[1]) != null,
      'anchors must start at zero and increase, with named pitches');
    return { q:pair[0], note:pair[1] };
  });
}

// Estimate how long an attack needs to speak. Bound tails so a long release
// cannot consume an entire bar. This is a score heuristic, not waveform analysis.
function gap(p, role, style, state, override) {
  if (override !== undefined) return override;
  const patch = {...PATCHES[p.patch], ...p.patchParams};
  const ms = 1000*((patch.attack || 0) + .35*(patch.decay || 0) + .15*(patch.release || 0));
  const floor = style[role === 'foundation' ? 0 : 1];
  return Math.round(Math.max(floor, Math.min(2*floor,ms))*states[state]);
}
function event(e) {
  const out = {at:e.q,n:e.notes.length===1 ? e.notes[0] : e.notes,d:e.dq};
  if (e.dyn && !e.soft) out.dyn=e.dyn;
  else out.v=e.vel;
  if (e.art) out.art=e.art;
  return out;
}

export function directScore(source, plan, state='combat', {fixedGrid=false}={}) {
  check(source?.kind==='beats-composition','Expected beats-composition');
  valid(source);
  check(Object.hasOwn(styles,plan?.style) && Object.hasOwn(states,state),'Unknown arranging style or state');
  check(plan.roles && typeof plan.roles==='object' && !Array.isArray(plan.roles) &&
    Object.keys(plan.roles).length,'Provide roles by part name');
  const style=styles[plan.style], score=structuredClone(expandBeatsManifest(source));
  const clock=kernel.scoreClock(score), normalized=normalizeBeatsManifest(score);
  const changes=[], rows=[], leads=[];
  for (const [name,value] of Object.entries(plan.roles)) {
    const rule=typeof value==='string' ? {role:value} : value;
    const role=rule?.role, index=score.parts.findIndex(p=>p.name===name);
    check(index>=0 && roles.includes(role),'Unknown part or role for '+name);
    const part=score.parts[index], patch=normalized.parts[index];
    check(!part.cue && !part.gesture,'Cannot direct cue part '+name);
    check(rule.gapMs===undefined || (Number.isFinite(rule.gapMs) && rule.gapMs>=0),
      'gapMs must be nonnegative');
    check(role !== 'pulse' || rule.gapMs===undefined,'Pulse timing is protected');
    const roots=anchors(rule);
    const notes=kernel.partQuarters(part,score,clock).sort((a,b)=>a.q-b.q);
    const minMs=gap(patch,role,style,state,rule.gapMs);
    rows.push({part,role,notes,minMs,roots});
    if (role==='melody') for (const e of notes) leads.push({...e,name});
  }
  leads.sort((a,b)=>a.q-b.q);
  const report=(part,e,reason,action,details={})=>
    changes.push({part:part.name,at:e.q,reason,action,...details});
  const end=Math.max(...score.parts.filter(p=>!p.cue&&!p.gesture).map(p=>
    kernel.partQuarters(p,score,clock).reduce((max,e)=>Math.max(max,e.q+e.dq),0)));
  for (const {part,role,notes,minMs,roots} of rows) {
    if (role==='pulse') continue; // preserve authored kit patterns and accents
    let last=-Infinity, root=0, edited=false, first=0;
    const kept=[];
    for (const e of notes) {
      const time=clock.sec(e.q)*1000;
      const slide=(e.art?.type || e.art)==='legato';
      const rootChange=roots[root+1]?.q <= e.q;
      while (roots[root+1]?.q<=e.q) root++;
      if (roots.length && (e.notes.length!==1 || e.notes[0]!==roots[root].note)) {
        report(part,e,'foundation','anchor',{from:e.notes,to:roots[root].note});
        e.notes=[roots[root].note];
        edited=true;
      }
      // Preserve the last sounding boundary and intact legato paths.
      const crowded=time>last && time-last < minMs-1e-6;
      if (crowded && role!=='melody' && !slide && !rootChange && (fixedGrid || e.q+e.dq<end-1e-8)) {
        report(part,e,'spacing','rest',{gapMs:Math.round(time-last),minMs});
        edited=true;
        continue;
      }
      if (crowded && role==='melody' && !slide)
        report(part,e,'fast melody','review',{gapMs:Math.round(time-last),minMs});
      if (role!=='foundation') {
        while (first<leads.length && leads[first].q+leads[first].dq<=e.q) first++;
        for (let j=first;j<leads.length && leads[j].q<e.q+e.dq;j++) {
          const l=leads[j];
          if (l.name===part.name || l.q+l.dq<=e.q) continue;
          const near=e.notes.some(n=>l.notes.some(x=>Math.abs(pitch(n)-pitch(x))<=style[2]));
          if (!near && role!=='response') continue;
          if (role==='melody') report(part,e,'competing melodies','review',{with:l.name});
          else {
            const factor=role==='response' ? .32 : role==='texture' ? .45 : .62;
            e.vel*=factor;
            e.soft=edited=true;
            report(part,e,'lead overlap','soften',{with:l.name,factor});
          }
          break;
        }
      }
      kept.push(event(e));
      last=time;
    }
    if (edited) { part.events=kept; delete part.form; }
  }
  valid(score);
  return {score,report:{style:plan.style,state,changes}};
}

export function directAdaptive(source,plan) {
  const audio={},reports={};
  let duration;
  for (const state of Object.keys(states)) {
    const {score,report}=directScore({...source,loop:true},plan,state);
    const seconds=kernel.compositionEvents(normalizeBeatsManifest(score)).duration;
    duration ??= seconds;
    check(Math.abs(seconds-duration)<1e-6,'Adaptive variants differ in length. Add a fixed ending.');
    audio[state]=score;
    reports[state]=report;
  }
  return {audio,reports};
}
