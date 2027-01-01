// Candidate grammar in plan metres. One patch per candidate. Work on an
// expanded stage, so replay always runs the actual plan and grid readers.
const overlap=(a,n,b,m)=>Math.min(a+n,b+m)-Math.max(a,b)
function contact(a,b){
  const x=overlap(a.x,a.w,b.x,b.w),y=overlap(a.y,a.d,b.y,b.d)
  if(x>0&&y>0)return 'overlap'
  if((x===0&&y>=4)||(y===0&&x>=4))return 'wall'
}
function* pairs(xs){
  for(let i=0;i<xs.length;i++)for(const b of xs.slice(i+1))yield [xs[i],b]
}
const endpoints=(from,to)=>({from:from.id,to:to.id})
export function* candidates(base){
  const {rooms,links}=base.stage
  yield {kind:'keep',cost:0,area:0}
  for(const [i,l] of base.plan.links.entries()){
    // Move the door centre over the discrete interior of the shared wall.
    const [a,b]=[l.from,l.to].map(id=>rooms.find(r=>r.id===id))
    const [k,length]=l.wall.endsWith('x')?['y','d']:['x','w']
    const mid=(l.lo+l.hi)/2
    for(let along=Math.max(a[k],b[k])+2;along<=Math.min(a[k]+a[length],b[k]+b[length])-2;along++){
      if(along!==mid)yield {kind:'slide',cost:1,area:0,i,along,travel:Math.abs(mid-along)}
    }
  }
  const linked=(a,b)=>links.some(l=>[l.from,l.to].includes(a.id)&&[l.from,l.to].includes(b.id))
  for(const [a,b] of pairs(rooms))if(contact(a,b)==='wall'&&!linked(a,b))
    yield {kind:'open',cost:2,area:0,link:endpoints(a,b)}
  const X=Math.max(...rooms.map(r=>r.x+r.w)),Y=Math.max(...rooms.map(r=>r.y+r.d))
  for(let w=4;w<=9;w++)for(let d=4;d<=9;d++){
    for(let x=0;x+w<=X;x++)for(let y=0;y+d<=Y;y++){
      const room={id:'passage',x,y,w,d,h:4}
      const touching=rooms.map(r=>contact(r,room))
      if(touching.includes('overlap'))continue
      for(const [a,b] of pairs(rooms.filter((_,i)=>touching[i]==='wall')))
        yield {kind:'join',cost:3,area:w*d,room,links:[endpoints(a,room),endpoints(room,b)]}
    }
  }
}
export function apply(stage,patch){
  const m=structuredClone(stage)
  switch(patch.kind){
    case 'keep':break
    case 'slide':m.links[patch.i].along=patch.along;break
    case 'open':m.links.push(patch.link);break
    case 'join':
      m.rooms.push(patch.room)
      m.links.push(...patch.links)
      if(patch.slide)m.links[patch.slide.i].along=patch.slide.along
      m._program.rooms.push(patch.room.id)
      break
    default:throw Error('Unknown patch')
  }
  return m
}

// For a new passage try each integer door centre with 2 m of clearance
// to either end of its wall. Omitted 'along' uses the kit's rounded centre.
function* positions(a,b,link){
  const [k,size]=overlap(a.x,a.w,b.x,b.w)>0?['x','w']:['y','d']
  const lo=Math.max(a[k],b[k]),hi=Math.min(a[k]+a[size],b[k]+b[size])
  const mid=Math.round((lo+hi)/2)
  for(let along=lo+2;along<=hi-2;along++){
    yield {link:along===mid?link:{...link,along},travel:Math.abs(mid-along)}
  }
}
export function* repertoire(base){
  for(const patch of candidates(base)){
    if(patch.kind!=='join'){yield patch;continue}
    const {room,links:[enter,exit]}=patch
    const lookup=id=>base.stage.rooms.find(r=>r.id===id)
    for(const a of positions(lookup(enter.from),room,enter)){
      for(const b of positions(room,lookup(exit.to),exit)){
        const travel=a.travel+b.travel
        yield travel?{...patch,links:[a.link,b.link],travel}:patch
      }
    }
  }
}

// The final tier pairs a passage with one slide at either room it serves.
export function* options(base,maxCost){
  const slides=[]
  for(const patch of repertoire(base)){
    if(patch.cost<=maxCost)yield patch
    if(patch.kind==='slide')slides.push(patch)
    if(patch.kind!=='join'||maxCost<4)continue
    const ends=[patch.links[0].from,patch.links[1].to]
    for(const {i,along,travel} of slides){
      const door=base.stage.links[i]
      if(!ends.includes(door.from)&&!ends.includes(door.to))continue
      yield {...patch,cost:4,slide:{i,along},travel:travel+(patch.travel||0)}
    }
  }
}
