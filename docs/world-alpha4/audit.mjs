import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {buildWalk} from './world.mjs'
import {direct} from './director.mjs'

const {path,model}=await buildWalk()
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const dist=(a,b)=>Math.hypot(...sub(a,b))
const planar=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const cos=(a,b,c,d)=>((b[0]-a[0])*(d[0]-c[0])+(b[2]-a[2])*(d[2]-c[2]))/
  (planar(a,b)*planar(c,d)||1)

// Independent two-sided segment tests. Index triangles in 2 m horizontal cells.
const bins=new Map()
function cells(points,fn) {
  const xs=points.map(p=>Math.floor(p[0]/2)), zs=points.map(p=>Math.floor(p[2]/2))
  for(let i=Math.min(...xs);i<=Math.max(...xs);i++)
    for(let j=Math.min(...zs);j<=Math.max(...zs);j++) if(fn(i*10000+j)) return true
  return false
}
for(const {corners:c} of model.patches) for(let i=2;i<c.length;i++) {
  const t=[c[0],sub(c[i-1],c[0]),sub(c[i],c[0])]
  cells([c[0],c[i-1],c[i]],key=>{
    if(!bins.has(key)) bins.set(key,[])
    bins.get(key).push(t)
  })
}
function blocked(eye,light) {
  const d=sub(light,eye)
  return cells([eye,light],key=>{
    for(const [a,u,v] of bins.get(key)??[]) {
      const h=cross(d,v),det=dot(u,h)
      if(Math.abs(det)<1e-10) continue
      const s=sub(eye,a),b=dot(s,h)/det
      if(b<0 || b>1) continue
      const q=cross(s,u),c=dot(d,q)/det
      if(c<0 || b+c>1) continue
      const t=dot(v,q)/det
      if(t>1e-6 && t<1-1e-6) return true
    }
    return false
  })
}
function trial(path,range,name) {
  const distances=[0]
  for(let i=1;i<path.length;i++) distances.push(distances[i-1]+planar(path[i-1],path[i]))
  const length=distances.at(-1)
  function find(s) {
    let l=0,r=path.length-1
    while(l<r) {const m=(l+r)>>1; if(distances[m]<s) l=m+1; else r=m}
    return l
  }
  const at=s=>path[find(s)]
  const pause=Math.round(.43*length/.14)
  const frames=[],summary={}
  const authored=direct({path,model,range})
  function lamp(s,id) {
    const [x,y,z]=at(s)
    return {position:[x,y+1.6,z],id:String(id),color:'#ffcc66',intensity:1}
  }
  const fixed=Array.from({length:5},(_,i)=>lamp(length*(i+1)/5,i))
  for(const mode of ['fixed','moving','authored']) {
    let tested=0,hit=0,turns=0,turnHit=0,gap=0,longest=0,lit=0,early=0,earlyVisible=0,peak=0
    let last=[],stopped,drift=0,missing=0,count=0
    for(let k=0;k<=Math.ceil(length/.14)+60;k++) {
      const s=Math.min(length,.14*(k-Math.min(60,Math.max(0,k-pause))))
      const index=find(s),p=path[index],eye=[p[0],p[1]+1.6,p[2]]
      const lights=mode==='fixed'?fixed:mode==='moving'?[lamp(s+2,0)]:authored({index,time:k/10})
      assert(Array.isArray(lights) && lights.length<=5)
      assert.equal(new Set(lights.map(x=>x.id)).size,lights.length)
      let cue=false
      for(const l of lights) {
        const {position:q,color,intensity,id}=l
        assert(typeof id==='string' && id.length && /^#[0-9a-f]{6}$/i.test(color))
        assert(Array.isArray(q) && q.length===3 && q.every(Number.isFinite))
        assert(Number.isFinite(intensity) && intensity>=0 && intensity<=1)
        const old=last.find(x=>x.id===id)
        if(old) peak=Math.max(peak,dist(q,old.position))
        if(intensity<.15) continue
        lit++
        if(s<length-12 && planar(q,path.at(-1))<3) {
          early++
          if(dist(q,eye)<=range && !blocked(eye,q)) earlyVisible++
        }
        const angle=cos(p,q,p,at(s+2))
        if(!cue && s<=length-2 && angle>=Math.SQRT1_2 && planar(p,q)*angle>=.5 &&
          dist(q,eye)<=range && !blocked(eye,q)) cue=true
      }
      if(k===pause) stopped=structuredClone(lights)
      if(k===pause+60) for(const l of stopped) {
        const same=lights.find(x=>x.id===l.id)
        if(same) drift=Math.max(drift,dist(l.position,same.position))
        else missing++
      }
      if(s<=length-2) {
        tested++
        if(cue) hit++
        gap=cue?0:gap+1
        longest=Math.max(longest,gap)
        if(s>=2 && cos(at(s-2),p,p,at(s+2))<=Math.cos(40*Math.PI/180)) {
          turns++
          if(cue) turnHit++
        }
      }
      last=structuredClone(lights)
      if(mode==='authored') frames.push({eye,aim:at(s+1.6),lights:last,moving:[lamp(s+2,0)],cue,s})
      count++
    }
    summary[mode]={tested,hit,turns,turnHit,longest,lit:lit/count,early,earlyVisible,peak,drift,missing}
  }
  console.log(name,JSON.stringify(summary))
  return {name,range,pause,length,frames,summary,fixed}
}
const coarse=path.filter((_,i)=>i%4===0 || i===path.length-1)
const cases=[trial(path,9,'Trail to bell'),trial([...path].reverse(),6,'Return in mist'),trial(coarse,5,'Dense mist')]
writeFileSync('walks.json',JSON.stringify(cases))
