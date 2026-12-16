import { it, expect } from 'vitest';
import { graffitiSvg, paintGraffiti } from './paint.js';
import { graffitiFaces } from './mesh.js';

it('replays editable strokes without fonts, linked assets or script', () => {
  for (const style of ['piece','tag','bubble']) {
    const spec = { text:'Mojo 42!', style, seed:11 };
    const svg = graffitiSvg(spec);
    expect(svg).toEqual(graffitiSvg({...spec,text:'MOJO 42!'}));
    expect(svg).not.toEqual(graffitiSvg({...spec,seed:12}));
    expect(svg).toContain('data-layer="letters"');
    expect(svg).not.toMatch(/<(text|image|script)|href=|NaN|Infinity/);
    expect(graffitiSvg({...spec,crown:false,drips:false})).not.toMatch(/data-layer="(crown|drips)"/);
    for (const text of ['ABCDEFGHIJKLM','NOPQRSTUVWXYZ','0123456789!?-'])
      expect(graffitiSvg({style,text})).not.toMatch(/NaN|undefined/);
  }
});

it('turns SVG curves into the same bounded stroke in both outputs', () => {
  const spec = { strokes:[{d:'M0 0 Q40 -50 80 0 C100 30 0 90 0 0 Z',width:7,color:'#cc4455'}] };
  const {paths}=paintGraffiti(spec);
  expect(paths[0].points[5]).toEqual([40,-25]);
  expect(graffitiSvg(spec)).toContain('L40 -25');
  const faces=graffitiFaces([{...spec,id:'arc',at:[1,2,3],width:4,yaw:90}]);
  expect(faces.length).toBeGreaterThan(10);
  for (const f of faces) {
    expect(f.group).toBe('graffiti:arc');
    expect(f.normal[0]).toBeCloseTo(1);
    for (const [x,y,z] of f.corners) {
      expect(x).toBeGreaterThan(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(4);
      expect(z).toBeGreaterThanOrEqual(3);
    }
  }
});

it('rejects unsafe input and invalid placements', () => {
  for (const spec of [{text:'<script>'},{text:'a',fill:'url(x)'},{text:'x',style:'auto'},
    {strokes:[{d:'M0 0 q1 2 3 4',width:2,color:'#123456'}]},
    {strokes:[{d:'M0 0 L1',width:2,color:'#123456'}]},{}]) expect(()=>graffitiSvg(spec)).toThrow(/graffiti/);
  expect(()=>graffitiFaces([{text:'Z',at:[0,NaN,0]}])).toThrow(/at/);
  expect(()=>graffitiFaces([{text:'Z',id:'a'},{text:'B',id:'a'}])).toThrow(/duplicate/);
  expect(graffitiFaces()).toEqual([]);
});
