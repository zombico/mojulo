// Every frame has its own sun and a fresh projection of tree cover.
thread_local float cover[768*768],noon,warm;
thread_local RGB scene[W*H];
thread_local unsigned char water[W*H];
float shadeAt(float x,float y){
 if(!relight)return oldShade(x,y);
 float X=clamp(x+384,0.f,766.98f),Y=clamp(y+384,0.f,766.98f);
 int i=X,j=Y;float u=X-i,w=Y-j;
 float*p=cover+j*768+i;
 return 1-((1-u)*p[0]+u*p[1])*(1-w)-((1-u)*p[768]+u*p[769])*w;
}
float gap(float x,float y){
 if(!relight)return oldGap(x,y);
 return .58f+.42f*smooth(-.39,.22,ns(.018f*x+phase*.35,.025f*y)+.45*ns(.041*x,.04*y));
}
void cast(){
 memset(cover,0,sizeof cover);noon=sat((sz0-.09f)*5.3f);warm=1-noon;
 for(int i=-82;i<=82;i++)for(int j=-82;j<=82;j++){
 int id=hash2(i,j,8)&0xffffff;float x=(i+rnd(id,17))*4.7,y=(j+rnd(id,67))*4.7;
 auto g=at(x,y);
 if(g.d<4||rnd(id,35)>sq(g.p)*.66||g.e>g.h)continue;
 float h=2.7+7*rnd(id,86);
 float slope=(at(x-6*sx,y-6*sy).h-g.h)/6;
 float len=min(52.f,h/max(.075f,sz0+slope));
 for(int k=0;k<9;k++){
 float r=k==0?1.6f:(.84f+.27f*h)*(.84f+.24f*rnd(id,k,22));
 float u=k==0?0:.24f+.091f*k;
 float xx=384+x-u*len*sx,yy=384+y-u*len*sy;
 for(int a=max(0,int(yy-r));a<=min(767,int(yy+r+1));a++)
 for(int b=max(0,int(xx-r));b<=min(767,int(xx+r+1));b++){
 float q=(sq(xx-b)+sq(yy-a))/(r*r);
 float& c=cover[a*768+b];c=max(c,(k?.82f:.51f)*smooth(1,.11f,q));
 }}}
}
V aerial(V c,float d,float side=0){
 float a=1-expf(-max(0.f,d)*(shot?.0066f:.0041f));
 V fog=mix({117,153,174},{250,197,141},sat(.17f+warm*.33f+.48f*side));
 return mix(c,fog,a);
}
V leafHue(V crown,float x,float y,float u,float ang,float d){
 float sun=gap(x,y)*(.59f+.41f*shadeAt(x,y));
 float face=sat(.5f+.47f*(cosf(ang)*sx+sinf(ang)*sy)+.38f*(u-.61f));
 float rim=sat(.92f-2*abs(az-angle));
 V shadow={13,30,34};
 V c=mix(shadow,mix(crown,{123,137,48},.22f)+V{56+55*warm,31,-8}*(.52f+rim*.7f),sun*(.16f+.92f*face));
 return aerial(c,d,.16f+rim*.4f);
}
V skyAt(float a,float h,float cloud){
 float sep=sqrtf(sq(a-az)+sq(h-elev));
 float glow=1/(1+sq(sep/.165f)),high=smooth(.01f,.39f,h);
 V upper=mix({77,130,168},{44,91,126},warm);
 V c=mix(mix({226,223,191},{249,151,84},warm),upper,high);
 float bank=smooth(-.075,.31,cloud-.13f*h);
 c=mix(c,mix({111,126,142},{246,207-32*warm,158-38*warm},smooth(.28,-.15,cloud)),bank*.81f);
 c=c+V{70,69,45}*glow+V{49,42,27}*(1/(1+sq(sep/.04f)));
 return mix(c,{255,255,243},smooth(.014f,.011f,sep));
}
void skyDawn(){
 memset(water,0,sizeof water);
 for(int i=0;i<W;i++){
 float a=angle-atanf((i-W*.5f)/f),hh=H*.5f-f*sn/cs;
 float ridge=.068f+.105f*fb(a,2,.55,305,6),hill=.031f+.061f*fb(a,4,.24,77,5);
 float glare=1/(1+sq((a-az)/.19f));
 for(int j=0;j<H;j++){
 int k=j*W+i;depth[k]=1e5;
 if(j>hh+23){screen[k]={143,158,148};continue;}
 float h=(hh-j)/f;
 float u=a+phase*.018f,v=h+.011f*ns(8*a,h*15);
 float cloud=ns(u*6,v*33)+.48f*ns(u*17,v*91)+.23f*ns(u*39,v*188)+.11f*ns(u*77,v*371);
 V c=skyAt(a,h,cloud);
 V horizon=mix({222,208,177},{255,168,100},warm)+V{35,49,49}*glare;
 if(h<ridge)c=mix({77,99,123},horizon,sat(.31f+.39f*glare+.45f*smooth(ridge,-.011,h)));
 if(h<hill)c=mix({51,81,94},horizon,sat(.16f+.37f*glare+.38f*smooth(hill,-.02,h)));
 screen[k]=rgb(c);}}
}
V lightGround(Ground g,float x,float y,float d){
 float wet=g.e-g.h;
 if(wet>0)return {0,0,0};
 float sample=shot?1.15f:.15f;
 float p=ns(x*sample,y*sample)+.56f*ns(4*sample*x,4*sample*y);
 float micro=ns(x*sample*19,y*sample*19)+.6f*ns(x*sample*63,y*sample*63);if(shot==2)micro+=.53f*ns(x*282,y*294);
 float moss=sat(g.p*1.13f+.37f*ns(x*.32,y*.38)+.22f*p);
 V grass=mix({166,121,62},{55,87,47},moss);
 float shore=max(1-smooth(.3,4.6,g.d+.63*p),g.b*.59f);
 V sand=mix({89,68,55},{179,146,103},smooth(.031,1.36,-wet+.13*p));
 V albedo=mix(grass,sand,shore);
 float slope=(g.h-at(x+1.35f*sx,y+1.35f*sy).h)/1.35f;
 float illum=shadeAt(x,y)*gap(x,y);
 float inc=sat(.26f+1.4f*(sz0+slope)+p*.28f+micro*.21f);
 V ambient={albedo.r*.36f+6,albedo.g*.45f+9,albedo.b*.57f+17};
 V sun={albedo.r*(1.18f+warm*.23f),albedo.g*(1.08f-.15f*warm),albedo.b*(.92f-.31f*warm)};
 V c=(ambient+sun*(illum*inc))*(1+.24f*p+.27f*micro);
 float glint=smooth(.19f,.014f,-wet)*smooth(.14,.53,micro+.15f*p)*illum;
 return aerial(c+V{103,92,71}*glint,d);
}
// First non-water silhouette above the river acts as the reflection boundary.
// Reuse the rendered opposite shore and sky with a filtered capillary wave slope.
void river(){
 memcpy(scene,screen,sizeof screen);
 int line[W];for(int i=0;i<W;i++){line[i]=H;for(int j=0;j<H;j++){
 int k=j*W+i;if(!screen[k].r&&!screen[k].g&&!screen[k].b){water[k]=1;line[i]=min(line[i],j);}}}
 for(int i=0;i<W;i++){
 float a=angle-atanf((i-W*.5f)/f),da=a-az;
 for(int j=line[i];j<H;j++){
 int k=j*W+i;if(!water[k])continue;
 float d=depth[k]/1.002f,up=(H*.5f-j)*d/f,l=d*cs+up*sn,side=(i-W*.5f)*d/f;
 float x=cx+l*dx0-side*dy0,y=cz+l*dy0+side*dx0;
 auto g=at(x,y);float wet=max(.001f,g.e-g.h);
 float u=x-.31f*sunT,v=y+.103f*sunT;
 float drift=ns(.71f*u,.87f*v);
 float wave=ns(u*1.8f+.75f*drift,v*3.5f)+.51f*ns(4*u+drift,8*v);
 wave+=smooth(132,12,d)*(.43f*ns(u*10+wave,v*19)+.32f*ns(19*u,v*47+wave));
 float cross=ns(u*1.35f+.5f*drift,v*2.1f);
 float incidence=sat((d*sn-up*cs)/sqrtf(d*d+up*up+side*side));
 float fres=.035f+.88f*powf(sat(1-incidence+.105f*wave),5);
 int X=clamp(i+int(17*cross+6*wave),0,W-1);
 int Y=int(2*line[i]-j-1+(24*wave+9*cross)*smooth(0,16,j-line[i]));
 V reflect=Y<0?skyAt(a,incidence+.11f*wave,0): ::v(scene[clamp(Y,0,H-1)*W+X]);
 if(Y>=0&&water[clamp(Y,0,H-1)*W+X]) reflect={113,141,148};
 V deep=mix({54,115,101},{10,53,62},smooth(.04,2.4,wet+drift*.34));
 float shade=shadeAt(x,y)*gap(x,y);
 deep=deep*(.72f+.44f*shade+.28f*wave+.19f*drift);
 float shallows=smooth(.33,0,wet);
 if(shallows>0){
 float grain=ns(x*65,y*65)+.62f*ns(x*142,y*147);
 float net=ns(14*u+.65f*wave,18*v)+.62f*ns(31*x,34*y+wave);
 V floor=V{117,96,67}*(.89f+.69f*grain)+V{86,117,83}*(smooth(.095,0,abs(net))*.46f);
 deep=mix(deep,floor,shallows);
 }
 float lights=sq((da+.105f*cross+.036f*wave)/.071f)+sq((incidence-elev+.24f*wave)/.053f);
 float sun=1/(1+lights*lights);
 V c=mix(deep,reflect*(.92f+.12f*wave),fres);
 c=c+V{245,189-42*warm,102-32*warm}*((1.42f*sun+.20f/(1+.24f*lights))*shade);
 c=c+V{109,104,91}*(smooth(.023,0,wet)*smooth(-.36,.27,wave));
 screen[k]=rgb(aerial(c,d*.69f,.6f/(1+sq(da/.26f))));
 }}
}
void newLight(){
 relight=true;cast();skyDawn();land();scatterNew(0,4.7,shot?255:810);river();foliage();
}
void grade(){
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 int k=j*W+i;V c=v(screen[k]);float a=sq(float(i)/W-.5)+sq(float(j)/H-.5);
 float l=c.r*.26f+c.g*.63f+c.b*.11f;
 c=mix({l,l,l},c,.91f)*((1.09f-.46f*a)*(1.025f-.072f*warm));
 c={c.r*1.038f-4,c.g*1.015f-4,c.b*.997f-1};
 screen[k]=rgb(c);}
}
