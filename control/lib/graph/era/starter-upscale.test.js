import { describe, expect, it } from 'vitest';
import { starter } from './entries.js';
import { assembleStageScene, buildStageGeometry, planStage } from './stage.js';
import { chamberOf, dungeonDress, sourceless } from './dungeon.js';
import { BACKDROP_KITS, dungeonBackdrop } from './dungeon-backdrop.js';

describe('authored dungeon starters', () => {
  it('uses the revised pointed burial wall in the ashlar starter without changing the layout', () => {
    const m = starter('gothic-ashlar'), A = assembleStageScene(m);
    const {plot,shade,...bare} = m, B = assembleStageScene(bare);
    const wall = A.anchors.find((q) => q.kind === 'wall-asset');
    expect(wall).toMatchObject({ room:'sepulchre', asset:'burial-wall', side:'east', depth:0.86 });
    expect(wall.elevation.course / wall.height).toBeCloseTo(0.60);
    expect(B.anchors.some((q) => q.kind === 'wall-asset')).toBe(false);
    for (const k of ['colliders','rooms','walk']) expect(A[k]).toEqual(B[k]);
    expect(A.anchors.filter((q)=>q.kind==='doorway')).toEqual(B.anchors.filter((q)=>q.kind==='doorway'));
  }, 120_000);

  it('gives each RPG starter a distinct architecture while holding shell, links and spawn', () => {
    for (const id of BACKDROP_KITS) {
      const m = starter(id), {plot,shade,...bare} = m, A = planStage(m), B = planStage(bare);
      const ga = buildStageGeometry(A), gb = buildStageGeometry(B), dress = dungeonDress(A,ga), old = dungeonDress(B,gb);
      expect(A.links, id).toEqual(B.links);
      expect(A.rooms, id).toEqual(B.rooms);
      expect(A.spawn, id).toEqual(B.spawn);
      expect(ga.faces, id).toEqual(gb.faces);
      const wall = dress.anchors.find((a)=>a.kind==='wall-asset');
      expect(wall, id).toMatchObject({ side:'north', room:chamberOf(A).id, asset:id });
      expect(dress.faces.filter((f)=>f.group===`stage:dungeon-wall:${id}`).length,id).toBeGreaterThan(25);
      expect(old.faces.some((f)=>f.group.startsWith('stage:dungeon-wall:')),id).toBe(false);
      expect(dress.cameras?.[0]?.name,id).toBe('Chamber study');
      expect(sourceless(dress),id).toEqual([]);
    }
  }, 120_000);

  it('shrinks a composed backdrop away from a doorway and refuses a wall with no mount', () => {
    const r = { x0:0,x1:15,y0:0,y1:12,h:8, open:[], openings:{ '+y':[{lo:1,hi:4.5},{lo:12,hi:14}] } };
    const m = dungeonBackdrop('drowned-shrine', r, 'north', 1);
    expect(m).not.toBeNull();
    expect(m.faces.every((f)=>f.corners.every((p)=>p[0]>=5.5&&p[0]<=11))).toBe(true);
    expect(dungeonBackdrop('drowned-shrine', { ...r, open:['+y'] }, 'north', 1)).toBeNull();
    expect(dungeonBackdrop('deep-forge', { ...r, openings:{'+y':[{lo:3,hi:13}]} }, 'north', 1)).toBeNull();
    expect(() => planStage({...starter('deep-forge'),plot:{forge:{dungeonWall:{side:'northeast'}}}})).toThrow(/dungeonWall/);
  });

  it('keeps the castle and catacomb on their own shells, with new lighting emphasis only', () => {
    for(const id of ['gothic-stone','catacomb']){
      const m=starter(id), {plot,shade,...bare}=m, A=planStage(m), B=planStage(bare);
      expect( A.links).toEqual(B.links);
      expect(A.plot).toBeTruthy();
      expect(A.kitId).toBe(id);
    }
  });
});
