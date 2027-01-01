import { describe, it, expect } from 'vitest';
import { paint } from './paint.js';
import { lens, lightAdvice, placement } from './placement.js';
import { discernIntent } from '../../mcp/intention.js';
import { decisionPlan } from '../game/course-decision.js';

const path = [[9,48],[47,20],[81,39]];
const layer = (id,tool,color='#6b4322')=>({id,marks:[{tool,color,width:6,points:path}]});
const base = {w:96,h:64,paper:'#f1d180',seed:33};
const camera={pos:[0,-4,1],target:[0,0,1],vfov:60};

describe('Revisable brush work',()=>{
  it('keeps paint independent of depth, visibility and placement',()=>{
    const a=layer('a','brush'),b=layer('b','dots','#00aaff'),c=layer('c','ink');
    const r=paint({...base,layers:[a,b,c]});
    const revised=paint({...base,layers:[{...b,offset:[1,2]},c,{...a,opacity:0}]});
    expect(Buffer.from(r.atlas.data).equals(Buffer.from(revised.atlas.data))).toBe(true);
    expect(Buffer.from(r.rgb).equals(Buffer.from(revised.rgb))).toBe(false);
    expect(revised.report.parts.at(-1).visible).toBe(0);
    expect(r.report.parts[0].brush).toBe(1);
    expect(r.report.parts[1].dots).toBeGreaterThan(0);
    expect(r.report.parts[2].ink).toBeLessThan(32000);
  });
  it('reassembles straight alpha cuts exactly including their faint edges',()=>{
    const r=paint({...base,layers:[layer('sky','fill'),{...layer('leaf','brush'),opacity:.7,offset:[-15,1]}]});
    const rgb=r.ground.slice();
    for(const {crop:[x,y,w,h],at:[l,t],opacity} of r.report.parts)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(i+l<0||j+t<0||i+l>=r.w||j+t>=r.h)continue;
        const k=3*((j+t)*r.w+l+i),s=4*((j+y)*r.atlas.w+x+i);
        const alpha=opacity*r.atlas.data[s+3]/255;
        for(let ch=0;ch<3;ch++) rgb[k+ch]+=(r.atlas.data[s+ch]-rgb[k+ch])*alpha;
      }
    expect(Buffer.from(rgb).equals(Buffer.from(r.rgb))).toBe(true);
  });
  it('preserves a separate flat version when finishing and does not mutate input',()=>{
    const spec={...base,finish:.5,layers:[layer('path','brush')]},before=structuredClone(spec);
    const out=paint(spec);
    expect(spec).toEqual(before);
    expect(out.report.strokes).toBeGreaterThan(0);
    expect(Buffer.from(out.flat).equals(Buffer.from(paint({...spec,finish:0}).rgb))).toBe(true);
    expect(Buffer.from(out.rgb).equals(Buffer.from(paint(spec).rgb))).toBe(true);
  });
  it('rejects ambiguous parts and invalid or oversized work',()=>{
    const a=layer('a','brush');
    for(const edit of [{w:4096},{finish:4},{layers:[a,a]},{layers:[layer('b','brush','oops')]},
      {layers:[layer('b','file')]},{layers:[]},{layers:[{...a,offset:[Infinity,0]}]},{path:'elsewhere'}])
      expect(()=>paint({...base,layers:[a],...edit})).toThrow();
  });
  it('separates a painting commission from a game, a prohibition and a pixel sprite',()=>{
    expect(discernIntent('Paint a landscape from my game replay.').mode).toBe('painting');
    for(const brief of ['Create a pixel sprite.', 'Do not paint a landscape.', 'Paint a scene and build a game.',
      'Repaint my room.', 'Make a game with a painting on the wall.'])
      expect(discernIntent(brief).mode).not.toBe('painting');
  });
});

describe('Composition from the world',()=>{
  it('clips the view and keeps projected points and both input histories apart',()=>{
    const eye=lens(camera,96,64);
    expect(eye.project(camera.target)).toEqual([48,32]);
    expect(eye.project([0,-8,1])).toBeNull();
    expect(()=>lens({...camera,target:[0,-4,5]},96,64)).toThrow();
    const level={entities:[{id:'pilot',pilotable:true}],faces:[{group:'floor',corners:[[-3,-6,0],[3,-6,0],[3,6,0],[-3,6,0]]}],
      game:{mechanics:[{kind:'reach-exit',at:[1,0,1]}]}};
    const before=structuredClone(level);
    const traces=[[[0,0,1,0]],[[0,0,0,1]]];
    const guide=placement(level,camera,96,64,{traces,recording:{takeoff:53},differentLanding:true},0);
    expect(guide.tick).toBe(53);
    expect(guide.feet).toEqual([48,32]);
    expect(guide.alternative[1]).toBeGreaterThan(32);
    expect(guide.floors[0].points.every(([x,y])=>x>=0&&x<=96&&y>=0&&y<=64)).toBe(true);
    expect(level).toEqual(before);
    expect(paint(base,guide).report.guide).toEqual(guide);
  });
  it('abstains on an occupied or ambiguous composition',()=>{
    expect(lightAdvice({x:.8,span:.06}).side).toBe('left');
    expect(lightAdvice({x:.2,span:.06,blocked:['right']}).abstain).toBeTruthy();
    expect(lightAdvice({x:.5,span:.06}).abstain).toBeTruthy();
  });
  it('distinguishes an earlier paired jump from extra unaccounted presses',()=>{
    const route=[1,2,3],omit='secondJump',secondAt=22;
    const level={entities:[{pilotable:true,transform:{heading:Math.PI/2},rule:{type:'platform'}}],
      faces:route.map(()=>({group:'floor',corners:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]]}))};
    const wait=n=>[n,0,0,0,0],press=[1,1,0,1,1];
    const recording={source:'123456789abcdeff',route,omit,secondAt,takeoff:100,fork:122,
      runs:[wait(30),press,wait(21),press,wait(47),press,wait(21),press]};
    expect(decisionPlan(level,{route,omit,recording}).recording).toEqual(recording);
    recording.runs[2]=wait(22);
    recording.runs[4]=wait(46);
    expect(()=>decisionPlan(level,{route,omit,recording})).toThrow();
  });
});
