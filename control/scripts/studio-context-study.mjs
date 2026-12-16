// Node 22+. Every read and write starts a new CLI process in the arm's own disposable home.
// Same authored inputs on both sides. No conversation history, generated answers or user workspaces.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const cli = fileURLToPath(new URL('./mcp-stdio.mjs', import.meta.url));
const fixture = JSON.parse(readFileSync(new URL('./fixtures/studio-round.json', import.meta.url)));
const run = process.argv.includes('--run');
for (const compact of [true, false]) {
  const arm = compact ? 'studio' : 'full';
  const root = mkdtempSync(join(tmpdir(), 'mojulo-round-'));
  const env = { ...process.env, NODE_OPTIONS: "--max-old-space-size=1800", MOJULO_HOME: root, MOJULO_SURFACE: 'box', MOJULO_SEMANTIC_INDEX_DISABLED: '1',
    SQLITE_PATH: join(root, 'study.db'), MOJULO_OUTCOMES_DIR: join(root, 'out') };
  const log = [];
  function call(name, tool, input) {
    const arg = JSON.stringify(input);
    const data = execFileSync(process.execPath, [cli, 'call', tool, '--json', arg], { cwd: root, env, maxBuffer: 8e6 });
    const result = JSON.parse(data);
    assert.notEqual(result.ok, false);
    log.push({ name, input: Buffer.byteLength(arg), output: data.length });
    console.log(arm, name, data.length);
    return result;
  }
  function stage(name) {
    if (compact || name === 'start') {
      const result = call(name, 'get_catalyst', { id: 'game-studio', ...(compact ? { stage: name } : {}) });
      assert.ok(result.body);
    }
  }
  const design = (name, input) => call(name, 'design_game', { ...input, readout: arm });
  try {
    const world = structuredClone(fixture);
    const goal = world.levels.harbor.goal;
    delete world.levels.harbor.goal;
    stage('start');
    const intake = design('intake', { world: { name: world.name } });
    assert.equal(intake.stored, false);
    assert.ok(intake.producer.ask);
    stage('book');
    const book = design('write', { world });
    const ref = book.ref;
    assert.ok(ref);
    if (compact) assert.equal(book.stage, 'delivery');
    else assert.ok(book.advice.loop.some((s) => s.includes('goal.deliver')));
    stage('delivery');
    const edit = design('patch', { ref, patch: [{ op: 'set', path: '/levels/harbor/goal', value: goal }] });
    assert.equal(edit.ref, ref);
    stage('build');
    const pre = design('preflight', { ref, ...(compact ? {} : { chapter: 'build' }) });
    const d = compact ? pre.delivery : pre.compile.delivery;
    assert.ok(d.bound && d.guided && d.dusk && !d.exit && d.required === 3);
    assert.equal(compact ? pre.map.tiles : pre.compile.estimate.exportMaps.largest.tiles, 28);
    if (run) {
      let built = design('run', { ref, run: true });
      for (let i = 0; i < 3 && (compact ? built.pending : built.next.some((m) => m.pending)); i++) {
        built = design('continue', { ref, run: true });
      }
      const resume = design('resume', { ref });
      const game = (r) => compact ? r.gameRef : r.made?.game;
      assert.ok(game(built));
      assert.equal(game(resume), game(built));
      if (compact) assert.equal(resume.stage, 'play');
      stage('play');
    }
    console.log(JSON.stringify({ arm, run, log, total: log.reduce((n, r) => n + r.output, 0), largest: Math.max(...log.map((r) => r.output)) }));
  } finally { rmSync(root, { recursive: true, force: true }); }
}
