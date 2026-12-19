import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

// Only the archived study, through its public API declaration. No renderer.
export function simulator(path) {
  const html = readFileSync(path, 'utf8');
  assert.equal(createHash('sha256').update(html).digest('hex'),
    'abbecafba3573ebc0d82a3663cc3066735aa15ad30e147f2125538a619caa085');
  const core = html.split('<script>')[1].split('\nconst add=')[0];
  return () => runInNewContext(core + '\nwindow.world', {
    document: { documentElement: {}, querySelector: () => ({ textContent: 'null' }) },
    window: {}, location: { search: '?paused' }, sync() {}, onerror: null,
    onunhandledrejection: null, URLSearchParams, structuredClone
  });
}
