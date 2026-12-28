void lens(float t){
 static RGB tmp[W*H];float p=smooth(0,1,t);
 for(int off:{1,W}){
 auto src=off==1?frame:tmp,dst=off==1?tmp:frame;
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 int id=y*W+x;float f=abs(y-261)/270.f;
 float r=.49f+(.31f+1.53f*p)*f*f*f;
 if(x<5||x>=W-5||y<5||y>=H-5){dst[id]=src[id];continue;}
 V c={};float total=0;
 for(int i=-4;i<=4;i++){float a=sat(1.f-sq(i/(r*2.2f)));if(!a)continue;
 auto q=src[id+off*i];float w=a*a*a;total+=w;
 c=c+V{float(q.r),float(q.g),float(q.b)}*w;}
 c=c*(1/total);dst[id]={bytec(c.r+.5),bytec(c.g+.5),bytec(c.b+.5)};
 }}}
