import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cliTree, cmd, MIN_VERSION, PLUGIN_FIELDS, MAKER_TOOLS } from './plugin-cli.mjs';
import { STARTS, readCard } from './plugin-skills.mjs';

const MCP_JSON = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../plugins/mojulo/.claude-plugin/plugin.json'), 'utf8'));
const V = '9.9.9';

// The CLI shape is what the plugin directory takes from an organization that is not Verified: only Markdown, JSON and
// a PNG, and no server. These hold that line, and that it says the same as the MCP shape it is made from.
describe('the Claude plugin\'s CLI shape', () => {
  const tree = cliTree(V);

  it('holds no server, package, lockfile, hook or script: Markdown, JSON, a license and a PNG icon', () => {
    for (const p of Object.keys(tree)) expect(p).toMatch(/(\.md|\.json|^LICENSE|\/icon\.png)$/);
    expect(Object.keys(tree).some((p) => /package(-lock)?\.json$|hooks|node_modules/.test(p))).toBe(false);
    const plugin = JSON.parse(tree['plugins/mojulo/.claude-plugin/plugin.json']);
    expect(plugin).not.toHaveProperty('mcpServers');
    expect(plugin).toMatchObject({ name: MCP_JSON.name, version: V, description: MCP_JSON.description });
    // Only fields Claude Code reads: the directory refuses the rest (`network` among them) from an unverified org.
    for (const k of Object.keys(plugin)) expect(PLUGIN_FIELDS).toContain(k);
    expect(plugin).not.toHaveProperty('network');
    expect(tree['plugins/mojulo/.claude-plugin/icon.png'].subarray(1, 4).toString()).toBe('PNG');
  });

  it('keeps the studio name and project description across both Claude distributions', () => {
    const listing = JSON.parse(tree['.claude-plugin/marketplace.json']);
    const source = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../.claude-plugin/marketplace.json'), 'utf8'));
    const plugin = JSON.parse(tree['plugins/mojulo/.claude-plugin/plugin.json']);
    expect(plugin.displayName).toBe('Mojulo 3D Studio');
    expect(plugin.displayName).toBe(MCP_JSON.displayName);
    expect(listing.description).toBe(source.description);
    expect(listing.plugins[0].description).toBe(MCP_JSON.description);
    expect(source.plugins[0].description).toBe(MCP_JSON.description);
    for (const p of ['README.md', 'plugins/mojulo/README.md']) {
      expect(tree[p]).toContain(plugin.displayName);
      expect(tree[p]).toContain(plugin.description);
    }
  });

  it('runs every start from the shell at its own version', () => {
    for (const start of STARTS) {
      const skill = tree[`plugins/mojulo/skills/${start.name}/SKILL.md`];
      const { entry } = readCard(start.cards[0]);
      expect(skill).toContain(`${cmd(V)} help ${entry}`);
      expect(skill).not.toContain('ToolSearch');
    }
    const main = tree['plugins/mojulo/skills/mojulo/SKILL.md'];
    expect(main).toContain(`${cmd(V)} call <tool>`);
    expect(main).toContain('script recipes --out');
    expect(main.match(/^description: .*$/m)[0])
      .toBe(readFileSync(resolve(import.meta.dirname, '../../plugins/mojulo/skills/mojulo/SKILL.md'), 'utf8').match(/^description: .*$/m)[0]);
  });

  it('tells the person plainly that it runs mojulo from npm', () => {
    expect(tree['plugins/mojulo/README.md']).toContain(`npx -y mojulo@${V}`);
  });

  it('asks no one to add a server it does not declare: the MCP plugin is named, never its install steps', () => {
    // The directory refuses text that has Claude or the person add an undeclared MCP server, and a local one at all
    // from an organization that is not Verified; naming another plugin of ours, without its address or install, is allowed.
    for (const [p, text] of Object.entries(tree)) {
      if (!/\.(md|json)$/.test(p)) continue;
      expect(text, p).not.toMatch(/\/plugin (marketplace add|install)|claude mcp add|mcpServers|local MCP server/i);
      // Nor names one: mcp__plugin_mojulo_mojulo__<tool> is a server named mojulo in this very plugin, which declares none.
      expect(text, p).not.toMatch(/mcp__|MCP (server|tool)s?/i);
      expect(text, p).not.toMatch(/lib\/mcp\//);
    }
    expect(tree['plugins/mojulo/README.md']).toContain("Mojulo's other plugin");
  });

  it('hands delegated work to a maker that reaches only the shell, and pre-approves nothing anywhere', () => {
    const agent = tree['plugins/mojulo/agents/mojulo-maker.md'];
    expect(agent.match(/^tools: (.*)$/m)[1].split(', ')).toEqual([...MAKER_TOOLS]);
    expect(agent).toContain(`${cmd(V)} call <tool>`);
    // The directory refuses any allowed-tools beyond Read, Grep, Glob and LS from an organization that is not Verified.
    for (const [p, text] of Object.entries(tree)) if (/\.md$/.test(p)) expect(text, p).not.toMatch(/^allowed-?tools:/im);
  });

  it('refuses a version whose CLI the skills would overstate, and one that is not a release', () => {
    expect(() => cliTree('3.2.0')).toThrow(new RegExp(`before ${MIN_VERSION}`));
    expect(() => cliTree('3.3.0-rc.1')).toThrow(/not a release/);
    expect(() => cliTree(MIN_VERSION)).not.toThrow();
  });
});
