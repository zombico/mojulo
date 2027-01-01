#!/usr/bin/env node
/**
 * Stdio MCP transport for the control plane.
 *
 * One process per MCP connection (the client spawns this and communicates over
 * stdin/stdout). Newline-delimited JSON-RPC 2.0 frames; logs go to stderr only
 * because stdout is the protocol channel.
 *
 * Usage:
 *   claude mcp add mojulo --command "node /abs/path/to/control/scripts/mcp-stdio.mjs"
 *
 * This is the working-tree entry referenced in §12 Milestone 1 of
 * [lite-template/integration/npx_package_release_plan.md]. The npm package
 * (§12 Milestone 3) will ship a bundled equivalent as `bin/mojulo-mcp`.
 */

import { fileURLToPath } from 'node:url';
import path from 'node:path';
import readline from 'node:readline';
import { resolveMojuloPaths } from './mojulo-paths.mjs';

// Node floor — checked before anything version-sensitive loads. `register`
// from node:module (below, dynamic for this reason) doesn't exist before
// 20.6, so a static import of it would crash old Nodes with a cryptic
// missing-export error before this message could print. Stderr, not stdout:
// in server mode stdout is the MCP protocol channel.
//
// The floor is 22.14: better-sqlite3's prebuilt binaries declare Node-API 10,
// which Node 22 has from 22.14, and on 22.12 and 22.13 the first database open
// crashes the process (exit 139) with no message at all. (22.12 is also where
// module-syntax detection, which installs predating `"type": "module"` rely on,
// became the default; 22.14 keeps it.)
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
if (nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 14)) {
  process.stderr.write(
    `mojulo needs Node.js 22.14 or newer — this is Node ${process.versions.node}.\n` +
      `Install the current LTS from https://nodejs.org (or ask your coding agent\n` +
      (process.env.MOJULO_DISTRIBUTION === 'claude-plugin'
        ? `to install it), then restart your Claude session: the mojulo plugin starts the server again.\n`
        : `to install it), then re-run: npx mojulo init\n`)
  );
  process.exit(1);
}

const SCRIPT_COMMANDS = ['bake-world-gi', 'blender-bake', 'export-blender', 'visual-gate', 'pack-data', 'unpack-data', 'recipes', 'view', 'mould', 'print-bed', 'print-latch', 'gripper-study', 'cartesian-sort', 'arm-sort', 'sand-build'];
const CREATIVE_SCRIPTS = ['paint-2d', 'publication', 'drawn-plate', 'table-rpg', 'export-wire-svg', 'publication-ink', 'publication-materials', 'publication-capillary', 'render-film', 'export-blender-film'];

// Offline machine views need neither the world store nor MCP initialization.
if (process.argv[2] === 'machine') {
  try {
    if (process.argv[3] === 'manual') {
      if (process.argv.length !== 4) throw Error('Use mojulo machine manual alone.');
      const { readFileSync, existsSync } = await import('node:fs');
      const root = new URL('../',import.meta.url);
      const { bin } = JSON.parse(readFileSync(new URL('package.json',root),'utf8'));
      const present = file => existsSync(new URL(file,root));
      const scripts = [...SCRIPT_COMMANDS,...CREATIVE_SCRIPTS].map(name => ({
        name, cwd:CREATIVE_SCRIPTS.includes(name) ? 'caller' : 'package', present:present('scripts/'+name+'.mjs')
      }));
      process.stdout.write(JSON.stringify({
        scope:'Local entry files only. Dependencies and execution untested.',
        tools:`mojulo call forward_context --json '{"manual":{}}'`,
        bins:Object.entries(bin).map(([name,file])=>({name,present:present(file)})),
        usage:'mojulo script NAME [arguments]',scripts
      },null,2)+'\n');
    } else if (process.argv[3] === 'run') {
      const { runMachine } = await import('../lib/machine/wake.mjs');
      await runMachine(process.argv.slice(4));
    } else {
      const { machine } = await import('../lib/machine/command.mjs');
      process.stdout.write(JSON.stringify(machine(process.argv.slice(3)), null, 2) + '\n');
    }
  } catch (error) {
    console.error('mojulo machine:', error.message);
    process.exitCode = 1;
  }
  // Allow stdout to drain before exiting.
  await new Promise(resolve => process.stdout.write('', resolve));
  process.exit(process.exitCode || 0);
}

if (process.argv[2] === 'sounds') {
  try {
    const { sounds } = await import('../lib/graph/sound-library/command.js');
    console.log(JSON.stringify(await sounds(process.argv.slice(3)), null, 2));
  } catch (error) {
    console.error('mojulo sounds:', error.message);
    process.exitCode = 1;
  }
  process.exit(process.exitCode || 0);
}

// `npx mojulo init` — one-shot installer. Branch out BEFORE this process
// configures itself as an stdio MCP server (register loader, chdir, the
// stdout→stderr pin, tool registration, embedder preload). mcp-init.mjs is
// self-contained and interactive — it owns real stdout — and exits itself;
// the guard exit here is a belt-and-suspenders no-fallthrough.
if (process.argv[2] === 'init') {
  await import('./mcp-init.mjs');
  process.exit(0);
}

// `mojulo install <creative|recall>` — on-demand capability-pack installer. Branch
// out here for the same reason as `init`: it runs `npm install` for the recall group
// and needs neither the @/ loader nor the tool registry. Self-contained and exits
// itself; the guard exit is belt-and-suspenders.
if (process.argv[2] === 'install') {
  await import('./mcp-install.mjs');
  process.exit(0);
}

// `mojulo --help|-h|help` and `mojulo --version|-v` — answered here, before
// the loader, paths, chdir and console pin, so a stranger's first
// `npx mojulo --help` prints usage at once and never falls through to
// stdio-server mode (which waits on stdin and, when it closes, exits with no
// output at all). Bare `help` with no tool name means the same thing; `help
// <tool|pack>` still goes to the CLI below. mcp-cli.mjs has no static
// imports, so USAGE is safe to read before `register()`.
const firstArg = process.argv[2];
if (firstArg === '--help' || firstArg === '-h' || (firstArg === 'help' && process.argv.length === 3)) {
  // The loader is not up yet, so the distribution is read off how we were launched: the script run by path is a
  // source checkout's; an npx copy is pinned to this version.
  const { usage, cliInvocation } = await import('./mcp-cli.mjs');
  const { readFileSync } = await import('node:fs');
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const cmd = cliInvocation({ argv1: process.argv[1], env: process.env, isSource: /mcp-stdio\.mjs$/.test(process.argv[1] || ''), npx: () => `npx -y mojulo@${version}` });
  process.stdout.write(`${usage(cmd)}\n`);
  process.exit(0);
}
if (firstArg === '--version' || firstArg === '-v') {
  const { readFileSync } = await import('node:fs');
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  process.stdout.write(`mojulo ${version}\n`);
  process.exit(0);
}

// Resolve `@/...` like Next.js does, so the stdio entry can reuse the same
// server.js + tool modules the Next.js route uses. In-thread where Node allows
// (register-loader.mjs): a boot resolves thousands of modules.
const { registerMojuloLoader, enableCompileCache } = await import('./register-loader.mjs');
await registerMojuloLoader();

// User data lives under MOJULO_HOME (default ~/.mojulo). This populates
// SQLITE_PATH / STORAGE_ROOT / MOJULO_OUTCOMES_DIR /
// MOJULO_EXPORTS_DIR / MOJULO_MODELS_DIR so the lib
// code lands user state there instead of a cwd-relative ./data/.
resolveMojuloPaths();

// Compiled modules kept between starts (each CLI call is a fresh process, and
// the stdio server starts once per session), in Node's own place for them under
// the OS temp directory: shared by every MOJULO_HOME, and never inside one.
enableCompileCache();

// chdir to control/ for packaged-asset paths the lib still reads from cwd,
// and export the package root for moduleDir (lib/module-dir.js) — the
// env-first anchor that keeps bundled lib code (the standalone UI) off the
// build machine's baked import.meta.url paths. Raw-lib runs like this one
// don't strictly need it, but every bin exporting it keeps resolution uniform.
const CONTROL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.MOJULO_CONTROL_DIR ??= CONTROL_DIR;
// (the folder the person ran the command in, for a script that writes where it was told: `script view --out ./site`)
process.env.MOJULO_INVOKE_CWD ??= process.cwd();
process.chdir(CONTROL_DIR);

// Stdout is the MCP protocol channel — any stray log corrupts the frame
// stream. Several tool executors and the composer emit progress via
// console.log; pin those to stderr for the stdio process only. The Next.js
// route is unaffected.
console.log = console.error;
console.info = console.error;

// `npx mojulo orient|tools|packs|help <name>|call|pack_* …` — the CLI front door.
// Branches AFTER the loader/paths/chdir/console pin
// (the CLI reuses the same `@/` resolution and data layout, and wants stray
// tool logs on stderr — its own output writes to process.stdout directly)
// but BEFORE the embedder preload: a spot-check command must not kick off a
// 113MB model fetch. Explicit allowlist plus the pack_ prefix — any other
// argv falls through to stdio-server mode exactly as before; these names
// (and the pack_ prefix) are now reserved words on the bin. `orient` is the
// shell's stand-in for `initialize` (see cliInstructionsAddendum in server.js).
// `mojulo script <name> [args…]` — run one of the shipped worker scripts from the package
// root, so the floor-plan card's `node scripts/bake-world-gi.mjs …` has a door on an install
// where scripts/ sits inside the npx cache (house-compose-language). Allowlisted to the
// ones that ship in `files`; the child inherits stdio and the paths env resolved above.
// `script` is one more reserved word on the bin.
if (process.argv[2] === 'script') {
  const name = process.argv[3];
  const commands = [...SCRIPT_COMMANDS, ...CREATIVE_SCRIPTS];
  if (!commands.includes(name)) {
    process.stderr.write(`Usage: mojulo script <${commands.join('|')}> [args…]\n`);
    process.exit(2);
  }
  const { spawn } = await import('node:child_process');
  // Creative scripts resolve artwork and output paths relative to the caller.
  // The original worker scripts keep their package-root working directory.
  const cwd = CREATIVE_SCRIPTS.includes(name) ? process.env.MOJULO_INVOKE_CWD : CONTROL_DIR;
  const child = spawn(process.execPath, [path.join(CONTROL_DIR, 'scripts', `${name}.mjs`), ...process.argv.slice(4)], {
    stdio: 'inherit', cwd, env: process.env,
  });
  const code = await new Promise((resolve) => child.on('close', resolve));
  process.exit(code ?? 1);
}

const CLI_COMMANDS = new Set(['orient', 'tools', 'packs', 'help', 'call']);
if (CLI_COMMANDS.has(process.argv[2]) || process.argv[2]?.startsWith('pack_')) {
  const { runCli } = await import('./mcp-cli.mjs');
  const code = await runCli(process.argv.slice(2));
  // A pipe can still have queued JSON when runCli returns.
  await Promise.all([process.stdout, process.stderr].map(stream =>
    new Promise(resolve => stream.write('', resolve))));
  process.exit(code);
}

const { dispatchMcpRequest, ensureToolsRegistered } = await import('@/lib/mcp/server');
await ensureToolsRegistered();

// Kick off the embedder model load in background — a no-op unless the recall
// install group is present (preloadModel returns at once without it; a default
// install has no runtime and nothing to fetch). With it, the model load (~130MB
// on a cold cache) is the longest single step of the first vector semantic_search,
// and starting it now lets it overlap with Claude's initial exchanges. The lazy
// path in lib/embedder/local.js shares promise state, so a tool call arriving
// mid-load simply awaits whatever's left. Failures here surface at first use —
// don't crash the MCP server.
import('@/lib/embedder/local').then(({ preloadModel }) =>
  preloadModel().catch((err) =>
    console.error('[mcp-stdio] embedder preload failed:', err.message)
  )
);

const CONTEXT = { mcpSessionId: 'stdio', userId: 'local' };

function writeFrame(payload) {
  process.stdout.write(JSON.stringify(payload) + '\n');
}

function parseError() {
  return { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } };
}

async function handleLine(line) {
  let body;
  try {
    body = JSON.parse(line);
  } catch {
    writeFrame(parseError());
    return;
  }

  if (Array.isArray(body)) {
    const responses = [];
    for (const msg of body) {
      const resp = await dispatchMcpRequest(msg, CONTEXT);
      if (resp !== null) responses.push(resp);
    }
    if (responses.length > 0) writeFrame(responses);
    return;
  }

  const resp = await dispatchMcpRequest(body, CONTEXT);
  if (resp !== null) writeFrame(resp);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', (line) => {
  if (!line.trim()) return;
  handleLine(line).catch((err) => {
    console.error('[mcp-stdio] dispatch error:', err);
  });
});

rl.on('close', () => process.exit(0));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => process.exit(0));
}
