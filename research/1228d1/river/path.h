int bed,shot;
thread_local float phase,sx,sy,sz0,az,elev;
void camera(int n,float t){
 phase=t; fr=150+n*150+int(t*149+.5f); pass=8;trial=4;
 setup(n==0?0:n==1?2:3,1,t);jit=0;sunT=t*1.2f;
 float dir=bed?1.035f:.87f,ux=sinf(dir),uy=cosf(dir),vx=uy,vy=-ux;
 float R=bed?-197.5f:-205.05f;
 float a=(t-.5f)*(n==2?.91f:4.5f),b=n==1?-2.3f:-(bed?.76f:.77f);
 if(n==2&&bed)a+=.58f;cx=R+ux*a+vx*b;cz=uy*a+vy*b;
 eye=at(cx,cz).h+(n==1?1.57f:.43f);
 angle=dir+(n==1?.49f:(bed?.49f:.70f))-.22f*t;sn=n==1?.12f:.39f;
 if(n==0){cx=R-34+43*t;cz=-53+27*t;eye=92-13*t;angle=dir+.28f-.29f*t;sn=.292f-.111f*t;farD=440;}
 cs=sqrtf(1-sn*sn);dx0=sinf(angle);dy0=cosf(angle);
 az=dir+.79f-.67f*t; elev=.093f+.184f*sinf(3.14159f*t);
 sx=sinf(az)*cosf(elev);sy=cosf(az)*cosf(elev);sz0=sinf(elev);
}
void loadWorld(){
 string b=bed?"two":"one";
 if(!ifstream(b+".bin",ios::binary).read((char*)dataA[1],sizeof dataA[1]))abort();
 if(!ifstream("wind.bin",ios::binary).read((char*)flow,sizeof flow))abort();
 field=dataA[1];pass=8;prepare();grow();
}
void foliage(){
 if(shot){scatterNew(1,.34,35);scatterNew(2,.068,7.4);}
}
void classic(){
 heavens();land();scatterNew(0,4.7,shot?255:810);foliage();
 if(shot){scatterNew(3,.55,18);scatterNew(4,.14,6);scatterNew(5,.033,3.4);if(shot==2)scatterNew(6,.009,1.6);}
 finish();
}
