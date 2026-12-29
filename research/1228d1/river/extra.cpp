#include "inherit.h"
#include "path.h"
#include "light.h"
#include "stone.h"
struct Plan {Set ids;int gas=0,wakes=0;};
Plan choose(int mode,const Set&prev,bool cut){
 vector<pair<float,Key>> ranked;
 for(const auto &s:pool)if(s.size>=3){
 float q=mode==0?s.size*s.size:s.score;
 if(mode==5){q=s.size*s.size;if(prev.count(s.key))q*=3.5f;}
 if(mode==4){
   q=s.size*sqrtf(s.score);
   if(prev.count(s.key))q*=3.5f;
 }
 if(mode==2&&prev.count(s.key))q*=1.75f;
 ranked.push_back({q,s.key});}
 sort(ranked.rbegin(),ranked.rend());Plan p;
 for(auto [score,key]:ranked){
 int wake=!cut&&!prev.count(key),due=66+33*wake;
 if(p.gas+due>970)continue;
 p.gas+=due;p.ids.insert(key);p.wakes+=wake;
 if(p.gas+66>970)break;}
 return p;
}
using Image=array<RGB,W*H>;
thread_local Image under,finalPic,basePic,refPic;
thread_local float underD[W*H];
int lastErr[6][W*H*3];
Memory keep,oldMem;
void restore(){memcpy(depth,underD,sizeof depth);memcpy(screen,under.data(),sizeof screen);}
void save(string name){
 unsigned char* bytes;size_t n=WebPEncodeRGB((U*)screen,W,H,W*3,92,&bytes);
 ofstream("plates/"+name+".webp",ios::binary).write((char*)bytes,n);WebPFree(bytes);
}
struct Stats{long long err=0,temporal=0,changed=0,strong=0;};
Stats compare(int mode,bool cut){
 Stats s;
 for(int i=0;i<W*H*3;i++){
 int a=((U*)screen)[i],b=((U*)refPic.data())[i],e=a-b;
 s.err+=abs(e);
 if(!cut)s.temporal+=abs(e-lastErr[mode][i]);lastErr[mode][i]=e;}
 return s;
}
int main(int argc,char**argv){
 bed=atoi(argv[1]);shot=atoi(argv[2]);int n=atoi(argv[3]);loadWorld();
 string key=to_string(bed)+to_string(shot);
 ofstream log("out/"+key+(argc>4?"-extra.csv":".csv"));
 log<<"frame,mode,eligible,active,wakes,gas,rgb_l1,delta_l1,switch8,switch24,base_s,relight_s,policy_s,detail_s,full_s,active_ids\n";
 Plan prev[6];int peak[6]={};
 #pragma omp parallel for ordered schedule(dynamic,1) num_threads(5)
 for(int i=0;i<n;i++){
 double t0=cpu();relight=false;camera(shot,i/float(n-1));classic();
 double tb=cpu()-t0;memcpy(basePic.data(),screen,sizeof screen);
 double t1=cpu();newLight();gather();contacts();
 double tl=cpu()-t1;
 memcpy(under.data(),screen,sizeof screen);memcpy(underD,depth,sizeof depth);
 int eligible=count_if(pool.begin(),pool.end(),[](auto&s){return s.size>=3;});
 double t2=cpu();draw({},true);grade();double tf=cpu()-t2;
 memcpy(refPic.data(),screen,sizeof screen);
 bool still=argc==4&&(i==0||i==n-1||i%8==4);
 string label=key+"-"+to_string(i)+"-";
 if(still)save(label+"full");
 #pragma omp ordered
 {
 for(int mode=argc>4?5:0;mode<(argc>4?6:5);mode++){
 double t=cpu();
 Plan plan=mode==3?Plan{}:choose(mode,prev[mode].ids,i==0);double tp=cpu()-t;
 restore();t=cpu();draw(plan.ids);grade();double td=cpu()-t;
 auto r=compare(mode,i==0);
 if(still&&mode!=0&&mode<5)save(label+(mode==1?"now":mode==2?"keep":mode==4?"blend":"coarse"));
 if(mode!=3){
 memcpy(finalPic.data(),screen,sizeof screen);
 if(i&&prev[mode].ids!=plan.ids){
 restore();draw(prev[mode].ids);grade();
 for(int k=0;k<W*H;k++){
 RGB a=screen[k],b=finalPic[k];int d=max({abs(a.r-b.r),abs(a.g-b.g),abs(a.b-b.b)});
 r.changed+=d>=8;r.strong+=d>=24;}
 if(r.changed>peak[mode]){
 peak[mode]=r.changed;
 string target="out/"+key+"-"+to_string(mode)+".rgb";
 ofstream stream(target,ios::binary);stream.write((char*)screen,sizeof screen);stream.write((char*)finalPic.data(),sizeof screen);
 }}
 prev[mode]=plan;
 if(mode==4||!shot){
 memcpy(screen,finalPic.data(),sizeof screen);
 // The two LOD states have different depth. Restore chosen depth for TAA.
 if(i){restore();draw(plan.ids);memcpy(screen,finalPic.data(),sizeof screen);}
 keep.resolve(i==0);
 fwrite(screen,1,sizeof screen,stdout);
 }}
 log<<i<<","<<mode<<","<<eligible<<","<<plan.ids.size()<<","<<plan.wakes<<","<<plan.gas<<","<<r.err<<","<<r.temporal<<","<<r.changed<<","<<r.strong<<","<<tb<<","<<tl<<","<<tp<<","<<td<<","<<tf<<",";
 for(auto id:plan.ids)log<<id<<" ";log<<"\n";
 if(!shot)break;
 }
 if(still){memcpy(screen,basePic.data(),sizeof screen);save(label+"original");}
 }
 }}
