// One stable ID for every sediment sample on the registered survey.
using Key=uint64_t;
struct Stone{float x,y,h,r,ar,th,wet,score,size;P p;int id;Key key;};
using Set=unordered_set<Key>;
thread_local vector<Stone> pool;
void sediment(int kind,float step,float radius){
 for(int i=floorf((cx-radius)/step);i<=(cx+radius)/step;i++)
 for(int j=floorf((cz-radius)/step);j<=(cz+radius)/step;j++){
 int id=hash2(i,j,kind+8)&0xffffff;float x=(i+rnd(id,17))*step,y=(j+rnd(id,67))*step;
 float forward=(x-cx)*dx0+(y-cz)*dy0;
 if(forward<.01f || forward>radius||abs((x-cx)*dy0-(y-cz)*dx0)>forward*.91+step)continue;
 Ground g=at(x,y);
 if(g.e>g.h+min(.08f,step*.63f))continue;
 float wet=1-smooth(.09,1.7,g.d);
 float prob=.065+.52*wet+.25*g.b+.36*ns(x*2,y*2);
 if(rnd(id,33)>prob)continue;
 float r=step*(.069+.32*sq(rnd(id,16)))*(.63+.77*g.r);
 if(g.e-g.h>r*.28f)continue;
 float h=g.h;
 P p=proj(x,y,h);if(p.d<.065||p.d>radius)continue;
 r*=smooth(radius,.79*radius,p.d);
 float size=r*f/p.d;
 if(size<.54f||p.x< -size*1.6||p.x>W+size*1.6||p.y< -size*1.5||p.y>H+size*1.5)continue;
 float th=6.28*rnd(id,48),ar=.48+.5*rnd(id,13);
 float facing=abs(sinf(th-az));
 float flash=1.f/(1+sq((atan2f(x-cx,y-cz)-az)/.19f)+sq(((eye-h)/p.d-sz0)/.28f));
 float weight=.25f+shadeAt(x,y)*gap(x,y)*(.29f+1.28f*facing*wet+flash*2);
 float edge=sat(.5f+min(min(p.x,W-p.x),min(p.y,H-p.y))/(size*2));
 Key key=(Key(kind)<<56)|(Key(i+100000)<<28)|Key(j+100000);
 pool.push_back({x,y,h,r,ar,th,wet,max(.01f,edge)*weight*size*size,size,p,id,key});
 }}
void gather(){
 pool.clear();if(!shot)return;
 sediment(3,.55,18);sediment(4,.14,6);sediment(5,.033,3.4);if(shot==2)sediment(6,.009,1.6);
}
struct Vertex{P p; V c;};
void triangle(Vertex a,Vertex b,Vertex c,int seed,float size){
 float ux=b.p.x-a.p.x,uy=b.p.y-a.p.y,vx=c.p.x-a.p.x,vy=c.p.y-a.p.y;
 float det=ux*vy-uy*vx;if(abs(det)<1e-5f)return;
 float inv=1.f/det;
 int x0=max(0,(int)min({a.p.x,b.p.x,c.p.x})),x1=min(W-1,(int)max({a.p.x,b.p.x,c.p.x}));
 int y0=max(0,(int)min({a.p.y,b.p.y,c.p.y})),y1=min(H-1,(int)max({a.p.y,b.p.y,c.p.y}));
 for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
 float xx=i-a.p.x,yy=j-a.p.y;
 float u=(xx*vy-yy*vx)*inv,t=(yy*ux-xx*uy)*inv,q=1-u-t;
 if(min({u,t,q})<-.0001f)continue;
 float d=q*a.p.d+u*b.p.d+t*c.p.d;
 int k=j*W+i;
 if(depth[k]<d)continue;
 V col=a.c*q+b.c*u+c.c*t;
 if(size>5){
 float grain=rnd(i+seed,j)-.5f;
 col=col*(1+.185f*grain)+V{26,23,19}*smooth(.46,.5,grain);}
 paint(k,d,col);
 }}
void pebble(const Stone&s,bool high){
 float ca=cosf(s.th),sa=sinf(s.th);
 float h=s.r*(.31f+.45f*rnd(s.id,40));
 float lit=shadeAt(s.x,s.y)*gap(s.x,s.y);
 float k=rnd(s.id,39);
 V rock=mix({56,55,52},{188,170,144},k);
 if(rnd(s.id,93)<.23)rock=mix(rock,{146,89,59},.72f);
 rock=rock*(1-.24f*s.wet);
 int n=high?12:6,rings=high?4:2;
 Vertex ring[5][12];
 for(int j=0;j<=rings;j++){
 float rise=j/(float)rings,rad=j==rings?0:powf(1-powf(rise,2.5f),.46f);
 for(int i=0;i<(j==rings?1:n);i++){
 float a=i*6.2831853f/n;
 float sa0=sinf(a),ca0=cosf(a);
 int l=i*12/n;
 float r=rad*s.r*(.81f+.35f*rnd(s.id,l,391));
 float x=s.x+r*(ca0*ca-sa0*sa*s.ar),y=s.y+r*(ca0*sa+sa0*ca*s.ar);
 float z=s.h+h*(rise*(.86f+.19f*rnd(s.id,l,52))-.11f);
 if(j==0)z=min(at(x,y).h,z)-.001f;
 float nz=smooth(.05f,1.f,rise);
 float rim=(ca0*ca-sa0*sa)*sx+(ca0*sa+sa0*ca)*sy;
 float normal=sat((1-nz)*rim+sz0*nz);
 float gloss=powf(sat(.5f+.5f*cosf(a+s.th-atan2f(sy-(s.y-cz)/s.p.d,sx-(s.x-cx)/s.p.d))),12.f);
 float glint=s.wet*sq(rise)*gloss*(.5f+.5f*rnd(s.id,l,57));
 V col=V{rock.r*.48f,rock.g*.56f+3,rock.b*.69f+10}*(.42f+.68f*rise);
 col=col+(V{rock.r*1.36f,rock.g*1.1f,rock.b*(.88f-.31f*warm)}*normal+V{208,173,124}*glint)*lit;
 if(j==rings)col=rock*(.68f+.38f*lit)+V{11,12,17};
 ring[j][i]={proj(x,y,z),col*(.88f+.24f*rnd(s.id,l+17*j,37))};
 }}
 for(int j=0;j<rings;j++)for(int i=0;i<n;i++){
 int p=(i+1)%n;auto a=ring[j],b=ring[j+1];
 triangle(a[i],a[p],b[j+1==rings?0:i],s.id,s.size);
 if(j+1<rings)triangle(a[p],b[p],b[i],s.id,s.size);
 }}
void contacts(){
 for(auto &s:pool){
 float r=s.size;
 if(r<1.65f)continue;
 float cx0=s.p.x,cy=s.p.y;
 float xdir=sx*dy0-sy*dx0,ydir=(sx*dx0+sy*dy0)*sn;
 float length=min(2.4f,.47f/max(sz0,.1f));
 float offX=length*xdir,offY=length*ydir;
 for(int j=max(0,int(cy-r));j<=min(H-1,int(cy+r*(1+abs(offY))));j++)
 for(int i=max(0,int(cx0-r*(1.25f+abs(offX))));i<=min(W-1,int(cx0+r*(1.25f+abs(offX))));i++){
 int k=j*W+i;if(depth[k]<s.p.d-2.3f*s.r||depth[k]>s.p.d+4*s.r)continue;
 float x=(i-cx0)/r,y=(j-cy)/r;
 float ao=smooth(1.44,.25,sq(x)+sq(y*1.67f));
 float t=sat((x*offX+4*y*offY)/(.01f+sq(offX)+4*sq(offY)));
 float shadow=smooth(1,.18,sq(x-t*offX)+sq(2.6f*(y-t*offY)));
 screen[k]=rgb(v(screen[k])*(1-.56f*max(ao,shadow*.8f)));
 }}}
void draw(const Set &active,bool full=false){
 for(auto &s:pool){
 if(s.size>=3.0f)pebble(s,full||active.count(s.key));
 else {
 float c=(.57f+.67f*rnd(s.id,39))*shadeAt(s.x,s.y);
 ball(s.p,s.size,s.size*.61f,V{123,116,105}*c);}
 }}
