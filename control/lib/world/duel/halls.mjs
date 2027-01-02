function hall(x,z,a,s,levels){
 const g=group(props,x,0,z);g.rotation.y=a;g.scale.setScalar(s);
 for(let j=0;j<levels;j++){
  const h=2.7*j, w=(levels>1?5.6-j*.64:10);
  box(g,wood,0,h+1.25,0,w,2.5,3);
  for(let i=0;i<10;i++){
   const u=w*(i/10-.45);
   box(g,unlit(i%3===1?0xf38d45:0xffbe68),u,h+1.33,1.51,w*.08,1.4,.03);
   box(g,black,u,h+1.35,1.54,.038,1.53,.04);
  }
  for(const v of [.79,1.19,1.57,1.93])box(g,wood,0,h+v,1.56,w,.04,.05);
  for(const k of [-1,1]){
   box(g,red,k*(w/2-.14),h+1.25,1.6,.21,2.54,.22);
   for(let i=0;i<7;i++){
    const u=i/6;
    box(g,i===0?black:0x1c2533,0,h+2.44+u, k*2.12*(1-u),w+2.05-1.5*u,.16,.46);
    for(const side of [-1,1])box(g,black,side*(w/2+1-u*.5),h+2.6+u,k*2.12*(1-u),.7,.155,.46).rotation.z=side*.39;
   }
  }
 }
}
