// Row-major vertices, +x east, +z south, y up. Sampling and both draw
// meshes share the same vertices. Coarse interior faces are display only.
export function heightField(values,{width,depth,x=0,z=0,step=1,divisor=1}){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(depth)||width<2||depth<2||
     values?.length!==width*depth||![x,z,step,divisor].every(Number.isFinite)||step<=0||divisor<=0)
    throw Error('Invalid height field')
  const endX=x+(width-1)*step,endZ=z+(depth-1)*step
  const contains=(a,b)=>a>=x&&a<endX&&b>=z&&b<endZ
  function height(a,b){
    const i=Math.min(width-1,Math.max(0,(a-x)/step))
    const j=Math.min(depth-1,Math.max(0,(b-z)/step))
    const col=Math.min(width-2,Math.floor(i)),row=Math.min(depth-2,Math.floor(j))
    const u=i-col,v=j-row,k=col+width*row
    return (u+v<=1?values[k]*(1-u-v)+values[k+1]*u+values[k+width]*v:
      values[k+width+1]*(u+v-1)+values[k+1]*(1-v)+values[k+width]*(1-u))/divisor
  }
  // Tile sizes are cell counts. A fan keeps every fine vertex on its outer
  // edge, so adjoining tiles can independently spend their detail budgets.
  function tile(left,top,cols,rows,stride=4){
    if(![left,top,cols,rows,stride].every(Number.isSafeInteger)||left<0||top<0||cols<1||rows<1||
       left+cols>=width||top+rows>=depth||stride<2||stride%2||cols%stride||rows%stride)
      throw Error('Expected a bounded tile divisible by an even stride')
    const positions=[],fine=[],coarse=[],pitch=cols+1
    for(let j=top;j<=top+rows;j++)for(let i=left;i<=left+cols;i++){
      const k=positions.length/3
      positions.push(x+i*step,values[i+j*width]/divisor,z+j*step)
      if(i>left&&j>top)fine.push(k-pitch-1,k-1,k-pitch,k-pitch,k-1,k)
    }
    let error=0
    for(let j=0;j<rows;j+=stride)for(let i=0;i<cols;i+=stride){
      const a=j*pitch+i,b=a+stride*pitch,center=a+(pitch+1)*stride/2,rim=[]
      function side(first,delta,edge){
        rim.push(first)
        if(edge)for(let k=1;k<stride;k++)rim.push(first+delta*k)
      }
      side(a,pitch,i===0);side(b,1,j+stride===rows)
      side(b+stride,-pitch,i+stride===cols);side(a+stride,-1,j===0)
      for(let k=0;k<rim.length;k++)coarse.push(center,rim[k],rim[(k+1)%rim.length])
      // Earth 05 proxy, squared midpoint error on the north edges of the fans.
      const y=k=>positions[k*3+1]
      error+=(y(a+stride/2)-(y(a)+y(a+stride))*.5)**2
    }
    return {positions,fine,coarse,variance:error/(cols*rows/(stride*stride))}
  }
  return {height,contains,tile,width,depth}
}
