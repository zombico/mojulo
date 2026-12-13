import {it,expect} from 'vitest';
import {paintMural,muralSvg} from './paint.js';
import {muralFaces} from './mesh.js';

it('is deterministic and keeps paint editable',()=>{
  const svg=muralSvg({seed:3});
  expect(svg).toBe(muralSvg({seed:3}));
  expect(svg).not.toBe(muralSvg({seed:4}));
  expect(svg).toContain('data-layer="heron"');
  expect(svg).not.toMatch(/image|script|font/);
});

it.each(['heron','fox','lotus','skater','runner','dancer','crew'])('keeps %s stencils convex and in frame',subject=>{
  for(const seed of [0,1,17,28,500]){
    for(const {points} of paintMural({subject,seed})){
      const turns=points.map(([x,y],i)=>{
        const [u,v]=points[(i+1)%points.length],[a,b]=points[(i+2)%points.length];
        return (u-x)*(b-y)-(v-y)*(a-x);
      });
      expect(Math.min(...turns)*Math.max(...turns)).toBeGreaterThanOrEqual(0);
      expect(points.every(([x,y])=>x>=0&&x<=1200&&y>=0&&y<=500)).toBe(true);
    }
  }
});

const custom={subject:'none',scenery:false,shapes:[{points:[[0,0],[1200,0],[0,500]],fill:'#ffaabb'}]};
it('places a mirrored stencil on a side wall and preserves winding',()=>{
  for(const mirror of [true,false]){
    const [face]=muralFaces([{...custom,mirror,yaw:90,at:[1,2,3]}]);
    const [a,b,c]=face.corners;
    expect((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2])).toBeCloseTo(60);
    expect(face.corners.find(p=>p[2]===3)[1]).toBeCloseTo(mirror?8:-4);
    expect(face.fill).toBe('#ffaabb');
  }
});
it('rejects unsafe markup, invalid shapes and duplicate groups',()=>{
  for(const spec of [{palette:'constructor'},{subject:'<script>'},{shapes:[{...custom.shapes[0],fill:'"'}]},
    {shapes:[{fill:'#ff4422',points:[[0,0],[1,1],[1,0],[0,1]]}]},{yaw:Infinity}]){
    expect(()=>muralFaces([spec])).toThrow();
  }
  expect(()=>muralFaces([{id:'a'},{id:'a'}])).toThrow();
});

it('keeps people as individual stencils in a group',()=>{
  const options={subject:'crew',scenery:false};
  const stamps=paintMural(options);
  expect([...new Set(stamps.map(s=>s.layer))]).toEqual(['runner','dancer','skater']);
  const faces=muralFaces([options]);
  expect(faces.length).toBe(stamps.reduce((count,s)=>count+s.points.length-2,0));
  expect(muralSvg({...options,seed:2})).toBe(muralSvg(options));
  expect(muralSvg({subject:'crew'})).toContain('data-layer="blocks"');
});
