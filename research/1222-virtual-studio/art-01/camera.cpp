#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
using namespace std;
struct V{
 double x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(double k)const{return {x*k,y*k,z*k};}
 double dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1/max(1.e-15,sqrt(dot(*this))));}
};
const int W=1440,H=900;
double D[H][W];unsigned char P[H][W][3];
unsigned char ids[H][W];
int main(int argc,char**v){
FILE *labels=fopen("ids.bin","rb");
 V eye{atof(v[1]),atof(v[2]),atof(v[3])},at{atof(v[4]),atof(v[5]),atof(v[6])};
 V f=(at-eye).unit(),r=f.cross({0,1,0}).unit();if(r.dot(r)<.9)r={1,0,0};V u=r.cross(f);
 for(auto &row:P)for(auto& p:row)p[0]=218,p[1]=230,p[2]=224;
 FILE*file=fopen("mesh.bin","rb");float t[12];int layer=0;
 while(true){if(fread(t,4,12,file)!=12){if(layer++)break;fclose(file);file=fopen("extra.bin","rb");if(!file)break;continue;}
int id=fgetc(labels);
 V a[3],b[5],q[3];
 for(int k=0;k<3;k++){q[k]=V{t[3*k],t[3*k+1],t[3*k+2]}-eye;a[k]={q[k].dot(r),q[k].dot(u),q[k].dot(f)};}
 int m=0;
 for(int k=0;k<3;k++){V x=a[k],y=a[(k+1)%3];if(x.z>.045)b[m++]=x;if((x.z>.045)!=(y.z>.045))b[m++]=x+(y-x)*((.045-x.z)/(y.z-x.z));}
 if(m<3)continue;
 V n=(q[1]-q[0]).cross(q[2]-q[0]).unit();if(q[0].dot(n)>0)n=n*(-1);
 double light=.52+.52*max(0.,n.dot(V{.45,.84,.3}))+.13*n.y;
 for(int j=0;j<m;j++)b[j]={720+810*b[j].x/b[j].z,450-810*b[j].y/b[j].z,1/b[j].z};
 for(int j=2;j<m;j++){
 V o=b[0],s=b[j-1]-o,h=b[j]-o;double det=s.x*h.y-h.x*s.y;if(abs(det)<1e-9)continue;
 int x0=max(0.,ceil(o.x+min({0.,s.x,h.x}))),x1=min(W-1.,o.x+max({0.,s.x,h.x})),y0=max(0.,ceil(o.y+min({0.,s.y,h.y}))),y1=min(H-1.,o.y+max({0.,s.y,h.y}));
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
 double A=((x-o.x)*h.y-(y-o.y)*h.x)/det,B=((y-o.y)*s.x-(x-o.x)*s.y)/det;
 if(A<0||B<0||A+B>1)continue;
 double depth=o.z+s.z*A+h.z*B;if(depth<=D[y][x])continue;D[y][x]=depth;ids[y][x]=id;
 double fog=min(.85,.009/depth);
 for(int c=0;c<3;c++)P[y][x][c]=clamp((1-fog)*light*t[c+9]+fog*(197+c*6),0.,255.);
 }
 }
 }
fwrite(ids,1,sizeof(ids),fopen("tags.bin","wb"));
 printf("P6\n%d %d\n255\n",W,H);fwrite(P,1,sizeof(P),stdout);
 FILE*dep=fopen("depth.ppm","wb");fprintf(dep,"P6\n%d %d\n255\n",W,H);for(auto &row:D)for(double d:row){int v=d>0?min(65535.,round(1000/d)):65535;fputc(v>>8,dep);fputc(v&255,dep);fputc(0,dep);}fclose(dep);
}
