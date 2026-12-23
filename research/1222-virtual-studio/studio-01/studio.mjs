// Studio Bible 01. Pure local functions. No model, runtime, or service dependencies.
export const role={
 id:'studio.art-director/v1',owner:'studio',scope:'depiction',
 reads:['commission','world evidence','gameplay constraints','candidate','observations'],
 writes:['art direction','depiction grants','art review','local visual exceptions'],
 refers:['world revision','gameplay mechanics','character choices','sound','final publication'],
 release:'Return an accepted depiction or retain the last one with dissent recorded.'
}
export const scene={id:'bellwater.belfry',world:'bw16-2400b2a73504267f',camera:'23 6 3 → 18 5.85 −9',route:'ascent',bell:'belfry',time:'locked'}
export const briefs={
 decline:{principle:'The community that made this place once expected it to endure. Its obligations have outlived the people willing to meet them. You arrive during the long decline.',
 relation:'The duty survives the institution that once fulfilled it.',
 question:'What still asks for care, and what has stopped receiving it?',
 choices:['reed','ash'],environment:'Identify a civic purpose that still has a physical presence.',lighting:'Choose what remains important after upkeep stops.',materials:'Distinguish enduring work from the cost of neglect.',play:'Can the climb feel like an obligation while remaining clearly available?'},
 childhood:{principle:'You return to a place you knew as a child. You remember what it felt like to belong here, and how ordinary that belonging seemed at the time.',
 relation:'Familiarity grows through repeated contact.',question:'What could the body recognize before the mind names it?',
 choices:['salt'],environment:'Find a place the body already knows how to use.',lighting:'Choose where recognition begins.',materials:'Identify what repeated touch has changed.',play:'Can a player anticipate a familiar turn before reaching it?'},
 adventure:{principle:'You are about to begin an adventure. Each step rewards your curiosity and makes you want to take the next. You feel capable of going further than you planned.',
 relation:'Each accessible destination reveals another possibility.',question:'What makes the next step worth taking?',
 choices:['pine'],environment:'Identify successive destinations.',lighting:'Decide how the eye moves ahead of the player.',materials:'Choose where tactile detail rewards approach.',play:'Can the player anticipate the next decision from the current landing?'}
}
export const takes={
 reed:{title:'The duty remains',origin:'02',reason:'Rain streaks the masonry. Gold still catches the handrail. The climb is a duty left to the visitor.'},
 ash:{title:'The deserted shrine',origin:'01',reason:'Tarnish takes over the tower. A sliver of the bell survives.'},
 salt:{title:'The remembered way',origin:'02',reason:'Worn stairs and the echo between maple and tower suggest an ordinary, familiar journey.'},
 pine:{title:'One more step',origin:'02',reason:'Successive bright treads and rising flutes direct attention to the bell.'}
}
export function initial(){return {rev:0,brief:'decline',law:false,guide:false,take:'reed',accepted:null,history:[]}}
export function project(s){
 const b=briefs[s.brief],t=takes[s.take]
 const cue=s.law?b.relation:'Interpret the founding intention freely.'
 return {
  'World · held':Object.values(scene).join(' · '),
  'Direction':b.principle,
  'Environment':s.law?b.environment:'Choose a place or object that carries the intention.',
  'Lighting':s.law?b.lighting:'Choose the light and visual emphasis.',
  'Materials':s.law?b.materials:'Choose the surface language.',
  'Depiction':t.title+' · '+t.reason,
  'Gameplay · advisory':s.guide?b.play:'Preserve the existing route. No gameplay change requested.',
  'Review':(s.law?b.question:'What experience does the image suggest without its title?')+(s.guide?' Check the route separately.':''),
  'Artist grant':cue+' Palette, technique and mark size remain local.'
 }
}
export function reduce(s,e){
 const fail=reason=>({state:s,changed:[],error:reason})
 if(e.parent!==s.rev)return fail('Stale parent. Review the current candidate.')
 if(e.actor!==role.id)return fail('This writer has no art grant.')
 let n={...s,rev:s.rev+1}
 switch(e.op){
 case 'commission':
  if(!Object.hasOwn(briefs,e.value))return fail('Unknown commission.')
  n.brief=e.value;n.take=briefs[n.brief].choices[0];n.law=false;n.guide=false;break
 case 'law':case 'guide':
  if(typeof e.value!=='boolean')return fail('Expected a boolean.')
  n[e.op]=e.value;break
 case 'take':
  if(!briefs[s.brief].choices.includes(e.value))return fail('Outside current commission.')
  n.take=e.value;break
 case 'approve':
  if(!e.note?.trim()||e.checked!==true)return fail('Record a judgment and confirm review first.')
  n.accepted={brief:s.brief,take:s.take,law:s.law,guide:s.guide,note:e.note,rev:s.rev};break
 case 'restore':
  if(!s.accepted)return fail('There is no approved snapshot.')
  for(const k of ['brief','take','law','guide'])n[k]=s.accepted[k];break
 default:return fail('Outside art authority. Refer this change to the owner.')
 }
 const a=project(s),b=project(n),changed=Object.keys(a).filter(k=>a[k]!==b[k])
 if(s.take!==n.take)changed.push('Plate')
 if(e.op==='approve')changed.push('Local art approval')
 if(!changed.length&&e.op!=='restore')return fail('No change.')
 n.history=s.history.concat([{...e,changed}])
 return {state:n,changed}
}
export function packet(s){
 const {accepted,history,...candidate}=s
 return {role,scene,candidate,reading:project(s),accepted,history,
  nextLocation:{principle:briefs[s.brief].principle,...(s.law?{relation:briefs[s.brief].relation}:{}),freedom:'Invent a local visual language.'}}
}
