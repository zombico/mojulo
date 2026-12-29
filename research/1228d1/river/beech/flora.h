bool choose(P a,float x,float y,float z,int id,float r,float h,Ground g){
 return r*h>40;
}

// Single pass, bowed spine. Interpolate the crease and the translucent margins
// in leaf coordinates so the highlights follow the wind.
template<bool vert>
inline void ribbon(P a,P m,P b,float w,V root,V top,float turn,float amount){
 if(!vert){swap(a.x,a.y);swap(m.x,m.y);swap(b.x,b.y);}
 constexpr int rows=vert?H:W,cols=vert?W:H;
 int lo=max(0,int(ceilf(min(a.y,b.y)))),hi=min(rows-1,int(floorf(max(a.y,b.y))));
 if(lo>hi||abs(b.y-a.y)<.01f)return;
 float inv=1/(b.y-a.y),u=clamp((m.y-a.y)*inv,.14f,.86f);
 float span=b.x-a.x,curve=clamp((m.x-a.x-span*u)/(u*(1-u)),-1.35f*abs(b.y-a.y),1.35f*abs(b.y-a.y));
 float bend=(m.d-a.d-(b.d-a.d)*u)/(u*(1-u));
 // Across a diagonal, use the same arc in either scanning direction.
 // Its inverse is another fractional linear function.
 float diagonal=smooth(.61f,.97f,abs(span*inv));
 float k=1;
 if(diagonal>0){
  float v=clamp((m.x-a.x)/span,.14f,.86f);
  k=clamp(v*(1-u)/(u*(1-v)),.10f,10.f);
  u+=(v-u)*.5f;
  bend+=( (m.d-a.d-(b.d-a.d)*u)/(u*(1-u))-bend)*diagonal;
 }
 float detail=amount*sat((w-1)*.45f);
 float twist=turn*.47f;
 for(int j=lo;j<=hi;j++){
  float t=(j-a.y)*inv,l=t*(1-t);
  float x=a.x+span*t+curve*l;
  float width=w;
  if(diagonal>0){
   float den=1/(1+(k-1)*t),v=k*t*den;
   x+=(a.x+span*v-x)*diagonal;
   t+=(v-t)*(.5f*diagonal);
   l=t*(1-t);
   width*=1+(.45f*(1+k*den*den)-1)*diagonal;
  }
  float r=width*((1-t)+(.99f+twist)*l)+.06f;
  float rr=max(.61f,r);
  int i0=max(0,int(ceilf(x-rr-.35f))),i1=min(cols-1,int(x+rr+.35f));
  if(i0>i1)continue;
  float d=a.d+(b.d-a.d)*t+bend*l;
  if(d<=.01f)continue;
  V col=mix(root,top,t*(1.55f-.55f*t));
  float ridge=.29f*turn*(1-1.55f*t);
  float scale=1/rr;
  float facing=1;
  if(diagonal>0 && span*inv<0 && !vert)facing=1-2*diagonal;
  int k=vert?j*W+i0:i0*W+j;
  for(int i=i0;i<=i1;i++,k+=vert?1:W){
   if(depth[k]<d)continue;
   float off=i-x,aa=rr-abs(off)+.46f;
   float s=off*scale*facing,u=s-ridge;
   float edge=s*s;edge*=edge;
   float v=.92f+.17f*turn*s+detail*(.34f*edge*edge+.23f*sat(1-abs(u)*r*.94f)
    +.14f*min(1.f,max(-1.f,9*u))*turn-.065f*sat(1-abs(abs(u)-.48f)*11));
   V c=col*v;
   if(aa<1||r<.6f)c=mix(::v(screen[k]),c,sat(aa)*sat(r*1.8f));
   depth[k]=d;screen[k]=rgb(c);
  }
 }
}

void inflorescence(P p,P base,float L,float sun,int id,bool seed,bool gold){
 float R=L*.01f;
 if(seed){
  float sway=clamp((p.x-base.x)*.43f,-9*R,9*R);
  float curl=(rnd(id,377)-.5f)*6*R;
  auto stalk=[&](float t){return P{p.x+t*(sway+curl*t),p.y-t*18*R,p.d+t*.2f*(p.d-base.d)};};
  V straw=V{226,162,68}*sun+V{9,10,16};
  blade(p,stalk(1),R*.6f,.16f,straw*.87f);
  int n=L<80?7:17+id%5;
  for(int j=0;j<n;j++){
   float t=.82f*j/n,q=(1-.65f*t)*(.58f+.53f*rnd(id,j,737)),side=j%2?1:-1;
   P a=stalk(t),b=stalk(t+.24f*q);
   b.x+=side*q*R*2.83f;
   a.d-=.0003f*j;b.d-=.0003f*j;
   P m={(a.x+b.x)*.5f,(a.y+b.y)*.5f,(a.d+b.d)*.5f};
   V c=straw*(.79f+.31f*rnd(id,j,692)-.11f*side)+V{14,19,8}*t;
   float w=max(.52f,.71f*R*q);
   blade(a,m,.18f,w,c*.83f);
   blade(m,b,w,.13f,c*1.17f);
   if(L>80)blade(b,{b.x+(b.x-a.x)*.66f,b.y-2.6f*q*R,b.d},.31f,.08f,c*1.25f);
  }
 }else{
  V bloom=(gold?V{250,227,170}:V{229,128,215})*sun;
  float theta=rnd(id,723)*6;
  for(int j=0;j<5;j++){
   float u=cosf(theta+j*1.25664f),v=sinf(theta+j*1.25664f);
   ball({p.x+u*R*5,p.y+v*R*3.4f,p.d-.002f-.001f*v},4.4f*R,2.86f*R,bloom*(1-.18f*v),.4f*u*v);
  }
  ball({p.x,p.y,p.d-.012f},2.87f*R,1.84f*R,V{248,170,37}*sun);
 }
}

void enrich(P a,float x,float y,float z,int id,float r,float h,Ground g){
 float w=air(x,y),sun=shadeAt(x,y)*(.47f+.64f*gap(x,y));
 auto pop=population(x,y);float patch=ns(x*.91,y*.83)+ns(x*2.7,y*2.5)*.45;
 bool reed=pop.b[1]>.10||g.d<2.45;
 float age=sat(.18+.49*patch+.27*rnd(id,30)-.39*g.p);
 float amount=smooth(40,90,h*r);
 h*=.9f+sat(pop.b[0]+pop.b[1])*.33f;h*=.79+.59*patch+.36*g.p+(reed?.43:0);
 int blades=clamp(int(4+h*r*.098f),4,17);
 float fog=1-expf(-.0082f*a.d);
 V airlight=mix({83,126,138},{245,194,133},fog*fog)*fog;
 float dapple=sat(.52f+ns(x*2.91f,y*2.91f)*1.32f+.39f*ns(x*8.1f,y*8.1f));
 for(int j=0;j<blades;j++){
  float s=h*(.55+.58*rnd(id,j,63)),ang=2.4*j+id%31;
  float q=.15+.56*rnd(id,j,74);
  float dx=s*(q*cosf(ang)+.044*w),dy=s*q*sinf(ang);
  P b=proj(x+dx,y+dy,z+s*(1-.39*q));
  float L=s*r,wid=max<float>(.31f,L*(reed?.024:.022));
  P mid=proj(x+.26*dx,y+.26*dy,z+s*.55);
  float tone=sat(age+.47f*rnd(id,j,99));
  float light=rnd(id,j,93),turn=rnd(id,j,811)*2-1;
  V c=mix({43,93,42},{244,168,51},tone)*(sun*(.76f+.61f*light))+V{3,7,15};
  V pigment=mix({30,89,61},{201,152,48},smooth(.1f,.74f,tone));
  float beam=sun*(.51f+.47f*dapple+.39f*light);
  V low=mix(c*.53f,V{9,31,33}+pigment*(.24f*beam),amount);
  V high=mix(c*1.24f+V{22,16,1}*sun,pigment*(beam*.94f)+V{66,62,8}*(beam*(.62f+.42f*turn))+V{7,14,23},amount);
  low=low*(1-fog)+airlight;high=high*(1-fog)+airlight;
  if(abs(b.y-a.y)>abs(b.x-a.x))ribbon<true>(a,mid,b,wid,low,high,turn,amount);
  else ribbon<false>(a,mid,b,wid,low,high,turn,amount);
  grassN++;
  if(j==0&&rnd(id,70)<(.22+.47*pop.b[2]+.56*pop.b[3])&&L>14){
   P tip=proj(x+.65*dx,y+.65*dy,z+s*1.26);
   blade(a,mid,wid*.4f,wid*.28f,low);
   blade(mid,tip,wid*.28f,max(.31f,wid*.13f),mix(low,high,.71f));
   inflorescence(tip,mid,L,sun,id,reed||patch<.08,rnd(id,42)*(pop.b[2]+pop.b[3])<pop.b[2]);
  }
 }
}
