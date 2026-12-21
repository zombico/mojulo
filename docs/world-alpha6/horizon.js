role=1
const sky=new T.Mesh(new T.SphereGeometry(3500,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;
 float h(vec2 a){return fract(sin(dot(a,vec2(28.373,71.431)))*43758.54);}
 float noise(vec2 a){vec2 p=floor(a),t=fract(a);t=t*t*(3.-2.*t);return mix(mix(h(p),h(p+vec2(1.,0.)),t.x),mix(h(p+vec2(0.,1.)),h(p+1.),t.x),t.y);}
 void main(){vec3 a=normalize(d);float x=atan(a.x,-a.z),y=a.y;
 vec2 p=vec2(x,y-.22*x+.022*sin(x*9.));float n=.4*noise(p*vec2(21.,155.))+.3*noise(p*vec2(70.,550.))+.3*noise(p*vec2(150.,900.));
 float t=exp(-pow(abs(y-.206)*5.77,2.)-2.*(x+.12)*(x+.12));
 vec3 c=mix(vec3(.20,.30,.56),vec3(1.,.535,.44),t);
 c+=vec3(.21,.16,.06)*(smoothstep(.5,.72,n)*t+exp(-pow(abs(y-.225)*27.,2.)-pow(abs(x+.13)*5.,2.))*.84);
 gl_FragColor=vec4(c,1.);}`}))
scene.add(sky)
// Ridge profiles are angular observations, extruded as triangulated, folded mountain faces.
function ridge(keys,d,col,relief,snow){
 const step=snow?9:13
 let prior=[]
 for(let u=-2100;u<=3600;u+=step){
  let line=[]
  const edge=curve(keys,u)+rand(-2,2)+2*sin(u*.1)
  for(let j=0;j<=22;j++){
   const depth=d*(1-j*.028+rand(-.018,.018)+.036*sin(u*.055+j*.56))
   const px=u+rand(-5,5)+j*6*sin(u*.021)
   const v=edge+j*14+rand(-2,2)*j
   const point=[(px-768)*depth/1120,1.72+(584-v)*depth/1120,depth]
   line.push(point)
   if(j&&prior.length){
    const k=prior[j-1],a=prior[j],b=line[j-1]
    const slope=(k[1]-b[1])/d
    let c=mix(rgb(col),[111,119,158],min(.66,j*.038))
    if(snow&&v<300&&slope<-.001&&j<5&&rand()<.6&&u>1040)c=mix([125,133,180],[255,151,113],max(0,1-j*.29))
    else if(snow&&v<355&&j>2&&sin(u*.047+j*.7)+rand()>.99)c=[118,130,176]
    c=tone(c,rand(.97,1.03)+relief*min(.27,max(-.19,-slope*6)))
    tri(k,a,b,c);tri(a,b,point,tone(c,rand(.89,1.11)))
   }
  }
  prior=line
 }
}
ridge([[-2100,330],[0,205],[460,320],[640,338],[730,320],[834,287],[853,298],[881,282],[948,305],[1034,262],[1100,236],[1127,253],[1160,242],[1193,257],[1285,193],[1314,187],[1356,153],[1410,186],[1446,213],[1510,183],[1650,244],[3600,380]],1380,0x575887,1,true)
ridge([[-2100,340],[0,350],[650,336],[821,387],[940,328],[1010,310],[1090,349],[1250,256],[1330,298],[1470,242],[1600,190],[3600,440]],850,0x323d69,.7,false)
ridge([[-2100,390],[0,330],[654,395],[750,405],[870,454],[1080,495],[1160,471],[1260,413],[1330,381],[1536,312],[3600,470]],526,0x283659,.5,false)
function house(x,y,d,s,c,lit=true){
 const w=s*rand(.8,1.4),h=s*rand(.66,1.54),b=rand(.33,.62)*s
 box([x,y-h*.18,d],w,h*1.64,b*2,c)
 const top=y+.64*h,peak=top+w*.31
 for(const sign of [-1,1]){
  const a=[x+sign*w*.59,top,d-b*1.16],q=[x,peak,d-b*1.16]
  quad(a,q,add(q,[0,0,2.32*b]),add(a,[0,0,2.32*b]),sign===1?0x29314c:0x575172)
  tri([x,top,d-b],add(a,[0,0,b*.16]),[x,peak,d-b],c)
 }
 if(lit)for(let j=0;j<3;j++)for(let k=0;k<2;k++)if(rand()<.67){
  const p=[x+(j-1)*w*.27,y+k*h*.29,d-b-.018]
  const hue=rand()<.42?0xffaa5c:0xffdf94
  quad(p,add(p,[w*.087,0,0]),add(p,[w*.087,h*.165,0]),up(p,h*.165),tone(hue,rand(.7,1.2)))
 }
}
for(let bandId=0;bandId<4;bandId++){
 const d0=[377,274,182,113][bandId]
 const keys=[
 [[200,565],[786,534],[1030,500],[1210,443],[1510,381],[2400,600]],
 [[200,592],[896,614],[1090,552],[1350,563],[1600,472],[2400,650]],
 [[200,675],[841,623],[1020,601],[1195,730],[1328,579],[1428,528],[1536,553],[2400,639]],
 [[200,770],[950,776],[1200,900],[1320,684],[1450,669],[1590,604],[2400,744]]
 ][bandId]
 const base=u=>curve(keys,u)+sin(u*.031)*6+sin(u*.009)*10
 const atValley=(u,t,dy=0)=>{
  let d=d0*(1-t*.045)
  return [(u-768)*d/1120,1.72+(584-base(u)-t*13-dy)*d/1120,d]
 }
 for(let u=100;u<2300;u+=16)for(let j=0;j<12;j++){
  const col=tone([0x4d5881,0x39476e,0x323b56,0x262e49][bandId],rand(.96,1.03))
  const a=atValley(u,j),b=atValley(u+16,j),q=atValley(u,j+1),r=atValley(u+16,j+1)
  tri(a,b,q,col);tri(q,r,b,tone(col,rand(.98,1.02)))
  if(j<8&&rand()<.47&&u>710&&u<1850){
   const [x,y,d]=atValley(u+rand(0,16),j,-1.8)
   if(bandId===3&&u<1300)continue
   const s=rand(.41,1.19)*(bandId<2?1.95:1.71)
   house(x,y,d,s,tone([0x64617a,0x615970,0x71576a,0x695162][bandId],rand(.77,1.28)))
   if(rand()<.27)glow([x,y,d-s],0xff8639,s*4.1,.49)
  }
 }
}
house(107,4,182,10,0xb27458)
box([107,11,182],3.1,10,3.1,0xc78660)
cone([107,16,182],2.7,8.6,0x273149,4)
for(let i=0;i<4;i++){
 const x=61+i*4
 beam([x,-11,169],[x+4,-11,169],.61,0xbd8564)
 for(let j=0;j<12;j++){
  let q=t=>[x+t*4,-14+2.75*sin(t*PI),169]
  beam(q(j/12),q((j+1)/12),.47,0x9b766c)
 }
}
role=0
// Continuous bowl behind the closer ridgelines, with a forest floor below the station.
for(let ring=0;ring<3;ring++){
 const r=[1500,570,225][ring]
 const rim=t=>[r*sin(t),r*(.106-.077*ring+.04*sin(t*11)+.026*sin(t*27)+.015*sin(t*53)+.16*(1-cos(t))),r*cos(t)]
 for(let j=0;j<420;j++){
  const a=rim(j*PI/210),b=rim((j+1)*PI/210)
  quad(a,b,[b[0],-350,b[2]],[a[0],-350,a[2]],tone([0x545880,0x3c486e,0x293557][ring],rand(.96,1.04)))
 }
}
box([0,-56,0],900,4,900,0x253048)
for(let i=0;i<650;i++){
 let t=rand(0,2*PI),r=rand(74,210)
 if(cos(t)>.76)continue
 const y=-27+rand(-6,6)-cos(t)*15
 cone([r*sin(t),-80,r*cos(t)],23,y+80,0x283350,9)
 house(r*sin(t),y,r*cos(t),rand(1.6,4),0x655463)
}
for(let i=0;i<125;i++){
 let x=68+6*sin(i*.058),d=74+i*.79
 quad([x,-13,d],[x+4,-13,d],[x+4.5,-13,d+1],[x-.5,-13,d+1],tone(0x726d89,rand(.86,1.23)))
}
for(let i=0;i<14;i++){
 const a=61+i*1.21
 box([a,-10.53,169],.22,.41,.22,0xffc378)
 glow([a,-10.4,168.8],0xff9438,3,.55)
}
