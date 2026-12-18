import { STADIUM_CROWD, STADIUM_APRONS } from './stadium-words.js';

const r3 = (v) => Math.round(v * 1000) / 1000;

/** The bowl's words as bowl.js takes them: the tiers' rows, treads and rises, the colours with the apron's. */
export function bowlOf(S) {
  const b = S.bowl, rise = b.rise ?? 0.42;
  const tiers = b.rows.map((rows, i) => ({ rows, tread: 0.82, rise: r3(i === 0 ? rise : Math.min(0.7, rise + 0.12)) }));
  return { shape: b.shape, segs: 96, gap: b.gap, tiers, concourse: 3, boxes: 3.2, roof: b.roof, facade: b.facade, crowd: b.crowd, open: b.open, apron: b.apron, screens: b.screens, landmark: b.landmark, seed: S.seed, colours: { ...S.colours, crowd: STADIUM_CROWD, apron: S.colours.apron ?? STADIUM_APRONS[b.apron] } };
}
