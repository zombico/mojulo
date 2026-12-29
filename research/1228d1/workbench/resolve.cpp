// Cross-bilateral light-field resolve. A common kernel preserves source additivity.
#include "palette.h"
float luminance(V v){return v.r*.23f+v.g*.69f+v.b*.08f;}
struct Sample {V L[5];};
struct Guide {float a,b,c,d;};
int main(int argc,char**argv){
 ifstream f(argv[1],ios::ate|ios::binary);if(!f)return 2;size_t size=f.tellg();f.seekg(0);
 vector<Sample> data(size/sizeof(Sample));f.read((char*)data.data(),size);
 int w=round(sqrt(data.size()*16/9.)),h=w*9/16;assert(w*h==data.size());
 vector<Sample> temp(data.size());vector<Guide> G(data.size());
 bool loft=atoi(argv[3]);float strength=atof(argv[4]);
 for(int step=1;step<=(loft?4:2);step*=2){
  for(int i=0;i<w*h;i++){
   auto v=data[i].L;
   V total=v[0]+v[1]+v[2];
   G[i]={logf(.014f+luminance(total)),logf(.024f+luminance(v[3])),logf(.018f+luminance(v[1])),logf(.03f+luminance(v[0]))};
  }
  #pragma omp parallel for
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   int i=y*w+x;
   Guide g=G[i];
   float sv=(loft?.45f:.31f)*strength/sqrtf(step);
   float norm=0;Sample q{};
   for(int j=-2;j<=2;j++)for(int k=-2;k<=2;k++){
    int X=x+k*step,Y=y+j*step;
    if(X<0||X>=w||Y<0||Y>=h)continue;
    int idx=X+Y*w;Guide b=G[idx];
    float dist=.62f*sq(g.a-b.a)+sq(g.b-b.b)*(loft?1.5f:2.6f)+.12f*sq(g.c-b.c)+.08f*sq(g.d-b.d);
    float weight=expf(-.45f*(k*k+j*j)-dist/(sv*sv));
    norm+=weight;
    for(int t=0;t<5;t++)q.L[t]=q.L[t]+data[idx].L[t]*weight;
   }
   for(int t=0;t<5;t++)temp[i].L[t]=q.L[t]*(1.f/norm);
  }
  data.swap(temp);
 }
 ofstream out(argv[2],ios::binary);out.write((char*)data.data(),size);
}
