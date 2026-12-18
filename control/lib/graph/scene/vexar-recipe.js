// Serializable authoring contract shared by the tool gate and both renderers.
import { composeDepiction } from './house-frame.js';
import { portraitPresets, portraitSettings } from './portrait-settings.js';
import { packDepiction } from './depiction.js';

const record = (x) => x && typeof x === 'object' && !Array.isArray(x);
const name = (x) => (x === 'afterglow' ? 'anime' : x);
export function readVexar(input) {
  if (input === undefined || typeof input === 'boolean') return input;
  if (!record(input)) throw Error('vexar expects true, false or a depiction recipe');
  for (const k of Object.keys(input))
    if (!['depiction', 'portrait', 'separation'].includes(k)) throw Error('Unknown vexar setting ' + k);
  const { depiction, separation, portrait } = input;
  if (typeof depiction !== 'string' && !record(depiction))
    throw Error('vexar.depiction needs a treatment or role map');
  const choice =
    typeof depiction === 'string'
      ? name(depiction)
      : Object.fromEntries(
          Object.entries(depiction).map(([k, v]) => {
            if (v == null) throw Error('Invalid depiction for ' + k);
            return [k, name(v)];
          }),
        );
  const roles = composeDepiction({}, {}, choice).roles;
  packDepiction(roles, 0, separation);
  const result = { depiction: roles, separation: separation ?? 0.88 };
  if (portrait !== undefined) {
    if (roles.cast !== 'cels' || !record(portrait))
      throw Error('vexar.portrait requires Cels cast and a region map');
    const regions = Object.fromEntries(
      Object.entries(portrait).map(([k, v]) => {
        if (typeof v !== 'string') return [k, v];
        if (!Object.hasOwn(portraitPresets, k) || !Object.hasOwn(portraitPresets[k], v))
          throw Error('Invalid portrait preset ' + k + '.' + v);
        return [k, portraitPresets[k][v]];
      }),
    );
    result.portrait = portraitSettings(regions);
  }
  return result;
}

// Supply the returned register directly to createHouseRenderer's draw function.
// The world owns its illumination. Drawing changes do not replace the frame.
export function vexarRegister(register, input) {
  const settings = readVexar(input);
  if (!settings || settings === true) return register;
  return { ...register, width: 1, ...settings };
}
