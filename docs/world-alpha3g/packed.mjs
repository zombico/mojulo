import {design,bays} from '../world-alpha1/design.mjs'

// Bounded S19 inputs keep f32 rounding far below the 1e-5 guard.
export function pack(rain,jobs) {
  const policy=design(rain)
  const rows=jobs.map(job=>{
    if(job.policy!=='rain' || job.goals.length!==3 ||
      !job.goals.every(x=>Number.isFinite(x) && x>=0 && x<=4)) throw Error('DOMAIN')
    const {pools,joint}=policy.space(job.goals)
    const count=pools.reduce((n,p)=>n*p.length,1)
    if(count>12000) throw Error('CAPACITY')
    return {job,pools,joint,count}
  })
  const groups=rows.reduce((n,r)=>n+Math.ceil(r.count/64),0)
  const start=groups*2
  const header=start+8*rows.length
  const size=rows.reduce((n,r)=>n+r.pools.reduce((s,p)=>s+6*p.length,0),header)
  const data=new Uint32Array(size), f=new Float32Array(data.buffer)
  let offset=header,total=0,block=0
  if(!(rain.cap>=0 && rain.cap<=16)) throw Error('DOMAIN')
  rows.forEach(({job,pools,count},i)=>{
    const h=start+i*8
    for(let lane=0;lane<count;lane+=64) {
      data[block++]=h
      data[block++]=lane
    }
    data.set([count,pools[1].length,pools[2].length],h)
    data[h+6]=total
    total+=count
    f[h+7]=rain.cap
    pools.forEach((pool,j)=>{
      data[h+3+j]=offset
      for(const {area,hem,masks} of pool) {
        if(!(area>=0 && area<=5 && Math.abs(hem)<=4) || masks.length!==3 ||
          !masks.every(m=>Number.isInteger(m) && m>=0 && m<512)) throw Error('DOMAIN')
        f.set([area,hem,(area-job.goals[j])**2],offset)
        data.set(masks,offset+3)
        offset+=6
      }
    })
  })
  return {rows,data,total,start,groups}
}

// Same packed f32 inputs, masks, sentinels and host reduction as the shader.
export function cpu({rows,data,total,start}) {
  const f=new Float32Array(data.buffer),out=new Float32Array(total)
  for(let i=0;i<rows.length;i++) {
    const h=start+i*8
    lanes: for(let l=0;l<data[h];l++) {
      const q=Math.floor(l/data[h+2])
      const a=data[h+3]+6*Math.floor(q/data[h+1])
      const b=data[h+4]+6*(q%data[h+1])
      const c=data[h+5]+6*(l%data[h+2])
      const dest=data[h+6]+l
      for(let k=3;k<6;k++) {
        const mask=data[a+k]|data[b+k]|data[c+k]
        const rest=mask&(mask-1)
        if(rest&(rest-1)) { out[dest]=-1; continue lanes }
      }
      const x=f[a+1],y=f[b+1],z=f[c+1]
      const margin=Math.max(f[a]+f[b]+f[c]-f[h+7],Math.max(x,y,z)-Math.min(x,y,z)-.55)
      out[dest]=Math.abs(margin)<=1e-5?-2:margin>0?-1:f[a+2]+f[b+2]+f[c+2]
    }
  }
  return out
}

export function reduce(batch,scores,audit=false) {
  if(scores.length!==batch.total) throw Error('LENGTH')
  return batch.rows.map(({job,pools,joint,count},i)=>{
    const first=batch.data[batch.start+i*8+6]
    const [south,middle,north]=pools
    function row(lane) {
      const q=Math.floor(lane/north.length)
      return [south[Math.floor(q/middle.length)],middle[q%middle.length],north[lane%north.length]]
    }
    const exact=items=>items.reduce((s,x,j)=>s+(x.area-job.goals[j])**2,0)
    let eligible=0,winner=null,best=Infinity
    for(let lane=0;lane<count;lane++) {
      let score=scores[first+lane]
      if(score===-2) score=joint(row(lane))?exact(row(lane)):-1
      if(!Number.isFinite(score) || (score<0 && score!==-1)) throw Error('SCORE')
      if(audit) {
        const items=row(lane)
        if((score>=0)!==joint(items) || (score>=0 && Math.abs(score-exact(items))>1e-5))
          throw Error('MISMATCH '+job.id+' '+lane)
      }
      if(score<0) continue
      eligible++
      if(score>best+1e-5) continue
      const value=exact(row(lane))
      if(value<best) {best=value; winner=lane}
    }
    const attempts=[]
    let proposal=null
    if(winner!==null) {
      const items=row(winner)
      if(!joint(items)) throw Error('INVALID_WINNER')
      attempts.push({lane:winner,score:best,ok:true})
      proposal=Object.fromEntries(items.map(({reach,width,slope,trim},j)=>
        [bays[j],{placement:{reach,width},shape:{slope,trim},finish:'ochre'}]))
    }
    return {id:job.id,follow:winner!==null,evidence:{eligible,evaluated:count,winner,attempts,proposal}}
  })
}

export async function gpu(batch,dispatch) {
  if(!batch.total) return new Float32Array()
  const raw=await dispatch(batch.data,batch.total,batch.groups)
  return new Float32Array(raw.buffer)
}
