float dist0[W*H];
int branches=0,roots=0;
void fine(int k,bool alt){
 float level=fillLevel(k,alt);
 memcpy(dist0,depths,sizeof depths);
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 int l=j*W+i;float d=depths[l];if(d<=0)continue;
 float v=d/cam.f,x=cam.x+1152+(i-640+cam.shift)*v,z=cam.z+d,y=cam.y-(j+.5f-cam.hor)*v;
 if(x<2||x>N-2||z<2||z>N-2)continue;
 float a=ground(x,z),wet=level-a-relief(k,x,z,a);
 C c=asC(other[l]);
 Field f=sample(x*32+z*9,z*23-y*29),g=sample(x*134+z*43,z*97-y*105);
 float grain=f.grit*.29f+f.grain*.17f+g.grain*.21f+g.grit*.17f;
 if(wet>0&&abs(y-level)<.65f){
 float t=clockT;
 Field e=sample(x*5+t*4,z*14+t*13),w=sample(x*13-e.grit*6-t*9,z*43+e.grit*12+t*21);
 float band=wet+(e.grit*.9f+w.grit*.47f)+.32f*sin(t*2.2f);
 float crest=sm(1.1f-abs(band-.48f)*1.5f)+.57f*sm(1-abs(band-1.85f)*2);
 float white=crest*sat(.86f+w.grit*1.7f+g.grit*.9f+w.grain*.84f);
 C surfcol=k==3?C{12,81,106}:k==4?C{42,74,63}:k==5?C{26,93,106}:C{32,70,75};
 C rim=k==3?C{64,211,184}:k==4?C{123,137,85}:C{80,152,151};
 c=mix(surfcol,rim,expf(-wet*(k==3?.16f:.39f)));
 float light=1-.44*shadow[int(z)*N+int(x)];
 c=c*(light*(.92f+.37f*e.grit+.34f*w.grit+.1f*w.grain));
 c=mix(c,{175,209,212},.22*sm(.45f+w.grit+e.grit));
 c=mix(c,{255,249,220},sm((w.grit+.47*w.grain+e.grit*.55f-.47f)*4));
 c=mix(c,{231,247,237},white*(k==3?1.f:.37f));
 }else{
 float side=(alt&&(k==0||k==2))?-1:1;
 float dx=(depths[l+(i<W-2?2:0)]-depths[l-(i>1?2:0)])/(4*v);
 float dz=(depths[l+(j<H-2?2*W:0)]-depths[l-(j>1?2*W:0)])/(4*v);
 float lam=(.53f-side*dx*.82f-dz*.42f)/sqrtf(1+dx*dx+dz*dz);
 if(k==2){
 float r=ripple(x,z,a);
 c=c*(.9f+grain*.82f+.23f*side*cosf(r)+.08f*sinf(2*r)+.05f*g.grain);
 c=mix(c,{255,239,197},sm((g.grain-.37f)*7)*.7f);
 }else if(k==3||k==4){
 float b=sm((a-(k==3?3.f:1.5f))*.45f+f.grit*.76f);
 c=mix(k==3?C{237,202,144}:C{173,138,88},C{83,107,43},b)*((1+grain)*(.79+.28*lam)*(1-.55*shadow[int(z)*N+int(x)]));
 c=c*(.65f+.35f*sm(-wet*1.7f));
 }else{
 Field rock=sample(x*12+z*9,y*16-z*3);
 float strata=sinf(y*10+rock.grit*4+x*.7f+z*.76f);
 C rust=k==5?C{93,69,57}:k==0?C{108,104,85}:C{194,105,61};
 c=mix(c,rust,.29f);
 c=c*((.89+.56*lam+grain+.12*strata+.3*rock.grit)*(1-.43f*rock.fault-.18f*f.fault));
 if(k==0)c=mix(c,{80,94,42},sat(.21f+f.grit+rock.grit)*.4f);
 }
 }
 other[l]=asRGB(c);
 }}
void dot(float x,float y,float z,float rad,C col){
 float d=z-cam.z;if(d<12)return;
 float sc=cam.f/d,u=640+(x-1152-cam.x)*sc-cam.shift,v=cam.hor+(cam.y-y)*sc;
 float r=max(.68f,rad*sc);
 if(u<-r||u>W+r||v<-r||v>H+r)return;
 for(int j=max(0,int(v-r));j<=min(H-1,int(v+r));j++)
 for(int i=max(0,int(u-r));i<=min(W-1,int(u+r));i++){
 float m=((i-u)*(i-u)+(j-v)*(j-v))/(r*r);
 if(m>1)continue;
 int l=j*W+i;
 float a=d-rad*(1-m);
 if(dist0[l]>0&&dist0[l]<a)continue;
 dist0[l]=a;other[l]=asRGB(col*(1.05f-.33f*m-.24f*(j-v)/r-.14f*(i-u)/r));}}
void woody(int k,bool alt){
 branches=roots=0;
 if((k!=0&&k!=3&&k!=4)||(k==4&&alt))return;
 for(auto o:seeds){
 float d=o.z-cam.z;if(d<12)continue;
 float sc=cam.f/d,px=640+(o.x-1152-cam.x)*sc-cam.shift;
 if(px<-sc*5||px>W+sc*5)continue;
 int l=o.z*N+o.x;
 float base=bed[l]+relief(k,o.x,o.z,bed[l]),hgt=o.height;
 float py=cam.hor+(cam.y-base)*sc;
 if(py<-sc*3||py>H+sc*(hgt+2)||base<fillLevel(k,alt))continue;
 roots++;
 for(int m=0;m<6;m++){float X=cosf(m*2.4f+o.variation),Z=sinf(m*2.4f+o.variation);for(int i=0;i<18;i++){float p=i/17.f,x=o.x+X*p*.52f,z=o.z+Z*p*.52f,a=ground(x,z);dot(x,a+relief(k,x,z,a)+.36f*sq(1-p),z,.096f*(1-.79f*p),{67,48,28});}}
 float lum=(.64f+.55f*o.variation)*(1-.5f*shadow[l]);
 C bark=C{92,61,38}*lum;
 bool fir=k==0;
 for(int i=-5;i<=95;i++)dot(o.x,base+hgt*i*.01f,o.z,.064f*o.r*(1-i*.007f),bark);
 int id=o.x*2304+o.z;
 C leaf=fir?mix({19,66,56},{83,116,68},o.variation):mix({42,92,40},{144,179,57},o.variation);
 for(int b=0;b<(fir?78:42);b++){
 float u=(b+.5f)/(fir?78:42),ang=b*2.4f+o.variation*5;
 float len=o.r*(.68f+.35f*h(id,b))*(fir?(1-u)*1.09f:sqrtf(1-u*u)*.84f);
 float X=cosf(ang)*len,Z=sinf(ang)*len,Y=base+hgt*(fir?.19f+.81f*u:.31f+.33f*u);
 float rise=fir?-.1f*len:hgt*(.24f+.1f*u);
 float lighting=lum*(fir?1.f:.75f)*(.63f+.55f*u-.24f*cosf(ang)*(fir&&alt?-1:1));
 branches++;
 for(int a=0;a<=22;a++){
 float p=a/22.f;
 float y=Y+rise*p;
 dot(o.x+X*p,y,o.z+Z*p,o.r*(.025f-.016f*p),bark);
 if(p<(fir?.15f:.7f))continue;
 for(int j=0;j<(fir?3:7);j++){
 int s=b*510+a*15+j;
 float r=o.r*(fir?.14f*(1.2f-p):.255f);
 float x1=o.x+X*p+r*(h(id,s)-.5f)*2.1f,z1=o.z+Z*p+r*(h(id,s+5)-.5f)*2.1f;
 float y1=y+r*(h(id,s+93)-.38f)*1.65f;
 C c=leaf*(lighting*(.66f+.77f*h(id,s+48)+.31f*(y1-y)/r));
 dot(x1,y1,z1,r*(fir?.54f:.35f),c);
 for(int i=0;i<3;i++)dot(x1+r*(h(s+i,id)-.5f),y1+r*(h(s+i,id+6)-.28f),z1-r*.3f,r*.13f,c*(.87f+.68f*h(s+i,id+8)));
 }}}
 }}
