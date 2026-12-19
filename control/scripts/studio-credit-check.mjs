// Study 35. Real CLI write, fresh handler resume, and a solo control in a disposable store.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fixture from './fixtures/studio-round.json' with { type: 'json' };
import { registerMojuloLoader } from './register-loader.mjs';

const root = mkdtempSync(join(tmpdir(), 'credit-'));
Object.assign(process.env, { MOJULO_HOME: root, SQLITE_PATH: join(root, 'study.db'),
  MOJULO_OUTCOMES_DIR: join(root, 'out'), MOJULO_SEMANTIC_INDEX_DISABLED: '1' });
const cli = fileURLToPath(new URL('./mcp-stdio.mjs', import.meta.url));
const bytes = obj => Buffer.byteLength(JSON.stringify(obj));
try {
  const world = structuredClone(fixture);
  world.intent.cube = { soul: { seats: 'two', frame: 'follow-all', contest: 'co-op' } };
  world.intent.why = 'Only the lead courier may deliver. The second scouts.';
  const readout = 'studio';
  const input = { world, readout };
  const result = JSON.parse(execFileSync(process.execPath, [cli, 'call', 'design_game', '--json', JSON.stringify(input)], { cwd: root }));
  assert.ok(result.ref);
  assert.equal(result.suggestion?.id, 'create-level');
  assert.equal(result.suggestion.stage, 'consequence');
  await registerMojuloLoader();
  const { designGameHandler } = await import('../lib/mcp/tools/design-game.js');
  const { SketchRepository } = await import('../lib/db/repositories/sketches.js');
  const { closeDb } = await import('../lib/db/index.js');
  const { ref, suggestion, ...rest } = result;
  const before = structuredClone(SketchRepository.getByRef(ref).manifest);
  assert.equal(before.intent.why, world.intent.why);
  const resume = await designGameHandler({ ref, readout });
  assert.deepEqual(resume.suggestion, suggestion);
  assert.deepEqual(SketchRepository.getByRef(ref).manifest, before);
  assert.equal(resume.gameRef, undefined);
  const solo = await designGameHandler({ world: { ...fixture, id: 'solo' }, readout });
  assert.ok(solo.delivery?.bound);
  assert.equal(solo.suggestion, undefined);
  console.log({ suggestion, bytes: bytes(result), added: bytes(result) - bytes({ ref, ...rest }), solo: bytes(solo) });
  closeDb();
} finally {
  rmSync(root, { recursive: true, force: true });
}
