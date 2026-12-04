// Live fire over the form render (channels/fire.js on channels/form.js): the fire patches every basic material on the
// page, the form room's too, its light laid in the same main() as the form's bake. A name both declare at main()'s own
// scope is a GLSL redefinition: the room's shader fails to compile and its walls are not drawn (they read black). The
// fire's names must stay its own, and must not hide the form's functions.
import { describe, it, expect } from 'vitest';
import { formScript, FORM_PAGE } from './form.js';
import { fireChannelScript } from './fire.js';
import { firePageChannel, resolveFire } from '../../fire/fire.js';

// a GLSL body's declarations at its own scope (not in a block, a loop or a for's header), every preprocessor branch read
const topDecls = (glsl) => {
  const src = glsl.replace(/\/\/[^\n]*/g, '').split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  const names = new Set();
  let depth = 0, paren = 0, st = '';
  for (const ch of src) {
    if (ch === '{') { depth++; st = ''; } else if (ch === '}') { depth--; st = ''; } else if (ch === '(') { paren++; st += ch; } else if (ch === ')') { paren--; st += ch; } else if (ch === ';' && paren === 0) {
      const m = depth === 0 && st.match(/^\s*(?:const\s+)?(?:float|int|bool|vec[234]|mat[234])\s+([\s\S]*)$/);
      if (m) {
        let rest = m[1];
        while (/\([^()]*\)/.test(rest)) rest = rest.replace(/\([^()]*\)/g, '');
        for (const part of rest.split(',')) names.add(part.split('=')[0].trim());
      }
      st = '';
    } else if (depth === 0) st += ch;
  }
  return names;
};
const between = (page, open, close) => { const i = page.indexOf(open); expect(i, open).toBeGreaterThan(-1); return page.slice(i + open.length, page.indexOf(close, i + open.length)); };

describe('live fire over the form render', () => {
  const form = formScript({ ...FORM_PAGE, lights: [{ at: [0, 0, 2], key: [1, 0.8, 0.6], radius: 8, live: true }], ambient: [0.1, 0.1, 0.1], fall: 2, maps: {} });
  const fire = fireChannelScript(firePageChannel(resolveFire({ embers: true, smoke: true }, [{ kind: 'torch', at: [0, 0, 2], baked: true }])));

  it('the fire\'s light declares no name the form room\'s main() declares, nor one of its functions', () => {
    // the form's main(): its parallax (in map_fragment) and its bake (in aomap_fragment); its own functions
    const formMain = new Set([...topDecls(between(form, 'const POM = `', '`;')), ...topDecls(between(form, 'const LIGHT = `', '`'))]);
    const formFns = new Set([...form.matchAll(/\b(?:float|vec[234])\s+(\w+)\(\s*(?:float|vec[234])\b/g)].map((m) => m[1]));
    expect(formMain.has('fN')).toBe(true);   // (the scan reads the form's own declarations)
    expect(formFns.has('fLum')).toBe(true);
    const fireMain = topDecls(between(fire, 'const __fireLight = `', '`;'));
    expect(fireMain.size).toBeGreaterThan(0);
    const clash = [...fireMain].filter((n) => formMain.has(n) || formFns.has(n));
    expect(clash).toEqual([]);
  });
});
