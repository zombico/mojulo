// Test preloader. Fail the local resolver without altering the installation.
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, next) {
    const original = next(url, context);
    if (!url.endsWith('/lib/graph/scene/chromium.js')) return original;
    const signature = 'export async function resolveChromium({ allowFetch } = {}) {';
    if (!String(original.source).includes(signature)) throw Error('Resolver signature changed');
    const source = String(original.source).replace(signature, signature + `
      if (allowFetch === false) throw Error("Test has no browser");
      throw Error("Unexpected download permission");`);
    return { ...original, source };
  },
});
