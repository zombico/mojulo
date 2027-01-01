import { describe, expect, it, beforeAll, afterEach, vi } from 'vitest';
import { ensureToolsRegistered, getRegisteredTool, SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS } from './server';
import { forwardContextHandler } from './tools/context';
import { homePackForTool } from './packs';
import { MACHINE_PATHS, intentionGuide, machineGuide } from './machine-guide';

const read = async path => (await forwardContextHandler({ path })).content[0].text;
beforeAll(async () => {
  process.env.SQLITE_PATH = ':memory:';
  process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
  await ensureToolsRegistered();
}, 60000);
afterEach(() => vi.unstubAllEnvs());

describe('Simulation computing orientation', () => {
  it('makes each path reachable without loading the full routing index', async () => {
    expect(getRegisteredTool('forward_context').inputSchema.properties.path.enum).toEqual(MACHINE_PATHS);
    for (const intro of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS]) {
      expect(intro).toContain('simulation computing');
      expect(intro).toContain('own manual');
      for (const path of MACHINE_PATHS) expect(intro).toContain(path);
    }
    expect(SERVER_INSTRUCTIONS.length).toBeLessThan(3400);
    for (const path of MACHINE_PATHS) {
      const guide = await read(path);
      expect(guide.length).toBeLessThan(1700);
      expect(guide).not.toContain('unavailable here');
      if (path === 'pcb') continue;
      const rows = [...guide.matchAll(/^(\w+) · (pack_\w+)(.*)$/gm)];
      expect(rows.length).toBeGreaterThan(0);
      for (const [, name, pack, requirements] of rows) {
        expect(homePackForTool(name).id).toBe(pack);
        const required = getRegisteredTool(name).inputSchema.required || [];
        expect(requirements).toBe(required.length ? ' · requires ' + required.join(', ') : '');
      }
    }
  });
  it('keeps the default index distinct and rejects typos', async () => {
    expect(await read(undefined)).toContain('routing index');
    await expect(read('constructor')).rejects.toThrow('Choose a path');
  });
  it('withholds unsupported routes and uses live schema requirements', async () => {
    const lookup = name => name === 'update_sketch' ? null : {pack:'pack_example',schema:{required:['example']}};
    expect(machineGuide('scene',lookup)).not.toContain('create_sketch');
    expect(machineGuide('pcb',lookup)).toContain('scene · Full route unavailable');
    expect(machineGuide('world',lookup)).toContain('pack_example · requires example');
    vi.stubEnv('MOJULO_PACKS', 'recall');
    expect(await read('scene')).toContain('unavailable here');
  });
});

describe('Intention on the public routing surface', () => {
  const route = async intent => (await forwardContextHandler({ intent })).content[0].text;
  it('keeps observations separate from actions and ignores a list of prohibited edits', async () => {
    const text = await route('Check my saved game. Do not teach, move the lamp, or edit the room.');
    expect(text).toContain('world · inspect');
    expect(text).toContain('prime_world · pack_game');
    expect(text).not.toMatch(/op:"act"|create_sketch|update_sketch/);
    const revise = await route('Move the lamp. Leave the resident alone.');
    expect(revise).toContain('update_sketch');
    expect(revise).not.toMatch(/create_sketch|prime_world/);
  });
  it('withholds competing, oversized and unavailable paths', async () => {
    expect(await route('Create a portrait and build a game.')).toContain('clarify');
    await expect(route(' '.repeat(2001))).rejects.toThrow('short intention');
    await expect(forwardContextHandler({ path: 'game', intent: 'Change the light.' })).rejects.toThrow('either');
    vi.stubEnv('MOJULO_PACKS', 'recall');
    const text = await route('Move the lamp.');
    expect(text).toContain('unavailable');
    expect(text).not.toContain('update_sketch');
  });
});

describe('on-demand report comparisons', () => {
  it('keeps the monthly study out of startup and unrelated requests', async () => {
    for (const text of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS, await read('pcb'), await read('scene')])
      expect(text).not.toMatch(/inquiry|monthly|addShift|streamline/);
    const ask = async intent => (await forwardContextHandler({ intent })).content[0].text;
    const route = await ask('Analyze my monthly financial and operational reports.');
    expect(route).toContain('simulation · inquiry');
    expect(route).toContain('run_experiment_sweep · pack_plan');
    expect(route.length).toBeLessThan(400);
    expect(route).not.toMatch(/monthly|trace|streamline|addShift/);
    expect(await ask('Build a room. Do not review the monthly reports.')).toContain('scene · guide');
    expect(await ask('Review monthly reports and build a game.')).toContain('clarify');
    expect(await ask('Inspect my saved game inventory.')).toContain('world · inspect');
    const tool = getRegisteredTool('run_experiment_sweep');
    const help = await tool.handler({ inquiry: {} }, {});
    const summary = await tool.handler(help.example, {});
    expect(summary.change).toBe(-2000);
    expect(JSON.stringify(summary).length).toBeLessThan(250);
    await expect(tool.handler({ ...help.example, ref: 'design' }, {})).rejects.toThrow('inquiry alone');
  });
});

describe('dashboard requests', () => {
  const ask = async intent => (await forwardContextHandler({ intent })).content[0].text;
  it('offers a compact comparison on a request to make a business dashboard', async () => {
    for (const brief of [
      'Make me a beautiful dashboard that helps me understand what happened to my business this month and what I should investigate next.',
      'Create a sales dashboard from the attached CSVs.',
      'Design a dashboard of operational metrics.',
    ]) {
      const text = await ask(brief);
      expect(text).toContain('simulation · inquiry');
      expect(text).toContain('run_experiment_sweep · pack_plan');
      expect(text).toContain('Bind labels and findings to each checked period.');
      expect(text).not.toMatch(/create_sketch|example|monthly|addShift/);
      expect(text.length).toBeLessThan(400);
    }
  });
  it('leaves ambiguous requests, prohibitions, inspection and unavailable tools alone', async () => {
    for (const brief of [
      'Make a car dashboard.', 'Build a dashboard for my game.',
      'Inspect the current sales dashboard.', 'Build a room. Do not make a data dashboard.',
      'Make a sales dashboard and build a game.',
    ]) expect(await ask(brief)).not.toContain('run_experiment_sweep');
    const hidden = intentionGuide('Make a business dashboard.', () => null);
    expect(hidden).toContain('unavailable');
    expect(hidden).not.toContain('run_experiment_sweep');
  });
});

describe('pure concept worlds on the public surface', () => {
  it('executes the published example and its counterfactual through the registered handler', async () => {
    for (const intro of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS])
      expect(intro).toContain('Pure concept worlds are first-class. Graphics are optional.');
    expect(await read(undefined)).toContain('path:"simulation"');
    const guide = await read('simulation');
    expect(guide).toContain('run_experiment_sweep · pack_plan');
    expect(guide).not.toMatch(/export_model|create_sketch|prime_world/);
    const input = JSON.parse(guide.match(/^run_experiment_sweep\((.*)\)$/m)[1]);
    const tool = getRegisteredTool('run_experiment_sweep');
    expect(tool.inputSchema.properties.model.required).toEqual(['initial', 'next', 'steps']);
    for (const rate of [1, 2, 3]) {
      input.model.initial.rate = rate;
      const { trace } = await tool.handler(input, {});
      expect(trace.every(({ state }) => state.waiting + state.done === 4)).toBe(true);
      expect(trace.find(row => !row.state.waiting).step).toBe(Math.ceil(4 / rate));
    }
    await expect(tool.handler({ ...input, ref: 'existing' }, {})).rejects.toThrow('model alone');
  });

  it('routes explicit requests and respects evidence-only and unavailable cases', async () => {
    const route = async intent => (await forwardContextHandler({ intent })).content[0].text;
    for (const intent of ['Simulate a queue without graphics.', 'Build a pure concept world.', 'Run a numerical model.', 'Model a queue over 10 steps.'])
      expect(await route(intent)).toContain('simulation · guide');
    expect(await route('Check my simulation trace.')).not.toContain('run_experiment_sweep');
    expect(await route('Build a room and simulate a queue.')).toContain('clarify');
    expect(await route('Build a room. Do not run a simulation.')).toContain('scene · guide');
    expect(machineGuide('simulation', () => null)).not.toContain('run_experiment_sweep');
  });
});
