import {it,expect} from 'vitest'
import {loadManifold} from '../scene/manifold-union.js'
import {familyMould} from './family-mould.js'
const plan={stock:[60,40,12],keys:[[-25,-14,2,-1,3]],radialGap:.2,endGap:.3,liftSamples:[0,.1,1,4,8]}
const disk=(M,id,x)=>({id,body:M.cylinder(6,7,7,48,true),at:[x,0],feed:[x,0,1,2],vents:[[x,4,.5,2]]})
it('preserves the two independent bodies with stems',async()=>{
 const {Manifold:M}=await loadManifold()
 const r=familyMould(M,[disk(M,'p',-10),disk(M,'q',10)],plan)
 expect(r.audit).toMatchObject({sampled_clear:true,cast_clear:true,cavities:2})
 expect(r.ports.filter(p=>p.kind==='feed').map(p=>p.owner)).toEqual(['p','q'])
 expect(r.casting.volume()).toBeGreaterThan(r.master.volume())
})
it('detects aliasing, overlap, bad placement and disconnected feeds',async()=>{
 const {Manifold:M}=await loadManifold(), a=disk(M,'a',-10)
 expect(()=>familyMould(M,[a,a],plan)).toThrow(/Duplicate/)
 expect(()=>familyMould(M,[a,disk(M,'b',-5)],plan)).toThrow(/collision/)
 expect(()=>familyMould(M,[disk(M,'b',26)],plan)).toThrow(/stock/)
 expect(()=>familyMould(M,[{...a,feed:[5,0,1,2]}],plan)).toThrow(/disconnected/)
 expect(()=>familyMould(M,[{...a,vents:[a.feed]}],plan)).toThrow(/overlap/)
})
