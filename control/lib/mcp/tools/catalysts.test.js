// Isolate to in-memory SQLite so the operator-anchor and materialization tests
// below don't touch the real control-plane DB.
process.env.SQLITE_PATH = ':memory:';
// The mint_catalyst tests write through the *WithEmbedding repository paths —
// disable the semantic index so no ONNX model load fires under test (the
// embedding mirror itself is covered by local-catalysts-embedding.test.js).
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  CATALYST_CORE_PREAMBLE,
  CONSULTATION_POSTURE,
  CUSTOM_CATALYST_GUIDE,
  buildMaterializationBlock,
  buildOperatorAnchorBlock,
  customCatalystHandler,
  getCatalystHandler,
  listCatalystsHandler,
  mintCatalystHandler,
  recommendCatalystsHandler,
} from './catalysts.js';
import { rememberClientInfo, _resetClientBindingsForTests } from '@/lib/mcp/client-bindings';
import { closeDb, getDb } from '@/lib/db/index';
import {
  MetaEdgeRepository,
  MetaNodeRepository,
  MetaPrincipleRepository,
} from '@/lib/db/repositories/meta-context';
import { _resetCatalogForTests } from '@/lib/mcp/catalysts/loader';

// A shipped workflow catalyst every test below can rely on (no destination). refresh-connected-services held this
// slot until it left the shelf with the office wing in 3.1.0.
const CURATED_ID = 'make-stuffy';
const OTHER_CURATED_ID = 'research-mcp-vendor';

describe('CATALYST_CORE_PREAMBLE — vocabulary disambiguation', () => {
  it('names all three overlapping concepts so the model can keep them distinct', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/mojulo recipe/i);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/runnable artifact/i);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/mojulo catalyst/i);
  });

  it('uses the bare term "catalyst" rather than "skill catalyst" to keep concepts distinct', () => {
    // The bare term is load-bearing — catalysts produce artifacts, they are not artifacts.
    expect(CATALYST_CORE_PREAMBLE).not.toMatch(/skill catalyst/i);
  });

  it('points the synthesizer at the host adapter for the artifact target — not directly at .claude/skills/', () => {
    // The core preamble stays host-neutral. Specific artifact paths
    // (.claude/skills/, automation_update, workflow.md) live in the bound
    // adapter body, composed in between this preamble and the catalyst body.
    expect(CATALYST_CORE_PREAMBLE).toMatch(/host adapter/i);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/runnable artifact/i);
  });

  it('makes the catalyst metaphor literal — crystallize / nucleation', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/crystallize/i);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/nucleation/i);
  });
});

describe('CATALYST_CORE_PREAMBLE — posture preamble', () => {
  it('frames the catalyst as a starting point, not a contract', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/starting point, not a contract/i);
  });

  it('flags the library as non-exhaustive', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/non-exhaustive/i);
  });

  it('explicitly authorizes adaptation and writing from scratch', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/Adapt freely/i);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/Write from scratch/i);
  });

  it('preserves non-negotiable safety defaults — dryRun and mojulo trace', () => {
    expect(CATALYST_CORE_PREAMBLE).toMatch(/dryRun/);
    expect(CATALYST_CORE_PREAMBLE).toMatch(/mojulo trace/i);
  });

  it('places posture before vocabulary so the model reads it first', () => {
    const postureIdx = CATALYST_CORE_PREAMBLE.indexOf('How to read this catalyst');
    const vocabIdx = CATALYST_CORE_PREAMBLE.indexOf('Vocabulary');
    expect(postureIdx).toBeGreaterThanOrEqual(0);
    expect(vocabIdx).toBeGreaterThan(postureIdx);
  });
});

describe('getCatalystHandler — adapter composition', () => {
  it('prepends the core preamble to the body', async () => {
    const out = await getCatalystHandler({ id: CURATED_ID });
    expect(out.body.startsWith(CATALYST_CORE_PREAMBLE)).toBe(true);
  });

  it('still returns metadata fields alongside the composed body', async () => {
    const out = await getCatalystHandler({ id: CURATED_ID });
    expect(out.id).toBe(CURATED_ID);
    expect(out.name).toBeTypeOf('string');
    expect(out.summary).toBeTypeOf('string');
    expect(Array.isArray(out.parameters)).toBe(true);
  });

  it('includes a host adapter section in the composed body', async () => {
    const out = await getCatalystHandler({ id: CURATED_ID });
    expect(out.body).toMatch(/# Host adapter/);
    expect(out.adapter).toBeTruthy();
    expect(out.adapter.id).toBeTruthy();
  });

  it('honors an explicit host parameter and composes that adapter', async () => {
    const claude = await getCatalystHandler({ id: CURATED_ID, host: 'claude-code' });
    expect(claude.adapter.id).toBe('claude-code');
    expect(claude.body).toMatch(/\.claude\/skills\//);

    const codex = await getCatalystHandler({ id: CURATED_ID, host: 'codex' });
    expect(codex.adapter.id).toBe('codex');
    expect(codex.body).toMatch(/Codex automation/);
  });

  it('falls back to the generic adapter when host is unknown and no clientInfo', async () => {
    _resetClientBindingsForTests();
    const out = await getCatalystHandler(
      { id: CURATED_ID, host: 'no-such-host' },
      { mcpSessionId: 'test-session-unknown-host' }
    );
    expect(out.adapter.id).toBe('generic');
  });

  it('auto-binds an adapter from this session\'s clientInfo when no host is passed', async () => {
    _resetClientBindingsForTests();
    rememberClientInfo('test-session-codex-1', { name: 'codex', version: '1.0' });
    const out = await getCatalystHandler(
      { id: CURATED_ID },
      { mcpSessionId: 'test-session-codex-1' }
    );
    expect(out.adapter.id).toBe('codex');
  });

  it('explicit host always wins over clientInfo auto-binding', async () => {
    _resetClientBindingsForTests();
    rememberClientInfo('test-session-claude-1', { name: 'claude-code', version: '1.0' });
    const out = await getCatalystHandler(
      { id: CURATED_ID, host: 'codex' },
      { mcpSessionId: 'test-session-claude-1' }
    );
    expect(out.adapter.id).toBe('codex');
  });

  it('throws on missing id', async () => {
    await expect(getCatalystHandler({})).rejects.toThrow(/id is required/);
  });

  it('throws on unknown id', async () => {
    await expect(getCatalystHandler({ id: 'no-such-catalyst' })).rejects.toThrow(/not found/);
  });
});

describe('listCatalystsHandler', () => {
  it('returns the catalog wrapped with total', async () => {
    const out = await listCatalystsHandler({});
    expect(out.total).toBeGreaterThanOrEqual(6);
    expect(Array.isArray(out.catalysts)).toBe(true);
    expect(out.catalysts.length).toBe(out.total);
  });

  it('forwards the category filter', async () => {
    const out = await listCatalystsHandler({ category: 'explainer' });
    expect(out.total).toBeGreaterThan(0);
    expect(out.catalysts.every((c) => c.category === 'explainer')).toBe(true);
  });

  it('forwards the kind filter', async () => {
    const out = await listCatalystsHandler({ kind: 'workflow' });
    expect(out.total).toBeGreaterThan(0);
    expect(out.catalysts.every((c) => c.kind === 'workflow')).toBe(true);
  });
});

// Kind discriminator handling — exercised against an injected fixture catalog
// so the assertions don't depend on a real technique catalyst being shipped
// yet. The injected catalog combines one workflow + one technique so all three
// handlers (list/get/recommend) can be observed side by side.
describe('catalyst kind discriminator — workflow vs technique', () => {
  function makeFixtureCatalog() {
    return new Map([
      [
        'fixture-workflow',
        {
          id: 'fixture-workflow',
          name: 'Fixture Workflow',
          summary: 'Fixture for kind-discriminator tests.',
          valueHook: 'a stand-in workflow for testing.',
          kind: 'workflow',
          version: 1,
          category: 'misc',
          requires: {},
          parameters: [],
          mcpTools: {},
          outputContract: null,
          body: 'Workflow body — should be wrapped with preamble + adapter.',
        },
      ],
      [
        'fixture-technique',
        {
          id: 'fixture-technique',
          name: 'Fixture Technique',
          summary: 'Fixture technique for kind-discriminator tests.',
          valueHook: 'a stand-in technique for testing.',
          kind: 'technique',
          version: 1,
          category: 'runtime-primitive',
          requires: {},
          parameters: [],
          mcpTools: {},
          outputContract: null,
          body: 'Technique body — should be returned as-is, no preamble, no adapter.',
        },
      ],
    ]);
  }

  beforeEach(() => {
    closeDb();
    _resetCatalogForTests(makeFixtureCatalog());
  });

  // Reset back to the real catalog after these tests so the rest of the file
  // keeps seeing the shipped catalysts.
  afterEach(() => {
    _resetCatalogForTests(null);
  });

  it('get_catalyst returns a technique body without preamble or adapter', async () => {
    const out = await getCatalystHandler({ id: 'fixture-technique' });
    expect(out.kind).toBe('technique');
    expect(out.adapter).toBeNull();
    expect(out.body).toBe('Technique body — should be returned as-is, no preamble, no adapter.');
    expect(out.body.startsWith(CATALYST_CORE_PREAMBLE)).toBe(false);
  });

  it('get_catalyst still wraps workflow catalysts with preamble + adapter', async () => {
    const out = await getCatalystHandler({ id: 'fixture-workflow' });
    expect(out.kind).toBe('workflow');
    expect(out.adapter).not.toBeNull();
    expect(out.body.startsWith(CATALYST_CORE_PREAMBLE)).toBe(true);
    expect(out.body).toMatch(/# Host adapter/);
  });

  it('list_catalysts with kind=technique only returns technique catalysts', async () => {
    const out = await listCatalystsHandler({ kind: 'technique' });
    expect(out.total).toBe(1);
    expect(out.catalysts[0].id).toBe('fixture-technique');
  });

  it('recommend_catalysts skips technique catalysts', async () => {
    const out = await recommendCatalystsHandler({});
    expect(out.applicable.some((r) => r.id === 'fixture-workflow')).toBe(true);
    expect(out.applicable.some((r) => r.id === 'fixture-technique')).toBe(false);
  });
});


describe('CONSULTATION_POSTURE — recommend_catalysts framing', () => {
  // recommend_catalysts returns this in every response so the agent re-reads
  // the posture at the moment of acting on it (mirror of CATALYST_CORE_PREAMBLE
  // for get_catalyst). If any of these guarantees drift, the consultation
  // mode collapses back into role-executor.
  it('explicitly names valueHook as the lead-with field', () => {
    expect(CONSULTATION_POSTURE).toMatch(/valueHook/);
    expect(CONSULTATION_POSTURE).toMatch(/Lead with/i);
  });

  it('forbids gatekeeping framing for uninstalled destinations', () => {
    expect(CONSULTATION_POSTURE).toMatch(/Never gatekeep/i);
    expect(CONSULTATION_POSTURE).toMatch(/opt-in upgrade/i);
  });

  it('distinguishes a missing destination MCP from a session workflow with no destination', () => {
    expect(CONSULTATION_POSTURE).toMatch(/destinationExamples/);
    expect(CONSULTATION_POSTURE).toMatch(/destinationCategory: null/);
  });

  it('reminds the agent that mojulo cannot see what MCPs are installed', () => {
    expect(CONSULTATION_POSTURE).toMatch(/only you/i);
  });

  it('directs the agent at the materialization block and get_adapter before synthesizing', () => {
    // The posture now carries the adapter-binding handshake: the
    // recommend_catalysts response includes a materialization block, and
    // the agent must bind an adapter before materializing any artifact.
    // Without this section, agents drift back to whichever host shape they
    // think they know best.
    expect(CONSULTATION_POSTURE).toMatch(/materialization/i);
    expect(CONSULTATION_POSTURE).toMatch(/get_adapter/);
    expect(CONSULTATION_POSTURE).toMatch(/clientInfoHint/);
  });
});

describe('buildMaterializationBlock', () => {
  it('lists every shipped adapter with artifactTarget', () => {
    _resetClientBindingsForTests();
    const block = buildMaterializationBlock({});
    expect(Array.isArray(block.availableAdapters)).toBe(true);
    const ids = block.availableAdapters.map((a) => a.id);
    expect(ids).toContain('claude-code');
    expect(ids).toContain('codex');
    expect(ids).toContain('generic');
    for (const a of block.availableAdapters) {
      expect(typeof a.artifactTarget).toBe('string');
      expect(a.artifactTarget.length).toBeGreaterThan(0);
    }
  });

  it('points the agent at get_adapter as the next tool', () => {
    const block = buildMaterializationBlock({});
    expect(block.nextTool).toBe('get_adapter');
  });

  it('resolves recommendedForThisClient from captured clientInfo', () => {
    _resetClientBindingsForTests();
    rememberClientInfo('test-mat-block-codex', { name: 'codex' });
    const block = buildMaterializationBlock({ mcpSessionId: 'test-mat-block-codex' });
    expect(block.recommendedForThisClient).toBe('codex');
  });

  it('falls back to generic with a self-id nudge when no clientInfo matches', () => {
    _resetClientBindingsForTests();
    const block = buildMaterializationBlock({ mcpSessionId: 'test-mat-block-unknown' });
    expect(block.recommendedForThisClient).toBe('generic');
    expect(block.note).toMatch(/clientInfoHint/);
  });
});

describe('CUSTOM_CATALYST_GUIDE — author posture for remote contributors', () => {
  it('frames catalysts you author here as proposals to the library, not local artifacts', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/proposal/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/library/i);
  });

  it('points the remote agent at the existing exemplars via get_catalyst', () => {
    // The body is self-contained but tells the agent to anchor on exemplars
    // (which it can pull through MCP) rather than inlining 500 lines of prose.
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/get_catalyst\("make-stuffy"\)/);
    // the retired exemplar is named nowhere in the guide
    expect(CUSTOM_CATALYST_GUIDE).not.toMatch(/refresh-connected-services/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/list_catalysts/);
  });

  it('contains the posture-check rubric with worked bad-vs-good examples for the subtle rules', () => {
    // Rules 5 and 6 are the ones contributors most often rationalize past —
    // the worked examples are what make them self-enforcing.
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Bad mapping insight/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Good mapping insight/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Bad idempotency story/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Good idempotency story/i);
  });

  it('includes a worked pushback exchange so the agent has a concrete template', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Example pushback exchange/i);
  });

  it('inlines the frontmatter spec so the remote agent does not need loader.js', () => {
    // The required string fields the loader enforces.
    for (const field of ['id', 'name', 'summary', 'valueHook']) {
      expect(CUSTOM_CATALYST_GUIDE).toContain(field);
    }
    // The destinationExamples coupling — easy to miss without the spec inline.
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/destinationExamples/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/destinationMcpCategory/);
  });

  it('names the six-section body template using host-neutral section names', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/six-section/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Materialization/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Mapping intent/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Idempotency/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Pitfalls/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Behavior contract/);
  });

  it('preserves the non-negotiable body principles', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/dryRun: true/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/mojulo trace/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Don't write back to the source/i);
  });

  it('ships a by-hand validation checklist since the remote agent cannot run vitest', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/Self-validate/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/checklist/i);
  });

  it('points the hand-off at a PR against zombico/mojulo, not an in-repo edit', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/github\.com\/zombico\/mojulo/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/control\/lib\/mcp\/catalysts\//);
  });

  it('mint-first posture — mint_catalyst is the default endpoint, PR is graduation', () => {
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/mint_catalyst/);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/local shelf \(default endpoint\)/i);
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/graduation/i);
    // The bar framing survives the fork — local minting is not an excuse for
    // thin catalysts.
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/curated bar even when minting locally/i);
  });

  it('reminds the agent the body is a prompt, not documentation', () => {
    // This is the single most load-bearing framing from the in-repo skill —
    // worth asserting it survives every edit to the guide.
    expect(CUSTOM_CATALYST_GUIDE).toMatch(/prompt, not documentation/i);
  });
});

describe('customCatalystHandler', () => {
  it('returns the guide as plain text content', async () => {
    const out = await customCatalystHandler({});
    expect(out.content).toEqual([{ type: 'text', text: CUSTOM_CATALYST_GUIDE }]);
  });

  it('ignores any input — the guide is input-less and idempotent', async () => {
    const a = await customCatalystHandler({});
    const b = await customCatalystHandler({ foo: 'bar' });
    expect(a).toEqual(b);
  });

  it('is mint_catalyst({ guide: true }): the same guide, nothing written, no id asked for', async () => {
    expect(await mintCatalystHandler({ guide: true })).toEqual(await customCatalystHandler({}));
    await expect(mintCatalystHandler({})).rejects.toThrow(/id is required/);
  });
});

// The local shelf (local-catalysts.plan.md) — mint_catalyst + merged catalog
// behavior across list/get/recommend.
describe('mintCatalystHandler — the local shelf', () => {
  beforeEach(() => {
    closeDb();
    getDb();
  });

  const mintInput = {
    id: 'evening-digest',
    name: 'Evening Digest',
    summary: 'Digest the day into a channel',
    valueHook: 'A nightly summary without asking for it',
    category: 'digest',
    body: '# Body\n\nMapping intent prose.',
  };

  it('mints at rev 1 and returns the graduation fileText', async () => {
    const out = await mintCatalystHandler(mintInput);
    expect(out.action).toBe('mint');
    expect(out.catalyst).toMatchObject({ id: 'evening-digest', rev: 1, version: 1, origin: 'local', status: 'active' });
    expect(out.revisions).toHaveLength(1);
    expect(out.fileText).toMatch(/^---\n/);
    expect(out.fileText).toContain('"id": "evening-digest"');
    expect(out.fileText).toContain('Mapping intent prose.');
    expect(out.graduation).toMatch(/control\/lib\/mcp\/catalysts\//);
  });

  it('a minted catalyst is live in list_catalysts and get_catalyst like a shipped one', async () => {
    await mintCatalystHandler(mintInput);

    const list = await listCatalystsHandler({});
    const mine = list.catalysts.find((c) => c.id === 'evening-digest');
    expect(mine).toMatchObject({ origin: 'local', rev: 1, kind: 'workflow' });
    // Curated entries are annotated too.
    expect(list.catalysts.find((c) => c.id === CURATED_ID).origin).toBe('curated');

    const got = await getCatalystHandler({ id: 'evening-digest', host: 'generic' });
    expect(got.origin).toBe('local');
    expect(got.body.startsWith(CATALYST_CORE_PREAMBLE)).toBe(true); // workflow composition applies
    expect(got.fileText).toContain('"id": "evening-digest"');
    expect(got.revisions).toHaveLength(1);
  });

  it('a minted catalyst participates in recommend_catalysts with origin local', async () => {
    await mintCatalystHandler(mintInput);
    const out = await recommendCatalystsHandler({});
    const mine = out.applicable.find((r) => r.id === 'evening-digest');
    expect(mine).toBeTruthy();
    expect(mine.origin).toBe('local');
  });

  it('update requires a note, appends a revision, and rev reads history', async () => {
    await mintCatalystHandler(mintInput);
    await expect(mintCatalystHandler({ ...mintInput, summary: 'v2' })).rejects.toThrow(/requires 'note'/);

    const updated = await mintCatalystHandler({ ...mintInput, summary: 'v2', body: '# v2\n\nRevised.', note: 'tighten' });
    expect(updated.action).toBe('update');
    expect(updated.catalyst.rev).toBe(2);
    expect(updated.revisions.map((r) => r.rev)).toEqual([2, 1]);

    const head = await getCatalystHandler({ id: 'evening-digest', host: 'generic' });
    expect(head.summary).toBe('v2');
    const rev1 = await getCatalystHandler({ id: 'evening-digest', host: 'generic', rev: 1 });
    expect(rev1.summary).toBe('Digest the day into a channel');
    expect(rev1.headRev).toBe(2);
    await expect(getCatalystHandler({ id: 'evening-digest', rev: 9 })).rejects.toThrow(/no revision 9/);
  });

  it('rev is rejected for curated ids — their history lives in git', async () => {
    await expect(getCatalystHandler({ id: CURATED_ID, rev: 1 })).rejects.toThrow(/git/);
  });

  it('refuses curated ids in both directions', async () => {
    await expect(mintCatalystHandler({ ...mintInput, id: CURATED_ID })).rejects.toThrow(
      /curated catalyst shipped with mojulo/,
    );
  });

  it('enforces the structural spec — destinationExamples pairing', async () => {
    await expect(
      mintCatalystHandler({ ...mintInput, requires: { destinationMcpCategory: 'crm-like' } }),
    ).rejects.toThrow(/destinationExamples/);
  });

  it('archive hides it from list/get with a revival hint; update revives', async () => {
    await mintCatalystHandler(mintInput);
    const archived = await mintCatalystHandler({ id: 'evening-digest', archive: true });
    expect(archived).toMatchObject({ action: 'archive', changed: true, status: 'archived' });

    const list = await listCatalystsHandler({});
    expect(list.catalysts.some((c) => c.id === 'evening-digest')).toBe(false);
    await expect(getCatalystHandler({ id: 'evening-digest' })).rejects.toThrow(/archived.*revives/s);

    const revived = await mintCatalystHandler({ ...mintInput, note: 'bring it back' });
    expect(revived.action).toBe('revive');
    expect(revived.catalyst).toMatchObject({ rev: 2, status: 'active' });
  });

  it('a curated catalyst shipped later eclipses the local id — curated wins, local flagged', async () => {
    await mintCatalystHandler({ ...mintInput, id: 'fixture-eclipse' });
    // Simulate a mojulo upgrade shipping a curated catalyst under the same id.
    _resetCatalogForTests(
      new Map([
        [
          'fixture-eclipse',
          {
            id: 'fixture-eclipse',
            name: 'Shipped Eclipse',
            summary: 'now curated',
            valueHook: 'v',
            kind: 'workflow',
            version: 1,
            category: 'misc',
            requires: {},
            parameters: [],
            mcpTools: {},
            outputContract: null,
            body: 'Curated body.',
            _file: 'fixture-eclipse.md',
          },
        ],
      ]),
    );
    try {
      const list = await listCatalystsHandler({});
      const entries = list.catalysts.filter((c) => c.id === 'fixture-eclipse');
      expect(entries).toHaveLength(2);
      expect(entries.find((c) => c.origin === 'curated').eclipsed).toBeUndefined();
      const eclipsed = entries.find((c) => c.origin === 'local');
      expect(eclipsed.eclipsed).toBe(true);
      expect(eclipsed.note).toMatch(/re-mint/i);

      // Bare id resolves to the curated one; the local row is preserved but unreachable.
      const got = await getCatalystHandler({ id: 'fixture-eclipse', host: 'generic' });
      expect(got.origin).toBe('curated');
      expect(got.name).toBe('Shipped Eclipse');

      // And the id can no longer be minted over.
      await expect(mintCatalystHandler({ ...mintInput, id: 'fixture-eclipse', note: 'n' })).rejects.toThrow(
        /curated catalyst shipped with mojulo/,
      );
    } finally {
      _resetCatalogForTests(null);
    }
  });

  it('minted technique catalysts skip preamble/adapter and recommendations', async () => {
    await mintCatalystHandler({
      ...mintInput,
      id: 'technique-scratch-store',
      kind: 'technique',
      body: 'Technique body.',
    });
    const got = await getCatalystHandler({ id: 'technique-scratch-store' });
    expect(got.adapter).toBeNull();
    expect(got.body).toBe('Technique body.');

    const rec = await recommendCatalystsHandler({});
    expect(rec.applicable.some((r) => r.id === 'technique-scratch-store')).toBe(false);
  });
});

describe('recommendCatalystsHandler — input', () => {
  beforeEach(() => {
    closeDb();
  });

  it('with no input, ranks the whole workflow shelf', async () => {
    const out = await recommendCatalystsHandler({});
    expect(out.applicable.some((r) => r.id === CURATED_ID)).toBe(true);
    expect(out.consultationPosture).toBe(CONSULTATION_POSTURE);
    expect(out.materialization.nextTool).toBe('get_adapter');
  });

  it('category narrows the shelf', async () => {
    const out = await recommendCatalystsHandler({ category: 'explainer' });
    expect(out.applicable.length).toBeGreaterThan(0);
    expect(out.applicable.every((r) => r.category === 'explainer')).toBe(true);
  });
});

// Phase 2 — operator anchor / suggest_kyc surfacing in recommend_catalysts.
describe('buildOperatorAnchorBlock', () => {
  beforeEach(() => {
    closeDb();
  });

  it('returns suggest_kyc when the operator node is missing', () => {
    expect(buildOperatorAnchorBlock()).toEqual({ suggest_kyc: true });
  });

  it('returns operatorAnchor with role and the latest principle when present', () => {
    const node = MetaNodeRepository.upsert({
      kind: 'operator',
      ref: 'self',
      label: 'Agency owner',
    });
    MetaPrincipleRepository.insert({
      scope_kind: 'node',
      scope_id: node.id,
      body_md: '**Role:** Agency owner\n\n**Locked-in constraints:**\n- CRM is HubSpot',
      source_event: 'operator_kyc',
    });
    const out = buildOperatorAnchorBlock();
    expect(out.suggest_kyc).toBeUndefined();
    expect(out.operatorAnchor.role).toBe('Agency owner');
    expect(out.operatorAnchor.latestPrinciple.bodyMd).toMatch(/HubSpot/);
  });

  it('returns the MOST RECENT principle when multiple are stacked', () => {
    const node = MetaNodeRepository.upsert({
      kind: 'operator',
      ref: 'self',
      label: 'Op',
    });
    MetaPrincipleRepository.insert({
      scope_kind: 'node',
      scope_id: node.id,
      body_md: 'first',
      source_event: 'operator_kyc',
    });
    MetaPrincipleRepository.insert({
      scope_kind: 'node',
      scope_id: node.id,
      body_md: 'second',
      source_event: 'operator_kyc',
    });
    expect(buildOperatorAnchorBlock().operatorAnchor.latestPrinciple.bodyMd).toBe('second');
  });
});

// Seeds one catalyst → artifact materialization in the contextmap. The runs_for edge to a `bot`
// node is the 2.x shape (artifact_materialization); those rows stay readable after 3.0.
function seedMaterialization({
  catalystRef,
  botRef,
  botName,
  artifactRef,
  artifactLabel,
  adapterRef = 'claude-code',
  artifactPrincipleBody,
}) {
  const cat = MetaNodeRepository.upsert({
    kind: 'catalyst',
    ref: catalystRef,
    label: catalystRef,
  });
  const art = MetaNodeRepository.upsert({
    kind: 'artifact',
    ref: artifactRef,
    label: artifactLabel,
  });
  const bot = MetaNodeRepository.upsert({ kind: 'bot', ref: botRef, label: botName });
  const adp = MetaNodeRepository.upsert({
    kind: 'adapter',
    ref: adapterRef,
    label: adapterRef,
  });
  MetaEdgeRepository.upsert({ src_id: cat.id, dst_id: art.id, kind: 'seeded' });
  MetaEdgeRepository.upsert({ src_id: art.id, dst_id: bot.id, kind: 'runs_for' });
  MetaEdgeRepository.upsert({ src_id: art.id, dst_id: adp.id, kind: 'materialized_by' });
  if (artifactPrincipleBody) {
    MetaPrincipleRepository.insert({
      scope_kind: 'node',
      scope_id: art.id,
      body_md: artifactPrincipleBody,
      source_event: 'artifact_materialization',
    });
  }
}

describe('recommendCatalystsHandler — operator anchor surfacing', () => {
  beforeEach(() => {
    closeDb();
  });

  it('suggest_kyc when the operator node is missing', async () => {
    const out = await recommendCatalystsHandler({});
    expect(out.suggest_kyc).toBe(true);
    expect(out.operatorAnchor).toBeUndefined();
  });

  it('operatorAnchor when the anchor exists', async () => {
    const node = MetaNodeRepository.upsert({
      kind: 'operator',
      ref: 'self',
      label: 'Dental agency owner',
    });
    MetaPrincipleRepository.insert({
      scope_kind: 'node',
      scope_id: node.id,
      body_md: '**Locked-in constraints:**\n- CRM is HubSpot',
      source_event: 'operator_kyc',
    });
    const out = await recommendCatalystsHandler({});
    expect(out.suggest_kyc).toBeUndefined();
    expect(out.operatorAnchor.role).toBe('Dental agency owner');
  });
});

// Ring 6 enrichment — recommend_catalysts surfaces priorMaterializations per
// recommendation so the agent can triage overlap, synergy, or orthogonality
// (no priors) before materializing.
describe('recommendCatalystsHandler — priorMaterializations surfacing', () => {
  beforeEach(() => {
    closeDb();
  });

  const recFor = (out, id) => out.applicable.find((r) => r.id === id);

  it('every recommendation carries priorMaterializations — empty array when no priors exist', async () => {
    const out = await recommendCatalystsHandler({});
    for (const rec of out.applicable) {
      expect(Array.isArray(rec.priorMaterializations)).toBe(true);
      expect(rec.priorMaterializations).toEqual([]);
    }
  });

  it('a stored bot-scoped materialization from 2.x stays readable', async () => {
    seedMaterialization({
      catalystRef: CURATED_ID,
      botRef: 'dep-front',
      botName: 'Front Desk',
      artifactRef: 'claude-code:/skills/refresh/SKILL.md',
      artifactLabel: 'Refresh — Front Desk',
      artifactPrincipleBody: 'Refresh inventory weekly.',
    });

    const rec = recFor(await recommendCatalystsHandler({}), CURATED_ID);
    expect(rec.priorMaterializations).toHaveLength(1);
    expect(rec.priorMaterializations[0]).toMatchObject({
      botRef: 'dep-front',
      botName: 'Front Desk',
      artifactLabel: 'Refresh — Front Desk',
      adapterId: 'claude-code',
    });
    expect(rec.priorMaterializations[0].latestArtifactPrinciple.bodyMd).toMatch(/weekly/);
  });

  it('multiple priors are all surfaced, most-recent-first', async () => {
    seedMaterialization({
      catalystRef: CURATED_ID,
      botRef: 'dep-1',
      botName: 'Bot 1',
      artifactRef: 'claude-code:/a.md',
      artifactLabel: 'A',
    });
    seedMaterialization({
      catalystRef: CURATED_ID,
      botRef: 'dep-2',
      botName: 'Bot 2',
      artifactRef: 'codex:auto-2',
      artifactLabel: 'B',
      adapterRef: 'codex',
    });
    const rec = recFor(await recommendCatalystsHandler({}), CURATED_ID);
    expect(rec.priorMaterializations).toHaveLength(2);
    // Most recent (Bot 2 / codex) first.
    expect(rec.priorMaterializations[0].botRef).toBe('dep-2');
    expect(rec.priorMaterializations[0].adapterId).toBe('codex');
  });

  it('priorMaterializations only surface the SAME catalyst (no cross-catalyst leakage)', async () => {
    seedMaterialization({
      catalystRef: OTHER_CURATED_ID,
      botRef: 'dep-other',
      botName: 'Other',
      artifactRef: 'claude-code:/skills/vendor/SKILL.md',
      artifactLabel: 'Vendor',
    });

    const out = await recommendCatalystsHandler({});
    expect(recFor(out, CURATED_ID).priorMaterializations).toEqual([]);
    expect(recFor(out, OTHER_CURATED_ID).priorMaterializations).toHaveLength(1);
  });
});

describe('retired catalysts (the office wing, 3.1.0)', () => {
  it('a retired id says where it went and what to read instead, and is on no shelf', async () => {
    const { RETIRED_CATALYSTS } = await import('./catalysts.js');
    for (const id of Object.keys(RETIRED_CATALYSTS)) {
      await expect(getCatalystHandler({ id })).rejects.toThrow(/left the shelf with the office wing in 3\.1\.0.*make-stuffy/);
      expect((await listCatalystsHandler({})).catalysts.map((c) => c.id)).not.toContain(id);
    }
  });
});

describe('staged catalyst reads', () => {
  beforeEach(() => { closeDb(); getDb(); });

  it('returns one self-contained page under 512 bytes for each studio decision', async () => {
    const id = 'game-studio';
    for (const stage of ['start', 'book', 'delivery', 'build', 'play', 'reference', 'paint', 'compare', 'gap', 'vfx']) {
      const page = await getCatalystHandler({ id, stage });
      expect(page).toMatchObject({ id, stage, origin: 'curated', version: 5 });
      expect(page.body).not.toContain('## @');
      expect(Buffer.byteLength(JSON.stringify(page, null, 2) + '\n')).toBeLessThanOrEqual(512);
    }
    expect((await getCatalystHandler({ id })).body).toContain(CATALYST_CORE_PREAMBLE);
    await expect(getCatalystHandler({ id, stage: 'bogus' })).rejects.toThrow(/start, book/);
  });

  it('routes game work to compact creative loops with a way to verify each result', async () => {
    const entry = await getCatalystHandler({ id: 'game-studio', stage: 'start' });
    const loops = {
      'shape-game': ['start', 'cube', 'resonance', 'co-op-screen', 'watched-sneak', 'escorting-party', 'combine', 'book', 'commission', 'seat', 'review', 'prove'],
      'create-level': ['start', 'route', 'author', 'build', 'walk', 'consequence', 'repair', 'finish'],
      'smart-clone': ['start', 'inventory', 'partial', 'recover', 'baseline', 'edit', 'verify', 'handoff'],
    };
    for (const [id, stages] of Object.entries(loops)) {
      expect(entry.body).toContain(id);
      const full = await getCatalystHandler({ id });
      expect([...full.body.matchAll(/^## @([a-z-]+)$/gm)].map(m => m[1])).toEqual(stages);
      for (const stage of stages) {
        const page = await getCatalystHandler({ id, stage });
        expect(page).toMatchObject({ id, stage, origin: 'curated' });
        expect(page.body).not.toContain('## @');
        expect(Buffer.byteLength(JSON.stringify(page, null, 2) + '\n')).toBeLessThanOrEqual(512);
      }
    }
  });

  it('documents every registered combination with its actual Cube conditions', async () => {
    const { RESONANCES } = await import('../../graph/gameworld/resonance.js');
    const read = stage => getCatalystHandler({ id: 'shape-game', stage });
    const index = await read('resonance');
    for (const { id, when } of RESONANCES) {
      expect(index.body).toContain(id);
      const page = await read(id);
      for (const condition of when) expect(page.body).toContain(condition);
    }
  });

  it('pages the draft doctor in the words the film door reads: its controls, its steps, a sheet\'s kinds and bases', async () => {
    const { CONTROLS, blockStep, BLOCK_PARTS } = await import('../../graph/scenario/block.js');
    const { SHEET_KINDS, SHEET_BASES } = await import('../../graph/scenario/sheet.js');
    const id = 'draft-doctor', stages = ['start', 'control', 'sheet', 'collapse', 'shows', 'order', 'doctor', 'lines', 'suture', 'scenes', 'game', 'read'];
    const full = await getCatalystHandler({ id });
    expect([...full.body.matchAll(/^## @([a-z-]+)$/gm)].map(m => m[1])).toEqual(stages);
    const pages = {};
    for (const stage of stages) {
      const page = pages[stage] = await getCatalystHandler({ id, stage });
      expect(page).toMatchObject({ id, stage, origin: 'curated' });
      expect(page.body).not.toContain('## @');
      expect(Buffer.byteLength(JSON.stringify(page, null, 2) + '\n'), stage).toBeLessThanOrEqual(512);
      // every stage but the last hands on to one that exists
      for (const [, next] of page.body.matchAll(/Read '([a-z-]+)'/g)) expect(stages).toContain(next);
    }
    for (const c of CONTROLS) expect(pages.control.body).toContain(`${c}:`);
    for (const k of BLOCK_PARTS) expect(pages.collapse.body).toContain(k);
    // (each step the door can answer with, found by asking it: a control a step at least)
    for (const step of new Set(CONTROLS.map((c) => blockStep(c, null)))) expect(pages.doctor.body).toContain(`${step}:`);
    for (const w of ['want', 'speech']) { expect(SHEET_KINDS).toContain(w); expect(pages.sheet.body).toContain(w); }
    for (const w of ['stated', 'inferred']) { expect(SHEET_BASES).toContain(w); expect(pages.sheet.body).toContain(w); }
  });

  it('resolves a local revision before paging and refuses ambiguous names', async () => {
    const id = 'local-studio';
    const recipe = { id, name: 'Local studio', summary: 'Two tasks', category: 'digest',
      valueHook: 'Read a single task', body: '## @first\nOld text\n\n## @last\nFinish' };
    await mintCatalystHandler(recipe);
    await mintCatalystHandler({ ...recipe, note: 'edit', body: recipe.body.replace('Old', 'New') });
    const old = await getCatalystHandler({ id, stage: 'first', rev: 1 });
    expect(old).toMatchObject({ origin: 'local', rev: 1, body: 'Old text' });
    expect(old.fileText).toBeUndefined();
    expect((await getCatalystHandler({ id, stage: 'first' })).body).toBe('New text');
    await mintCatalystHandler({ ...recipe, note: 'ambiguous', body: recipe.body + '\n## @first\nAgain' });
    await expect(getCatalystHandler({ id, stage: 'first' })).rejects.toThrow(/duplicate/);
  });
});

describe('Sand rehearsal guidance', () => {
  it('separates the supported portrait export from checkout studies', async () => {
    closeDb(); getDb();
    const read = stage => getCatalystHandler({ id: 'create-sand-hero', stage });
    for (const stage of ['start','take','fit','review','rehearse','handoff']) {
      const page = await read(stage);
      expect(page.body).not.toContain('## @');
      expect(Buffer.byteLength(JSON.stringify(page,null,2))).toBeLessThanOrEqual(512);
    }
    expect((await read('take')).body).toContain('export_model');
    expect((await read('rehearse')).body).toContain('rehearse.mjs');
  });
});

describe('Sand production stages',()=>{
  it('returns the construction and fitted actor entries in small independent reads',async()=>{
    closeDb();getDb();
    for(const [id,stage,term] of [
      ['create-sand-asset','mass','orthographic'],
      ['create-sand-asset','batch','mojulo script sand-build sheet'],
      ['assemble-sand-figure','sheet','cards'],
      ['assemble-sand-figure','queue','16 cards'],
      ['assemble-sand-figure','repair','fix.png'],
      ['assemble-sand-figure','biped','sole'],
      ['assemble-sand-figure','build','mojulo script sand-build'],
      ['fit-sand-surface','start','sandSurface'],
      ['fit-sand-surface','portrait','export_model'],
      ['fit-sand-surface','costume','outfit.pieces'],
      ['fit-sand-surface','gear','hero-gear'],
      ['bake-sand-surface','compare','restKey'],
      ['direct-sand-performance','scene','anika']
    ]){
      const page=await getCatalystHandler({id,stage});
      expect(page.body).toContain(term);
      expect(page.body).not.toContain('## @');
      expect(Buffer.byteLength(JSON.stringify(page,null,2))).toBeLessThanOrEqual(512);
    }
  });
});
