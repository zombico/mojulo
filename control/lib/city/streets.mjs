// North, east, south, west in index space. A game's geometry chooses the axes.
export function createStreets({columns, rows, gate, road, empty, tile=1, x=0, z=0}) {
  const size=columns*rows
  if (![columns,rows,gate].every(Number.isSafeInteger) || columns<1 || rows<1 ||
      size>65536 || gate<0 || gate>=size || ![x,z,tile].every(Number.isFinite) ||
      tile<=0 || ![road,empty].every(c=>typeof c==='string'&&c.length===1) || road===empty)
    throw Error('Invalid street grid')
  function cell(i) {
    if(!Number.isInteger(i)||i<0||i>=size)throw RangeError('Cell outside grid')
    return {x:x+(i%columns)*tile,z:z-Math.floor(i/columns)*tile}
  }
  function sides(i) {
    return [i<columns?-1:i-columns,i%columns===columns-1?-1:i+1,
            i+columns>=size?-1:i+columns,i%columns===0?-1:i-1]
  }
  function scan(cells) {
    if(typeof cells!=='string'||cells.length!==size||cells[gate]!==road)throw Error('Invalid plan or entrance')
    const depth=Array(size).fill(Infinity),queue=[gate],frontage=[],access=[],isolated=[],unserved=[]
    depth[gate]=0
    for(const i of queue)for(const k of sides(i))if(cells[k]===road&&depth[k]===Infinity){
      depth[k]=depth[i]+1
      queue.push(k)
    }
    for(let i=0;i<size;i++){
      if(cells[i]===empty)continue
      if(cells[i]===road){if(!Number.isFinite(depth[i]))isolated.push(i);continue}
      let best=-1
      const around=sides(i)
      for(const k of around)if(depth[k]<(depth[best]??Infinity))best=k
      access[i]=best
      frontage[i]=best<0?-1:around.indexOf(best)
      if(best<0)unserved.push(i)
    }
    return {roads:queue.length,frontage,access,isolated,unserved,connected:!isolated.length&&!unserved.length}
  }
  return Object.freeze({cell,sides,scan,size})
}

// Host supplies collision queries and arrival tolerance. A bounded breadth-first walk
// preserves the original tie order. Return null for failure and [] for already there.
export function walkRoute(start,dest,{open,goal,step=1,diagonal=true,radius=.62,midRadius=.5,limit=50000}) {
  if(![start.x,start.z,dest.x,dest.z,goal,step,radius,midRadius].every(Number.isFinite)||
     step<=0||goal<=0||!Number.isSafeInteger(limit)||limit<=0)throw Error('Invalid walk')
  const queue=[{x:start.x,z:start.z,a:0,b:0,parent:-1}],seen=new Set(['0/0'])
  for(let i=0;i<queue.length&&i<limit;i++){
    const p=queue[i]
    if(Math.hypot(p.x-dest.x,p.z-dest.z)<goal){
      const path=[]
      for(let j=i;j>0;j=queue[j].parent)path.push({x:queue[j].x,z:queue[j].z})
      return path.reverse()
    }
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      if(!diagonal&&a&&b)continue
      const A=p.a+a,B=p.b+b,k=A+'/'+B
      if(seen.has(k))continue
      const x=p.x+a*step,z=p.z+b*step
      if(open(x,z,radius)&&open(x-a*step*.5,z-b*step*.5,midRadius)){
        seen.add(k);queue.push({x,z,a:A,b:B,parent:i})
      }
    }
  }
  return null
}
