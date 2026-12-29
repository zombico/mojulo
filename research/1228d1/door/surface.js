const pass=shader(`
layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec3 color;layout(location=3)in vec4 meta;
uniform vec3 eye,right,up,front;uniform float flip,aspect,opening,lens;uniform highp int part;
out vec3 p,n,c;out vec2 uv;flat out int m;
void main(){
 p=pos;n=normal;c=color;m=int(meta.x);uv=meta.zw;
 if(part==1)p.x+=opening*2.202;
 vec3 d=p*vec3(1,1,flip)-eye;float z=dot(d,front);
 gl_Position=vec4(dot(d,right)*lens,dot(d,up)*lens*aspect,z*1.0016-.12,z);
}`,`
in vec3 p,n,c;in vec2 uv;flat in int m;out vec4 result;
uniform vec3 eye,lightPos,warm;uniform vec4 feet;
uniform vec2 res;uniform float flip,opening;uniform highp int part,method,space;
uniform sampler2D noiseTex,reflection,atlas;
uniform highp sampler2DShadow solar;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float visible(vec3 w,vec3 n,float bias){
 if(w.y>.12)return 1.;
 if(method==0)return 0.;
 if(method==1)return 1.;
 vec3 d=w+n*bias-lightPos;
 float z=-d.y;vec2 a=d.xz/(2.96*z)+.5;
 if(any(lessThan(a,vec2(.001)))||any(greaterThan(a,vec2(.999))))return 0.;
 float depth=1.002-.08/z-.000014;
 float radius=.00049+.0031*smoothstep(1.9,5.6,z);
 float u=0.;
 for(int i=0;i<8;i++){
 float angle=2.39996*float(i);
 u+=texture(solar,vec3(a+radius*sqrt((float(i)+.5)/8.)*vec2(cos(angle),sin(angle)),depth));}
 return u*.125;
}
vec3 tone(vec3 a){return clamp((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14),0.,1.);}
void main(){
 if(part==1&&abs(p.x)>1.097)discard;
 if(flip<0.&&m==1)discard;
 vec3 camera=eye*vec3(1.,1.,flip),V=camera-p;float dist=length(V);V/=dist;
 vec3 N=normalize(n);
 if(dot(N,V)<0.)N=-N;
 vec3 geo=N;
 vec2 st=abs(N.z)>.64?p.xy:abs(N.x)>.7?p.yz:p.xz;
 float f=texture(noiseTex,st*.0175).r*.5+texture(noiseTex,st*.076).r*.3+texture(noiseTex,st*.33).r*.2;
 float fine=texture(noiseTex,st*.79).r;
 float marks=texture(noiseTex,st*vec2(.26,1.7)).r;
 vec3 paint=c*c*(.46+.48*f+.19*fine+.12*marks);
 float rough=.28+.27*f+.061*marks;
 float ao=1.;
 if(m==0||m==1){
 vec2 q=st*(m==1?vec2(1.12,.85):vec2(1.38,1.4));
 if(space==1){q.x*=2.9;paint*=vec3(1.,.78,.42);}
 vec2 mid=fract(q),edge=min(mid,1.-mid);
 float seam=min(edge.x,edge.y),aa=clamp(fwidth(seam),.0005,.019);
 float rib=smoothstep(.002,.006+aa,seam);
 vec2 u=(edge.x<edge.y?vec2(1,0):vec2(0,1))*sign(.5-mid);
 float lip=(1.-smoothstep(.003,.014+aa,seam))*rib;
 N=normalize(N+lip*.15*(m==1?vec3(u,0.):vec3(u.x,0.,u.y)));
 float bolt=smoothstep(.006,.009+aa,length(edge-vec2(.041,.04)));
 paint*=(.68+hash(floor(q))*.43)*(.22+.78*rib)*(.27+.73*bolt);
 if(m==1){
 paint*=.48;
 float hard=texture(noiseTex,p.xy*.009).r;
 rough=.249+.138*hard+.122*f;
 ao*=.52+.48*smoothstep(.0,.51,abs(p.y));
 float foot=min(length(p.xy-feet.xy),length(p.xy-feet.zw));
 ao*=.24+.76*smoothstep(.023,.225,foot);
 ao*=1.-.35*exp(-dot(p.xy-(feet.xy+feet.zw)*.5,p.xy-(feet.xy+feet.zw)*.5)*4.);
 for(int i=0;i<2;i++){
 vec2 rect=max(abs(p.xy-vec2(i==0?-2.29:2.8,-.84))-vec2(.55,.44),0.);
 if(space==0||space==2)ao*=.15+.85*smoothstep(0.,.24,length(rect));}
 }}
 if(m==10||m==13){
 rough=.72;
 paint*=.86+.27*marks;
 float k=p.z*136.+sin(p.x*32.)*2.+sin(p.y*54.)*.41;
 N=normalize(N+vec3(.018*sin(k),.033*cos(k),.026*sin(k+1.)));
 }
 N=normalize(N+vec3(fine-.5,f-.5,marks-.5)*.047);
 vec3 R=reflect(-V,N);
 float NV=sat(dot(N,V));
 vec3 base=vec3(.041,.067,.115)*(.83+.45*N.z);
 float back=smoothstep(-.08,.34,p.y);
 vec3 spec=vec3(0.);
 for(int j=0;j<3;j++){
 vec3 q=(j==0?vec3(-2.85,-1.6,2.86):j==1?vec3(2.47,-2.11,3.17):vec3(-.48,-.66,2.94))-p;
 vec3 li=j==0?vec3(.31,.76,1.36):j==1?vec3(.58,.85,1.24):vec3(.19,.45,.72);
 vec3 L=normalize(q);
 vec3 F=li*(1.-.8*back)/(.64+dot(q,q));
 base+=F*(.091+.86*sat(dot(N,L)));
 spec+=F*.43*pow(sat(dot(N,normalize(L+V))),65.);
 }
 vec3 D=lightPos-p;float r2=dot(D,D);vec3 L=normalize(D),H=normalize(L+V);
 float NL=sat(dot(N,L));
 float vis=visible(p,geo,.011);
 vec3 key=warm*vis*33./(.82+r2);
 if(part==1)key=vec3(0.);
 base+=key*(NL+.021)+warm*smoothstep(.12,.34,p.y)*.16;
 float a=pow(rough,4.),NH=sat(dot(N,H));
 float specD=a/(3.14159*pow(NH*NH*(a-1.)+1.,2.));
 vec3 F0=vec3(m==1?.063:m==4?.114:.043);
 float g=rough*rough*.5;
 float amount=specD/(4.*(NV*(1.-g)+g)*(NL*(1.-g)+g)+.001);
 spec+=key*NL*(amount/(1.+amount*.16))*(F0+(1.-F0)*pow(1.-sat(dot(V,H)),5.));
 if(m==10||m==13)spec*=.27;
 vec3 col=(paint*base+spec)*ao;
 if(m==11){
 float fres=pow(1.-NV,2.7);
 col=mix(vec3(.006,.008,.014),vec3(.085,.17,.23),fres)+spec*.56;
 col+=vec3(.41,.71,1.)*(1.-smoothstep(.0,.054,abs(R.z-.514)))*.5;
 col+=vec3(.09,.186,.263)*smoothstep(.0,.4,R.z);
 col+=warm*vis*(.057+.65*smoothstep(.78,.991,dot(L,R)));
 }
 if(m==9)col=pow(texture(atlas,uv).rgb,vec3(2.2))*base*.94+spec*.39;
 if(m==6)col=pow(texture(atlas,uv).rgb,vec3(2.2))*1.56;
 if(m==2||m==14)col=c*c*1.83;
 if(m==8)col=warm*4.84+.019;
 if(m==1){
 vec2 tc=gl_FragCoord.xy/res+(vec2(f,fine)-.5)*vec2(.004,.012);
 vec3 reflected=textureLod(reflection,tc,.96+.96*f+1.53*rough).rgb;
 col+=reflected*reflected*ao*(.14+.43*pow(1.-NV,2.));
 }
 float haze=1.-exp(-.016*dist);
 col=mix(col,vec3(.038,.067,.111),haze*.86);
 if(flip>0.&&warm.x>0.&&m!=14){
 float sum=0.,q=hash(gl_FragCoord.xy);
 for(int i=0;i<12;i++){
 vec3 pt=mix(p,camera,(float(i)+q)/12.);
 vec3 ray=pt-lightPos;
 float z=-ray.y;
 float k=1.;
 if(pt.y<.12){
 if(method==0)k=0.;
 if(method>=2){
 vec2 uvS=ray.xz/(2.96*z)+.5;
 k=any(greaterThan(abs(uvS-.5),vec2(.498)))?0.:texture(solar,vec3(uvS,1.002-.08/z));}}
 sum+=k/(.13+dot(ray,ray));}
 col+=warm*dist*sum*.0051;
 }
 if(m==14)col=c*c*1.8;
 float id=m==8&&distance(p,lightPos)<.6?9.:m==14?6.:part==1?5.:m==13?2.:part==2?1.:m==1?(p.y<-.01?3.:8.):p.y<-.01?4.:7.;
 result=vec4(sqrt(tone(col)),id/255.);
}`)
