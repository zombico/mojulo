import { it, expect } from 'vitest';
import { sceneHouseLight } from './house-context.js';
import { liveRoomGrid } from './room-grid.js';
import { FLAT_LIGHT, DEFAULT_LIGHT, houseLight } from '../polygonizer/vexar.js';
import { resolveWorldScene } from '../worlds/world-scene.js';

const form = {
  room: {
    ambient: [0.03, 0.04, 0.05],
    lights: [
      { at: [0, 2, 0], radius: 4, key: [1, 2, 3] },
      { at: [0, 8, 0], radius: 3, key: [50, 50, 50] },
    ],
  },
};
const shot = {
  subject: [2, 0, 1],
  key: { pos: [2, 0, 3], energy: 300, color: '#ff0000' },
  fill: { energy: 90, color: '#ffffff' },
};
it('preserves export and explicit lighting before shot and room', () => {
  expect(sceneHouseLight({ unshaded: true, light: DEFAULT_LIGHT, shot })).toBe(FLAT_LIGHT);
  const light = houseLight(undefined, { key: [0.1, 0.2, 0.3] });
  expect(sceneHouseLight({ light, shot, form }).house).toEqual(light.house);
  const film = sceneHouseLight({ shot, form });
  expect(film.toLight).toEqual([0, 0, 1]);
  expect(film.house.key).toEqual([1, 0, 0]);
  const room = sceneHouseLight({ form });
  expect(room.toLight).toEqual([0, 1, 0]);
  expect(room.house.key).toEqual([1 / 16, 2 / 16, 3 / 16]);
  expect(room.lamps).toHaveLength(2);
  expect(sceneHouseLight({ form, at: [0, 30, 0] }).house.key).toEqual([0, 0, 0]);
});
it('respects solved land and portrait lights and falls back to studio', () => {
  const portrait = {
    rig: {
      key: { color: '#00ff00', intensity: 1, toLight: [1, 0, 0] },
      fill: { sky: '#eeeeee', ground: '#aabbcc', intensity: 0.3 },
    },
  };
  expect(sceneHouseLight({ portrait }).house.key).toEqual([0, 1, 0]);
  const land = { sun: [0, 0, 1], light: { sun: [1, 0.5, 0.25], ambient: [0.1, 0.2, 0.3] } };
  expect(sceneHouseLight({ portrait, form: { land } }).house.key).toEqual(land.light.sun);
  expect(sceneHouseLight().house).toEqual(houseLight().house);
});
it('invalidates moving cells, retaining fixed geometry and empty space', () => {
  const grains = new Float32Array([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
  const volume = liveRoomGrid([], 0, grains, { size: [16, 16, 16], origin: [0, 0, 0], cell: 1 });
  const rows = new Float32Array(12);
  expect(volume.update(rows)).toBe(true);
  expect(volume.update(rows)).toBe(false);
  expect([...volume.levels[0].slice(0, 4)]).toEqual([255, 0, 0, 255]);
  rows[3] = 1;
  volume.update(rows);
  expect([...volume.levels[0].slice(0, 8)]).toEqual([0, 0, 0, 0, 255, 0, 0, 255]);
});
it('threads a shot through the World workbench and keeps unshaded exports flat', async () => {
  const manifest = {
    kind: 'workbench',
    lathes: [
      {
        axisFrom: { x: 0, y: 0, z: 0 },
        axisTo: { x: 0, y: 0, z: 1 },
        profile: [
          { t: 0, radius: 0.4 },
          { t: 1, radius: 0.5 },
        ],
        tint: '#cccccc',
      },
    ],
  };
  const { payload } = await resolveWorldScene({ manifest }, { houseLighting: { shot } });
  expect(payload.light.houseFrom).toBe('shot');
  expect(payload.faces.some((f) => f.fill.slice(1, 3) !== f.fill.slice(3, 5))).toBe(true);
  const flat = await resolveWorldScene({ manifest }, { houseLighting: { shot }, unshaded: true });
  expect(flat.payload.faces.some((f) => f.fill === '#cccccc')).toBe(true);
});
