// Which observable fields make two histories interchangeable? Each pair
// with different consequences needs at least one distinguishing field.
// Enumerate subsets by cardinality. No ties are claimed to be unique.
export function discern(cells,which){
  const names=Object.keys(cells[0][0].facts)
  if(names.length>12)throw Error('Field search ceiling')
  const candidates=Array.from({length:1<<names.length},(_,mask)=>({
    mask,keys:names.filter((_,i)=>mask&(1<<i))
  })).sort((a,b)=>a.keys.length-b.keys.length)
  const choose=rules=>candidates.find(s=>[...rules].every(mask=>mask&s.mask)).keys
  const all=new Set(),local={},pairs=[]
  for(const rows of cells){
    const must=new Set()
    for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
      const a=rows[i],b=rows[j]
      if(which(a)===which(b))continue
      let bits=0
      names.forEach((key,k)=>{if(a.facts[key]!==b.facts[key])bits|=1<<k})
      if(!bits)throw Error('Supplied fields conceal a different outcome')
      if(!must.size)pairs.push([a,b])
      must.add(bits)
      all.add(bits)
    }
    const key=choose(must).join('+')||'none'
    local[key]=(local[key]||0)+1
  }
  const shortest=pairs.sort(([a],[b])=>a.path.length-b.path.length)[0]
  return {fields:choose(all),byCell:local,
    example:shortest?.map(({xy,path,facts,moves})=>({xy,path,facts,moves}))??null}
}
