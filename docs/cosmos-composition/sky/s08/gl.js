const $=id=>document.getElementById(id),c=$('c'),gl=c.getContext('webgl2',{antialias:true});
function program(v,f){let p=gl.createProgram();for(let [k,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){let s=gl.createShader(k);gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const sky=program(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`,`
in vec2 uv;out vec4 o;uniform mat3 cam;uniform vec2 sc;
float hash(vec2 x){vec3 p=fract(vec3(x.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float clouds(vec2 p){float a=0.,s=.55;for(int i=0;i<6;i++){a+=s*n(p);s*=.48;p=mat2(1.65,1.2,-1.2,1.65)*p;}return a;}
void main(){vec3 d=normalize(cam*vec3((uv*2.-1.)/sc,1.));float t=smoothstep(-.04,.38,d.y);vec3 col=mix(vec3(1.,.91,.78),vec3(.31,.58,.88),t);
vec2 p=d.xz/max(.08,d.y)*2.7;float a=clouds(p);vec3 mist=mix(vec3(.62,.77,.95),vec3(1.,.92,.75),smoothstep(.22,.78,a));col=mix(col,mist,smoothstep(.025,.4,d.y)*.42);
col+=vec3(.18,.12,.03)*pow(max(0.,dot(d,normalize(vec3(-.53,.16,-.84)))),8.);o=vec4(col,1.);}`);
const geom=program(`layout(location=0) in vec3 pos;layout(location=1) in vec4 color;
uniform vec3 lightDir;uniform float regional;uniform vec3 eye;uniform mat3 cam;uniform vec2 sc;uniform int stage;out vec3 P,L;out vec4 K;out float D;
void main(){P=pos;K=color;vec3 v=transpose(cam)*(P-eye);D=v.z;vec3 W=P-mix(vec3(99.,6.,83.),vec3(0.,30.,-52.),regional);vec3 U=normalize(cross(lightDir,vec3(0.,0.,1.)));vec3 V=cross(U,lightDir);L=vec3(dot(W,U),dot(W,V),-dot(W,lightDir))/mix(42.,190.,regional);
gl_Position=stage==1?vec4(L,1.):vec4(v.xy*sc,v.z*1.00004-.095,v.z);}`,`
in vec3 P,L;in vec4 K;in float D;uniform vec3 lightDir,key,fill,bounce,mist;uniform float density;uniform int stage,delta;uniform sampler2D sun;out vec4 o;
void main(){if(stage==1){o=vec4(1);return;}
vec3 n=normalize(cross(dFdx(P),dFdy(P)));vec3 l=lightDir;float a=max(0.,dot(n,l)),shadow=0.;vec3 p=L*.5+.5;
for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)shadow+=step(texture(sun,p.xy+vec2(i,j)/2048.).r+.00078+.0015*(1.-a),p.z)/9.;
if(any(greaterThan(abs(L),vec3(1))))shadow=0.;vec3 direct=key*a*(1.-shadow*.96);
vec3 ambient=fill*(1.+.22*n.y)+bounce*max(0.,-n.y);
vec3 base=delta==1?vec3(.85,.81,.74):K.rgb;
if(K.a>3.5 && delta!=1 && abs(P.y)<.022){
 float waves=sin(P.z*4.8+2.*sin(P.x*.74)+sin(P.z*1.5))+sin(P.z*9.4+sin(P.x*2.));
 float tintWave=sin(.15*P.x+sin(.35*P.z))+sin(.23*P.z+.7*sin(.22*P.x));
 base=mix(vec3(.065,.34,.435),vec3(.10,.58,.62),.44+.19*tintWave+.04*waves)+vec3(.27,.29,.28)*smoothstep(1.76,2.,waves);
}
if(delta==0 && P.x>78.49 && P.x<121.51 && P.z>77.99 && P.z<88.01 && abs(P.y-3.4)<.002 && n.y>.9){
 vec2 q=P.xz*vec2(1.31,2.07);q.x+=floor(q.y)*.48;
 vec2 edge=abs(fract(q)-.5);
 float hash=fract(sin(dot(floor(q),vec2(23.41,53.19)))*937.63);
 float joint=smoothstep(.46,.499,max(edge.x,edge.y));
 base=mix(vec3(.72,.60,.50),vec3(.99,.85,.68),hash)* (1.-.29*joint);
 base*=.76+.24*smoothstep(84.,85.5,P.z);
}
if(delta==0&&K.a<3.5)base*=.972+.043*fract(sin(dot(floor(P*56.),vec3(12.,37.,67.)))*2137.);
vec3 col=base*(ambient+direct);
if(delta==6)col=(mod(K.a,4.)<.5?vec3(.35,.51,.58):mod(K.a,4.)<1.5?vec3(1.,.76,.29):vec3(1.,.33,.19))*(.62+.38*a+.14*n.y);
if(delta==2)col=K.rgb;
if(delta==3)col=direct;
if(delta==4)col=base*ambient;
if(delta==0)col=mix(col,mist,1.-exp(-density*max(0.,D-100.)));
o=vec4(col,1.);}`);
function createMap(){let frame=gl.createFramebuffer(),depth=gl.createTexture();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.bindTexture(gl.TEXTURE_2D,depth);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return {frame,depth}}
const maps=builders.map(createMap);
const {cos,sin,min,max,exp,PI,hypot}=Math,cl=(x,a,b)=>min(b,max(a,x)),U=(p,k)=>gl.getUniformLocation(p,k)
const vao=gl.createVertexArray(),buf=gl.createBuffer()
gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?4:3,gl.FLOAT,false,28,i*12)}
