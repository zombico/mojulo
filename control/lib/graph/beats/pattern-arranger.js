// An offline authoring tool. Each variation stays a normal, playable pattern.
import {buildBeatsKernel} from './beats-kernel.js';
import {validateBeatsManifest, normalizeBeatsManifest} from './beats-manifest.js';
import {expandBeatsManifest} from './beats-authoring.js';
import {directScore} from './direct-score.js';

const k = buildBeatsKernel();
function checked(m) {
  const result = validateBeatsManifest(m);
  if (!result.ok) throw Error(result.errors.join('; '));
  return normalizeBeatsManifest(expandBeatsManifest(m));
}

// Explicit fills, variations and dropouts, indexed from zero. No random mutation.
export function varyPattern(source, edits=[]) {
  if (source.kind!=='beats-pattern') throw Error('Expected beats-pattern');
  const m=checked(source);
  const defaults={lengths:1, locks:null, prob:1, ratchet:1, slide:0, accent:0};
  for (const {track,step,...fields} of edits) {
    const row=m.tracks.find(x=>x.name===track);
    if (!row || !Number.isInteger(step) || step<0 || step>=m.steps) throw Error('Invalid pattern cell');
    for (const [key,value] of Object.entries(fields)) {
      if (key!=='mask' && key!=='notes' && !Object.hasOwn(defaults,key)) throw Error('Unknown lane '+key);
      if (key==='notes' && row.chordVoice) throw Error('Edit the shared progression for a chord voice');
      const lane=row[key] ?? (key==='notes' ? row.note || 'C3' : defaults[key]);
      row[key]=Array.from({length:m.steps},(_,i)=>i===step ? value : Array.isArray(lane) ? lane[i%lane.length] : lane);
      if (key==='notes') delete row.note;
    }
  }
  return checked(m);
}

// Freeze scheduled notes into editable quarter positions. Keep live sound
// design on the original grids and report anything requiring re-orchestration.
export function patternToScore(source, cycles=[[]], plan) {
  if (!Array.isArray(cycles) || !cycles.length) throw Error('Expected cycles of cell edits');
  const base=varyPattern(source), parts=new Map(), warnings=new Set();
  const score={kind:'beats-composition',title:base.title,bpm:base.bpm,seed:base.seed,parts:[]};
  for (const key of ['room','master','recorded','export','a4']) if (base[key]!=null) score[key]=base[key];
  cycles.forEach((edits,cursor)=>{
    const m=varyPattern(base,edits), pat=k.patternEvents(m);
    for (const tr of m.tracks) {
      if (tr.gesture || tr.cue) throw Error('Use patch or kit tracks for score conversion');
      for (const field of ['locks','slide','accent','gate','duck','choke','feel']) {
        if (tr[field]!=null) warnings.add(tr.name+' · '+field+' needs review in the score');
      }
    }
    pat.events.forEach((e,i)=>{
      if (e.prob!=null && !k.stepKeep(m.seed,cursor,i,e.prob)) return;
      if (!parts.has(e.channel)) {
        const tr=m.tracks.find(t=>t.name===e.channel);
        const part={name:tr.name,patch:tr.patch,events:[]};
        for (const key of ['patchParams','level','chain','glide','pan','send','transpose','tone','recorded'])
          if (tr[key]!=null) part[key]=tr[key];
        parts.set(e.channel,part);
      }
      const at=cursor*m.steps/4 + e.t*m.bpm/60;
      parts.get(e.channel).events.push([at,e.notes.length===1 ? e.notes[0] : e.notes,e.dur*m.bpm/60,e.vel]);
    });
  });
  score.parts=[...parts.values()];
  if (!score.parts.length) throw Error('No sounding events');
  const result=plan ? directScore(score,plan) : {score,report:{changes:[]}};
  result.report.warnings=[...warnings];
  result.report.gridQuarters=cycles.length*base.steps/4;
  checked(result.score);
  return result;
}

// Shared CLI/MCP/HTTP export. Keep the portable file a raw composition recipe;
// diagnostics describe conversion rather than becoming recipe fields.
export function renderPatternScore(source, { loops = 2 } = {}) {
  if (source?.kind !== 'beats-pattern') throw Error('Editable score export requires a beats-pattern');
  if (!Number.isInteger(loops) || loops < 1 || loops > 8) throw Error('Score loops must be an integer from 1 to 8');
  const { score, report } = patternToScore(source, Array.from({ length: loops }, () => []));
  return { json: JSON.stringify(score, null, 2) + '\n', report, loops };
}

// Direct the source cells before probability, swing, slides and ratchets.
// Keep the pattern as the source of truth for timbre, timing and playback.
export function directPattern(source,plan,state='combat') {
  const pattern=varyPattern(source);
  const parts=[];
  const byName=new Map();
  for (const row of pattern.tracks) {
    if (!Object.hasOwn(plan.roles,row.name)) continue;
    if (row.cue || row.gesture || row.chordVoice)
      throw Error('Direct literal patch tracks only. Omit cue and harmony-bus tracks.');
    const events=[];
    for (let i=0;i<pattern.steps;i++) {
      const cell=lane=>Array.isArray(lane) ? lane[i%lane.length] : lane;
      const length=cell(row.lengths) ?? 1;
      if (!row.mask[i] || !length) continue;
      const ev=[i/4,cell(row.notes) ?? row.note ?? 'C3',length/4,row.mask[i]];
      if (cell(row.slide)) ev.push('legato');
      events.push(ev);
    }
    if (!events.length) throw Error('Cannot direct empty track '+row.name);
    parts.push({name:row.name,patch:row.patch,patchParams:row.patchParams,events});
    byName.set(row.name,row);
  }
  const {report}=directScore({kind:'beats-composition',title:pattern.title,bpm:pattern.bpm,parts},plan,state,{fixedGrid:true});
  for (const change of report.changes) {
    const row=byName.get(change.part), i=change.at*4;
    if (change.action==='rest') row.mask[i]=0;
    if (change.action==='soften') row.mask[i]*=change.factor;
    if (change.action==='anchor') {
      row.notes ??= Array(pattern.steps).fill(row.note ?? 'C3');
      delete row.note;
      row.notes[i]=change.to;
    }
  }
  return {pattern:checked(pattern),report};
}
