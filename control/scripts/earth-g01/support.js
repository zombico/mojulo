()=>{
 const lo=stats.walls*21,hi=lo+stats.ledge*21;
 function support(x,z){
  const hits=[];
  for(const i of grid.get(floor(x/3)*1000+floor(z/3))||[]){
   if(i<lo||i>=hi||floor((i-lo)/42)%80>=60)continue;
   const X=buf[i],Z=buf[i+2],a=buf[i+7]-X,b=buf[i+9]-Z,c=buf[i+14]-X,d=buf[i+16]-Z;
   const det=a*d-b*c;
   if(abs(det)<1e-9)continue;
   const u=((x-X)*d-(z-Z)*c)/det,v=(a*(z-Z)-b*(x-X))/det;
   if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)hits.push(buf[i+1]*(1-u-v)+buf[i+8]*u+buf[i+15]*v);
  }
  return hits.length?max(...hits):null;
 }
 let missing=[],route=[],blockedAt=[];
 for(let n=-330;n<=1070;n++){
   const z=n/10,x=center(z),slabY=foot(z)[1],height=support(x,z);
   if(height===null)missing.push([x,z]);
   const actual=candidate([x,0,z],false);
   if(!actual)blockedAt.push([x,slabY,z]);
   route.push([x,z,slabY,shiftAt(x,z),height]);
 }
 return {missing,blockedAt,route};
}
