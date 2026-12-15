import { it, expect } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { heroDermis } from './dermal-hero.js';

it('maps the entire dense throat rim onto the neck without wrapping across the atlas', () => {
  const hero = heroRecord({ cast:'female', form:'realistic', physique:{from:'athletic',laws:90} });
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials);
  const {faceOf} = heroDermis(mesh,recipe,{page:512,headPage:256});
  const rim = new Set();
  mesh.faceIds.forEach((id,i) => {
    if (!id.startsWith('neck/upper.')) return;
    const {page,uv} = faceOf(i);
    expect(page).toBe('body');
    const u = uv.map(p => p[0]);
    expect(Math.max(...u)-Math.min(...u)).toBeLessThan(.1);
    mesh.faces[i].forEach((v,k) => {
      if (mesh.provenance[v].part === 'headSkin') rim.add(uv[k][0]);
    });
  });
  expect(rim.size).toBeGreaterThanOrEqual(recipe.parts.neck.sharedRim.length);
},120000);
