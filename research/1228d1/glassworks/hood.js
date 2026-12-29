let vents=1,delay=3.5,shade=true,gate=0
function canopy(){
 const H=hood.z,D=hood.rail
 // The canopy crosses the entire nave. A glazed strip separates the ducts.
 for(let s of [-1,1]){
  const x=s*hood.x,bit=s>0?1:2
  const slab=(a,b,y,d)=>bevel(s*(a+b)/2,y,H+.09,b-a,d,.18,ox,4,.018)
  slab(3.26,5.38,0,D*2);slab(1.23,1.54,0,D*2)
  for(let k of [-1,1]){
   slab(1.54,3.26,k*(D+hood.depth)/2,D-hood.depth)
   bevel(x+k*.88,0,8.58,.114,2.77,2.13,bronze,2)
   for(let j=0;j<9;j++)bevel(x+k*.79,-1.2+j*.3,8.5,.08,.07,2.1,iron,4)
   for(let z of [7.4,7.68,8.84,9.51])bevel(x,k*1.38,z,1.85,.07,.088,gold,2)
   bevel(x,k*1.38,8.59,.105,.07,2.15,bronze,2)
  }
  box(x,0,9.57,1.71,2.69,.065,0xb3e8fc,12)
  for(let j=-3;j<=3;j++)bevel(x+j*.235,0,9.51,.052,2.7,.083,iron,4)
  for(let k of [-1,1]){
   line([x-.86,k*1.36,H-.09],[x+.86,k*1.36,H-.09],.063,bronze,2,8)
   box(x,k*1.37,H-.159,1.48,.05,.034,0xffb95a,bit===1?14:15)
  }
  for(let v of [-1,1])bevel(x+v*.89,0,H-.02,.12,2.78,.19,bronze,2)
  for(let y of [-1.67,1.67])slab(0,1.23,y,.45)
  // Aprons keep the ceiling layer on the two sides of the transverse ribs.
  const y=s*D
  for(let h of [5.43,7.21,7.38])line([-5.23,y,h],[5.23,y,h],h===5.43?.036:.09,bronze,2,10)
  for(let j=-6;j<=6;j++){
   const x=j*.83
   line([x,y,5.43],[x,y,7.32],.022,bronze,2,6)
   drum(x,y,5.4,.054,.087,gold,2,undefined,8)
  }
 }
 box(0,0,H+.053,2.46,2.9,.09,0xbadaff,12)
 for(let i=-2;i<=2;i++)bevel(i*.59,0,H-.07,.065,2.92,.13,bronze,2)
 for(let j=-3;j<=3;j++)bevel(0,j*.458,H-.09,2.45,.05,.062,iron,4)
}

const shutters=[]
function addShutters(){
 const H=hood.z
 for(let bit of [1,2]){
  const x=bit===1?hood.x:-hood.x,start=verts.length/13
  {
   for(let j=0;j<8;j++){
    const y=(j-3.5)*.3375
    bevel(x,y,H+.025,1.724,.34,.08,bronze,2,.012)
    line([x-.86,y-.16,H-.04],[x+.86,y-.16,H-.04],.021,gold,2,6)
   }
  }
  shutters.push({start,length:verts.length/13-start,bit})
 }
}
function submit(vao,start,n){
 if(vao!==scenery){gl.drawArrays(gl.TRIANGLES,start,n-start);return}
 gl.drawArrays(gl.TRIANGLES,start,shutters[0].start-start)
 for(const g of shutters)if(!(gate&g.bit))gl.drawArrays(gl.TRIANGLES,g.start,g.length)
}
