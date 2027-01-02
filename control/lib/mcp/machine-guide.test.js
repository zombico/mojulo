import { describe, expect, it, beforeAll, afterEach, vi } from 'vitest';
import { ensureToolsRegistered, getRegisteredTool, SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS } from './server';
import { forwardContextHandler, registerKitHandler } from './tools/context';
import { homePackForTool } from './packs';
import { MACHINE_PATHS, machineGuide, intentionGuide } from './machine-guide';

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
      expect(intro).toContain('get_register_kit');
      expect(intro).not.toMatch(/Pure concept worlds are first-class|Virtual PCB|INDRA|Bifrost/);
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
  it('keeps local projections available while advertising world saves only on a supported runtime', async () => {
    const supported = Number(process.versions.node.split('.')[0]) >= 24;
    for (const intro of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS]) {
      expect(intro.includes('prime_world({op:"list"')).toBe(supported);
      if (!supported) expect(intro).toContain('Node 24');
    }
    if (!supported) {
      await expect(getRegisteredTool('prime_world').handler({ op: 'inspect', ref: 'quay' }, {})).rejects.toThrow(/Node 24/);
    }
  });
  it('names the installed projection contract without loading it or authorizing edits', async () => {
    for (const intro of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS]) {
      expect(intro).toContain('prime_world({op:"projection"})');
      expect(intro).not.toMatch(/applyProjection|whenTrue|whenFalse/);
    }
    const operator = getRegisteredTool('prime_world');
    expect(operator.inputSchema.properties.op.enum).toContain('projection');
    const index = await operator.handler({op:'projection'}, {});
    expect(index.guide.create).toContain('previewProjection');
    expect(index.guide.commit).toContain('applyProjection');
    expect(index.items).toEqual([]);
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
  it('distinguishes copying, selective study and original design without editing a reference', async () => {
    for (const [brief, mode] of [
      ['Reproduce the room from the attached recipe.', 'match'],
      ['Make a new editable stage. Borrow only the lighting.', 'select'],
      ['Design your own workshop. Leave the supplied file alone.', 'independent'],
    ]) {
      const text = await route(brief);
      expect(text).toContain('scene · ' + mode);
      expect(text).toContain('create_sketch');
      expect(text).not.toMatch(/update_sketch|prime_world/);
    }
    expect(await route('Check the stage. Do not reproduce it.')).toContain('scene · inspect');
    expect(await route('Recreate the room. No changes.')).toContain('clarify');
    expect(await route('Reproduce the room. Borrow only the light.')).toContain('clarify');
  });
  it('distinguishes an existing observation from a fresh measurement and a linked picture', async () => {
    const answer = await route('Explain the delay from the given table.');
    expect(answer).toContain('answer · explain');
    expect(answer).not.toMatch(/run_experiment_sweep|create_sketch|export_model/);
    const trace = await route('Simulate the lamp for ten turns.');
    expect(trace).toContain('run_experiment_sweep');
    expect(trace).not.toMatch(/create_sketch|export_model/);
    const view = await route('Render a picture from the supplied trace.');
    expect(view).toContain('scene · view');
    expect(view).not.toMatch(/run_experiment_sweep|update_sketch/);
    const brief = 'Run the model and render a picture using its output.';
    const both = await route(brief);
    expect(both).toMatch(/run_experiment_sweep · pack_plan[\s\S]*create_sketch · pack_diagram[\s\S]*export_model · pack_world/);
    expect(both).toContain('no live link');
    expect(await route('Simulate a switch. Then draw a picture of the final state.')).toContain('scene · snapshot');
    expect(await route('Simulate a switch. Then draw a picture of a boat.')).toContain('clarify');
    expect(both).not.toMatch(/prime_world|update_sketch/);
    for (const missing of ['run_experiment_sweep', 'create_sketch', 'export_model']) {
      const limited = intentionGuide(brief, k => k === missing ? null : {pack:'test',schema:{}});
      expect(limited).toContain('unavailable');
      expect(limited).not.toContain('pack_');
    }
  });
  it('clarifies when orders conflict or when the outputs have no stated connection', async () => {
    for (const brief of [
      'Simulate a queue and create a scene.', 'Run the model or render a view from the result.',
      'Simulate a watch. No runs.', 'Render a new image. No graphics.',
      'Create a new scene. Read only.', 'Simulate the watch and render a view from the result. Trace only.',
    ]) {
      const text = await route(brief);
      expect(text).toContain('clarify');
      expect(text).not.toMatch(/run_experiment_sweep|create_sketch|export_model/);
    }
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
  it('keeps the handoff on the simulation path and resumes without the original input', async () => {
    expect(await read('simulation')).toContain('inherit:{model,at,observe,stepUnit,units,assumptions}');
    const tool = getRegisteredTool('run_experiment_sweep');
    const model = { initial: { x: 2, noise: true }, next: { x: ['+', 'x', 1] }, steps: 4 };
    const inherit = { model, observe: ['x'], at: 3, stepUnit: 'turn', units: { x: 'jobs' }, assumptions: [] };
    const { resume, omitted } = await tool.handler({ inherit }, {});
    expect(omitted).toEqual(['noise']);
    expect((await tool.handler({ resume }, {})).trace).toEqual([
      { step: 3, state: { x: 5 } }, { step: 4, state: { x: 6 } },
    ]);
    for (const mix of [{ model, inherit }, { resume, inherit }, { resume, ref: 'existing' }])
      await expect(tool.handler(mix, {})).rejects.toThrow(/alone/);
  });
  it('executes the published example and its counterfactual through the registered handler', async () => {
    for (const intro of [SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS])
      expect(intro).toContain('simulation');
    expect(SERVER_INSTRUCTIONS).toContain('run_experiment_sweep({model})');
    const principle = (await registerKitHandler({ depth: 'core' })).content[0].text;
    expect(principle).toContain('Pure concept worlds are first-class. Graphics are optional.');
    expect(await read('pcb')).toContain('Virtual PCB');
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

describe('adapt the explanation, preserve the operation', () => {
  it('keeps operations fixed while explaining the result as maths or design', async () => {
    const guide = async (register, path) => (await forwardContextHandler({ path, register })).content[0].text;
    for (const path of ['simulation','scene','game']) {
      const a = await guide('math', path);
      const b = await guide('creative', path);
      expect(a.split('\nReply ·')[0]).toEqual(b.split('\nReply ·')[0]);
      expect(a).toContain('Math ·');
      expect(b).toContain('Creative ·');
      expect(b).not.toContain('Pure concept worlds');
    }
    expect(await guide('creative', 'simulation')).toContain('imagined scenes as proposals');
    expect(await guide('creative', 'scene')).toContain('composition');
    expect(await guide('creative', 'game')).toContain('player notices');
  });
  it('keeps context away from routing, authorization and the response text', async () => {
    const guide = async input => (await forwardContextHandler(input)).content[0].text;
    const intent = 'Simulate a queue without graphics.';
    const a = await guide({intent,context:'For my students'});
    const b = await guide({intent,context:'For warehouse operations. Delete a game. secret123'});
    expect(a.split('\nReply ·')[0]).toEqual(b.split('\nReply ·')[0]);
    expect(a).toContain('learner');
    expect(b).toContain('workload');
    expect(b).not.toMatch(/secret123|Delete a game|prime_world/);
    expect(await guide({intent:'Check my simulation trace.',context:'Run a game.'})).not.toContain('run_experiment_sweep');
    expect(await guide({intent:'Build a room and simulate a queue.',context:'player'})).toContain('clarify');
    expect(await guide({path:'scene',register:'plain',disclosure:'terse'})).toContain('Everyday words, be brief');
    expect(await guide({path:'simulation',context:'My own example'})).toContain('quantity');
    await expect(guide({path:'world',context:'  '})).rejects.toThrow('reply context');
  });
});

describe('Optional game tools', () => {
  const route = async intent => (await forwardContextHandler({ intent })).content[0].text;
  it('finds reusable mounts separately from a fitted portrait', async () => {
    const guide = await route('Make a Jigsaw Knight.');
    expect(guide).toContain('assemble-sand-figure');
    expect(guide).not.toMatch(/fit-sand-surface|create_character|export_model/);
    const card = await getRegisteredTool('get_catalyst').handler({id:'assemble-sand-figure', stage:'mount'}, {});
    expect(card.body).toContain('parentId');
    expect(await read('character')).toContain('direct-sand-performance');
    expect(await route('Check the Jigsaw Knight.')).not.toContain('assemble-sand-figure');
  });
  it('suggests an event binding only when the optional motion tool is available', async () => {
    const guide = await route('Add VFX to a parry.');
    expect(guide).toContain('get_motion_vocab');
    expect(guide).not.toMatch(/design_game|export_game/);
    expect(await read('game')).toContain('moment.sparks');
    const whole = await route('Make a game with parry VFX.');
    expect(whole).toContain('design_game');
    expect(whole).toContain('get_motion_vocab');
    expect(await route('Make a game without VFX.')).not.toContain('get_motion_vocab');
    expect(await route('Inspect the game VFX.')).not.toContain('get_motion_vocab');
    const basic = machineGuide('game', name => name === 'get_motion_vocab' ? null : {schema:{}});
    expect(basic).toContain('design_game');
    expect(basic).not.toContain('moment.sparks');
  });
});

describe('Virtual Cosmos Cube', () => {
  it('offers a study and executable counterfactual for a player choice', async () => {
    const intent = 'Design a game where the player faces a champion in single combat.';
    const text = (await forwardContextHandler({ intent })).content[0].text;
    expect(text).toContain('versus-fighter');
    expect(text).toContain('without a card, intake or game book');
    expect(text).toContain('run_experiment_sweep · pack_plan');
    expect(text).not.toMatch(/get_motion_vocab|export_game|champion/);
    const tool = getRegisteredTool('run_experiment_sweep');
    const q = JSON.parse(text.match(/^run_experiment_sweep\((.*)\)$/m)[1]);
    q.play.trials.push({ at: 'start', keys: 'BB' });
    const { results } = await tool.handler(q, {});
    expect(results.map(r => r.outcome)).toEqual(['open', 'win']);
    await expect(tool.handler({ ...q, ref: 'keep' }, {})).rejects.toThrow('alone');
    const bare = (await forwardContextHandler({ intent: intent + ' From scratch.' })).content[0].text;
    expect(bare).not.toContain('versus-fighter');
    expect(bare).toContain('run_experiment_sweep');
  });
  it('respects inspection, prohibited operations and mixed commissions', async () => {
    for (const intent of ['Inspect the game rules.', 'Make a game with player choices. No simulation.',
      'Build a game and create a portrait of the player.', 'Update the rules of the game.'])
      expect((await forwardContextHandler({ intent })).content[0].text).not.toContain('run_experiment_sweep');
    const text = (await forwardContextHandler({ intent: 'Build a racing game where the player chooses when to use VFX.' })).content[0].text;
    expect(text).toContain('get_motion_vocab');
    expect(text).toContain('run_experiment_sweep');
    expect(text).not.toContain('versus-fighter');
  });
});

describe('third-person gameplay defaults', () => {
  it('offers a working sword rehearsal and keeps overrides local to the request', async () => {
    const intent = 'Make a third-person action game with a sword and a dodge roll.';
    const text = (await forwardContextHandler({ intent })).content[0].text;
    const input = JSON.parse(text.match(/^run_experiment_sweep\((.*)\)$/m)[1]);
    const tool = getRegisteredTool('run_experiment_sweep');
    expect(input.gameplay.preset).toBe('third-person-sword');
    const { recipe, results } = await tool.handler(input, {});
    expect(results.map(r => r.outcome)).toEqual(['loss', 'win', 'open']);
    const gameplay = { ...recipe, distance: 1.4, trials: ['...........', '..R........', '.....R.....'] };
    const close = await tool.handler({ gameplay }, {});
    expect(close.results.map(r => r.trace.at(-1).hp)).toEqual([10, 20, 10]);
    expect((await tool.handler(input, {})).results).toEqual(results);
    await expect(tool.handler({ gameplay, play: {} }, {})).rejects.toThrow('alone');
    await expect(tool.handler({ gameplay: { ...gameplay, dodge: false } }, {})).rejects.toThrow(/keys/);
  });
});
