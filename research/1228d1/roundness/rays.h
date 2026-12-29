struct alignas(16) Ray{V org;float near;V dir;float time;float far;uint mask,id,flags;};
struct alignas(16) Hit{Ray ray;V ng;float u,v;uint prim,geom,inst,tail[10];};
extern "C"{
Ptr rtcNewDevice(const char*);void rtcSetDeviceErrorFunction(Ptr,void(*)(Ptr,int,const char*),Ptr);
Ptr rtcNewScene(Ptr);Ptr rtcNewGeometry(Ptr,int);void rtcSetSceneBuildQuality(Ptr,int);
void rtcSetSharedGeometryBuffer(Ptr,int,uint,int,const void*,size_t,size_t,size_t);
void rtcSetGeometryInstancedScene(Ptr,Ptr);void rtcSetGeometryTransform(Ptr,uint,int,const void*);
void rtcCommitGeometry(Ptr);void rtcCommitScene(Ptr);
void rtcAttachGeometryByID(Ptr,Ptr,uint);void rtcReleaseGeometry(Ptr);
void rtcIntersect1(Ptr,Hit*,const void*);void rtcOccluded1(Ptr,Ray*,const void*);
}
Ptr device,world;
void fatal(Ptr,int n,const char*s){cerr<<"Embree "<<n<<" "<<s<<endl;exit(3);}
Ptr addTris(Ptr scene,int id,V*points,int stride,int n,Tri*ix,int nt){
 Ptr g=rtcNewGeometry(device,0);
 rtcSetSharedGeometryBuffer(g,1,0,0x9003,points,0,stride,n);
 rtcSetSharedGeometryBuffer(g,0,0,0x5003,ix,0,12,nt);
 rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,id);rtcReleaseGeometry(g);return scene;}
bool trace(V p,V d,Hit &h,float end=6500){
 h.ray={p,.0003f,d,0,end,~0u,0,0};h.geom=h.inst=~0u;rtcIntersect1(world,&h,nullptr);return h.geom!=~0u;}
bool blocked(V p,V d,float end=4000){
 Ray h={p,.001f,d,0,end,~0u,0,0};rtcOccluded1(world,&h,nullptr);return h.far<0;}
V normal(Hit &h){V n=norm(h.ng);return dot(n,h.ray.dir)>0?-n:n;}
