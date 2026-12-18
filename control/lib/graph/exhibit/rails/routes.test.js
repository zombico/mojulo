import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { capabilities } from './capabilities.js';
import { examples } from './examples.js';
import { coverage, resolveExperiment as resolve, questions, validate } from './routes.js';
import { bobProbe, skyProbe } from './probes.js';

const cards = examples.map(b => ({id:b.card,manifest:b.manifest,status:'minted',create:{id:b.card,params:b.params}}));
describe('science rail coverage', () => {
  it('matches exact inputs independently of ordering and retains unseen cards', () => {
    const rows = [...cards, {id:'earth/unknown'}];
    const joined = coverage(rows);
    expect(joined).toEqual(coverage([...rows].reverse()));
    expect(joined.filter(x=>x.review==='source-traced')).toHaveLength(cards.length);
    expect(joined.find(x=>x.id==='earth/unknown').review).toBe('unreviewed');
    const changed = structuredClone(cards);
    changed[0].create.params.scenario='limb';
    expect(coverage(changed)[0].review).toBe('changed');
    expect(coverage([{...cards[0],status:'failed'}])[0].capabilityIds).toEqual([]);
  });
  it('shares data only across explicitly bound aliases', () => {
    const row = {...cards[0],id:'earth/copy',create:{...cards[0].create,id:'earth/copy'}};
    expect(coverage([row])[0].capabilityIds).toEqual([]);
    const bindings = [...examples,{...examples[0],card:row.id}];
    expect(coverage([row],bindings)[0].capabilityIds).toEqual(examples[0].capabilities);
    expect(()=>coverage([row,row])).toThrow(/Duplicate/);
  });
  it('checks referenced source symbols and provenance', () => {
    for(const r of capabilities) for(const source of r.sources){
      const [path,symbol]=source.split('#');
      const body=readFileSync(new URL('../../../../'+path,import.meta.url),'utf8');
      if(symbol)expect(body).toContain(symbol);
    }
    const bad=structuredClone(capabilities);
    delete bad[0].outputs[0].provenance;
    expect(()=>validate(bad)).toThrow(/provenance/);
    expect(()=>validate([{...capabilities[0],sources:[]}])).toThrow(/source/);
  });
});
describe('structured routing', () => {
  it('routes slit spacing independently of the hydrogen example', () => {
    const q = {change:'slit-separation',observe:'fringe-spacing',unit:'dimensionless',frame:'sin θ'};
    expect(resolve(q)).toMatchObject({outcome:'computed', candidates:['electron-interference']});
    expect(resolve({...q,unit:'deg'}).outcome).toBe('unknown');
    expect(resolve(q,capabilities.filter(c=>c.id!=='electron-interference')).outcome).toBe('unknown');
  });
  it('distinguishes separation of two images from single-ray bending', () => {
    expect(resolve({change:'mass',observe:'image-separation',unit:'deg'})).toMatchObject({ outcome:'computed', candidates:['null-rays'] });
  });
  it('keeps numerical, display, adapter, missing-model and unsupported claims distinct', () => {
    expect(questions.map(q=>resolve(q).outcome)).toEqual(['computed','model-gap','unsupported','computed','computed','visual-only']);
    expect(resolve(questions[0]).candidates).toEqual(['null-rays']);
    expect(resolve(questions[1]).candidates).toEqual(['ring-occlusion','single-scattering']);
    expect(resolve(questions[2]).unresolved.join()).toContain('current measurements');
  });
  it('rejects unsupported units, unknown inputs, mismatched frames and absent producers', () => {
    for(const q of [null,{},'show a black hole',{...questions[3],unit:'kg'},{...questions[3],frame:'camera'}])
      expect(resolve(q).outcome).toBe('unknown');
    expect(resolve(questions[0],capabilities.slice(1)).outcome).toBe('unknown');
    const wrong=structuredClone(capabilities);
    wrong.find(c=>c.id==='ring-occlusion').outputs[0].frame='pixels';
    expect(resolve(questions[1],wrong).outcome).toBe('unknown');
  });
  it('resolves a new relationship from port metadata without adding a prompt fixture', () => {
    const r={...capabilities[0],change:{quantity:'test-control',unit:'kg',values:[1,2]}};
    expect(resolve({change:'test-control',observe:'ray-fate',unit:'category'},[r]).candidates).toEqual([r.id]);
  });
});
describe('solver checks', () => {
  it('omits a sky reading for captured rays and reports angular separation for escapes', () => {
    expect(skyProbe(0)).not.toHaveProperty('separationDeg');
    expect(skyProbe(0).fate).toBe('captured');
    expect(skyProbe(6).separationDeg).toBeGreaterThan(skyProbe(9).separationDeg);
    expect(skyProbe(9).separationDeg).toBeGreaterThan(skyProbe(15).separationDeg);
    expect(skyProbe(15).separationDeg).toBeGreaterThan(0);
    expect(()=>skyProbe(90)).toThrow();
  });
  it('varies only bob mass and checks the period at reported precision', () => {
    const a=bobProbe(1), b=bobProbe(4);
    expect(a.held && b.held).toBe(true);
    expect(a.periodSeconds).toBeGreaterThan(0);
    expect(a.periodSeconds).toBeCloseTo(b.periodSeconds,5);
    b.params.model.bodies[0].mass=1;
    expect(a.params).toEqual(b.params);
  });
});

describe('evidence boundaries', () => {
  it('does not accept an orbit in place of a light recipe or a gallery in place of Saturn', () => {
    const changed=structuredClone(cards);
    changed.find(c=>c.id==='science/relativistic').create.params.model.system='orbit';
    changed.find(c=>c.id==='space/saturn').create.params.gallery=true;
    expect(coverage(changed).filter(c=>c.review==='changed').map(c=>c.id)).toEqual(['science/relativistic','space/saturn']);
  });
  it('does not let illustrative data satisfy a computed input', () => {
    const rows=structuredClone(capabilities);
    rows.find(c=>c.id==='null-rays').outputs[1].provenance='illustrative';
    expect(resolve(questions[0],rows).outcome).toBe('unknown');
    expect(resolve({change:'speed-factor',observe:'apparent-shift',unit:'dimensionless'}).outcome).toBe('visual-only');
  });
});
