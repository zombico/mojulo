bool choose(P a,float x,float y,float z,int id,float r,float h,Ground g){
 return r*h>47+15*rnd(id,501);
}
// Scan a quadratic centreline. Invert the long coordinate to keep the
// midrib and both edges continuous even where a leaf turns in the light.
void lamina(P a,P b,P mid,float wid,V foot,V end,float twist){
 float ux=b.x-a.x,uy=b.y-a.y;
 float bx=4*(mid.x-a.x)-2*ux,by=4*(mid.y-a.y)-2*uy;
 bool vert=abs(uy)>.76f*abs(ux);
 if(!vert){swap(a.x,a.y);swap(b.x,b.y);swap(ux,uy);swap(bx,by);}
 int rows=vert?H:W,cols=vert?W:H;
 int lo=max(0,int(ceilf(min(a.y,b.y)))),hi=min(rows-1,int(max(a.y,b.y)));
 if(lo>hi||abs(uy)<.01f)return;
 float inv=1/uy,k=clamp(by*inv,-.92f,.92f);
 float slope=ux*inv;
 // Limit bend gradually on near-diagonals to avoid an axis-change jump.
 float m=abs(slope);
 bx+=(clamp(bx,-.92f*abs(ux),.92f*abs(ux))-bx)*smooth(.45f,.75f,m);
 float dw=wid*(.96f+.36f*m*m);
 float dz=b.d-a.d,bz=4*(mid.d-a.d)-2*dz;
 V grad=end+foot*(-1);
 for(int j=lo;j<=hi;j++){
  float u=(j-a.y)*inv;
  float t=2*u/(1+k+sqrtf(sq(1+k)-4*k*u)),v=t*(1-t);
  float X=a.x+ux*t+bx*v,d=a.d+dz*t+bz*v;
  float w=dw*(1-t)*(.83f+1.22f*t+twist*(t-.46f))+.07f;
  float R=w+.51f;
  if(X+R<0||X-R>=cols||d<.01f)continue;
  int i0=max(0,int(X-R+1)),i1=min(cols-1,int(X+R));
  float scale=1/max(.68f,w);
  float turn=twist*(1.6f*t-.62f);
  V C=foot+grad*(t*(1.48f-.48f*t));
  for(int i=i0;i<=i1;i++){
   int p=vert?j*W+i:i*W+j;
   if(depth[p]<d)continue;
   float D=i-X,A=abs(D);
   float alpha=min(R-A,2*w);
   float l=D*scale;
   float gain=1.f-.14f*l;
   if(w>1.18f){
    float side=l-.24f*turn;
    float rib=max(0.f,1-abs(side)*6);
    float rim=max(0.f,1-(w-A)*1.29f);
    gain+=clamp(side*5,-1.f,1.f)*turn*.23f+.19f*rib+.23f*rim-.11f*abs(side);
    if(w>4){
     float q=side*5.3f;
     gain+=.052f-.19f*abs(q-roundf(q));
    }
   }
   V col=C*gain;
   if(alpha<.998f)col=mix(::v(screen[p]),col,sat(alpha));
   screen[p]=rgb(col);depth[p]=d;
  }
 }
}
void enrich(P a,float x,float y,float z,int id,float r,float h,Ground g){
 float wind=air(x,y),sun=shadeAt(x,y)*(.47f+.64f*gap(x,y));
 auto pop=population(x,y);float patch=ns(x*.91,y*.83)+ns(x*2.7,y*2.5)*.45;
 bool reed=pop.b[1]>.10||g.d<2.45;
 float age=sat(.18+.49*patch+.27*rnd(id,30)-.39*g.p);
 h*=.9f+sat(pop.b[0]+pop.b[1])*.33f;h*=.79+.59*patch+.36*g.p+(reed?.43:0);
 int blades=clamp(int(4+h*r*.098f),4,17);
 float detail=smooth(42,101,h*r);
 for(int j=0;j<blades;j++){
  float s=h*(.55+.58*rnd(id,j,63)),ang=2.4*j+id%31;
  float q=.15+.56*rnd(id,j,74);
  float dx=s*(q*cosf(ang)+.044*wind),dy=s*q*sinf(ang);
  P b=proj(x+dx,y+dy,z+s*(1-.39*q));
  float size=s*r;
  float twist=2*rnd(id,j,26)-1;
  float reach=.29f+.07f*twist;
  P mid=proj(x+reach*dx,y+reach*dy,z+s*(.525f-.083f*q));
  float old=sat(age+.47f*rnd(id,j,99));
  float light=rnd(id,j,93);
  V c=mix({43,93,42},{244,168,51},old);
  c=mist(c*(sun*(.76f+.61f*light))+V{3,7,15},a.d);
  V base=mix(c*.46f,mix({12,35,33},{75,42,21},old)*(.53f+.47f*sun),detail);
  V tip=mix(c*1.24f+V{22,16,1}*sun,
   mix({60,144,73},{235,160,51},sat(old*1.18f-.125f))*(sun*(.47f+.64f*light))
    +V{67,48,14}*(sun*light)+V{16,23,18},detail);
  float wid=max(.31f,size*(reed?.024f:.022f));
  lamina(a,b,mid,wid,base,tip,twist);grassN++;
  if(j||rnd(id,70)>=(.22+.47*pop.b[2]+.56*pop.b[3])||size<=14)continue;
  P head=proj(x+.65*dx,y+.65*dy,z+s*1.26);
  V stem=mix(c,tip,.41f);
  blade(mid,head,wid*.36f,max(.33f,wid*.16f),stem*.81f);
  float roll=rnd(id,744)-.5f;
  if(reed||patch<.08){
   P top=proj(x+.77f*dx+s*(.078f*roll+.014f*wind),y+.77f*dy,z+s*1.448f);
   V husk=mix({195,138,74},{255,223,151},rnd(id,271))*(.27f+.73f*sun);
   blade(head,top,wid*.33f,.18f,husk*.89f);
   // Stagger spikelets around the rachis. Short husks carry fine pale awns.
   int n=size<79?7:17;
   for(int l=0;l<n;l++){
    float t=(l+.65f*rnd(id,l,229))/n;
    float side=cosf(2.4f*l+roll*5);
    float width=(.51f+.49f*rnd(id,l,362))*(1-t*t);
    float L=.102f+.137f*width;
    float U=side*(.006f+.022f*width);
    P p={head.x+t*(top.x-head.x),head.y+t*(top.y-head.y),head.d+t*(top.d-head.d)};
    float ax=U*size+L*(top.x-head.x),ay=L*(top.y-head.y)+U*3*(top.x-head.x);
    P e={p.x+ax,p.y+ay,p.d-.007f*s};
    float rad=wid*(.25f+.25f*width);
    V glume=husk*(.84f+.27f*rnd(id,l,312)-side*.12f);
    if(n==7){blade(p,e,rad,.23f,glume);continue;}
    P node={p.x+.51f*ax,p.y+.5f*ay,p.d-.004f*s};
    blade(p,node,rad*.25f,rad,glume*.83f);
    blade(node,e,rad,.24f,glume*1.08f);
    float awn=.4f+1.24f*rnd(id,l,415);
    P hair={e.x+(ax-.46f*U*size)*awn,e.y+ay*awn,e.d};
    blade(e,hair,min(.9f,rad*.28f),.055f,glume*1.34f);
   }
  }else{
   bool white=rnd(id,42)*(pop.b[2]+pop.b[3])<pop.b[2];
   V petals=(white?V{255,234,178}:V{234,137,210})*(.28f+.72f*sun);
   for(int l=0;l<5;l++){
    float t=l*1.25664f+roll*4,X=cosf(t),Y=sinf(t);
    P p={head.x+size*.05f*X,head.y+size*(.03f*Y+.026f*roll*X),head.d-.004f-s*.014f*Y};
    ball(p,size*(.031f+.016f*abs(X)),size*(.018f+.013f*abs(Y)),petals*(1-.23f*Y),roll*.4f+X*Y*.37f);
   }
   ball({head.x,head.y,head.d-.042f*s},size*.026f,size*.016f,V{245,148,25}*sun,roll*.4f);
  }
 }
}
