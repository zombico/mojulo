import {createOccupations,createStreets,walkRoute,createShiftBus,assessPhoto,deskAction} from '../../../../../control/lib/city/index.mjs'

// A second host. Only the physical island and the player's feet are shared.
export function island(){
  const cells=['..h...','.rrrrI','hrL.rh','.rrrr.','Mrh.rH','.rrrP.'].join('')
  const grid=createStreets({columns:6,rows:6,gate:33,road:'r',empty:'.'})
  const survey=grid.scan(cells)
  if(!survey.connected)throw Error('Unserved frontage')
  const at=i=>({x:i%6,y:Math.floor(i/6)})
  const address=k=>survey.access[cells.indexOf(k)]
  const road=i=>cells[i]==='r'
  function path(i,j){
    if(!road(i)||!road(j))return null
    const way=walkRoute(grid.cell(i),grid.cell(j),{goal:.1,diagonal:false,
      open:(x,z)=>x>=0&&x<6&&z<=0&&z>-6&&road(Math.round(x)-6*Math.round(z))})
    return way?.map(p=>p.x-6*p.z)??null
  }
  const point=i=>{const {x,z}=grid.cell(i);return [x,z,0]}
  const tower=cells.indexOf('L'),office=address('P'),perches=grid.sides(tower).filter(road)
  const stops=['M','L','I'].map(address)
  const names=['Fish market','East light','Harbour inn']
  const shift={kind:'shift',id:'night-run',mode:'route',vehicle:'satchel',cabs:['bag'],depot:point(office),
    stops:stops.map(i=>({at:point(i),radius:.25})),hold:.4,repeat:false,reward:[{item:'coin',n:30}]}
  return Object.freeze({cells,at,road,address,path,tower,office,perches:Object.freeze(perches),stops:Object.freeze(stops),names:Object.freeze(names),shift})
}

export function routePost(town,engine){
 const {bus,v,rules,send}=createShiftBus(structuredClone(town.shift),{player:'hero',i:0,resolve(){}},engine)
 send('mounted',{mount:'bag',rider:'hero'})
 const api={
   get count(){return v['n-night-run']},
   get pay(){return v['held:bag:coin']},
   get goal(){return town.stops[api.count]??null},
   get done(){return api.count===3},
   act(at){
     if(api.done||at!==api.goal)return false
     const n=api.count,zone='shift-night-run-'+(n+1)
     send('enter',{zone});send('shift:hold:night-run')
     for(let i=0;i<4;i++)rules.processEvents(bus,rules.tickTimers(bus,.1))
     send('shift:let:night-run');send('exit',{zone})
     return api.count===n+1
   },
   capture(){return {delivered:api.count}},
   restore(s){
     if(!Number.isInteger(s?.delivered)||s.delivered<0||s.delivered>3)throw Error('Bad post record')
     for(let i=0;i<s.delivered;i++)if(!api.act(api.goal))throw Error('Route mismatch')
   }
 }
 return api
}
export function lightPress(town){
  let pay=0
  const brief={id:'lighthouse',views:2,span:1,category:'Night edition',pay:45}
  const album={data:{photos:[],filed:[],active:brief},save(){}}
  const shots=()=>album.data.reports?.[0]?.photos??album.data.photos
  const api={
    get pay(){return pay},
    get done(){return !!pay},
    get count(){return shots().length},
    get angles(){return shots().map(q=>q.from)},
    get goal(){return api.done?null:api.count===2?town.office:town.perches.find(i=>!api.angles.includes(i))},
    act(at){
      if(api.done)return false
      if(api.count===2){
        if(at!==town.office)return false
        return deskAction(album,[0,1],brief.category,'Last light on the sound',n=>pay+=n)==='approved'
      }
      if(!town.perches.includes(at))return false
      const a=town.at(at),b=town.at(town.tower),dx=a.x-b.x,dy=a.y-b.y
      const shot={id:brief.id,range:Math.hypot(dx,dy),centered:true,clear:true,angle:Math.atan2(dy,dx),from:at}
      if(assessPhoto(brief,shot,shots()))return false
      shots().push(shot)
      return true
    },
    capture(){return {angles:api.angles,filed:api.done}},
    restore(s){
      if(!Array.isArray(s?.angles)||s.angles.length>2||typeof s.filed!=='boolean')throw Error('Bad photo record')
      for(let at of s.angles)if(!api.act(at))throw Error('Invalid exposure')
      if(s.filed&&!api.act(town.office))throw Error('Missing evidence')
    }
  }
  return api
}
export function nightGame(save=null,engine){
  const town=island(),registry=createOccupations([{id:'post',create:()=>routePost(town,engine)},{id:'press',create:()=>lightPress(town)}])
  if(save!==null&&(!save||save.format!=='lantern-post/1'||!Number.isInteger(save.at)||!town.road(save.at)||!registry.ids.includes(save.role)))throw Error('Not an island save')
  const jobs=save?registry.restore(save.jobs):registry.fresh()
  return {town,jobs,role:save?.role??'post',at:save?.at??town.office,
    get job(){return this.jobs[this.role]},get won(){return jobs.post.done&&jobs.press.done},
    save(){return {format:'lantern-post/1',at:this.at,role:this.role,jobs:registry.capture(jobs)}}}
}
