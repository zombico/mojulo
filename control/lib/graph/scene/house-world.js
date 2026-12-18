// Authoring boundary. The cube's paint is solved at its reference hour.
// Relighting changes the incident light and air, never the pigment.
import { readGeocube, cubeSpecOf } from '../era/geocube.js';
import { cubeLight } from '../era/cube-light.js';
import { hourAir, readHour } from '../era/geocube-hours.js';
import { geocubeCastLight } from '../era/cast-light.js';
import { displayToLinear, decodeSrgb } from '../color-theorist/light.js';
import { houseRegister } from './house-register.js';
import { display, floorBounce } from '../polygonizer/house-light.js';
import { sceneHouseLight } from './house-context.js';

export function houseWorld(spec, { hour, register } = {}) {
  const cube = typeof spec === 'string' || spec.from ? readGeocube(spec) : spec;
  const solve = cubeLight(cube, { hour: hour === undefined ? undefined : readHour(hour) });
  const air = hourAir(cube, solve.hour);
  const cast = geocubeCastLight(cube);
  const bases = solve.linearBases;
  const light = sceneHouseLight({
    cast,
    overrides: {
      toLight: solve.sun.dir,
      key: solve.sun.linear,
      ambient: solve.ambient.linear,
      bounce: floorBounce(bases.floor, solve.sun.linear, solve.ambient.linear),
    },
  });
  // Keep legacy cast consumers on the same hour as the linear renderer.
  light.from = { ...cast.from, hour: solve.hour, key: air.H.moonlit ? 'moon' : 'sun' };
  light.cast = Object.fromEntries(Object.entries(light.house).map(([key, v]) => [key, v.map(display)]));
  light.rim = [...air.dome.horizon.map((v) => v / 255), ...cast.rim.slice(3)];
  const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  light.ambient = luma(light.cast.ambient);
  light.diffuse = luma(light.cast.key);
  const linear = (a) => a.map((v) => decodeSrgb(v / 255));
  return {
    id: cube.id,
    hour: solve.hour,
    bases,
    light,
    register: houseRegister(cube, register),
    air: {
      zenith: linear(air.dome.zenith),
      horizon: linear(air.dome.horizon),
      fog: displayToLinear(air.fog.color),
      density: air.fog.density,
    },
    rim: cast.rim.slice(3),
    night: air.H.night,
  };
}

// Inherit the recipe's own cube through the same reader used by the World
// for terrain, ink and contrast. Explicit lamps and shots retain precedence.
export function worldHouseLight(manifest, options, readCube = readGeocube) {
  const request = options.houseLighting === true ? {} : options.houseLighting;
  const spec = request.geocube ?? cubeSpecOf(manifest) ?? manifest.hero?.geocube;
  const input = { ...request, light: options.light ?? request.light };
  if (spec != null && !input.light && !input.shot && !input.cast && !input.unshaded) {
    input.cast = houseWorld(readCube(spec), { hour: request.hour ?? manifest.hour }).light;
  }
  return sceneHouseLight(input);
}
