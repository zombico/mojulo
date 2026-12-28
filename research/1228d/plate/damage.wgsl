 // Imprint belongs to exactly one articulated armour part.
 if(obj.props.w>1.5){
  let dv=p-s.spare.xyz;
  let local=vec3f(dot(dv,normalize(obj.model[0].xyz)),dot(dv,normalize(obj.model[1].xyz)),dot(dv,normalize(obj.model[2].xyz)))/length(obj.model[0].xyz);
  let uv=local.yz;
  let rad=length(uv);
  let theta=atan2(uv.y,uv.x);
  let a1=textureSampleLevel(grit,repeatS,uv*.82,0.).r;
  let a2=textureSampleLevel(grit,repeatS,uv*3.4,0.).x;
  let py=.65*a1+.35*a2-.46;
  let warp=rad+.028*sin(8.*theta+1.3)+.024*sin(13.*theta-2.)+.116*py+.066*(b.b-.48);
  let dist=warp+.53*abs(local.x);
  let rift=abs(sin(theta*5.+1.1*sin(theta*3.)+rad*4.+(a1-.48)*.94));
  let crack=(1.-smoothstep(.017,.094,rift))*(1.-smoothstep(.26,.66,rad+.13*sin(theta*13.)))*(1.-smoothstep(.06,.28,abs(local.x)));
  let burn=(1.-smoothstep(.29,.71,dist+.11*py));
  let lip=1.-smoothstep(.026,.076,abs(dist-.249));
  let heat=s.spare.w;
  let ash=vec3f(.042,.033,.04)*(.61+1.2*a2);
  let exposed=vec3f(.46,.386,.32)*(.5+a1)*(.74+.64*sin(21.*theta+rad*52.+py*5.));
  c=mix(c,ash,burn*.93);
  c+=lip*exposed*(.51+sun*front);
  c*=1.-crack*.93;
  if(rad<.148&&abs(local.x)<.16){discard;}
  let hot=exp(-33.*abs(dist-.223))+crack*.78;
  c+=vec3f(3.9,.41,.025)*hot*heat+vec3f(1.92,.89,.12)*heat*hot*hot;
 }
 if(s.spare.w>0.){
  let diff=s.spare2.xyz-p;
  c+=vec3f(1.,.18,.026)*s.spare.w*(.055+.66*saturate(dot(n,normalize(diff))))/(.27+dot(diff,diff));
 }
