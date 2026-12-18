// Native rig colours are linear RGB8. Recolour a copy once per hero,
// before the clip player moves it. Leave animation and skinning buffers intact.
import { encodeSrgb, decodeSrgb } from '../color-theorist/light.js';
import { colourPass } from '../scene/vexar-baked.js';
const lut = (fn) => Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * fn(i / 255)));
const display = lut(encodeSrgb),
  linear = lut(decodeSrgb);
export function drawFilmFigure(fig, settings) {
  const cast = colourPass(settings, 'cast'),
    prop = colourPass(settings, 'props');
  if (!cast && !prop) return fig;
  const tint = (part, pass) => {
    if (!pass || !part?.col) return part;
    const data = Buffer.from(part.col, 'base64');
    for (let i = 0; i < data.length; i++) data[i] = display[data[i]];
    for (let i = 0; i < data.length; i += 3) pass(data, i);
    for (let i = 0; i < data.length; i++) data[i] = linear[data[i]];
    return { ...part, col: data.toString('base64') };
  };
  return {
    ...fig,
    parts: fig.parts.map((p) => tint(p, cast)),
    ...(Array.isArray(fig.props) ? { props: fig.props.map((p) => tint(p, prop)) } : {}),
  };
}
