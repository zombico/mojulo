// Consume the simulated support schedule. The renderer never writes back.
function pose(h,prev){
 const {x,y,z,a}=h,fx=Math.sin(a),fy=Math.cos(a),v=(i,d=0)=>[x+i*.135*fy+fx*d,y-i*.135*fx+fy*d,z+.076]
 let feet=[v(-1),v(1)],side=h.support,plants=prev?.plants.slice(-12)||[],speed=Math.hypot(h.vx,h.vy)
 if(h.g&&prev?.g){
 for(let j of [0,1]){
 let p=prev.feet[j],q=v(j?1:-1),planted=j===side
 if(planted&&prev.side===side&&Math.hypot(p[0]-q[0],p[1]-q[1])<.865){feet[j]=p;continue}
 let lead=Math.min(.525,speed*.121),n=speed||1
 q[0]+=lead*h.vx/n;q[1]+=lead*h.vy/n
 feet[j]=q.map((r,k)=>k===2?.076+(planted?0:Math.min(.18,speed*.05)*Math.abs(Math.sin(h.phase*Math.PI*2))):p[k]+(r-p[k])*.52)
 if(planted)plants.push(feet[j])
 }
 }else if(h.g)plants.push(...feet)
 let reach=.92
 for(let [j,p] of feet.entries()){
 let q=v(j?1:-1)
 reach=Math.min(reach,.076+Math.sqrt(Math.max(.04,.957**2-(q[0]-p[0])**2-(q[1]-p[1])**2)))
 }
 let hipH=z+reach-.155*h.load-.025*Math.min(1,speed)*Math.cos(h.phase*4*Math.PI)**2
 let angles=feet.map((p,j)=>prev&&prev.g&&h.g&&p[0]===prev.feet[j][0]&&p[1]===prev.feet[j][1]?prev.angles[j]:a)
 let legs=feet.map((p,j)=>{
 let hip=v(j?1:-1);hip[2]=hipH
 let k=knee(hip.map(x=>x*1000),p.map(x=>x*1000),[fx,fy,.1],480,480).map(x=>x/1000)
 return [hip,k,p]
 })
 return {...h,angles,feet,legs,plants,side,hipH}
}
