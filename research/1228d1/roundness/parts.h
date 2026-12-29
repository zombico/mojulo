#pragma once
#include<cmath>
#include<vector>
#include<map>
#include<cassert>
#include<cstdint>
#include<iostream>
#include<fstream>
#include<algorithm>
#include<tuple>
#include<string>
#include<cstdio>

using namespace std;
using uint=unsigned;
using Ptr=void*;
struct V{
 float x=0,y=0,z=0;
 constexpr V(){}
 constexpr V(float a):x(a),y(a),z(a){}
 constexpr V(float a,float b,float c):x(a),y(b),z(c){}
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator*(float a)const{return {x*a,y*a,z*a};}
 V operator/(float a)const{return *this*(1/a);}
 V operator-()const{return {-x,-y,-z};}
 V&operator+=(V a){*this=*this+a;return *this;}
};
inline V operator*(float f,V v){return v*f;}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V a){return sqrtf(dot(a,a));}
inline V norm(V a){return a/max(len(a),1e-9f);}
inline V mix(V a,V b,float v){return a+(b-a)*v;}
inline float sat(float x){return min(1.f,max(0.f,x));}
inline float sq(float x){return x*x;}
inline float frac(float v){return v-floorf(v);}
inline float sm(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
inline uint hash1(uint x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;return x^(x>>16);}
inline float R(int x,int y=0,int z=0){return (hash1(72961u*x+127457u*y+z*13919u)>>8)*(1.f/16777216);}
inline float noise(float x,float y){
 int i=floorf(x),j=floorf(y);float u=sm(0,1,x-i),v=sm(0,1,y-j);
 return (1-v)*((1-u)*R(i,j)+u*R(i+1,j))+v*((1-u)*R(i,j+1)+u*R(i+1,j+1));}
struct Tri{uint a,b,c;};
namespace build {
enum {Coal=151,Gold,Teak,Post,Yellow,Stone,Marble,Green,Dark,BlueGlass,Jade,Flare,Label,Text,Red,Oakwood,Granite,Zinc,Tile,Oxide};


// Object space in metres. The host owns the destination and each placement.
struct Mesh {vector<V> vertices;vector<Tri> faces;vector<int> materials; vector<V> shading;};
inline Mesh construct(string kind,int tier,int roundSides=0){
 if(tier<0||tier>2)throw invalid_argument("Invalid tier");
 Mesh result;
 auto quad=[&](V a,V b,V c,V d,int m){
  uint k=result.vertices.size();result.vertices.insert(result.vertices.end(),{a,b,c,d});
  result.shading.resize(k+4);result.faces.insert(result.faces.end(),{{k,k+1,k+2},{k,k+2,k+3}});
  result.materials.insert(result.materials.end(),{m,m});};
constexpr V X(1,0,0),Y(0,1,0),Z(0,0,1);
constexpr float pi=3.14159265f;
auto box=[&](V a,V b,int m){
 V X={b.x-a.x,0,0},Y={0,b.y-a.y,0},Z={0,0,b.z-a.z};
 quad(a,a+X,a+X+Z,a+Z,m);quad(b,b-X,b-X-Z,b-Z,m);
 quad(a,a+Z,a+Z+Y,a+Y,m);quad(b,b-Z,b-Z-Y,b-Y,m);
 quad(a,a+Y,a+X+Y,a+X,m);quad(b,b-Y,b-Y-X,b-X,m);};
auto line=[&](V a,V b,float rad,int mat,int n=8){
 if(tier==1)n=max(4,(n+1)/2);
 V d=norm(b-a),x=norm(cross(d,abs(d.z)>.9?Y:Z)),y=cross(d,x);
 V p=x*rad;
 for(int j=1;j<=n;j++){float t=j*(2*pi/n);V q=(x*cosf(t)+y*sinf(t))*rad;
 quad(a+p,b+p,b+q,a+q,mat);p=q;}};
auto sweep=[&](auto point,int segments,float r,int mat,int sides=6){
 if(tier==1){segments=max(1,(segments+1)/2);sides=max(4,sides-2);}
 V d=norm(point(1.f/segments)-point(0)),u=norm(cross(d,abs(d.z)>.91?Y:Z));
 V prev[24];
 for(int i=0;i<=segments;i++){
 float t=float(i)/segments;V p=point(t),f=norm(point(min(1.f,t+.002f))-point(max(0.f,t-.002f)));
 V v=norm(cross(f,u));u=cross(v,f);V here[24];
 for(int j=0;j<sides;j++){float a=2*pi*j/sides;here[j]=p+(u*cosf(a)+v*sinf(a))*r;}
 for(int j=0;j<sides&&i;j++){int k=(j+1)%sides;quad(prev[j],prev[k],here[k],here[j],mat);}
 copy(here,here+sides,prev);
 }};
auto turn=[&](V o,V axis,initializer_list<pair<float,float>> profile,int m,int n=24){
 bool curved=kind=="post" && n>=32 && tier==2;
 if(curved&&roundSides)n=roundSides;
 if(tier==1)n=max(5,(n+1)/2);
 V x=norm(cross(axis,abs(axis.z)<.96?Z:Y)),y=cross(axis,x);
 auto ring=[&](float r,float h,int i){float t=i*(2*pi/n);return o+axis*h+(x*cosf(t)+y*sinf(t))*r;};
 float a=0,b=0;bool first=true;
 for(auto [z,r]:profile){if(!first)for(int i=0;i<n;i++){
   quad(ring(b,a,i),ring(b,a,i+1),ring(r,z,i+1),ring(r,z,i),m);
   // Use the surface derivative around the ring. Separate strips keep crisp steps.
   if(curved && roundSides){
    auto N=[&](int j){float t=j*(2*pi/n);return norm((x*cosf(t)+y*sinf(t))*(z-a)+axis*(b-r));};
    size_t k=result.vertices.size()-4;
    result.shading[k]=result.shading[k+3]=N(i);
    result.shading[k+1]=result.shading[k+2]=N(i+1);
   }
 }
 a=z;b=r;first=false;}};
auto disk=[&](V o,V d,float r,float h,int mat,int n=12){
 turn(o,d,{{0,r},{h,r},{h,.0001f}},mat,n);};
auto inset=[&](V o,float w,float h,float gap,float depth,int m){
 for(float k:{-1.f,1.f}){
 V a=o+X*((w-gap)*k*.5f),b=o+Z*((h-gap)*k*.5f);
 box(a-V(gap/2,depth,h/2),a+V(gap/2,0,h/2),m);
 box(b-V(w/2,depth,gap/2),b+V(w/2,0,gap/2),m);}};
auto loop=[&](V a,V u,V v,float r,int m,int count=14){
 sweep([=](float t){return a+u*cosf(2*pi*t)+v*sinf(2*pi*t);},count,r,m,5);};
auto panel=[&](V o,float w,float h,float d,int mat){box(o-V(w*.5f,d,h*.5f),o+V(w*.5f,0,h*.5f),mat);};
auto window=[&](){
 // Existing glazing remains the back plane. Build a stone reveal in front of it.
 V o(0,0,1.26);
 for(int e:{-1,1}){
 V p=o+X*(.557f*e);
 for(int j=0;j<5;j++)box(p+V(-.079,-.067,-1.26f+j*.252f),p+V(.079,.175,-1.012f+j*.252f),j%2?Stone:Marble);
 line(p+V(-e*.065f,-.079,-1.24),p+V(-e*.065f,-.079,0),.016,Marble);
 panel(p+V(0,.13,-.01),.225,.068,.251,Stone);
 panel(p+V(0,.11,-.068),.197,.056,.207,Marble);
 }
 // Radial cut blocks have a common centre, a deeper crown and visible joints.
 auto arch=[&](float r,float f,float depth){return o+V(r*cosf(f),depth,r*sinf(f));};
 for(int i=0;i<15;i++){
 float t=pi*(i+.014)/15,u=pi*(i+.986)/15;
 float R=(i==7?.717f:.633f),front=(i==7?-.158f:-.083f);
 int m=i%3==1?Stone:Marble;
 V a=arch(.475,t,front),b=arch(.475,u,front),c=arch(R,u,front),d=arch(R,t,front);
 quad(a,b,c,d,m);quad(a,b,arch(.475,u,.153),arch(.475,t,.153),Stone);
 quad(d,c,arch(R,u,.152),arch(R,t,.152),Stone);
 quad(a,d,arch(R,t,.152),arch(.475,t,.152),m);quad(b,c,arch(R,u,.152),arch(.475,u,.152),m);
 V h=o+Y*.116f;
 quad(arch(.465,t,.115),arch(.465,u,.115),arch(.008,u,.115),arch(.008,t,.115),BlueGlass);
 }
 for(float r:{.156f,.466f,.65f})sweep([&](float t){return arch(r,pi*t,r>.6?-.086f:.096f);},22,r>.6?.022:.013,r>.6?Marble:Gold,5);
 for(int i=1;i<=6;i++)line(arch(.15,pi*i/7,.091),arch(.464,pi*i/7,.091),.009,Gold,5);
 panel(o+Y*.13,1,.061,.059,Green);
 for(int i:{-1,1})line(o+V(.238f*i,.113,-1.24),o+V(.238f*i,.113,0),.012,Green,5);
 for(float z:{-.35f,-.75f})panel(o+V(0,.11,z),.958,.024,.019,Green);
 line(o+V(0,.103,-1.24),o+Y*.103,.024,Green);
 V deck={0,-.438,.01};
 panel(deck+V(0,.406,-.078),1.52,.115,.521,Stone);
 panel(deck+V(0,.406,-.015),1.57,.044,.54,Marble);
 panel(deck+V(0,.376,-.159),1.43,.052,.47,Oxide);
 for(int e:{-1,1}){
 V u=deck+X*(e*.536f);
 box(u+V(-.095,.292,-.48),u+V(.095,.54,-.17),Stone);
 sweep([&](float t){return u+V(0,.055+.4*sin(t*pi/2),-.162-.385*(1-cosf(t*pi/2)));},9,.068,Marble,7);
 V rail=deck+X*(e*.669f);
 turn(rail,Z,{{0,.041},{.057,.041},{.081,.025},{.627,.022},{.653,.041},{.699,.041},{.739,.032},{.755,.002}},Coal,8);
 disk(rail+Z*.723,Z,.028,.024,Gold,8);
 line(rail+Z*.694,rail+Z*.694+Y*.52,.026,Gold);
 for(int j=1;j<=3;j++)line(rail+Y*(j*.122),rail+Y*(j*.122)+Z*.69,.011,Coal,5);}
 for(float h:{.08f,.575f,.664f,.702f})line(deck+V(-.676,0,h),deck+V(.676,0,h),h>.69?.024:.015,h>.69?Gold:Coal);
 for(int i=0;i<9;i++){
 V p=deck+X*((i-4)*.142f);
 if(tier==1){line(p+Z*.075,p+Z*.704,.012,Coal,5);continue;}
 sweep([=](float t){return p+V(.046*sin(2*pi*t),-.023*sin(pi*t),.075+.5*t);},7,.009,Coal,4);
 sweep([=](float t){return p+V(-.046*sin(2*pi*t),-.023*sin(pi*t),.075+.5*t);},7,.009,Coal,4);
 disk(p+V(0,-.016,.325),-Y,.021,.014,Gold,6);
 line(p+Z*.563,p+Z*.666,.009,Coal,4);}
};
auto entry=[&](){
 V d;
 panel(d+Z*1.108,1.073,2.216,.044,Green);
 for(float z:{.072f,.156f,.236f})panel(d+V(0,-.042,z),.94,.03,.013,z<.15?Gold:Teak);
 panel(d+V(0,-.042,.685),.955,.878,.023,Teak);
 for(int k:{-1,1}){
 V p=d+V(k*.226,-.065,.688);
 panel(p,.38,.74,.011,Green);inset(p-Y*.012,.39,.742,.033,.027,Teak);inset(p-Y*.019,.313,.649,.009,.012,Gold);}
 V g=d+V(0,-.05,1.645);
 panel(g,.826,.963,.016,BlueGlass);
 inset(g-Y*.022,.889,1.03,.04,.023,Teak);inset(g-Y*.039,.832,.971,.009,.011,Gold);
 for(int e:{-1,1})line(g+V(.232*e,-.02,-.47),g+V(.232*e,-.02,.47),.011,Teak);
 panel(g-Y*.023,.84,.024,.014,Teak);
 V a=d+V(.403,-.112,.968);panel(a,.104,.385,.015,Gold);
 sweep([=](float t){return a+V(0,-.012-.081*sin(t*pi),-.105+.216*t);},11,.015,Gold,9);
 disk(a-Z*.154,-Y,.022,.018,Coal);
 panel(d+V(0,.02,2.246),1.35,.104,.188,Gold);
 panel(d+V(0,.016,2.46),1.12,.337,.052,Jade);
 for(int i=-3;i<=3;i++)line(d+V(i*.123,-.061,2.3),d+V(i*.123,-.061,2.635),.011,Gold);
 for(int i:{-1,1}){V p=d+V(.596*i,-.182,0);
 turn(p,Z,{{0,.121},{.094,.121},{.133,.103},{.153,.092},{.209,.069},{1.966,.067},{2,.092},{2.056,.098},{2.12,.137},{2.18,.14}},Green,16);
 for(float z:{.132f,.216f,1.97f,2.075f})disk(p+Z*z,Z,z>2?.127:.097,.017,Gold,16);
 if(tier==2)for(int r=-3;r<=3;r++){V u=p+V(sin(r*.405)*.07,-cos(r*.405)*.07,.25);line(u,u+Z*1.67,.008,Oxide,5);}}
 panel(d+V(0,.076,-.082),1.347,.153,.655,Granite);
 panel(d+V(0,.083,-.012),1.378,.032,.68,Marble);
 panel(d+V(0,-.136,.001),.9,.018,.307,Coal);
};
auto mailbox=[&](){
 V o;
 turn(o,Z,{{0,.327},{.034,.327},{.053,.309},{.067,.284},{.204,.282},{.236,.273},{.261,.253}},Coal,32);
 turn(o,Z,{{.216,.258},{.229,.272},{.245,.268},{.261,.248},{.975,.248},{1.012,.271},{1.032,.271},{1.056,.296},{1.076,.308},{1.118,.31},{1.141,.277},{1.16,.27},{1.187,.202},{1.214,.085},{1.219,.003}},Post,40);
 for(float z:{.242f,.986f,1.121f})disk(o+Z*z,Z,z>1?.302:.263,.009,Gold,40);
 // Hinged access hatch with curved enamel surround, lock, collection card and hood.
 V f=o-Y*.249;
 panel(f+Z*.581,.359,.65,.027,Red);inset(f+V(0,-.027,.551),.335,.557,.013,.009,Post);
 V plate=f+V(0,-.039,.608);panel(plate,.248,.162,.008,Label);inset(plate-Y*.009,.264,.178,.009,.006,Gold);
 for(int a:{-1,1}){
  for(int b:{-1,1})disk(plate+V(a*.118,-.012,b*.077),-Y,.006,.005,Gold,7);
  disk(f+V(-.174,-.029,.537+.182*a),Z,.016,.088,Gold,9);}
 disk(f+V(.118,-.043,.415),-Y,.03,.024,Gold);
 disk(f+V(.118,-.067,.415),-Y,.012,.004,Dark);
 panel(f+V(0,-.029,.866),.393,.094,.005,Dark);
 panel(f+V(0,-.03,.811),.388,.018,.053,Gold);
 panel(f+V(0,-.031,.957),.326,.072,.016,Text);
 for(int e:{-1,1})panel(f+V(.196*e,-.026,.861),.027,.127,.042,Post);
 sweep([=](float t){return f+V(.434*(t-.5),-.079,.915+.018*sin(t*pi));},13,.017,Post,8);
 panel(f+V(0,-.005,.923),.414,.023,.079,Post);
 if(tier<2)return;
 for(int i=0;i<20;i++){
 float a=i*2*pi/20;V p=o+V(.287*cos(a),.287*sin(a),.08);
 line(p,p+Z*.1,.007,Oxide,5);}
};
auto hydrant=[&](){
 V o;
 turn(o,Z,{{0,.181},{.034,.18},{.054,.136},{.109,.128},{.12,.152},{.152,.152},{.168,.123},{.444,.127},{.463,.16},{.494,.16},{.507,.131}},Red,26);
 turn(o,Z,{{.493,.164},{.525,.164},{.532,.145},{.572,.14},{.61,.127},{.64,.101},{.658,.074},{.668,.013}},Yellow,28);
 disk(o+Z*.661,Z,.044,.05,Coal,5);
 for(float z:{.102f,.441f})disk(o+Z*z,Z,.136,.014,Post,24);
 for(int j=0;j<10;j++){
  float t=j*pi*.2;V dr={cosf(t),sinf(t),0};
  for(float z:{.155f,.524f})disk(o+dr*.134+Z*z,Z,.014,.016,Gold,6);}
 for(V a:{-X,-Y,X}){
 V p=o+Z*.319;V b=cross(Z,a);
 float r=a.y<0?.108f:.08f;
 turn(p,a,{{.06,r+.024f},{.173,r+.01f},{.18,r+.017f},{.21,r+.017f}},Red,20);
 turn(p,a,{{.205,r+.011f},{.217,r+.01f},{.242,r-.009f},{.253,.018}},Coal,20);
 disk(p+a*.242,a,.039,.048,Gold,5);
 for(int i=0;i<8;i++){float t=i*.785398f;V q=p+(b*cosf(t)+Z*sinf(t))*(r+.008);
 disk(q+a*.207,a,.011,.023,Gold,6);}
 if(tier<2)continue;
 for(int i=0;i<=10;i++){
 float t=i*.1;V center=p+a*(.238-.124*t)+b*(.038+.055*t)-Z*(.035+.066*t+.108*sin(t*pi));
 V along=norm(-a*.124+b*.055-Z*(.066+.34*cos(t*pi)));
 loop(center,along*.019,norm(cross(along,(i%2)?a:b))*.011,.0025,Oxide,8);}
 }};
auto seat=[&](){
 V o;
 for(int i=0;i<7;i++){
  float y=i*.068f-.204f;V p=o+V(0,y,.443f+.035f*sq(y/.21f));
  panel(p,.002+1.872,.038,.059,Oakwood);
  line(p+V(-.94,-.056,.017),p+V(.94,-.056,.017),.009,Teak,6);}
 for(int i=0;i<5;i++){
  V p=o+V(0,.219f+i*.023f,.562f+i*.087f);panel(p,1.886,.073,.042,Oakwood);
  line(p+V(-.938,-.037,.036),p+V(.938,-.037,.036),.008,Teak,6);
  for(int k:{-1,1})disk(p+V(.731*k,-.043,0),-Y,.009,.004,Gold,7);}
 for(float x:{-.737f,.737f}){
  V p=o+X*x;
  for(int e:{-1,1}){
   V f=p+Y*(e*.201f);
   disk(f,Z,.064,.024,Coal);
   sweep([=](float t){return f+V(0,-e*.104*sin(t*2.76),.014+.422*t);},7,.03,Coal);
  }
  sweep([=](float t){return p+V(0,-.22+.54*t,.426+.038*sq(2*t-1));},10,.027,Coal);
  line(p+V(0,.191,.426),p+V(0,.326,.925),.026,Coal);
  if(tier==2)loop(p+Z*.252,Y*.127,Z*.129,.016,Coal);
  sweep([=](float t){return p+V(0,.214-.48*t,.678-.2*powf(t,6.f));},10,.024,Coal);
  line(p+V(0,-.174,.686),p+V(0,.197,.686),.027,Teak,9);
  if(tier==2)loop(p+V(0,-.145,.558),Y*.089,Z*.092,.014,Coal);
 }};
 if(kind=="window"){
   if(tier)window();
   else {panel({0,.13,.64},1.06,1.32,.09,BlueGlass);panel({0,.1,-.05},1.53,.15,.52,Stone);panel({0,-.38,.68},1.36,.05,.05,Coal);
   for(int i=-4;i<=4;i++)panel({i*.16f,-.38,.32},.034,.68,.05,Coal);}
 }else if(kind=="door"){
   if(tier)entry();
   else {panel({0,0,1.16},1.21,2.32,.12,Green);panel({0,-.13,1.58},.84,.92,.02,BlueGlass);panel({.41,-.14,.98},.07,.31,.08,Gold);}
 }else if(kind=="post"){
   if(tier)mailbox();
   else {panel({0,.24,.6},.5,1.2,.48,Post);panel({0,.29,1.145},.59,.123,.58,Red);panel({0,.29,.103},.59,.206,.58,Coal);
   panel({0,-.24,.88},.33,.086,.03,Dark);panel({0,-.24,.62},.26,.15,.018,Label);}
 }else if(kind=="hydrant"){
   if(tier)hydrant();
   else {panel({0,.134,.26},.266,.52,.268,Red);panel({0,.14,.593},.28,.16,.28,Yellow);panel({0,.082,.318},.49,.155,.166,Coal);panel({0,-.134,.318},.17,.158,.12,Coal);}
 }else if(kind=="bench"){
   if(tier)seat();
   else {panel({0,.24,.449},1.87,.086,.48,Oakwood);panel({0,.266,.73},1.87,.41,.06,Oakwood);
   for(int e:{-1,1})panel({.736f*e,.192,.211},.095,.422,.384,Coal);}
 }else throw invalid_argument("Unknown part");
 return result;
}
inline Mesh place(Mesh m,V anchor,float yaw,float width=1,float depth=1,float height=1){
 if(!(width>0&&depth>0&&height>0))throw invalid_argument("Invalid dimensions");
 V a(cosf(yaw),sinf(yaw),0),b(-a.y,a.x,0);
 for(V&p:m.vertices)p=anchor+a*(p.x*width)+b*(p.y*depth)+V(0,0,p.z*height);
 for(V &n:m.shading)if(dot(n,n)>0)n=norm(a*(n.x/width)+b*(n.y/depth)+V(0,0,n.z/height));
 return m;
}
}
