// Directional radiance at the observer. Static twilight, distances in km.
namespace evening {
constexpr float pi=3.14159265f;
constexpr int W=3072,H=768;
vector<uint> dome;
V basis[6];
float noise3(V p){
 int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);
 float a=sm(0,1,p.x-x),b=sm(0,1,p.y-y),c=sm(0,1,p.z-z);
 auto row=[&](int z){return (1-b)*((1-a)*R(x,y,z)+a*R(x+1,y,z))+b*((1-a)*R(x,y+1,z)+a*R(x+1,y+1,z));};
 return row(z)*(1-c)+row(z+1)*c;
}
float vapor(V p,int steps){
 V q=p*V(.84,1.21,2.1)+V(13.6,14.1,7.71);
 q.x+=.42f*(noise(q.y*2.18f,q.x*2.18f)-.5f);q.y+=.47f*(noise(q.x*1.64f,q.y*1.64f)-.5f);
 float n=0,w=.53;
 for(int i=0;i<steps;i++){
 n+=w*(noise3(q)-.5f);w*=.545f;
 q=V(q.x*1.68f+q.y*1.29f,q.y*1.68f-q.x*1.29f,q.z*2.02f)+V(3.74,5.2,1.1);
 }
 float h=(p.z-1.39f)/.42f;
 return sat((n-.026f-.17f*h*h)*6.8f);
}
V horizonColor(float align){
 return V(.37,.51,.76)+V(.85,.248,.055)*powf(align,4)+V(1.7,.64,.14)*powf(align,23);
}
V radiance(V d){
 float z=d.z;
 V west=norm({sun.x,sun.y,0});
 float g=sat(dot(west,norm({d.x,d.y,0})));
 float hot=powf(g,13);
 V haze=horizonColor(g);
 V sky=mix({.018,.061,.16},{.114,.313,.64},expf(-z*3.85f));
 sky+=V(.36,.21,.225)*expf(-z*7)*(1+hot*.7f);
 sky+=V(1.6,.39,.065)*expf(-z*10)*hot;
 sky+=V(2.81,1.21,.35)*expf(-z*19)*powf(g,50);
 float u=d.x/(z+.052f),v=d.y/(z+.052f);
 float x=u*.47+v*.35,y=(v*.85-u*.32)*3.4;
 float bend=noise(x*1.6f,y*.18f)*1.7f+.39f*noise(x*7.4,y*.5f);
 float wisps=0,w=.54f;
 for(int j=0;j<6;j++){wisps+=w*noise(x+23,y+bend);x=x*2.13f+11;y=y*2.13f+4;bend*=2.13f;w*=.51;}
 float cirrus=sm(.46,.8,wisps)*sm(.03,.24,z);
 sky+=V(.53,.29,.18)*cirrus*(.24+hot*.74);
 // Ray march a broken cloud deck, with four short density probes toward the sun.
 int steps=26;float inv=1/(z+.001f);float step=min(.84f*inv/steps,.167f);
 float T=1;V cloud;
 if(z>.048f)for(int j=0;j<steps;j++){
 V p=d*((.97f*inv)+(j+.5f)*step);
 float a=vapor(p,6);if(a<.002f)continue;
 float tau=0;
 for(float s:{.075f,.21f,.5f,1.0f})tau+=vapor(p+sun*s,3)*(.27f+s);
 float side=expf(-tau*3.45f)*(.73f+.27f*sm(.98,1.61,p.z));
 V shade=mix(V(.036,.062,.124),V(.117,.155,.238),sm(.99,1.75,p.z));
 V lit=shade+V(1.75,.519,.184)*side*(.26f+.74f*powf(g,4))*(1-.33f*a);
 float extinction=expf(-8.0f*step*a);
 cloud+=lit*(T*(1-extinction));T*=extinction;if(T<.005)break;
 }
 V result=mix(sky,cloud+sky*T,sm(.05,.21,z)*.99f);
 return mix(haze,result,sm(0,.083,z));
}
// One shared exponent and three nine-bit mantissas per direction.
uint pack(V a){
 int e=clamp(16+ilogbf(max(a.x,max(a.y,a.z))),0,31);
 float m=ldexpf(1.f,24-e);auto channel=[&](float f){return min(511u,(uint)(f*m+.5f));};
 return channel(a.x)|(channel(a.y)<<9)|(channel(a.z)<<18)|(uint(e)<<27);}
V read(int x,int y){uint u=dome[y*W+x%W];return V(u&511,(u>>9)&511,(u>>18)&511)*ldexpf(1.f,int(u>>27)-24);}
V sample(V d){
 float x=(atan2f(d.y,d.x)/(2*pi)+1)*W,y=asinf(sat(d.z))*(2*(H-1)/pi);
 int i=x,j=min(H-2,int(y));return mix(mix(read(i,j),read(i+1,j),frac(x)),mix(read(i,j+1),read(i+1,j+1),frac(x)),y-j);}
void make(){
 if(!dome.empty())return;
 dome.resize(W*H);
 ifstream input("dusk.cache",ios::binary);
 if(!input.read((char*)dome.data(),4*W*H)){
 #pragma omp parallel for schedule(dynamic,2)
 for(int y=0;y<H;y++){
 float a=.5f*pi*y/(H-1);
 for(int x=0;x<W;x++){float b=2*pi*x/W;V d={cosf(a)*cosf(b),cosf(a)*sinf(b),sinf(a)};
 dome[y*W+x]=pack(radiance(d));}}
 ofstream out("dusk.cache",ios::binary);out.write((char*)dome.data(),4*W*H);}
 // Cosine-weighted integration for the six faces of a diffuse irradiance cube.
 for(int i=0;i<6144;i++){
 float z=(i+.5f)/6144,az=i*2.39996323f,r=sqrtf(1-z*z);
 V d={r*cosf(az),r*sinf(az),z},a=sample(d)*(2.f/6144);
 basis[d.x<0]+=a*abs(d.x);basis[2+(d.y<0)]+=a*abs(d.y);basis[4]+=a*z;
 }
 basis[5]=basis[4]*V(.21,.19,.17);
 for(int i=0;i<4;i++)basis[i]+=basis[5]*.5f;
 for(auto a:basis)cerr<<"I "<<a.x<<" "<<a.y<<" "<<a.z<<endl;
}
V bounce(V n){return basis[n.x<0]*sq(n.x)+basis[2+(n.y<0)]*sq(n.y)+basis[4+(n.z<0)]*sq(n.z);}
}
