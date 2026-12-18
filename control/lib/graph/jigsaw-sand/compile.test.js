import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { renderAssembly } from './compile.js';

it('inlines the Sand viewer, performance and fabric solvers without interpreting the actor title', () => {
  const title = 'A $& </script><script>bad()</script>';
  const html = renderAssembly({ title });
  expect(html).not.toMatch(/\/\*(ASSEMBLY|PERFORMANCE|FABRIC)\*\//);
  expect(html).not.toContain(title);
  expect(html).toContain('$& \\u003c/script>');
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  expect(scripts).toHaveLength(1);
  expect(() => execFileSync(process.execPath, ['--input-type=module', '--check'], { input: scripts[0][1] })).not.toThrow();
});
