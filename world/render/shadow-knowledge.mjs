export const median=values=>{
  const a=values.slice().sort((x,y)=>x-y),m=a.length>>1
  return a.length%2?a[m]:(a[m-1]+a[m])/2
}
export function adapterType(info){
  if(info?.isFallbackAdapter||/swiftshader|llvmpipe|lavapipe|software|warp\b/i.test(
    [info?.vendor,info?.architecture,info?.description,info?.device].join(' ')))return 'software'
  if(info?.isFallbackAdapter===false&&(info.vendor||info.architecture||info.description))return 'hardware'
  return 'unverified'
}

// Compare transitions starting from identical cache states. Queue time
// includes encoding and completion. GPU time covers the shading or capture
// pass only, so it cannot price a host allocation or destruction by itself.
export function shadowVerdict(samples,action,control){
  const rows=samples.map(s=>[s[action]?.ms,s[control]?.ms])
  const uncertain={factor:1,reason:'insufficient evidence'}
  if(rows.length<6||rows.some(r=>r.some(x=>!Number.isFinite(x)||x<=0)))return uncertain
  const gains=rows.map(([a,b])=>1-a/b),gain=median(gains)
  const mad=median(gains.map(x=>Math.abs(x-gain)))
  const wins=gains.filter(x=>x>0).length
  const matching=gains.filter(x=>x*gain>0).length
  const delta=median(rows.map(([a,b])=>b-a))
  const summary={gain,mad,wins,delta}
  if(matching<Math.ceil(.8*rows.length)||Math.abs(gain)<Math.max(.05,2*mad)||
    Math.abs(delta)<.1||delta*gain<=0)return {...uncertain,...summary}
  return {...summary,factor:gain<0?0:1+Math.min(1,gain),reason:gain<0?'slower':'faster'}
}

// Store evidence locally, never in a world checkpoint. Bump the version
// when the shader, rehearsal trace or timing protocol becomes incompatible.
const key='mojulo.shadow-evidence.v1'
const modes=['full','512'],controls={build:'direct',retain:'release'}
const day=86400000
// The two named policies resolve to numeric grants inside the renderer.
export function maintenanceEnabled(gas,idleBytes){
  return (gas==='auto'||gas==='adaptive'||gas>0)&&idleBytes>=32*1048576
}
export function shadowContext(renderer,work){
  return {adapter:renderer.adapterInfo,timestampQueries:renderer.timed,work:work?.code??0,
    width:1200,height:620,faces:340,bytes:1572864}
}
export function shadowIdentity(c){
  const a=c.adapter
  return JSON.stringify([a.vendor,a.architecture,a.device,a.description,a.isFallbackAdapter,
    c.timestampQueries,c.work,c.width,c.height,c.faces,c.bytes])
}
function evaluate(entry,now){
  const {at,pairs}=entry??{}
  if(!Number.isSafeInteger(at)||at<0||at>now||!Array.isArray(pairs)||
    pairs.length<6||pairs.length>30||pairs.length%2||
    pairs.some(p=>!Array.isArray(p)||p.length!==3||p.some(n=>!Number.isFinite(n)||n<=0)))return null
  const rows=pairs.map(([a,b])=>({a:{ms:a},b:{ms:b}}))
  const verdict=shadowVerdict(rows,'a','b')
  if(verdict.factor===1)return null
  const forecasts=pairs.map(p=>p[2])
  const strong=Math.abs(verdict.gain)>=.15&&Math.abs(verdict.gain)>=4*verdict.mad
  const expires=at+(strong?30:7)*day
  if(now>=expires||entry.drift)return null
  const timing=[0,1].map(i=>{
    const ms=median(pairs.map(p=>p[i]))
    const mad=median(pairs.map(p=>Math.abs(p[i]-ms)))
    return {ms,tolerance:Math.max(.5,.35*ms,4*mad)}
  })
  return {...verdict,timing,at,expires,min:Math.min(...forecasts)*.75,max:Math.max(...forecasts)*1.25}
}
export function createShadowKnowledge({storage,now=Date.now}={}){
  let memory=[],durable=false
  try{if(storage===undefined)storage=globalThis.localStorage;durable=!!storage}catch{}
  function load(){
    if(durable)try{
      const raw=storage.getItem(key)
      const data=raw&&raw.length<=262144?JSON.parse(raw):null
      memory=Array.isArray(data)?data.filter(r=>typeof r?.id==='string'&&r.entries&&
        typeof r.entries==='object'&&!Array.isArray(r.entries)).slice(-12):[]
    }catch(e){
      if(e instanceof SyntaxError)memory=[]
      else durable=false
    }
    return memory
  }
  function write(next){
    memory=next.slice(-12)
    if(durable)try{
      if(!memory.length)storage.removeItem(key)
      else storage.setItem(key,JSON.stringify(memory))
    }catch{durable=false}
  }
  function inspect(c){
    const eligible=adapterType(c.adapter)==='hardware'
    const entries=eligible?load().find(r=>r.id===shadowIdentity(c))?.entries??{}:{}
    const rules={},due=[],expired=[],drift=[],current=[],stamp=now()
    for(const mode of modes){
      const rule={}
      for(const action of Object.keys(controls)){
        const name=mode+'.'+action
        const value=evaluate(entries[name],stamp)
        if(value){current.push(name);rule[action]=value}
        else{
          const entry=entries[name]
          if(entry?.drift===true)drift.push(name)
          else if(entry?.at<=stamp&&evaluate(entry,entry.at))expired.push(name)
          due.push(name)
          rule[action]={factor:1,reason:'unmeasured'}
        }
      }
      if(rule.build.expires||rule.retain.expires)rules[mode]=rule
    }
    const {adapter,work,width,height,faces,bytes,timestampQueries}=c
    return {eligible,durable,due,drift,expired,current,profile:current.length?
      {adapter,work,width,height,faces,bytes,timestampQueries,rules,persistent:true}:null}
  }
  function update(report){
    const before=inspect(report)
    if(!before.eligible||!report.valid)return before
    const id=shadowIdentity(report),entries={...memory.find(r=>r.id===id)?.entries}
    const at=now()
    let changed=false
    for(const name of before.due){
      const [mode,action]=name.split('.'),control=controls[action]
      const rows=report.samples[mode]
      if(!Array.isArray(rows)||rows.length!==report.pairs||
        rows.some(r=>!r?.valid||r.mismatch!==0||!r[action]||!r[control]))continue
      const entry={at,pairs:rows.map(r=>[r[action].ms,r[control].ms,r[action].forecast])}
      if(!evaluate(entry,at))continue
      entries[name]=entry
      changed=true
    }
    if(changed)write([...memory.filter(r=>r.id!==id),{id,entries}])
    return inspect(report)
  }
  function forget(c,name){
    // A quota failure can block writes while still allowing removal.
    if(!c){
      memory=[]
      try{storage?.removeItem(key);durable=!!storage}catch{durable=false}
    }
    else{
      const id=shadowIdentity(c),rows=load()
      if(name){
        for(const r of rows)if(r.id===id)delete r.entries[name]
        write(rows)
      }else write(rows.filter(r=>r.id!==id))
    }
    return durable
  }
  function flag(c,name,at){
    const rows=load(),entry=rows.find(r=>r.id===shadowIdentity(c))?.entries[name]
    if(!entry||entry.at!==at||!evaluate(entry,now()))return false
    entry.drift=true
    write(rows)
    return true
  }
  return {inspect,update,forget,flag}
}

// A single observed arm can discredit a prediction, never elect a winner.
export function shadowDrift(){
  const windows=new Map()
  return function observe(name,baseline,elapsed){
    if(!baseline||!Number.isFinite(elapsed)||elapsed<=0)return false
    const {ms,tolerance}=baseline
    const diff=elapsed-ms
    const a=windows.get(name)??[]
    a.push(Math.abs(diff)>tolerance?Math.sign(diff):0)
    if(a.length>6)a.shift()
    windows.set(name,a)
    return a.length===6&&[1,-1].some(d=>a.filter(v=>v===d).length>=5)
  }
}
