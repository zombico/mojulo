#include "../sand/substrate.h"
const char* materials[]={"01   Weathered cedar","02   Split slate","03   Patinated copper"};
const char* labels[]={"Before","Contact","Spread","Drying","Late","Dry"};
#include "display.h"
constexpr int G=144;
using Water=array<uint32_t,G*G>;
Water readWater(int id){
 static ifstream source("water.bin",ios::binary);
 Water w;
 source.seekg(size_t(id)*sizeof(w));
 if(!source.read((char*)w.data(),sizeof(w)))throw runtime_error("missing water field");
 return w;
}
vector<float> intensity(N*N);
void wet(Surface& out,int m,const Water &w){
 auto &p=out.p;
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int k=j*N+i;
 float u=world(i)/.0009f+G/2,v=world(j)/.0009f+G/2;
 int x=floorf(u),y=floorf(v);
 float amount=0;
 if(x>=0&&x<G-1&&y>=0&&y<G-1){
  int t=x+G*y;u-=x;v-=y;
  amount=((w[t]*(1-u)+w[t+1]*u)*(1-v)+(w[t+G]*(1-u)+w[t+G+1]*u)*v)*.000001f;
 }
 float a=amount/(amount+.11f);
 intensity[k]=a;
 auto &f=base[k];
 float beads=m==0?.14:m==3?.02:1;
 p[k].h=f.h+a*beads*f.bead*.92f;
 p[k].c=f.c*(1-a*(m==3?.84f:m==0?.77f:.91f));
 }
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int k=j*N+i;
 auto &q=p[k];
 float dx=(p[k-(i>0)].h-p[k+(i<N-1)].h)*.5f/ds;
 float dz=(p[k-(j>0)*N].h-p[k+(j<N-1)*N].h)*.5f/ds;
 float inv=1/sqrtf(1+dx*dx+dz*dz),nd=sat((-.761f*dx+.34f*dz+.552f)*inv);
 float oc=0,cast=0;
 for(int n=1;n<=32;n*=2){
 float dh=(p[min(N-1,j+n/2)*N+max(0,i-n)].h-q.h)/(ds*n);
 cast=max(cast,smooth(.45,.95,dh));
 oc+=.068f*sat(dh)+.052f*sat((p[j*N+min(N-1,i+n)].h-q.h)/(ds*n));
 }
 float sun=(1-cast)*nd,sky=(1-oc)*(.55+.45*inv);
 V c=q.c;
 c={c.r*(.50f*sky+1.16f*sun),c.g*(.56f*sky+1.04f*sun),c.b*(.72f*sky+.88f*sun)};
 float glint=powf(sat(inv*(-.48*dx-.11*dz+.87)),36);
 float a=intensity[k],x=world(i),z=world(j);
 float metal=m==2?sat((q.c.r-q.c.g)/80):0;
 float env=smooth(.007,.014,abs(z-.46*x+.022*dx+.06*dz-.003));
 float wetness=a*(m==0?.21:m==3?.08:1);
 c=mix(c,mix({40,63,92},{219,239,250},1-env),.31f*metal+wetness*.36f);
 c=c+V{252,229,184}*(glint*(.08+wetness*1.7+metal*.69)*(1-cast));
 if(m==1||m==2)c=c+V{20,48,72}*(wetness*.75f*env);
 if(base[k].bead>.00001)c=c+V{124,165,212}*(wetness*(.48*sat(dz)+.21*(1-inv)));
 q.c=c*(1-.41*sq(x/D)-.33*sq(z/D));
 }}
int main(int argc,char** argv){
 D=.158f;ds=D*1.36f/N;
 vector<RGB> pixels(W*H*2);
 int m,id;map<int,set<int>> needed;
 int timeline[6][4]={};int seq=0;
 while(cin>>m>>id){
  needed[m].insert(id);
  if(seq<24)timeline[seq/4][seq%4]=id;
  seq++;
 }
 if(seq!=288)throw runtime_error("expected full experiment");
 if(argc>1&&string(argv[1])=="verify"){
  ifstream plan("plan.txt");
  int ix=0; Surface field;map<int,vector<pair<int,int>>> jobs;
  while(plan>>m>>id)jobs[m].emplace_back(ix++,id);
  for(auto &[mat,tasks]:jobs){make(mat);m=mat;for(auto [seqNo,id]:tasks){
   wet(field,m,readWater(id));
   render(pixels.data(),W,field,field,0,.55);
   save("reference/"+to_string(seqNo)+".webp",pixels.data(),W,H,W);
  }}
  return ix==288?0:1;
 }
 if(argc==1){
  Surface field;
  for(auto &[material,ids]:needed){
   make(material);
   for(int ix:ids){
    wet(field,material,readWater(ix));
    render(pixels.data(),W,field,field,0,.55);
    save("still/"+to_string(material)+"-"+to_string(ix)+".webp",pixels.data(),W,H,W);
   }
  }
  return 0;
 }
 // Four synchronized views, one cloth. Before and after each touch
 // come from the same run as the database. The clock slows for each exchange.
 vector<Surface> records(4*2);
 array<array<Water,8>,4> marks;
 double amounts[4][8]={};
 ifstream touches("touches.bin",ios::binary);
 for(int m=0;m<4;m++){
  for(int t=0;t<8;t++){
   Water a;
   if(m==3&&t<=3){
    if(!touches.read((char*)a.data(),sizeof(a)))return 2;
   }else{
    int n=t<=3?(t>m?1:0):t-2;
    a=readWater(timeline[n][m]);
   }
   amounts[m][t]=accumulate(a.begin(),a.end(),0.0);
   marks[m][t]=a;
  }
 }
 const int width=1280,height=872;
 vector<unsigned> canvas(width*height);
 vector<RGB> tiles(W*H*4);
 const char* stages[]={"Cloth loaded","Touch cedar","Touch slate","Touch copper","Water spreads","Drying","Late drying","Dry surfaces"};
 const char* names[]={"Cedar","Slate","Copper","Indigo cloth"};
 double total=amounts[3][0];
 for(int k=0;k<720;k++){
  int t=k/90,prev=max(0,t-1);float mix=smooth(2,t<4?31:70,k%90);
  float camera=.5f-.48f*cosf(k/719.f*2*PI);
  if(k%90==0)for(int i=0;i<4;i++){
   if(t>0)swap(records[2*i],records[2*i+1]);
   if(t>0&&marks[i][t]==marks[i][prev])records[2*i+1]=records[2*i];
   else{make(i);wet(records[2*i+1],i,marks[i][t]);}
   if(!t)records[2*i]=records[2*i+1];
  }
  fill(canvas.begin(),canvas.end(),0xff101817);
  #pragma omp parallel for
  for(int m=0;m<4;m++){
   auto* tile=tiles.data()+m*W*H;
   render(tile,W,records[m*2],records[m*2+1],mix,camera);
   int panel=(m+1)%4,ox=panel%2*640,oy=panel/2*396+96;
   for(int y=0;y<344;y++)for(int x=3;x<W-3;x++){
    auto p=tile[(y+68)*W+x];canvas[(oy+y)*width+ox+x]=0xff000000|(p.r<<16)|(p.g<<8)|p.b;
   }
  }
  auto surface=cairo_image_surface_create_for_data((U*)canvas.data(),1,width,height,width*4);auto c=cairo_create(surface);
  auto color=[&](int v){cairo_set_source_rgba(c,((v>>16)&255)/255.,((v>>8)&255)/255.,(v&255)/255.,1);};
  auto label=[&](int x,int y,int px,string str,int rgb){
   cairo_select_font_face(c,"DejaVu Sans",0,1);cairo_set_font_size(c,px);color(rgb);
   cairo_move_to(c,x,y);cairo_show_text(c,str.c_str());
  };
  auto pct=[](double x){char b[48];snprintf(b,48,"%.1f%%",100*x);return string(b);};
  int gold=0xf5c78a,white=0xf1eee5,green=0x8ed4c1;
  label(18,33,16,"DIGITAL SAND    /    04",gold);
  label(502,34,22,stages[t],white);
  double air=1;
  for(int m=0;m<4;m++){
   int n=(m+1)%4,x=n%2*W,y=n/2*396+80;
   double portion=((1-mix)*amounts[m][prev]+mix*amounts[m][t])/total;
   air-=portion;
   label(x+18,y,19,names[m],t==m+1&&m<3?gold:white);
   label(x+526,y,18,pct(portion),green);
   color(0x354541);cairo_rectangle(c,x+200,y-10,290,5);cairo_fill(c);
   color(green);cairo_rectangle(c,x+200,y-10,290*portion,5);cairo_fill(c);
  }
  label(1000,33,17,"To air     "+pct(max(0.,air)),green);
  color(gold);cairo_rectangle(c,0,height-5,width*(k+1)/720.f,5);cairo_fill(c);
  cairo_surface_flush(surface);cairo_destroy(c);cairo_surface_destroy(surface);
  fwrite(canvas.data(),4,canvas.size(),stdout);
 }
}
