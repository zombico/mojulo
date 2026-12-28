#include "substrate.h"
const char* materials[]={"Weathered cedar","Split slate","Patinated copper","Indigo weave","Beach sand","Red clay"};
const char* labels[]={"Dry","Rain","Pressure","Released","Drained","Dry again"};
#include "panel.h"
struct State{float skin,pore,depth;};
void bake(Surface& dest,int m,State state){
 auto &p=dest.p;
 float moisture=state.pore,film=state.skin,depth=state.depth;
#pragma omp parallel for
 for(int k=0;k<N*N;k++){
 auto &f=base[k];float imprint=f.seal*depth;
 float wet=sat(moisture+film*.43f);
 float drop=film*f.bead;
 p[k].h=f.h*(1-.6f*sat(imprint))-.00265f*imprint+drop;
 p[k].c=f.c*(1-.38*wet-.21*sat(imprint)+.035*f.grain);
 }
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int k=j*N+i;auto &q=p[k];
 float x=world(i),z=world(j);
 float dx=(p[k-(i>0)].h-p[k+(i<N-1)].h)*.5f/ds;
 float dz=(p[k-(j>0)*N].h-p[k+(j<N-1)*N].h)*.5f/ds;
 float l=1/sqrtf(1+dx*dx+dz*dz),nd=sat((-.761f*dx+.34f*dz+.552f)*l);
 float oc=0,cast=0;
 for(int n=1;n<=32;n*=2){
 float dh=(p[min(N-1,j+n/2)*N+max(0,i-n)].h-q.h)/(ds*n);
 cast=max(cast,smooth(.45,.95,dh));
 oc+=.068f*sat(dh)+.052f*sat((p[j*N+min(N-1,i+n)].h-q.h)/(ds*n));
 }
 float sun=(1-cast)*nd,sky=(1-oc)*(.55+.45*l);
 V c=q.c;
 c={c.r*(.50f*sky+1.16f*sun),c.g*(.56f*sky+1.04f*sun),c.b*(.72f*sky+.88f*sun)};
 float glint=powf(sat(l*(-.48*dx-.11*dz+.87)),46);
 float filmAt=sat(film*(base[k].bead>0?.99:.40)+.1*moisture);
 float metallic=m==2?sat((q.c.r-q.c.g)/80):0;
 float env=smooth(.007,.014,abs(z-.46*x+.022*dx+.06*dz-.003));
 float reflection=.21*filmAt+.31*metallic;
 c=mix(c,mix({58,83,105},{211,227,242},1-env),reflection);
 c=c+V{252,229,184}*(glint*(.08+filmAt*1.7+metallic*.69)*(1-cast));
 if(base[k].bead>.00001&&film>.01)c=c+V{135,183,226}*(film*(.37*sat(dz)+.17*(1-l)));
 q.c=c*(1-.41*sq(x/D)-.33*sq(z/D));
 }}
int main(int argc,char**argv){
 State states[6][4][6];
 for(auto &a:states)for(auto &b:a)for(auto &s:b)if(!(cin>>s.skin>>s.pore>>s.depth))return 1;
 int m=atoi(argv[1]);vector<RGB> pixels(W*H*2);vector<Surface> stage(6);
 for(int lens=0;lens<2;lens++){
 D=lens?.046f:.20f;ds=1.36f*D/N;make(m);
 for(int branch=3;branch>=0;branch--){
 for(int t=0;t<6;t++){
 bool reused=false;
 for(int earlier=0;earlier<t;earlier++){
 auto x=states[m][branch][earlier],y=states[m][branch][t];
 if(x.depth==y.depth&&x.pore==y.pore&&x.skin==y.skin){stage[t]=stage[earlier];reused=true;break;}
 }
 if(!reused)bake(stage[t],m,states[m][branch][t]);
 render(pixels.data(),2*W,stage[t],stage[t],0,.55);
 save("still/"+to_string(m)+to_string(lens)+to_string(branch)+to_string(t)+".webp",pixels.data(),W,H,W*2);
 }}
 if(!lens&&argc>2){
 for(int k=0;k<frames;k++){
 int t=k/40;float f=smooth(0,14,k%40);
 float cam=k/(frames-1.f);
 render(pixels.data(),2*W,stage[0],stage[0],0,cam);
 render(pixels.data()+W,2*W,stage[max(0,t-1)],stage[t],f,cam);
 movie(m,k,pixels.data(),t);
 }}
 }}
