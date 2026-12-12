import { it, expect } from 'vitest';
import { guideScript } from './guide.js';

it('starts free, swaps active routes, resumes at the next stop and clears completed guidance', () => {
  const vars = {}, pos = [0,0,0], hero = { pilotable: true, transform: { pos, heading: 0 } };
  const win = { __mojBus: { state: { vars } }, __mojCtrl: { world: { entities: [hero] } } };
  const el = () => ({ appendChild() {}, style: {} });
  let frame;
  const guide = { roles: true, done: 'Choose', steps: [1,2,3].map(x => ({ say: 'Stop', at: [x,0,0], radius: .4 })),
    rounds: [{ id: 'a', when: 'a', at: 0, end: 2, from: -1 }, { id: 'b', when: 'b', at: 2, end: 3, from: -1 }] };
  new Function('window','document','requestAnimationFrame', guideScript(guide))(win, { head: el(), body: el(), createElement: el }, f => { frame = f; });
  const check = k => { frame(); expect(win.__mojGuide.step()).toBe(k); };
  check(-1);
  vars.a = 1; check(0);
  pos[0] = 1; check(1);
  vars.b = 1; check(2);
  pos[0] = 0; win.__mojRoleFocus = 'a'; check(1);
  pos[0] = 2; check(-1);
  win.__mojRoleFocus = 'a'; check(0);
});
