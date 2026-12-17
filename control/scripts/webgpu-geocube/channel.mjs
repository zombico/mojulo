// A reversed river plan can start half a cell past the mesh's first row.
// Interpolate in plan order so bends and either direction use downstream metres.
export function riverUV(line){
  if(!(line?.length>1))return;
  const arc=[0];
  for(let i=1;i<line.length;i++){
    arc.push(arc[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  }
  const sign=Math.sign(line.at(-1)[1]-line[0][1]);
  if(!sign)return;
  return (x,y)=>{
    let i=0,j=line.length-1;
    while(j-i>1){
      const mid=(i+j)>>1;
      if(sign*(line[mid][1]-y)<0)i=mid;
      else j=mid;
    }
    const t=(y-line[i][1])/(line[j][1]-line[i][1]);
    return [x-line[i][0]-t*(line[j][0]-line[i][0]),arc[i]+t*(arc[j]-arc[i])];
  };
}

// Flow is a velocity vector in world metres per second on a joined mesh.
// The river tangent follows authored downstream order, even at a bend.
export function waterVelocity({line,speed,brook,mouths=[],fall}){
  const uv=riverUV(line);
  return (x,y)=>{
    if(fall&&x<=fall.end){
      const [px,py]=fall.pool;
      const distance=Math.hypot(x-px,y-py)/fall.r;
      const slow=Math.max(0,1-distance);
      return [brook*(1-.74*slow),(y-py)*slow*.36];
    }
    if(!uv)return [brook,0];
    const sign=Math.sign(line.at(-1)[1]-line[0][1]);
    const dx=(uv(x,y-.5)[0]-uv(x,y+.5)[0])*sign;
    const scale=speed/Math.hypot(dx,1);
    let feed=0;
    for(const [start,bank,cy,half] of mouths){
      if(x<start-.01||Math.abs(y-cy)>half+.01)continue;
      const t=Math.max(0,Math.min(1,(bank-x+1.45)/3));
      feed=Math.max(feed,t*t*(3-2*t));
    }
    return [dx*scale*(1-feed)+brook*feed,sign*scale*(1-feed)];
  };
}
