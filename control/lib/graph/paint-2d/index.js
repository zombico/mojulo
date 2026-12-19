// Browser-safe 2D paint API. Hosts may keep the brush and deposit independently.
import { newBrush, dipBrush, dragBrush, brushLevel, strokeEnvelope } from './reservoir.js';
import { paperGrain, readParchment } from './paper.js';
import { MEDIA } from './materials.js';
import { readInk, settleInk } from './pigment.js';
import { wickInk } from './capillary.js';
export { newBrush, dipBrush, dragBrush, brushLevel, strokeEnvelope, paperGrain, readInk, settleInk, wickInk };
export { STOCKS, MEDIA } from './materials.js';

export function readPainting(recipe) {
  if (!recipe || typeof recipe !== 'object' ||
      Object.keys(recipe).some(k => !['brush','paper','ink','commands'].includes(k)) ||
      !Array.isArray(recipe.commands) || recipe.commands.length > 256) throw Error('painting takes brush, paper, ink and up to 256 commands');
  const paper = readParchment(recipe.paper ?? true);
  const ink = readInk(recipe.ink ?? { medium: 'carbon' });
  if (!paper || !ink?.medium) throw Error('painting requires paper and an ink medium');
  const brush = recipe.brush?.version !== undefined ? recipe.brush : newBrush(recipe.brush);
  brushLevel(brush);
  let length = 0;
  for (const cmd of recipe.commands) {
    if (!cmd || typeof cmd !== 'object') throw Error('Expected a dip or stroke');
    if (Object.hasOwn(cmd, 'dip')) {
      if (Object.keys(cmd).length !== 1) throw Error('A dip is a separate command');
      dipBrush(brush, cmd.dip);
    } else {
      if (Object.keys(cmd).some(k => !['points','width','seed','pressure','profile'].includes(k)) ||
          (cmd.pressure !== undefined && (!Number.isFinite(cmd.pressure) || cmd.pressure < 0 || cmd.pressure > 1))) throw Error('Invalid stroke command');
      strokeEnvelope(cmd);
      for (let i = 1; i < cmd.points.length; i++) {
        const [x,y] = cmd.points[i], [u,v] = cmd.points[i-1];
        length += Math.hypot(x-u,y-v);
      }
    }
  }
  if (length * brush.pigment.length > 6000000) throw Error('Painting exceeds travel budget');
  return { brush, paper, ink, commands: recipe.commands };
}

// One wet layer. Settle once at bake time; repainting never consumes the brush.
export function finishPainting(surface, deposit, ink) {
  const medium = MEDIA[ink.medium];
  const { mass } = wickInk(surface, deposit, ink, { deposited: true, wetness: medium.wetness, steps: medium.wetness ? 32 : 0 });
  const { opacity } = settleInk(surface, ink, mass);
  const color = medium.color.slice(1).match(/../g).map(c => parseInt(c,16));
  const rgb = new Uint8ClampedArray(surface.rgb.length);
  for (let i = 0; i < opacity.length; i++) for (let c = 0; c < 3; c++) {
    rgb[3*i+c] = surface.rgb[3*i+c]*(1-opacity[i]) + color[c]*opacity[i];
  }
  return rgb;
}

export function paint2D(recipe) {
  const { brush, paper, ink, commands } = readPainting(recipe);
  const surface = paperGrain(paper, { fibres: true });
  const deposit = new Float64Array(surface.w * surface.h);
  let state = brush;
  for (const cmd of commands) {
    if (cmd.dip !== undefined) state = dipBrush(state, cmd.dip);
    else {
      state = dragBrush(state, surface, cmd, { target: deposit }).state;
    }
  }
  return { state, deposit, w: surface.w, h: surface.h, rgb: finishPainting(surface, deposit, ink) };
}
