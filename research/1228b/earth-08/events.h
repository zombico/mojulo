vector<float> trace(N*N);
int count1,count2;
void tuft(float x,float z,int id,float size,V c){
 if(!A[ix(x,z)].soft)return;
 count2++;
 for(int a=0;a<18;a++){
 float angle=2.4*a+id,len=(.02+.08*rnd(id,a,41))*size;
 leaf(x,z,angle,len,.0032*size,c*(.75+.56*rnd(id,a,74)),size*(.035+.092*rnd(id,a,89)),id+a,true);}
}
void debris(float x,float z,float a,float L,int id){
 leaf(x,z,a,L,L*(.13+.17*rnd(id,2)),mix({91,41,17},{239,149,36},rnd(id,61)),.005,id,false);}
void bough(float x,float z,float a,float L,float R,int id){
 float cs=cosf(a),sn=sinf(a);
 int steps=ceil(L/ds*1.5f);
 vector<float> base(steps);for(int j=0;j<steps;j++){float t=float(j)/steps;base[j]=A[ix(x+cs*L*t,z+sn*L*t)].h;}
 for(int j=0;j<steps;j++){
 float q=float(j)/steps;
 float mid=R*(.32*sin(6*q)+.25*sin(14*q)+.085*sin(31*q));
 float r=R*(1-.56*q)*(.94+.11*sin(22*q));
 float X=x+cs*L*q-sn*mid,Z=z+sn*L*q+cs*mid;
 float h=0;for(int m=-40;m<=40;m+=4)h+=base[clamp(j+m,0,steps-1)]/21;
 if(!A[ix(X,Z)].soft&&h>.1)h-=r;
 int m=ceil(r/ds*1.5);
 for(int i=-m;i<=m;i++){
 float f=float(i)/m,p=fb(q,f,.34,317,3),ridge=sinf(57*f+3*sin(14*q)+12*p+1.8*fb(q,f,.17,9,3));
 float cut=.91+.19*p+.11*ridge;
 if(abs(f)>cut||q>.96+.12*p+.024*ridge)continue;
 int l=ix(X-sn*f*r,Z+cs*f*r);
 auto&b=A[l];float top=h+r*(sqrtf(sat(1-f*f))+.07*p+.021*ridge)+.001;
 if(top<b.h)continue;
 b.h=top;b.soft=0;b.ao=0;
 V c=k==3?V{183,141,92}:V{107,61,33};
 b.albedo=c*(.95+.38*p+.155*ridge+.23*rnd(i,j));
 if(k==0)b.albedo=mix(b.albedo,V{109,137,42}*(.75+.61*rnd(i,j)),smooth(.04,.38,p+.3*f));}
 }}
void fan(float X,float Z,float ang,float R,int id,bool fungus){
 float H=A[ix(X,Z)].h,cs=cosf(ang),sn=sinf(ang);
 for(int j=pix(Z-R*1.3);j<=pix(Z+R*1.3);j++)for(int i=pix(X-R*1.3);i<=pix(X+R*1.3);i++){
 float x=(world(i)-X)/R,z=(world(j)-Z)/R;
 float u=x*cs-z*sn,v=x*sn+z*cs,a=atan2f(u,v+.72f),r=hypotf(u,v+.72f);
 float f=.5+.5*cosf(55*a),s=r+.67f*a*a+.022f*noise(x,z,.16,id);
 if(s>1.57+.048*f||abs(a)>(fungus?1.24:.8)||v<-.74)continue;
 auto &b=A[i+N*j];float h=(fungus?min(H,A[j*N+i].h+.004f):H)+R*(.096+.38*sat(1-u*u-v*v)+.041*f);
 if(h<b.h)continue;
 b.h=h;b.soft=0;b.ao=0;
 if(fungus)b.albedo=mix(mix({91,37,11},{227,105,26},sat(.22+.36*r+.19*sin(24*r))),{255,209,118},smooth(1.37,1.55,s));
 else b.albedo=mix({163,74,54},{255,239,205},sat(.36+.2*v+.36*f+.13*cosf(47*r)));}
}
void fall(){
 // Windthrow. Find the first obstacle under the moving piece of wood.
 float cx=-.27,cz=.5;
 while(cz>-.16&&A[ix(cx,cz)].soft)cz-=.003;
 float x=cx-.038,z=cz-.135;
 bough(x,z,-.31,.99,.077,7);bough(x+.38,z-.126,.82,.31,.035,35);
 bough(x+.17,z-.016,-1.94,.21,.024,31);
 // Litter carried from the far side stops just short of raised wood.
 for(int i=0;i<370;i++){
 float X=-1.5+3*rnd(i,41),Z=.69;
 for(;Z>-.69;Z-=.005){
 auto &p=A[ix(X,Z)];
 if(p.h-A[ix(X,Z+.019)].h>.017||(!p.soft&&p.h>.046))break;}
 if(Z<-.68||rnd(i,6)<.32)continue;
 Z+=.02+.14*sq(rnd(i,67));
 debris(X,Z,6.28*rnd(i,89),.035+.068*rnd(i,73),i);count1++;
 if(rnd(i,29)>.42)tuft(X,Z+.052,i,.65,{107,145,48});}
 for(int i=0;i<95;i++){float u=rnd(i,602);float X=x+u*.93,Z=z-.31*u+.047+.18*sq(rnd(i,624));if(A[ix(X,Z)].soft&&noise(X,Z,.14,113)>.33){debris(X,Z,6.28*rnd(i,85),.035+.075*rnd(i,934),114+i);count1++;}}
 for(int i=0;i<13;i++){
 float q=.16+.32*rnd(i,28);
 float X=x+.99*q,Z=z-.31*q-.029;
 if(!A[ix(X,Z)].soft&&i%2)fan(X,Z,3.1+.94*rnd(i,55),.015+.019*rnd(i,82),i,true);}
}
void rain(){
 // An upstream discharge chooses a connected descent through the actual relief.
 float center=.017;
 for(int j=N-45;j>=0;j-=4){
 float best=100,choice=center;
 for(int v=-4;v<=4;v++){
 float x=center+v*ds;
 float a=A[j*N+pix(x)].h+.00024*v*v+.61*sq(x-.19f*sin(5*world(j)+.34f)-.04f*sin(13*world(j)))+.002*noise(x,world(j),.13);
 if(a<best){best=a;choice=x;}}
 float old=center;center=choice;
 float rad=.035f+.047f*noise(0,world(j),.31,41)+.018f*noise(.1,world(j),.08);
 for(int J=j;J>j-4&&J>=0;J--)for(int I=pix(center-.24);I<pix(center+.24);I++){
 float X=world(I),Z=world(J),u=(X-(old+(center-old)*(j-J)*.25f))/rad+.32*fb(X,Z,.054,7,3);
 auto&p=A[J*N+I];float v=abs(u);
 if(!p.soft&&p.h>.16f*Z+.062f)continue;
 float e=smooth(1.33,.52,v),l=smooth(.68,1.28,v)*smooth(1.76,1.19,v);
 trace[J*N+I]=e;p.h+=.009*l-.026*e;
 p.albedo=mix(p.albedo,V{207,137,73}*(.89+.24*rnd(I,J)),e);
 p.wet=e*.88;p.water=.25*smooth(.62,.14,v);
 if(e>.5)count1++;
 }}
 for(int i=0;i<14000;i++){
 float x=rnd(i,13)-.5,z=3.4*rnd(i,88)-1.7;
 float e=trace[ix(x,z)];
 if(e<.2||e>.99||rnd(i,11)>.71)continue;
 stone(x,z,.004+.029*powf(rnd(i,85),4),i,true);count2++;}
}
void wind(){
 // Wakes extend to the right. Relief reduces transport capacity.
 for(int j=0;j<N;j++){
 float crest=-99;
 for(int i=0;i<N;i++){
 auto&p=A[j*N+i];float x=world(i),z=world(j);
 crest=max(crest-.115f*ds,p.h);
 if(!p.soft)continue;
 float v=sat((crest-p.h)*17.f);
 trace[j*N+i]=v;
 if(v>.18)count1++;
 }}
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int id=j*N+i;auto&p=A[id];if(!p.soft)continue;
 float w=0;for(int d=-10;d<=10;d++)w+=trace[clamp(j+d*2,0,N-1)*N+i]/21.f;
 float x=world(i),z=world(j),b=fb(x,z,.115,14,3);
 float wave=sin(78*x+35*z+1.95f*b-6*w+4*sin(z*6+x)+10*fb(x,z,.49,63,4));
 p.h+=.038*w+.0039*wave*(1-w);
 p.albedo=mix(p.albedo,{246,187,109},.63*w);}
 for(int i=0;i<9100;i++){
 float x=rnd(i,844)*3-1.5,z=rnd(i,17)*2-1;
 if(trace[ix(x,z)]>.42&&rnd(i,57)<.17){leaf(x,z,.48*rnd(i,6)-.23,.009+.041*rnd(i,4),.0015,{131,76,34},.002,i,false);count2++;}}
}
float strand(float z){
 for(float x=-1.29;x<1.45;x+=.004){
 auto&p=A[ix(x,z)];if(p.h>.013&&p.soft)return x;}
 return 1.5;}
void tide(){
 vector<float> mark(N);for(int j=0;j<N;j++)mark[j]=strand(world(j));
 for(int j=0;j<N;j++){
 float x=mark[j];
 for(int i=0;i<pix(x);i++){auto&p=A[j*N+i];if(p.h>0){p.wet=.97;p.albedo=p.albedo*.89;count1++;}}}
 for(int i=0;i<1500;i++){
 float z=rnd(i,12)*3.6-1.8,x=mark[pix(z)]+.07*sq(rnd(i,36))-.029*rnd(i,2);
 if(noise(0,z,.32)<.09)continue;
 if(i%9==0)fan(x,z,6.28*rnd(i,75),.007+.023*sq(rnd(i,54)),i,false);
 else if(i%5==0)leaf(x,z,1.4+1.26*(rnd(i,32)-.5),.012+.08*rnd(i,9),.0015+.004*rnd(i,29),{113,91,41},0,i,false);
 else stone(x,z,.002+.009*sq(rnd(i,976)),i,false);count2++;}
 float x=mark[pix(-.3f)];
 bough(x,-.3,1.99,.57,.031,51);bough(x-.105,-.038,.74,.166,.017,12);
 fan(mark[pix(.081)]-.14,.081,2.3,.057,41,false);
}
float crack(float x,float z){
 x=x*9+.14*fb(x,z,.03,16,3);z=z*9+.11*fb(x,z,.03,77,3);
 int i=floor(x),j=floor(z);float p=9,q=9;
 for(int b=j-1;b<=j+1;b++)for(int a=i-1;a<=i+1;a++){
 float t=sq(x-a-rnd(a,b,12))+sq(z-b-rnd(a,b,51));q=min(q,max(p,t));p=min(t,p);}
 return sqrtf(q)-sqrtf(p);}
void flood(){
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int l=j*N+i;auto&p=A[l];if(p.h<=0||!p.soft)continue;
 float x=world(i),z=world(j);
 float depth=.035-p.h;
 if(depth<=0)continue;
 float silt=min(.016f,depth*.68f);
 p.h+=silt;
 float dry=smooth(.0001,.007,p.h-.016)*smooth(0,.004,depth);
 float edge=crack(x,z);
 float split=smooth(.078,.008,edge)*dry;
 float mud=smooth(.0,.006,depth);
 p.h-=.003*split;p.h+=.0016*dry*smooth(.24,.065,edge);
 p.albedo=mix(p.albedo,mix({92,67,49},{177,131,83},dry)*(.94+.18*rnd(i,j)),mud)*(1-.72*split);
 p.wet=1-dry;trace[l]=mud*(1-dry);
 if(split>.25)count1++;
 }
 for(int n=0;n<2400;n++){
 float x=rnd(n,33)*1.5-.75,z=3*rnd(n,59)-1.5;
 if(trace[ix(x,z)]>.44&&noise(x,z,.21,18)>.54&&rnd(n,309)<.36){
 tuft(x,z,n,.35+.65*rnd(n,42),{125,156,44});if(n%7==0)debris(x,z,2.88,.069,n);}
 }
}
void life(){
 // Colonies require shelter on cracks between stones.
 for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){
 int l=j*N+i;auto&p=A[l];if(!p.soft)continue;
 float a=0;
 for(int d:{10,32,68})for(int u:{d,-d,N*d,-N*d}){
 auto&q=A[clamp(l+u,0,N*N-1)];
 if(!q.soft)a+=sat((q.h-p.h)/(ds*d));}
 trace[l]=a;}
 for(int i=0;i<30000;i++){
 float x=3*rnd(i,36)-1.5,z=3*rnd(i,14)-1.5;
 if(trace[ix(x,z)]<1.35||noise(x,z,.18,77)<.4)continue;
 count1++;float R=.011+.042*rnd(i,73);
 for(int j=pix(z-R);j<=pix(z+R);j++)for(int a=pix(x-R);a<=pix(x+R);a++){
 auto&p=A[j*N+a];float u=world(a),v=world(j);
 float f=fb(u,v,.011,19,3);
 float m=sat(1-(sq(x-u)+sq(z-v))/(R*R)+.48*f);
 if(m>0){
 p.h+=.003*m*(1+.61*f);p.albedo=mix(p.albedo,V{141,159,58}*(.79+.54*f+.23*rnd(a,j)),m);}}
 if(i%3==0)tuft(x,z,i,.46,{134,153,60});
 if(i%4==0){
 for(int t=0;t<7;t++)leaf(x,z,t*.897+i,.009+.013*rnd(i,t),.005,{239,171,52},.014,i+t,false);
 count2++;}
 }}
void history(){
 count1=count2=0;fill(trace.begin(),trace.end(),0);
 for(int i=0;i<5200;i++){
 float x=4*rnd(i,81,411)-2,z=4*rnd(i,314,411)-2;
 if(rnd(i,49)>.72*cover(x,z))continue;
 if(k==0)tuft(x,z,i,.41+.84*rnd(i,12),{103,139,46});
 if(k==1&&rnd(i,40)<.13&&abs(x)>.21)tuft(x,z,i,.68,{167,125,46});
 if((k==3||k==4)&&A[ix(x,z)].h>.032)tuft(x,z,i,1.12,{103,142,48});}
 if(!organic)return;
 switch(k){case 0:fall();break;case 1:rain();break;case 2:wind();break;case 3:tide();break;case 4:flood();break;case 5:life();break;}
 cerr<<"event "<<k<<" "<<count1<<" "<<count2<<"\n";
}
