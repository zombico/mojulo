bool altNow=false;
struct Seed{int x,z;float r,height,variation;};
vector<Seed> seeds;
struct RGBA{U r,g,b,a;};
RGBA foliage[3][160*160];
const int T=1024;
struct Field{float grit,grain,ridge,fault;};
Field tile[T*T];
float depths[W*H];
struct Eye{float x,z,y,hor,f,shift;}cam;
void prepare(){
 int i=0;
 for(string name:{"pine","maple","birch"}){
 ifstream stream(name+".raw",ios::binary);
 stream.read((char*)foliage[i++],sizeof(foliage[0]));assert(stream);}
 #pragma omp parallel for
 for(int j=0;j<T;j++)for(int i=0;i<T;i++){
 float x=i/52.f,z=j/55.f;
 float g=fbn(x*1.6,z*1.6,5),s=h(i,j)-.5f;
 float a=x+.42*g,b=z+.47*fbn(z,x,4),d=10,e=10;
 for(int yy=int(b)-2;yy<=int(b)+2;yy++)for(int xx=int(a)-2;xx<=int(a)+2;xx++){
 float f=sq(a-xx-h(xx,yy))+sq(b-yy-h(yy,xx+37));e=min(e,max(d,f));d=min(d,f);}
 float edge=sqrtf(e)-sqrtf(d);
 tile[j*T+i]={g,.44f*s+.72f*n(i*.17f,j*.19f),sm(.5f+.5f*sinf(z*18+x*4+5*g)),sat(1-edge*14)};
 }
 for(int offset:{1,T})for(int i=0;i<T;i++)for(int d=0;d<72;d++){
 auto &p=tile[i*(T/offset)+d*offset],&q=tile[i*(T/offset)+(T-1-d)*offset];
 for(auto m:{&Field::grit,&Field::grain,&Field::ridge,&Field::fault}){
 float a=((q.*m)-(p.*m))*.5f*sm(1-d/72.f);p.*m+=a;q.*m-=a;}
 }}
Field sample(float u,float v){
 int a=floorf(u),b=floorf(v);float x=u-a,y=v-b;
 auto get=[](int i,int j)->Field&{return tile[(j&1023)*T+(i&1023)];};
 auto &p=get(a,b),&q=get(a+1,b),&r=get(a,b+1),&s=get(a+1,b+1);
 auto lerp=[&](float Field::*m){return ((p.*m)*(1-x)+(q.*m)*x)*(1-y)+((r.*m)*(1-x)+(s.*m)*x)*y;};
 return {lerp(&Field::grit),lerp(&Field::grain),lerp(&Field::ridge),lerp(&Field::fault)};
}
float ground(float x,float z){
 int i=x,j=z;float a=x-i,b=z-j;auto p=bed.data()+j*N+i;
 return (p[0]*(1-a)+p[1]*a)*(1-b)+(p[N]*(1-a)+p[N+1]*a)*b;
}
void surface(int k,RGB*dst,bool alt,float amount){
 float water=fillLevel(k,alt);
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 int id=j*W+i; float d=depths[id];if(d<=0)continue;
 float sc=cam.f/d,x=cam.x+N*.5f+(i-W*.5f+cam.shift)/sc,z=cam.z+d;
 float y=cam.y-(j+.5f-cam.hor)/sc;
 if(x<1||z<1||x>N-2||z>N-2)continue;
 float u=x-1152,v=z,a=ground(x,z),wet=water-a;
 C src=asC(dst[id]),out=src;
 float vis=amount*sm((sc-1.35f)/3.85f);if(vis<=0)continue;
 if(flooded(k,u,z,a,water)&&abs(y-water)<1.55f){
 Field m=sample(u*1.8f,v*5.2f);
 Field w=sample(u*4.8f+m.grit*4,v*19.f+m.grit*12);
 float reflecting=sm((m.grit+.25*w.grit+.55*w.grain+.4f)*.84f);
 float sparkle=sm((w.grain+.59f*m.grit+.32f*w.grit-.41)*9);
 float foam=0;
 if(k==3){
 float band=wet*1.28f+2*m.grit+1.2f*w.grain;
 foam=sat(1.5f-abs(band-1.6f))+.67f*sat(1.2f-abs(band-4.9f))+.35f*sat(1-abs(band-9));
 out=mix(src,{11,99,111},sat(.48f+1.4f*m.grit)*expf(-wet*.085f));
 }else foam=sat(1-wet*.8f)*sat(w.grain+.52f);
 float sun=sat(.84f-abs((i-W*.5f)/W+.24f));
 out=mix(out*(.83+.21*w.grit+.16*m.grit),{153,192,201},(.055+.24*reflecting)*(.5+.5*sun));
 out=mix(out,{255,241,196},sparkle*sun*.55);
 out=mix(out,{239,251,240},foam*sat(.66+1.5*w.grain+.45*m.grit));
 }else if(k==2){
 Field wind=sample(u*1.3f,v*1.65f);
 float phase=1.86f*u+4.6f*v+.84f*y+wind.grit*2.3f;
 float f=sinf(phase);
 Field fine=sample(u*7,v*8);
 float wave=(.13f*f+.045f*sin(phase*2)+.037f*sinf(u*.45+v*.19))*sat((sc-2)/4);
 out=src*(1+wave+.17f*fine.grain+.10f*fine.grit+.06f*wind.grit);
 out=mix(out,{251,219,164},.085f*sat(fine.grain*3+.15f));
 }else{
 float warp=fbn(u*.12f,v*.1f,3);
 float r=u+v*.62f+warp*1.65f;
 float q=-y+v*.22f+u*.037f;
 Field st=sample(r*3.3f,q*4.5f),detail=sample((u-.42*v)*7.2f,(v-y)*7.5f);
 if(k==1||k==5||k==0){
 float a1=sin(y*1.85f+warp*1.1f+st.grit);
 float a2=sin(y*6.34f+warp*3.6f+detail.grit);
 float cracks=sat(st.fault*.75f+detail.fault*.36f);
 float stripe=k==5?.075f:.19f;
 C c=src*(1.09f+stripe*a1+.065f*a2+.33f*st.grit+.29f*detail.grain+.22f*detail.grit);
 c=mix(c,k==5?C{88,65,55}:C{197,117,70},(k==0?0:.13f)*sat(1+st.grit));
 c=mix(c,{25,18,16},cracks*.68f);
 out=c;
 if(k==5)c=mix(c,{37,29,32},.24f+.13f*st.grit); if(k==0&&y<99)out=mix(c,{65,78,42},.38f);
 }else{
 float line=sat(1-(a-water)*.28f);
 out=src*(1.03+.36f*st.grit+.39f*detail.grain+.21f*detail.grit);
 out=mix(out,{212,172,112},line*.46f);
 if(k==3&&a<4.2f)out=mix(out,{242,216,165},sat((a-.25f)*.75f)*sat(4.2f-a)*sat(.79f+st.grit));
 }
 if(wet>-1.9f)out=out*(.69f+.31f*sat(-wet*.56f));
 }
 dst[id]=asRGB(mix(src,out,vis));
 }}
int plants(int k,RGB *dst,float amount,bool alt){
 if(k==2||k==1||k==5||(alt&&k==4))return 0;
 int count=0;
 for(auto o:seeds){
 float d=o.z-cam.z;if(d<12||d>1785)continue;
 float sc=cam.f/d;
 float pos=W*.5f+(o.x-N*.5f-cam.x)*sc-cam.shift;
 if(pos<-100||pos>W+100)continue;
 int l=o.z*N+o.x;
 float altY=bed[l];
 if(altY<fillLevel(k,alt))continue;
 float Y0=cam.hor+(cam.y-altY)*sc;
 float top=Y0-o.height*sc,bw=o.r*sc*(k==0?1.15:1.21);
 if(top>H||Y0<0||sc<1.35f)continue;
 int variant=k==0?0:(o.variation>.77f?2:1);
 float light=(1-.60f*shadow[l])*(.58f+.80f*o.variation);
 if(k==0)light*=.83f;
 if(k==4)light*=.88f;
 float alpha=amount*sm((sc-1.35f)/3.85f);
 if(alpha<.01)continue;
 ++count;
 bool flip=h(o.z,o.x)>.5f;
 for(int j=max(0,int(top));j<min(H,int(Y0+1));j++){
 float v=(j+.5f-top)/(Y0-top);
 for(int i=max(0,int(pos-bw));i<min(W,int(pos+bw+1));i++){
 int id=j*W+i;
 if(depths[id]>0&&depths[id]<d-.75f*o.r)continue;
 float u=.5f+(i+.5f-pos)/(2*bw);
 if(flip)u=1-u;
 int x=int(u*160),y=int(v*160);if(unsigned(x)>159||unsigned(y)>159)continue;
 auto p=foliage[variant][160*y+x];if(p.a<12)continue;
 float lum=.7f*p.r+.3f*p.g;
 C c=variant?C{lum*(.26f+.26f*o.variation),lum*(.51f+.15f*o.variation),lum*(.24f-.10f*o.variation)}:C{float(p.r)*1.04f,float(p.g)*1.15f,float(p.b)};
 c=c*(light*(1.14f-.47f*v)*(1.12f-.28f*(i-pos)/bw));
 if(v>.78f&&variant)c=c*.61f;
 c=mix(c,{181,200,198},sat(d*.00055f));
 dst[id]=asRGB(mix(asC(dst[id]),c,alpha*(p.a/255.f)));
 }}}
 return count;}
