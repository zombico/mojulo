// Small declarations for the Embree 4 shared library. Single triangle geometry, single-level scene.
extern "C" {
void *rtcNewDevice(const char*), *rtcNewScene(void*), *rtcNewGeometry(void*,int);
void *rtcSetNewGeometryBuffer(void*,int,unsigned,int,size_t,size_t);
void rtcCommitGeometry(void*), rtcCommitScene(void*), rtcReleaseGeometry(void*);
unsigned rtcAttachGeometry(void*,void*);
struct alignas(16) Ray { V o;float nearT; V d;float time,farT;unsigned mask,id,flags; };
struct alignas(16) Query { Ray ray; V normal;float u,v;unsigned prim,geom,inst[32]; };
void rtcIntersect1(void*,Query*,void*);
void rtcOccluded1(void*,Ray*,void*);
}
struct Tri{V a,b,c;float mat;};
vector<Tri> tris;
void *scene;
void build(string name){
 ifstream f(name+".bin",ios::binary);Tri t;
 while(f.read((char*)&t,sizeof t))tris.push_back(t);
 assert(tris.size());
 auto dev=rtcNewDevice("threads=4");scene=rtcNewScene(dev);auto g=rtcNewGeometry(dev,0);
 V* v=(V*)rtcSetNewGeometryBuffer(g,1,0,0x9003,12,tris.size()*3);
 unsigned* ix=(unsigned*)rtcSetNewGeometryBuffer(g,0,0,0x5003,12,tris.size());
 for(int i=0;i<(int)tris.size();i++){
  memcpy(v+i*3,&tris[i],36);for(int j=0;j<3;j++)ix[i*3+j]=i*3+j;
 }
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
}
constexpr float eps=.00028f;
inline bool clearRay(V o,V d,float farT=1000){
 Ray r{o,eps,d,0,farT,~0u,0,0};rtcOccluded1(scene,&r,nullptr);return r.farT>=0;
}
inline int cast(V o,V d,float& t){
 Query q;q.ray={o,eps,d,0,t,~0u,0,0};q.geom=~0u;
 rtcIntersect1(scene,&q,nullptr);t=q.ray.farT;return q.geom==~0u?-1:int(q.prim);
}
