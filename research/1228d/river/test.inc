const int L=8;
struct Frame{
 RGB s[W*H];float d[W*H];
 void store(){memcpy(s,screen,sizeof s);memcpy(d,depth,sizeof d);}
 void load(){memcpy(screen,s,sizeof s);memcpy(depth,d,sizeof d);}
};
struct Slot{
 Frame buf;double shared,wood,grass,post,taa;int seen,up,bins[4],active[4];
} slots[L][8];
Frame ground[L],grove[L];
Memory mem[8];
const char* tags[]={"late","keep","amber","beech","cedar","allA","allB","allC"};
void init(int i){
 fr=i;pass=8;tests=leafs=rocks=grassN=0;
 setup(i/150,1,float(i%150)/149);jit=((i%2)-.5f)*.48f;
}
void process(int j,int i){
 double a0=cpu();init(i);heavens();land();double shared=cpu()-a0;
 ground[j].store();
 int n=i/150;double treecost[2]={};
 for(int k=0;k<2;k++){
  int late=(i+k)&1;
  ground[j].load();double start=cpu();
  if(late)Late::scatterNew(0,4.7,n==0?810:255);
  else scatterNew(0,4.7,n==0?810:255);
  treecost[late]=cpu()-start;
  if(!k)grove[j].store();
  else if(memcmp(grove[j].s,screen,sizeof screen)||memcmp(grove[j].d,depth,sizeof depth))abort();
 }
 for(int k=0;k<8;k++){
  trial=(k+i*3)%8;auto&slot=slots[j][trial];
  grove[j].load(); seenN=upN=0;fill_n(sz,4,0);fill_n(picked,4,0);
  auto scat=trial?scatterNew:Late::scatterNew;
  double start=cpu();
  if(n){scat(1,.34,35);scat(2,.068,7.4);}
  double mid=cpu();
  if(n){scat(3,.55,18);scat(4,.14,6);scat(5,.033,3.4);if(n==3)scat(6,.009,1.6);}
  finish();double end=cpu();
  slot.shared=shared;slot.wood=treecost[trial==0];slot.grass=mid-start;slot.post=end-mid;
  slot.seen=seenN;slot.up=upN;copy_n(sz,4,slot.bins);copy_n(picked,4,slot.active);
  slot.buf.store();
 }
}
int main(int argc,char**argv){
 string bed=argv[1];bool sample=argc>2 && string(argv[2])=="sample";
 int count=sample?4:argc>2?atoi(argv[2]):600;
 if(count<1||count>600)return 3;
 auto frame=[sample](int i){return sample?150*i+75:i;};
 if(!ifstream(bed+".bin",ios::binary).read((char*)dataA[1],sizeof dataA[1]))return 1;
 if(!ifstream("wind.bin",ios::binary).read((char*)flow,sizeof flow))return 2;
 double t0=cpu();field=dataA[1];pass=8;prepare();grow();
 double start=cpu()-t0;string prefix="out/"+bed;
 ofstream(prefix+".setup")<<setprecision(10)<<start<<endl;
 ofstream log(prefix+".csv");log<<"frame,tag,shared,trees,grass,post,taa,tufts,upgraded,s0,s1,s2,s3,u0,u1,u2,u3,changed,meanDelta\n"<<setprecision(10);
 omp_set_num_threads(8);
 for(int block=0;block<count;block+=L){
 int len=min(L,count-block);
 #pragma omp parallel for schedule(dynamic,1)
 for(int j=0;j<len;j++) process(j,frame(block+j));
 #pragma omp parallel for schedule(static,1)
 for(int k=0;k<8;k++){
  int ed=(k+block/L)%8;
  for(int j=0;j<len;j++){
   int i=frame(block+j);init(i);auto &r=slots[j][ed];r.buf.load();
   double begin=cpu();mem[ed].resolve(sample||i%150==0);r.taa=cpu()-begin;
   memcpy(r.buf.s,screen,sizeof screen);
   if(ed&&i%150%25==0){
    ofstream f(prefix+"-"+tags[ed]+"-"+to_string(i)+".rgb",ios::binary);f.write((char*)screen,sizeof screen);
   }
  }
 }
 for(int j=0;j<len;j++){
  int i=frame(block+j);
  auto base=slots[j][1].buf.s;
  for(int ed=0;ed<8;ed++){
   auto &r=slots[j][ed];long delta=0,cnt=0;
   for(int u=0;u<W*H;u++){
    RGB x=base[u],y=r.buf.s[u];
    int d=abs(x.r-y.r)+abs(x.g-y.g)+abs(x.b-y.b);delta+=d;cnt+=d>0;
   }
   if(!ed&&delta)abort();
   log<<i<<","<<tags[ed]<<","<<r.shared<<","<<r.wood<<","<<r.grass<<","<<r.post<<","<<r.taa<<","<<r.seen<<","<<r.up;
   for(auto x:r.bins)log<<","<<x;
   for(auto x:r.active)log<<","<<x;
   log<<","<<cnt<<","<<double(delta)/(W*H*3)<<'\n';
  }
 }log.flush();
 if(block%80==0)cerr<<bed<<" "<<block<<endl;
 }
}
