enum {Iron=140,Bronze,Limestone,Brick,Copper,Clock,Lantern,Lightbulb,Oak,Leaves,Roadbed};
vector<Tri> is[190];
vector<V> vs[190];
void quad(V a,V b,V c,V d,int m){
 auto&v=vs[m];uint j=v.size();v.insert(v.end(),{a,b,c,d});
 is[m].push_back({j,j+1,j+2});is[m].push_back({j,j+2,j+3});}
void box(V a,V b,int m){
 V X={b.x-a.x,0,0},Y={0,b.y-a.y,0},Z={0,0,b.z-a.z};
 quad(a,a+X,a+X+Z,a+Z,m);quad(b,b-X,b-X-Z,b-Z,m);
 quad(a,a+Z,a+Z+Y,a+Y,m);quad(b,b-Z,b-Z-Y,b-Y,m);
 quad(a,a+Y,a+X+Y,a+X,m);quad(b,b-Y,b-Y-X,b-X,m);}
void beam(V a,V b,float r,int m){
 V u=norm(cross(b-a,abs(b.x-a.x)>.001?V(0,1,0):V(1,0,0)))*r,v=norm(cross(b-a,u))*r;
 for(int j=0;j<4;j++){quad(a+u+v,b+u+v,b-u+v,a-u+v,m);V old=u;u=v;v=-old;}}
void spire(V p,float a,float b,float z,float h,int m,int n=8){
 auto at=[&](int j,float r,float h){float t=(j+.5f)*6.2831853f/n;return p+V(r*cosf(t),r*sinf(t),h);};
 for(int i=0;i<n;i++){quad(at(i,a,z),at(i+1,a,z),at(i+1,b,h),at(i,b,h),m);}}
V tower={107,16,0};
void square(){
 quad({-400,-300,-.015},{400,-300,-.015},{400,250,-.015},{-400,250,-.015},Roadbed);
 box({100.3,10,-.05},{114,22,.35},Limestone);box({100.8,10.6,.35},{113.5,21.4,.61},Brick);box({101.4,11.2,.61},{112.8,20.8,.81},Limestone);
 for(int k:{-1,1}){V o=tower+V(-4,k*4.9,0);beam(o,o+V(0,0,3.8),.081,Iron);spire(o,.24,.37,3.8,4.4,Lantern);spire(o,.51,.01,4.4,4.78,Iron);}
 for(int j=0;j<2;j++){float y0=j?19.1f:4.f;box({105,y0,0},{113,y0+8.9f,6.48},Brick);box({104.5,y0-.2f,6.48},{113.5,y0+9.1f,6.82},Limestone);for(int i=0;i<4;i++){float y=y0+i*2.1+.65;box({104.96,y,2},{105,y+1.23f,4.9},Lantern);beam({104.9f,y+.6f,2},{104.9f,y+.6f,5},.08,Bronze);}}
 auto tier=[](float z,float h,float r,int m){box(tower+V(-r,-r,z),tower+V(r,r,h),m);};
 tier(0,16,3.1,Brick);tier(0,7,3.28,Limestone);
 for(float z:{6.8f,7.2f,11.8f,12.f,16.f,16.35f})tier(z,z+.19,3.4,Limestone);
 for(int i:{-1,1})for(int j:{-1,1}){
 V q=tower+V(2.96*i,2.96*j,0);box(q-V(.3,.3,0),q+V(.3,.3,16),Limestone);
 spire(q,.34,.01,16.49,18.1,Copper);}
 quad(tower+V(-3.12,-1.64,12.46),tower+V(-3.12,1.64,12.46),tower+V(-3.12,1.64,15.74),tower+V(-3.12,-1.64,15.74),Clock);
 for(int j=-1;j<=1;j++){
 V p=tower+V(-3.14,1.62*j,8);box(p,p+V(.04,.84,3),Lantern);
 for(int k=0;k<9;k++)beam(p+V(-.02,0,k*.32),p+V(-.02,.84,k*.32),.04,Iron);}
 spire(tower,4.8,2.8,16.54,17.72,Copper);
 spire(tower,2.8,2.8,17.72,19.9,Lantern);
 for(int j=0;j<8;j++){float a=(j+.5f)*.78539816f;V p=tower+V(2.8*cosf(a),2.8*sinf(a),0);
 beam(p+V(0,0,17.68),p+V(0,0,20),.21,Limestone);}
 spire(tower,3.25,3.25,19.9,20.3,Bronze);spire(tower,3.25,2.2,20.3,21,Copper);
 spire(tower,2.2,.19,21,27.8,Copper);spire(tower,.12,.02,27.8,30.8,Bronze);
 spire(tower,.38,.38,27.7,28.3,Bronze);
 for(int j=0;j<2;j++){
 float x=j?65:31;
 auto at=[&](float t){return V(x+4*t,26.85-28*t,8.2-7.1*t*(1-t));};
 for(int k=0;k<40;k++){
 V p=at(k*.025f);beam(p,at((k+1)*.025f),.017,Iron);
 if(k%2==1){beam(p,p-V(0,0,.145),.034,Iron);spire(p,.064,.055,-.234,-.135,Lightbulb);}}}
 for(int i=0;i<65;i++){
 V base={-32+2.85f*i,2.1f+R(i,8)*1.5f,0};if(i%5||abs(base.x-12)<4)continue;
 float z=6+5*R(i);beam(base,base+V(0,0,z),.16,Oak);
 for(int j=0;j<18;j++){
 float t=j*2.4f;
 V top=base+V(2.25*cosf(t),2.25*sinf(t),z*.71+R(i,j)*z*.38);
 beam(base+V(0,0,z*.38),top,.062,Oak);
 for(int k=0;k<410;k++){
 V s=V(R(i,j,k)-.5,R(i+1,j,k)-.5,R(i+2,j,k)-.5);if(len(s)>.49)continue;
 V p=top+s*4;V a=V(R(k),R(k,j),R(k,i))*.24f,b=V(-R(k),R(i,k),R(j,k))*.22f;
 quad(p-a,p+b,p+a,p-b,Leaves);}}}
 for(int i=140;i<=Roadbed;i++)if(vs[i].size())addTris(world,i,vs[i].data(),12,vs[i].size(),is[i].data(),is[i].size());}
