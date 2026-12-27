import {extension} from './humanji.mjs'
// A live lot is indivisible. Splitting reactivates its exact two parents.
// Events carry references only. Recompute all inherited properties on replay.
const own=Object.hasOwn
function check(ok){if(!ok)throw Error('Invalid inventory or production history')}
export function validateInventory(c){
  const v=c.inventory
  check(c.materials&&v&&typeof v==='object'&&!Array.isArray(v))
  let count=0
  for(const [name,b] of Object.entries(v)){
    check(own(c.materials,name)&&b&&Object.keys(b).length===2&&Number.isInteger(b.quantity)&&b.quantity>0&&
      (b.owner===null||typeof b.owner==='string'&&own(c.households,b.owner)))
    count+=b.quantity
  }
  check(count<=32)
}

function combine(a,b,turn,who){
  const pair=[a,b].sort((x,y)=>x.name<y.name?-1:x.name>y.name?1:0)
  return {id:'P'+turn,name:'('+pair.map(x=>x.name).join(' + ')+')',maker:who,owner:null,at:a.at,
    ...(a.kg?{kg:a.kg+b.kg,carrier:who,point:null}:{}),parents:[a.id,b.id],generation:1+Math.max(a.generation,b.generation),mass:a.mass+b.mass,
    strength:a.strength+b.strength,relieves:a.relieves,cost:a.cost}
}
function fits(a,b){
  return a.id!==b.id&&a.cost===b.cost&&a.relieves===b.relieves
}
const key=(who,name)=>who+':'+name
export function replay(c,history,tick,memory=[]){
  const lots=new Map(),live=new Set(),skills=new Map(),stock={},strain={},links=new Map()
  function add(lot){lots.set(lot.id,lot);live.add(lot.id)}
  for(const [who,h] of Object.entries(c.households)){
    stock[who]=h.start
    strain[who]=Array(h.capacity-h.start).fill('Fatigue')
  }
  for(const [name,b] of Object.entries(c.inventory)){
    const m=c.materials[name]
    for(let i=1;i<=b.quantity;i++)add({id:name+'#'+i,name,maker:null,owner:b.owner,at:c.at,
      ...(c.freight?{kg:c.freight[name].kg,point:c.freight[name].points[i-1],carrier:null}:{}),parents:[],generation:0,mass:1,strength:m.strength??10,relieves:m.relieves,cost:m.cost})
  }
  let previous=0,braced
  for(const e of history){
    check(e&&Object.keys(e).length===5+Number(own(e,'site'))&&Number.isInteger(e.turn)&&e.turn>previous&&e.turn<=tick&&
      !memory.some(m=>m.turn===e.turn)&&typeof e.who==='string'&&own(stock,e.who)&&typeof e.to==='string'&&
      own(stock,e.to)&&typeof e.trade==='string')
    const {turn,who,to,trade,units}=e
    previous=turn
    const [op,x,y,...extra]=trade.split(' ')
    if(own(e,'site')){
      const t=e.site
      check(t&&Object.keys(t).length===4+Number(op==='collect')+3*Number(!!t.team)&&Number.isInteger(t.block)&&t.block>0&&t.block<=256&&
        Array.isArray(t.feet)&&t.feet.length===3&&t.feet.every(Number.isFinite)&&
        typeof t.digest==='string'&&/^sha256:[a-f0-9]{64}$/.test(t.digest)&&typeof t.witness==='boolean'&&
        to===who&&units===0&&stock[who]>0&&(t.team?['prepare','brace','install']:['approach','install','collect','drop']).includes(op))
      if(t.team){
        const team=t.team,a=lots.get(x),b=lots.get(y)
        const loose=item=>item&&live.has(item.id)&&!item.owner&&!item.carrier&&item.point
        const body=v=>v&&[1,2].includes(v.hands)&&Number.isFinite(v.scale)&&v.scale>=.85&&v.scale<=1.15
        const limit=v=>Math.round(25*v.hands*v.scale**2)
        const reaches=(feet,fit,point)=>Math.hypot(...point.map((v,i)=>v-feet[i]+(i===2 ? .08-.32*fit.scale:0)))<=extension(fit.scale)
        check(c.freight&&loose(a)&&body(team.lead)&&body(team.mate)&&
          [team.start,team.partner,team.end].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))&&
          reaches(team.start,team.lead,a.point)&&reaches(team.partner,team.mate,a.point)&&
          ![...live].some(id=>[who,team.other].includes(lots.get(id).carrier)))
        check(team.point?.length===3&&a.point.every((v,i)=>v===team.point[i]))
        const first=limit(team.lead),second=limit(team.mate),mass=a.kg+(op==='prepare'?(b?.kg??0):0)
        check(mass===team.mass&&mass<=first+second)
        if(op==='prepare'){
          check(trade==='prepare '+x+' '+y&&loose(b)&&fits(a,b)&&!a.generation&&!b.generation&&
            reaches(team.start,team.lead,b.point)&&stock[who]>1&&!t.witness)
          const lot=combine(a,b,turn,who)
          lot.carrier=null
          lot.point=a.point.slice()
          live.delete(x);live.delete(y);add(lot)
          stock[who]--
          strain[who].push(a.cost)
        }else{
          check(a.generation&&trade===op+' '+x)
          if(op==='brace'){
            check(!t.witness)
            braced=e
          }else{
            check(op==='install'&&braced?.turn===turn-1&&braced.who===who&&braced.trade==='brace '+x&&
              braced.site.digest===t.digest&&braced.site.block===t.block&&
              JSON.stringify(braced.site.team)===JSON.stringify(team))
            live.delete(x)
          }
        }
        continue
      }
      if(op==='collect'||op==='drop'){
        const item=lots.get(x)
        check(c.freight&&trade===op+' '+x&&live.has(x)&&!t.witness&&(!item.owner||item.owner===who))
        if(op==='collect'){
          const held=[...live].map(id=>lots.get(id)).filter(a=>a.carrier===who)
          const fit=t.fit
          check(!item.carrier&&fit&&Object.keys(fit).length===2&&[1,2].includes(fit.hands)&&
            Number.isFinite(fit.scale)&&fit.scale>=.85&&fit.scale<=1.15&&held.length<fit.hands&&
            held.reduce((kg,a)=>kg+a.kg,item.kg)<=Math.round(25*fit.scale**2*fit.hands)&&
            Math.hypot(...item.point.map((v,i)=>v-t.feet[i]+(i===2 ? .08-.32*fit.scale:0)))<=extension(fit.scale))
          item.carrier=who;item.point=null
        }else{
          check(item.carrier===who)
          item.carrier=null;item.point=t.feet.slice()
        }
        continue
      }
      if(op==='approach')check(trade==='approach'&&!t.witness)
      else{
        const item=lots.get(x)
        check(trade==='install '+x&&live.has(x)&&item.generation>0&&!item.owner&&(!c.freight||item.carrier===who))
        live.delete(x)
      }
      continue
    }
    const a=lots.get(x),b=lots.get(y)
    check(!extra.length&&live.has(x)&&(!a.owner||a.owner===(op==='teach'?to:who)))
    if(c.freight)check(a.carrier===who&&op==='shape'&&b?.carrier===who)
    if(op==='shape'){
      check(to===who&&units===0&&stock[who]>0&&live.has(y)&&fits(a,b)&&(!b.owner||b.owner===who))
      const lot=combine(a,b,turn,who)
      live.delete(x);live.delete(y);add(lot)
      stock[who]--
      strain[who].push(a.cost)
      continue
    }
    if(op==='split'){
      check(!y&&trade==='split '+x&&a.generation&&units===0&&to===who)
      live.delete(x)
      for(const id of a.parents)live.add(id)
      continue
    }
    if(op==='teach'){
      check(live.has(y)&&fits(a,b)&&who!==to&&units===0&&stock[to]>0&&
        (!b.owner||b.owner===to))
      const name=combine(a,b,turn,who).name
      check(skills.get(key(who,name))?.uses&&!skills.has(key(to,name)))
      skills.set(key(to,name),{who:to,trade:name,turn,from:who,uses:0})
      continue
    }
    check(who!==to&&stock[who]>0&&strain[to][0]===a.relieves)
    if(op==='make'){
      check(live.has(y)&&(!b.owner||b.owner===who)&&fits(a,b)&&units===0)
      const lot=combine(a,b,turn,who)
      const k=key(who,lot.name)
      check(skills.has(k)||![...skills.values()].some(m=>m.trade===lot.name))
      if(!skills.has(k))skills.set(k,{who,trade:lot.name,turn,from:null,uses:0})
      skills.get(k).uses++
      live.delete(x);live.delete(y);add(lot)
    }else{
      check(op==='serve'&&trade==='serve '+x&&units>0&&units===Math.min(Math.floor(a.strength/10),
        strain[to].filter(v=>v===a.relieves).length))
      live.delete(x)
      stock[to]+=units
      for(let i=0;i<units;i++)strain[to].splice(strain[to].indexOf(a.relieves),1)
      const k=who+':'+to+':'+a.name
      const link=links.get(k)??{who,to,trade:a.name,since:turn,deliveries:0,units:0}
      link.deliveries++;link.units+=units;links.set(k,link)
    }
    stock[who]--
    strain[who].push(a.cost)
  }
  return {stock,strain,lots,live,techniques:[...skills.values()],relationships:[...links.values()]}
}

export function production(s,h){
  const d=s.definition,c=d.cosmos
  const {stock,strain,lots,live,techniques,relationships}=replay(c,s.work,s.tick,s.memory)
  const inventory=[...live].map(id=>lots.get(id)),surface=[],splits=[],teaching=[]
  const present=new Set([h.resident,...h.nearby])
  const reserves=Object.entries(c.households).map(([who,b])=>({who,resource:strain[who][0]??'Rested',stock:stock[who],capacity:b.capacity}))
  for(const who of Object.keys(stock)){
    const actor=h.embodiment?.actors[who]
    const skills=actor?.skills??(who===h.resident?h.skills:d.inhabitants[who].has)
    if(s.at!==c.at||!present.has(who)||h.time?.dormant.includes(h.resident)||
       actor?.controls.some(r=>r.op==='work'&&r.blocked))continue
    if(c.freight)continue // Physical stocks require a local handling action.
    const local=inventory.filter(a=>(!a.owner||a.owner===who)&&(a.generation||skills.includes(a.name)))
    if(who===h.resident)for(const a of local)if(a.generation)splits.push(a.id)
    if(!stock[who])continue
    for(const to of Object.keys(stock)){
      if(to===who||!present.has(to)||!strain[to].length)continue
      const symptom=strain[to][0],gap=strain[to].filter(x=>x===symptom).length
      const needs=h.time?['awake:'+who,'awake:'+to]:[]
      function offer(trade,units,value){
        surface.push({who,to,trade,units,value,needs,blocked:null})
      }
      for(const [i,a] of local.entries()){
        if(a.relieves!==symptom)continue
        const units=Math.min(gap,Math.floor(a.strength/10))
        if(units)offer('serve '+a.id,units,units*10+1)
        if(s.tick>=23)continue
        for(const b of local.slice(i+1)){
          if(!fits(a,b))continue
          const potential=Math.min(gap,(a.strength+b.strength)/10)
          if(potential<=Math.floor(a.strength/10)+Math.floor(b.strength/10))continue
          const method=combine(a,b,s.tick+1,who).name
          const trained=techniques.find(m=>m.trade===method&&m.who===who)
          if(!trained&&techniques.some(m=>m.trade===method)){
            const teacher=techniques.find(m=>m.trade===method&&m.uses&&present.has(m.who)&&
              !h.embodiment?.actors[m.who]?.controls.some(r=>r.op==='teach'&&r.blocked))
            if(teacher&&s.tick<22&&!actor?.controls.some(r=>r.op==='learn'&&r.blocked)&&
                !teaching.some(e=>e.to===who&&e.method===method))
              teaching.push({op:'instruct',who:teacher.who,to:who,method,units:0,
                trade:'teach '+a.id+' '+b.id,value:potential*10+1})
            continue
          }
          offer('make '+a.id+' '+b.id,0,potential*10+(trained?.uses===0?2:0))
        }
      }
    }
  }
  return {stock,strain,reserves,inventory,objects:[...lots.values()],techniques,relationships,
    history:s.work,surface,splits,teaching}
}
