// The sea and distant islands are evaluated by view ray. Everything on the terrace is geometry.
const terrace=new T.Group();scene.add(terrace)
const sky=new T.Mesh(new T.SphereGeometry(64,36,20),new T.ShaderMaterial({uniforms:U,depthWrite:false,side:T.BackSide,
 vertexShader:`varying vec3 world;
 void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 world;uniform float clock,lit;
 float hash(vec2 v){return fract(sin(dot(v,vec2(123.34,43.31)))*4734.52);}
 float noise(vec2 v){vec2 f=fract(v),p=floor(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);}
 void main(){
 vec3 ray=normalize(world-cameraPosition);
 float y=ray.y,x=ray.x+.32*ray.z;
 float gl=distance(ray,normalize(vec3(-.315,.055,-1.)));
 float glow=exp(-gl*4.5);
 vec3 c=mix(vec3(.995,.786,.749),vec3(.49,.58,.93),smoothstep(-.04,.26,y));
 vec2 p=vec2(x*7.+clock*.027,y*29.);
 float cloud=noise(p)+.42*noise(p*2.3)+.18*noise(p*5.2);
 c=mix(c,vec3(1.,.83,.81),smoothstep(.8,1.05,cloud)*.61);
 c+=vec3(.32,.19,.05)*glow;
 c+=vec3(.3,.42,.26)*exp(-gl*32.)+1.-smoothstep(.013,.015,gl);
 for(int i=0;i<3;i++){
 float k=float(i);
 float h=noise(vec2(x*13.+k,k))+noise(vec2(x*43.,k))*.3+.12*noise(vec2(x*142.,k));
 float z=-.068-.015*k+.074*abs(sin(4.*x+k))*h;
 if(y<z)c=mix(vec3(.50,.51,.73),vec3(.95,.76,.79),clamp((z-y)*7.+.38-k*.13+glow*.25,0.,1.));
 if(y<-.035-.018*k)c=mix(vec3(.37,.6,.79),vec3(.98,.78,.82),exp(3.*y))+
 vec3(.49,.36,.17)*exp(-abs(x+.74)*13.)*smoothstep(.23,.78,noise(vec2(x*47.,y*390.+clock)));
 }
 c=mix(c,c*vec3(.38,.5,.86)+vec3(.01,.025,.11),lit);
 gl_FragColor=vec4(c,1.);
 }`}))
sky.renderOrder=-3;terrace.add(sky)
const marble=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexColors:true,
 vertexShader:`varying vec3 C;varying vec3 P;varying vec3 N;
 void main(){C=color;P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 C,P,N;uniform float lit;
 void main(){
 float d=dot(normalize(N),normalize(vec3(-.78,.44,-.48)));
 vec3 c=C*mix(vec3(.7,.65,.81),vec3(1.05,.99,.89),smoothstep(-.07,.05,d));
 if(P.y<.002){
  float r=length(P.xz);
  float a=atan(P.x,P.z);
  float h=abs(fract(r*.72)-.5);
  c=mix(vec3(.80,.70,.738),vec3(1.,.865,.71),smoothstep(-1.3,1.1,P.z-P.x));
  if(h<.007 || abs(fract(a*3.81972)-.5)<.002)c*=.82;
  if(abs(r-2.45)<.02 || abs(r-2.31)<.009 ||abs(r-2.18-.08*cos(24.*a))<.008)c=vec3(.83,.57,.34);
  c*=1.-.28*exp(-2.*length((P.xz-vec2(.35,.15))*vec2(.82,2.9)));
 }
 c=mix(c,vec3(.89,.797,.869),.36*smoothstep(1.,6.,distance(P,cameraPosition)));
 gl_FragColor=vec4(c*mix(vec3(1.),vec3(.42,.56,.92),lit),1.);
 }`})
const points=[],norms=[],tones=[]
function part(g,x,y,z,c,az=0,ax=0){
 g.rotateX(ax);g.rotateY(az);g.translate(x,y,z)
 const geo=g.index?g.toNonIndexed():g
 points.push(...geo.attributes.position.array);norms.push(...geo.attributes.normal.array)
 const col=new T.Color(c).convertLinearToSRGB().toArray()
 for(let j=0;j<geo.attributes.position.count;j++)tones.push(...col)
}
const ivory='#ffe2cf',gold='#ecae64',blue='#745284'
function pillar(x,z,y,h,r,col=ivory){part(new T.CylinderGeometry(r,r,h,16),x,y,z,col)}
part(new T.CylinderGeometry(5.4,5.4,.2,80),0,-.1,0,ivory)
let seed=707
function random(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<16;i++){
 let a=i*TAU/16+.015, x=5*sin(a),z=-5*cos(a),b=a+PI/16
 pillar(x,z,1.38,2.76,.125)
 for(const [y,h,w,c] of [[.3,.6,.24],[.64,.08,.26],[.72,.07,.19],[.79,.024,.16,gold],[2.56,.05,.16,gold],[2.64,.08,.18],[2.72,.1,.21],[2.83,.12,.25]])pillar(x,z,y,h,w,c)
 part(new T.TorusGeometry(.976,.13,7,32,PI),4.91*sin(b),2.83,-4.91*cos(b),ivory,-b)
 part(new T.BoxGeometry(2,.09,.24),4.91*sin(b),.67,-4.91*cos(b),ivory,-b)
 for(let j=1;j<9;j++)pillar(4.98*sin(a+j*TAU/144),-4.98*cos(a+j*TAU/144),.32,.64,.038)
 if(i%3===1){
  pillar(x*.84,z*.84,.56,1.12,.2)
  for(let j=0;j<3;j++)part(new T.TorusGeometry(.39,.018,6,34),x*.84,1.57,z*.84,gold,j*.5-a,j*.99)
  part(new T.IcosahedronGeometry(.096,1),x*.84,1.57,z*.84,gold)
 }
 for(let j=0;j<91;j++){
  let f=random(),r=random()
  part(new T.IcosahedronGeometry(.025+.075*r,0),x+.8*(random()-.5),2.94+.25*sin(j)-f*f*(i%2?.94:.36),z+.73*(random()-.5),[blue,'#756376','#c45690','#ea90bd','#7a8185'][j%5])
 }
}
for(let j=0;j<340;j++){
 const a=TAU*random(),r=12+random()*5,h=.2+random()**3*1.9,x=r*sin(a),z=r*cos(a)
 if(sin(a*5)<-.22||abs(a-5.82)<.28)continue
 part(new T.BoxGeometry(.46,h,.45),x,h*.5-.65,z,'#ecccce')
 if(h>1.55)part(new T.ConeGeometry(.35,.68,6),x,h-.32,z,'#95799d')
}
const scenery=new T.BufferGeometry()
for(let [key,v] of [['position',points],['normal',norms],['color',tones]])scenery.setAttribute(key,new T.Float32BufferAttribute(v,3))
terrace.add(new T.Mesh(scenery,marble))
const shadow=new T.Mesh(new T.PlaneGeometry(1.65,1.5),new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.205,.14,.26,.49*exp(-dot((v-.5)*vec2(5.,9.),(v-.5)*vec2(5.,9.))));}'}))
shadow.rotation.x=-PI/2;shadow.position.y=.003;actor.add(shadow)
// The stage is a separate depth layer. Orbit cameras can move through the colonnade.
const backdrop=new T.Scene()
backdrop.add(terrace)
const bgTarget=new T.WebGLRenderTarget(512,320,{depthBuffer:true})
const backCamera=camera.clone()
const plate=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthTest:false,depthWrite:false,uniforms:{plate:{value:bgTarget.texture},focus:{value:1},night:U.lit},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D plate;uniform float focus,night;
 void main(){
 vec2 d=vec2(.0024,.0039)*(.15+focus*1.5);
 vec3 c=texture2D(plate,v).rgb*4.;
 c+=texture2D(plate,v+d).rgb+texture2D(plate,v-d).rgb;
 c+=texture2D(plate,v+d*vec2(-1.,1.)).rgb+texture2D(plate,v+d*vec2(1.,-1.)).rgb;
 c+=2.*(texture2D(plate,v+vec2(d.x,0.)).rgb+texture2D(plate,v-vec2(d.x,0.)).rgb+
 texture2D(plate,v+vec2(0.,d.y)).rgb+texture2D(plate,v-vec2(0.,d.y)).rgb);
 c=c/16.+vec3(.24,.09,.02)*(1.-night)*exp(-3.*distance(v,vec2(.06,.77)));
 gl_FragColor=vec4(c,1.);
 }`
}))
plate.frustumCulled=false;plate.renderOrder=-100
scene.add(plate)
function observation(t,z){
 plate.visible=terrace.visible
 if(!terrace.visible)return
 plate.material.uniforms.focus.value=max(0,z)
 backCamera.copy(camera)
 backCamera.near=max(.01,t.distanceTo(camera.position)-2.2)
 backCamera.updateProjectionMatrix()
 renderer.setRenderTarget(bgTarget);renderer.render(backdrop,backCamera);renderer.setRenderTarget(null)
}
