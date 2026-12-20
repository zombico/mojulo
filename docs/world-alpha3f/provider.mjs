import {design,bays} from '../world-alpha1/design.mjs'
import {dispatch} from '../../control/lib/world/workgroups.js'

// Workers own speculative worlds only. No physical validator is bypassed
// because no speculative world is published here.
export function prepare({resources,epoch}) {
  const policies = {rain:design(resources.scene.rain),sky:design(resources.scene.sky)}
  return ({id,goals,policy,treatment,boundary}) => {
    const local = policies[policy]
    const owner = local.market(goals,epoch+'/'+id)
    const {world,epoch:trial,revision} = owner.snapshot()
    const binding = {revision:resources.scene.physicalRevision,units:'m2',policy}
    const op = 'bellwater/rain-fit/v1'
    const {pools,joint} = local.space(goals)
    const [a,b,c] = pools
    if (boundary) {
      const shapes = pools.map((pool,i)=>pool.find(x=>x.reach===boundary[i][0] &&
        x.width===boundary[i][1] && x.slope===.21 && x.trim===.13))
      const fits = shapes.every(Boolean) && joint(shapes)
      return {follow:fits,evidence:{fits}}
    }
    const count = a.length*b.length*c.length
    const command = {version:1,op,reduce:'min',base:{world,epoch:trial,revision},binding,
      params:{goals},budget:{lanes:12000,width:64,finalists:3},
      writes:bays.flatMap(r=>['placement','shape','finish'].map(f=>[r,f]))}
    const row = lane => [a[Math.floor(lane/(b.length*c.length))],
      b[Math.floor(lane/c.length)%b.length],c[lane%c.length]]
    const {view,receipt} = dispatch(owner,command,{op,binding,prepare:()=>({
      count,
      expand:lane=>row(lane).flatMap(({reach,width,slope,trim},i)=>[
        {resource:bays[i],field:'placement',value:{reach,width}},
        {resource:bays[i],field:'shape',value:{slope,trim}},
        {resource:bays[i],field:'finish',value:'ochre'}
      ]),
      evaluate(_,lane) {
        const items=row(lane)
        return joint(items)?items.reduce((n,x,i)=>n+(x.area-goals[i])**2,0):null
      },
      verify(next,lane) {
        return row(lane).every(({reach,width,slope,trim},i)=>{
          const {placement:p,shape:s,finish}=next[bays[i]]
          return p.reach===reach && p.width===width && s.slope===slope && s.trim===trim && finish==='ochre'
        })
      }
    })})
    const {eligible,evaluated,winner,attempts}=receipt
    return {follow:!!view,evidence:{eligible,evaluated,winner,attempts,
      proposal:view?owner.preview(view):null,
      ...(treatment?{expression:resources.plans[treatment]}:{})}}
  }
}
