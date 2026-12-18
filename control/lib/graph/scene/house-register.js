// Resolve on the authoring side. The renderer only needs these numbers.
import { expandRegister, registerCreases, checkRegister } from '../era/colour-register.js';
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export function houseRegister(cube, choice = cube.register ?? 'continuous') {
  const r = { key: 0.5, ...expandRegister(choice, cube.register) };
  checkRegister(r, (message) => {
    throw new Error(message);
  });
  const marks = registerCreases({ ...cube, register: r });
  return {
    name: r.name,
    steps: r.steps,
    key: r.key,
    width: marks?.outline?.width ?? 0,
    line: marks?.line ?? 0,
    wash: marks?.wash ?? 0,
    outline: rgb(marks?.outline?.ink ?? '#000000'),
    ink: rgb(marks?.ink ?? '#000000'),
    brush: r.name === 'ink-wash',
  };
}
