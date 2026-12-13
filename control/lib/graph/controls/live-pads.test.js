import { it, expect, vi, afterEach } from 'vitest';
import { livePads, activePad } from './live-pads.js';

afterEach(() => vi.unstubAllGlobals());
const pad = (index, pressed=false) => ({ index, connected:true, axes:[0,0], buttons:[{pressed}] });

it('recovers after an access error and can read the same-origin shell while the frame is empty',()=>{
  const p = pad(2,true);
  vi.stubGlobal('window',{parent:{__mojReadPads:()=>[null,null,p]}});
  vi.stubGlobal('navigator',{getGamepads:vi.fn()
    .mockImplementationOnce(()=>{throw new DOMException('denied','SecurityError')})
    .mockReturnValueOnce([]).mockReturnValueOnce([pad(0)])});
  expect(livePads()[2]).toBe(p);
  expect(livePads()[2]).toBe(p);
  expect(livePads()[0].index).toBe(0);
});
it('uses a new active slot when the old one is absent or idle',()=>{
  const p=pad(2,true);
  expect(activePad([pad(0),null,p],0)).toBe(p);
  expect(activePad([null,null,p],0)).toBe(p);
  expect(activePad([null,null,null],2)).toBeUndefined();
});
