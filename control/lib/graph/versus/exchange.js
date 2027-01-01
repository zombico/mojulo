// The versus training room. Input lengths are simulation frames, not seconds.
// Both pads are relative to their original side so crossing up can change a command.
import { solveFighter, SIGNATURES } from './versus-solver.js';
import { compileFighter } from './versus-compile.js';
import { newVersus, stepVersus, pushBox, versusHash } from './versus-core.js';
import { lawsFor } from './versus-laws.js';
import { composeFight, FIGHT_FORMATS, FIGHT_AXES } from './versus-format.js';
import { kindRecipe } from './versus-kinds.js';
import { BTN } from './versus-input.js';
import { TRADITIONS, FAMILIES } from './versus-traditions.js';
import { SPECIALS, SUPERS } from './versus-library.js';

export const sparringPartner = {id:'coach',name:'Coach',archetype:'all-rounder',tradition:'boxing'};
export function exchangeWords(){
  return {traditions:Object.keys(TRADITIONS),specials:Object.keys(SPECIALS),supers:Object.keys(SUPERS),
    normals:Object.fromEntries(['stand','crouch','air'].map(k=>[k,Object.keys(FAMILIES).filter(f=>FAMILIES[f].stance===k)]))};
}

export function solveSeat(intent,rules={}) {
  const recipe=kindRecipe(solveFighter(intent).recipe,rules);
  const fighter=compileFighter(recipe);
  const moves={};
  for(const [slot,m] of Object.entries(fighter.moves)){
    if(slot.startsWith('special.')&&!slot.endsWith('.M'))continue;
    moves[slot]=[m.id,m.startup,m.active,m.recovery,m.reach,m.damage,m.push,m.adv?.block];
  }
  return {fighter,recipe,card:{moves,advice:lawsFor(fighter).filter(l=>!l.ok)}};
}

export function readPads(script='',side=1){
  if(typeof script!=='string'||script.length>600) throw Error('Use a short pad string.');
  const out=[];
  for(const word of script.trim().split(/\s+/).filter(Boolean)){
    const m=/^([1-9]?)([LMHST]*)(?:\*(\d+))?$/.exec(word);
    if(!m||(!m[1]&&!m[2]))throw Error('Unknown pad '+word);
    const d=Number(m[1]||5)-1, n=Number(m[3]??1);
    if(!n||out.length+n>180)throw Error('Use 1–180 frames per side.');
    const b=[...m[2]].reduce((a,k)=>a|BTN[k],0);
    for(let i=0;i<n;i++)out.push({x:side*(d%3-1)||0,y:Math.floor(d/3)-1,b});
  }
  return out;
}

export function playExchange(fighters,trial,visit,rules={}){
  if(!trial||typeof trial!=='object'||Array.isArray(trial)||Object.keys(trial).some(k=>!['a','b','gap','wall','frames'].includes(k))) throw Error('A trial takes a, b, gap, wall and frames.');
  const {gap=1000,wall=false,a='',b=''}=trial;
  const pads=[readPads(a),readPads(b,-1)];
  const frames=trial.frames??Math.max(60,...pads.map(x=>x.length+28));
  if(!Number.isInteger(gap)||gap<500||gap>3000||![true,false].includes(wall)||
     !Number.isInteger(frames)||frames>210||frames<Math.max(1,...pads.map(p=>p.length))) throw Error('Use 500–3000 mm gap, wall boolean and enough frames (1–210).');
  const ctx={fighters},rest={x:0,y:0,b:0};
  let s=stepVersus(newVersus(ctx,{rules:{...rules,intro:1}}),[rest,rest],ctx);
  const left=s.rules.edge ? 1-s.rules.edge : -s.rules.half-fighters[0].idle.stand.push[0];
  s.p[0].x=wall?left:-Math.floor(gap/2);
  s.p[1].x=s.p[0].x+gap;
  const overlap=pushBox(s.p[0],fighters[0])[2]-pushBox(s.p[1],fighters[1])[0];
  if(overlap>0)throw Error('Starts overlapped. Use a gap of at least '+(gap+overlap)+' mm for these fighters.');
  const events=[],moves=[],hp=s.p.map(p=>p.hp);
  const distance=()=>Math.abs(s.p[1].x-s.p[0].x);
  visit?.(s,0,ctx);
  for(let t=1;t<=frames;t++){
    const prev=s;
    s=stepVersus(s,pads.map(p=>p[t-1]??rest),ctx);
    s.p.forEach((p,i)=>{if(p.mv && (p.mv!==prev.p[i].mv||p.mf<prev.p[i].mf))moves.push([t,i,p.mv,distance()]);});
    for(const e of s.events)events.push([t,e.t,e.p??e.w,e.dmg??0,distance()]);
    visit?.(s,t,ctx);
  }
  return {moves,events,...(s.verdict?{verdict:{...s.verdict,frame:s.verdict.frame-1}}:{}),damage:s.p.map((p,i)=>hp[1-i]-s.p[1-i].hp),gap:distance(),positions:s.p.map(p=>p.x),frames,hash:versusHash(s)};
}

export function exchangeCard(){
  return {id:'fighter-exchange',name:'Warrior’s Road · Practice an exchange',
    example:{play:{versus:{fighter:{id:'rook',name:'Rook',archetype:'charge',tradition:'muay-thai',specials:{back:'rush'}}},
      trials:[true,false].map(wall=>({gap:800,wall,a:'4*36 4S',b:'5*32 M'}))}},
    author:'Choose a decision, its tell and a reply that beats it. Give run_experiment_sweep the example shape. Add versus.opponent to replace the boxing coach. Use the same pads against a different body before revising.',
    arena:"A coach result describes those bodies. Before promising a tactic, repeat it with the resolved character roster and the stage limits. Keep old distances alongside any new ones. In the World renderer, withExchanges(versusArenaData(config), drills) attaches pairs of named inputs for practice.",
    fields:'Each seat has id, name, archetype (all-rounder, rushdown, grappler, zoner, charge), optional tradition, signature words, normals by slot, specials by direction (null removes), super and tune by slot. Example tune {"stand.M":{"push":250,"adv":{"block":-2}}}.',
    formats:{presets:FIGHT_FORMATS,choices:FIGHT_AXES,usage:'Optional play.versus.format e.g. {"from":"rush","finish":"ring","defense":"parry"}. Pick by key. A clean touch, completed throw or grounded centre crossing the boundary can end a round early. Knockout and time still apply. Wall starts at the left scoring line in ring play. Limb controls use L M for hands, H S for feet. Check the verdict as well as damage.'},
    signature:SIGNATURES,...exchangeWords(),
    trials:'1–12 independent trials. Gap between roots in mm (500–3000). Wall puts A against the left edge. At 60 Hz each space-separated token lasts one frame, *N holds. Up to 180 frames per pad, idle after. Optional frames ends the trial by 210.',
    pads:'A left, B right. Relative to starting side. 5 neutral, 6 in, 4 retreat/guard, 1 crouch guard, 2 down, 9 jump in. LMH strengths, S special, T throw. Combine as 4S.',
    read:'Moves [frame,seat,slot,gap], events [frame,type,seat,damage,gap], damage [dealt by A,dealt by B]. Card [family,startup,active,recovery,reach,damage,push,block advantage]. Advice is advisory. Keep roster and pads together.'};
}

function fields(obj,allowed){
  if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).some(k=>!allowed.includes(k)))
    throw Error('Expected an object with fields '+allowed.join(', '));
}
function practiceSeat(intent,rules){
  fields(intent,['id','name','archetype','tradition','signature','normals','specials','super','tune']);
  for(const k of ['id','name','archetype','tradition','super']){
    if((k==='id'||intent[k]!==undefined)&&(typeof intent[k]!=='string'||!intent[k].trim()))throw Error('Supply text for '+k);
  }
  if(intent.signature!==undefined&&(!Array.isArray(intent.signature)||intent.signature.some(w=>typeof w!=='string')))throw Error('Use signature words.');
  for(const k of ['normals','specials','tune']){
    const obj=intent[k];
    if(obj===undefined)continue;
    if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Use slots for '+k);
    for(const v of Object.values(obj)){
      if(k==='tune')fields(v,['startup','active','recovery','damage','push','travel','adv']);
      else if(typeof v!=='string'&&!(k==='specials'&&v===null))throw Error('Use move names.');
    }
  }
  return solveSeat(intent,rules);
}

export function rehearseExchange(play){
  fields(play,['versus','trials']);
  fields(play.versus,['fighter','opponent','format']);
  if(!Array.isArray(play.trials)||!play.trials.length||play.trials.length>12||JSON.stringify(play).length>20000)
    throw Error('Use 1–12 trials in at most 20000 characters.');
  const {fighter,opponent=sparringPartner}=play.versus;
  const format=play.versus.format===undefined?null:composeFight(play.versus.format);
  const rules=format?.rules??{};
  const roster=[fighter,opponent], seats=roster.map(intent=>practiceSeat(intent,rules));
  const trials=play.trials.map(t=>playExchange(seats.map(s=>s.fighter),t,null,rules));
  return {ok:true,saved:false,...(format?{format}:{}),roster,cards:seats.map(s=>s.card),trials};
}

// Attach a drill only after the arena has measured its characters and fixed its walls.
// The two inputs and the prediction travel together. Playback runs the arena's stepMatch.
export function withExchanges(arena,drills){
  if(!Array.isArray(drills)||drills.length<1||drills.length>24)throw Error('Supply 1–24 paired openings.');
  const fighters=arena.roster.map(r=>compileFighter(r.recipe));
  const rules={...arena.rules,half:Math.round((arena.lane?.half??arena.half)*1000)};
  const exchanges=drills.map(({seats,title,labels,test,control})=>{
    if(!Array.isArray(seats)||seats.length!==2||seats.some(i=>!Number.isInteger(i)||!fighters[i]))throw Error('Choose two roster indices.');
    if(typeof title!=='string'||!Array.isArray(labels)||labels.length!==2||labels.some(s=>typeof s!=='string'))throw Error('Name both choices.');
    const pair=seats.map(i=>fighters[i]);
    const lines=[test,control].map(t=>{
      let start;
      const result=playExchange(pair,t,(s,f)=>{if(!f)start=s.p.map(p=>p.x);},rules);
      return {start,pads:[readPads(t.a),readPads(t.b,-1)],frames:result.frames,hash:result.hash,damage:result.damage,events:result.events};
    });
    return {seats,title,labels,lines};
  });
  return {...arena,exchanges};
}
