i=>{
 space=i;bay()
 const seq=[
 ['open',1,0,1,0],['still',1,0,1,0],['shoulder',1,0,1,1],['shoulder dark',1,0,0,1],
 ['wide dark',1,0,0,0],['lit',1,0,1,0],['narrow',.38,0,1,0],
 ['shut',0,0,1,0],['shut hold',0,0,1,0],['shut hold 2',0,0,1,0],['shut dark',0,0,0,0],
 ['move unlit',.84,.54,0,0],['wake',.84,.54,1,0],['stride',.84,1,1,0],
 ['low',.84,1,1,2],['cross',.19,.45,1,2],['withdraw',0,0,1,0],
 ['reopen',1,0,1,0],['hold',1,0,1,0],['return',1,0,1,0]]
 function compare(a,b){
  const parts=Array.from({length:10},()=>({n:0,sum:0,max:0,diff:0,over:0}))
  for(let k=0;k<a.length;k+=4){
   const id=a[k+3];if(b[k+3]!==id)continue
   let r=abs(a[k]-b[k]),g=abs(a[k+1]-b[k+1]),v=abs(a[k+2]-b[k+2]),m=max(r,g,v),p=parts[id]
   p.n++;p.sum+=r+g+v;p.max=max(p.max,m);p.diff+=m>0;p.over+=m>=8
  }return parts
 }
 const reference=[],rows=[],tests={}
 for(const mode of [3,2,4,0,1]){
  method=mode;invalidate()
  const frames=[]
  for(const [k,[label,d,s,l,v]] of seq.entries()){
   gate=d;pose=s;on=!!l;view=v
   let pixels=new Uint8Array(W*H*4)
   const t=performance.now()
   draw();gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb)
   gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   const ms=performance.now()-t
   if(gl.getError())throw Error('WebGL error')
   if(mode===3)reference.push(pixels)
   frames.push(pixels)
   rows.push({mode,k,label,...stats,ms,parts:compare(pixels,reference[k]),xMax:actor.high[0],yMax:actor.high[1]})
  }
  tests[mode]={lampOpen:compare(frames[5],frames[4]),lampShut:compare(frames[9],frames[10]),outOfFrame:compare(frames[2],frames[3]),reopening:compare(frames[17],frames[0]),return:compare(frames[19],frames[0])}
 }
 return {space:i,name:spaces[i],W,H,source,seq,rows,tests}
}
