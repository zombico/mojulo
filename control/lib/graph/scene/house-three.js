import { worldToSand } from '../polygonizer/house-light.js';

// Three's standard diffuse BRDF divides irradiance by pi. Convert unit
// Lambert gains here, in the Y-up adapter, including ground hemisphere.
export function applyHouseLight(key, sky, { toLight, house }, distance = 8) {
  const { ambient, bounce } = house;
  key.position.set(...worldToSand(toLight)).multiplyScalar(distance);
  key.color.setRGB(...house.key);
  sky.color.setRGB(...ambient);
  sky.groundColor.setRGB(...ambient.map((x, i) => x + bounce[i]));
  sky.intensity = key.intensity = Math.PI;
}
