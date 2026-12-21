import { describe, it, expect } from 'vitest';
import { newScene } from './form.js';
import { resolveLight } from './light.js';
import { paintPicture } from './painter.js';
import { readEmphasis } from './emphasis.js';

const scene = newScene({ w: 96, h: 64, horizon: 32, eye: 2, scale: 1 });
scene.ground({ albedo: '#b0704c' });
const rock = scene.stand([[24,12], [72,12], [72,48], [24,48]], { name: 'rock', albedo: '#986343' });
const plate = resolveLight(scene, { az: -80, el: 25 });
const paint = emphasis => paintPicture(scene, plate, { seed: 3, emphasis });

describe('named emphasis', () => {
  it('keeps neutral paint byte-identical and leaves the plate reusable', () => {
    const before = paint();
    paint({ subject: 'rock', quiet: .6, warmth: .7 });
    expect(Buffer.from(before.rgb).compare(Buffer.from(paint({ subject: rock.id }).rgb))).toBe(0);
  });
  it('reads the sign of a change after the strokes land', () => {
    const read = lift => readEmphasis(scene, plate, paint({ subject: 'rock', lift }), rock.id);
    expect(read(1).deltaL).toBeGreaterThan(read(-1).deltaL + .2);
  });
  it("can reserve a local correction after quieting the rest", () => {
    const base = { subject: "rock", quiet: .5 };
    const read = e => readEmphasis(scene, plate, paint(e), rock.id).deltaL;
    expect(read([base])).toBe(read(base));
    expect(read([base, { subject: rock.id, lift: .7 }])).toBeGreaterThan(read(base) + .07);
  });
  it('rejects misspellings, ambiguous names and invalid ranges', () => {
    for (const emphasis of [{ subject: 'roc' }, { subject: 'rock', quiet: 2 }, { subject: 'rock', warm: 1 }])
      expect(() => paint(emphasis)).toThrow(/emphasis/);
    expect(() => readEmphasis({ standers: [rock, rock] }, plate, paint(), 'rock')).toThrow(/unique/);
  });
  it('reports missing evidence for a hidden subject', () => {
    const hidden = { ...plate, seen: { owner: new Uint32Array(plate.w * plate.h) } };
    expect(readEmphasis(scene, hidden, paint(), 'rock')).toMatchObject({ pixels: 0, pairs: 0, separation: null, deltaL: null });
  });
});
