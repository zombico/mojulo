// Lower a basic jumping course onto separate islands. Only platformField makes footing.
// The same endpoints feed collision, artwork, goal range and the pilot's opening pose.
import { courseRule } from './course-edits.js';
import { platformField } from '../worlds/platform-field.js';
import { playerWorld } from '../playscape/player.js';
import { getKit } from '../game/kits.js';
import { coursePlan, courseLaws } from './course.js';
import { reachOf } from './feel/reach.js';

function ring([x,y,z], w, d, height, n = 4) {
  return Array.from({length:n}, (_, i) => {
    const a = (i + 0.5) * 2 * Math.PI / n;
    return [x + w * Math.cos(a), y + d * Math.sin(a), z + height];
  });
}

function band(faces, top, bottom, colors) {
  top.forEach((p, i) => {
    const j = (i + 1) % top.length;
    faces.push({ corners:[p,bottom[i],bottom[j],top[j]], fill:colors[i % colors.length], doubleSided:true });
  });
}

function dress(field, light, course = true) {
  const faces = [...field.faces];
  for (const floor of field.faces) {
    const [a,,b] = floor.corners;
    const center = [(a[0]+b[0])/2, (a[1]+b[1])/2, a[2]];
    const inset = (scale, drop) => floor.corners.map(p => [center[0]+scale*(p[0]-center[0]), center[1]+scale*(p[1]-center[1]), p[2]-drop]);
    const rim = inset(1,0.18), rock = inset(.83,.86);
    band(faces, floor.corners, rim, ['#f4bb65','#ce8546']);
    band(faces, rim, rock, ['#925464','#6d4664','#bf7763']);
    band(faces, rock, inset(.17,2.5), ['#513858','#704560','#96596e']);
    // Mark the takeoff zone on the visible surface, leaving the real edge intact.
    if (course && floor !== field.faces.at(-1)) {
      const stripe = (x,y) => [center[0]+x,b[1]-y,b[2]+.012];
      for (const side of [-1,1]) {
        faces.push({corners:[stripe(0,.88),stripe(side*.62,1.18),stripe(side*.62,.95),stripe(0,.65)],fill:'#fff1b0',doubleSided:true});
        faces.push({corners:[stripe(side*.87,.04),stripe(side*1.96,.04),stripe(side*1.96,.13),stripe(side*.87,.13)],fill:'#ffdf89',doubleSided:true});
      }
    }
  }
  if (!course) return faces;
  // Distant silhouettes give depth cues from a follow camera. All lie outside jumping range.
  for (let i=0; i<12; i++) {
    const side = i%2 ? -1 : 1, size = 1.6+(i*7%5)*.52;
    const at = [side*(12+i*3%7), i*5-3, -5+(i*11%9)];
    const tier = (r,h) => ring(at,r*size,r*size,h*size,7);
    const top = tier(1,0);
    faces.push({corners:top,fill:'#b7a885',doubleSided:true});
    band(faces,top,tier(.82,-.39),['#c18c81','#db9782']);
    band(faces,tier(.82,-.39),tier(.05,-1.65),['#955f79','#815877','#a9717d']);
    for (const x of [-.36,.15,.5]) {
      const foot = [at[0]+size*x,at[1],at[2]];
      band(faces,ring(foot,.01,.01,size*(.9-x)),ring(foot,.23*size,.23*size,0),['#65577b','#846687','#a67785']);
    }
  }
  if (light) {
    const loop = (r,h) => ring(field.exit,r,r,h,12);
    band(faces,loop(.55,.15),loop(.7,0),['#693c4a','#482943']);
    band(faces,loop(.12,1.35),loop(.22,.15),['#573345','#9a4c38']);
    band(faces,loop(.4,1.5),loop(.16,1.24),['#ed8d34']);
    band(faces,loop(.34,2.24),loop(.4,1.5),['#fffbd4','#fff197']);
    band(faces,loop(.01,2.53),loop(.39,2.24),['#ffbc49']);
  }
  return faces;
}

export function islandOrder(stage, {ref,heroRef,pilot,title}) {
  const {sky='day',marker='flag',length=34} = stage.gaps;
  const light = marker === 'light';
  const P = playerWorld({heroRef,pilot,level:{faces:[],colliders:[]},title: title ?? stage.label});
  const hero = P.entities[0], reach = reachOf(null,hero.rule);
  const plan = coursePlan(reach,{...stage.course,length,lift:0,end:0});
  const laws = courseLaws(plan,reach);
  if (!plan.gaps.length || plan.gaps.some(g => g.w <= 0) || laws.some(l => !l.holds))
    throw new Error('Island course needs separate, reachable landings. Use a basic course.');
  const islands = plan.floors.map(({s0,s1,z},i)=>({
    at:[0,(s0+s1)/2,z],size:[i%2 ? 4.4 : 5.2,s1-s0],tint:i%2 ? '#8bb89a' : '#a4c793',
  }));
  const field = platformField({islands,spawn:[0,1,0],exit:islands.at(-1).at});
  hero.rule = courseRule(hero.rule,stage.moves,stage.gaps.tune);
  const {airJumps,vayo,glideFall}=hero.rule;
  P.events.hud[0].text = [
    'W / S  run · A / D  turn', stage.gaps.platforms?.length && 'Q / E  strafe',
    'Hold Space before each edge', (airJumps>0 || vayo?.jump) && 'Space again in air',
    glideFall>0 && 'Hold to glide', (vayo?.dash || vayo?.airDash) && 'V  dash', 'Reach the '+marker,
  ].filter(Boolean).join(' · ');
  hero.transform.pos = field.spawn;
  const game = getKit('platformer').levelChannel({ref,exit:field.exit,exitRadius:.8});
  Object.assign(game.mechanics[0],{planar:false,marker:!light});
  const sunset = sky === 'sunset';
  const atmosphere = sunset
    ? {zenith:[91,47,138],horizon:[255,152,97],sun:{dir:[-.31,1,.043],size:4.2,glow:1.5},day:.45}
    : {zenith:[68,135,204],horizon:[206,237,255],day:1};
  const manifest = {...P,faces:dress(field,light),colliders:field.colliders,game,
    camera:{...P.camera,dist:6.2,height:3.65,lookH:.7,lead:3.1},
    sky:atmosphere, bg:sunset?'#fb9369':'#c0ddfa',
    ...(light?{sfx:[{verb:'aura',at:field.exit,color:[1,.78,.18],params:{base:.95,pulse:.55,r:2.1,cz:1.92}}]}:{}),
  };
  if (stage.gaps.platforms?.length) {
    const added = platformField({islands:stage.gaps.platforms});
    manifest.faces.push(...dress(added,false,false));
    manifest.colliders.push(...added.colliders);
  }
  return {tool:'create_sketch',args:{title:manifest.title,manifest},
    laws:laws.map(l=>({concern:'course',law:l.id,holds:l.holds,says:l.says}))};
}
