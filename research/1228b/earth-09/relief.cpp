#include "material.h"
struct Sample{float z,b,depth,cover,d;};
int main(int argc,char**argv){
 double span=atof(argv[1]),px=atof(argv[2]),py=atof(argv[3]);unsigned seed=strtoul(argv[4],nullptr,16)%9999;
 constexpr int n=512;
 #pragma omp parallel for num_threads(6)
 for(int j=0;j<26;j++){
 string base="tiles/"+to_string(j);
 vector<Sample>A(n*n);ifstream(base+".bin",ios::binary).read((char*)A.data(),n*n*sizeof(Sample));
 vector<V>C(n*n);vector<float>H(n*n);vector<U>rgb(n*n*3);
 float w=span/(1<<j),step=w/n;
 for(int i=0;i<n*n;i++){
 float x=((i%n+.5)/n-.5-px/span)*w,y=(.5-(i/n+.5)/n-py/span)*w;
 auto [z,b,dep,c,d]=A[i];float detail=0,occupied=0;
 float grain=fb(x,y,max(.00018f,step*5),seed,3);
 float veg=smooth(-.27,.52,c+.29*grain)*smooth(1,12,d);
 V col=mix({185,160,105},{38,83,61},veg);
 col=mix(col,{141,119,91},sat(b+.62*smooth(540,1570,z)));
 col=mix(col,{235,233,209},smooth(1470,2240,z+grain*280));
 float sand=1-smooth(.5,7,d);
 if(d<70)col=mix(col,mix({122,88,59},{210,177,123},smooth(.02,1,d)),sand);
 if(dep>0){
 col=mix({67,163,160},{11,50,69},smooth(0,7,dep));
 col=col*(1+.12*grain);
 }else col=col*(.99+.12*grain);
 for(int k=0;k<10;k++){
 float cell=6.f*powf(.31f,k);
 if(cell<1.25*step||cell>w*12)continue;
 float u=x/cell,v=y/cell;
 int a=floorf(u),b0=floorf(v);
 float f=rnd(a,b0,seed+32*k),g=rnd(a,b0,seed+32*k+1);
 bool tree=k<2;
 float presence=tree?veg*1.2f:((k<=3?.21f:.68f)*sat(1-d/14.f)*sat(1-dep/.38f));
 if(f>presence)continue;
 float X=(u-a-(tree?.08:.28)-(tree?.84:.44)*rnd(a,b0,seed+32*k+2)),Y=(v-b0-(tree?.08:.28)-(tree?.84:.44)*rnd(a,b0,seed+32*k+3));
 float an=f*21,U=X*cosf(an)+Y*sinf(an),T=Y*cosf(an)-X*sinf(an);
 float r=sqrtf(U*U+T*T*(1+1.75*g))/(tree?(.19+.28*g):(.12+.21*g));
 float irregular=fb(x,y,cell*.48,seed+k,3);
 r+=irregular*(tree?.36:.15);
 if(r>=1.32)continue;
 float fade=smooth(1.25,3,cell/step)*(1-occupied);
 float h=fade*sqrtf(sat(1-r*r));
 float opacity=fade*smooth(1,.89,r);occupied=sat(occupied+opacity);
 V pigment=tree?mix({21,56,41},{96,132,57},g):mix({57,55,53},{211,184,142},g);
 pigment=pigment*(1+irregular*.26);
 if(!tree&&rnd(a,b0,seed+k+19)>.82)pigment=mix(pigment,{173,84,41},.54);
 if(!tree&&cell<.07)pigment=mix(col,pigment,.75);
 col=mix(col*(1-.49f*fade*smooth(1.32,.85,r)),pigment,opacity);
 detail+=cell*h*(tree?.58:.19)*(1+irregular*.19);
 }
 if(dep>0){
 col=mix(col,{45,134,145},.12+.78*smooth(0,.24,dep));float waves=fb(x,y*4,max(step*16,.015f),seed+901,4);
 col=mix(col,{153,201,181},.21*sat(1-dep/.013));
 col=col+V{128,134,120}*(smooth(.32,.74,waves)*.66*(1-smooth(1,16,step)));
 }
 if(w<12)col=col*(1+.13*grain);C[i]=col;H[i]=detail;
 }
 for(int i=0;i<n*n;i++){
 int l=i%n?i-1:i,r=i%n<511?i+1:i,t=i>=n?i-n:i,b=i<n*n-n?i+n:i;
 float gain=1+13*smooth(20,500,step);
 auto slope=[&](int a,int b){
 float q=(A[b].z+A[b].depth-A[a].z-A[a].depth)*gain/(2*step);
 return clamp(q,-1.f,1.f)+(H[b]-H[a])/(2*step);};
 float dx=slope(l,r),dy=slope(t,b);
 float sun=(.74+.57*dx+.53*dy)/sqrtf(1+dx*dx+dy*dy);
 float shade=.39+.83*max(0.f,sun);
 V col=C[i]*shade;
 rgb[3*i]=clamp(col.r,0.f,255.f);rgb[3*i+1]=clamp(col.g,0.f,255.f);rgb[3*i+2]=clamp(col.b,0.f,255.f);
 }
 ofstream(base+".rgb",ios::binary).write((char*)rgb.data(),rgb.size());
 }}
