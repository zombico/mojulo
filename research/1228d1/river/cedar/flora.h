bool choose(P a,float x,float y,float z,int id,float r,float h,Ground g){
 return r*h>50 || (r*h>39 && rnd(id,70)<.35f);
}
// A folded leaf, with the vein and two facets tapering together.
void lamina(P a,P b,float w,float q,V A,V B,float roll,float sun,bool join=false){
 float X=b.x-a.x,Y=b.y-a.y;
 bool vert=abs(Y)>=abs(X);
 float side=vert?(Y>0?-1:1):(X<0?-1:1);
 if(!vert){swap(a.x,a.y);swap(b.x,b.y);swap(X,Y);}
 if(join && abs(Y)>.1f){
  float extend=min(.56f*w/abs(Y),.4f);
  a.x-=extend*X;a.y-=extend*Y;a.d-=extend*(b.d-a.d);
  X*=1+extend;Y*=1+extend;
 }
 if(Y<0){swap(a,b);swap(q,w);swap(A,B);X=-X;Y=-Y;}
 if(Y<.001f)return;
 int ymax=vert?H:W,xmax=vert?W:H;
 int j0=max(0,int(ceilf(a.y))),j1=min(ymax-1,int(b.y));
 if(j0>j1)return;
 float inv=1/Y;
 for(int j=j0;j<=j1;j++){
  float u=(j-a.y)*inv,r=w+(q-w)*u,x=a.x+u*X,d=a.d+(b.d-a.d)*u;
  float rr=max(.68f,r),iv=1/rr;
  int i0=max(0,int(ceilf(x-rr-.42f))),i1=min(xmax-1,int(x+rr+.42f));
  V c=mix(A,B,u);
  float power=sat((r-1)*.43f);
  for(int i=i0;i<=i1;i++){
   int k=vert?j*W+i:i*W+j;
   if(depth[k]<d)continue;
   float t=(i-x)*side,s=t*iv,o=rr-abs(t);
   float gain=.94f+roll*(s<0?-.15f:.15f)+s*.065f;
   float vein=sat(1-abs(t-.12f*r*roll));
   float rim=sat(1.64f-o)*(s<0?1:.38f);
   float hi=power*(.46f*vein+rim)*sun;
   V col=c*gain+V{81,62,23}*hi;
   paint(k,d,col,sat(o+.52f)*min(1.f,r*1.9f));
  }
 }
}
void plume(P tip,P mid,float sz,float sun,int id){
 float vx=.16f*(tip.x-mid.x)+(.14f*rnd(id,64)-.07f)*sz,vy=-.202f*sz;
 float vd=(tip.d-mid.d)*.23f;
 V amber=V{204,134,48}*sun+V{7,9,14};
 auto stem=[&](float t){return P{tip.x+t*vx,tip.y+vy*t,tip.d+t*vd};};
 blade(tip,stem(1.1f),sz*.007f,.24f,amber);
 int n=clamp(int(8+sqrtf(sz)*.64f),10,21);
 for(int j=0;j<n;j++){
  float t=.87f*j/n;
  float face=sin(2.4f*j+id%17);
  float spread=(.6f+.46f*rnd(id,j,66))*(1-.48f*t);
  P p=stem(t),m=stem(t+.12f),b=stem(t+.22f);
  m.x+=face*spread*sz*.017f;
  b.x+=face*spread*sz*.028f;
  float wd=sz*.0084f*spread;
  V c=amber*(.78f+.54f*rnd(id,j,111))+V{23,30,22}*sun;
  blade(p,m,.26f,wd,c*.81f);blade(m,b,wd,.23f,c);
  if(sz>86){
   P e=stem(t+.29f+.24f*rnd(id,j,24));
   e.x+=face*spread*sz*.048f;
   blade(b,e,min(.69f,wd),.12f,c*1.19f);
  }
 }
}
void enrich(P a,float x,float y,float z,int id,float r,float h,Ground g){
 float w=air(x,y),sun=shadeAt(x,y)*(.47f+.64f*gap(x,y));
 auto pop=population(x,y);float patch=ns(x*.91,y*.83)+ns(x*2.7,y*2.5)*.45;
 bool reed=pop.b[1]>.10||g.d<2.45;
 float age=sat(.18+.49*patch+.27*rnd(id,30)-.39*g.p);
 h*=.9f+sat(pop.b[0]+pop.b[1])*.33f;h*=.79+.59*patch+.36*g.p+(reed?.43:0);
 int blades=clamp(int(4+h*r*.098f),4,17);
 for(int j=0;j<blades;j++){
  float s=h*(.55+.58*rnd(id,j,63)),ang=2.4*j+id%31;
  float q=.15+.56*rnd(id,j,74);
  float dx=s*(q*cosf(ang)+.044*w),dy=s*q*sinf(ang);
  P b=proj(x+dx,y+dy,z+s*(1-.39*q));
  P mid=proj(x+.26*dx,y+.26*dy,z+s*.55);
  float size=s*r;
  float wid=max<float>(.31f,size*(reed?.024:.022));
  float dry=sat(age+.47f*rnd(id,j,99)-.095f*reed);
  float light=sun*(.64f+.53f*rnd(id,j,93));
  float roll=rnd(id,j,72)*2-1;
  V c=mist(mix({28,104,67},{231,158,43},dry)*light+V{3,7,15},a.d);
  V root=mix({9,39,40},{71,42,22},dry)*(.50f+.49f*sun);
  V edge=mix({127,196,68},{247,180,63},dry)*light+V{19,13,10};
  int count=2*clamp(int(2.2f+5*s+1.6f*q),3,6);
  bool upright=true;
  P prev=a;
  V prevC=root;
  float prevR=wid*.83f;
  for(int i=1;i<=count;i++){
   float t=float(i)/count,tt=t*t;
   float off=.04f*t+.96f*tt;
   float rise=t*(1.2f+.39f*q)-tt*(.2f+.78f*q)+.31f*q*tt*(1-t);
   P cur=i==count?b:proj(x+off*dx,y+off*dy,z+s*rise);
   float radius=wid*(.83f+.5f*t-1.33f*tt)*(1+.21f*roll*t)+.055f;
   V col=mix(mix(root,c,smooth(.036f,.69f,t)),edge,smooth(.54f,1,t));
   bool vertical=abs(cur.y-prev.y)>=abs(cur.x-prev.x);
   lamina(prev,cur,prevR,radius,prevC,col,roll,sun,i>1 && vertical!=upright);
   upright=vertical;
   prev=cur;prevC=col;prevR=radius;
  }
  grassN++;
  if(j==0&&rnd(id,70)<(.22+.47*pop.b[2]+.56*pop.b[3])&&size>14){
   P tip=proj(x+.65*dx,y+.65*dy,z+s*1.26);
   P node=proj(x+.26*dx,y+.26*dy,z+s*(.55f+.039f*q));
   lamina(node,tip,wid*.31f,max(.42f,wid*.14f),c*.76f,c*1.27f,roll,sun);
   if(reed||patch<.08)plume(tip,mid,size,sun,id);
   else{
    V bloom=(rnd(id,42)*(pop.b[2]+pop.b[3])<pop.b[2]?V{255,235,169}:V{236,152,237})*sun;
    for(int l=0;l<5;l++){
     float a=l*1.25664f+id%13,xx=cosf(a),yy=sinf(a);
     ball({tip.x+.052f*size*xx,tip.y+.039f*size*yy,tip.d-.003f},.043f*size,.029f*size,bloom*(1-.21f*yy),.45f*xx*yy);
    }
    ball({tip.x,tip.y,tip.d-.004f-.043f*size/sc},size*.025f,size*.021f,V{252,167,41}*sun);
   }
  }
 }
}
