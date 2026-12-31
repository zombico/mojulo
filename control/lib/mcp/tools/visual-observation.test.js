import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { createHash } from 'node:crypto';

const launch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/graph/scene/puppeteer-lazy', () => ({ loadPuppeteer: async () => {} }));
vi.mock('@/lib/graph/scene/chromium', () => ({
  CHROMIUM_WEBGL_ARGS: [], resolveChromium: async () => '/local/chromium', launchChromium: launch,
}));
vi.mock('@/lib/sharp-lazy', () => ({ loadSharp: async () => () => ({
  metadata: () => ({ width: 768, height: 512 }),
  extract() { return this; }, raw() { return this; },
  toBuffer: () => ({ data: Buffer.alloc(1), info: {} }),
  stats: () => ({ channels: [{ min: 0, max: 40 }] }),
}) }));
import { withObservation } from './visual-observation.js';

const bytes = Buffer.from('generated offline page');
const receipt = { ok: true, format: 'html', ref: 'sk_same' };
const calls = [];
function browser(event) {
  const page = new EventEmitter();
  Object.assign(page, {
    setViewport: v => calls.push(v), setRequestInterception() {}, mainFrame: () => page,
    goto(url) {
      page.emit('request', { url: () => url, isNavigationRequest: () => true, frame: () => page,
        respond: data => calls.push(data.body) });
      if (event) page.emit(event, new Error('Page crashed!'));
    },
    waitForFunction() {}, evaluate() {}, screenshot: () => Buffer.from([1]),
  });
  return { newPage: () => page, close: () => calls.push('closed') };
}
beforeEach(() => { launch.mockReset(); calls.length = 0; });
describe('recovery within one observed export', () => {
  it('closes a crashed browser before trying the identical in-memory page and viewport', async () => {
    launch.mockResolvedValueOnce(browser('error')).mockResolvedValueOnce(browser());
    const result = await withObservation(receipt, bytes);
    const view = { width: 768, height: 512 };
    expect(calls).toEqual([view, bytes, 'closed', view, bytes, 'closed']);
    expect(launch.mock.calls[1][0].args).toContain('--num-raster-threads=1');
    expect(JSON.parse(result.content[0].text).observation).toMatchObject({
      captured: true, retried: 'renderer crash', sha256: createHash('sha256').update(bytes).digest('hex'),
    });
  });
  it('stops after a second process failure and leaves the receipt unverified', async () => {
    launch.mockResolvedValueOnce(browser('error')).mockResolvedValueOnce(browser('error'));
    expect(await withObservation(receipt, bytes)).toMatchObject({ ...receipt, observation: { captured: false } });
    expect(launch).toHaveBeenCalledTimes(2);
  });
  it('does not spend another browser launch on a late crash', async () => {
    launch.mockResolvedValueOnce(browser('error'));
    const clock = vi.spyOn(performance, 'now').mockReturnValueOnce(400).mockReturnValue(15400);
    try {
      const result = await withObservation(receipt, bytes);
      expect(result.observation.captured).toBe(false);
      expect(launch).toHaveBeenCalledTimes(1);
    } finally { clock.mockRestore(); }
  });
  it('does not retry an author script exception with the same message', async () => {
    launch.mockResolvedValueOnce(browser('pageerror'));
    expect((await withObservation(receipt, bytes)).observation.captured).toBe(false);
    expect(launch).toHaveBeenCalledTimes(1);
  });
});
