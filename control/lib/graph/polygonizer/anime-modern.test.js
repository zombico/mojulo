import { describe, it, expect } from 'vitest';
import { paintedNose } from './anime-nose.js';
import { animeHead, animeRecipe, validateAnimeHair, animeFaceZoneWarnings } from './anime-head.js';
import { animeHeroEffective, heroHeadPole, resolveLook, heroFeatureAdvice } from './anime-looks.js';
import { resolveAnimeStyle, ANIME_STYLE_DEFAULT } from './anime-styles.js';
import { validateAnimeSculpt } from './anime-sculpt.js';
import { buildAnime } from './anime-form.js';
import { resolveCharacterLight, characterLitPieces } from './station-loft-shade.js';
import { inflateSync } from 'node:zlib';
import { faceTexture, faceAtlas } from './face-paint.js';
import { auditLayered, compileLayered } from './station-loft.js';

function character(cast, animeStyle = 'modern-anime', look = null) {
  return { head: 'anime', cast, laws: 20, register: 'round', animeStyle, animeStyleResolved: resolveAnimeStyle(animeStyle),
    ...(look ? { look, lookResolved: resolveLook(look) } : {}) };
}

describe('modern-anime', () => {
  for (const look of ['rival', 'heroine']) it(look + ' tapers the modern fringe on the original closed grid', () => {
    const hero = character('female', 'modern-anime', look);
    const draw = () => {
      const eff = animeHeroEffective(hero);
      const head = animeHead({ ...eff, preset: heroHeadPole(hero), grade: 'play' });
      expect(animeFaceZoneWarnings(head.hairCoverage, eff.hair)).toEqual([]);
      return head;
    };
    const current = draw();
    expect(Object.values(auditLayered(compileLayered(current))).every(r => r.pass)).toBe(true);
    delete hero.animeStyleResolved.fringeVersion;
    const saved = draw();
    const banks = Object.keys(current.parts).filter(name => name.startsWith('hairFormFringe'));
    expect(banks.length).toBeGreaterThan(1);
    for (const name of banks) {
      expect(current.parts[name].faces).toEqual(saved.parts[name].faces);
      expect(current.parts[name].offsets).not.toEqual(saved.parts[name].offsets);
    }
    expect(current.parts.hairFormBackC).toEqual(saved.parts.hairFormBackC);
    for (const style of ['shonen-high', 'z-fighter']) expect(resolveAnimeStyle(style).fringeVersion).toBeUndefined();
  }, 60000);

  for (const look of ['rival', 'heroine']) it(look + ' carries the fringe onto the crown without changing the grid', () => {
    const hero = character('female', 'modern-anime', look);
    const eff = animeHeroEffective(hero);
    expect(eff.fringeVersion).toBe(2);
    hero.animeStyleResolved.fringeVersion = 1;
    const prior = animeHeroEffective(hero);
    expect(prior.fringeVersion).toBe(1);
    for (const grade of ['play', undefined]) {
      const draw = spec => animeHead({ ...spec, preset: heroHeadPole(hero), grade });
      const head = draw(eff), old = draw(prior);
      expect(animeFaceZoneWarnings(head.hairCoverage, eff.hair)).toEqual([]);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
      for (const name of ['hairFormSideL', 'hairFormSideR', 'hairTempleL4', 'hairTempleR4',
        ...Object.keys(head.parts).filter(name => name.startsWith('hairFormFringe'))]) {
        expect(head.parts[name].faces).toEqual(old.parts[name].faces);
        expect(head.parts[name].offsets).not.toEqual(old.parts[name].offsets);
      }
      expect(head.parts.hairCap).toEqual(old.parts.hairCap);
      expect(head.parts.hairFormBackC).toEqual(old.parts.hairFormBackC);
    }
  }, 60000);

  for (const grade of ['play', undefined]) it('seats three long rear sections in wind at ' + (grade || 'full') + ' detail', () => {
    const hero = character('female', 'modern-anime', 'heroine');
    const current = animeHeroEffective(hero);
    expect(current.rearHairVersion).toBe(2);
    delete hero.animeStyleResolved.rearHairVersion;
    const draw = spec => animeHead({ ...spec, preset: heroHeadPole(hero), grade });
    const legacy = draw(animeHeroEffective(hero));
    const still = draw(current);
    const previous = draw({ ...current, rearHairVersion: 1 });
    // Measure across the lower sweep before the centre section closes.
    const lowerSpan = head => {
      const pts = Object.values(head.parts.hairFormBackC.offsets);
      const heights = pts.map(p => p[2]);
      const top = Math.max(...heights), length = top - Math.min(...heights);
      const xs = pts.filter(p => Math.abs((top - p[2]) / length - 0.75) < 0.07).map(p => p[0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(lowerSpan(still)).toBeGreaterThan(lowerSpan(previous) * 1.05);
    expect(still.parts.hairFormBackC.offsets.v0).toEqual(previous.parts.hairFormBackC.offsets.v0);
    const wind = draw({ ...current, hair: { ...current.hair, spine: { wind: { R: 0.85, dir: 90 } } } });
    const mesh = compileLayered(still), blown = compileLayered(wind);
    const calmAudit = auditLayered(mesh), windAudit = auditLayered(blown);
    const tips = [];
    for (const name of ['hairFormBackC', 'hairFormBackL', 'hairFormBackR']) {
      expect(calmAudit[name].pass && windAudit[name].pass).toBe(true);
      expect(still.parts[name].faces).toEqual(legacy.parts[name].faces);
      expect(wind.parts[name].faces).toEqual(still.parts[name].faces);
      expect(wind.parts[name].offsets.v0).toEqual(still.parts[name].offsets.v0);
      const vertices = mesh.vertices.map((_, i) => i).filter(i => mesh.provenance[i].part === name);
      const tip = vertices.reduce((a, b) => mesh.vertices[a][2] < mesh.vertices[b][2] ? a : b);
      expect(blown.vertices[tip][0] - mesh.vertices[tip][0]).toBeGreaterThan(0.04);
      tips.push(mesh.vertices[tip]);
    }
    expect(tips[0][2]).toBeLessThan(Math.min(tips[1][2], tips[2][2]));
    expect(tips[2][0] - tips[1][0]).toBeGreaterThan(0.12);
    for (const name of ['hairFormFringeL', 'hairFormSideR', 'hairCap']) expect(still.parts[name]).toEqual(legacy.parts[name]);
  }, 60000);

  for (const [cast, look] of [['female', 'rival'], ['male', 'stoic'], ['male', 'lead']]) {
    it(look + ' rolls the compact rear hem without changing the crown or fringe', () => {
      const hero = character(cast, 'modern-anime', look);
      const draw = () => animeHead({ ...animeHeroEffective(hero), preset: heroHeadPole(hero), grade: 'play' });
      const current = draw();
      hero.animeStyleResolved.rearHairVersion = 1;
      const old = draw();
      delete hero.animeStyleResolved.rearHairVersion;
      const rear = Object.keys(old.parts).filter(name => /^hair(Form)?Back/.test(name));
      expect(rear).toHaveLength(look === 'rival' ? 3 : 11);
      const legacy = draw();
      const audit = auditLayered(compileLayered(current));
      for (const part of rear) {
        expect(legacy.parts[part]).toEqual(old.parts[part]);
        expect(audit[part].pass).toBe(true);
        expect(current.parts[part].faces).toEqual(old.parts[part].faces);
        expect(current.parts[part].offsets).not.toEqual(old.parts[part].offsets);
      }
      for (const part of Object.keys(old.parts).filter(k => /hair(Cap|FormFringe|FormSide)/.test(k))) expect(current.parts[part]).toEqual(old.parts[part]);
    }, 60000);
  }

  it('the bell cut blends one joined fringe while keeping the irises clear', () => {
    for (const blend of [-1, 1.1, 'full']) expect(validateAnimeHair({ hairline: { blend } })).toHaveLength(1);
    const h = { ...character('female', 'modern-anime', 'heroine'), hair: 'bell-cut' };
    const eff = animeHeroEffective(h);
    expect(validateAnimeHair(eff.hair)).toEqual([]);
    expect(eff.hair.shapes).toBeUndefined();
    const draw = (grade, hair) => animeHead({ ...eff, preset: heroHeadPole(h), grade, hair: { ...eff.hair, ...hair } });
    for (const grade of ['play', undefined]) {
      const head = draw(grade);
      expect(Object.keys(head.parts).filter(k => /^hair(?:Form)?Fringe/.test(k))).toEqual(['hairFormFringeA']);
      expect(head.parts.hairFormFringeA.hairBlend).toBe(1);
      expect(Object.values(head.hairCoverage.face.views).every(v => !v.eyeL && !v.eyeR)).toBe(true);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
    const { blend, ...line } = eff.hair.hairline;
    expect(blend).toBe(1);
    const fringe = hairline => draw('play', { hairline }).parts.hairFormFringeA;
    const base = fringe(line);
    expect(base.hairBlend).toBeUndefined();
    expect(fringe({ ...line, blend: 0 })).toEqual(base);
    expect(fringe(eff.hair.hairline).offsets).not.toEqual(base.offsets);
    const wind = draw('play', { spine: { wind: { R: 0.4, dir: 60 } } });
    expect(wind.parts.hairFormFringeA.faces).toEqual(fringe(eff.hair.hairline).faces);
  }, 45000);

  it('fits falling bangs without changing the face or the zero-fit cut', () => {
    expect(validateAnimeHair({ hairline: { fit: 1 } })).toEqual([]);
    for (const fit of [-0.1, 1.1, 'high']) expect(validateAnimeHair({ hairline: { fit } })).toHaveLength(1);
    const hero = character('male', 'modern-anime', 'lead');
    const eff = animeHeroEffective(hero);
    const draw = hairline => animeHead({ ...eff, preset: heroHeadPole(hero), grade: 'play', hair: { ...eff.hair, hairline } }).parts;
    const { fit, ...old } = eff.hair.hairline;
    expect(fit).toBe(1);
    const base = draw(old), fitted = draw(eff.hair.hairline);
    expect(draw({ ...old, fit: 0 }).hairFringe1).toEqual(base.hairFringe1);
    expect(fitted.hairFringe1.offsets).not.toEqual(base.hairFringe1.offsets);
    expect(fitted.face.offsets).toEqual(base.face.offsets);
  }, 30000);

  for (const hair of ['crew-cut', 'textured-crop', 'ivy-league', 'undercut']) it(hair + ' fits the short family at both budgets', () => {
    const hero = { ...character('male', 'modern-anime', 'lead'), hair };
    const eff = animeHeroEffective(hero);
    expect(validateAnimeHair(eff.hair)).toEqual([]);
    expect(eff.hair.style).toBe('short');
    expect(eff.hair.shapes).toBeUndefined();
    for (const grade of ['play', undefined]) {
      const head = animeHead({ ...eff, preset: heroHeadPole(hero), grade });
      expect(head.parts.hairTempleR4).toBeUndefined();
      expect(animeFaceZoneWarnings(head.hairCoverage, eff.hair)).toEqual([]);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
  }, 30000);

  it('accepts a split alone and preserves the unsplit cut at zero', () => {
    expect(validateAnimeHair({ hairline: { split: 0.7 } })).toEqual([]);
    for (const split of [-0.1, 1.1, 'deep']) expect(validateAnimeHair({ hairline: { split } })).toHaveLength(1);
    const draw = hairline => animeHead({ hair: { style: 'long', hairline }, grade: 'play' }).parts;
    const base = draw(false), zero = draw({ split: 0 }), open = draw({ split: 0.8 });
    expect(zero.hairFormFringeC).toEqual(base.hairFormFringeC);
    expect(base.hairFormFringeC).toBeDefined();
    expect(open.hairFormFringeC).toBeUndefined();
    expect(open.hairFormFringeL).toBeDefined();
    expect(open.hairFormFringeR).toBeDefined();
    expect(open.face.offsets).toEqual(base.face.offsets);
  });

  for (const style of ['z-fighter', 'shonen-high', 'modern-anime']) it(style + ' lets the rival fringe cross one eye', () => {
    const hero = character('female', style, 'rival'), eff = animeHeroEffective(hero);
    const head = animeHead({ ...eff, preset: heroHeadPole(hero), grade: 'play' });
    const views = Object.values(head.hairCoverage.face.views);
    expect(views.some(v => v.eyeL > 0.15)).toBe(true);
    expect(views.every(v => v.eyeR <= 0.15 && v.center <= 0.15)).toBe(true);
    expect(animeFaceZoneWarnings(head.hairCoverage, eff.hair)).toEqual([]);
    expect(animeFaceZoneWarnings(head.hairCoverage, { veil: 0 }).length).toBeGreaterThan(0);
    expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
  }, 30000);

  for (const style of ['z-fighter', 'shonen-high', 'modern-anime']) it(style + ' picks one cut and respects authored hair', () => {
    for (const [cast, look] of [['male', 'lead'], ['female', 'heroine'], ['female', 'rival'], ['male', 'stoic']]) {
      const hero = character(cast, style, look);
      const hair = override => animeHeroEffective({ ...hero, hair: override }).hair;
      const first = hair();
      expect(validateAnimeHair(first)).toEqual([]);
      expect(hero.animeStyleResolved.cuts[look].signature).toBeUndefined();
      if (style === 'z-fighter' && look === 'lead') {
        expect(first.shapes.carrots).toHaveLength(12);
        expect(hair('broku').shapes.carrots).toHaveLength(16);
        expect(first.shapes.replace).toEqual(['fringe', 'temple', 'back', 'crown']);
        expect(first.hairline).toBeUndefined();
      } else {
        expect(first.shapes).toBeUndefined();
        expect(first.hairline.split).toBeGreaterThan(0);
      }
      expect(hair({ shapes: false }).hairline.split).toBeGreaterThan(0);
      expect(hair('bob').shapes).toBeUndefined();
      expect(hair('comma-wave').shapes.carrots).toBeUndefined();
      expect(hair('broku').hairline).toBeUndefined();
      expect(hair('none')).toBe('none');
    }
  });

  it('replays a saved signature until the style is reapplied', () => {
    const h = character('female', 'modern-anime', 'heroine');
    const saved = animeHeroEffective({ ...h, hair: 'comma-wave' }).hair.shapes;
    h.animeStyleResolved.cuts.heroine.signature = saved;
    expect(animeHeroEffective(h).hair.shapes).toEqual(saved);
    expect(animeHeroEffective({ ...h, hair: { shapes: false } }).hair.shapes).toBe(false);
    h.animeStyleResolved = resolveAnimeStyle(h.animeStyle);
    expect(animeHeroEffective(h).hair.shapes).toBeUndefined();
  });

  it('the martial lead replaces every fitted group at both budgets', () => {
    const h = character('male', 'z-fighter', 'lead');
    for (const grade of ['play', undefined]) {
      const head = animeHead({ ...animeHeroEffective(h), preset: heroHeadPole(h), grade });
      expect(head.parts.hairCarrot0).toBeDefined();
      expect(Object.keys(head.parts).some(key => /^hair(Fringe|Temple|Back|Crown)/.test(key))).toBe(false);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
  }, 30000);

  for (const [hair, family, count] of [
    ['flare-crown', 'Carrot', 6], ['razor-sweep', 'Pepper', 7],
    ['comma-wave', 'Banana', 4], ['ribbon-fall', 'Peel', 9],
  ]) it(hair + ' repeats its silhouette and keeps the fitted front', () => {
    const h = character('male', 'z-fighter', 'lead');
    const draw = (word, grade) => {
      const eff = animeHeroEffective({ ...h, hair: word });
      expect(validateAnimeHair(eff.hair)).toEqual([]);
      return animeHead({ ...eff, preset: heroHeadPole(h), grade, paint: true });
    };
    const base = draw({ shapes: false }, 'play'), a = draw(hair, 'play'), b = draw(hair, 'play');
    const pieces = recipe => Object.keys(recipe.parts).filter(k => k.startsWith('hair' + family));
    expect(pieces(a)).toHaveLength(count);
    for (const name of pieces(a)) expect(a.parts[name].offsets).toEqual(b.parts[name].offsets);
    for (const name of ['face', 'hairFringe9', 'hairTempleR4', 'hairCrownL0']) {
      expect(a.parts[name]).toBeDefined();
      expect(a.parts[name].offsets).toEqual(base.parts[name].offsets);
    }
    const close = draw(hair);
    expect(pieces(close)).toEqual(pieces(a));
    for (const recipe of [a, close]) {
      const audit = auditLayered(compileLayered(recipe));
      for (const name of pieces(recipe)) expect(audit[name].pass, name).toBe(true);
    }
  }, 60000);

  for (const cast of ['female', 'male']) it(cast + ' keeps eye drawing optional through paint and blinks', () => {
    const h = character(cast);
    const draw = (eyeStyle, expression = 'neutral') => {
      const eff = animeHeroEffective({ ...h, ...(eyeStyle ? { sculpt: { eyeStyle } } : {}) });
      return animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true, expression });
    };
    const base = draw(), layers = head => head.parts.face.paint.layers;
    expect(layers(draw('baseline'))).toEqual(layers(base));
    expect(validateAnimeSculpt({ eyeStyle: 'unknown' })).toHaveLength(1);
    const textures = new Set();
    for (const eyeStyle of ['luminous', 'graphic', 'longline', 'natural', 'ink', 'shojo']) {
      expect(validateAnimeSculpt({ eyeStyle })).toEqual([]);
      const head = draw(eyeStyle), mesh = compileLayered(head);
      expect(Object.values(auditLayered(mesh)).every(r => r.pass)).toBe(true);
      expect(layers(head).find(l => l.kind === 'iris').eyeStyle).toBe(eyeStyle);
      expect(layers(head).some(l => l.kind === 'catch')).toBe(eyeStyle !== 'ink');
      textures.add(faceTexture(head.parts.face.paint).url);
      expect(layers(draw(eyeStyle, 'blink')).some(l => ['iris', 'catch', 'sclera'].includes(l.kind))).toBe(false);
    }
    expect(textures.size).toBe(6);
  }, 60000);

  for (const style of ['z-fighter', 'shonen-high']) it(style + ' eases the jaw to a smaller tip on both head shapes', () => {
    for (const [cast, look] of [['male', 'lead'], ['female', 'heroine']]) {
      const h = character(cast, style, look);
      const draw = (sculpt, expression = 'neutral') => animeHead({ ...animeHeroEffective({ ...h, sculpt }), expression, preset: heroHeadPole(h), hair: 'none', grade: 'play', paint: true });
      const next = draw(), prior = draw({ finish: 'cel' });
      expect(next.parts.face.paint.cel).toBe(true);
      // Ears extend beyond the jaw and have their own placement.
      const shell = mesh => mesh.vertices.filter((_, i) => mesh.provenance[i].part === 'face');
      const a = shell(compileLayered(next)), b = shell(compileLayered(prior));
      expect(Object.keys(next.parts.face.offsets)).toEqual(Object.keys(draw(undefined, 'blink').parts.face.offsets));
      // Measure the silhouette after jaw lift and pitch, from the actual chin floor.
      const span = (points, height) => {
        const floor = Math.min(...points.map(p => p[2]));
        const xs = points.filter(p => p[2] <= floor + height).map(p => p[0]);
        return Math.max(...xs) - Math.min(...xs);
      };
      for (const height of [0.0038, 0.0342]) expect(span(a, height)).toBeLessThan(span(b, height));
      expect(span(a, 0.12)).toBeCloseTo(span(b, 0.12), 3);
    }
  }, 60000);

  for (const style of ['z-fighter', 'shonen-high']) it(style + ' lights the painted face independently of the skull and cut', () => {
    const h = character('male', style, 'lead');
    const draw = (expression, sculpt) => {
      const eff = animeHeroEffective({ ...h, sculpt });
      return animeHead({ ...eff, preset: heroHeadPole(h), expression, hair: 'none', grade: 'play', paint: true }).parts.face;
    };
    const next = draw('neutral', { finish: 'cel' }), classic = draw('neutral', { finish: 'classic' });
    expect(next.paint.cel).toBe(true);
    expect(next.softContour).toBeUndefined();
    expect(next.offsets).toEqual(classic.offsets);
    expect(next.paint.layers.find(l => l.kind === 'iris').modern).toBe(true);
    expect(next.paint.layers.find(l => l.kind === 'noseUnder').profile).toBe('wedge');
    expect(next.paint.layers.find(l => l.kind === 'mouth').mouthShape).toBe('confident');
    const shut = draw('blink', { finish: 'cel' }).paint;
    expect(shut.cel).toBe(true);
    expect(shut.layers.some(l => ['sclera', 'iris', 'pupil', 'catch'].includes(l.kind))).toBe(false);
    delete h.animeStyleResolved.male.sculpt.finish;
    delete h.animeStyleResolved.noses;
    delete h.animeStyleResolved.mouths;
    const old = draw('neutral').paint;
    expect(old.cel).toBeUndefined();
    for (const kind of ['sclera', 'iris', 'lid', 'brow']) {
      const tris = paint => paint.layers.find(l => l.kind === kind).tris;
      expect(tris(next.paint)).toEqual(tris(old));
    }
  }, 30000);

  it('keeps brow profiles in the style stamp and respects an explicit sculpt', () => {
    const h = character('female', 'modern-anime', 'heroine');
    expect(animeHeroEffective(h).sculpt.browShape).toBe('taper');
    expect(animeHeroEffective({ ...h, sculpt: { browShape: 'block' } }).sculpt.browShape).toBe('block');
    delete h.animeStyleResolved.brows;
    expect(animeHeroEffective(h).sculpt.browShape).toBeUndefined();
    expect(resolveAnimeStyle(ANIME_STYLE_DEFAULT).brows).toBeUndefined();
  });

  it('stores four mouth families and lets the author restore the earlier closure', () => {
    for (const [i, look] of ['heroine', 'lead', 'rival', 'stoic'].entries()) {
      const h = character(i % 2 ? 'male' : 'female', 'modern-anime', look);
      const mouthShape = ['petal', 'confident', 'knowing', 'firm'][i];
      expect(validateAnimeSculpt({ mouthShape })).toEqual([]);
      expect(animeHeroEffective(h).sculpt.mouthShape).toBe(mouthShape);
      expect(animeHeroEffective({ ...h, sculpt: { mouthShape: 'classic' } }).sculpt.mouthShape).toBe('classic');
      delete h.animeStyleResolved.mouths;
      expect(animeHeroEffective(h).sculpt.mouthShape).toBeUndefined();
    }
    expect(validateAnimeSculpt({ mouthShape: 'unknown' })).toHaveLength(1);
  });

  it('clips teeth and tongue to the open smile and keeps the same colours in an atlas crop', () => {
    const h = character('female', 'modern-anime', 'heroine');
    const mouth = expression => animeHead({ ...animeHeroEffective(h), preset: heroHeadPole(h), hair: 'none', paint: true, expression })
      .parts.face.paint.layers.find(l => l.kind === 'mouth');
    const shut = mouth({ smile: 1 }), beam = mouth({ open: 0.45, smile: 0.7 });
    expect(beam.mouthShape).toBe('petal');
    const rect = [224, 292, 64, 96];
    const atlas = faceAtlas({ layers: [beam] }, [{ layers: [beam], rect }, { layers: [shut], rect }]);
    const png = Buffer.from(atlas.url.split(',')[1], 'base64'), start = png.indexOf('IDAT') + 4;
    const pixels = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)));
    const sample = (x, y) => {
      const i = y * (atlas.w * 3 + 1) + 1 + x * 3;
      return pixels.subarray(i, i + 3);
    };
    const trace = ([x, y]) => Array.from({ length: rect[3] }, (_, j) => sample(x + 32, y + j));
    const open = trace(rect), closed = trace(atlas.at[1]);
    expect(trace(atlas.at[0])).toEqual(open);
    const tooth = ([r, g, b]) => r > 220 && g > 205 && b > 180;
    // A dark edge mixed with skin can be brown. Only the tongue is this red.
    const tongue = ([r, g]) => r - g > 85;
    expect(open.some(tooth)).toBe(true);
    expect(open.some(tongue)).toBe(true);
    expect(closed.some(tooth)).toBe(false);
    expect(closed.some(tongue)).toBe(false);
  }, 30000);

  for (const [cast, look, profile] of [
    ['female', 'heroine', 'button'], ['male', 'lead', 'wedge'],
    ['female', 'rival', 'blade'], ['male', 'stoic', 'roman'],
  ]) it(look + ' keeps its eyes, mouth and chin when switching nose profiles', () => {
    const h = character(cast, 'modern-anime', look);
    const eff = animeHeroEffective(h);
    expect(eff.sculpt.noseShape).toBe(profile);
    expect(paintedNose(eff.sculpt)).toEqual({});
    expect(paintedNose(eff.sculpt, { width: 0.3 })).toEqual({ nose: { profile: 0.5, width: 0.3 } });
    expect(validateAnimeSculpt({ noseShape: profile })).toEqual([]);
    expect(animeHeroEffective({ ...h, sculpt: { noseShape: 'round' } }).sculpt.noseShape).toBe('round');
    delete h.animeStyleResolved.noses;
    const old = animeHeroEffective(h);
    expect(old.sculpt.noseShape).toBe('pyramid');
    expect(paintedNose(old.sculpt)).toEqual({ nose: { profile: 0.5, width: 0.5 } });
    const build = options => animeHead({ ...options, preset: heroHeadPole(h), hair: 'none', paint: true });
    const a = build(old), b = build(eff);
    const layers = head => head.parts.face.paint.layers;
    const other = head => layers(head).filter(l => l.kind !== 'noseUnder');
    expect(layers(b).find(l => l.kind === 'noseUnder').profile).toBe(profile);
    expect(other(b)).toEqual(other(a));
    expect(heroFeatureAdvice(h, b.measures.features)).toEqual([]);
    for (const key of ['eyeLevel', 'stomion', 'mouthWidth']) {
      expect(b.measures.features[key]).toBe(a.measures.features[key]);
    }
    expect(b.measures.features.noseProjection).not.toBe(a.measures.features.noseProjection);
    const chin = head => compileLayered(head).vertices.filter(p => p[2] < -0.01);
    // Pin-local offsets are rounded to six decimals before reconstruction.
    const before = chin(a).flat(), after = chin(b).flat();
    expect(before.length).toBeGreaterThan(0);
    expect(after.length).toBe(before.length);
    expect(Math.max(...after.map((v, i) => Math.abs(v - before[i])))).toBeLessThan(0.000002);
    expect(Object.values(auditLayered(compileLayered(b))).every(r => r.pass)).toBe(true);
  }, 30000);

  it('keeps the classic default and validates the new sculpt words', () => {
    expect(ANIME_STYLE_DEFAULT).toBe('shonen-high');
    expect(validateAnimeSculpt({ finish: 'modern', fissureShape: 'petal' })).toEqual([]);
    expect(validateAnimeSculpt({ finish: 'unknown' })).toHaveLength(1);
  });

  it('keeps the stored first pass and respects an explicit light', () => {
    const hero = character('male');
    expect(animeHeroEffective(hero).sculpt.finish).toBe('modern-soft');
    const light = resolveCharacterLight({ hero });
    expect(light.highlight.Hair.kind).toBe('ring');
    expect(resolveCharacterLight({ hero, toon: { light: { highlight: false } } }).highlight).toBe(false);
    hero.animeStyleResolved.male.sculpt.finish = 'modern';
    expect(animeHeroEffective(hero).sculpt.finish).toBe('modern');
    expect(resolveCharacterLight({ hero }).highlight.Hair.kind).toBe('streak');
  });

  for (const style of ['modern-anime', 'shonen-high']) it(style + ' closes the play crown on its own grid', () => {
    const h = character('female', style, 'heroine');
    const a = animeHead({ ...animeHeroEffective(h), preset: heroHeadPole(h), grade: 'play', register: 'lowpoly' });
    const audit = auditLayered(compileLayered(a));
    expect(a.parts.hairFringe9).toBeDefined();
    expect(audit.hairCap.nonManifold).toBe(0);
    expect(Object.values(audit).every((r) => r.pass)).toBe(true);
  }, 30000);

  for (const style of ['z-fighter', 'shonen-high']) it(style + ' uses fitted locks without changing the face', () => {
    for (const [i, look] of ['heroine', 'lead', 'rival', 'stoic'].entries()) {
      const hero = character(i % 2 ? 'male' : 'female', style, look);
      hero.hair = { shapes: false };
      const eff = animeHeroEffective(hero);
      expect(eff.hair.fineLocks).toBe('sparse');
      expect(validateAnimeHair(eff.hair)).toEqual([]);
      const build = (h) => animeHead({ ...animeHeroEffective(h), preset: heroHeadPole(h), grade: 'play', paint: true });
      const recipe = build(hero);
      expect(recipe.parts.face.softContour).toBeUndefined();
      expect(recipe.parts.hairTempleR4.hairCrest).toBeDefined();
      expect(resolveCharacterLight({ hero, recipe }).highlight).toEqual(resolveCharacterLight({ hero }).highlight);
      expect(Object.values(auditLayered(compileLayered(recipe))).every(r => r.pass)).toBe(true);
      delete hero.animeStyleResolved.cuts;
      const before = build(hero);
      expect(before.parts.hairTempleR4).toBeUndefined();
      expect(recipe.parts.face.offsets).toEqual(before.parts.face.offsets);
      expect(recipe.parts.face.paint.layers).toEqual(before.parts.face.paint.layers);
    }
  }, 90000);

  it('keeps cut guides on the matching family and honours replacements', () => {
    const lead = character('male', 'modern-anime', 'lead');
    expect(animeHeroEffective(lead).hair.crownAccents).toBe('grow');
    expect(animeHeroEffective({ ...lead, hair: 'none' }).hair).toBe('none');
    expect(animeHeroEffective({ ...lead, hair: 'bob' }).hair.crownAccents).toBe('none');
    expect(animeHeroEffective({ ...lead, hair: { crownAccents: 'tuck' } }).hair.crownAccents).toBe('tuck');
    delete lead.animeStyleResolved.cuts;
    expect(animeHeroEffective(lead).hair.crownAccents).toBe('none');
  });

  it('keeps all six crown guides sealed at both budgets and under wind', () => {
    const h = character('male', 'modern-anime', 'lead'), eff = animeHeroEffective(h);
    for (const grade of ['play', undefined]) {
      const recipe = animeHead({ ...eff, preset: heroHeadPole(h), grade, hair: { ...eff.hair, spine: { wind: { R: 0.5, dir: 60 } } } });
      const locks = Object.keys(recipe.parts).filter(p => /^hairCrown[LR][012]$/.test(p));
      expect(locks).toHaveLength(6);
      const audit = auditLayered(compileLayered(recipe));
      for (const key of locks) {
        expect(Object.keys(recipe.parts[key].faces)).toHaveLength(grade ? 64 : 112);
        expect(audit[key].pass).toBe(true);
      }
    }
  }, 90000);

  it('keeps only the centre return and cheek points on sparse cuts', () => {
    for (const [i, look] of ['heroine', 'lead', 'rival', 'stoic'].entries()) {
      const h = character(i % 2 ? 'male' : 'female', 'modern-anime', look);
      const eff = animeHeroEffective(h);
      expect(eff.hair.fineLocks).toBe('sparse');
      for (const grade of [undefined, 'play']) {
        const head = animeHead({ ...eff, preset: heroHeadPole(h), grade });
        const keys = Object.keys(head.parts).filter(p => /^hair(?:Crown[LR][34]|Temple[LR][345]|Fringe(?:8|9|10))$/.test(p));
        const kept = ['hairTempleL4', 'hairTempleR4'];
        if (look !== 'rival') kept.push('hairFringe9');
        expect(keys.sort()).toEqual(kept.sort());
        if (grade === 'play') {
          const windy = animeHead({ ...eff, preset: heroHeadPole(h), grade, hair: { ...eff.hair, spine: { wind: { R: 0.4, dir: 60 } } } });
          for (const name of kept) {
            expect(windy.parts[name].faces).toEqual(head.parts[name].faces);
            expect(windy.parts[name].offsets).not.toEqual(head.parts[name].offsets);
          }
        }
      }
    }
  }, 60000);

  it('keeps fine locks optional, sealed and attached to their wind guides', () => {
    expect(validateAnimeHair({ fineLocks: true })).toEqual([]);
    expect(validateAnimeHair({ fineLocks: 'yes' })).toHaveLength(1);
    for (const [i, look] of ['heroine', 'lead', 'rival', 'stoic'].entries()) {
      const h = character(i % 2 ? 'male' : 'female', 'modern-anime', look), eff = animeHeroEffective(h);
      const build = (grade, hair) => animeHead({ ...eff, preset: heroHeadPole(h), grade, hair: { ...eff.hair, fineLocks: true, ...hair } });
      const still = build(), play = build('play'), wind = build('play', { spine: { wind: { R: 0.4, dir: 60 } } });
      const off = build('play', { fineLocks: false });
      const keys = Object.keys(still.parts).filter(p => /^hair(?:Crown[LR][34]|Temple[LR][45])$/.test(p));
      expect(keys).toHaveLength(8);
      const audit = auditLayered(compileLayered(wind));
      for (const key of keys) {
        expect(off.parts[key]).toBeUndefined();
        expect(Math.max(...Object.values(play.parts[key].hairCrest))).toBe(1);
        expect(wind.parts[key].hairCrest).toEqual(play.parts[key].hairCrest);
        expect(Object.keys(still.parts[key].faces)).toHaveLength(112);
        expect(Object.keys(play.parts[key].faces)).toHaveLength(64);
        expect(wind.parts[key].faces).toEqual(play.parts[key].faces);
        expect(wind.parts[key].offsets).not.toEqual(play.parts[key].offsets);
        expect(audit[key].pass).toBe(true);
      }
      expect(still.parts.face.offsets).toEqual(build(undefined, { fineLocks: false }).parts.face.offsets);
    }
  }, 90000);

  it('fits secondary locks to their guides and carries them through wind', () => {
    const hero = character('female', 'modern-anime', 'heroine');
    const eff = animeHeroEffective(hero);
    const build = (hair, grade) => animeHead({ ...eff, preset: heroHeadPole(hero), grade, hair: { ...eff.hair, fineLocks: true, ...hair } });
    const still = build({}), wind = build({ spine: { wind: { R: 0.6, dir: 90 } } });
    const play = build({}, 'play');
    for (const name of ['hairFringe8', 'hairFringe9', 'hairFringe10', 'hairTempleL3', 'hairTempleR3']) {
      expect(Object.keys(still.parts[name].faces)).toHaveLength(112);
      expect(Object.keys(play.parts[name].faces)).toHaveLength(64);
      expect(wind.parts[name].faces).toEqual(still.parts[name].faces);
      expect(wind.parts[name].offsets).not.toEqual(still.parts[name].offsets);
    }
    expect(still.parts.hairFringe9.veil).toBe('fringe');
    expect(still.parts.hairTempleR3.veil).toBeUndefined();
    expect(Object.values(auditLayered(compileLayered(wind))).every((r) => r.pass)).toBe(true);
    const edited = build({ locks: { 'fringe-4': { tx: 0.02 } } });
    expect(edited.parts.hairFringe9).toBeUndefined();
    expect(edited.parts.hairFringe8).toBeDefined();
    expect(build({ style: 'hime' }).parts.hairFringe8).toBeUndefined();
  }, 90000);

  it('shades the same lock tones after the character light is serialized', () => {
    const hero = character('male', 'modern-anime', 'lead');
    const recipe = animeHead({ ...animeHeroEffective(hero), preset: heroHeadPole(hero), grade: 'play' });
    const mesh = compileLayered(recipe), light = resolveCharacterLight({ hero, recipe });
    const fills = (light) => characterLitPieces(mesh, { light, palette: recipe.palette })
      .filter((p) => p.part.startsWith('hair')).flatMap((p) => p.soft ?? [p.fill]);
    const tones = fills(light);
    expect(new Set(tones).size).toBeGreaterThan(24);
    expect(fills(JSON.parse(JSON.stringify(light)))).toEqual(tones);
  }, 30000);

  it('applies the iris dial once on the new lenses only, with no extra triangles', () => {
    for (const style of ['shonen-high', 'modern-anime']) {
      const h = character('male', style), eff = animeHeroEffective(h);
      const irisAt = (iris, options) => {
        const r = animeRecipe({ preset: heroHeadPole(h), face: { ...eff.face, iris }, sculpt: eff.sculpt });
        return buildAnime(r, { ...options, sculpt: r.sculpt, weld: true }).parts.iris;
      };
      for (const options of [{}, { coarse: true, budget: 'game' }, { paint: {} }]) {
        const a = irisAt(1, options), b = irisAt(1.1, options);
        expect(a.length).toBeGreaterThan(0);
        expect(a.length).toBe(b.length);
        expect(b.every(Number.isFinite)).toBe(true);
        expect(a.some((x, i) => x !== b[i])).toBe(style === 'modern-anime');
      }
    }
  }, 30000);

  for (const cast of ['male', 'female']) it(cast + ' closes and keeps its painted iris finish through the texture cache', () => {
    const h = character(cast), eff = animeHeroEffective(h);
    const a = animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true });
    expect(heroFeatureAdvice(h, a.measures.features)).toEqual([]);
    expect(Object.values(auditLayered(compileLayered(a))).every((v) => v.pass)).toBe(true);
    const p = a.parts.face.paint, classic = structuredClone(p);
    expect(p.layers.find((l) => l.kind === 'iris').modern).toBe(true);
    delete classic.layers.find((l) => l.kind === 'iris').modern;
    expect(faceTexture(p, a.palette).url).not.toBe(faceTexture(classic, a.palette).url);
    const shut = animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true, expression: 'blink' }).parts.face.paint.layers.map(l => l.kind);
    expect(shut).toContain('lid');
    expect(shut.some(k => ['iris', 'sclera', 'pupil', 'catch', 'ink'].includes(k))).toBe(false);
  }, 30000);

  it('tracks a sloped lash and keeps the same shadow through a cropped atlas tile', () => {
    // A sloping upper lid above a fixed iris. At y=160 only the right
    // corner is still in shadow. The crop starts below the lid on the left.
    const tris = (coords) => coords.map((v, i) => (i % 2 ? 512 - v : v) * 8);
    const layers = [
      { kind: 'sclera', soft: true, tris: tris([40,100, 220,150, 220,240, 40,100, 220,240, 40,240]) },
      { kind: 'iris', modern: true, tris: tris([90,110, 170,110, 170,240, 90,110, 170,240, 90,240]) },
    ];
    const rect = [50, 154, 164, 70];
    const atlas = faceAtlas({ layers }, [{ layers, rect }]);
    // The project encoder writes one unfiltered RGB IDAT.
    const png = Buffer.from(atlas.url.split(',')[1], 'base64');
    const start = png.indexOf('IDAT') + 4;
    const pixels = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)));
    const row = (x, y, width) => {
      const i = y * (atlas.w * 3 + 1) + 1 + x * 3;
      return pixels.subarray(i, i + width * 3);
    };
    expect(row(60, 160, 1)[0]).toBeGreaterThan(row(205, 160, 1)[0] + 30);
    expect(row(130, 218, 1)[1]).toBeGreaterThan(row(130, 165, 1)[1] + 50);
    const [[x, y]] = atlas.at;
    for (let j = 0; j < rect[3]; j++) {
      expect(row(x, y + j, rect[2]).equals(row(rect[0], rect[1] + j, rect[2]))).toBe(true);
    }
  });

  it('moves painted shadows with the key and omits the fringe shadow on bare heads', () => {
    const hero = { ...character('female', 'modern-anime', 'heroine'), sculpt: { noseShape: 'wedge' } };
    const light = resolveCharacterLight({ hero: { ...hero, painterly: true } });
    const build = (options) => {
      const recipe = animeHead({ ...animeHeroEffective(hero), preset: heroHeadPole(hero), paint: true, ...options });
      const mesh = compileLayered(recipe);
      // Flat, forward normals isolate the authored boundaries from ordinary N·L.
      const normals = mesh.faces.map((tri) => tri.map(() => [0, 1, 0]));
      return (side, soft = light.soft) => characterLitPieces(mesh, {
        normals, palette: recipe.palette,
        light: { ...light, soft, toLight: [side * 0.45, 0.72, 0.53], shade: { Skin: '#ab7755' } },
      }).filter((c) => c.part === 'face' && c.fill === '#ab7755').flatMap((c) => c.refs.map((r) => r.p));
    };
    const forehead = ([x, y, z]) => Math.abs(x) < 0.045 && y > 0.06 && z > 0.07;
    const shade = build({});
    for (const side of [-1, 1]) {
      const points = shade(side);
      expect(points.some(forehead)).toBe(true);
      expect(points.some(([, y, z]) => z < -0.034 && y > 0.055)).toBe(true);
      const nose = points.filter(([x, y, z]) => Math.abs(x) < 0.012 && y > 0.08 && z > 0.013 && z < 0.035);
      const cheek = points.filter(([x, y, z]) => Math.abs(x) > 0.04 && y > 0.05 && z > 0.015 && z < 0.045);
      for (const region of [nose, cheek]) expect(region.reduce((sum, [x]) => sum + side * x, 0)).toBeLessThan(0);
    }
    expect(shade(1, 0)).toHaveLength(0);
    expect(build({ hair: 'none' })(1).some(forehead)).toBe(false);
  }, 60000);

  // Measure the actual painted aperture on both sides. Each vertical cut
  // intersects triangles of the eye white, including the part behind the iris.
  for (const [cast, previous, leaf] of [['female', 'petal', 'leaf'], ['male', 'hooded', 'leaf-hooded']]) {
    it(cast + ' lowers the inner corner while retaining the outer wall', () => {
      const h = character(cast), eff = animeHeroEffective(h);
      const wall = cast === 'female' ? 'leaf-wall' : 'hooded-wall';
      const taper = cast === 'female' ? 'leaf-taper' : 'hooded-taper';
      expect(eff.sculpt.fissureShape).toBe(taper);
      const aperture = (fissureShape, lidFlat = eff.sculpt.lidFlat) => {
        const a = animeHead({ ...eff, preset: heroHeadPole(h), hair: 'none', paint: true, sculpt: { ...eff.sculpt, fissureShape, lidFlat } });
        return Object.fromEntries(a.parts.face.paint.layers.map((l) => [l.kind, l.tris]));
      };
      const before = aperture(previous).sclera, after = aperture(leaf).sclera;
      const old = aperture(wall), next = aperture(taper), current = old.sclera;
      const steep = aperture(taper, 0).sclera;
      const height = (...args) => {
        const [bottom, top] = slice(...args);
        return top - bottom;
      };
      const slice = (tris, side, fraction) => {
        const xs = tris.filter((_, i) => i % 2 === 0);
        const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
        const eye = xs.map((x) => side * (x - middle)).filter((x) => x > 0);
        const cut = middle + side * (Math.min(...eye) + fraction * (Math.max(...eye) - Math.min(...eye)));
        const ys = [];
        for (let i = 0; i < tris.length; i += 6) for (const j of [0, 2, 4]) {
          const a = i + j, b = i + (j + 2) % 6;
          if ((tris[a] > cut) === (tris[b] > cut)) continue;
          const t = (cut - tris[a]) / (tris[b] - tris[a]);
          ys.push(tris[a + 1] + t * (tris[b + 1] - tris[a + 1]));
        }
        return [Math.min(...ys), Math.max(...ys)];
      };
      for (const side of [-1, 1]) {
        const centre = height(current, side, 0.5);
        // The horizontal run reaches farther toward the nose without
        // lifting the lower lid or changing the temple half.
        const [lo, hi] = slice(next.sclera, side, 0.3);
        const [oldLo, oldHi] = slice(steep, side, 0.3);
        expect(Math.abs(lo - oldLo)).toBeLessThan(2);
        expect((hi - oldHi) / centre).toBeGreaterThan(0.04);
        expect((hi - oldHi) / centre).toBeLessThan(0.2);
        const tip = (tris) => {
          const [lo, hi] = slice(tris, side, 0.01);
          return (lo + hi) / 2;
        };
        const shift = (tip(current) - tip(next.sclera)) / centre;
        expect(shift).toBeGreaterThan(0.10);
        expect(shift).toBeLessThan(0.22);
        for (const at of [0.5, 0.83, 0.95]) {
          const prior = slice(current, side, at);
          slice(next.sclera, side, at).forEach((y, i) => expect(Math.abs(y - prior[i])).toBeLessThan(2));
        }
        const iris = (paint) => paint.iris.filter((_, i) => i % 2 === 0).map((x) => side * (x - 2048)).filter((x) => x > 0);
        expect(Math.min(...iris(next))).toBeLessThan(Math.min(...iris(old)));
        expect(Math.max(...iris(next))).toBeCloseTo(Math.max(...iris(old)), 0);
        // The new shoulder keeps the opening tall far beyond the iris.
        for (const at of [0.2, 0.5]) {
          expect(height(current, side, at) / height(after, side, at)).toBeCloseTo(1, 1);
        }
        expect(height(current, side, 0.95)).toBeGreaterThan(1.35 * height(after, side, 0.95));
        for (const at of [0.2, 0.5, 0.83]) {
          const ratio = height(after, side, at) / height(before, side, at);
          if (at === 0.83) { expect(ratio).toBeGreaterThan(1.16); expect(ratio).toBeLessThan(1.25); }
          else expect(Math.abs(ratio - 1)).toBeLessThan(0.02);
        }
      }
    }, 30000);
  }
});

describe('hair fasteners', () => {
  for (const [cast, look, cut] of [['male', 'lead', 'textured-crop'], ['female', 'heroine', 'bell-cut']]) {
    it('bandana can sit above or beneath the fringe on the ' + cut, () => {
      const hero = character(cast, 'modern-anime', look);
      const draw = (hair, grade) => animeHead({ ...animeHeroEffective({ ...hero, hair }), preset: heroHeadPole(hero), grade });
      for (const grade of ['play', undefined]) {
        const head = draw([cut, 'bandana'], grade), loose = draw(cut, grade);
        const fringe = Object.keys(loose.parts).find(k => /^hair(Form)?Fringe/.test(k));
        expect(head.parts[fringe].offsets).not.toEqual(loose.parts[fringe].offsets);
        expect(head.parts.bandanaWrap.group).toBe('Bandana');
        expect(head.parts.bandanaKnot).toBeDefined();
        const under = draw([cut, 'bandana-under'], grade);
        expect(under.parts.bandanaWrap.offsets).not.toEqual(head.parts.bandanaWrap.offsets);
        expect(under.parts.bandanaKnot).toEqual(head.parts.bandanaKnot);
        expect(under.parts[fringe].offsets).not.toEqual(head.parts[fringe].offsets);
        expect(under.parts.face.offsets).toEqual(loose.parts.face.offsets);
        expect(Object.values(auditLayered(compileLayered(under))).every(r => r.pass)).toBe(true);
        expect(head.parts.face.offsets).toEqual(loose.parts.face.offsets);
        expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
      }
    }, 30000);
  }
  it('can wear glasses with a pinned bell cut', () => {
    const head = animeHead({ hair: ['bell-cut', 'clasp'], eyewear: 'roundGlasses', grade: 'play', paint: true });
    expect(head.parts.frameRimR).toBeDefined();
    expect(head.parts.claspUpper).toBeDefined();
  });
  it('composes one fastener at a time and restores the loose cut', () => {
    expect(validateAnimeHair({ fastener: 'pins' })).toHaveLength(1);
    const hair = (...words) => animeHeroEffective({ ...character('female', 'modern-anime', 'heroine'), hair: ['bell-cut', ...words] }).hair;
    expect(hair('ribbon', 'clasp')).toEqual(hair('clasp'));
    const draw = (...words) => animeHead({ hair: hair(...words), grade: 'play' });
    expect(draw('ribbon', { fastener: false }).parts).toEqual(draw().parts);
  });
  for (const [word, part, section] of [
    ['ribbon', 'ribbonKnot', 'hairFormBackC'],
    ['clasp', 'claspUpper', 'hairFormSideR'],
    ['hairband', 'bandArch', 'hairFormSideL'],
  ]) it(word + ' changes the hair itself at both budgets', () => {
    const hero = character('female', 'modern-anime', 'heroine');
    const loose = animeHeroEffective(hero), eff = animeHeroEffective({ ...hero, hair: word });
    expect(validateAnimeHair(eff.hair)).toEqual([]);
    for (const grade of ['play', undefined]) {
      const draw = spec => animeHead({ ...spec, preset: heroHeadPole(hero), grade });
      const head = draw(eff), base = draw(loose);
      expect(head.parts[part]).toBeDefined();
      expect(head.parts[section].offsets).not.toEqual(base.parts[section].offsets);
      if (word === 'clasp') expect(head.parts.hairFormSideL).toEqual(base.parts.hairFormSideL);
      expect(animeFaceZoneWarnings(head.hairCoverage, eff.hair)).toEqual([]);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
  }, 30000);
});

describe('hair arrangements', () => {
  const hero = character('female', 'modern-anime', 'heroine');
  const draw = (hair, grade) => animeHead({ ...animeHeroEffective({ ...hero, hair }), preset: heroHeadPole(hero), grade });

  it('selects one arrangement and can release it without losing a fastener', () => {
    expect(validateAnimeHair({ arrangement: 'unknown' })).toHaveLength(1);
    const resolve = hair => animeHeroEffective({ ...hero, hair }).hair;
    expect(resolve(['twin-buns', 'low-ponytail'])).toEqual(resolve(['low-ponytail']));
    const restored = draw(['hairband', 'high-bun', { arrangement: false }], 'play');
    expect(restored.parts).toEqual(draw('hairband', 'play').parts);
  });

  for (const [word, part] of [
    ['high-ponytail', 'hairTailFall'], ['low-ponytail', 'hairTailFall'],
    ['twin-tails', 'hairTailFallL'], ['half-up', 'hairTailFall'],
    ['high-bun', 'hairBun'], ['twin-buns', 'hairBunL'], ['topknot', 'hairKnotTip'],
  ]) it(word + ' gathers a fitted cut and preserves the fringe at both budgets', () => {
    const hair = ['bell-cut', word, 'ribbon'];
    expect(validateAnimeHair(hair)).toEqual([]);
    for (const grade of ['play', undefined]) {
      const head = draw(hair, grade);
      expect(head.parts[part]).toBeDefined();
      expect(head.parts.hairTail).toBeUndefined();
      expect(!!head.parts.hairFormBackC).toBe(word === 'half-up');
      expect(head.parts.hairFormFringeA.offsets).toEqual(draw('bell-cut', grade).parts.hairFormFringeA.offsets);
      const knots = Object.keys(head.parts).filter(k => k.startsWith('ribbonKnot'));
      expect(knots).toHaveLength(word.startsWith('twin-') ? 2 : 1);
      expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
    }
  }, 30000);
});

describe('arrangements on short cuts', () => {
  it('uses the fitted topknot alone even on an action register', () => {
    const hero = { ...character('male', 'z-fighter', 'lead'), hair: 'topknot' };
    const head = animeHead({ ...animeHeroEffective(hero), preset: heroHeadPole(hero), grade: 'play' });
    expect(head.parts.hairKnotTip).toBeDefined();
    // The action silhouette uses carrots. Its independent pair of sideburns
    // still uses the curved lock primitive after the scalp is gathered.
    expect(head.parts.hairFringe1).toBeDefined();
    expect(Object.keys(head.parts).filter(k => /^hair(Peel|Carrot|Pepper|Banana)/.test(k))).toEqual(['hairBanana0', 'hairBanana1']);
    const clean = animeHead({ ...animeHeroEffective({ ...hero, hair: ['topknot', { sideburns: false }] }), preset: heroHeadPole(hero), grade: 'play' });
    expect(Object.keys(clean.parts).some(k => /^hair(Peel|Carrot|Pepper|Banana)/.test(k))).toBe(false);
    expect(Object.values(auditLayered(compileLayered(head))).every(r => r.pass)).toBe(true);
  });
  it('lets the tail swing while the binding stays put', () => {
    const hero = character('male', 'modern-anime', 'lead');
    const build = spine => animeHead({ ...animeHeroEffective({ ...hero, hair: ['textured-crop', 'high-ponytail', { spine }] }), preset: heroHeadPole(hero), grade: 'play' });
    const still = build(false), wind = build({ wind: { R: .5, dir: 60 } });
    expect(wind.parts.tieCuff).toEqual(still.parts.tieCuff);
    expect(wind.parts.hairTailFall.faces).toEqual(still.parts.hairTailFall.faces);
    expect(wind.parts.hairTailFall.offsets).not.toEqual(still.parts.hairTailFall.offsets);
    expect(Object.values(auditLayered(compileLayered(wind))).every(r => r.pass)).toBe(true);
  });
});
