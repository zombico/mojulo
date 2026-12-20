const size=x=>Buffer.byteLength(JSON.stringify(x));
const equal=(a,b)=>Array.isArray(b)&&b[0]==='>='?
  Number.isFinite(a)&&a>=b[1]:JSON.stringify(a)===JSON.stringify(b);

export function check(row,base,guards,lazy=false) {
  if(!Object.entries(base).every(([k,v])=>equal(row[k],v))) return {ok:false,reads:0};
  let ok=true,reads=0;
  for(const [k,v] of guards) {
    reads++;
    if(!equal(row[k],v)) {
      ok=false;
      if(lazy) break;
    }
  }
  return {ok,reads};
}

export function evaluate(tasks,keys,stress=false,lazy=false) {
  let choices=0,wrong=0,miss=0,fp=0,fn=0,rows=0,reads=0,bytes=0;
  for(const t of tasks) {
    const options=stress?t.candidates.concat(t.stress):t.candidates;
    const rules=Object.entries(t.guards).filter(([k])=>keys.includes(k));
    const outcomes=options.map(r=>check(r,t.base,rules,lazy));
    const truth=options.map(t.judge);
    rows+=options.length;
    reads+=outcomes.reduce((n,r)=>n+r.reads,0);
    // Cache each reached rule across previews of this one resolved task.
    const needed=lazy?Math.max(...outcomes.map(r=>r.reads)):rules.length;
    bytes+=needed?size(rules.slice(0,needed)):0;
    for(const [i,r] of outcomes.entries()) {
      if(r.ok&&!truth[i]) fp++;
      if(!r.ok&&truth[i]) fn++;
      // Rotate the first candidate through every position, including mutants.
      const j=outcomes.findIndex((_,offset)=>outcomes[(i+offset)%options.length].ok);
      choices++;
      if(j<0) { if(truth.includes(true)) miss++; }
      else if(!truth[(i+j)%options.length]) wrong++;
    }
  }
  return {rows,fp,fn,choices,wrong,miss,reads,bytes};
}

export function sweep(tasks,stress=false) {
  const keys=[...new Set(tasks.flatMap(t=>Object.keys(t.guards)))];
  const score=(ks,lazy=false)=>evaluate(tasks,ks,stress,lazy);
  const subsets=Array.from({length:2**keys.length},(_,i)=>{
    const keep=keys.filter((_,j)=>i&(1<<j));
    return {keep,...score(keep)};
  });
  const safe=subsets.filter(r=>!r.fp&&!r.fn).sort((a,b)=>a.keep.length-b.keep.length);
  return {base:score([]),full:score(keys),conditional:score(keys,true),
    minimum:safe.filter(r=>r.keep.length===safe[0].keep.length).map(r=>r.keep),
    omissions:Object.fromEntries(keys.map(k=>[k,score(keys.filter(x=>x!==k)).fp])),subsets};
}
