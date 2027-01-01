// Resolve a solo melee wave once, from the actual cast. Only the resulting data travels to the page.
import { resolveMind, tuningOf } from '../mind/resolve.js';
import { openingOf, rehearseStreet, contactButtons } from './brawl-contact.js';
import { directStreet, streetPatterns } from './brawl-group.js';

function requirePlan(ok, message) {
  if (!ok) throw Error('street plan: ' + message);
}
function keys(obj, allowed) {
  requirePlan(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k => allowed.includes(k)), 'expected ' + allowed.join(', '));
}
function number(x, lo, hi) {
  requirePlan(Number.isFinite(x) && x >= lo && x <= hi, 'expected a value from ' + lo + ' to ' + hi);
}
function stage(row, extra) {
  const range = { radius:[0.6,4], arc:[0.1,6.28], angle:[0.1,3.14], close:[0,2], min:[0.5,3] };
  keys(row, ['pattern',...Object.keys(range),...extra]);
  requirePlan(streetPatterns.includes(row.pattern), 'unknown formation');
  for (const [k,bounds] of Object.entries(range)) if (k in row) number(row[k],...bounds);
  if (extra.includes('when')) {
    keys(row.when,['t','dist','arrived']);
    requirePlan(Object.keys(row.when).length > 0, 'missing transition');
    for (const [k,v] of Object.entries(row.when)) number(v,0.1,({t:10,dist:8,arrived:1})[k]);
  }
  return { ...row, ...(row.when ? {when:{...row.when}} : {}) };
}

export function compileStreetPlan(room, spec) {
  const { s, ctx, mind } = room;
  const [player,...crowd] = s.bodies;
  requirePlan(!s.f && player.side === 'player' && crowd.length && !mind.waves[0]?.boss &&
    mind.waves.length === 1 && crowd.every(b=>b.side==='crowd' && b.gn===undefined && !b.gone && !b.mk && !b.fy),
    'start with one player and an active foot melee wave');
  keys(spec,['title','intent','attackers','spacing','tokenEvery','leader','plan','members','respond']);
  const {title,intent,attackers,spacing,tokenEvery,leader,plan,members,respond} = spec;
  requirePlan([title,intent].every(s=>typeof s==='string' && s.trim()),'supply a title and intent');
  requirePlan(Number.isInteger(leader) && leader>=1 && leader<=crowd.length,'choose a member to lead');
  requirePlan([1,2].includes(attackers) && attackers<=crowd.length,'choose one or two attackers');
  number(spacing,0.5,3);
  number(tokenEvery,0.25,2);
  requirePlan(Array.isArray(plan) && plan.length && plan.length<=4,'use one to four stages');
  requirePlan(Array.isArray(members) && members.length===crowd.length,'one mind per enemy');
  const stages = plan.map((r,k)=>stage(r,k ? ['when'] : []));
  if (respond !== undefined) {
    stage(respond,['on']);
    requirePlan(['double','down','loss'].includes(respond.on),'unknown response trigger');
  }
  const roles = members.map((m,k)=>{
    keys(m,['motivation','aggressiveness','radius']);
    requirePlan(['hunt','guard'].includes(m.motivation) &&
      ['defensive','wary','bold','opportunist','relentless'].includes(m.aggressiveness),'unsupported street mind');
    if (m.motivation==='guard') number(m.radius,1,6);
    else requirePlan(m.radius===undefined,'radius belongs to a guard');
    const b=crowd[k], F=ctx.fighters[b.fi];
    const melee=!!F.moves['chain.1'];
    const {motivation,aggressiveness}=m;
    const resolved=resolveMind({motivation,aggressiveness},{
      rule:{type:'ai',meleeSeek:melee,loadout:melee?[{strike:'melee'}]:[],dodge:false},
      body:{hp:b.hp}
    });
    const {notice,engage,strike,lost}=resolved.situations;
    requirePlan(engage.strategy==='brawl' && strike.strategy==='melee-commit','no melee commitment for this body');
    return { type:mind.type[b.id], post:[b.x,b.z], hp:b.hp, ...m,
      notice:notice.strategy, engage:engage.strategy, strike:strike.strategy, lost:lost.strategy,
      standoff:tuningOf(resolved.mind).standoffMul };
  });
  return {title,intent,roles,group:{id:'street',leader,attackers,spacing,tokenEvery,plan:stages},
    ...(respond ? {respond:{...respond}} : {})};
}

// Use the same street in the authoring loop, the four comparisons and the live page.
export function rehearseGroup(opening, {fighter,play}, plan, frames, fixed, observe) {
  const first = directStreet(opening,plan);
  const changes = [];
  let pattern, switched, stage;
  const result = rehearseStreet(first,fighter,fixed ? ({t})=>contactButtons(fixed[t]) : play,frames,room=>{
    const o = room.mind.order;
    if (o) {
      const current = Object.values(o.orders)[0]?.pattern;
      const index = o.groups.street?.stage;
      if (current && (current!==pattern || o.switched!==switched || index!==stage)) {
        changes.push([room.s.f,current,o.switched||null]);
        pattern=current; switched=o.switched; stage=index;
      }
    }
    if (observe) observe(room);
  });
  return {...result,changes};
}

// Author functions stay on the host. The page inherits resolved roles, group plans and pad recordings.
export function withStreetGroups(yard, {marks,players,crowds,frames=720}) {
  requirePlan(yard.street && yard.street.play!=='gun' && !yard.street.tune && !yard.street.scenes &&
    !yard.roster.some(r=>r.power) && Number.isInteger(frames) && frames>0 && frames<=3600,
    'use a plain melee street and 1–3600 frames');
  requirePlan(Array.isArray(players) && players.length && Array.isArray(crowds) && crowds.length,
    'supply player strategies and crowds');
  const challengers = players.map(({name,fighter,play})=>{
    requirePlan(typeof name==='string' && name.trim() && Number.isInteger(fighter) &&
      yard.roster[fighter] && typeof play==='function','choose a strategy name, fighter and controller');
    return {fighter,label:name+' · '+yard.roster[fighter].name};
  });
  const starts = yard.roster.map((_,i)=>openingOf(yard,marks,i));
  const run = (p,plan,fixed)=>rehearseGroup(starts[p.fighter],p,plan,frames,fixed);
  const base = players.map(p=>run(p,null));
  const studies = crowds.map(({name,first,final})=>{
    const plan = compileStreetPlan(starts[0],final), draft = compileStreetPlan(starts[0],first);
    const off = compileStreetPlan(starts[0],{...final,respond:undefined,
      intent:'Keep the scheduled formations. Ignore the event that would normally change the plan.'});
    const same = compileStreetPlan(starts[0],{...final,
      members:final.members.map(m=>({...m,aggressiveness:'opportunist'})),
      intent:'Give everyone the opportunist temperament. Keep the same formation, timing and response rule.'});
    const rows = players.map((p,i)=>({
      play:run(p,plan), control:base[i], fixed:run(p,plan,base[i].inputs), revision:run(p,draft),
      off:run(p,off), same:run(p,same),
    }));
    return {name,title:plan.title,fighter:0,plans:{play:plan,control:null,fixed:plan,revision:draft,off,same},rows};
  });
  return {...yard,contacts:{frames,marks,studies,challengers}};
}
