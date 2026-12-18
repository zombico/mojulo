import {profile} from './growth.js';
import {experiment,duration} from './air.js';
import {mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {foliageState} from '../../../lib/graph/vegetation/foliage-state.js';

export const trail=y=>1.9*Math.sin(y*.21);
export const home=()=>({x:-1.7,y:-5,yaw:.23,pitch:.186});
// A broken line of high canopy trees frames a younger understory.
const pattern=[[2,1,0,2],[1,0,2,1],[2,1,0,3],[0,2,1,1],[3,0,2,1],[1,2,1,0]];
export function grove(saved){
  const rand=mulberry32(728),trees=[];
  if(saved && (saved.version!==3||saved.trees?.length!==48))throw Error('Incompatible grove');
  for(let row=0;row<12;row++)for(const lane of [-2,-1,1,2]){
    const id=trees.length,y=row*5.9-12+(lane<0?0:2.5)+rand()*1.6;
    const x=trail(y)+Math.sign(lane)*((Math.abs(lane)-1)*8+3.7+2.1*rand());
    const a=rand()*6.28,hue=rand()*.19-.1;
    const stage=pattern[row%pattern.length][id%4],model=profile(stage);
    const damage=foliageState({tree:'grove:v3:'+id,keys:model.keys,width:14},saved?.trees[id]);
    const cs=Math.cos(a),sn=Math.sin(a);
    const sprays=model.sprays.map(([u,v,z,b,c,l,t],i)=>[
      x+u*cs-v*sn,y+v*cs+u*sn,z,a+b,c,l,t+hue,damage.mask(model.keys[i])]);
    trees.push({id,x,y,stage,model,sprays,damage,root:[x,y,0,a,1,0,0,0]});
  }
  const litter=saved?.litter?.map(p=>p.slice())??[];
  let event=null;
  function cast(player,mode,spin=1){
    if(event)return false;
    const {x,y}=player,refs=[],points=[],masks=[];
    for(const tree of trees){
      if(Math.hypot(tree.x-x,tree.y-y)>10+tree.model.radius)continue;
      tree.sprays.forEach((v,i)=>{
        const dx=v[0]-x,dy=v[1]-y;
        if(dx*dx+dy*dy>81||v[2]>11)return;
        refs.push({tree,i,az:v[3],inc:v[4]});
        points.push([dx,dy,...v.slice(2,7),tree.model.sprays[i][7]]);
        masks.push(v[7]);
      });
    }
    if(!refs.length)return false;
    // Solve in player-local coordinates. The immutable spray key owns the
    // fracture threshold even if the set of affected trees changes.
    const seeds=refs.map(({tree,i})=>1+tree.id*65536+i);
    const run=experiment(points,mode,spin,masks,seeds);
    event={run,refs,x,y,t:0,cursor:0,mode};
    return true;
  }
  function step(dt){
    if(!event)return [];
    event.t=Math.min(duration,event.t+dt);
    const {run,refs,x,y,t}=event;
    const {attached,loose}=run.sample(t);
    for(let k=0;k<refs.length;k++){
      const {tree,i}=refs[k],p=tree.sprays[i];
      p[3]=attached[k][3];p[4]=attached[k][4];
    }
    while(event.cursor<loose.length){
      const d=run.drops[event.cursor++],{tree,i}=refs[d.i];
      if(!tree.damage.detach(tree.model.keys[i],d.j))throw Error('Duplicate leaf');
      tree.sprays[i][7]=tree.damage.mask(tree.model.keys[i]);

    }
    for(const p of loose){p[0]+=x;p[1]+=y;p[2]+=.024;}
    if(t<duration)return loose;
    litter.push(...loose);
    event=null;
    return [];
  }
  function save(){
    if(event)throw Error('Wait for the event to settle');
    return {version:3,trees:trees.map(t=>t.damage.snapshot()),litter:litter.map(p=>p.slice())};
  }
  return {trees,litter,cast,step,save,get event(){return event;}};
}

export function visible(tree,player,aspect){
  const dx=tree.x-player.x,dy=tree.y-player.y;
  const forward=dx*Math.sin(player.yaw)+dy*Math.cos(player.yaw);
  const right=dx*Math.cos(player.yaw)-dy*Math.sin(player.yaw);
  const depth=forward*Math.cos(player.pitch)+(tree.model.height*.5-1.65)*Math.sin(player.pitch);
  const radius=Math.hypot(tree.model.radius+1.6,tree.model.height*.5);
  const w=aspect/1.5;
  return depth+radius>0 && depth-radius<54 && Math.abs(right)<depth*w+radius*Math.hypot(1,w);
}
export const defaultRadius=9,transition=2;
export function detailed(p,player,mode,radius=defaultRadius){
  if(mode!=='auto')return mode==='leaves';
  return (p[0]-player.x)**2+(p[1]-player.y)**2+(p[2]-1.65)**2 < (radius+transition)**2;
}

// Test a sphere enclosing the entire swaying spray, in camera coordinates.
// Use the same projection and eye height as the woodland vertex shader.
export function sprayFrustum(player,aspect){
  const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
  const sp=Math.sin(player.pitch),cp=Math.cos(player.pitch);
  const w=aspect/1.5,h=1/1.5,px=Math.hypot(1,w),py=Math.hypot(1,h);
  return p=>{
    const x=p[0]-player.x,y=p[1]-player.y,z=p[2]-1.65;
    const along=y*c+x*s,depth=along*cp+z*sp,r=p[5]*1.14+.025;
    return depth+r>0 && depth<46 && Math.abs(x*c-y*s)<=w*depth+r*px &&
      Math.abs(z*cp-along*sp)<=h*depth+r*py;
  };
}

export function submitCrown(t,player,mode,leaves,cards,inView,radius=defaultRadius){
  for(const p of t.sprays){
    if(!inView(p))continue;
    (detailed(p,player,mode,radius)?leaves:cards).add(p);
  }
}
