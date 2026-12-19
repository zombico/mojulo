import {depiction} from './depiction.js';
import {pigmentWGSL} from './depiction-wgsl.js';

// 02H · Viewer-only choices. Modes occupy unused lanes steps[34].y and inspection.y.
// No new buffers, camera changes or solver commands are needed to switch.
export const drawings=[
  {id:'clay',label:'Clay',treatment:'sculpt',form:'shared',surface:'plaster and impressed tracks',
    material_response:'matte, cool slip for water',illumination:'neutral key and lamp values',
    visibility:'sun and local shadows, no mirror',medium:'neutral distance wash',capture:'warm monochrome'},
  {id:'challenger',label:'Challenger',treatment:'continuous',form:'shared',surface:'aggregate and painted metal',
    material_response:'authored PBR and liquid look',illumination:'authored sun, sky and lamps',
    visibility:'standard shadows and mirror',medium:'authored haze',capture:'standard room response'},
  {id:'painterly',label:'Painterly',treatment:'pigment',form:'shared',surface:'directional pigment in world space',
    material_response:'broken highlights, broad reflections',illumination:'warm light and cool fill',
    visibility:'standard shadows and softened mirror',medium:'blue distance wash',capture:'edge-aware pigment, grouped values and grain'}
].map(plan=>{
  // All roles use the same treatment in this comparison. Keep the existing
  // role resolver as the authority for the weights and lower only pure modes.
  const weights=depiction(plan.treatment);
  const [cel,pigment,sculpt]=weights.room;
  if(cel||pigment+sculpt>1)throw Error('Unsupported treatment');
  return {...plan,weights,mode:sculpt===1?1:pigment===1?2:0};
});

function depictionUI(plans,initial,select,hud){
  const bar=document.createElement('section');
  bar.id='depiction';
  const style=document.createElement('style');
  style.textContent=`
    #depiction{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);width:max-content;max-width:96vw;text-align:center;z-index:4;color:#e6edf2;background:#0b1722ee;box-shadow:0 3px 24px #0004;border:1px solid #ffffff1c;border-radius:14px;padding:8px;font:600 13px system-ui}
    #depiction button{border:0;background:#213449;margin:2px;color:#f1f5f7;font:inherit;padding:9px 14px;border-radius:7px}
    #depiction button[aria-pressed=true]{background:#ffbd69;color:#13212d}
    #depiction button:hover{outline:1px solid #ffbd69}
    #depiction output{display:block;font:12px monospace;color:#9fdfdc;padding:5px 2px 1px}
    #tray{bottom:112px;z-index:4}#tray[hidden]{display:none!important}
    #bar{overflow:auto!important;white-space:nowrap;box-sizing:border-box;max-width:96vw!important}
    @media(max-width:960px){#bar{padding:4px!important;font-size:10px!important}#bar button{font-size:10px!important;padding:5px!important;margin:1px!important}}
    @media(max-width:600px){#depiction button{font-size:11px;padding:7px 6px}#depiction output{font-size:10px}}
  `;
  document.head.append(style);
  const buttons=plans.map((plan,i)=>{
    const b=document.createElement('button');
    b.textContent=plan.label;b.title=(i+1)+' · '+plan.capture;
    b.onclick=()=>{set(plan);b.blur();};bar.append(b);return b;
  });
  const status=document.createElement('output');
  const tray=document.getElementById('tray');
  tray.hidden=true;
  const show=document.createElement('button');
  show.textContent='World ▴';
  show.onclick=()=>{tray.hidden=!tray.hidden;show.textContent=tray.hidden?'World ▴':'World ▾';show.blur();};
  bar.append(show,status);
  if(hud)document.body.append(bar);
  function set(plan){
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(plans[i]===plan));
    select(plan);
  }
  addEventListener('keydown',e=>{
    if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['1','2','3'].includes(e.key))set(plans[+e.key-1]);
  });
  set(plans.find(p=>p.id===initial)??plans[1]);
  return (tick,report,count,paused)=>{
    const label=(paused?'Held':'Live')+' · tick '+tick+' · '+(report.downstream*1000).toFixed(1)+' L across · '+count+' prints';
    if(status.textContent!==label)status.textContent=label;
  };
}

export function withDepiction(viewer,roleStudy){
  function patch(key,value){
    if(!viewer.includes(key))throw Error('Missing depiction hook '+key);
    viewer=viewer.replace(key,()=>value);
  }
  function before(key,value){patch(key,value+'\n'+key);}
  function after(key,value){patch(key,key+'\n'+value);}
  patch('if(delayed)await',`if(delayed&&!QS.has('headless')){
    participantClock.restart({sea:true});
    participantClock.advance(300,i=>({y:i>=150?1:0}));
    stats.attachedAt=participantClock.tick;
  }else if(delayed)await`);
  patch("label.textContent=delayed?'02F  /  WEBGPU':'02E  /  RUPA'",roleStudy?"label.textContent='02I  /  WORLD'":"label.textContent='02H  /  WORLD'");
  // Forward the rest position alongside the displaced surface. No extra mesh bytes.
  patch('@location(5) @interpolate(flat) fd: vec2f };',
    '@location(5) @interpolate(flat) fd: vec2f, @location(6) restMark: vec3f };');
  after('o.world = I.p.xyz + turn(I.q, p * I.s.xyz * nr);','  o.restMark=p*I.s.xyz;');
  before('@fragment fn meshF(',pigmentWGSL);
  after('streamDepth();meter.update();','describeFrame(stats.worldTick,stats.apron,walkers.marks.length,meter.paused);');
  if(roleStudy)return roleStudy(viewer);
  before('const finishOf = m => {',`
const rigRows=new Set(SC.participants.flatMap(p=>p.rows.concat(p.proxyRows)));
const rigSurfaces=new Set(SC.draws.filter(d=>rigRows.has(d.first)).map(d=>SC.materials[SC.meshes[d.mesh].material]));`);
  after("if(m.surface?.finish==='tray')return -3;","  if(rigSurfaces.has(m))return -4;");
  before('const advanceParticipants=',`
let depictionMode=0;
const drawPlans=${JSON.stringify(drawings)};
const describeFrame=(${depictionUI})(drawPlans,QS.get('plan'),plan=>{
  depictionMode=plan.mode;
  stats.depiction={...plan,fx:FX,post:FX?'active':'disabled',localLights:pointCount};
  if(FX)device.queue.writeBuffer(inspectB,4,new Float32Array([depictionMode]));
},QS.get('hud')!=='0');`);
  after('traces[136]=at[2];','  traces[137]=depictionMode;');
  patch('stats.reflect = reflect && eye[2] > floorZ;', 'stats.reflect = depictionMode!==1 && reflect && eye[2] > floorZ;');
  // Preserve the actual mark mask independently of the underlying pigmentation.
  after('let G = n;', '  let drawing=steps[34].y; var imprint=1.;');
  const ink=viewer.match(/a\*=1\.-\.86\*[^;]+;/)?.[0];
  if(!ink)throw Error('Missing wet mark');
  after(ink,'      '+ink.replace('a*=','imprint*='));
  before('if (mat.f.y > 0.5 || mat.f.w > 0.5)',clay);
  before('let metal = clamp(mr.y * mat.factors.x',pigment);
  before('return vec4f(shown(hazed(u, litColour, v.world))',wash);
  before('@fragment fn last(o: O)',brush);
  before('if (inspection.x > 0.5)',`
  if(inspection.y==1.){
    let luma=dot(c,vec3f(.2126,.7152,.0722));
    let edge=clamp(c-four(o.uv,1.25),vec3f(-.12),vec3f(.12));
    let soft=mix(vec3f(luma),c,.68)+.38*edge;
    return vec4f(pow(max(soft,vec3f(0.))/(.83+.54*max(luma,0.)),vec3f(.45455)),1.);
  }
  if(inspection.y==2.){return vec4f(paintFrame(o.uv,c),1.);}`);
  return viewer;
}

const clay=/* wgsl */`
  if(drawing==1.){
    let face=select(G,n,wetFloor);
    let eye=normalize(u.eye.xyz-v.world);
    let lamp=dot(meshLamps(v.world,face),vec3f(.2126,.7152,.0722));
    let key=max(0.,dot(face,u.sun.xyz))*lit(v.world,G);
    let sky=.115+.076*face.z+.07*face.y;
    let light=sky+.48*key+.14*lamp/(1.+.66*lamp);
    let rim=pow(1.-clamp(dot(eye,face),0.,1.),3.);
    let solid=select(vec3f(.83,.725,.59),vec3f(.29,.226,.18),mat.finish.x == -4.);
    let plaster=select(solid,vec3f(.21,.35,.45),wetFloor);
    let chalk=plaster*light*imprint+.084*rim;
    let mist=smoothstep(7.,32.,distance(v.world,u.eye.xyz));
    return vec4f(shown(mix(chalk,vec3f(.52,.56,.59),mist*.29)).rgb,mat.t.x*tx.a*va);
  }`;

// Cross the dominant plane at an angle. Paint adheres to the surface as the camera moves.
const pigment=/* wgsl */`
  if(drawing==2.){
    let p=v.restMark;
    let plane=select(vec2f(dot(p.xy,vec2f(.86,.76)),p.z),p.xy,abs(G.z)>.7);
    let drag=vec2f(plane.x-.41*plane.y,plane.y+.41*plane.x);
    let daub=fibreNoise(vec3f(drag*vec2f(4.,13.),p.z*1.7));
    let bristle=fibreNoise(vec3f(drag*vec2f(9.,64.),p.z*3.));
    let tooth=(bristle-.5)*(1.-smoothstep(.012,.055,footprint));
    let tint=(daub-.5)*.42+tooth*.36;
    a=max(vec3f(.001),a*(1.+tint)+vec3f(.014,.01,.004)*tint);
    rough=clamp(rough*.74+.19+tint*.28,.12,.94);
    n=normalize(n+vec3f(.065,-.042,.01)*tint);
  }`;
const wash=/* wgsl */`
    if(drawing==2.){
      let strength=dot(diffuse,vec3f(.2126,.7152,.0722));
      let key=smoothstep(.18,1.05,strength);
      let hue=mix(vec3f(.54,1.04,1.5),vec3f(1.55,1.07,.65),key);
      let fog=smoothstep(5.,31.,distance(u.eye.xyz,v.world));
      let base=mix(litColour,paintD(litColour,v.restMark*.52,G,footprint*.52),.43);
      litColour=mix(base*hue,vec3f(.11,.255,.385),.48*fog);
    }`;

// Minimum-variance sectors soften paint inside masses while retaining silhouette edges.
const brush=/* wgsl */`
fn paintFrame(uv:vec2f,hdr:vec3f)->vec3f{
  let px=1./vec2f(textureDimensions(t));
  let scale=clamp(f32(textureDimensions(t).y)/640.,.85,2.2);
  let luma=vec3f(.2126,.7152,.0722);
  var colour=vec3f(0.);
  var total=0.;
  for(var i=0;i<4;i++){
    let signXY=vec2f(select(-1.,1.,(i&1)!=0),select(-1.,1.,i>1));
    var mean=vec3f(0.);
    var square=0.;
    for(var y=0;y<3;y++){
      for(var x=0;x<3;x++){
        let d=vec2f(f32(x),f32(y))*signXY;
        let offset=vec2f(d.x*1.26+.35*d.y,d.y-.35*d.x);
        let sampleRGB=textureSampleLevel(t,s,uv+offset*px*scale,0.).rgb;
        let v=sqrt(max(vec3f(0.),min(vec3f(2.5),sampleRGB)));
        mean+=v;
        let value=dot(v,luma);
        square+=value*value;
      }
    }
    mean/=9.;
    let light=dot(mean,luma);
    let variance=max(0.,square/9.-light*light);
    let vote=1./(1.+1100.*variance);
    colour+=mean*vote*vote;total+=vote*vote;
  }
  let stroke=colour/max(total,.0000001);
  let c=mix(sqrt(max(hdr,vec3f(0.))),stroke,.8);
  let value=dot(c,luma);
  let coord=vec2u(uv/px);
  var hashPaper=coord.x*15731u+coord.y*789221u;
  hashPaper=(hashPaper^(hashPaper>>13u))*1274126177u;
  let paper=f32(hashPaper>>16u)/65535.-.5;
  let v=clamp(value*1.19-.065,0.,1.3);
  let band=v*10.+.105*paper;
  let grouped=(floor(band)+smoothstep(.25,.75,fract(band)))*.1;
  let pigmentColour=mix(vec3f(value),c,1.32)*grouped/max(value,.025);
  let shade=vec3f(.022,.063,.135);
  let glaze=mix(shade,vec3f(.99,.77,.45),smoothstep(.23,.85,value));
  let result=mix(pigmentColour,glaze,.18)+vec3f(.022,.026,.04)+.023*paper;
  return clamp(result,vec3f(0.),vec3f(1.,.972,.89));
}`;
