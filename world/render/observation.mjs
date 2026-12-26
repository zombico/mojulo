// Observations belong to one viewer. A cell certifies direct visibility
// across a 1/32 m square, never a screen colour or a depth ordering.
function classify(shadows,x,y){
  const l=x/32,b=y/32,r=l+1/32,t=b+1/32
  let mixed=false
  polygon:for(const {bounds,edges} of shadows??[]){
    if(r<bounds[0]||l>bounds[2]||t<bounds[1]||b>bounds[3])continue
    let inside=l>=bounds[0]&&r<=bounds[2]&&b>=bounds[1]&&t<=bounds[3]
    for(let j=0;j<edges.length;j+=3){
      const a=edges[j],d=edges[j+1],c=edges[j+2]
      if(a*(a<0?l:r)+d*(d<0?b:t)+c<0)continue polygon
      if(a*(a<0?r:l)+d*(d<0?t:b)+c<0)inside=false
    }
    if(inside)return 2
    mixed=true
  }
  return mixed?0:1
}

export function observations(limit=262144){
  let rows=new Map(),serial=0,size=0,detail
  return (packet,reset,coverage)=>{
    if(reset){
      rows.clear()
      size=0
    }
    if(reset||!detail)detail=new Float64Array(1310720).fill(NaN)
    const stats={samples:0,history:0,newCells:0,edgeTests:0,detailSolves:0,detailHits:0}
    const next=new Map(),stamp=++serial
    const addresses=new Set()
    for(const face of packet.faces){
      if(!face.surface)continue
      const key=JSON.stringify([face.corners,face.shadows])
      const old=rows.get(face.address)
      const cells=face.address&&old?.key===key?old.cells:new Map()
      if(cells!==old?.cells)size-=old?.cells.size??0
      if(addresses.has(face.address))throw Error('Duplicate resident surface')
      addresses.add(face.address)
      next.set(face.address,{key,cells})
    }
    for(const [id,row] of rows)if(!next.has(id))size-=row.cells.size
    rows=next
    // Retire a batch of old entries only under pressure. Never drop the
    // whole viewer history because a single distant face filled its quota.
    function evict(){
      let remaining=Math.ceil(limit/8)
      for(const {cells} of next.values()){
        for(const key of cells.keys()){
          cells.delete(key)
          size--
          if(!--remaining)return
        }
      }
    }
    function chart(face){
      const cells=next.get(face.address).cells
      return (u,v,pixel)=>{
        stats.samples++
        if(coverage)coverage[pixel]=3
        const x=Math.floor(u*32),y=Math.floor(v*32)
        if(x<0||y<0||x>=65536||y>=65536){stats.edgeTests++;return 0}
        const id=x+65536*y
        let entry=cells.get(id)
        if(entry===undefined){
          entry=stamp*4+classify(face.shadows,x,y)
          stats.newCells++
          if(size>=limit)evict()
          cells.set(id,entry);size++
        }
        const prior=entry<stamp*4&&entry%4!==0
        if(prior)stats.history++
        if(coverage&&entry%4)coverage[pixel]=prior?1:2
        if(!(entry%4))stats.edgeTests++
        return entry%4
      }
    }
    return {stats,chart,detail}
  }
}
