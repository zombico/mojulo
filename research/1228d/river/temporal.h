struct Pose{float x,y,h,u,v,s,c;};
static Pose lastPose;
static RGB history[H*W];static float oldD[H*W];
thread_local float jit;
int resolve(bool cut){
 int accepted=0;
 if(!cut){
 for(int j=1;j<H-1;j++)for(int i=1;i<W-1;i++){
 int k=j*W+i;float d=depth[k];
 if(d>900)continue;
 float side=(i-W*.5f)*d/f,up=(H*.5f-j)*d/f;
 float along=d*cs+up*sn;
 float x=cx-lastPose.x+along*dx0-side*dy0,y=cz-lastPose.y+along*dy0+side*dx0,h=eye-lastPose.h-d*sn+up*cs;
 float l=x*lastPose.u+y*lastPose.v,m=l*lastPose.c-h*lastPose.s;
 if(m<.01)continue;
 float U=W*.5f+(-x*lastPose.v+y*lastPose.u)*f/m,Y=H*.5f-(h*lastPose.c+l*lastPose.s)*f/m;
 if(!(U>=0&&U<W-1&&Y>=0&&Y<H-1))continue;
 int p=int(Y)*W+int(U);if(unsigned(p)>=unsigned(H*W-W-1))continue;
 if(abs(oldD[p]-m)>.014*m+.003)continue;
 float u=U-int(U),q=Y-int(Y);
 V old=mix(mix(v(history[p]),v(history[p+1]),u),mix(v(history[p+W]),v(history[p+W+1]),u),q);
 V now=v(screen[k]);
 float dif=abs(old.r-now.r)+abs(old.g-now.g)+abs(old.b-now.b);
 if(dif>125)continue;
 screen[k]=rgb(mix(now,old,.41f*(1-dif/155)));accepted++;
 }}
 memcpy(history,screen,sizeof screen);memcpy(oldD,depth,sizeof depth);
 lastPose={cx,cz,eye,dx0,dy0,sn,cs};return accepted;}
