#include "parts.h"
#include "rays.h"
using namespace build;
struct Site{string part;V at;float yaw,w,h;};
Site site[]={{"window",{-1.26,0,1.31},0,1.24,1.05},{"door",{.99,-.03,.155},0,1.13,1.1},{"post",{2.32,-1.22,0},-.42,1,1},{"bench",{-1.69,-1.21,0},.1,1.17,1},{"hydrant",{.17,-2.44,0},.39,1,1}};
Mesh meshes[6];
unsigned char letters[640*256];
void hall(){
 Mesh& m=meshes[5];
 auto face=[&](V a,V b,V c,V d,int mat){
 uint k=m.vertices.size();m.vertices.insert(m.vertices.end(),{a,b,c,d});m.faces.insert(m.faces.end(),{{k,k+1,k+2},{k,k+2,k+3}});m.materials.insert(m.materials.end(),{mat,mat});};
 auto block=[&](V a,V b,int mat){
 V x(b.x-a.x,0,0),y(0,b.y-a.y,0),z(0,0,b.z-a.z);
 face(a,a+x,a+x+z,a+z,mat);face(b,b-x,b-x-z,b-z,mat);face(a,a+z,a+z+y,a+y,mat);face(b,b-z,b-z-y,b-y,mat);
 face(a,a+y,a+x+y,a+x,mat);face(b,b-y,b-x-y,b-x,mat);};
 block({-40,-40,-.3},{40,9,0},200);
 block({-35,.258,0},{35,.44,7},201);
 for(int n=-6;n<7;n++){float x=n*3.85f-.02;
 block({x-.13f,-.12,0},{x+.13f,.27,3.66},Stone);
 for(int i=0;i<10;i++)block({x-.155f,-.15f,.37f*i},{x+.155f,.27f,.37f*i+.355f},Marble);
 block({x-.227f,-.234,0},{x+.227f,.27,.24},Granite);
 block({x-.225f,-.21,3.41},{x+.225f,.27,3.63},Marble);
 }
 for(float z:{.12f,.26f,3.58f,3.79f,4.71f})block({-35,-.08,z},{35,.27,z+.071f},Stone);
 block({-35,-.36,3.65},{35,.39,3.79},Green);
 block({-35,-.38,3.7},{35,.31,3.72},Gold);
 block({.14,-.47,0},{1.84,.28,.142},Granite);
 block({.13,-.48,.12},{1.85,.28,.158},Marble);
 block({-1.87,.17,1.31},{-.65,.23,2.66},BlueGlass);
 block({.235,.14,.17},{1.74,.24,3.05},Green);
 for(float x:{-.24f,2.86f,-2.82f}){
 block({x-.058f,-.325,2.71},{x+.058f,.27,2.78},Coal);
 block({x-.087f,-.38,2.42},{x+.087f,-.207,2.72},202);
 for(float z:{2.405f,2.695f})block({x-.118f,-.397,z},{x+.118f,-.185,z+.043f},Coal);
 }
}
int light,mode;
V key;
V colour(V p,V d,int seed){
 Hit h;if(!trace(p,d,h))return V(.46,.57,.74);
 V ng=normal(h),n=ng,q=p+d*h.ray.far;
 if(h.geom==2 && mode>=2 && mode!=4){
   const Mesh &mesh=meshes[2];Tri t=mesh.faces[h.prim];auto& ns=mesh.shading;
   if(dot(ns[t.a],ns[t.a])>.01f){
    n=norm(ns[t.a]*(1-h.u-h.v)+ns[t.b]*h.u+ns[t.c]*h.v);
    if(dot(n,ng)<0)n=-n;
   }
 }
 int m=meshes[h.geom].materials[h.prim];
 const V swatch[]={V(.027,.036,.043),V(.79,.469,.145),V(.26,.108,.032),V(.65,.046,.029),V(.87,.505,.073),V(.45,.345,.254),V(.687,.577,.44),V(.023,.111,.098),V(.006),V(.054,.117,.203),V(.048,.173,.156),V(.21),V(.88,.79,.592),V(.043,.015,.01),V(.406,.024,.013),V(.413,.151,.044),V(.16,.155,.14),V(.22),V(.4),V(.063)};
 V a=m<200?swatch[m-Coal]:V(.26,.245,.223);
 float fleck=R(int(q.x*710+q.y*937),int((q.z+q.y)*826));
 if(m==201||m==200){
 bool br=m==201;
 float y=br?q.z*9:q.y*1.65,x=q.x*(br?3.72f:1.33f)+.5f*(int(floor(y))&1);
 float k=R(floor(x),floor(y));
 a=(br?V(.31,.102,.054):V(.254,.242,.229))*(.56+.64*k+.21*fleck);
 if(frac(x)<.012||frac(y)<(br?.052:.015))a=br?V(.29,.229,.176):V(.053);
 }else if(m==Oakwood||m==Teak)a=a*(.68+.35*noise(q.x*4,q.z*336+q.y*141)+.1*fleck);
 else if(m==Label||m==Text){
 V t=q-site[2].at;float u=.5f+(t.x*cosf(site[2].yaw)+t.y*sinf(site[2].yaw))/(m==Label?.248:.326),v=.5f-(t.z-(m==Label?.608:.957))/(m==Label?.162:.072);
 if(u>=0&&u<1&&v>=0&&v<1&&letters[int(u*640)+640*int(v*256)]>100)a=m==Label?V(.02):V(.92,.78,.43);}
 V r=d-n*(2*dot(n,d));V s=q+ng*.001f;
 float ao=0;
 for(int i=0;i<3;i++){V l=norm(n+norm(V(R(seed,4*i)-.5,R(seed,4*i+1)-.5,R(seed,4*i+2)-.5)));ao+=blocked(s,l,.64)?.13f:.3333f;}
 V sky=light?V(.195,.243,.385):V(.41,.496,.62);
 V result=a*(sky*(.8f+.36f*n.z)*ao);
 if(m==BlueGlass||m==Jade)result+=light?V(1.95,.893,.291)*(.87+.12*cos(q.x*40)):V(.093,.172,.29)*(.5+sat(r.z));
 if(m==202)return light?V(4,2.52,1.2):V(.427,.345,.2);
 bool metal=m==Gold||m==Coal||m==Red||m==Post||m==Yellow;
 auto shine=[&](V l,V radiance,float dist){
 float dotNL=dot(n,l);if(dotNL<=0||blocked(s,l,dist))return;
 float hi=powf(sat(dot(r,l)),metal?29:9)*(metal?.56f:.021f);
 result+=radiance*(a*dotNL+V(hi));};
 if(!light)shine(key,{1.87,1.48,1.01},100);
 else for(float x:{-.24f,2.86f,-2.82f}){V t=V(x,-.48,2.52)-q;float l=len(t);shine(norm(t),V(2.35,1.31,.54)/(.31+l*l),l-.005);}
 if(metal)result+=V(.121,.173,.254)*(ao*sat(r.z+.225f)*(.325f+powf(1-sat(-dot(n,d)),3)));
 return result;
}
// Circular chord error in projected pixels. Round up to an even side count.
int ringSides(float radius,float error){
 if(!(error>0 && radius>0))throw invalid_argument("Invalid ring");
 float ratio=min(1.f,error/radius);
 int n=ceil(3.141592653589793/(2*asin(sqrt(double(ratio)*.5))));
 return max(8,n+(n%2));
}
int main(int argc,char**argv){
 if(argc!=7)return 1;
 string order=argv[1];int view=atoi(argv[2]);light=atoi(argv[3]);int w=atoi(argv[4]),height=w*9/16,ss=atoi(argv[5]);key=norm({.96,-.44,.105});
 mode=atoi(argv[1]);order="22222";
 if(view<0||view>2||mode<0||mode>5||ss<1||w<16)return 2;
 float distance[]={1.60f,3.3f,8.7f};
 float dist=distance[view];
 V dir=norm(V(.52,-1,0));
 V focus=site[2].at+V(0,0,.691);
 V o=focus+dir*dist+V(0,0,.49);
 V a=norm(focus-o),b=norm(cross(a,{0,0,1})),c=cross(b,a);
 float lens=1.23;
 float radiusPx=.327f*height*lens/(dist-.327f);
 int adaptive=ringSides(radiusPx,.5f);
 int sides=mode==0?0:mode==3?160:mode>=4?28:adaptive;
 ifstream f("type.raw",ios::binary);f.read((char*)letters,sizeof letters);assert(f);
 device=rtcNewDevice("threads=3");rtcSetDeviceErrorFunction(device,fatal,nullptr);world=rtcNewScene(device);hall();
 for(int i=0;i<=5;i++){
 Mesh&m=meshes[i];if(i<5){auto&a=site[i];m=place(construct(a.part,order.at(i)-'0',sides),a.at,a.yaw,a.w,1,a.h);}
 addTris(world,i,m.vertices.data(),12,m.vertices.size(),m.faces.data(),m.faces.size());}
 rtcCommitScene(world);
 cout<<view<<","<<mode<<","<<radiusPx<<","<<sides<<","<<meshes[2].faces.size()<<endl;
  vector<unsigned char> pixels(w*height*3);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<height;j++)for(int i=0;i<w;i++){
 int id=i+j*w;V total;
 for(int k=0;k<ss;k++){
 float x=(i+frac(.75487766f*k+R(id,891))-w*.5f)/height,y=(height*.5f-j-frac(.5698403f*k+R(id,225)))/height;
 total+=colour(o,norm(a*lens+b*x+c*y),id*ss+k);}
 auto map=[&](float v){v*=1.24/ss;return uint8_t(sat(powf(v/(v+.81f),.472f))*255+.5f);};
 pixels[id*3]=map(total.x);pixels[id*3+1]=map(total.y);pixels[id*3+2]=map(total.z);}
 ofstream out(argv[6],ios::binary);out<<"P6\n"<<w<<" "<<height<<"\n255\n";out.write((char*)pixels.data(),pixels.size());}
