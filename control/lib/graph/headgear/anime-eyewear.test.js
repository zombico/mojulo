import { describe, it, expect } from 'vitest';
import { ANIME_FRAMES } from './anime-eyewear.js';
import { headgearErrors, headgearOf, wearHeadgear } from './wear.js';
import { animeHead } from '../polygonizer/anime-head.js';
import { auditLayered, compileLayered } from '../polygonizer/station-loft.js';
import { heroPlanOf, heroRecord } from '../../mcp/tools/layered.js';

const spec = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', painterly: true, look: 'heroine', hair: 'bell-cut' };
const frames = head => Object.fromEntries(Object.entries(head.parts).filter(([k]) => k.startsWith('frame')));
describe('anime eyewear', () => {
  it('is a removable headgear word and preserves the hair and palette', () => {
    const headgear = 'catEyeGlasses';
    expect(headgearErrors(headgear, {})).toHaveLength(1);
    expect(headgearErrors(headgear, { ...spec, form: 'realistic' })).toHaveLength(1);
    const hero = heroRecord({ ...spec, headgear, palette: { EyeFrame: '#113355' } });
    const head = h => heroPlanOf(h).include.find(i => i.name === 'head');
    const worn = head(hero), bare = head({ ...hero, headgear: null });
    expect(worn.palette.EyeFrame).toBe('#113355');
    expect(worn.parts.frameBridge).toBeDefined();
    expect(frames(bare)).toEqual({});
    expect(worn.parts.hairFormFringeA.offsets).toEqual(bare.parts.hairFormFringeA.offsets);
    expect(worn.parts.face.paint).toEqual(bare.parts.face.paint);
  }, 60000);

  for (const word of Object.keys(ANIME_FRAMES)) it(word + ' has closed wires, open eyes and stable blink anchors', () => {
    const worn = wearHeadgear({ ...spec, headgear: word });
    expect(headgearOf(word).family).toBe('eyeglasses');
    const draw = expression => animeHead({ hair: 'none', eyewear: worn.animeEyewear, expression, paint: true, grade: 'play' });
    const head = draw('neutral'), audit = auditLayered(compileLayered(head));
    expect(head.parts.frameRimL).toBeDefined();
    expect(head.parts.frameArmR).toBeDefined();
    for (const k of Object.keys(frames(head))) expect(audit[k].pass, k).toBe(true);
    expect(frames(draw('blink'))).toEqual(frames(head));
  }, 30000);
});
