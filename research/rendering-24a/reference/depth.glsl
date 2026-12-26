// q in metres. Output channels are slope, cavity depth and face value.
vec4 face05(vec2 q,int mat05,float footprint){
 bool rock=mat05==0;
 vec3 low=textureLod(noiseTex,q*(rock?1.37:3.4)/256.,0.).rgb-.5;
 vec3 chip=textureLod(noiseTex,q*(rock?8.1:17.6)/256.,0.).rgb-.5;
 if(mat05==2){
  float x=q.x+.012*low.r+.003*chip.b;
  float line=fract(x*4.65)-.5;
  float lip=1.-smoothstep(.004,.019+footprint,abs(line)*.215);
  vec2 grain=textureLod(noiseTex,vec2(x*94.,q.y*2.9)/256.,max(0.,log2(footprint*85.+.001))).rg-.5;
  float cut=smoothstep(.13,.45,grain.x+.26*low.g);
  return vec4(-sign(line)*lip*.9+grain.y*.45,chip.x*.12,lip*.78+.4*cut,low.g*.22+grain.x*.31);
 }
 if(rock){
  vec3 drift=textureLod(noiseTex,q*vec2(.4,.32)/256.,0.).rgb-.5;
  vec3 fault=textureLod(noiseTex,q*vec2(3.,.82)/256.,0.).rgb-.5;
  vec2 a=vec2(q.x+.18*q.y,q.y+.082*q.x)+drift.xy*1.27+fault.xy*vec2(.24,.079)+low.xy*vec2(.138,.217)+chip.xy*.071;
  vec2 f=fract(a*vec2(1.35,1.16))-.5;
  vec2 d=(.5-abs(f));
  vec2 width=vec2(.124,.164)+.092*chip.b+.07*low.y;
  vec2 lip=1.-smoothstep(vec2(.006),width+footprint*.66,d);
  lip*=smoothstep(vec2(-.17),vec2(.25),fault.gb+drift.bg*.78+low.br*.59);
  vec2 grad=sign(f)*lip*1.27+low.xy*.41+chip.xy*.43+fault.xy*.29;
  float hue=dot(fault,vec3(.17,.17,.07))+low.b*.204+chip.z*.17;
  return vec4(grad,max(.86*lip.x,lip.y),hue-.06);
 }
 vec2 period=vec2(.64,.325);
 vec2 a=q+.015*low.xy+.012*chip.xy;
 a/=period;
 float row=floor(a.y);
 a.x+=.49*row;
 vec2 f=fract(a)-.5;
 vec2 d=(.5-abs(f))*period;
 vec2 r=textureLod(noiseTex,(floor(a)+.5)/256.,0.).gb-.5;
 float width=.041+.023*chip.b;
 vec2 lip=1.-smoothstep(vec2(width*.08),vec2(width+footprint*.74),d);
 float depth=max(lip.y,lip.x);
 vec2 grad=sign(f)*lip* .78+r*.24+chip.xy* .14;
 float hue=dot(r,vec2(.18,.14))+low.b*.18+chip.z*.12;
 return vec4(grad,depth,hue);
}
void sculpt05(vec3 p,vec3 n,vec3 v,vec3 tint,float kind,float wet,int mode,inout vec3 albedo,inout vec3 relief,inout float rough){
 float footprint=clamp(distance(cameraPosition,p)*.0011,.0005,.15);
 int m=0;
 if(kind!=6.){
  if(kind!=0.)return;
  if(tint.r>tint.g*1.22 && p.x< -5. && tint.r>tint.b*1.39)m=2;
  else if(abs(n.y)<.55 && abs(tint.r-tint.b)<.16 && tint.g<tint.r*1.1)m=1;
  else return;
 }
 bool top=abs(n.y)>.72;
 vec3 u=(!top&&abs(n.x)>abs(n.z))?vec3(0.,0.,1.):vec3(1.,0.,0.);
 vec3 w=top?vec3(0.,0.,1.):vec3(0.,1.,0.);
 vec2 q=vec2(dot(u,p),dot(w,p));
 float fade=1.-smoothstep(.025,.093,footprint);
 if(m==0)fade=.5+.5*fade;
 vec4 h=face05(q,m,footprint);
 if(mode>=3){
  vec2 ray=vec2(dot(u,v),dot(w,v))/max(.43,dot(n,v));
  float amp=m==0?.058:m==1?.021:.009;
  q-=ray*(amp*fade)*(.27+.73*h.z);
  h=face05(q,m,footprint);
 }
 albedo*=1.+fade*(.105+h.w-.45*h.z-.12*h.z*h.z+.095*clamp(h.y,-1.,1.));
 if(mode>=2){
  vec3 g=u*h.x+w*h.y;
  relief=normalize(mix(relief,n,.26*fade)+(g-n*dot(n,g))*.86*fade);
  rough=clamp(rough+fade*(.19*h.z-.061-.05*wet),.22,.96);
 }
}
