import { sandPigment } from '../polygonizer/house-light.js';
// Local Y-up samples. The lab's rig uses byte 15 for the mount index.
export function decodeHouseSand(bytes, { mounted = false } = {}) {
  if (bytes.byteLength % 16) throw Error('Expected complete Sand records');
  const d = new DataView(bytes),
    grains = new Float32Array(d.byteLength);
  for (let i = 0; i < d.byteLength; i += 16) {
    const metal = [0, 1, 5].includes(d.getUint8(i + 10));
    const pigment = sandPigment(
      [6, 7, 8].map((k) => d.getUint8(i + k) / 255),
      d.getUint8(i + 11) / 255,
    );
    grains.set(
      [
        ...[0, 2, 4].map((k) => d.getInt16(i + k, true) / 32000),
        mounted ? d.getUint8(i + 15) : 0,
        ...[12, 13, 14].map((k) => d.getInt8(i + k) / 127),
        0,
        ...pigment,
        metal ? 0.52 : 0,
        0,
        0,
        metal ? 0.38 : 0.8,
        0,
      ],
      i,
    );
  }
  return grains;
}
