import { describe, expect, it, beforeAll, afterEach, vi } from 'vitest';
import { ensureToolsRegistered, getRegisteredTool, SERVER_INSTRUCTIONS, PLUGIN_PROFILE_INSTRUCTIONS } from './server';
import { forwardContextHandler } from './tools/context';
import { homePackForTool } from './packs';
import { MACHINE_PATHS, machineGuide } from './machine-guide';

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
