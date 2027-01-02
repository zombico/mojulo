// A controlled player of the exported events. The UI supplies a scene-end only after a scene began.
export function desk(f,B,K,questView){
 const {guard,flag,light,scene,identities,store}=f
 const make=(events,entities=[])=>B.createBusState(events,entities)
 function send(s,type,fields={}){
  const start=s.log.length
  B.processEvents(s,[{type,...fields}])
  for(let j=0;j<16;j++){
   const w=B.watchEvents(s)
   if(!w.length){
    if(s.metrics.dropped)throw Error('Dropped event')
    return s.log.slice(start).map(e=>e.type)
   }
   B.processEvents(s,w)
  }
  throw Error('Watch cascade did not settle')
 }
 function write(state,events){
  const r=K.applyEvents(store,state,events)
  if(!r.ok)throw Error(r.errors.join(' '))
  return r.state
 }
 function read(state){
  const save=K.makeSave(state,[]),r=K.parseSave(save)
  if(!r.ok)throw Error('Cannot reopen')
  return r.save.storeState
 }
 function carried(events,state){
  const s=make(events)
  if(state.story.flags[flag])send(s,'flag-carried:'+flag)
  if(state.bag.items['storm-shard'])send(s,'has-carried:storm-shard')
  return s
 }
 function village(state){
  const v=carried(f.port,state)
  const offered=send(v,'folk-say:'+f.merchant[0].beats[0].who)
  const lines=f.merchant.filter(l=>offered.includes('scene:'+l.id)&&l.if.every(c=>c.op==='eq'?v.vars[c.var]===c.n:v.vars[c.var]!==c.n))
  if(lines.length!==1)throw Error('Ambiguous Carys line')
  return {guard:!!v.vars[guard],text:lines[0].beats[0].text,index:f.merchant.indexOf(lines[0])}
 }
 function ruins(branch='ruins'){
  const bus=make(f[branch]),q=f[branch].quests
  let state=K.createStore(store),speaking=false,joined=false
  const down=new Set()
  const see=()=>({captain:down.has(0),first:down.has(1),second:down.has(2),speaking,
    companion:joined,ward:!!bus.vars[guard],quest:questView(q,bus.vars).find(x=>x.id==='free-ramba').state==='done'})
  function step(k){
   const i='CAB'.indexOf(k)
   if(i>=0){
    const fired=send(bus,'down',{entity:identities[i]})
    if(fired.includes('scene:'+scene.id))speaking=true
    if(fired.includes('cue:won-'+identities[i]))down.add(i)
   }else if(k==='E'&&speaking){
    const fired=send(bus,'scene-end:'+scene.id)
    if(fired.includes('flag:'+flag)){
     joined=fired.includes('cue:light-'+light.who+'-joins')
     state=write(state,[f.storyWrite])
    }
    speaking=false
   }else if(k==='X')send(bus,'down',{entity:'foe-grunt-1'})
   return see()
  }
  return {step,see,bus,reopen:()=>read(state),talk:()=>village(read(state))}
 }
 function cave(state=K.createStore(store)){
  const pk=f.cave.sources.find(x=>x.zone.startsWith('pk_')).zone
  const s=make(f.cave,[{id:pk,on:true}]),bag='held:bag:healing-draught'
  s.vars[bag]=state.bag.items['healing draught']||0
  let shard=false,dead=false
  const see=()=>({hp:s.vars.hp,doses:s.vars[bag],niche:!!s.byId[pk].on,shard,dead})
  function step(k){
   if(dead||shard)return see()
   const events=k==='H'||k==='B'?send(s,'hit:hero',{by:k==='B'?'foe-boss-1':'foe-grunt-1'}):
    k==='P'?send(s,'enter',{zone:pk}):k==='D'?send(s,'quick-item'):
    send(s,'down',{entity:k==='K'?'foe-boss-1':'foe-grunt-1'})
   if(events.includes('pickup:healing draught'))state=write(state,[{type:'grant',slice:'bag',item:'healing draught',count:1}])
   if(events.includes('used:healing-draught'))state=write(state,[{type:'consume',slice:'bag',item:'healing draught',count:1}])
   if(events.includes('all:defeated')){state=write(state,f.wins);shard=!!state.bag.items['storm-shard']}
   dead=events.includes('dead')
   return see()
  }
  return {see,step,reopen:()=>read(state),talk:()=>village(read(state)),bus:s}
 }
 return {ruins,cave,read,write,village,carried,make,send}
}

// Translate local action semantics into Prime's simultaneous expressions, independent of any recorded results.
export function rules(f,branch){
 const rescue=branch!=='cave',actions=rescue?'CABEX':'HBPDGK'
 const is=k=>['and',['>=','action',actions.indexOf(k)],['<=','action',actions.indexOf(k)]]
 const or=(a,b)=>['or',a,b],and=(a,b)=>['and',a,b],iff=(...a)=>['if',...a],not=x=>['not',x]
 const play=(initial,next,win=false,lose=false)=>({rules:{actions,initial,next,see:Object.keys(initial),win,lose},locations:{[branch]:{}},
   trials:(rescue?['CE','CABE','CCXE','ECBAE']:['BBBBB','BBDBBBK','DPDPGKK']).map(keys=>({at:branch,keys}))})
 if(rescue){
  const captain=or('captain',is('C')),first=or('first',is('A')),second=or('second',is('B'))
  const ready=branch==='early'?captain:and(captain,and(first,second))
  const freed=or('companion',and('speaking',is('E')))
  return play({captain:false,first:false,second:false,speaking:false,companion:false,ward:false,quest:false},
    {captain,first,second,speaking:and(ready,not(freed)),companion:freed,ward:freed,quest:freed})
 }
 const effects=f.cave.reactions.filter(r=>r.var==='hp')
 const damage=effects.find(r=>!r.match&&r.on==='hit:hero').by,extra=effects.find(r=>r.match).by,heal=effects.find(r=>r.on.startsWith('used:'))
 const use=and(is('D'),['>=','doses',1]),take=and(is('P'),'niche')
 const hp=['max',0,['min',heal.max,['+','hp',iff(use,heal.by,iff(is('B'),damage+extra,iff(is('H'),damage,0)))]]]
 return play({hp:f.cave.vars.hp,doses:f.store.slices.find(x=>x.name==='bag').init.items['healing draught'],niche:true,shard:false,dead:false},
  {hp,doses:['+','doses',iff(use,-1,iff(take,1,0))],niche:and('niche',not(take)),shard:is('K'),dead:['<=',hp,0]},'shard','dead')
}
