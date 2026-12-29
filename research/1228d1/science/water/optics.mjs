import * as T from 'three'

const noise = `
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float n(vec2 p) {
  vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float fb(vec2 p) {return .55*n(p)+.27*n(p*2.2+5.)+.13*n(p*4.6)+.05*n(p*11.);}
`
const shared = `
uniform float t,flow,day;
varying vec3 P;
varying vec2 v;
`
function surface(scene,geo,clock,day,flow,vert,frag) {
  const material = new T.ShaderMaterial({
    uniforms:{t:clock,day:{value:day},flow:{value:flow}},side:T.DoubleSide,
    vertexShader:shared+noise+'void main(){v=uv; P=(modelMatrix*vec4(position,1.)).xyz;'+vert+
      'gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
    fragmentShader:shared+noise+'void main(){'+frag+'}'
  })
  const m=new T.Mesh(geo,material)
  scene.add(m)
  return m
}
export function sky(scene,clock,day) {
  surface(scene,new T.SphereGeometry(350,40,24),clock,day,0,'',`
    vec3 d=normalize(P-cameraPosition);
    float h=max(0.,d.y);
    vec3 sun=normalize(vec3(-.65,.346,-1.));
    float radius=length(d-sun);
    vec3 c=mix(vec3(1.,.70,.46),vec3(.12,.36,.55),smoothstep(.0,.52,h));
    vec2 q=d.xz/(h+.06);
    float clouds=smoothstep(.44,.76,fb(q*vec2(1.6,4.)));
    c=mix(c,vec3(1.,.87,.72),clouds*.66);
    c+=vec3(1.,.7,.28)*(.09/(radius+.045)+.5*(1.-smoothstep(.018,.022,radius)));
    c=mix(vec3(.025,.074,.15)+vec3(.37,.25,.21)*exp(-h*6.)+clouds*.05,c,day);
    gl_FragColor=vec4(c,1.);
  `)
}

export function river(ctx,pool) {
  const {scene,clock,day,plan,view}=ctx
  const [u,w]=plan.dims[pool?'pool':'river']
  const geo=new T.PlaneGeometry(pool?150:100,pool?90:80,u,w)
  geo.rotateX(-Math.PI/2)
  const flow=pool?0:view.input.spill/100
  const m=surface(scene,geo,clock,day,flow,`
    float e=flow*exp(-.13*abs(P.z-5.5))*(1.-smoothstep(19.,23.,abs(P.x)));
    P.y+=(.04+e*.31)*sin(P.z*2.2-t*2.4+sin(P.x*1.7))+.05*cos(P.z*1.6+P.x*.8+t);
  `,`
    vec3 eye=normalize(cameraPosition-P);
    vec2 p=P.xz;
    float z=p.y-5.5;
    float b=abs(mod(p.x+2.95,5.9)-2.95);
    float a=smoothstep(-2.,.1,z)*(1.-smoothstep(19.,22.,abs(p.x)));
    float impact=a*sqrt(flow)*exp(-abs(z)*.17);
    float wash=fb(p*vec2(.73,.84)-vec2(0.,t*1.6));
    vec2 q=p*vec2(.52,2.8)+vec2(.22,-.56)*t;
    float wave=fb(q+wash*2.);
    float glint=fb(q*2.6+wave*2.);
    float fres=pow(1.-abs(eye.y),3.);
    vec3 deep=mix(vec3(.016,.19,.225),vec3(.07,.36,.39),wave);
    vec3 reflection=mix(vec3(.09,.22,.26),vec3(.47,.67,.73),smoothstep(.35,.68,wave));
    float s=pow(max(0.,dot(normalize(eye.xz),normalize(vec2(.57,1.)))),22.);
    vec3 c=mix(deep,reflection,.25+.7*fres)+smoothstep(.56,.78,glint)*(.08+fres*.29);
    c+=vec3(1.,.66,.28)*s*smoothstep(.42,.74,glint)*.7;
    float ring=.5+.5*cos(length(vec2(b,z))*5.-t*4.+wave*4.);
    float foam=smoothstep(.50,.88,impact*(1.18+wash*.85+ring*.17-b*.12)+.39*glint);
    c=mix(c,vec3(.65,.81,.81)+.17*wave,foam);
    c=mix(c,vec3(.49,.63,.65),smoothstep(34.,100.,distance(P,cameraPosition))*.81);
    c*=mix(vec3(.29,.51,.65),vec3(1.),day);
    float light=smoothstep(.85,1.,cos((p.x+wave*1.6)*1.065))*smoothstep(.46,.72,glint);
    c+=vec3(.95,.49,.13)*light*(1.-day)*.55;
    gl_FragColor=vec4(c,1.);
  `)
  m.position.set(0,pool?8.18:.02,pool?-47:40)
}

export function falls(ctx,gate,i) {
  const {scene,clock,day,plan}=ctx
  const {x,w,path,q}=gate
  const depth=Math.sqrt(q/14.286)
  const [u,h]=plan.dims['sheet'+i]
  const geo=new T.PlaneGeometry(1,1,u,h)
  const xyz=geo.attributes.position
  for(let j=0;j<=h;j++){
    const k=j/h*(path.length-1),a=Math.floor(k),b=Math.min(a+1,path.length-1)
    const at=d=>T.MathUtils.lerp(path[a][d],path[b][d],k-a)
    for(let l=0;l<=u;l++)xyz.setXYZ(j*(u+1)+l,x+(l/u-.5)*w*(.67+.33*depth+j/h*.1),
      at(1)+depth*.68*(1-j/h),-at(0)+.35+depth*.23)
  }
  surface(scene,geo,clock,day,depth,`
    P.z+=.26*(n(vec2(P.x*3.,v.y*6.+t*3.))-.5)+.13*sin(P.x*13.+v.y*5.+t*4.);
    P.x+=.08*sin(P.x*6.+v.y*8.+t*5.)*(1.-v.y);
  `,`
    float k=P.x+.16*sin(7.*v.y+t*4.+P.x*2.);
    float streak=fb(vec2(k*6.,v.y*3.+t*2.7));
    float bubbles=fb(vec2(k*15.,v.y*42.+t*13.));
    float mist=smoothstep(.24,.94,streak*.65+bubbles*.33+.23*(1.-v.y));
    vec3 c=mix(vec3(.045,.32,.36),vec3(.94,1.,1.),mist);
    c+=smoothstep(.58,.85,bubbles)*.27;
    c*=.68+.32*smoothstep(0.,.10,1.-v.y);
    gl_FragColor=vec4(c*mix(vec3(.49,.67,.84),vec3(1.),day),1.);
  `)
  spray(ctx,[x,.12,5.6],w*.54,depth*2.8,Math.ceil(950*depth))
}
export function spray({scene,clock,day,random},origin,r,h,count) {
  const geo=new T.BufferGeometry()
  const seeds=Float32Array.from({length:count*3},()=>random())
  geo.setAttribute('position',new T.BufferAttribute(seeds,3))
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:clock,r:{value:r},h:{value:h},day:{value:day}},
    vertexShader:`uniform float t,r,h; varying float opacity;
      void main(){
        float f=fract(t*(.65+position.y)+position.z);
        vec3 p=vec3((position.x-.5)*2.*r,4.*h*position.y*position.y*f*(1.-f),f*(1.+position.z*4.));
        vec4 m=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*m;
        gl_PointSize=clamp((40.+535.*position.z*position.z)/-m.z,1.,70.);
        opacity=.47*(1.-f);
      }`,
    fragmentShader:`varying float opacity; uniform float day;
      void main(){float a=1.-smoothstep(.015,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vec3(.82,.97,1.)*(.56+day*.44),a*opacity);}`
  })
  const mist=new T.Points(geo,m)
  mist.frustumCulled=false
  mist.position.set(...origin)
  scene.add(mist)
}
