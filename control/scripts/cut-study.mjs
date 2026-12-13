// Causeway comparison. Both sides sample identical poses, contacts and times.
import {slashSurface,slashGeometry,bladeTrailSource,mountCuts} from '../lib/graph/scene/channels/controllable/slash-light.js';
import {SLASH_LOOK,SABER_TRAIL,blastLook,BLAST_LOOK} from '../lib/graph/gameworld/feel/round-look.js';
import {previousCutSource} from './previous-cut.mjs';
export const cutStudy=`
const __SLASH=${JSON.stringify(SLASH_LOOK)},__TRAIL=${JSON.stringify(SABER_TRAIL)};
const __SLASH_B=${JSON.stringify(BLAST_LOOK)},__slashRamp=${blastLook.toString()},__world=world;
const surface=${slashSurface.toString()},arcGeometry=${slashGeometry.toString()};
const cuts=(${mountCuts.toString()})(T,scene,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
${previousCutSource}
const __slashMat=(ramp,trail)=>surface(T,ramp,__SLASH.core,trail);
${bladeTrailSource}
const cutColor=0x38daff,ramp=__slashRamp(cutColor,'impact',__SLASH_B);
const trail=__trailMake({rule:{strikeFx:{color:cutColor}}});
const trailMats=[previousCut(ramp,true),trail.m.material];
const steelRamp=__slashRamp(0xff912a,'impact',__SLASH_B);
const arcMats=[previousCut(steelRamp,false),__slashMat(steelRamp,false)];
const arc=new T.Mesh(arcGeometry(T,__SLASH.arcs.neutral,1.55,1.55*__SLASH.width,__SLASH.crescent),arcMats[1]);
arc.rotation.x=Math.PI/2;arc.renderOrder=6;scene.add(arc);
const edge=group(scene,0,0,0);
const shine=lit(0xf1fbff),blade=link(edge,shine,[0,0,0],[1.32,0,0],.035,.013);
const glowMat=new T.MeshBasicMaterial({color:cutColor,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending});
link(edge,glowMat,[0,0,0],[1.32,0,0],.071,.033);
function cutFrame(mode,t,enhanced,reduced){
  const active=mode>=17,steel=mode===17;
  hero.base.position.x=active?.17:-2.5;hero.torso.rotation.z=0;
  world.clashes=[];arc.visible=trail.m.visible=edge.visible=false;
  if(!active){cuts.draw(world);return}
  world.moments=[];
  const rise=mode===18,sw=rise?'left':'neutral';
  const [start,end]=__SLASH.arcs[sw],duration=.39;
  const phase=s=>Math.min(1,Math.max(0,(s-.42)/duration));
  const angle=s=>(start+phase(s)*(end-start))*Math.PI/180;
  const impact=.42+duration*(start/(start-end)),dt=t-impact;
  const fade=1-Math.min(1,Math.max(0,(t-.81)/__SLASH.life));
  const u=phase(t),f=Math.sin(u*Math.PI);
  hero.torso.rotation.y=.26*f-.11*Math.sin(2*Math.PI*u);
  hero.torso.rotation.z=.43*f;
  foe.torso.rotation.y=reduced?0:-.21*Math.sin(Math.PI*Math.min(1,Math.max(0,dt/.31)));
  hero.torso.updateWorldMatrix(true,true);
  const hand=hero.torso.localToWorld(V(.74,-.145,.35));
  const handAt=s=>{
    const p=phase(s),k=Math.sin(Math.PI*p);
    const rot=new T.Euler(0,.26*k-.11*Math.sin(2*Math.PI*p),.43*k);
    const local=V(.74,-.145,.35).applyEuler(rot).add(hero.torso.position);
    return hero.torso.parent.localToWorld(local);
  };
  if(steel){
    arc.visible=u>0&&fade>0;
    arc.position.set(.83,-.33,1.31);
    arc.material=arcMats[+enhanced];
    arc.material.uniforms.uHead.value=u;arc.material.uniforms.uFade.value=fade;
  }else{
    trail.m.visible=true;trail.m.material=trailMats[+enhanced];
    trail.pts.length=0;trail.life=.2;
    for(let j=0;j<=24;j++){
      const s=.42+j*duration/24;
      if(s<=t){
        const h=handAt(s),tip=V(1.32*Math.cos(angle(s)),0,1.32*Math.sin(angle(s))).add(h);
        __trailKeep(trail,h,tip,s);
      }
    }
    __trailDraw(trail);
  }
  edge.visible=t>=.42&&t<=.81;
  edge.position.copy(hand);edge.rotation.y=-angle(t);
  glowMat.color.setHex(steel?0xff912a:cutColor);
  if(dt>=0)world.clashes=[{seq:1,t:impact,dir:[-1,0],pos:[2.12,-.34,1.33],
    matter:target.matter,target:'warden',fxColor:steel?0xff912a:cutColor,fxScale:1,closing:9,
    cut:enhanced?{swing:sw,size:1.03,offset:[-.22,-.34,1.33]}:null}];
  cuts.draw(world);
}
`;
