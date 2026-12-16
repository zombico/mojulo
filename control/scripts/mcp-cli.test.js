// Isolate to in-memory SQLite — must run before any import that pulls in
// db/index.js. Same pattern as lib/mcp/packs.test.js.
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeAll } from 'vitest';
import {
  parseArgv,
  parseCallFlags,
  firstLine,
  coerceFlags,
  packManualFlag,
  cliInvocation,
  resolveCallArguments,
  runCli,
  contentFile,
  dashboardLinkNote,
} from './mcp-cli.mjs';
import { PACKS, SPINE } from '@/lib/mcp/packs';

// ---------------------------------------------------------------------------
// Pure parsers — no registry, no DB.
// ---------------------------------------------------------------------------

describe('parseArgv', () => {
  it('parses orient; rejects arguments to it', () => {
    expect(parseArgv(['orient'])).toEqual({ command: 'orient' });
    expect(parseArgv(['orient', 'x']).error).toMatch(/orient takes no arguments/);
  });

  it('parses each command shape', () => {
    expect(parseArgv(['tools'])).toEqual({ command: 'tools', pack: null });
    expect(parseArgv(['tools', 'pack_plan'])).toEqual({ command: 'tools', pack: 'pack_plan' });
    expect(parseArgv(['packs'])).toEqual({ command: 'packs' });
    expect(parseArgv(['help', 'cook'])).toEqual({ command: 'help', name: 'cook' });
    expect(parseArgv(['call', 'version'])).toMatchObject({
      command: 'call',
      name: 'version',
      json: null,
      timeoutMs: null,
      quiet: false,
      flags: [],
    });
    expect(parseArgv(['call', 'cook', '--json', '{"a":1}'])).toMatchObject({
      command: 'call',
      name: 'cook',
      json: '{"a":1}',
    });
  });

  it('parses pack sugar: bare unveil and member dispatch', () => {
    expect(parseArgv(['pack_audio'])).toEqual({ command: 'pack', pack: 'pack_audio', name: null });
    expect(parseArgv(['pack_audio', 'create_beats', '--json', '{}'])).toMatchObject({
      command: 'pack',
      pack: 'pack_audio',
      name: 'create_beats',
      json: '{}',
    });
    // Flags straight after the pack id are the pack's own args (tool / args / manual).
    expect(parseArgv(['pack_audio', '--json', '{"manual":["a","b"]}'])).toMatchObject({
      command: 'pack', pack: 'pack_audio', name: null, packArgs: true, json: '{"manual":["a","b"]}', flags: [],
    });
    expect(parseArgv(['pack_audio', '--manual', 'a,b', '--quiet'])).toMatchObject({
      command: 'pack', pack: 'pack_audio', name: null, packArgs: true, quiet: true, flags: [['manual', 'a,b']],
    });
    expect(parseArgv(['pack_audio', '--json']).error).toMatch(/requires a value/);
    expect(parseArgv(['pack_audio', '--manual', 'create_beats,export_beats'])).toEqual({
      command: 'pack', pack: 'pack_audio', name: null, manual: ['create_beats', 'export_beats'],
    });
    expect(parseArgv(['pack_audio', '--manual']).error).toMatch(/--manual takes one argument/);
  });

  it('rejects usage errors without exiting', () => {
    expect(parseArgv(['tools', 'a', 'b']).error).toMatch(/at most one/);
    expect(parseArgv(['packs', 'x']).error).toMatch(/no arguments/);
    expect(parseArgv(['help']).error).toMatch(/exactly one/);
    expect(parseArgv(['call']).error).toMatch(/requires a tool name/);
    expect(parseArgv(['call', '--json']).error).toMatch(/requires a tool name/);
    expect(parseArgv(['call', 'cook', '--json']).error).toMatch(/requires a value/);
    expect(parseArgv(['call', 'cook', '--json', '{}', '--json', '{}']).error).toMatch(/twice/);
    // The stdio-mode fallback in mcp-stdio.mjs never reaches parseArgv, but a
    // non-allowlisted word arriving here must be a usage error, not a crash.
    expect(parseArgv(['serve']).error).toMatch(/unknown command/);
  });
});

describe('parseCallFlags', () => {
  it('collects schema-property flags as raw pairs', () => {
    expect(parseCallFlags(['--theme', 'dungeon', '--seed', '7'])).toMatchObject({
      flags: [
        ['theme', 'dungeon'],
        ['seed', '7'],
      ],
    });
    // Bare flag (boolean-style) and negative-number values.
    expect(parseCallFlags(['--force', '--offset', '-5'])).toMatchObject({
      flags: [
        ['force', true],
        ['offset', '-5'],
      ],
    });
  });

  it('parses reserved flags and rejects bad shapes', () => {
    expect(parseCallFlags(['--timeout', '500', '--quiet'])).toMatchObject({
      timeoutMs: 500,
      quiet: true,
    });
    expect(parseCallFlags(['--timeout', 'soon']).error).toMatch(/positive integer/);
    expect(parseCallFlags(['--timeout']).error).toMatch(/positive integer/);
    expect(parseCallFlags(['stray']).error).toMatch(/unexpected argument/);
  });
});

describe('coerceFlags', () => {
  const schema = {
    type: 'object',
    properties: {
      msg: { type: 'string' },
      n: { type: 'number' },
      count: { type: 'integer' },
      on: { type: 'boolean' },
      cfg: { type: 'object' },
      anything: {},
    },
  };

  it('coerces primitives by schema type', () => {
    expect(
      coerceFlags(
        [
          ['msg', 'hello'],
          ['n', '2.5'],
          ['count', '7'],
          ['on', 'true'],
        ],
        schema
      )
    ).toEqual({ args: { msg: 'hello', n: 2.5, count: 7, on: true } });
    expect(coerceFlags([['on', true]], schema)).toEqual({ args: { on: true } });
  });

  it('accepts a bare name, a quoted name or a JSON list for string-or-list flags', () => {
    const section = { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] };
    const read = value => coerceFlags([['section', value]], { properties: { section } });
    expect(read('hero-anime')).toEqual({ args: { section: 'hero-anime' } });
    expect(read('"hero-anime"')).toEqual(read('hero-anime'));
    expect(read(' ["hero-anime","hero-performance"]')).toEqual({ args: { section: ['hero-anime', 'hero-performance'] } });
    expect(read('[bad]')).toHaveProperty('error');
    expect(read(true)).toHaveProperty('error');
  });

  it('takes JSON literals for nested/untyped properties', () => {
    expect(coerceFlags([['cfg', '{"a":1}']], schema)).toEqual({ args: { cfg: { a: 1 } } });
    expect(coerceFlags([['anything', '[1,2]']], schema)).toEqual({ args: { anything: [1, 2] } });
    expect(coerceFlags([['cfg', 'not-json']], schema).error).toMatch(/JSON literal/);
  });

  it('rejects unknown keys, bad values, and bare non-booleans', () => {
    expect(coerceFlags([['nope', 'x']], schema).error).toMatch(/unknown argument --nope/);
    expect(coerceFlags([['nope', 'x']], schema).error).toMatch(/msg, n, count/);
    expect(coerceFlags([['n', 'many']], schema).error).toMatch(/must be a number/);
    expect(coerceFlags([['on', 'yes']], schema).error).toMatch(/true or false/);
    expect(coerceFlags([['msg', true]], schema).error).toMatch(/requires a value/);
    expect(coerceFlags([['json', 'x']], schema).error).toMatch(/reserved/);
    expect(coerceFlags([['x', 'y']], { type: 'object' }).error).toMatch(/use --json/);
  });
});

describe('packManualFlag', () => {
  it('keeps the comma spelling for --manual and passes JSON literals through', () => {
    expect(packManualFlag([['manual', 'a,b']])).toEqual([['manual', '["a","b"]']]);
    expect(packManualFlag([['manual', 'a']])).toEqual([['manual', '"a"']]);
    expect(packManualFlag([['manual', '["a"]']])).toEqual([['manual', '["a"]']]);
    expect(packManualFlag([['tool', 'x,y']])).toEqual([['tool', 'x,y']]);
  });
});

describe('cliInvocation', () => {
  const npx = () => 'npx -y mojulo@9.9.9';
  it('names the repo script in a checkout, npx under the npx cache, the bin otherwise', () => {
    expect(cliInvocation({ argv1: '/repo/control/scripts/mcp-stdio.mjs', isSource: true, npx })).toBe('node scripts/mcp-stdio.mjs');
    expect(cliInvocation({ argv1: 'C:\\repo\\control\\scripts\\mcp-stdio.mjs', isSource: true, npx })).toBe('node scripts/mcp-stdio.mjs');
    expect(cliInvocation({ argv1: '/home/u/.npm/_npx/abc/node_modules/.bin/mojulo', npx })).toBe('npx -y mojulo@9.9.9');
    expect(cliInvocation({ argv1: '/usr/local/bin/mojulo', env: { npm_command: 'exec' }, npx })).toBe('npx -y mojulo@9.9.9');
    expect(cliInvocation({ argv1: '/usr/local/bin/mojulo', npx })).toBe('mojulo');
    // A linked bin from a checkout is still the bin the caller typed.
    expect(cliInvocation({ argv1: '/usr/local/bin/mojulo', isSource: true, npx })).toBe('mojulo');
    // The script path outside a checkout (an npm bin shim) keeps the bin's name.
    expect(cliInvocation({ argv1: '/lib/node_modules/mojulo/scripts/mcp-stdio.mjs', npx })).toBe('mojulo');
  });
});

describe('firstLine', () => {
  it('takes the first line and truncates long ones', () => {
    expect(firstLine('one\ntwo')).toBe('one');
    expect(firstLine('  padded  \nrest')).toBe('padded');
    expect(firstLine(null)).toBe('');
    const long = 'x'.repeat(200);
    expect(firstLine(long).length).toBe(96);
    expect(firstLine(long).endsWith('…')).toBe(true);
  });
});

describe('resolveCallArguments', () => {
  const io = {
    readFile: async (p) => (p === 'args.json' ? '{"fromFile":true}' : Promise.reject(new Error('no such file'))),
    readStdin: async () => '{"fromStdin":true}',
  };

  it('resolves the four --json forms', async () => {
    expect(await resolveCallArguments(null, io)).toEqual({});
    expect(await resolveCallArguments('{"inline":1}', io)).toEqual({ inline: 1 });
    expect(await resolveCallArguments('@args.json', io)).toEqual({ fromFile: true });
    expect(await resolveCallArguments('-', io)).toEqual({ fromStdin: true });
  });

  it('rejects invalid JSON and non-object payloads', async () => {
    await expect(resolveCallArguments('{nope', io)).rejects.toThrow(/not valid JSON/);
    await expect(resolveCallArguments('[1,2]', io)).rejects.toThrow(/JSON object/);
    await expect(resolveCallArguments('"str"', io)).rejects.toThrow(/JSON object/);
    await expect(resolveCallArguments('null', io)).rejects.toThrow(/JSON object/);
  });
});

// ---------------------------------------------------------------------------
// runCli end-to-end against the real registry (in-memory DB). Vitest resolves
// `@/` via its own alias, so no loader registration is needed here.
// ---------------------------------------------------------------------------

describe('contentFile', () => {
  it('names an image by its bytes and type; nothing without data', () => {
    const data = Buffer.from('not really a png').toString('base64');
    const a = contentFile({ type: 'image', data, mimeType: 'image/png' });
    expect(a.name).toMatch(/^[0-9a-f]{16}\.png$/);
    expect(a.bytes.toString()).toBe('not really a png');
    expect(contentFile({ type: 'image', data, mimeType: 'image/png' }).name).toBe(a.name);
    expect(contentFile({ type: 'audio', data, mimeType: 'audio/x-unknown' }).name).toMatch(/\.bin$/);
    expect(contentFile({ type: 'image', mimeType: 'image/png' })).toBeNull();
  });
});

describe('dashboardLinkNote', () => {
  it('maps outcomes to disk and sends games and levels to the view; nothing when no path is named', () => {
    const text = JSON.stringify({ preview_url: '/outcomes/g1/game.html', play: { url: '/api/sketches/g1/game' }, again: '/outcomes/g1/game.html' });
    const lines = dashboardLinkNote(text, { outcomesDir: '/home/x/out', cmd: 'mojulo' });
    expect(lines[0]).toMatch(/dashboard/);
    expect(lines).toContain('  /outcomes/g1/game.html -> /home/x/out/g1/game.html');
    expect(lines.filter((l) => l.includes('/outcomes/g1/game.html'))).toHaveLength(1);
    expect(lines.at(-1)).toMatch(/\/api\/sketches\/g1\/game: `mojulo script view`.*--out <dir>/);
    expect(dashboardLinkNote(JSON.stringify({ version: '3.2.0' }), { outcomesDir: '/x' })).toEqual([]);
  });
});

function capture(extra = {}) {
  const lines = { out: [], err: [] };
  return {
    lines,
    // `cmd` pins the invocation orient names: under `npx vitest` the live probe would say npx.
    io: { out: (l) => lines.out.push(l), err: (l) => lines.err.push(l), cmd: 'mojulo', ...extra },
  };
}

describe('runCli', () => {
  beforeAll(async () => {
    const server = await import('@/lib/mcp/server');
    await server.ensureToolsRegistered();
    // Deterministic test-only tools — invoking real tools' failure/slow
    // paths would couple the test to their internals.
    server.registerTool({
      name: '__cli_test_throws',
      description: 'test-only throwing tool',
      listed: false,
      handler: () => {
        throw new Error('deliberate test failure');
      },
    });
    server.registerTool({
      name: '__cli_test_echo',
      description: 'test-only echo tool',
      listed: false,
      inputSchema: {
        type: 'object',
        properties: {
          msg: { type: 'string' },
          n: { type: 'number' },
          on: { type: 'boolean' },
        },
      },
      handler: (input) => JSON.stringify(input),
    });
    server.registerTool({
      name: '__cli_test_image',
      description: 'test-only tool answering text and an image, as a UI board does',
      listed: false,
      handler: () => ({
        content: [
          { type: 'text', text: JSON.stringify({ ok: true, preview_url: '/outcomes/t/board.html' }) },
          { type: 'image', data: Buffer.from('board pixels').toString('base64'), mimeType: 'image/png' },
        ],
      }),
    });
    server.registerTool({
      name: '__cli_test_slow',
      description: 'test-only slow tool',
      listed: false,
      handler: () => new Promise((resolve) => setTimeout(() => resolve('late'), 300)),
    });
  }, 120_000); // registering every tool takes about 30 s with nothing cached, at the hook's default limit

  it('tools lists the connect surface: spine then packs, then the orient footer', async () => {
    const { lines, io } = capture();
    expect(await runCli(['tools'], io)).toBe(0);
    // Listing rows are the tab-separated ones (piped mode); the footer is prose.
    const rows = lines.out.filter((l) => l.includes('\t'));
    expect(rows.length).toBe(SPINE.length + PACKS.length);
    expect(rows[0].startsWith(`${SPINE[0]}\t`)).toBe(true);
    expect(rows.at(-1).startsWith(`${PACKS.at(-1).id}\t`)).toBe(true);
    expect(lines.out.at(-1)).toContain('`mojulo orient` first. If the route is unclear, use `mojulo call forward_context`');
  });

  // `install creative` installs nothing (creative ships with the base install), so an
  // override that leaves it out must be undone in MOJULO_PACKS, as tools/call already says.
  it('tools tells a MOJULO_PACKS override without creative to fix the override', async () => {
    const saved = process.env.MOJULO_PACKS;
    process.env.MOJULO_PACKS = 'recall';
    try {
      const { lines, io } = capture();
      expect(await runCli(['tools'], io)).toBe(0);
      const text = lines.out.join('\n');
      expect(text).toMatch(/not installed: .*pack_/);
      expect(text).toContain("include 'creative' in MOJULO_PACKS");
      expect(text).not.toMatch(/install creative/);
    } finally {
      if (saved === undefined) delete process.env.MOJULO_PACKS;
      else process.env.MOJULO_PACKS = saved;
    }
  });

  it('reads relative @files beside the caller after the bin changes directory', async () => {
    const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const path = await import('node:path');
    const dir = mkdtempSync(path.join(tmpdir(), 'mojulo-cli-'));
    const previous = process.env.MOJULO_INVOKE_CWD;
    try {
      process.env.MOJULO_INVOKE_CWD = dir;
      const file = path.join(dir, 'paint.json');
      writeFileSync(file, JSON.stringify({ msg: 'from the project' }));
      for (const input of ['@paint.json', '@' + file]) {
        const { io, lines } = capture();
        expect(await runCli(['call', '__cli_test_echo', '--json', input], io)).toBe(0);
        expect(JSON.parse(lines.out.join('\n')).msg).toBe('from the project');
      }
    } finally {
      if (previous === undefined) delete process.env.MOJULO_INVOKE_CWD;
      else process.env.MOJULO_INVOKE_CWD = previous;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('orient prints the initialize preamble, the packs mechanic, and the shell translation', async () => {
    const server = await import('@/lib/mcp/server');
    const { listHostProfiles } = await import('@/lib/mcp/hosts/registry');
    const { lines, io } = capture();
    expect(await runCli(['orient'], io)).toBe(0);
    const text = lines.out.join('\n');
    // Byte-for-byte the same preamble an MCP client receives at initialize.
    expect(text.startsWith(server.SERVER_INSTRUCTIONS)).toBe(true);
    for (const profile of [text, server.PLUGIN_PROFILE_INSTRUCTIONS]) {
      expect(profile).toContain('get_catalyst({id:"game-studio",stage:"reference"})');
    }
    expect(text).toContain(server.PACKS_INSTRUCTIONS_ADDENDUM.trim());
    // The CLI translation names the bin forms and the two env vars that stand in for clientInfo.
    expect(text).toMatch(/mojulo call tool --json/);
    expect(text).toMatch(/mojulo pack_x name --json/);
    expect(text).toContain('If the entry tool is clear, go straight to its help.');
    expect(text).toContain('Otherwise use `mojulo call forward_context` to choose.');
    expect(text).toMatch(/MOJULO_HOST=<profile>/);
    expect(text).toMatch(/MOJULO_SURFACE=box/);
    // Host ids come from the registry, never a hand-typed list.
    for (const p of listHostProfiles()) expect(text).toContain(p.id);
    expect(lines.err).toEqual([]);
  });

  it('orient and the tools footer name the invocation in use', async () => {
    const cmd = 'node scripts/mcp-stdio.mjs';
    const o = capture();
    expect(await runCli(['orient'], { ...o.io, cmd })).toBe(0);
    const text = o.lines.out.join('\n');
    expect(text).toContain(`\`${cmd} call tool --json`);
    expect(text).toContain(`\`${cmd} pack_x name --json`);
    expect(text).toContain(`\`${cmd} pack_x --json '{"manual":["a","b"]}'\``);
    expect(text).not.toMatch(/`mojulo (call|pack_x|help)/);
    const t = capture();
    expect(await runCli(['tools'], { ...t.io, cmd })).toBe(0);
    expect(t.lines.out.at(-1)).toContain(`\`${cmd} orient\` first. If the route is unclear, use \`${cmd} call forward_context\``);
  });

  it('pads columns on a TTY, tabs when piped', async () => {
    const tty = capture({ isTTY: true });
    expect(await runCli(['packs'], tty.io)).toBe(0);
    expect(tty.lines.out.every((l) => !l.includes('\t'))).toBe(true);
    // All descriptions start at the same column.
    expect(new Set(tty.lines.out.map((l) => l.match(/^\S+\s+/)[0].length)).size).toBe(1);

    const piped = capture({ isTTY: false });
    expect(await runCli(['packs'], piped.io)).toBe(0);
    expect(piped.lines.out.every((l) => l.includes('\t'))).toBe(true);
  });

  it('tools <pack> lists members; unknown pack is a usage error', async () => {
    const { lines, io } = capture();
    expect(await runCli(['tools', 'pack_plan'], io)).toBe(0);
    const names = lines.out.map((l) => l.split('\t')[0]);
    expect(names).toEqual(
      expect.arrayContaining(['enter_plan_mode', 'forge_plan', 'get_plan'])
    );

    const bad = capture();
    expect(await runCli(['tools', 'pack_nope'], bad.io)).toBe(2);
    expect(bad.lines.err.join('\n')).toMatch(/unknown pack/);
  });

  it('help prints description + schema; unknown tool exits 2', async () => {
    const { lines, io } = capture();
    expect(await runCli(['help', 'version'], io)).toBe(0);
    const text = lines.out.join('\n');
    expect(text).toMatch(/^# version/);
    expect(text).toMatch(/inputSchema:/);

    const bad = capture();
    expect(await runCli(['help', 'no_such_tool'], bad.io)).toBe(2);
  });

  it('call invokes a tool and prints its content to stdout', async () => {
    const { lines, io } = capture();
    expect(await runCli(['call', 'version'], io)).toBe(0);
    expect(lines.out.length).toBeGreaterThan(0);
    expect(lines.err.length).toBe(0);
  });

  it('call coerces schema flags and merges them over --json (flags win)', async () => {
    const { lines, io } = capture();
    expect(
      await runCli(
        ['call', '__cli_test_echo', '--json', '{"msg":"base","n":1}', '--msg', 'hello', '--on', '--n', '2.5'],
        io
      )
    ).toBe(0);
    expect(JSON.parse(lines.out.join('\n'))).toEqual({ msg: 'hello', n: 2.5, on: true });

    const bad = capture();
    expect(await runCli(['call', '__cli_test_echo', '--nope', 'x'], bad.io)).toBe(2);
    expect(bad.lines.err.join('\n')).toMatch(/unknown argument --nope/);
  });

  it('--quiet suppresses output but keeps the exit code', async () => {
    const ok = capture();
    expect(await runCli(['call', 'version', '--quiet'], ok.io)).toBe(0);
    expect(ok.lines.out.length).toBe(0);

    const failed = capture();
    expect(await runCli(['call', '__cli_test_throws', '--quiet'], failed.io)).toBe(1);
  });

  it('--timeout exits 124 when the tool outlasts it, 0 when it answers', async () => {
    const slow = capture();
    expect(await runCli(['call', '__cli_test_slow', '--timeout', '50'], slow.io)).toBe(124);
    expect(slow.lines.err.join('\n')).toMatch(/did not answer within 50ms/);

    const fast = capture();
    expect(await runCli(['call', '__cli_test_slow', '--timeout', '5000'], fast.io)).toBe(0);
  });

  it('pack sugar: bare pack unveils; member dispatch runs through the pack', async () => {
    const unveil = capture();
    expect(await runCli(['pack_plan'], unveil.io)).toBe(0);
    const text = unveil.lines.out.join('\n');
    expect(text).toMatch(/pack_plan/);
    expect(text).toMatch(/Members — dispatch THROUGH this pack/);

    const manual = capture();
    expect(await runCli(['pack_plan', '--manual', 'forge_plan'], manual.io)).toBe(0);
    expect(manual.lines.out.join('\n')).toMatch(/### forge_plan/);

    const dispatch = capture();
    expect(await runCli(['pack_stash', 'list_cooks'], dispatch.io)).toBe(0);

    // Pack-level args, as `pack_plan({ manual: … })` takes them over MCP: a string or a list via
    // --json, the same bytes as the dedicated --manual form.
    const one = capture();
    expect(await runCli(['pack_plan', '--json', '{"manual":"forge_plan"}'], one.io)).toBe(0);
    expect(one.lines.out).toEqual(manual.lines.out);
    const list = capture();
    expect(await runCli(['pack_plan', '--json', '{"manual":["forge_plan","get_plan"]}'], list.io)).toBe(0);
    const listed = list.lines.out.join('\n');
    expect(listed).toMatch(/### forge_plan/);
    expect(listed).toMatch(/### get_plan/);
    const commas = capture();
    expect(await runCli(['pack_plan', '--manual', 'forge_plan,get_plan'], commas.io)).toBe(0);
    expect(commas.lines.out).toEqual(list.lines.out);
    // tool + args through --json is the same dispatch as the `pack_x <tool>` form.
    const viaJson = capture();
    expect(await runCli(['pack_stash', '--json', '{"tool":"list_cooks","args":{}}'], viaJson.io)).toBe(0);
    expect(viaJson.lines.out).toEqual(dispatch.lines.out);
    // An empty pack-level call is the unveil.
    const empty = capture();
    expect(await runCli(['pack_plan', '--json', '{}'], empty.io)).toBe(0);
    expect(empty.lines.out).toEqual(unveil.lines.out);
    // Flags are checked against the dispatcher's schema.
    const bogus = capture();
    expect(await runCli(['pack_plan', '--bogus', '1'], bogus.io)).toBe(2);
    expect(bogus.lines.err[0]).toMatch(/schema properties: tool, args, manual/);

    // A tool that is not a dispatch target of this pack fails at the
    // dispatcher (tool-level error, not usage).
    const wrongPack = capture();
    expect(await runCli(['pack_plan', 'list_cooks'], wrongPack.io)).toBe(1);

    const unknownPack = capture();
    expect(await runCli(['pack_nope', 'whatever'], unknownPack.io)).toBe(2);
  });

  it('call exit codes: 1 for tool errors, 2 for usage', async () => {
    const threw = capture();
    expect(await runCli(['call', '__cli_test_throws'], threw.io)).toBe(1);
    expect(threw.lines.out.join('\n')).toMatch(/deliberate test failure/);

    const unknown = capture();
    expect(await runCli(['call', 'no_such_tool'], unknown.io)).toBe(2);

    const badJson = capture();
    expect(await runCli(['call', 'version', '--json', '{nope'], badJson.io)).toBe(2);
    expect(badJson.lines.err.join('\n')).toMatch(/not valid JSON/);
  });

  it('call writes a result\'s image to a file and names it after the text; dashboard paths get a note', async () => {
    const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const dir = mkdtempSync(path.join(os.tmpdir(), 'mojulo-cli-files-'));
    try {
      const { lines, io } = capture({ filesDir: dir, env: { MOJULO_OUTCOMES_DIR: '/data/outcomes' } });
      expect(await runCli(['call', '__cli_test_image'], io)).toBe(0);
      expect(JSON.parse(lines.out[0])).toEqual({ ok: true, preview_url: '/outcomes/t/board.html' });
      const [, file] = lines.out[1].match(/^\[image\] (\S+) \(image\/png, 1 KB\): read this file/) || [];
      expect(file && path.dirname(file)).toBe(dir);
      expect(readFileSync(file, 'utf8')).toBe('board pixels');
      expect(lines.err).toContain(`  /outcomes/t/board.html -> ${path.join('/data/outcomes', 't/board.html')}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('MOJULO_HOST gives the CLI session the host\'s clientInfo, as initialize would', async () => {
    const { getClientInfo, _resetClientBindingsForTests } = await import('@/lib/mcp/client-bindings');
    try {
      const { io } = capture({ env: { MOJULO_HOST: 'claude-code' } });
      expect(await runCli(['call', 'version', '--quiet'], io)).toBe(0);
      expect(getClientInfo('cli')).toEqual({ name: 'claude-code', version: 'cli' });
    } finally {
      _resetClientBindingsForTests();
    }
  });

  it('usage errors print USAGE to stderr and exit 2', async () => {
    const { lines, io } = capture();
    expect(await runCli(['bogus'], io)).toBe(2);
    expect(lines.err.join('\n')).toMatch(/Usage:/);
    expect(lines.out.length).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// The bin boots without sharp (grok-headless-affordances P1). An
// `npm install --omit=optional` leaves sharp's native half out and makes
// `import 'sharp'` throw; thirteen modules on the registration path used to
// import it statically, so every CLI command died before `version` could
// print. Spawn the REAL bin (loader hook, paths, chdir, registration) with a
// resolver hook that refuses the `sharp` specifier outright — stricter than
// the field case, where resolve succeeds and evaluation throws — and assert
// the version answer still comes back with exit 0.
// ---------------------------------------------------------------------------

describe('mcp-stdio bin without sharp', () => {
  it('call version exits 0 and prints the version with sharp refused by a loader hook', async () => {
    const { spawnSync } = await import('node:child_process');
    const { mkdtempSync, readFileSync } = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');

    const controlDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const { version } = JSON.parse(readFileSync(path.join(controlDir, 'package.json'), 'utf8'));

    // Two nested data: modules — the --import entry registers the hook; the hook refuses sharp.
    // The --import entry announces the hook on stderr: with the embedding runtime an
    // opt-in install group (nothing on the boot path imports sharp any more), the
    // refusal is no longer guaranteed to fire in-band, so the proof that the hook
    // was armed is its own line rather than a failed import. The line is written on
    // the main thread once register() returns (it returns after the hook module has
    // loaded); a line from the hooks thread's own initialize() reaches stderr
    // asynchronously and can be lost when the process exits (Node 24.21 lost it).
    const hookSrc = [
      'export function resolve(specifier, context, next) {',
      "  if (specifier === 'sharp') throw new Error('sharp refused by the no-sharp test hook');",
      '  return next(specifier, context);',
      '}',
    ].join('\n');
    const hookUrl = `data:text/javascript,${encodeURIComponent(hookSrc)}`;
    const importSrc = `import { register } from 'node:module';\nregister(${JSON.stringify(hookUrl)});\nprocess.stderr.write('no-sharp test hook armed\\n');`;
    const importUrl = `data:text/javascript,${encodeURIComponent(importSrc)}`;

    // A throwaway MOJULO_HOME so the child touches neither ~/.mojulo nor this
    // process's in-memory settings; strip every inherited data-path override.
    const home = mkdtempSync(path.join(os.tmpdir(), 'mojulo-no-sharp-'));
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([k]) => !k.startsWith('MOJULO_') && !['SQLITE_PATH', 'ARTIFACTS_DIR', 'STORAGE_ROOT'].includes(k),
      ),
    );
    env.MOJULO_HOME = home;

    const r = spawnSync(
      process.execPath,
      ['--import', importUrl, path.join(controlDir, 'scripts', 'mcp-stdio.mjs'), 'call', 'version', '--timeout', '60000'],
      { cwd: controlDir, env, encoding: 'utf8', timeout: 120_000 },
    );
    expect(r.error).toBeUndefined();
    expect(r.status, `stderr:\n${r.stderr}`).toBe(0);
    expect(r.stdout).toContain(`"version": "${version}"`);
    // The hook was armed (its own line), and nothing on the boot path crashed on it.
    expect(r.stderr).toMatch(/no-sharp test hook armed/);
    expect(r.stderr).not.toMatch(/triggerUncaughtException/);
  }, 150_000);
});

describe('usage names the command this caller types', () => {
  it('reads as written for the bin, and says which word to type for any other door', async () => {
    const { usage, USAGE } = await import('./mcp-cli.mjs');
    expect(usage()).toBe(USAGE);
    expect(usage('mojulo')).toBe(USAGE);
    expect(usage('node scripts/mcp-stdio.mjs').split('\n')[0]).toBe('Usage (type `node scripts/mcp-stdio.mjs` where it says `mojulo`):');
    expect(usage('npx -y mojulo@3.0.0').split('\n').slice(1).join('\n')).toBe(USAGE.split('\n').slice(1).join('\n'));
  });
});
