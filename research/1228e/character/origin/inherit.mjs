// Fictional design experiment. No species ID or art direction enters selection.
// One recurring task across habitats: notice the route cue, cross gaps, keep footing.
export const places=[
 {title:'Whisper Narrows',e:[.13,.84,.13,.81,.68,.37]},
 {title:'Glass Shelf',e:[.92,.11,.24,.16,.14,.84]},
 {title:'Salt Squall',e:[.50,.91,.91,.23,.95,.21]}]
export const labels=['Daylight','Mist','Wind','Echo return','Loose ground','Gap width']
export const bounded=x=>Math.min(1,Math.max(0,x))
export function random08(seed){
 let n=seed>>>0
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
// Genome values control continuous tissue allocations. Melanin and flute count can drift.
export function anatomy(g){
 const [eye,sail,thread,guard,pad,reach,pigment,flute]=g
 const load=(.26*eye+.25*sail+.13*thread+.24*guard+.18*pad+.21*reach)
 return {g,eye,sail,thread,guard,pad,reach,pigment,flute,load,
  lens:5.2+4*eye,blade:14+85*sail,filament:thread<.16?0:20+101*thread,
  layers:Math.floor(.49+5*guard),veins:4+Math.round(4*flute),
  span:.91+.11*pad+.031*sail,step:Math.round(328+192*reach-39*pad),
  lift:Math.round(41+37*pad+18*reach),yield:.81+.46*pad,
  sole:1+.33*pad,shoulder:Math.round(30*pad-10*reach),palm:1+.26*pad-.14*reach}
}
export function rating(g,e){
 const [L,M,W,E,R,G]=e,[a,b,c,d,p,r]=g
 const {load}=anatomy(g)
 // Usable contrast, returned call and nearby air disturbances. Wind masks two senses.
 const light=(.05+L*.95)*(1-.81*M)
 const optical=(.06+light**.65)*(1-M*.38)
 const acoustic=(.05+.97*E)*(1-.89*W)
 const tactile=(.18+.84*M+.21*R)*(1-.91*W)
 const sense=1.35*optical*(1-Math.exp(-3*a))+1.26*acoustic*(1-Math.exp(-2.82*b))+.86*tactile*(1-Math.exp(-2.64*c))
 const exposure=(W*.72+L*.3+M*.12)
 const safety=1.14*exposure*(1-Math.exp(-2.63*d))+.78*(R+.41*W)*(1-Math.exp(-2.63*p))
 const travel=.94*(G+.25*(1-R))*(1-Math.exp(-2.4*r))-.32*R*r*r
 const cost=.30*load+.29*(a*a+b*b+c*c+d*d+p*p+r*r)+.38*W*(b*b+c*c)+4.4*Math.max(0,load-.7)**2
 return sense+safety+travel-cost
}
export function family(e,seed=1228,rounds=24){
 const rand=random08(seed)
 const genes=()=>Array.from({length:8},()=>.09+.82*rand())
 let pop=Array.from({length:64},(_,id)=>({g:genes(),id,parents:[]}))
 const founders=pop.map(x=>x.g),timeline=[]
 const records=new Map(pop.map(x=>[x.id,x]))
 for(let n=0;n<=rounds;n++){
  for(const x of pop)x.score=rating(x.g,e)
  pop.sort((a,b)=>b.score-a.score||a.id-b.id)
  const winner=pop[0]
  timeline.push({winner,mean:pop.reduce((s,x)=>s+x.score,0)/pop.length})
  if(n===rounds)break
  const pool=pop.slice(0,16),next=pop.slice(0,4)
  while(next.length<64){
   const a=pool[Math.floor(16*rand())],b=pool[Math.floor(16*rand())]
   if(a===b)continue
   const g=a.g.map((x,k)=>{
    const share=rand()<.5?.88:.12,change=rand()<.29?(rand()+rand()-1)*.21:0
    return bounded(x*share+b.g[k]*(1-share)+change)
   })
   const child={g,parents:[a.id,b.id],id:records.size}
   records.set(child.id,child);next.push(child)
  }
  pop=next
 }
 const x=timeline.at(-1).winner
 return {seed,e:e.slice(),timeline,founders,founder:founders[0],winner:x,parents:x.parents.map(id=>records.get(id)),kin:pop.slice(1,12),records}
}
// Different test from selection. Count individual crossing attempts with a visible,
// acoustic or wake cue plus a foothold and a gap. Never used to rank parents.
export function cross(g,e,count=256,seed=721){
 const [l,m,w,echo,rocks,gaps]=e,u=random08(seed)
 const a=anatomy(g),result={count,seen:0,heard:0,felt:0,missed:0,slips:0,short:0,passed:0}
 for(let i=0;i<count;i++){
  const v=u(),h=u(),f=u(),r=u(),d=u(),q=u()
  const seen=l*(1-.85*m)*a.lens/8>v*.91
  const heard=echo*(1-w*.84)*a.blade/88>h
  const felt=(.19+.78*m)*(1-w*.86)*a.filament/111>f
  result.seen+=+seen;result.heard+=+heard;result.felt+=+felt
  if(!(seen||heard||felt))result.missed++
  else if(r*rocks+q*w*.47>.22+.49*a.pad+.35*a.guard)result.slips++
  else if(235+d*306*gaps>a.step)result.short++
  else result.passed++
 }
 return result
}
