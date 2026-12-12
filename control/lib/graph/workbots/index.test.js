import { describe, it, expect } from 'vitest';
import { WORKBOTS, WORKBOT_IDS, readWorkbotSpec, workbotFaces, workbotFigure, workbotHeight, workbotVents } from './index.js';

describe.each(WORKBOT_IDS)('workbot %s', (id) => {
  it('keeps the original height and a bounded mesh with valid normals', () => {
    const { buckets, height } = workbotFaces({ card: id }), all = [...buckets.values()].flat();
    expect(height).toBe({bulwark:3.33,drake:4.5535}[id]);
    expect(all.length).toBeLessThan(2000);
    expect(all.every(f=>Math.hypot(...f.normal)>.999)).toBe(true);
    expect(Math.min(...all.flatMap((f) => f.corners.map((c) => c[2])))).toBeCloseTo(0, 6);
    expect(height).toBeCloseTo(workbotHeight({ card: id }), 6);
    expect(all.some((f) => f.fill === WORKBOTS[id].palette.paint)).toBe(true);
  });
  it('keeps signal optics visible from both sides on the head bone', () => {
    const head=workbotFaces({card:id}).buckets.get('head');
    for (const sign of [-1,1]) {
      expect(head.some(f=>f.role==='eye' && f.normal[0]*sign>.8)).toBe(true);
    }
  });
  it('retains the steam outlets at the ends of the exhaust stacks', () => {
    const C = WORKBOTS[id];
    expect(C.parts.filter(p=>p.vent)).toHaveLength(id==='bulwark'?2:0);
    const V = workbotVents({ card: id });
    expect(V.length).toBe(C.parts.filter((p) => p.vent).length);
    // (each at its pipe's end, pointing up and back out of it)
    for (const v of V) { expect(v.dir[2]).toBeGreaterThan(0.3); expect(v.dir[1]).toBeLessThan(0); expect(v.at[2]).toBeGreaterThan(workbotHeight({ card: id }) * 0.6); }
  });
  it('a CEL body, as every body on the map is: its lit and shade bakes on the same corners, its eyes its signal', () => {
    const F = workbotFigure({ card: id });
    expect(F.toon).toBe(true);
    for (const p of F.parts) { expect(p.colS).toBeDefined(); expect(p.colS.length).toBe(p.col.length); expect(p.colS).not.toBe(p.col); }
    expect(F.parts.filter((p) => p.sigM)).toHaveLength(1);
    expect(F.parts[F.bones.findIndex((b) => b.id === 'head')].sigM).toBeDefined();
  });
  it('its parts ride their bones: the body, the head, each arm', () => {
    const F = workbotFigure({ card: id });
    expect(F.rig).toBe(true);
    expect(F.bones.slice(0,4).map((b) => b.id)).toEqual(['root', 'head', 'armR', 'armL']);
    const moving = F.bones.slice(4);
    expect(moving.map(b=>b.id)).toEqual(id==='drake'
      ? ['fin0','fin1','fin2','jaw']
      : ['axle0','axle1','axle2','armRLower','armRUpper','armLLower','armLUpper']);
    expect(moving.every(b=>F.bones.slice(0,4).some(p=>p.id===b.mount))).toBe(true);
    expect(F.parts.reduce((sum,p)=>sum+p.faces,0)).toBe(F.workbot.faces);
    expect(F.parts.every(Boolean)).toBe(true);
    expect(F.workbot).toMatchObject({ card: id });
  });
  it('its words are read and refused', () => {
    expect(readWorkbotSpec({ card: id })).toEqual({ card: id });
    expect(() => readWorkbotSpec({ card: 'nobody' })).toThrow(/card/);
    expect(() => readWorkbotSpec({ card: id, size: 2 })).toThrow(/not a worker bot/);
    expect(() => readWorkbotSpec({ card: id, palette: { glow: '#ffffff' } })).toThrow(/palette/);
    const tinted = workbotFaces({ card: id, palette: { paint: '#3a7bd5' } }).buckets.get('root');
    expect(tinted.some((f) => f.fill === '#3a7bd5')).toBe(true);
  });
  it('the same card, the same bot', () => {
    expect(JSON.stringify(workbotFigure({ card: id }))).toBe(JSON.stringify(workbotFigure({ card: id })));
  });
});

it('the Drake stands VERTICAL and heavy at the bottom: taller than it is long, its volume low, its feet wider than its chest', () => {
  const { buckets, height } = workbotFaces({ card: 'drake' }), all = [...buckets.values()].flat();
  const xs = all.flatMap((f) => f.corners.map((c) => c[0])), ys = all.flatMap((f) => f.corners.map((c) => c[1]));
  // (upright: taller than it is long, nose to tail)
  expect(height).toBeGreaterThan(Math.max(...ys) - Math.min(...ys));
  // Signed tetrahedra from the origin give the volume and first moment
  // of each closed shell, including the sloping panels and round bearings.
  let volume=0, moment=0;
  for(const {corners:[a,...fan]} of all) {
    for(let i=1;i<fan.length;i++){
      const b=fan[i-1], c=fan[i];
      const v=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
      volume+=v;
      moment+=v*(a[2]+b[2]+c[2])/4;
    }
  }
  expect(volume).toBeGreaterThan(0);
  expect(moment/volume).toBeLessThan(height*.5);
  // (wider at its feet than at its chest)
  const across = (z0, z1) => { const x = all.filter((f) => f.corners.every((c) => c[2] >= z0 && c[2] <= z1) && f.role !== 'metal').flatMap((f) => f.corners.map((c) => c[0])); return Math.max(...x) - Math.min(...x); };
  expect(across(0, height * 0.12)).toBeGreaterThan(across(height * 0.6, height * 0.72));
  expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(height);
});
