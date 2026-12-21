function register(spec){
  renderer.setSize(1536,1024)
  camera.aspect=1.5
  try{
    hover({...spec,pos:spec.pos??[0,-30,7],live:true})
    if(spec.rain)afterRain()
    if(spec.plan){
      const ortho=new T.OrthographicCamera(-21.5,26.5,17.75,-14.25,.1,140)
      ortho.up.set(0,0,-1);ortho.position.set(0,70,0);ortho.lookAt(0,0,0)
      scene.fog.density=0
      renderer.render(scene,ortho)
    }
    return renderer.domElement.toDataURL('image/png')
  }finally{
    renderer.setSize(960,540)
    camera.aspect=16/9
  }
}
window.__mojCapture.register=register

// A separate one-shot appearance probe. No reference texture enters the renderer.
function afterRain(){
 const swatch={market:0x88725b,bridge:0x877766,trail:0x79654b,plaza:0x87786a,ascent:0x947e68,
  river:0x236764,arcade:0x77431f,roof:0x93452b,maple:0xb73012,belfry:0xbaa079,
  karst:0x5a5546,bank:0x514d3e,lip:0x58533f,apron:0x535348,cascade:0xbad5d5,
  buttress:0x68604c,'water stair':0x675945,undercroft:0x564f3d}
 const kind=new Float32Array(tones.length*3)
 for(let i=0;i<tones.length;i++){
   const tag=tags[i],y=triangles[i*9+1]
   const col=tag==='maple'&&y<2.45?0x49311f:tag==='belfry'&&y>10.4?0x317273:swatch[tag]??0x817363
   shade.set(col).multiplyScalar(tones[i])
   for(let j=0;j<3;j++)shade.toArray(colors,i*9+j*3)
   kind.fill(tag==='river'?1:tag==='roof'?2:tag==='arcade'||tag==='maple'?3:0,i*3,i*3+3)
 }
 geo.attributes.color.needsUpdate=true
 geo.setAttribute('kind',new T.BufferAttribute(kind,1))
 town.material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
 town.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float kind; varying vec3 worldP; varying float channel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=position;channel=kind;')
  shader.fragmentShader=`
  varying vec3 worldP;varying float channel;
  float rnd(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float grain(vec3 p){
   vec3 v=floor(p),s=fract(p);s=s*s*(3.-2.*s);
   vec2 t=vec2(0.,1.);
   return mix(mix(mix(rnd(v),rnd(v+t.yxx),s.x),mix(rnd(v+t.xyx),rnd(v+t.yyx),s.x),s.y),
   mix(mix(rnd(v+t.xxy),rnd(v+t.yxy),s.x),mix(rnd(v+t.xyy),rnd(v+t.yyy),s.x),s.y),s.z);
  }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=worldP;
    float n=.48*grain(1.3*p)+.28*grain(5.7*p)+.16*grain(16.*p)+.08*grain(41.*p);
    diffuseColor.rgb*=.32+1.25*n;
    if(channel<.5){
      float moss=smoothstep(.55,.81,n+.13*sin(p.y*2.7+p.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.104,.024)*n,moss*.73);
    }else if(channel<1.5){
      float ripple=grain(p*vec3(2.,1.,7.)+n*4.);
      float foam=smoothstep(.68,.99,ripple*.58+n*.63+grain(p*.6)*.11);
      diffuseColor.rgb=mix(vec3(.019,.115,.109)*(.4+ripple),vec3(.46,.67,.67),foam*.59);
    }
    if(channel<.5){
      float ledge=grain(p*vec3(.7,3.1,.7))*.8+grain(p*8.)*.27;
      float rim=exp(-.019*dot(p-vec3(-10.,6.,6.),p-vec3(-10.,6.,6.)));
      diffuseColor.rgb*=.44+ledge;
      diffuseColor.rgb+=vec3(1.,.52,.21)*rim*.39*ledge;
    }
  `)
 }
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 town.castShadow=town.receiveShadow=true
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:31,bottom:-31,near:.5,far:140})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.022;sun.shadow.bias=-.00018
 sun.position.set(23,26,10);sun.color.set(0xffdb9f);sun.intensity=4.15
 fillLight.color.set(0xc9dfff);fillLight.groundColor.set(0xb18c6b);fillLight.intensity=1.42
 scene.fog.color.set(0x3d5965);scene.fog.density=.014
 scene.background.set(0x617b8a)
 for(const id of 'KQDJ'){
   const bulb=new T.PointLight(0xffab42,28,7,1.8)
   bulb.position.set(...anchors[id]);bulb.position.x+=.45;scene.add(bulb)
 }
 for(const pt of [[18,9,-10],[20,4,-4],[19,2,-.6],[14,3,4],[-8,4,5]]){
   const light=new T.PointLight(0xffc36e,42,10,1.8)
   light.position.set(...pt);scene.add(light)
 }
 renderer.render(scene,camera)
}
window.__mojCapture.paths={route,lower}
