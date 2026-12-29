#include "palette.h"
#include "intersect.h"
const float pi=3.14159265;
V operator-(V a,V b){return {a.r-b.r,a.g-b.g,a.b-b.b};}
V operator*(V a,V b){return {a.r*b.r,a.g*b.g,a.b*b.b};}
float dot(V a,V b){return a.r*b.r+a.g*b.g+a.b*b.b;}
V cross(V a,V b){return {a.g*b.b-a.b*b.g,a.b*b.r-a.r*b.b,a.r*b.g-a.g*b.r};}
float len(V a){return sqrtf(dot(a,a));}
V unit(V v){return v*(1/max(len(v),1e-12f));}
V grey(float a){return V{a,a,a};}
V up{0,0,1},one{1,1,1};
bool loft,detail;
unsigned char letter[3][112][1000];
float ink(int id,float x,float y,float size){
 int i=int(500+100*x/size),j=int(56-100*y/size);
 return (unsigned(i)<1000&&unsigned(j)<112)?letter[id][j][i]/255.f:0;
}
struct MeshNormals{V n,s[3];};
vector<MeshNormals> normals;
struct Surface{V col;char tag;string name;};
vector<Surface> surfaces;
void prepare(string name){
 ifstream("type.bin",ios::binary).read((char*)letter,sizeof letter);build(name);loft=name=="loft";
 ifstream f(name+".keys");string k;
 while(f>>k){
  auto srgb=[&](int x){return powf(stoi(k.substr(x,2),nullptr,16)/255.f,2.2f);};
  surfaces.push_back({{srgb(0),srgb(2),srgb(4)},k[6],k});
 }
 if (surfaces.empty()) throw runtime_error("Missing material keys. Copy brief/*.keys beside the mesh files.");
 for (const auto &tri:tris) if (tri.mat<0 || tri.mat>=surfaces.size()) throw runtime_error("Invalid material index");
 using Key=array<int,4>;map<Key,vector<int>> adj;
 normals.resize(tris.size());
 auto key=[](V v,int m)->Key{return {int(round(v.r*3000)),int(round(v.g*3000)),int(round(v.b*3000)),m};};
 for(int i=0;i<(int)tris.size();i++){
  auto t=tris[i];normals[i].n=unit(cross(t.b-t.a,t.c-t.a));
  for(auto v:{t.a,t.b,t.c})adj[key(v,t.mat)].push_back(i);
 }
 for(int i=0;i<(int)tris.size();i++){
  auto t=tris[i];int j=0;
  for(auto v:{t.a,t.b,t.c}){
   V sum={},n=normals[i].n;
   for(int p:adj[key(v,t.mat)]){
    auto a=tris[p];V b=normals[p].n;float c=dot(n,b);if(abs(c)<.86f)continue;
    V x=a.a-v,y=a.b-v,z=a.c-v;
    if(len(x)<.0004f)x=z;else if(len(y)<.0004f)y=z;
    float angle=acosf(clamp(dot(unit(x),unit(y)),-1.f,1.f));
    sum=sum+b*copysignf(angle,c);
   }
   normals[i].s[j++]=len(sum)>1e-5f?unit(sum):n;
  }
 }
}
thread_local unsigned seed;
float randf(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return (seed>>8)/16777216.f;}
V side(V n){return unit(cross(n,abs(n.b)>.91?V{0,1,0}:up));}
V hemi(V n,float x,float y){
 V u=side(n),v=cross(n,u);float a=y*2*pi;
 return (u*cosf(a)+v*sinf(a))*sqrtf(x)+n*sqrtf(1-x);
}
struct Hit{V p,n,g;int m;};
bool hit(V o,V d,Hit& h,float t=500){
 int id=cast(o,d,t);
 if(id<0){
  if(loft||d.b>=0)return false;
  float dist=(.004f-o.b)/d.b;if(dist<=eps||dist>=t)return false;
  h={o+d*dist,up,up,-1};return true;
 }
 auto tr=tris[id];auto ns=normals[id];V p=o+d*t;
 V a=tr.b-tr.a,b=tr.c-tr.a,r=p-tr.a;
 V area=cross(a,b);float w=1/max(dot(area,area),1e-19f);
 float y=dot(cross(r,b),area)*w,z=dot(cross(a,r),area)*w;
 V n=unit(ns.s[0]*(1-y-z)+ns.s[1]*y+ns.s[2]*z);
 float sign=dot(d,ns.n)>0?-1:1;
 h={p,n*sign,ns.n*sign,int(tr.mat)};if(dot(d,h.n)>=0)h.n=h.g;
 return true;
}
struct BSDF{V albedo,f0;float rough;bool glass=false;};
float grain(float u,float v){
 float w=v+.17f*fb(u*.45,v,1.2,5,4)+.016f*fb(u*.2,v,.14,9,3);
 return .3f*fb(u*.19,v,1.2,9,3)+.21f*fb(u*.067,w,.22,11,4)+.27f*fb(u*.026,w,.037,3,3)+.09f*fb(u*.051,w,.008,20,2)+.058f*sinf(w*70+2*sinf(w*43));
}
float pebble(float x,float y){
 int i=floorf(x),j=floorf(y);float a=10,b=10;
 for(int l=j-1;l<=j+1;l++)for(int k=i-1;k<=i+1;k++){
  float r=sq(x-k-.1f-.8f*rnd(k,l,7))+sq(y-l-.1f-.8f*rnd(k,l,8));
  if(r<a)b=a,a=r;else b=min(r,b);
 }
 return smooth(0,.29,sqrtf(b)-sqrtf(a))*.55f+noise(x,y,.92f,51)*.36f+noise(x,y,.27f,18)*.18f;
}
BSDF material(Hit& h,V view,bool close){
 V p=h.p,n=h.n;float x=p.r,y=p.g,z=p.b;
 if(h.m<0){
  float a=x*.91f+y*.42f,b=y*.91f-x*.42f;
  float g=detail&&close?grain(a,b):0;
  if(close&&detail)h.n=unit(n+V{-.012f,.025f,0}*(g*4));
  return {V{.062,.039,.029}*(1+g*1.5f),grey(.034),.52f+g*.15f};
 }
 auto& s=surfaces[h.m];V color=s.col;
 if(loft){
  if(s.tag=='F'){
   bool floor=z<.005f&&z>-.02f;
   float g=detail&&close?grain(6*(floor?y:x+z),6*(floor?x:y+z)):0;
   return {color*V{.70,.86,1}*(1+g*1.23f),grey(.036),float((floor?.31:.43)+.18*g)};
  }
  if(s.tag=='V'||(h.m>=30&&h.m<=34))return {color*.79,grey(.031),.49};
  if(s.name=="324455")return {color*.073,grey(.067),.12};
  if(s.name=="2b2926")return {color*.35,grey(.06),.39};
  return {color*.84,grey(.029),.67};
 }
 float u=x-.99f*y,v=z+(.73f*x+y)*abs(n.b);
 if(s.tag=='M'){
  if(detail&&close&&h.m==4&&y<-2.01&&x<-.8){
   float t=ink(0,x+1.55f,z-6.19f,.238f);
   if(t>0)return {grey(.026),grey(.045),.37};
  }
  float abrasion=0;
  if(detail&&close){
   abrasion=.72f*fb(u*.05,v,.017,13,3)+.25f*fb(u,v,.023,18,2);
   h.n=unit(n+(up-n*n.b)*(.062f*abrasion));
  }
  return {color*.039f,color*(.87f+abrasion*.19f),float((h.m==0?.31:h.m==1?.205:.285)+.086*abrasion)};
 }
 if(s.tag=='L'){
  float g=.5f;
  if(close&&detail){
   float a=(x-y*.83f)*12,b=z*14;
   a+=.67f*noise(a,b,1.42,3);b+=.43f*noise(a,b,2.33,5);
   g=pebble(a,b); V tang=unit(cross(up,n));
   h.n=unit(n+(tang*(g-pebble(a+.11,b))+up*(g-pebble(a,b+.11)))*1.5f);
  }
  return {V{.536,.105,.021}*(.34f+g*1.17f),grey(.036f),.59f-.27f*g};
 }
 if(s.tag=='G'){
  if(s.name=="241b27G"){
   float X=x-1.37f,Z=z-3.26f;
   h.n=unit({.32f*X,-1,.32f*Z});
   float a=X-view.r*.70f,b=Z-view.b*.70f,r=hypotf(a,b),ang=atan2f(b,a);
   float iris=smooth(.56f,.575f,r*cosf(remainderf(ang,pi*.25f)));
   float ring=.5f+.5f*cosf(48*r);
   return {V{.014,.028,.030}*(.03f+iris*(.36f+.21f*ring+.16f*cosf(8*ang+5*r)+.59f*sq(sat((1.67f-r))))),V{.045,.097,.112},.094,true};
  }
  return {color*.23,V{.064,.085,.094},.114,true};
 }
 if(detail&&close&&y<-5.53f&&y>-5.95f&&n.g<-.94){
  float X=x-1.37f,Z=z-3.26f,R=hypotf(X,Z);
  float top=ink(0,atan2f(X,Z)*R,R-2.529f,.179f);
  float bottom=ink(1,atan2f(X,-Z)*R,2.53f-R,.143f);
  float id=ink(2,atan2f(-Z,X)*R,R-2.53f,.112f);
  if(max({top,bottom,id})>.4f)return {V{.77,.72,.61},grey(.027),.43};
 }
 float t=detail&&close?fb(u,v,.018,31,2):0;
 if(s.tag=='P')return {color*(1.24f+t*.37f),grey(.059),.45f+t*.12f};
 return {color,grey(.04),.54};
}
struct Lamp{V center,U,Vv,n,col;float area;};
Lamp lights[4];
void lamp(int i,V c,V aim,float w,float h,V color){
 V n=unit(aim-c),x=side(n),y=cross(n,x);
 lights[i]={c,x*(w/2),y*(h/2),n,color,w*h};
}
V sun=unit({1,-.56,.46});
void rig(){
 if(loft){
  lamp(0,{5.08,0,2.48},{0,0,2.48},7.89,3.78,{1.25,1.67,2.3});
  lamp(1,{1.7,-1.36,3.013},{1.7,-1.36,0},.38,.38,{28,12.8,4.5});
  lamp(2,{1.7,1.36,3.013},{1.7,1.36,0},.38,.38,{28,12.8,4.5});
  lamp(3,{-2,-2,3.5},{2,1,1.2},3.2,1.6,grey(5));
 }else{
  lamp(0,{-11,-7,14},{0,0,3},9,12,{10,8.75,7.6});
  lamp(1,{8,6,11},{2,0,3},4.3,12,{7.5,10.6,14});
  lamp(2,{12,-17,10.5},{0,-3,4},10,8,{1.67,1.90,2.14});
  lamp(3,{-6,-19,10},{0,0,4},21,16,grey(3.15));
 }
}
float card(Lamp& l,V p,V d,float& t,int i){
 float c=dot(l.n,d);if(c>-.0001)return 0;t=dot(l.center-p,l.n)/c;if(t<eps)return 0;
 V q=p+d*t-l.center;
 float x=dot(q,l.U)/dot(l.U,l.U),y=dot(q,l.Vv)/dot(l.Vv,l.Vv);
 if(max(abs(x),abs(y))>1)return 0;
 if(i==2 && !loft && (abs(x-.31f)<.039f||abs(x+.37f)<.023f||abs(y-.23f)<.032f))return .02;
 return .85f+.15f*y;
}
struct Layers{V L[4];V bounce;};
void addLight(Layers& out,int i,V energy,bool bounce){
 out.L[i]=out.L[i]+energy;if(bounce&&i!=3)out.bounce=out.bounce+energy;
}
V solar{8.8,6.34,3.90};
void direct(Layers& out,Hit h,BSDF s,V throughput,bool bounce,float a,float b){
 V p=h.p+h.g*eps,albedo=throughput*s.albedo*(1/pi);
 if(loft){
  V d=unit(sun+V{0,a-.5f,b-.5f}*.025f);
  float f=dot(h.n,d);
  if(f>0&&clearRay(p,d))addLight(out,1,albedo*solar*f,bounce);
 }
 for(int i=0;i<4;i++){
  Lamp& l=lights[i];V q=l.center+l.U*(2*a-1)+l.Vv*(2*b-1)-p;
  float dist=len(q);V d=q*(1/dist);
  float c=dot(h.n,d)*sat(-dot(l.n,d));if(c<=0)continue;
  float weight=c*l.area/(dist*dist);
  if(weight>0&&clearRay(p,d,dist-eps)){
   int k=loft&&i==1?2:i;
   V contribution=albedo*l.col*min(weight,5.f);
   if(loft&&i==0&&p.r>5)continue;
   addLight(out,k,contribution,bounce);
  }
 }
}
void shade(Layers& out,V o,V d,float a,float b,float c,float e){
 Hit h;
 if(!hit(o,d,h)){
  out.L[0]=out.L[0]+(loft?V{2.35,2.54,2.91}:V{.009,.011,.014});
  out.L[3]=out.L[3]+grey(.22);return;
 }
 V v=d*(-1);BSDF s=material(h,v,true);V p=h.p+h.g*eps;
 if(loft && h.m>=0 && (surfaces[h.m].tag=='V'||(h.m>=30&&h.m<=34))){
  if(clearRay(h.p+sun*.001,sun))out.L[1]=out.L[1]+solar*s.albedo*(.13f*sat(-dot(h.n,sun)));
  out.L[0]=out.L[0]+s.albedo*.24f;
 }
 if(loft&&h.m==42)out.L[2]=out.L[2]+V{9,4.4,1.6};
 direct(out,h,s,one,false,a,b);
 out.L[3]=out.L[3]+s.albedo*.41f+s.f0*.5f;
 if(loft&&h.p.r>5)out.L[0]=out.L[0]+s.albedo*.43+V{.31,.38,.48};
 // Importance-sampled reflection, with a second, displaced coating response for the objective.
 float r=s.rough*s.rough;
 float m=sq(r)*c/(1-c+sq(r)*c);
 V half=hemi(h.n,m,e),rd=half*(2*dot(v,half))-v;
 float nv=sat(dot(h.n,v)),nl=sat(dot(h.n,rd));
 if(nl>0){
  float f=powf(1-sat(dot(v,half)),5);
  V F=mix(s.f0,one,f)*min(1.5f,sat(dot(v,half))/(nv+.035f)*nl/(nl*(1-.5f*r)+.5f*r));
  Hit g;bool covered=hit(p,rd,g);
  float limit=covered?len(g.p-p):1000;
  if(covered){
   auto t=material(g,rd*(-1),false);
   direct(out,g,t,F,true,randf(),randf());
   if(loft&&g.m==42)addLight(out,2,F*V{10,5,1.9},true);
  }else{
   addLight(out,0,F*(loft?V{2.35,2.54,2.91}:V{.031,.033,.035}),false);
  }
  for(int i=0;i<4;i++){
   if(loft&&i==0)continue;
   auto& l=lights[i];float t=1000;float w=card(l,p,rd,t,i);
   if(w>0&&t<limit)addLight(out,(loft&&i==1)?2:i,l.col*F*w,false);
   if(!loft&&h.m==16){
    V nn=unit({(p.r-1.37f)*(-.62f),-1,(p.b-3.26f)*(-.62f)});
    V r2=nn*(2*dot(v,nn))-v;
    float q=card(l,p,r2,t,i);
    if(q>0)addLight(out,i,V{.012,.004,.026}*l.col*q,false);
   }
  }
 }
 // Diffuse paths retain their source label through each reflection.
 V path=s.albedo;
 for(int j=0;j<(loft?3:1);j++){
  if(max({path.r,path.g,path.b})<.006f)break;
  V dir=hemi(h.n,randf(),randf());
  if(!hit(p,dir,h))break;
  BSDF mat=material(h,dir*(-1),false);
  direct(out,h,mat,path,true,randf(),randf());
  path=path*mat.albedo;p=h.p+h.g*eps;
 }
}
float fract(float x){return x-floorf(x);}
int main(int argc,char**argv){
 if(argc<8){cerr<<"render camera|loft width samples detail optics pose outfile\n";return 1;}
 prepare(argv[1]);rig();
 int width=atoi(argv[2]),height=width*9/16,spp=atoi(argv[3]),pose=atoi(argv[6]);
 detail=atoi(argv[4]);bool optics=atoi(argv[5]);
 V eye{-13,-26,10.2},aim{.12,-1.8,4.05};float fov=.775,ap=.212,focus=26.6;
 if(pose){eye={9,-19,6.75};aim={1,-3,4};fov=.96;focus=16.4;}
 if(loft){eye={-3.37,-3.33,1.57};aim={1.31,.99,1.69};fov=1.54;ap=.024;focus=5.24;
 if(pose){eye={-1.5,-2.96,1.4};aim={3.81,-.2,1.23};fov=1.16;focus=5.4;ap=.048;}}
 V forward=unit(aim-eye),right=unit(cross(forward,up)),high=cross(right,forward);if(!optics)ap=0;
 vector<Layers> field(width*height);
 double t=omp_get_wtime();
 #pragma omp parallel for schedule(dynamic,1)
 for(int y=0;y<height;y++)for(int x=0;x<width;x++){
  seed=hash2(x,y,17)|1;Layers &L=field[y*width+x];float start[8];for(auto& a:start)a=randf();
  for(int i=0;i<spp;i++){
   float u=fract(start[0]+i*.754877666),w=fract(start[1]+i*.56984029);
   float a=fract(start[2]+i*.43844719),b=fract(start[3]+i*.3281732),c=fract(start[4]+i*.643289),e=fract(start[5]+i*.236068);
   float A=randf()*2*pi;
   V offset=(right*cosf(A)+high*sinf(A))*(ap*sqrtf(randf()));
   V v=forward+(right*(x+u-width*.5f)+high*(height*.5f-y-w))*(fov/width);
   shade(L,eye+offset,unit(v*focus-offset),a,b,c,e);
  }
  for(auto& k:L.L)k=k*(1.f/spp);L.bounce=L.bounce*(1.f/spp);
 }
 ofstream out(argv[7],ios::binary);out.write((char*)field.data(),field.size()*sizeof(Layers));
 cout<<argv[7]<<" "<<width<<"x"<<height<<" "<<spp<<" spp "<<omp_get_wtime()-t<<" s\n";
}
