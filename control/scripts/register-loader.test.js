import { describe, it, expect } from 'vitest';
import { loaderMode, enableCompileCache } from './register-loader.mjs';

describe('loaderMode', () => {
  it('runs the hooks in-thread where Node has registerHooks, on the worker otherwise or when asked', () => {
    const withHooks = { registerHooks() {} };
    expect(loaderMode({ env: {}, mod: withHooks })).toBe('thread');
    expect(loaderMode({ env: { MOJULO_LOADER: 'worker' }, mod: withHooks })).toBe('worker');
    expect(loaderMode({ env: {}, mod: {} })).toBe('worker');
  });
});

describe('enableCompileCache', () => {
  it('returns the status Node gives, and nothing (never a throw) where Node has no cache or refuses', () => {
    expect(enableCompileCache('/x', { enableCompileCache: () => ({ status: 1 }) })).toBe(1);
    expect(enableCompileCache('/x', {})).toBeNull();
    // No dir: Node's own default, called with no argument.
    expect(enableCompileCache(undefined, { enableCompileCache: (...a) => ({ status: a.length }) })).toBe(0);
    expect(enableCompileCache('/x', { enableCompileCache: () => { throw new Error('no'); } })).toBeNull();
  });
});
