@group(0) @binding(30) var<storage,read> surfaceD:array<f32>;
fn cellD(i:u32)->f32{return surfaceD[i+min(stateD[2],1u)];}
fn contactD(j:u32,st:vec2f)->f32{
 let w=u32(surfaceD[j+4u]);let h=u32(surfaceD[j+5u]);let base=u32(surfaceD[j+6u]);
 let xy=clamp(st,vec2f(0.),vec2f(1.))*vec2f(f32(w-1u),f32(h-1u));
 let a=min(vec2u(xy),vec2u(w-2u,h-2u));
 let f=xy-vec2f(a);let o=base+2u*(a.x+a.y*w);
 return mix(mix(cellD(o),cellD(o+2u),f.x),mix(cellD(o+2u*w),cellD(o+2u*w+2u),f.x),f.y);
}
fn gapD(d:f32,width:f32,px:f32)->f32{
 return (1.-smoothstep(max(0.,width-px*.48),width+px*.66,d))*min(1.,width*1.8/px);
}
fn noiseD(q:vec2f,s:f32)->f32{return fibreNoise(vec3f(q,s));}
struct FinishD{base:vec3f, relief:f32, rough:f32, occlusion:f32, metal:f32}
fn surfaceD10(j:u32,st:vec2f,P:vec3f,N:vec3f,px:f32,wet:f32)->FinishD{
 let kind=u32(surfaceD[j]);let dim=vec2f(surfaceD[j+1u],surfaceD[j+2u]);let seed=surfaceD[j+3u];
 let face=surfaceD[j+7u];let p=st*dim;
 let side=min(p,dim-p);let edge=min(side.x,side.y);
 let lod=1.-smoothstep(.009,.041,px);let fine=1.-smoothstep(.002,.013,px);
 let ambient=contactD(j,st);
 var shade=1.;var relief=0.;var rough=.78;var metal=0.;var base=vec3f(.42);
 let grit=mix(.5,noiseD(p*165.,seed*50.),fine);
 let chip=mix(.5,noiseD(p*41.,face*100.),lod);
 if(kind==1u||kind==2u||kind==6u){
  let boxed=kind==1u;
  let rail=select(.0,.073,boxed);
  let border=1.-smoothstep(rail-.002-px*.45,rail+.002+px*.45,edge);
  let frame=select(0.,border,boxed);
  let isPost=dim.y>dim.x;
  let faceUp=abs(N.z)>.85;
  let jointD=abs(edge-rail);
  let vertical=select(isPost,select(!faceUp,(side.x < side.y),frame>.5),boxed);
  var q=select(p,p.yx,vertical);
  let lengthD=select(dim,dim.yx,vertical);
  let count=max(1.,round(lengthD.y/select(.16,.128,boxed)));
  let width=lengthD.y/count;
  let board=floor(q.y/width);
  let baseRand=face*53.+board*9.4+seed*13.;
  var plank=fract(q.y/width);
  let ends=abs(plank-.5);
  let gap=(1.-frame)*gapD((.5-ends)*width,.0036,px);
  let seam=select(0.,gapD(jointD,.004,px),boxed);
  let pin=select(0.,gapD(length(side-vec2f(.033,.034)),.009,px),boxed);
  let knot=vec2f(lengthD.x*(.13+.74*noiseD(vec2f(board,3.),face*58.)),(board+.46)*width);
  let radius=length((q-knot)*vec2f(.7,1.4));
  let warp=noiseD(q*vec2f(3.1,8.),baseRand);
  let bend=exp(-radius*32.);
  let across=q.y+.012*warp+.002*sin(32.*q.x+seed*39.)+.031*bend;
  let rings=sin(456.*across+baseRand+3.*warp);
  let strand=mix(.5,noiseD(vec2f(q.x*7.,across*123.),baseRand),lod);
  let hair=mix(.5,noiseD(vec2f(q.x*20.,across*480.),baseRand),fine);
  let tone=noiseD(vec2f(board,2.),seed*34.);
  let veins=.86+.39*(strand-.5)+.38*(hair-.5)+.14*rings*fine+.26*(warp-.5)+.28*(tone-.5);
  let grain=mix(veins,.37+.14*sin(660.*radius),bend*lod);
  base=mix(vec3f(.25,.103,.041),vec3f(.60,.321,.126),.25+.57*seed+.18*tone);
  if(kind==2u){base*=vec3f(.65,.61,.58);}
  if(kind==6u){base=vec3f(.57,.29,.105);}
  base*=grain;
  // Two darker battens around a recessed field. Detail stays in face metres.
  let ridge=select(0.,gapD(abs(jointD-.006),.003,px),boxed);
  let scuff=smoothstep(.33,.76,chip+.2*(grit-.5))*gapD(edge,.016,px);
  base=mix(base,base*vec3f(.75,.79,.84)+vec3f(.019),frame);
  if(boxed&&seed<.36){base=mix(base,vec3f(.046,.153,.16)*(.6+.6*grain),frame*(1.-.82*scuff));}
  base+=vec3f(.17,.124,.07)*(scuff+.38*ridge);
  base=mix(base,vec3f(.055,.047,.034),pin);
  shade=1.-select(.64,.76,stateD[1]==0u||stateD[1]==6u)*gap-.55*seam-.19*gapD(edge,.005,px);
  relief=.004*frame-.0036*seam-.002*gap+.0015*pin+.0011*strand+.0006*hair-.003*gapD(edge,.009,px);
  rough=.76+.17*(hair-.5)-.37*pin;metal=pin;
  if(stateD[1]==0u||stateD[1]==6u){
   let lengthwise=noiseD(q*vec2f(12.,54.)+warp,baseRand);
   let pores=noiseD(vec2f(q.x*41.,across*288.),face*72.);
   let nick=clamp(.46*chip+.36*grit+.18*lengthwise,0.,1.);
   let loss=smoothstep(.43,.69,nick)*gapD(edge,.003+.017*nick,px);
   let checks=(1.-smoothstep(.05,.27,pores))*smoothstep(.33,.53,strand)*lod;
   let fault=smoothstep(.60,.83,lengthwise+.18*(chip-.5));
   base*=clamp(.94+.52*(strand-.5)+.43*(pores-.5)*lod+.31*(chip-.5)+.29*(lengthwise-.5)-.61*checks,.19,1.55);
   base*=mix(vec3f(1.04,.89,.79),vec3f(.45,.39,.35),max(frame*.86,fault*.68));
   base=mix(base,vec3f(.64,.367,.148),loss*.89);
   relief+=.0009*(pores-.5)*lod+.0014*(lengthwise-.5)-.0017*loss-.0011*checks;
   shade*=1.-.32*gapD(jointD,.012,px)*frame;
   let margin=.077-max(side.x,side.y)-.002*(chip-.5);
   let plate=select(0.,smoothstep(-px,px,margin),boxed);
   let lip=gapD(abs(margin),.0035,px)*plate;
   let bolt=length(side-vec2f(.036));
   let stud=gapD(bolt,.014,px)*plate;
   let glintEdge=lip+gapD(abs(bolt-.010),.0018,px)*plate;
   let rust=smoothstep(.50,.72,chip*.52+grit*.31+lengthwise*.17+.085*lip);
   let iron=mix(vec3f(.023,.027,.036)*(.46+grit),vec3f(.26,.075,.019),rust);
   base=mix(base,iron+vec3f(.34,.30,.24)*glintEdge+vec3f(.12,.089,.055)*stud,plate);
   metal=plate*(1.-.9*rust);
   rough=mix(.66+.24*chip,.27+.38*rust+.17*grit,plate);
   relief=mix(relief,.005+.0009*grit+.011*stud*(1.-smoothstep(.0,.015,bolt))-.002*lip,plate);
   shade*=1.-select(0.,.64*gapD(abs(margin+.001),.0045,px),boxed);
  }
 }else if(kind==3u||kind==4u||kind==5u){
  let floorD=kind==3u;let roofD=kind==5u;
  let wallP=select(P.xz,P.yz,abs(N.x)>.66);
  let coord=select(select(wallP,P.xy,abs(N.z)>.7),p,roofD);
  let unit=select(select(vec2f(.54,.245),vec2f(.83,.51),floorD),vec2f(.27,.39),roofD);
  let drift=noiseD(coord*2.6,7.);
  let rock=noiseD(coord*14.,11.);
  let dust=mix(.5,noiseD(coord*79.,4.),lod);
  var cell=(coord+vec2f(.004*(rock-.5),.003*(dust-.5)))/unit;
  cell.x+=.5*floor(cell.y);
  let block=noiseD(floor(cell),9.);
  let dst=(.5-abs(fract(cell)-.5))*unit;
  let joint=min(dst.x,dst.y);
  let mortar=gapD(joint,.008,px);
  let bevel=gapD(joint,.018+.008*(rock-.5),px);
  let flake=smoothstep(.54,.78,dust)*bevel;
  let stain=smoothstep(.29,.7,drift+.32*(rock-.5));
  base=mix(vec3f(.23,.205,.177),vec3f(.59,.478,.336),.24+.52*block+.13*rock);
  if(!floorD){base*=vec3f(1.06,.92,.76);}
  if(roofD){base=vec3f(.42,.134,.068)*(.52+.78*block);}
  base*=.94+.35*(rock-.5)+.25*(dust-.5)+.19*(grit-.5)-.17*stain;
  base=mix(base,vec3f(.126,.117,.101),mortar*.83);
  relief=.004*rock+.0017*dust+.006*block-.006*bevel-.003*mortar-.003*flake;
  shade=(1.-.36*mortar-.17*bevel-.21*flake);
  rough=.83+.09*(dust-.5);
  if(stateD[1]==0u||stateD[1]==6u){
   let pit=noiseD(coord*113.,31.);
   let flint=noiseD(coord*57.+dust*.73,22.);
   let cracks=smoothstep(.58,.87,flint+.28*(grit-.5));
   let damage=gapD(joint,.006+.034*flint,px);
   let salt=clamp(.5+.72*(pit-.5)+.87*(flint-.5)+.43*(dust-.5),.0,1.);
   base*=vec3f(.88,.79,.72)*((.70+.39*salt-.24*cracks)+.42*(drift-.5));
   base=mix(base,base*vec3f(.41,.55,.66),select(.0,.93,floorD));
   let patina=(1.-smoothstep(.0,.38,P.z-3.412+.16*(rock-.5)))*(1.-abs(N.z));
   base*=mix(vec3f(1.),vec3f(.26,.30,.17),patina);
   relief+=.0018*(flint-.5)+.00085*(pit-.5)*lod-.0012*cracks-.003*damage;
   shade*=1.-.29*damage;
  }
 }else{
  base=mix(vec3f(.65,.071,.014),vec3f(.93,.416,.04),seed);
  rough=.44;
 }
 let glaze=wet*(.87+.13*chip);
 base*=mix(vec3f(1.),vec3f(.41,.48,.55),glaze);
 base*=shade*mix(vec3f(.54,.405,.31),vec3f(1.),smoothstep(.16,.9,ambient));
 return FinishD(max(base,vec3f(.003)),relief*(1.-.48*glaze),mix(rough,.19,glaze),ambient,metal);
}
