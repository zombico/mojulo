import { describe, expect, it } from 'vitest';
import { starter, kitCard } from './entries.js';
import { assembleStageScene, buildStageGeometry, planStage } from './stage.js';
import { bayStations, ROOM_BAYS } from './room-bays.js';

describe('structural room bays', () => {
  it('keeps original support stations and clears the full doorway frame', () => {
    const clear = bayStations(20, 4, [[6, 7]], 0.5);
    expect(clear.map(({lo,hi}) => [lo,hi])).toEqual([[0,4],[8,12],[12,16],[16,20]]);
    expect(clear.find(x => x.role === 'feature')?.lo).toBe(8);
    expect(bayStations(20, 4, [[6, 7]], 0.5, 0.92).find(x => x.role === 'feature')?.lo).toBe(16);
    expect(bayStations(20, 4, [], 0.5, false).every(x => x.role === 'quiet')).toBe(true);
    expect(bayStations(9, 4, [[0, 9]], 0.5)).toEqual([]);
  });

  it.each(Object.keys(ROOM_BAYS))('%s adds only side architecture and leaves walking/navigation unchanged', (id) => {
    const m = starter(id), bare = { ...m, plot: undefined };
    const A = planStage(m), B = planStage(bare), ga = buildStageGeometry(A), gb = buildStageGeometry(B);
    expect([A.rooms, A.links, A.spawn]).toEqual([B.rooms, B.links, B.spawn]);
    const piers = ({pilasters}) => pilasters.map(({F:{o,U,N},u,k,room,top}) => ({o,U,N,u,k,room,top}));
    expect(piers(ga)).toEqual(piers(gb));
    const lining = f => /^stage:bay-(lining|back|tide|trim|grille)$/.test(f.group);
    expect(ga.faces.filter(lining).length).toBeGreaterThan(100);
    expect(ga.faces.filter(f => !lining(f))).toEqual(gb.faces);
    expect(ga.faces.filter(f => f.group === (id === 'barrel-cistern' ? 'stage:bay-tide' : 'stage:bay-grille')).length).toBeGreaterThan(0);
    expect(ga.faces.some(f => f.group === 'stage:bay-trim' && Math.abs(f.normal[2]) > 0.25 && Math.abs(f.normal[1]) > 0.25)).toBe(id === 'barrel-cistern');
    const [scene, control] = [assembleStageScene(m), assembleStageScene(bare)];
    for (const k of ['colliders','walk','rooms']) expect(scene[k]).toEqual(control[k]);
    expect(scene.anchors.filter(q => q.kind === 'doorway')).toEqual(control.anchors.filter(q => q.kind === 'doorway'));
    expect(kitCard(id).body).toContain('roomBays');
  }, 120_000);

  it('rejects unsupported envelopes instead of layering conflicting pieces', () => {
    const m = starter('guard-hall');
    expect(() => planStage({...m, plot:{watch:{roomBays:{profile:'barrel-cistern'}}}})).toThrow(/compatible/);
    expect(() => planStage({...m, rooms:m.rooms.map(r=>r.id==='watch'?{...r,open:['+x']}:r)})).toThrow(/enclosed/);
    expect(() => planStage({...m, plot:{unknown:{roomBays:{profile:'guard-hall'}}}})).toThrow(/compatible/);
    expect(() => planStage({...m, plot:{watch:{roomBays:{profile:'guard-hall',extra:true}}}})).toThrow(/roomBays/);
  });
});
