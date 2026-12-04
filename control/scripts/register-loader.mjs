/**
 * Register mcp-stdio-loader.mjs (the `@/` alias, extensionless relatives, .jsx) for the stdio entry and the CLI.
 *
 * Where Node has `module.registerHooks` (22.15 and later) the hooks run in-thread: `module.register` runs them on a
 * worker thread, and a boot that resolves a few thousand modules pays a message round trip for each (most of a CLI
 * call's start, measured). Only ESM resolution goes through the alias: `require` is left to Node, as the worker hooks
 * leave it. Older Nodes, and `MOJULO_LOADER=worker`, keep `module.register`. Returns which one ran.
 */
import module from 'node:module';

export function loaderMode({ env = process.env, mod = module } = {}) {
  return typeof mod.registerHooks === 'function' && env.MOJULO_LOADER !== 'worker' ? 'thread' : 'worker';
}

export async function registerMojuloLoader({ env = process.env } = {}) {
  const mode = loaderMode({ env });
  if (mode === 'thread') {
    const loader = await import('./mcp-stdio-loader.mjs');
    module.registerHooks({
      resolve: (specifier, context, nextResolve) =>
        (context.conditions?.includes('require') ? nextResolve(specifier, context) : loader.resolve(specifier, context, nextResolve)),
      load: loader.loadSync,
    });
  } else {
    module.register('./mcp-stdio-loader.mjs', import.meta.url);
  }
  return mode;
}

/**
 * Node's on-disk compile cache for this process: modules compiled once are not compiled again on the next start (a
 * CLI call is a fresh process). With no `dir`, Node's default (`node-compile-cache` under the OS temp directory),
 * which no MOJULO_HOME holds: a process writes it as it exits, so a home removed right after a run (a test's) would
 * race it. `NODE_DISABLE_COMPILE_CACHE=1` turns it off, as Node reads it; a `NODE_COMPILE_CACHE` already set wins.
 * Never throws.
 */
export function enableCompileCache(dir, mod = module) {
  try {
    return (dir === undefined ? mod.enableCompileCache?.() : mod.enableCompileCache?.(dir))?.status ?? null;
  } catch {
    return null;
  }
}
