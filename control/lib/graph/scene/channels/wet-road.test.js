import { describe, expect, it } from 'vitest';
import { prepareWetRoad, wetRoadScript, WET_ROAD_TARGET } from './wet-road.js';

const quad = (z = 0, x = 0) => [[x,0,z],[x+1,0,z],[x+1,1,z],[x,1,z]];

describe('wet road planar puddles', () => {
  it('shares a target plane across coplanar patches and preserves stacked levels', () => {
    const cfg = { quads: [quad(), quad(0,1), quad(2), quad(2).reverse()] };
    const w = prepareWetRoad(cfg);
    expect(w.planes.map(p => p.normal)).toEqual([[0,0,1],[0,0,1]]);
    expect(w.planes.map(p => p.plane)).toEqual([.02, 2.02]);
    expect(w.planes[0].max).toEqual([2,1,.02]);
    expect(w.patches.map(p => p[0])).toEqual([0,0,1,1]);
    expect(w.patches[0][1][0]).toEqual([0,0,.02]);
    expect(cfg.quads[0][0]).toEqual([0,0,0]);
  });

  it('accepts native triangle patches and inclines, rejects invalid or vertical quads', () => {
    const inclined = quad(); inclined[1][2] = .1; inclined[2][2] = .1;
    const tri = quad(0,1); tri[3] = [...tri[2]];
    const vertical = [[0,0,0],[0,1,0],[0,1,1],[0,0,1]];
    const w = prepareWetRoad({ quads: [inclined, tri, vertical, null, []] }, 2);
    expect(w.patches).toHaveLength(2);
    expect(w.planes[0].normal[0]).toBeLessThan(0);
    expect(w.patches[1][1][0]).toEqual([1,0,.01]);
    expect(w.meters).toBe(2);
  });

  it('keeps the native mask origin, numeric tint and a sky-only low-cost mode', () => {
    const w = prepareWetRoad({ quads:[quad()], reflection:{origin:[0,20], color:'#ab9a99'} });
    expect(w.origin).toEqual([0,20]);
    expect(w.color).toBe('#ab9a99');
    expect(prepareWetRoad({ quads:[quad()], reflection:false }).reflect).toBe(false);
    expect(prepareWetRoad({ quads:[quad()], reflection:{origin:[0,NaN], color:'bad'} }).color).toBe('#999999');
    expect(WET_ROAD_TARGET).toEqual([640,360]);
  });

  it('emits the original Astra mask and zero bytes without valid patches', () => {
    expect(wetRoadScript({quads:[]})).toBe('');
    const cfg = {quads:[quad()]};
    const code = wetRoadScript(cfg);
    expect(code).toBe(wetRoadScript(cfg));
    expect(code).toContain('smoothstep(.6,.69,pool)');
    expect(code).toContain('alpha=.14+puddle*.48');
    expect(code).toContain('WebGLRenderTarget(640, 360');
    expect(code).toContain('logdepthbuf_fragment');
    expect(code).toContain('film.visible = false');
    expect(code).not.toContain('uL[');
    expect(() => new Function('THREE','renderer','scene','camera',code)).not.toThrow();
  });
});
