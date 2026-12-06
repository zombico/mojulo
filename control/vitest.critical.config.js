import { defineConfig } from 'vitest/config';
import base from './vitest.config.js';

// The critical tier (`npm run test:critical`): the contracts a change can break without touching a kernel.
// The MCP surface and its byte pins, the plugin profile, the carve-out and removal guards, the database and its
// migrations, versions, auth, the bundled recipe book, the install scripts, the dashboard, and every
// characterization pin. The heavy generative suites (geometry, worlds, exports) run in the full `npm test`,
// which CI still runs; this tier is the quick check before a commit, not a replacement for it. The e2e suites
// (vitest.e2e.config.js) are left out too, by the base exclude; the audit gate's orchestration stays here through
// its stubbed runner.
// Spread, not mergeConfig: mergeConfig concatenates `include`, which would run the whole suite.
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      'lib/mcp/**/*.test.js',
      'lib/db/**/*.test.js',
      'lib/version/**/*.test.js',
      'lib/auth/**/*.test.js',
      'lib/graph/views/recipe-book/**/*.test.js',
      'lib/graph/game/game-audit.test.js',
      'lib/graph/game/mechanics-audit.test.js',
      '{app,components,scripts}/**/*.test.js',
      'middleware.test.js',
      'lib/**/*.char.test.js',
      'lib/**/*.trace.test.js',
    ],
    exclude: [
      ...base.test.exclude,
      // Kernel-heavy suites that happen to live under lib/mcp: each spends its time generating geometry.
      'lib/mcp/tools/update-sketch.solid.test.js',
      'lib/mcp/tools/export-model.bundle.test.js',
      'lib/mcp/tools/export-model.html.test.js',
      'lib/mcp/tools/compose-world.*.test.js',
      'lib/db/repositories/manji-program-embedding.test.js',
      'lib/graph/vegetation/plants.char.test.js',
      // (each case mints a realistic body)
      'lib/graph/polygonizer/body-relational-tailored.char.test.js',
    ],
    // (the tier runs alone on the other runtimes' legs, macOS's the slowest: a handler test of 15 to 25 s here runs 30
    // to 40 s there, and which one crosses the suite's 30 s changes run to run. That leg holds the bytes on the other
    // CPU, not the time, so the tier's ceiling is three times the suite's, its hooks' with it)
    testTimeout: 90000,
    hookTimeout: 90000,
  },
});
