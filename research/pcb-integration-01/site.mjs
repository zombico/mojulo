// Static topology. Point and path heights are local, authored elevations.
export function validate(s) {
  const need=(ok,msg)=>{if(!ok) throw Error(msg)}
  const exact=(o,keys)=>o && typeof o==='object' &&
    Object.keys(o).sort().join(' ')==keys.split(' ').sort().join(' ')
  const level=x=>Number.isFinite(x) && x>=-10 && x<=100
  const label=(x,n)=>typeof x==='string' && x.trim() && x.length<=n && !/[\x00-\x1f]/.test(x)
  need(exact(s,'name story tide points paths trip') && label(s.name,48) && label(s.story,220) && level(s.tide),'Check name, story, tide and site keys')
  need(Array.isArray(s.points)&&s.points.length>=2&&s.points.length<=20,'2..20 points')
  const names=new Set(), cells=new Set()
  for(const p of s.points){
    need(exact(p,'id label x y z') && /^[a-z][a-z0-9_-]{0,19}$/.test(p.id) && typeof p.id==='string' && label(p.label,30),'Invalid point id or label')
    need(Number.isInteger(p.x)&&p.x>=0&&p.x<=12&&Number.isInteger(p.y)&&p.y>=0&&p.y<=8&&level(p.z),'Outside grid or height range')
    const cell=p.x+','+p.y
    need(!names.has(p.id)&&!cells.has(cell),'Repeated id or cell')
    cells.add(cell); names.add(p.id)
  }
  const pair=xs=>Array.isArray(xs)&&xs.length===2&&xs[0]!==xs[1]&&xs.every(x=>names.has(x))
  need(pair(s.trip),'Bad trip endpoints')
  need(Array.isArray(s.paths)&&s.paths.length>=1&&s.paths.length<=50,'1..50 paths')
  const seen=new Set()
  for(const e of s.paths){
    need(Array.isArray(e)&&e.length===3&&pair(e.slice(0,2))&&level(e[2]),'Bad path')
    const k=e.slice(0,2).sort().join(':')
    need(!seen.has(k),'Duplicate path '+k);seen.add(k)
  }
  return {ok:true}
}

export function evaluateSite(s){
  validate(s)
  const facts={tide:s.tide,trip:JSON.stringify(s.trip)}, rules={}
  for(const p of s.points){
    facts['z:'+p.id]=p.z
    rules['dry:'+p.id]=read=>read('z:'+p.id)>read('tide')
  }
  s.paths.forEach(([a,b,h],i)=>{
    facts['level:'+i]=h
    rules['climb:'+i]=read=>Math.abs(read('z:'+a)-read('z:'+b))

    rules['open:'+i]=read=>read('dry:'+a)&&read('dry:'+b)&&read('level:'+i)>read('tide')
  })
  rules.route=read=>{
    const [a,b]=JSON.parse(read('trip')), queue=[[a]],seen=new Set([a])
    for(const path of queue){
      const u=path.at(-1)
      if(u===b)return JSON.stringify(path)
      s.paths.forEach(([x,y],i)=>{
        const v=u===x?y:u===y?x:null
        if(v&&!seen.has(v)&&read('open:'+i)){
          seen.add(v);queue.push([...path,v])
        }
      })
    }
    return '[]'
  }
  return {rules,facts}
}
