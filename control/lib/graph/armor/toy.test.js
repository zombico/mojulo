// The toy suit (armor/toy.js): moulded volumes at the joints and the ends. The concepts here, a heroine's words: `bodice`
// in the chest's place a fuller barrel cut higher (so it stands over a chest the barrel would sink into), `skirt` in the
// brief's place a cone off the hips flaring as it falls; absent, the barrel and the brief as the card has them.
import { describe, it, expect } from 'vitest';
import { toySuit, TOY_WORDS, TOY_GEAR } from './toy.js';
import { validateArmorCard } from './styles.js';

const piece = (lang, id) => toySuit({ coverage: 1, ornament: 1 }, {}, lang).kit.find((p) => p.id === id);

describe('a heroine\'s toy suit', () => {
  it('the words are the suit\'s own', () => {
    expect(TOY_WORDS.chest).toContain('bodice');
    expect(TOY_WORDS.brief).toContain('skirt');
  });
  it('a bodice is a fuller chest than the barrel, cut higher; absent, the barrel', () => {
    const barrel = piece({}, 'chest'), bodice = piece({ chest: 'bodice' }, 'chest');
    expect(bodice.signature.girth).toBeGreaterThan(barrel.signature.girth);
    expect(bodice.signature.peak).toBeGreaterThan(barrel.signature.peak);
    expect(piece({ chest: 'none' }, 'chest')).toBeUndefined();
  });
  it('a skirt flares off the hips where the brief rounds them; absent, the brief', () => {
    const brief = piece({}, 'brief'), skirt = piece({ brief: 'skirt' }, 'brief');
    expect(brief.signature.shape).toBe('football');
    expect(skirt.signature.shape).toBe('cone');
    expect(skirt.signature.lip.at).toBe('low');
  });
});

// GALAXY GEAR (the `gear` word): each piece it names is drawn in the Galaxy group (the page draws it dark with stars inside
// and a light rim), its trim kept; no other piece changes, and a suit without the word is as it was.
describe('the toy suit\'s gear', () => {
  const D = { coverage: 1, ornament: 1 };
  it('names its pieces in the Galaxy group, of the gear\'s own design, its lip in the trim; the rest as they were', () => {
    const plain = toySuit(D, {}, { cannon: 'R' }).kit, worn = toySuit(D, {}, { cannon: 'R', gear: ['boots'] }).kit;
    const gal = worn.filter((k) => k.group === 'Galaxy');
    expect(gal.map((k) => k.id).sort()).toEqual(['bootFinL', 'bootFinR', 'bootL', 'bootR', 'soleL', 'soleR']);
    for (const k of gal) expect(k.signature.group).toBe('Galaxy');
    expect(worn.find((k) => k.id === 'bootR').signature.lip.group).toBe('Cuff');
    // (its own design, not the suit's recoloured: the boot a flared bell, boxier; a fin a faceted plate, on its own side)
    const b0 = plain.find((k) => k.id === 'bootR').signature, b1 = worn.find((k) => k.id === 'bootR').signature;
    expect(b0.shape).toBe('cone'); expect(b1.shape).toBe('bell'); expect(b1.n).toBeGreaterThan(b0.n);
    expect(worn.find((k) => k.id === 'bootFinR').signature).toMatchObject({ shape: 'plate', side: 'R' });
    expect(worn.find((k) => k.id === 'bootFinL').signature).toMatchObject({ shape: 'plate', side: 'L' });
    // (every other piece as it was)
    for (const k of worn) if (k.group !== 'Galaxy') expect(k).toEqual(plain.find((q) => q.id === k.id));
    // (every gear word draws its own pieces: the buster its cannon and vane, the chest its barrel and shoulder plates)
    const all = toySuit(D, {}, { cannon: 'R', gear: [...TOY_GEAR] }).kit.filter((k) => k.group === 'Galaxy').map((k) => k.id);
    expect(all).toEqual(expect.arrayContaining(['busterR', 'busterFinR', 'chest', 'shoulderPlateR', 'shoulderPlateL']));
    expect(all).not.toContain('busterFinL');
  });
  it('a gear word outside the list is refused', () => {
    expect(validateArmorCard({ family: 'toy', language: { gear: ['cape'] } }).join(' ')).toMatch(/language\.gear/);
    expect(validateArmorCard({ family: 'toy', language: { gear: ['boots', 'chest'] } }).join(' ')).not.toMatch(/gear/);
  });
});

describe('orbital armour',()=>{
  for(const orbit of ['flight','comet']) it(orbit+' keeps both shoulder pivots through power-up',()=>{
    for(const gear of [[],['chest']]) {
      const lang={orbit,gear,collar:'none'};
      expect(piece(lang,'neckband')).toBeUndefined();
      expect(piece(lang,'shoulderPlateR')).toBeUndefined();
      for (const side of ['R','L']) {
        const cap=piece(lang,'shoulder'+side);
        expect(cap.part).toBe('upperArm'+side);
        expect(cap.signature.side).toBe(side);
        expect(cap.signature.hub.powered).toBe(!!gear.length);
      }
      const body=piece(lang,'chest');
      expect(body.signature.yoke.comet).toBe(orbit==='comet');
      expect(body.group).toBe(gear.length?'Galaxy':'Chest');
    }
  });
  it('preserves plain suits and respects omitted pieces',()=>{
    expect(piece({},'chest').signature.yoke).toBeUndefined();
    expect(piece({},'shoulderR').signature.hub).toBeUndefined();
    expect(piece({orbit:'flight',pauldron:'none'},'shoulderR')).toBeUndefined();
  });
});

describe('orbital waist', () => {
  it('follows chest gear independently of hip coverage', () => {
    for (const orbit of ['flight', 'comet']) {
      for (const gear of [[], ['chest']]) {
        const waist = piece({ orbit, gear, brief: 'none' }, 'waist');
        expect(waist.part).toBe('torso');
        expect(waist.signature.waist).toMatchObject({ comet: orbit === 'comet', powered: gear.length > 0 });
        expect(waist.s[0]).toBeLessThan(piece({ orbit }, 'chest').s[0]);
      }
    }
  });
  it('keeps plain suits unchanged and honours coverage and trim', () => {
    expect(piece({}, 'waist')).toBeUndefined();
    expect(piece({ orbit: 'flight', chest: 'none' }, 'waist')).toBeUndefined();
    const suit = toySuit({ coverage: 1, ornament: 0 }, {}, { orbit: 'comet' });
    expect(suit.kit.find(p => p.id === 'waist').signature.waist.ornament).toBe(false);
  });
});
