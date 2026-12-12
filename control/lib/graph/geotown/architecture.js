// A town's facade follows its programme and lot. The separate stream only
// varies the depth and trim; it never rolls a plot, a shop or a doorway.
import { streamOf } from '../city/plan/dice.js';

export function frontageOf(plot, kit, seed) {
  if (!kit || kit.L.vocab.mass !== 'block' || kit.L.vocab.tiers || kit.L.vocab.opening !== 'rect') return null;
  const isShop = !!kit.front.shop;
  // Unlike the ends of house rows, the flanks of shop rows face the cross
  // street directly. Do not open windows on the neighbour's party wall.
  const turns = isShop && plot.kind === 'shops'
    ? ['left', 'right'].filter((s, i) => plot.corner === ['start', 'end'][i] || plot.corner === 'both') : [];
  const width = plot.house.env[2] - plot.house.env[0];
  const family = turns.length ? 'corner-shop' : isShop ? (width < 7.7 ? 'shop-house' : 'broad-shop')
    : ['apartments', 'lowrise'].includes(plot.kind) ? 'walk-up'
      : plot.kind === 'houses' ? 'house' : null;
  if (!family) return null;
  const R = streamOf(seed, 'town-frontage', plot.pair ?? plot.id);
  const base = { 'corner-shop': 0.19, 'shop-house': 0.16, 'broad-shop': 0.13, 'walk-up': 0.20, house: 0.105 }[family];
  const depth = Math.round((base + (R() - 0.5) * 0.06) * 1000) / 1000;
  const cap = family === 'corner-shop' ? 0.15 + 0.06 * R() : family === 'walk-up' ? 0.10 + 0.05 * R() : 0;
  return { family, turns, depth, cap };
}
