// View-only faceted markers. Collection uses XY landing distances. Marker
// size, decoration and height never become collisions or alter the recipe.
export function pickupKey(ref,id){return 'pickup/'+ref+'/'+id}

export function addPickups(packet,ref,remaining,scale=1){
  if(!remaining?.length)return packet
  // Stay below the resident's eye even when a change puts the pickup at their feet.
  if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid pickup scale')
  for(const {id,x,y} of remaining){
    const part=pickupKey(ref,id)
    packet.slots?.push({key:part,pose:[[x,y,0],0],shape:['crystal',scale],material:['jade'],ref,pickup:id})
    const n=10
    function ring(radius,z){
      return Array.from({length:n},(_,i)=>{
        const a=2*Math.PI*i/n
        return [x+scale*radius*Math.cos(a),y+scale*radius*Math.sin(a),z*scale]
      })
    }
    // A narrow bevel keeps every facet a non-degenerate planar quad.
    function band(label,a,b,colours){
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        const corners=[a[i],a[j],b[j],b[i]]
        const [,v,w]=corners.map(p=>p.map((t,k)=>t-corners[0][k]))
        const cross=v.map((_,k)=>v[(k+1)%3]*w[(k+2)%3]-v[(k+2)%3]*w[(k+1)%3])
        const length=Math.hypot(...cross)
        const address=part+'/'+label+'/'+i
        packet.faces.push({part,address,id:address,group:'pickup',corners,normal:cross.map(t=>t/length),
          fill:colours[i%colours.length]})
      }
    }
    band('base',ring(.46,.008),ring(.35,.012),['#132e39','#173c46'])
    band('rim',ring(.46,.015),ring(.42,.015),['#ffdc88','#eda652','#f6cc72'])
    band('foot',ring(.35,.012),ring(.19,.05),['#126477','#398581','#164556'])
    band('pavilion',ring(.025,.12),ring(.43,.78),['#207f83','#0c415b','#0d5368','#1aa99a','#1f6070','#188a86','#103a58','#198d92','#165a69','#37c4ad'])
    band('girdle',ring(.43,.78),ring(.43,.81),['#aaffeb','#54dac5'])
    band('crown',ring(.43,.81),ring(.16,1.14),['#86fce6','#50d9cb','#c1fff0','#4fc5bb','#22a49e','#82f9dd','#ecffef','#31c4af','#68e6d8','#34baae'])
    // Cover the two poles with quads formed by pairs of triangular sectors.
    for(const [name,r,z] of [['table',.16,1.14],['tip',.025,.12]]){
      const edge=ring(r,z)
      for(let i=0;i<n;i+=2){
        const address=part+'/'+name+'/'+i
        packet.faces.push({part,id:address,address,group:'pickup',fill:'#ddfff9',
          normal:[0,0,name==='tip'?-1:1],corners:[[x,y,z*scale],edge[i],edge[i+1],edge[(i+2)%n]]})
      }
    }
  }
  return packet
}

function validSource(t){
  return !!t?.ref&&[t.source,t.revision].every(v=>/^sha256:[a-f0-9]{64}$/.test(v))&&
    Array.isArray(t.slots)&&t.slots.length>0&&t.slots.length<=20&&
    t.slots.every(s=>Array.isArray(s)&&s.length===5&&s[0]&&s[0]===t.slots[0][0]&&s.slice(1).every(Number.isFinite))
}

// Qualify the one generated floor. Never infer ownership from a matching
// colour, face index or a similar bounding box in an unrelated greybox.
export function trailBinding(region,r){
  const {trail:t,pickups,blocks}=r
  if(region!=='Trail'||!t||r.parts||r.environment||r.slides||blocks.length!==1||
    blocks[0].tone!=='floor'||blocks[0].movable||t.ref!==r.ref||t.revision!==r.digest||
    !validSource(t)||!Array.isArray(pickups))return
  let last=0
  for(const {id,x,y} of pickups){
    const slot=t.slots[id-1]
    if(!Number.isInteger(id)||id<=last||!slot||slot[1]!==x||slot[2]!==y)return
    last=id
  }
  return {...structuredClone(t),floor:'trail/'+t.ref+'/floor',visible:pickups.map(p=>p.id)}
}

export function validTrailPacket(p){
  const t=p.trail
  if(!validSource(t)||!Array.isArray(t.visible)||t.floor!=='trail/'+t.ref+'/floor'||
    p.slots?.length!==t.visible.length+1||p.slots[0]?.key!==t.floor)return false
  return t.visible.every((id,i)=>{
    const s=p.slots[i+1],v=t.slots[id-1]
    return Number.isInteger(id)&&id>(t.visible[i-1]??0)&&v&&
      s?.key===pickupKey(t.ref,id)&&s.pickup===id&&s.ref===t.ref&&
      s.pose?.[0]?.[0]===v[1]&&s.pose[0][1]===v[2]
  })
}

export function trailContinuity(a,b){
  if(!validTrailPacket(a)||!validTrailPacket(b))return false
  const x=a.trail,y=b.trail
  if(x.ref!==y.ref||x.slots.length!==y.slots.length||JSON.stringify(x.visible)!==JSON.stringify(y.visible))return false
  const delta=x.slots.filter((s,i)=>JSON.stringify(s)!==JSON.stringify(y.slots[i]))
  return (x.revision!==y.revision||x.source===y.source)&&delta.length<=1&&x.slots.every((s,i)=>s?.[0]&&s[0]===y.slots[i]?.[0])&&
    (!delta.length||(x.source!==y.source&&x.revision!==y.revision))
}
