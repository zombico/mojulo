// One mature blade is a species dimension. The crown and trunk can vary
// independently. L spans .291–.435 in the unit mesh, giving 10.48–19.14 cm.
export const fanSize=9;
export const bladeScale=l=>.36+.08*Math.max(0,Math.min(1,(l-.84)/.5));
export function fan([x,y,z,a,b,l,t,phase]){
  const group=[];
  for(let j=0;j<fanSize;j++){
    const phi=phase+j*2.39996323;
    const r=.345*Math.sqrt(j/8),along=.09+.47*((j*5)%9)/8;
    const right=Math.cos(phi)*r,normal=Math.sin(phi)*r;
    const forward=along*Math.cos(b)+normal*Math.sin(b);
    const yaw=a+.84*Math.cos(phi),pitch=b-.78*Math.sin(phi);
    group.push([x+forward*Math.cos(a)-right*Math.sin(a),
      y+forward*Math.sin(a)+right*Math.cos(a),z+along*Math.sin(b)-normal*Math.cos(b),
      yaw,pitch,bladeScale(l+.16*Math.sin(phi)),t+.06*Math.cos(phi),phase+j]);
  }
  return group;
}
