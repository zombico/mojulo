#define main shoot
#include "patch.cpp"
#undef main
int main(){
 omp_set_num_threads(3);
 cout<<"site,central_x_m,central_z_m,forward_step_mean_m,min_forward_m,max_forward_m,peak_impression_mm,raised_rim_mm,area_lowered_cm2,area_wetted_cm2\n";
 for(k=0;k<6;k++){
 organic=true;bed();scatter();
 // Measure only the 40 cm square around the central step.
 const auto o=step[3];
 const int x0=pix(o.x-.20),x1=pix(o.x+.20),z0=pix(o.z-.20),z1=pix(o.z+.20);
 struct Sample{float height,wet;};
 vector<Sample> before;
 for(int j=z0;j<=z1;j++)for(int i=x0;i<=x1;i++){
   const auto &cell=A[j*N+i];
   before.push_back({cell.h,cell.wet});
 }
 boots();float down=0,up=0;int wet=0,pressed=0;
 for(int j=z0;j<=z1;j++)for(int i=x0;i<=x1;i++){
   const auto &cell=A[j*N+i];
   const auto &prior=before[(j-z0)*(x1-x0+1)+i-x0];
   const float delta=cell.h-prior.height;
   down=max(down,-delta);up=max(up,delta);
   pressed+=delta<-.0001f;wet+=cell.wet>prior.wet+.01;
 }
 float a=100,b=-1;for(int i=0;i<6;i++){float dz=step[i+1].z-step[i].z;a=min(a,dz);b=max(b,dz);}
 assert(down>0&&up>0&&a>.60&&b<.69);
 cout<<k+1<<","<<o.x<<","<<o.z<<","<<(step[6].z-step[0].z)/6<<","<<a<<","<<b<<","<<down*1000<<","<<up*1000<<","<<pressed*ds*ds*10000<<","<<wet*ds*ds*10000<<endl;
 }}
