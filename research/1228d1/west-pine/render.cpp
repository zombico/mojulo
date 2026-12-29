#include "light.h"
#include "lens.h"
struct RGB{unsigned char r,g,b;};
void draw(string path){
 vector<Layers> stacks(pass==7?width*height:0);
 vector<V> pixels(width*height);vector<RGB> final(width*height);
 long long b=0,r=0,h=0;
 double start=omp_get_wtime();
 #pragma omp parallel reduction(+:b,r,h)
 {
 beyond=mirrorHits=mirrorRays=0;
 #pragma omp for schedule(dynamic,4)
 for(int j=0;j<height;j++)for(int i=0;i<width;i++){
 V v;int id=j*width+i;
 for(int s=0;s<quality;s++){
 float dx=quality==1?.5f:frac((s+.5f)*.754877666f+R(id,42)*.23f);
 float dy=quality==1?.5f:frac((s+.5f)*.569840296f+R(id,7)*.23f);
 float x=(i+dx-width*.5f)/height,y=(height*.5f-j-dy)/height;
 V dir=norm(cam.front*cam.lens+cam.right*x+cam.up*y);
 auto L=shade(cam.eye,dir,0,id*41+s);
 if(pass==7)stacks[id].add(L,1.f/quality);
 if(pass==8){
 if(shot==24||shot==19){
 for(int k:{4,3,2,1})L.c[k]=L.c[k]*(shot==24?1-sm(.24f+.14f*(4-k),.29f+.14f*(4-k),clockT):0.f);}}
 v+=L.sum();}
 pixels[id]=v/float(quality);}
 b+=beyond;r+=mirrorRays;h+=mirrorHits;
 }
 if(pass==7){
 for(int k=0;k<7;k++){
 for(int i=0;i<width*height;i++)pixels[i]=stacks[i].c[k];
 glare(pixels);
 for(int i=0;i<width*height;i++){
 float x=2.f*(i%width)/width-1,y=2.f*(i/width)/height-1;
 V v=pixels[i]*((1-.23f*(x*x+y*y))*exposure*.58f);
 auto encode=[](float a){return (unsigned char)(sat(cbrtf(max(0.f,a)*.25f))*255+.5f);};
 final[i]={encode(v.x),encode(v.y),encode(v.z)};}
 ofstream file(path+to_string(k)+".ppm",ios::binary);
 file<<"P6\n"<<width<<" "<<height<<"\n255\n";file.write((char*)final.data(),3*final.size());}
 cerr<<"Stack "<<path<<" "<<omp_get_wtime()-start<<" s"<<endl;return;}
 glare(pixels);
 for(int i=0;i<width*height;i++){
 int x=i%width,y=i/width;
 float fall=1-.23f*(sq(float(x)/width*2-1)+sq(float(y)/height*2-1));
 V c=tone(pixels[i]*fall);
 float grain=(R(i,3)-.5f)*.012f;
 auto sr=[&](float f){return (unsigned char)(sat(f+grain)*255+.5f);};
 final[i]={sr(c.x),sr(c.y),sr(c.z)};}
 if(path=="-")fwrite(final.data(),3,final.size(),stdout);
 else {ofstream f(path+".ppm",ios::binary);f<<"P6\n"<<width<<" "<<height<<"\n255\n";f.write((char*)final.data(),3*final.size());}
 cerr<<path<<","<<shot<<","<<period<<","<<pass<<","<<width<<","<<height<<","<<quality<<","<<r<<","<<h<<","<<b<<","<<omp_get_wtime()-start<<endl;
}
int main(int argc,char**argv){
 pass=atoi(argv[1]);width=atoi(argv[2]);height=atoi(argv[3]);quality=atoi(argv[4]);city(pass);
 int s,t;float a;string name;
 while(cin>>s>>a>>t>>name){compose(s,a,t);draw(name);}
}
