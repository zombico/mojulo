// Light scattered through two broad kernels. Only highlights contribute.
void glare(vector<V>& frame){
 int w=width/4,h=height/4;
 vector<V> a(w*h),b(w*h);
 for(int j=0;j<4*h;j++)for(int i=0;i<4*w;i++){
 V c=frame[j*width+i];float l=max(c.x,max(c.y,c.z))*exposure;
 if(l>.46f)a[j/4*w+i/4]+=c*(min(6.f,l-.46f)/(16*l));}
 auto blur=[&](int r){
 for(int j=0;j<h;j++){
 V s;for(int i=-r;i<0;i++)s+=a[j*w]*2;
 for(int i=-r;i<w;i++){s+=a[j*w+clamp(i+r,0,w-1)]+(-a[j*w+clamp(i-r-1,0,w-1)])*(i==-r?0:1);
 if(i>=0)b[j*w+i]=s/(r*2+1);}}
 for(int i=0;i<w;i++){
 V s;for(int j=-r;j<0;j++)s+=b[i]*2;
 for(int j=-r;j<h;j++){s+=b[clamp(j+r,0,h-1)*w+i]+(-b[clamp(j-r-1,0,h-1)*w+i])*(j==-r?0:1);
 if(j>=0)a[j*w+i]=s/(r*2+1);}}
 };
 for(int k:{1,5}){
 int r=max(1,k*h/78);blur(r);blur(r);
 float amount=(k==1?.135f:.082f)*(.43f+.57f*blue);
 for(int j=0;j<height;j++)for(int i=0;i<width;i++){
 float x=max(0.f,(i-1.5f)*.25f),y=max(0.f,(j-1.5f)*.25f);
 int X=min(int(x),w-1),Y=min(int(y),h-1),U=min(X+1,w-1),B=min(Y+1,h-1);
 frame[j*width+i]+=mix(mix(a[Y*w+X],a[Y*w+U],frac(x)),mix(a[B*w+X],a[B*w+U],frac(x)),frac(y))*amount;}}
}
