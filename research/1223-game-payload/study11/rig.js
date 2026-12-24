// Visual support planner. Consume the resolved root only. No feedback into game physics.
function pose(h,prev){
 const {x,y,z,a}=h,fx=Math.sin(a),fy=Math.cos(a),v=(i,d=0)=>[x+i*.135*fy+fx*d,y-i*.135*fx+fy*d,z+.076]
 let feet=[v(-1),v(1)],side=prev?.side??0,plants=prev?.plants.slice(-9)||[],age=prev?prev.age+1:0
 if(h.g&&prev?.g){
 let j=side,o=1-j,p=prev.feet[j],dist=Math.hypot(p[0]-x,p[1]-y)
 let swing=prev.feet[o],lead=Math.min(.295,h.v*.058),target=v(o?1:-1)
 let dx=x-prev.x,dy=y-prev.y,n=Math.hypot(dx,dy)||1
 target[0]+=lead*dx/n;target[1]+=lead*dy/n
 let d=Math.hypot(p[0]-v(j?1:-1)[0],p[1]-v(j?1:-1)[1])
 feet[j]=p
 feet[o]=target.map((q,k)=>k===2?z+.076+Math.min(.18,h.v*.04)*Math.sin(Math.PI*Math.min(1,d/.49)):swing[k]+(q-swing[k])*.39)
 if(d>.39||dist>.55||h.event==='footfall'){
 side=o;feet[o][2]=.076;plants.push(feet[o]);age=0
 }else if(h.v<.01&&prev.v<.01){feet[o]=[swing[0],swing[1],.076]}
 }else if(h.g){plants.push(...feet);age=0}
 let reach=.92
 for(let [j,p] of feet.entries()){
 let q=v(j?1:-1)
 reach=Math.min(reach,.076+Math.sqrt(Math.max(.04,.957**2-(q[0]-p[0])**2-(q[1]-p[1])**2)))
 }
 let hipH=z+reach-Math.min(.16,h.lag*.012)-.033*Math.min(1,h.v)*Math.cos(h.phase*4*Math.PI)**2
 let angles=feet.map((p,j)=>prev&&prev.g&&h.g&&p[0]===prev.feet[j][0]&&p[1]===prev.feet[j][1]?prev.angles[j]:a)
 let legs=feet.map((p,j)=>{
 let hip=v(j?1:-1);hip[2]=hipH
 let k=knee(hip.map(x=>x*1000),p.map(x=>x*1000),[fx,fy,.1],480,480).map(x=>x/1000)
 return [hip,k,p]
 })
 return {...h,angles,feet,legs,plants,age,side,hipH}
}
