// Convert measured outlines into solid stones at the station's local frame.
// u follows the wall, v runs down from the parapet. Depth is the eastward
// projection from the original face, matching 6C shadow and window coordinates.
function buildStones(stones){
 const ledger={}
 for(const s of stones){
  const pts=s.points,first=pos.length/9,d=s.depth/1000
  const corners=pts.map(([x,y])=>new T.Vector2(x,y))
  const indices=T.ShapeUtils.triangulateShape(corners,[])
  if(!indices.length)throw Error('Degenerate face '+s.id)
  const cx=pts.reduce((n,p)=>n+p[0],0)/pts.length,cy=pts.reduce((n,p)=>n+p[1],0)/pts.length
  const w=Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))
  const h=Math.max(...pts.map(p=>p[1]))-Math.min(...pts.map(p=>p[1]))
  const bevel=Math.min(19,w*.13,h*.13)
  const ring=(dep,t)=>pts.map(([x,y])=>{
   const z=9+(x+(cx-x)*2*t/w-3570)/(1000*Math.hypot(1,.202))
   return face(z,4.35-(y+(cy-y)*2*t/h)/1000,dep)
  })
  const base=ring(-.008,0),rim=ring(d-bevel/1000,0),front=ring(d,bevel)
  const stone=tone(s.kind==='block'?0x815551:0x97614a,s.tone/100)
  for(const [a,b,c] of indices){
   tri(front[a],front[b],front[c],tone(stone,s.kind==='block'?.63:.75))
   tri(base[c],base[b],base[a],tone(stone,.35))
  }
  for(let n=0;n<pts.length;n++){
   const k=(n+1)%pts.length
   const rise=pts[n][1]-pts[k][1],run=pts[k][0]-pts[n][0]
   const upness=run/Math.max(1,Math.hypot(run,rise))*Math.sign(T.ShapeUtils.area(corners))
   quad(base[n],base[k],rim[k],rim[n],tone(stone,.46+upness*.21))
   quad(rim[n],rim[k],front[k],front[n],tone(stone,.66+upness*.29))
  }
  ledger[s.id]={first,count:pos.length/9-first,outline:rim,depth:s.depth}
 }
 window.stoneLedger=ledger
}
