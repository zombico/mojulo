// Public controller protocol. The driver receives only the goal, option count
// and ask callback. A session belongs to one immutable world revision.
export const goals=[
  {id:'any'},
  {id:'transfer',kind:'transfer'},
  {id:'impression',kind:'impression'},
  {id:'strong',minimum:.65},
  {id:'strong impression',kind:'impression',minimum:.65},
  {id:'preserve',preserve:true},
  {id:'preserve transfer',kind:'transfer',preserve:true},
  {id:'preserve strong impression',kind:'impression',preserve:true,minimum:.65}
];
export const policies=['blind','cautious','full','exact','adaptive','hybrid','negotiated','inline','compiled'];
const size=x=>Buffer.byteLength(JSON.stringify(x));
const kind=m=>m.transfer?'transfer':'impression';

function facts(r) {
  const m=r.marks[0];
  return m?{kind:kind(m),changed:r.originalSoft!==r.finalSoft,strength:m.strength}:null;
}
function compiled(f,g) {
  return !!f && (!g.kind||g.kind===f.kind) && (!g.preserve||!f.changed)
    && (g.minimum===undefined||f.strength>=g.minimum);
}

export const allFields=['kind','preserve','minimum'];
export const partial=['kind','preserve'];
export function session(records,{bytes=Infinity,calls=Infinity,support=allFields}={}) {
  let current=-1, level=-1, bound=null;
  const log={events:[],request:0,reply:0,resets:0,stops:0};
  function ask(index,code,arg) {
    if(log.stops) return undefined;
    if(!Number.isInteger(index)||index<0||index>=records.length) throw Error('Unknown preview');
    if(!['s','d','x','f','g','i'].includes(code)) throw Error('Unknown resolution');
    const bindable=code==='g'||code==='i';
    const opening=code==='d'||code==='x';
    if(opening && (index!==current||level<0||level>=2||(code==='d'&&level!==0))) throw Error('Expired or out-of-order drawer');
    if(!opening && index<=current) throw Error('Stale preview');
    if(bindable && arg && Object.keys(arg).some(k=>!support.includes(k))) throw Error('Unsupported goal field');
    if(bindable && ((bound && arg) || (!bound && !arg))) throw Error('Bind the goal once');
    const r=records[index], f=facts(r);
    let answer;
    if(code==='s') answer=!r.accepted?0:f?2:1;
    if(code==='f') answer=r;
    if(bindable) {
      answer=!r.accepted?0:compiled(f,bound??arg)?2:1;
      // Inline scalar is a negotiated schema. A tagged pair cannot be mistaken for a status.
      if(code==='i' && answer===2) answer=[2,f.strength];
    }
    if(opening && !f) throw Error('No target mark');
    if(code==='d') answer={kind:f.kind,changed:f.changed,band:Math.floor(10*f.strength)};
    if(code==='x') answer=level===1 ? f.strength : f;
    const request=size(arg?[index,code,arg]:[index,code]),reply=size(answer);
    if(log.events.length>=calls || log.request+log.reply+request+reply>bytes) {
      log.stops++; return undefined;
    }
    if(!opening && (level===1||level===2) && (code==='s'||code==='g')) log.resets++;
    if(bindable && !bound) bound=structuredClone(arg);
    level=opening?(code==='d'?1:2):(code==='s'||code==='g')?0:-1;
    current=index;
    log.request+=request;log.reply+=reply;
    log.events.push({index,code,request,reply});
    return structuredClone(answer);
  }
  return {ask,log};
}

export function decide(g,f) {
  if((g.kind && g.kind!==f.kind)||(g.preserve && f.changed)) return false;
  if(g.minimum===undefined) return true;
  if(f.strength!==undefined) return f.strength>=g.minimum;
  if(f.band/10>=g.minimum) return true;
  if((f.band+1)/10<=g.minimum) return false;
  return null;
}

export function choose(goal,n,ask,policy,support=partial) {
  if(!policies.includes(policy)) throw Error('Unknown policy');
  const {id,...g}=goal;
  const supported=policy==='compiled'?allFields:policy==='inline'?partial:policy==='negotiated'?support:[];
  const bound={}, residual={};
  for(const [field,value] of Object.entries(g)) {
    if(!allFields.includes(field)) throw Error('Unknown requirement');
    (supported.includes(field)?bound:residual)[field]=value;
  }
  const bind=Object.keys(bound).length>0;
  const needsDetail=!!Object.keys(residual).length;
  for(let i=0;i<n;i++) {
    if(policy==='full') {
      const r=ask(i,'f');
      if(!r) return null;
      if(r.accepted && r.marks.length && decide(g,facts(r))) return i;
      continue;
    }
    if(policy==='inline' && residual.minimum!==undefined) {
      const packet=ask(i,'i',i===0?bound:undefined);
      if(packet===undefined) return null;
      if(Array.isArray(packet) && packet[0]===2 && packet[1]>=residual.minimum) return i;
      continue;
    }
    const result=bind?ask(i,'g',i===0?bound:undefined):ask(i,'s');
    if(result===undefined) return null;
    if(result!==2) continue;
    if(!needsDetail||policy==='blind') return i;
    if(policy==='cautious') return null;
    // Compare eager exact access on threshold requests with interval refinement.
    const exact=policy==='exact'||(policy==='hybrid'&&g.minimum!==undefined);
    const f=ask(i,exact?'x':'d');
    if(!f) return null;
    const answer=decide(residual,f);
    if(answer===true) return i;
    if(answer===null) {
      const strength=ask(i,'x');
      if(strength===undefined) return null;
      if(strength>=g.minimum) return i;
    }
  }
  return null;
}
