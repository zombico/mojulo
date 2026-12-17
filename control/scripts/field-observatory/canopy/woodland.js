import {mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {trail} from './grove.js';
import {foliageVertex,leafShader} from './shader.js';

export const shaders={body:foliageVertex+`
if(pos.w<.5 && pos.w>-.5){
  float a=base.w;
  p=base.xyz+attr.x*vec3(pos.x*cos(a)-pos.y*sin(a),pos.y*cos(a)+pos.x*sin(a),pos.z);
}
if(pos.w>.5 && pos.w<3.5){
  float glow=.5+.5*sin(base.x*1.3+base.y*.36+base.z);
  color=mix(vec3(.044,.147,.123),vec3(.79,.84,.28),clamp((.057*min(p.z,8.0)+.006*max(0.0,p.z-8.0)+.28*glow+attr.z+.18*pos.y-.125),.02,1.0));
  p.x+=.019*pos.y*sin(cam.x*1.55+base.x+base.y*.5);
}
if(pos.w< -1.5){p.x+=.044*mat.w*sin(cam.x*2.2+base.x+base.y);}
float cs=cos(controls.x);
float sn=sin(controls.x);
vec3 delta=p-eye.xyz;
float horiz=delta.x*cs-delta.y*sn;
float along=delta.y*cs+delta.x*sn;
float depth=along*cos(eye.w)+delta.z*sin(eye.w);
float vert=delta.z*cos(eye.w)-along*sin(eye.w);
if(pos.w>.5 && pos.w<3.5){
  // Shrink into the atmospheric haze before the far-plane CPU cutoff.
  vec3 root=base.xyz-eye.xyz;
  float ahead=root.y*cs+root.x*sn;
  float dist=ahead*cos(eye.w)+root.z*sin(eye.w);
  float mist=smoothstep(34.0,46.0,dist);
  horiz=mix(horiz,root.x*cs-root.y*sn,mist);
  vert=mix(vert,root.z*cos(eye.w)-ahead*sin(eye.w),mist);
  depth=mix(depth,dist,mist);
}
float fog=1.0-exp(-.00128*max(0.0,depth-2.0)*max(0.0,depth-2.0));
vec3 haze=mix(vec3(.96,.905,.707),vec3(.66,.82,.81),smoothstep(.0,.48,vert/max(.01,depth)));
color=mix(color,haze,fog);
vec4 clip=vec4(horiz*cam.y,vert*cam.z,depth*1.001-.078,depth);
`,blade:leafShader(false)+`else if(uv.w>-.5){
  float stripe=world.x*31.0+world.y*26.0+2.0*sin(world.z*2.0+world.y*7.0)+3.0*sin(world.x*11.0-world.y*7.0);
  float grain=1.0-smoothstep(2.0,13.0,distance(world,eye.xyz));
  result=c*(1.0+grain*(.043*sin(stripe)+.027*sin(stripe*2.13)));
}`};
export function meadow(trees){
  const rnd=mulberry32(452),ground=[],grass=[];
  function light(x,y){
    let d=1;
    for(const t of trees){
      const q=(x-t.x)**2+(y-t.y)**2;
      if(q<40)d=Math.min(d,.41+.59*Math.min(1,q/22),.19+q*.27);
    }
    const noise=Math.sin(x*4+y*2.5)+Math.sin(y*5-x*3)+Math.cos(x*2-y);
    return Math.max(.2,Math.min(1.14,d+.098*noise+.13*rnd()));
  }
  function point(x,y){
    const path=Math.abs(x-trail(y)),sun=light(x,y);
    const f=Math.min(1,Math.max(0,(path-.83)*1.9+rnd()*.52));
    return [x,y,0,-1,(.82-.38*f)*sun,(.657-.099*f)*sun,(.39-.164*f)*sun,0];
  }
  const grid=[];
  for(let i=0;i<=120;i++){
    const row=[];
    for(let j=0;j<=196;j++){
      const x=i*.5-30,y=j*.5-25;
      row.push(point(x,y));
      if(i&&j)for(const p of [grid[i-1][j-1],row[j-1],row[j],grid[i-1][j-1],row[j],grid[i-1][j]])ground.push(...p);
    }
    grid.push(row);
  }
  for(let i=0;i<11000;i++){
    const x=rnd()*38-19,y=rnd()*72-16;
    if(Math.abs(x-trail(y))<.8+rnd()*.6)continue;
    const l=light(x,y),h=.11+rnd()*.32;
    for(let k=0;k<6;k++){
      const a=rnd()*6.28,b=x+.42*(rnd()-.5),d=y+.42*(rnd()-.5);
      const w=.015+rnd()*.036,z=h*(.4+.8*rnd());
      const foot=[-2,.18*l,.31*l,.095*l,0];
      grass.push(b-w,d,0,...foot,b+w,d+.023,0,...foot,
        b+.12*Math.cos(a),d+.12*Math.sin(a),z,-2,(.55+.24*rnd())*l,.8*l,.22*l,1);
    }
    if(rnd()<.065){
      for(let j=0;j<4;j++){
        const a=x+.4*rnd(),b=y+.4*rnd(),z=h*(.72+.4*rnd()),v=rnd();
        const c=[-2,1,.76+.22*v,.13+.77*v,1];
        grass.push(a-.048,b,z,...c,a+.048,b,z,...c,a,b,z+.076,...c);
      }
    }
  }
  return new Float32Array(ground.concat(grass));
}
