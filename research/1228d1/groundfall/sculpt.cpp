// Orthographic close-up of the posed leg. Scene depth increases toward
// the lens. Surface normals come from the same indexed mesh as the WebGL study.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <vector>
using namespace std;
const int W=576,H=592;
struct V {float x,y,z,nx,ny,nz;};
struct Pt {float v[10];};
static float dep[W*H];
static unsigned char rgb[H][W*2][3];
static unsigned char toByte(float a){return (unsigned char)clamp(a,0.f,255.f);}
static void pixel(int x,int y,int side,float a,float b,float c){
 auto p=rgb[y][x+W*side];p[0]=toByte(a);p[1]=toByte(b);p[2]=toByte(c);
}
int main(){
 unsigned count,indices;if(fread(&count,4,1,stdin)!=1||fread(&indices,4,1,stdin)!=1)return 1;
 vector<unsigned> f(indices);
 vector<Pt> p(count);vector<V> v(count);
 if(fread(f.data(),4,indices,stdin)!=indices)return 1;
 float header[107];
 while(true){
  for(int side=0;side<2;side++){
   if(fread(header,4,107,stdin)!=107)return 0;
   float a=header[0]*M_PI/180,s=sin(a),c=cos(a),base=header[1],L=header[2]*M_PI/180;
   bool close=false;
   float zoom=.47f,cy=512;
   float centerX=0,centerY=header[100];
   auto proj=[&](float x,float y,float z){
    x-=centerX;y-=centerY;float f=-s*x+c*y;
    return V{288+zoom*(c*x+s*y),cy-zoom*(.99f*(z-base)-.141f*f),f*.99f+.141f*(z-base),0,0,0};
   };
   if(fread(p.data(),sizeof(Pt),count,stdin)!=count)return 1;
   for(unsigned i=0;i<count;i++){
    auto u=p[i].v;
    v[i]=proj(u[0],u[1],u[2]);
    v[i].nx=c*u[3]+s*u[4];v[i].ny=u[5];v[i].nz=c*u[4]-s*u[3];
   }
   fill_n(dep,W*H,-1e5f);
   float lx=sin(L)*.83,ly=.558,lz=cos(L)*.83;
   for(int y=0;y<H;y++)for(int x=0;x<W;x++){
    float u=(x-268)*.0024,w=(y-180)*.003;
    float bg=exp(-1.7*(u*u+w*w));pixel(x,y,side,28+36*bg,41+40*bg,45+37*bg);
   }
   for(int y=375;y<H;y++)for(int x=0;x<W;x++){
    float l=(x-288)/zoom,f=(y-cy)/(zoom*.141f),wx=l*c-s*f+centerX,wy=l*s+c*f+centerY;
    float grid=min(fabsf(remainderf(wx,200)),fabsf(remainderf(wy,200)))<1.8;
    float shade=0;
    for(int j=0;j<2;j++){
     float *q=header+3+14*j+9;
     float tx=wx-q[0],ty=wy-q[1]-49;
     shade+=expf(-tx*tx/10000-ty*ty/24000-(q[2]-base)/60.f);
     for(int k:{0,5,9}){
      float *fp=header+31+33*j+3*k;
      float qx=wx-fp[0],qy=wy-fp[1];
      shade+=1.44f*expf(-qx*qx/3200-qy*qy/5500-(fp[2]-base)/18.f);
     }
    }
    float w=clamp((y-375.f)/65,0.f,1.f),g=10*grid-18*shade;
    float edge=0,green=0;
    for(int j=0;j<3;j++){
     float x0=wx-header[101+j*2],y0=wy-header[102+j*2]-64;
     float border=max(fabsf(x0)-70,fabsf(y0)-152);
     if(border<0)g+=4;
     if(fabsf(border)<(abs(y0)>145?9:2.2)){edge=1;green=(j==1);}
    }
    auto v=rgb[y][x+side*W];pixel(x,y,side,v[0]*(1-w)+(60+g+edge*(76-72*green))*w,v[1]*(1-w)+(76+g+edge*57)*w,v[2]*(1-w)+(79+g+edge*(10+35*green))*w);
   }
   for(unsigned k=0;k<indices;k+=3){
    auto A=v[f[k]],B=v[f[k+1]],C=v[f[k+2]];
    const int x0=max(0,(int)ceil(min({A.x,B.x,C.x}))),x1=min(W-1,(int)floor(max({A.x,B.x,C.x})));
    const int y0=max(0,(int)ceil(min({A.y,B.y,C.y}))),y1=min(H-1,(int)floor(max({A.y,B.y,C.y})));
    if(y0>y1||x0>x1)continue;
    float ux=B.x-A.x,uy=B.y-A.y,vx=C.x-A.x,vy=C.y-A.y,D=ux*vy-uy*vx;
    if(fabsf(D)<1e-7f)continue;
    float inv=1.f/D;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
     float m=((x-A.x)*vy-(y-A.y)*vx)*inv,n=((y-A.y)*ux-(x-A.x)*uy)*inv,l=1-m-n;
     if(m<-.0001||n<-.0001||l<-.0001)continue;
     float depth=A.z*l+B.z*m+C.z*n;
     float &d=dep[y*W+x];if(depth<=d)continue;d=depth;
     float nx=A.nx*l+B.nx*m+C.nx*n,ny=A.ny*l+B.ny*m+C.ny*n,nz=A.nz*l+B.nz*m+C.nz*n;
     const float mag=1.f/sqrtf(max(1e-9f,nx*nx+ny*ny+nz*nz));
     nx*=mag;ny*=mag;nz*=mag;
     float nd=nx*lx+ny*ly+nz*lz;
     float energy=.34f+.68f*max(0.f,.15f+.85f*nd)+.07f*ny;
     float rim=powf(max(0.f,.81f*nx+.42f*ny-.4f*nz),3);
     float spec=powf(max(0.f,(nd+nz)/sqrtf(2+2*lz)),24);
     auto ra=p[f[k]].v,rb=p[f[k+1]].v,rc=p[f[k+2]].v;
     float a=ra[6]*l+rb[6]*m+rc[6]*n, row=ra[7]*l+rb[7]*m+rc[7]*n;
     bool lower=(row>=-8.1f&&row<85.f&&abs(a)<1.5f);
     float rr=171*energy+22*spec+43*rim,gg=183*energy+23*spec+58*rim,bb=179*energy+29*spec+67*rim;
     if(ra[7]>150&&rb[7]>150&&rc[7]>150&&!lower && row>170 && row<200){
      float hip=190.f-10.5f*expf(-powf((a-31)/14,2))-5*clamp((a-34)/25,0.f,1.f);
      float ink=clamp(1.22f-fabsf(row-hip)*.55f,0.f,1.f);
      rr+=80*ink;gg+=28*ink;bb*=1-.4*ink;
     }
     if(ra[7]<85&&rb[7]<85&&rc[7]<85&&lower&&row>=53){
      bool sole=row>72;float panel=(row>55&&row<57)||(row>64&&row<67&&abs(a)>.65);
      rr=sole?196*energy:35*energy+16*spec+24*panel;
      gg=sole?206*energy:55*energy+25*spec+90*panel;
      bb=sole?188*energy:65*energy+30*spec+78*panel;
     }
     pixel(x,y,side,rr,gg,bb);
    }
   }
   for(int y=0;y<H;y++)for(int x=0;x<W;x++){
    float depth=dep[y*W+x];if(depth< -1e4)continue;
    float dark=0;
    for(int r:{5,12,24}){
     for(int dx:{-r,0,r})for(int dy:{-r,0,r}){
      if(!dx&&!dy)continue;
      if(x+dx<0||x+dx>=W||y+dy<0||y+dy>=H)continue;
      float rise=dep[(y+dy)*W+x+dx]-depth;
      if(rise>r*.6f&&rise<95)dark+=min(1.f,(rise/r-.6f)*.8f);
     }
    }
    auto q=rgb[y][x+side*W];float gain=1-.014*dark;
    q[0]*=gain;q[1]*=gain;q[2]*=gain;
   }
   for(int j=0;j<2;j++){
    auto pin=[&](float* p){return proj(p[0],p[1],p[2]);};
    float *q=header+3+j*14;
    if(close&&j)continue;
    float *foot=header+31+33*j;
    V points[4]={pin(q),pin(q+3),pin(q+6),pin(foot+30)};
    auto circle=[&](V p,float r,float R,float G,float B,float alpha){
     for(int i=max(0,(int)(p.x-r-1));i<=min(W-1,(int)(p.x+r+1));i++)
      for(int k=max(0,(int)(p.y-r-1));k<=min(H-1,(int)(p.y+r+1));k++){
       float t=alpha*clamp(r+.45f-hypotf(i-p.x,k-p.y),0.f,1.f);
       auto cur=rgb[k][i+W*side];pixel(i,k,side,cur[0]*(1-t)+t*R,cur[1]*(1-t)+t*G,cur[2]*(1-t)+t*B);
      }
    };
    if(!j){
     auto line=[&](V u,V v,float r,float alpha,int dashed){
      int N=max(2,int(hypotf(v.x-u.x,v.y-u.y)));
      for(int k=0;k<=N;k++){
       if(dashed&&k%11>=5)continue;
       float t=k/float(N);circle({u.x+(v.x-u.x)*t,u.y+(v.y-u.y)*t,0,0,0,0},r,255,240,203,alpha);
      }
     };
     V mid=pin(header+97),floorPt=proj(header[97],header[98],base);
     line(pin(header+3),pin(header+17),1.65,.85,0);
     line(mid,floorPt,1.15,.7,1);
     for(V v:{mid,floorPt}){
      circle(v,7,31,49,53,1);circle(v,5,255,240,203,1);
     }
    }
    float r=j?55:243,g=j?238:190,b=j?200:95;
    for(int k=0;k<3;k++){
     auto p=points[k],q=points[k+1];
     for(int i=0;i<=180;i++){
      float t=i/180.f;
      circle(V{p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,0,0,0,0},1.18,r,g,b,.85);
     }
    }
    for(int k=0;k<9;k++){
     V a=pin(foot+3*k),b1=pin(foot+3*k+3);
     int steps=max(2,int(hypot(a.x-b1.x,a.y-b1.y)));
     for(int i=0;i<=steps;i++){
      float t=i/float(steps);
      V v={a.x+(b1.x-a.x)*t,a.y+(b1.y-a.y)*t,0,0,0,0};
      circle(v,close?3:2,12,26,26,.95);circle(v,close?1.9:1.2,r,g,b,.98);
     }
    }
    for(int k:{0,27,30}){circle(pin(foot+k),close?6:4,20,35,39,1);circle(pin(foot+k),close?4:2.7,r,g,b,1);}
    for(int k=0;k<3;k++){
     circle(points[k],6,20,35,39,1);
     circle(points[k],4,r,g,b,1);
    }
   }
  }
  fwrite(rgb,1,sizeof(rgb),stdout);
 }
}
