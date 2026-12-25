import inputs from './inputs.mjs'
export const initialBell=()=>({screen:inputs.screen,reviews:0,pending:null})

// The fixed private review uses the seed's first eight ranked candidates.
// Evaluate their live-geometry masks locally, in the same order as Bellwater.
function measure(code){
  const counts=inputs.masks[0].map((hex,i)=>{
    let n=BigInt('0x'+hex)
    for(let j=0;j<code.length;j++) if(code[j]!=='0')
      n|=BigInt('0x'+inputs.masks[2*j+Number(code[j])][i])
    let bits=0
    while(n){ n&=n-1n; bits++ }
    return bits
  })
  counts[3]=1320-counts[3]
  return counts
}
function review(who){
  const score=x=>.35*(Math.min(...x.slice(0,3))/117)+.25*(x[3]/1320)+.4*(x[4]/234)
  const before=measure(inputs.screen)
  const hits=inputs.candidates.map(code=>({code,rays:measure(code)}))
    .filter(({rays})=>Math.min(...rays.slice(0,3))>=inputs.minimum)
  if(!hits.length) throw Error('Seed requires a wider Bellwater search')
  const best=hits.reduce((a,b)=>score(a.rays)>=score(b.rays)?a:b)
  if(Math.min(...before.slice(0,3))>=inputs.minimum && score(before)>=score(best.rays)) return null
  return {...best,before,checks:8,goal:'private',rev:0,session:1,status:'RECOMMEND',ticket:who+'-2',trace:[[8,hits.length]]}
}
export function bellService(s,cmd){
  if(cmd.op==='pilot'){
    const {choices,distances}=cmd
    const to=choices.reduce((a,b)=>distances[a]<=distances[b]?a:b)
    if(distances[to]>=distances[cmd.here])throw Error('No progress')
    return {to,program:{runs:++s.guidedSteps}}
  }
  if(cmd.op==='review'&&!s.bell.reviews){
    s.bell.pending=review(s.who)
    s.bell.reviews=1
  }
  return {local:s.bell,who:s.who,trained:s.bell.reviews?{runs:s.guidedSteps}:null}
}
let mesh
export async function bellMesh(){
  if(mesh)return mesh
  const {count,data}=await import('./mesh.mjs')
  const stream=new Blob([Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))]).stream()
  const buf=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  mesh={t:new Float64Array(buf,0,count),c:Array.from(new Float64Array(buf,count*8))}
  return mesh
}
