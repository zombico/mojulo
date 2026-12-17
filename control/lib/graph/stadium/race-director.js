// Record the referee once. Camera styles only read a tape, never step a live match.
import {newMeet,stepMeet,meetContext,FPS} from '../contest/meet-sim.js';
import {actionStyles,fit} from '../shoot/action-camera.js';
import {cinemaCamera,cinemaPlan,cinemaTiming} from '../shoot/cinema.js';
import {timeline,clocksAt} from '../shoot/time.js';

const styles={
  realistic:{grade:'realism',rail:'athletic',start:'intimate',angle:-65,rise:9,hold:.52},
  anime:{grade:'anime',rail:'kinetic',start:'heroic',angle:-54,rise:1,hold:.78},
  arcade:{grade:'graphic',rail:'spectacle',start:'kinetic',angle:-108,rise:22,hold:.38},
};

export function recordRace(data){
  const ctx=meetContext(data);
  if(ctx.players||ctx.event.measure!=='time')throw Error('A race film needs a timed exhibition');
  const state=newMeet(ctx),frames=[];
  do{
    if(frames.length)stepMeet(state,[],ctx);
    const {f,K,r,over,placings}=state;
    frames.push({f,clock:K.t,over,placings,K:{phase:K.phase},
      r:r.map(({id,lane,x,v,stride,air,stumble,done,dq})=>({id,lane,x,v,stride,air,stumble,done,dq}))});
  }while(!state.over&&frames.length<120*FPS);
  const calls=state.calls,first=calls.find(c=>c.kind==='finish');
  if(!state.over||!first)throw Error('No timed finish on this tape');
  return {frames,calls,track:data.track,gun:calls.find(c=>c.kind==='gun').f/FPS,
    finish:first.f/FPS,winningTime:first.t,winner:first.who,duration:state.f/FPS+2.4};
}

export function raceEdit(tape,style='realistic',highlight=false,reduced=false){
  const profile=styles[style];
  if(!profile)throw Error('Unknown race direction');
  const {finish,track,gun,duration}=tape;
  const span=[highlight?Math.max(0,finish-3.5):0,duration];
  const point=[track.finish,track.lanesY[0],1];
  const cinema=cinemaPlan({style:profile.grade,events:[{at:finish,point}]});
  const shot=cinemaTiming({span},cinema);
  const time=[...shot.time,{at:finish,hold:profile.hold}];
  return {span,style,highlight,reduced,cinema,gun,finish,tl:timeline({span,time},FPS)};
}

// Preserve the world instant when changing treatments, including within a hold.
export function screenAt(edit,t){
  let a=0,b=edit.tl.length;
  for(let i=0;i<32;i++){
    const m=(a+b)/2;
    if(clocksAt(edit.tl,edit.span,m).t<t)a=m;else b=m;
  }
  return b;
}

export function raceFrame(tape,edit,seconds){
  const {t}=clocksAt(edit.tl,edit.span,seconds);
  const i=Math.min(tape.frames.length-1,Math.floor(t*FPS+1e-7));
  const frame=tape.frames[i],finished=frame.f>=Math.round(tape.finish*FPS);
  return {frame,t,finished,clock:finished?tape.winningTime:frame.clock};
}

const rad=Math.PI/180;
const clamp=x=>Math.min(1,Math.max(0,x));
// Fit padded athlete envelopes rather than swinging hands so framing never
// oscillates at stride frequency. All mounts stay on one side of the race.
export function raceShot(tape,edit,sample,aspect){
  const {frame,t}=sample,{track,finish,gun}=tape,{style,highlight,reduced}=edit;
  const profile=styles[style],y=track.lanesY;
  const field=frame.r.filter(r=>!r.dq);
  const progress=Math.max(...field.map(r=>r.x))/track.distance;
  const result=frame.over;
  const line=t>=finish-1.18;
  let name='Tracking rail',az=profile.angle,el=profile.rise,glass=profile.rail,lead=.085;
  if(reduced){name='Side rail';az=-78;el=12;glass='athletic';lead=0}
  else if(result){
    name='Winner';az=-38;el=6;glass='intimate';lead=0;
  }else if(line){
    name=highlight?'Overhead finish':'Finish line';
    az=-90;el=highlight?73:39;glass='athletic';lead=0;
  }else if(highlight){
    name='Reverse rail';az=-121;el=16;glass='athletic';
  }else if(t<gun){
    name='Starting line';az=-31-12*clamp(t/gun);el=6;glass=profile.start;lead=0;
  }else if(progress>.34&&progress<.65){
    name='Cable camera';az=-116;el=style==='arcade'?58:32;glass='spectacle';
  }
  const winner=field.find(r=>r.id===tape.winner);
  // Frame the entire approach once so the stripe stays put as the pack arrives.
  const approach=tape.frames[Math.max(0,Math.floor((finish-1.18)*FPS))];
  const visible=reduced?field:result?[winner]:line?approach.r:field;
  const points={};
  for(const r of visible){
    const x=track.x0+r.x, lane=y[r.lane];
    const z=track.hurdlesX.length&&!result?2.56:result?2.24:1.89;
    for(const dx of [-.83,.83]){
      const key=r.id+':'+dx;
      points[key]=[x+dx,lane,0];
      points[key+'head']=[x+dx,lane,z];
    }
  }
  if(line&&!result&&!reduced){
    // Keep the finish stripe visible throughout the cut.
    for(const lane of [y[0]-.5,y.at(-1)+.5])points['stripe'+lane]=[track.finish+.7,lane,0];
  }
  const [mm,,,margin]=actionStyles[glass];
  const framed=fit(points,1.85,aspect,az*rad,el*rad,mm,Math.max(.14,margin),lead);
  const lens=reduced?framed:cinemaCamera(framed,t,edit.cinema);
  const fov=2*Math.atan(Math.tan(lens.hfov*rad/2)/aspect)/rad;
  return {...lens,name,fov,mm,progress,roll:!reduced&&style==='anime'&&name==='Tracking rail'?-2.4:0};
}
