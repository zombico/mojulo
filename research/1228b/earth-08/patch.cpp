#include "medium.h"
const float ds=4.2f/N;
struct Cell {float h; V albedo;float wet,water,ao,soft; V c;};
vector<Cell>A(N*N);
float world(int i){return (i-N/2)*ds;}
int pix(float x){return clamp(int(x/ds+N/2+.5f),0,N-1);}
int ix(float x,float z){return pix(x)+pix(z)*N;}
#include "grass.h"
int k;bool organic;
float bank(float x,float z){return .241f+x+.24f*z+.048f*sin(8*z+1)+.032f*fb(x,z,.21,57,3);}
float cover(float x,float z){return smooth(-.16,.46,fb(x,z,.63,77,4));}
void bed(){blades.clear();fill(shad.begin(),shad.end(),-10);
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 auto &p=A[j*N+i];p={};float x=world(i),z=world(j);
 float b=bank(x,z)-(k==3?.080:0),m=fb(x,z,.68,11+k,5),r=fb(x,z,.12,51,5,.65),s=fb(x,z,.021,46,4,.72),g=rnd(i,j,39)-.5f;
 float d=cover(x,z),a=m+.48*r;
 p.h=.056*m+.009*r+.002*s+.0007*g;
 V c;
 switch(k){
 case 0:c=mix({93,61,39},{156,126,77},sat(.48f+a));c=mix(c,{103,119,49},sat(d*1.7f+.6f*m)*smooth(-.65,.4,a));p.h+=.065*d;p.wet=.35;break;
 case 1:c=mix({166,71,33},{231,165,97},sat(.56f+m+.49f*r));p.h+=.014*d+.16*z+.27*sq(x-.178f*sin(4*z+.34f)-.04f*sin(13*z));break;
 case 2:{float h=sin(56*z+25*x+3.1*m+1.4*r+3*sinf(x*2+z));p.h=.041*m+.006*(h+.29*h*h)+.001*r+.00042*g;c=mix({195,122,56},{248,200,131},.61+.38*m+.051*h);break;}
 case 3:case 4:{
 float w=smooth(-.04,.22,b);
 p.h=.0012f*s+.0005*g+.0024*r+.052*b+.026*m*smooth(.03,.3,b)+.046*d*smooth(.24,.8,b);
 c=k==3?mix({160,112,64},{247,222,172},sat(.55f+.23f*m+.65f*w)):mix({69,49,39},{156,108,71},sat(.48f+.62f*a));
 p.wet=smooth(.33,-.06,b)*.79+(k==4?.2:0);break;}
 default:c=mix({46,43,48},{127,101,85},sat(.49f+.52f*m+.53f*r));p.h+=.043*d+.009*r*d;p.wet=.28;}
 p.albedo=c*(1+.22*r+.19*s+.115*g);
 p.soft=1;
 }}
void stone(float X,float Z,float R,int id,bool big){
 int mid=ix(X,Z);float H=A[mid].h,theta=6.28*rnd(id,k,201),ca=cos(theta),sa=sin(theta);
 float v=rnd(id,23,81),aspect=1+.89*rnd(id,17,97),rise=R*(.23+.56*rnd(id,9,35));
 V stone=mix({71,65,61},{194,178,151},v);
 if(k==1)stone=mix({109,43,25},{225,133,72},v);
 if(k==5)stone=mix({38,36,42},{118,94,74},v*.84);
 if(k==3)stone=mix({123,73,43},{244,231,197},v);
 for(int j=pix(Z-R*1.25);j<=pix(Z+R*1.25);j++)for(int i=pix(X-R*1.25);i<=pix(X+R*1.25);i++){
 float x=world(i),z=world(j),u=((x-X)*ca+(z-Z)*sa)/R,t=((z-Z)*ca-(x-X)*sa)*aspect/R;
 float f=u*u+t*t+.27*u*t+.17*u*u*t;
 if(f>1.8)continue;
 auto &p=A[j*N+i];float grain=rnd(i,j,81)-.5f;
 float n=big?fb(u,t,.53,id,4):grain*.35;
 float edge=f+.33*n;
 p.ao=max(p.ao,.47f*smooth(1.62,.77,edge));
 if(edge>1)continue;
 float y=H+rise*min({sqrtf(1-edge),.82f+.24f*t-.16f*u,.94f-.43f*t+.23f*u})+R*.095f*n;
 if(y<p.h)continue;
 p.h=y;p.soft=0;p.ao=0;
 float texture=big?fb(x,z,.026,340,4,.76):0;
 p.h+=big?.0021f*texture:0;
 float stripe=big?sin(360*y+4*n+13*z):0;
 p.albedo=stone*(1+.19*n+.16*grain+.07*stripe+.33*texture);
 if(big&&k==0)p.albedo=mix(p.albedo,{112,124,50},smooth(.13,.41,n+.24f*t));
 }}
void scatter(){
 for(int layer=0;layer<4;layer++){
 float spacing[]={.45,.084,.022,.0075},size[]={.208,.046,.011,.0035};
 int n=ceil(2.1/spacing[layer]);int seed=k*191+layer*201;
 for(int j=-n;j<=n;j++)for(int i=-n;i<=n;i++){
 int id=hash2(i,j,seed)%1000000;
 float x=(i+rnd(i,j,seed+1))*spacing[layer],z=(j+rnd(i,j,seed+2))*spacing[layer];
 float R=size[layer]*(.19+.85*sq(rnd(i,j,seed+4)));
 float chance=(layer==0?.48f:.22f)*(.4f+cover(x,z));
 if(layer==0&&hypotf(x,z)<.50)continue;
 if(k==2)chance*=layer==0?0:.026;
 if(k==3)chance*=layer==0?0:.27;
 if(k==4)chance*=.43;
 if(k==5)chance*=1.48;
 if(rnd(i,j,seed+6)>chance)continue;
 stone(x,z,R,id,layer<=1);
 }}
 if(k==0){stone(-.28,.085,.204,127,true);stone(.31,-.098,.098,311,true);}
 if(k==1){stone(-.48,.18,.278,44,true);stone(.38,-.058,.17,99,true);}
 if(k==2){stone(-.196,.013,.128,109,true);stone(-.094,.085,.064,17,true);stone(.178,-.18,.059,81,true);}
 if(k==5){stone(.19,.078,.19,65,true);stone(.044,.13,.099,308,true);stone(-.25,-.145,.084,222,true);}
}
void leaf(float x,float z,float angle,float L,float width,V col,float up,int id,bool blade){
 float cs=cos(angle),sn=sin(angle),base=A[ix(x,z)].h;
 int seg=max(5,int(L/ds*1.85)),nc=max(1,int(width/ds*1.4));
 float bend=(rnd(id,k,819)-.5f)*L;
 if(blade){
 blades.push_back({x,z,base,L,angle,width,up,bend,col});
 for(int i=0;i<=seg;i++){
 float u=float(i)/seg,mid=bend*u*(1-u);
 int l=ix(x+u*L*cs-mid*sn,z+u*L*sn+mid*cs);
 shad[l]=max(shad[l],base+up*u*(1.74f-1.12f*u));}
 return;}
 up*=.21;
 for(int i=0;i<=seg;i++){
 float u=float(i)/seg,curve=u*(1-u),mid=bend*curve;
 float rad=width*(blade?(1-u)*(.75f+u):powf(4*curve,.79f)*(.96+.04*sin(130*u)));
 for(int j=-nc;j<=nc;j++){
 float v=float(j)/nc,t=mid+v*rad;
 float X=x+u*L*cs-t*sn,Z=z+u*L*sn+t*cs;
 auto &p=A[ix(X,Z)];
 float y=base+.0009+up*u*(1.52-.6*u)+rad*(.34*abs(v)+.11*sinf(12*u+v))+(blade?0:.004f*sinf(u*4));
 if(!blade)y=clamp(y,p.h+.000033f,p.h+.0034f);
 if(y<p.h)continue;
 p.h=y;p.soft=0;p.ao=0;p.wet=.13;
 float veins=blade?0:.11*smooth(.72,1,cos(65*u-5*abs(v)));
 p.albedo=col*(.81+.32*u+.14*v+veins+.33*(j==0)+.1*(rnd(i,j,id)-.5));
 }}}
 #include "events.h"
void light(){
 if(k==3||k==4){
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 float x=world(i),z=world(j);
 auto&p=A[j*N+i];if(p.h>0)continue;
 float d=-p.h;float n=fb(x,z,.035,51,4);
 p.h=.0012*sin(114*x+4*n+12*z)+.002*n;
 p.albedo=mix(p.albedo,k==3?V{17,156,156}:V{49,82,77},smooth(0,.011,d));
 p.water=.96;p.wet=1;
 if(k==3)p.albedo=mix(p.albedo,{255,255,245},smooth(.0035,0,d+.002*n)*(.72+.27*n));}}
 #pragma omp parallel for
 for(int j=0;j<N;j++){
 float peak=-999;
 for(int i=0;i<N;i++){
 auto&p=A[j*N+i];
 int a=i+j*N;
 float x=world(i),z=world(j);
 float dx=(A[max(0,a-1)].h-A[min(N*N-1,a+1)].h)/ds*.5,dz=(A[max(0,a-N)].h-A[min(N*N-1,a+N)].h)/ds*.5;
 float norm=1/sqrtf(1+dx*dx+dz*dz);
 float angle=k==2?.29f:.67f;
 float nd=sat((dx+angle)*norm/sqrtf(1+angle*angle));
 peak=max(peak-ds*angle,p.h);
 float oc=0;
 for(int m:{3,11,42,112}){
 for(int offset:{m,-m,m*N,-m*N})oc+=sat((A[clamp(a+offset,0,N*N-1)].h-p.h)/(ds*m))*.044;}
 float shade=1-.88*smooth(.00005,.007,peak-p.h);float occl=0;for(int r=1;r<75;r+=3){int id=max(0,a-r);occl+=sat((shad[id]-p.h-r*ds*angle)*88);}shade*=1-.59*sat(occl*.41);
 if(k==0||k==4||k==3){
 float mask=fb(x+.2,z+.06,.6,k+84,5)+.32f*smooth(.37,.09,hypotf(x-.08,z));
 shade*=.1+.9*smooth(-.14,.11,mask);}
 V c=p.albedo;float sky=(1-.86*oc)*(1-p.ao);
 float wet=sat(p.wet);
 c=c*(1-.26*wet);
 c={c.r*(.46f*sky+1.25f*shade*nd),c.g*(.54f*sky+1.08f*shade*nd),c.b*(.71f*sky+.83f*shade*nd)};
 float f=sat((.92f+dx*.58f-dz*.35f)*norm*.89f);
 c=c+V{196,177,146}*(wet*powf(f,29)*shade*.54);
 if(p.water>0)c=mix(c,V{143,181,201}*(.69+.25*shade),.54*p.water);
 p.c=c*(k==1||k==3?.87f:k==5?1.17f:1.f);
 }}}
struct RGB{U r,g,b;};RGB frame[H*W];
inline U bytec(float a){return U(clamp(a,0.f,255.f));}
#include "blades.h"
#include "finish.h"
void render(float t){
 float curve=smooth(0,1,t),D=2.61-1.71*curve;
 float offsets[]={.004,.062,.048,-.046,-.065,.043};
 float across=offsets[k]+(1-curve)*(k%2?-.219f:.193f);
 float foff[]={.217,-.024,.015,.001,.012,.022};
 float focus=foff[k]+.105*(1-curve);
 float elev=.81+(.15+.10*(k%3))*curve;
 float sn=sin(elev),cs=cos(elev),focal=W/1.05f;
 #pragma omp parallel for
 for(int i=0;i<W;i++){
 float ray=(i-W*.5f)/focal,prev=H+1;V old={};int top=H;
 for(int j=pix(focus-.46*D-.21);j<N&&top>0;j++){
 float z=world(j)-focus,Z=D+z*cs;
 if(Z<.16f)continue;
 float q=(across+ray*Z)/ds+N/2;int a=clamp((int)q,0,N-2);
 auto&p=A[j*N+a];auto&b=A[j*N+a+1];
 float u=sat(q-a),h=p.h+(b.h-p.h)*u;
 float Y=H*.5f-focal*(z*sn+h*cs)/max(.1f,Z-h*sn);
 V c=mix(p.c,b.c,u);
 if(Y<top){
 while(top>0&&top-1>=Y){
 int y=--top;V v=mix(old,c,sat((y-prev)/min(-.00001f,Y-prev)));
 float d=sq((i-480)/550.f)+sq((y-270)/360.f);
 v=v*(1-.14*d);depth[y*W+i]=Z-h*sn;frame[y*W+i]={bytec(v.r),bytec(v.g),bytec(v.b)};
 }}
 prev=Y;old=c;}
 if(top)abort();
 }fronds(across,focus,D,cs,sn,focal,t);lens(t);}
int main(int argc,char**argv){
 omp_set_num_threads(6);bool movie=argc>1;
 for(k=0;k<6;k++)for(int n=movie?atoi(argv[1]):0;n<(movie?atoi(argv[1])+1:2);n++){
 organic=n;bed();scatter();history();light();
 string key=to_string(k)+to_string(n);
 if(!movie){render(.0);ofstream("wide"+key+".rgb",ios::binary).write((char*)frame,sizeof frame);render(1.0);ofstream(key+".rgb",ios::binary).write((char*)frame,sizeof frame);}
 else{for(int j=0;j<150;j++){render(j/149.f);if(fwrite(frame,1,sizeof frame,stdout)!=sizeof frame)exit(1);}}
 cerr<<key<<endl;
 }return 0;}
