#define main render_main
#include "patch.cpp"
#undef main
int main(){
 omp_set_num_threads(3);
 cout<<"site,ground_area_m2,height_changed_mm1_m2,wetter_m2,new_blades,event_counter_A,event_counter_B,centre_changed_px,frame_px\n";
 for(k=0;k<6;k++){
 organic=false;bed();scatter();history();
 // Preserve only the three attributes tested below across the 2,688² cells.
 struct Initial {float h,wet; V albedo;};
 vector<Initial> ground;
 ground.reserve(A.size());
 for(const auto &cell:A)ground.push_back({cell.h,cell.wet,cell.albedo});
 auto previousBlades=blades.size();
 light();render(.83);
 vector<RGB> shot(frame,frame+H*W);
 organic=true;bed();scatter();
 for(int i=0;i<N*N;i++){
 assert(A[i].h==ground[i].h&&A[i].wet==ground[i].wet);
 assert(!memcmp(&A[i].albedo,&ground[i].albedo,sizeof(V)));}
 history();long moved=0,wetter=0;
 for(int i=0;i<N*N;i++){
 moved+=fabs(A[i].h-ground[i].h)>.001f;
 wetter+=A[i].wet>ground[i].wet+.01f;}
 light();render(.83);int change=0;
 for(int i=0;i<W*H;i++){
 RGB a=shot[i],b=frame[i];change+=max({abs(a.r-b.r),abs(a.g-b.g),abs(a.b-b.b)})>=8;}
 assert(moved>0&&change>0&&count1>0&&count2>0);
 cout<<k+1<<","<<N*N*ds*ds<<","<<moved*ds*ds<<","<<wetter*ds*ds<<","<<blades.size()-previousBlades<<","<<count1<<","<<count2<<","<<change<<","<<H*W<<endl;
 }}
