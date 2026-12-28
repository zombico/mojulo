void objects(){
 if(!organic)return;
 if(k==2||k==5||k==1){
 float X=k==2?-.103:k==5?-.13:.24f,Z=k==2?.046f:k==5?-.051f:.107f;
 for(int j=0;j<24;j++){
 float a=rnd(j,65)*6.28;
 float r=rnd(j,7)*.0085+.0013;
 stone(X+cosf(a)*.096*sq(rnd(j,17)),Z+sinf(a)*.053*rnd(j,13),r,j+7,false);}
 if(k==2){
 for(int a=0;a<8;a++)leaf(X,Z,2.24+.9*rnd(a,18),.042+.055*rnd(a,33),.0011,{142,87,39},.002,119+a,false);}
 }
 if(k==3){
 float X=-.117,Z=-.019;
 for(int j=pix(Z-.051);j<=pix(Z+.045);j++)for(int i=pix(X-.04);i<=pix(X+.042);i++){
 float x=world(i)-X,z=world(j)-Z;
 float u=(x*.92+z*.39)/.036,v=(z*.92-x*.39)/.042;
 float a=atan2f(u,v+.75),r=hypotf(u,v+.75);
 float fold=.5+.5*cosf(58*a);
 if(r>1.56-.53*sq(a)+.033*fold||abs(a)>.84f||v<-.79f)continue;
 auto &p=A[j*N+i];p.h=A[ix(X,Z-.048)].h+.005+.016*sat(1-u*u-v*v)+.002*fold;
 p.albedo=mix({159,79,59},{249,225,181},sat(.48+.2*v+.38*fold+.11*cosf(48*r)));
 p.soft=0;p.wet=.17;
 }}
}
void lens(float t){
 static RGB tmp[W*H];float p=smooth(0,1,t);
 for(int off:{1,W}){
 auto src=off==1?frame:tmp,dst=off==1?tmp:frame;
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 int id=y*W+x;float f=abs(y-261)/270.f;
 float r=.49f+(organic?.31f+1.53f*p:.25f)*f*f*f;
 if(x<5||x>=W-5||y<5||y>=H-5){dst[id]=src[id];continue;}
 V c={};float total=0;
 for(int i=-4;i<=4;i++){float a=sat(1.f-sq(i/(r*2.2f)));if(!a)continue;
 auto q=src[id+off*i];float w=a*a*a;total+=w;
 c=c+V{float(q.r),float(q.g),float(q.b)}*w;}
 c=c*(1/total);dst[id]={bytec(c.r+.5),bytec(c.g+.5),bytec(c.b+.5)};
 }}}
