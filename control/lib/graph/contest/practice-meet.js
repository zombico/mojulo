// A lane plan is a controller, never a finish time. Save only button changes.
// This function runs unchanged on the server and in the offline practice page.
import { meetArenaData, contestSource } from './meet-arena.js';
import { meetContext, newMeet, stepMeet, STRIDE, FPS } from './meet-sim.js';
import { practicePage } from './practice-page.js';

export function runHeat(data, plan, record, frames) {
  const ctx = meetContext({...data, players:plan ? 1 : 0});
  const state = newMeet(ctx);
  const pads = [];
  const step = b => {
    stepMeet(state,[{b}],ctx);
    if (frames) frames.push(state.r.map(r => [r.x, r.air, r.dq, r.done]));
  };
  let gun = null, mask = 0, k = 0, jumped = -1;
  while (!state.over && state.f < 6000) {
    const frame = state.f+1;
    let b = 0;
    if (record) {
      if (record[k]?.[0] === frame) {
        const next = record[k++][1];
        if (![0,1,2,3].includes(next) || next === mask) throw Error('Invalid replay button change.');
        b = next;
      } else b = mask;
    } else if (plan && !state.r[0].dq && !state.r[0].done) {
      // One deliberate edge at set for a false-start trial. Otherwise wait
      // until the simulated gun has fired and count full frames from there.
      if (plan.early && frame === 61) b = 1;
      if (gun !== null) {
        const elapsed = frame - gun - 1 - plan.delay;
        const r = state.r[0];
        if (elapsed >= 0 && (ctx.register === 'realistic' || elapsed % plan.cadence === 0)) b |= 1;
        // Release just before a footfall, then press again near the beat.
        // The same stride validator judges both this plan and a human pad.
        if (b && ctx.register === 'realistic' && plan.stride && mask && r.v > 1 && r.form < 1.09) {
          const phase = (r.stride*2)%1;
          if (phase > 1 - 3*r.v/FPS/STRIDE && phase < 1) b = 0;
        }
        const jump = ctx.event.kind === 'longJump';
        const target = jump ? ctx.event.board : ctx.event.hurdles[r.next];
        const index = jump ? r.attempt : r.next;
        if (target !== undefined && jumped !== index && r.x >= target - plan.takeoff / 100) {
          b |= 2;
          jumped = index;
        }
      }
    }
    if (b !== mask) pads.push([frame,b]);
    mask = b;
    step(b);
    if (gun === null && state.K.phase === 'live') gun = frame;
  }
  if (!state.over || (record && k !== record.length)) throw Error('Unfinished or invalid meet replay.');
  const calls = state.calls.filter(c => c.kind !== 'over');
  const lane = state.placings.find(p => p.lane === 1);
  const first = state.placings.filter(p=>p.place===1);
  const jump = ctx.event.kind === 'longJump';
  const at = calls.find(c => c.kind === 'takeoff' && c.who === lane.who);
  const clips = calls.filter(c => c.kind === 'clip' && c.who === lane.who);
  const gap = first.length && lane.value !== null ? Math.round(Math.abs(lane.value-first[0].value)*1000) : null;
  let summary = first.length > 1 ? 'Shared first place · lanes '+ first.map(p=>p.lane).join(' and ') :
    first.length ? 'Lane '+first[0].lane+' wins' : 'No valid mark';
  if (!jump && first.length === 1 && state.placings[1]?.value != null)
    summary += ' by '+Math.round((state.placings[1].value-first[0].value)*1000)+' ms';
  const reason = lane.dq ? 'Lane 1 pressed before the gun. Wait for the signal.' :
    jump ? (at ? 'Lane 1 took off '+Math.round(Math.abs(ctx.event.board-at.at)*100)+' cm '+(at.foul?'past the board. Foul.':'before the board.') : 'Lane 1 ran through the board without jumping.') :
    clips.length ? 'Lane 1 clipped '+clips.length+' hurdles. First contact at hurdle '+(clips[0].hurdle+1)+'.' :
    'Lane 1 '+(gap===0?'finished first'+(first.length>1?' in a tie.':'.'):'finished '+gap+' ms behind first.');
  return {gun,frames:state.f,placings:state.placings,calls,pads,summary,reason};
}

export function meetPractice(spec) {
  if (!spec || Object.keys(spec).some(k=>!['event','lanes','seed','plan','look'].includes(k)))
    throw Error('Use competition:{event,lanes?,seed?,plan?,look?}.');
  const {event='sprint',lanes=4,seed=3,plan,look='night'} = spec;
  if (!['sprint','hurdles','longJump'].includes(event) || !['day','night'].includes(look) ||
      !Number.isSafeInteger(seed) || seed<0 || !Number.isInteger(lanes) || lanes<2 || lanes>8)
    throw Error('Choose sprint, hurdles or longJump, 2–8 lanes, a nonnegative seed and day or night.');
  if (plan !== undefined && (!plan || typeof plan !== 'object' || Array.isArray(plan) ||
      Object.keys(plan).some(k=>!['delay','early',...(event==='sprint'?['stride']:['cadence','takeoff'])].includes(k))))
    throw Error('Use delay in frames, early as a boolean, plus cadence and takeoff for hurdles or longJump.');
  const settings = {delay:8, early:false, ...(event==='sprint'?{stride:false}:{cadence:8,takeoff:event==='hurdles'?160:40}),...plan};
  const inRange = (n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  if (!inRange(settings.delay,0,36) || typeof settings.early!=='boolean' || (event==='sprint' && typeof settings.stride!=='boolean') ||
      (event!=='sprint' && (!inRange(settings.cadence,5,14) || !inRange(settings.takeoff,-40,260))))
    throw Error('Use 0–36 frames of delay, 5–14 frames per press and −40 to 260 cm before takeoff.');
  const events = {};
  for (const kind of ['sprint','hurdles','longJump']) {
    const args = {event:kind,seed,lanes,players:0,register:kind==='sprint'?'realistic':'action',...(kind==='longJump'?{attempts:1}:{})};
    events[kind] = meetContext(meetArenaData(args));
  }
  const data = events[event];
  const run = runHeat(data,plan ? settings : null);
  const verification = runHeat(data,plan ? settings : null,run.pads);
  if (JSON.stringify(run)!==JSON.stringify(verification)) throw Error('The recorded inputs diverged.');
  const {calls, ...report}=run;
  report.verified = true;
  report.mode = plan ? 'lane 1 plan' : 'computer exhibition';
  report.moments = calls.filter(c=>['finish','false-start','mark','takeoff'].includes(c.kind) || (c.kind==='clip' && c.who==='r1'));
  const quick={goal:'meet',event,lanes,register:data.register,players:plan?1:0,world:{id:'track-practice',seed},...(event==='longJump'?{attempts:1}:{})};
  const code = contestSource('contest-kernel.js') + '\n' + contestSource('meet-sim.js') + '\n' + runHeat.toString();
  const unit = event === 'longJump' ? ' m' : ' s';
  const name = {sprint:'100 m sprint',hurdles:'110 m hurdles',longJump:'Long jump'}[event];
  // A fixed edition of the verified result. Never aggregate unrelated events.
  const sheet = {form:'stat-sheet',title:name,subtitle:report.mode + ' · Seed ' + seed,
    chapters:[{title:report.summary,blocks:[
      {table:{head:'Place',rows:report.placings.map(p=>[p.place ?? '—','Lane '+p.lane+' · '+(p.dq?'DQ':p.value===null?'No mark':p.value.toFixed(3)+unit)])}},
      {note:report.reason,label:'Lane 1'},
      {h:'Next attempt'},{lines:3}
    ]}]};
  return {report,quick,sheet,html:practicePage({events,event,look,settings,custom:!!plan},code)};
}
