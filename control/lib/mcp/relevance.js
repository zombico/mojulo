// Select a reading from the caller's public contracts. This is a lexical
// match, not a probability, a capability grant or a reason to dispatch.
const skip = new Set(('a an and are as at be can could did do does for from give have how i in into is it keep make me my of on only or our please report should show so tell that the their them then these they this to use want we what when where which will with would you your create build get new change check same two both first second using').split(' '));
function terms(text=''){
  const words=String(text).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z][a-z0-9]+/g)??[];
  return new Set(words.filter(w=>!skip.has(w)&&w.length>2).map(w=>w.replace(/([^s])s$/,'$1')));
}
const intersect=(a,b)=>[...a].filter(k=>b.has(k));

// Resolve only explicit handoffs on the current public face. A nested field
// can have a separate guide whose reader must also be visible.
export function handoffFor(item, field, entries) {
  const [root,...tail]=field.split('.');
  const fields=item?.face.inputSchema.properties??{};
  const notes=item?.extra?.handoffs??{};
  if(!Object.hasOwn(fields,root)||!Object.hasOwn(notes,field))return null;
  let schema=item.extra.fields?.[root]??fields[root];
  for(const key of tail){
    if(!Object.hasOwn(schema?.properties??{},key))return null;
    schema=schema.properties[key];
  }
  if(!schema||(schema.guide&&!entries.has(schema.guide.tool)))return null;
  return {field,note:notes[field],schema};
}

export function rankReadings(intent,visible,cards,topics={}){
  const query=terms(intent);
  const entries=new Map(visible.map(item=>[item.face.name,item]));
  const candidates=[];
  function add(item,field,card,sources){
    const score=new Map();
    for(const [weight,str] of sources){
      for(const word of intersect(terms(str),query))score.set(word,Math.max(weight,score.get(word)??0));
    }
    if(score.size)candidates.push({item,field,card,score});
  }
  for(const item of visible){
    const {face,extra}=item;
    const fields=face.inputSchema.properties??{};
    add(item,null,null,[[6,face.name],[4,face.title],[2,face.description],[1,Object.keys(fields).join(' ')]]);
    for(const field of Object.keys(extra?.handoffs??{})){
      const handoff=handoffFor(item,field,entries);
      if(!handoff)continue;
      const {schema,note}=handoff;
      const inputs=Object.entries(schema.properties??{}).map(([k,s])=>[k,...(s.enum??[])].join(' '));
      const labels=Object.entries(topics).filter(([, [name,path]])=>name===face.name&&path===field)
        .map(([id])=>id.split('.').at(-1));
      add(item,handoff,null,[[9,labels.join(' ')],[8,field],[6,schema.guide?.args?.id],[5,inputs.join(' ')],
        [3,schema.description],[3,Object.values(note).filter(n=>typeof n==='string').join(' ')]]);
    }
  }
  // Captions and later story details are weak evidence of the requested
  // discipline. Only match example phrases against the opening sentence.
  // Names and published contracts still match throughout the brief.
  const opening=terms(intent.split(/[.!?;]/,1)[0]);
  for(const card of cards){
    const item=entries.get(card.entry);
    if(!item)continue;
    const examples=intersect(terms(card.when),opening).join(' ');
    add(item,null,card,[[6,card.id],[5,card.name],[5,examples],[3,card.summary]]);
  }
  const owners=new Map();
  for(const c of candidates)for(const w of c.score.keys()){
    if(!owners.has(w))owners.set(w,new Set());
    owners.get(w).add(c.item.face.name);
  }
  const best=new Map();
  for(const c of candidates){
    const name=c.item.face.name;
    c.value=[...c.score].reduce((sum,[word,weight])=>sum+weight/Math.sqrt(owners.get(word).size),0);
    if(c.value>(best.get(name)?.value??0))best.set(name,c);
  }
  return [...best.values()].filter(c=>c.value>=3&&(c.score.size>=2||Math.max(...c.score.values())>=5))
    .sort((a,b)=>b.value-a.value||a.item.face.name.localeCompare(b.item.face.name));
}

const recovery=tool=>({tool:'forward_context',args:{manual:{tool}}});
const body=({item:{face,pack},field,card,score})=>({
  tool:face.name,pack,matched:[...score.keys()].slice(0,6),
  ...(field?{field:field.field}:card?{card:card.id}:{}),
  more:recovery(face.name)
});

export async function readingFor(intent,visible,cards,topics,explain){
  if(typeof intent!=='string'||!intent.trim()||intent.length>2000)
    throw Error('Supply one English brief of 1–2000 characters.');
  const deferred={basis:'No operation run. Clarify the intended result or use a manual search.',more:{tool:'forward_context',args:{manual:{}}}};
  // Vetoes stay on a read-only path. Exclude subordinate negative
  // clauses from matching while preserving the user's positive request.
  if(/\b(?:no|not|avoid|never|except|instead of|read.only|inspect only|report only|\w+n['’]t)\b/i.test(intent))return deferred;
  const positive=intent.replace(/\bwithout\b[^.!?;]*/ig,'');
  const [first,second]=rankReadings(positive,visible,cards,topics);
  if(!first)return deferred;
  if(second&&second.value>=first.value*.85)return {...deferred,choices:[first,second].map(body)};
  const {item:{face},field,card}=first;
  const base={...body(first),basis:'Matched public guidance only. No operation run. Preserve the user’s constraints.'};
  if(field){
    const {schema,note}=field;
    const available=Object.entries(topics).filter(([, [tool,path]])=>tool===face.name&&path===field.field);
    const words=terms(positive);
    const matches=available.filter(([id])=>intersect(terms(id.split('.').at(-1)),words).length);
    if(matches.length===1)return {...await explain(matches[0][0]),matched:base.matched};
    return {...base,meaning:schema.description,keep:note.preserve,check:note.outcome,
      change:note.changes,limits:note.limits,full:schema.guide,
      ...(available.length?{topics:available.map(([topic])=>({tool:'forward_context',args:{dependencies:{topic}}}))}:{})};
  }
  return {...base,requires:face.inputSchema.required??[],purpose:face.description?.length>650?face.description.slice(0,649)+'…':face.description,
    ...(card?{reading:card.summary}:{}),check:face.outputSchema?Object.keys(face.outputSchema.properties??{}):
      'No declared output fields. Check the actual result before reporting success.'};
}
