// Independent of wheel.mjs. The same released arena and visibility
// predicates, but analytic patrol positions and a two-bit frontier per
// cell. Play every admissible stage, including every static rejection.
import assert from 'node:assert/strict'

export function reference(site,phase,offset=0,route=null){
  const {cell,index,sees}=site, stride=3/cell, count=index.nodes.length
  const ids=new Map(index.nodes.map((x,i)=>[x,i]))
  const coords=index.nodes.map(id=>index.at.get(id))
  function at(x,y){
    const id=ids.get([Math.floor(x/cell),Math.floor(y/cell),0].join())
    assert.notEqual(id,undefined)
    return id
  }
  const edges=index.nodes.map((a,i)=>[i,...index.adj.get(a).map(e=>ids.get(e.to))])
  const start=at(7,1),goal=at(16,22)
  const patrol=t=>at(10,16-Math.abs(9-(t*cell+3*phase)%18))
  function resident(t){
    const k=(t*cell+offset*3)%12
    const leg=(a,b)=>Math.max(0,Math.min(3,a,b))
    return at(13+leg(k-3,12-k),16+leg(k,9-k))
  }
  const views=new Map()
  function view(who){
    if(!views.has(who)){
      const a=coords[who]
      const mask=coords.map(b=>((a[0]-b[0])**2+(a[1]-b[1])**2)*cell**2<=81&&sees(index,a,b))
      for(const y of [7,10,13,16])assert(mask[at(10,y)])
      views.set(who,mask)
    }
    return views.get(who)
  }
  if(view(patrol(0))[start]){
    assert(!route)
    return {reached:null,ticks:null,pickup:null,exposedAtStart:true}
  }
  if(route)assert.equal(ids.get(route[0]),start)
  let prev=new Uint8Array(count),reached=null,ticks=null,pickup=null
  prev[start]=1
  for(let t=1;t<=24*stride;t++){
    const next=new Uint8Array(count)
    const g=patrol(t),k=resident(t),G=patrol(t-1),K=resident(t-1),watched=view(g)
    assert(edges[G].includes(g)&&edges[K].includes(k))
    const safe=(a,b)=>!watched[b]&&b!==k&&!(a===k&&b===K)&&!(a===g&&b===G)
    for(let a=0;a<count;a++)if(prev[a]){
      for(const b of edges[a])if(safe(a,b))next[b]|=b===goal?2:prev[a]
    }
    if(route&&t<route.length){
      const a=ids.get(route[t-1]),b=ids.get(route[t])
      assert(edges[a].includes(b)&&safe(a,b),'Invalid route at '+t)
      if(b===goal)pickup??=t
    }
    if(next[goal])reached??=t
    if(next[start]&2)ticks??=t
    prev=next
  }
  if(route){
    assert(pickup&&ids.get(route.at(-1))===start)
    assert.equal(route.length-1,ticks)
  }
  return {reached,ticks,pickup}
}

// In the full-width model every 1 m cell belongs to one original rectangle
// or the patch. Verify each crossing against the link spans in plan metres.
export function geometry({index,plan,stage}){
  const rooms=new Map()
  for(const r of stage.rooms){
    for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.d;y++){
      const id=[x,y,0].join()
      assert(!rooms.has(id)&&index.at.has(id))
      rooms.set(id,r.id)
    }
  }
  assert.equal(index.nodes.length,rooms.size)
  for(const [id,from] of rooms){
    const [x,y]=index.at.get(id)
    const expected=[]
    for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      const other=[i,j,0].join(),to=rooms.get(other)
      if(!to)continue
      const along=x===i?x+.5:y+.5
      if(from===to||plan.links.some(l=>l.lo<along&&along<l.hi&&
        (l.from===from&&l.to===to||l.from===to&&l.to===from)))expected.push(other)
    }
    assert.deepEqual(index.adj.get(id).map(e=>e.to).sort(),expected.sort())
  }
}
