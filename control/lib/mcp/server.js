/**
 * MCP server core — protocol dispatch and tool registry.
 *
 * The Next.js route ([api/mcp/route.js]) handles HTTP + bearer auth and
 * forwards parsed JSON-RPC messages here. This module owns the MCP
 * protocol semantics: initialize / tools/list / tools/call.
 *
 * Tools are registered in rings (see registerAllTools below and [tools/]).
 * Each registered tool has:
 *   - name, description, inputSchema (JSON Schema)
 *   - handler(input, context) → result | Promise<result>
 *
 * Execution context carries:
 *   - mcpSessionId — the transport's session id (client bindings, telemetry)
 *   - userId — 'local' by default (single-operator posture: one local
 *     operator, no accounts). With the roles pack enabled (MOJULO_ROLES)
 *     a delegate key's context carries that user's id
 *     plus userRole; identity is minted only in the transport layer
 *     (buildContext in api/mcp/route.js).
 */

import { appsEnabled, previewResource, PREVIEW_URI, PREVIEW_MIME } from './apps/preview.js';

import { isToolRefusal } from '@/lib/errors/tool-refusal';
import { getServerVersion } from '@/lib/server-version';
import { rememberClientInfo, getClientInfo } from '@/lib/mcp/client-bindings';
import { resolveAdapterId } from '@/lib/mcp/adapters/loader';
import { hostCapabilities } from '@/lib/mcp/hosts/registry';
import { instrumentedInvoke } from '@/lib/mcp/telemetry';
// Pure data, imports nothing — safe to import statically (tool modules must
// stay dynamic; see ensureToolsRegistered).
import { PACKS, SPINE, RETIRED_TOOLS, packsModeEnabled, packToolEntry, installedPacks, isToolInstalled, installNotice } from '@/lib/mcp/packs';
// Titles + behavior hints for every tool; pure data like packs.js.
import { toolAnnotations } from '@/lib/mcp/tool-annotations';
import { toolTier } from '@/lib/mcp/tool-tiers';
// Authorization axis. authNotice is pure — grants
// and flags ride the execution context, minted in api/mcp/route.js.
import { authNotice, packGranted, toolListedForContext, ROLES_ADMIN_TOOLS } from '@/lib/roles/enforce';
import { rolesEnabled, isAdminContext } from '@/lib/roles/keys';
// The Claude plugin profile (plugin-profile.js): what the plugin build leaves out. Pure data plus
// distribution(); every check is false outside distribution() === 'claude-plugin'.
import { pluginProfileActive, hiddenInPluginProfile, pluginProfileToolNotice, toolFace } from '@/lib/mcp/plugin-profile';

// MCP spec revisions this server speaks, newest first. `initialize` answers with
// the revision the client asked for when it is one of these, otherwise the newest
// (the client then decides whether it can continue). The revisions matter to
// tools/list: tool `annotations` arrived in 2025-03-26 and the top-level tool
// `title` in 2025-06-18. The entries carry both on every revision, since a client
// on an older one ignores fields it does not know.
export const SUPPORTED_PROTOCOL_VERSIONS = Object.freeze(['2025-06-18', '2025-03-26', '2024-11-05']);
export const LATEST_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0];

export function negotiateProtocolVersion(requested) {
  return SUPPORTED_PROTOCOL_VERSIONS.includes(requested) ? requested : LATEST_PROTOCOL_VERSION;
}

export const SERVER_NAME = 'mojulo-control-plane';

// The package version, resolved from package.json (lib/server-version.js). Re-exported
// here because every MCP-side importer reads it from this module; render routes that
// only need the version for a cache salt import lib/server-version.js directly.
export { getServerVersion };

// Surfaced to the connecting model on `initialize`. Most MCP clients hand this
// to the agent as a system-prompt-style preamble — it has to fit and stick
// even on clients that truncate aggressively. It says what mojulo is (a 3D
// compiler for agents), names what it makes by what people do with it
// (the PARADIGMS outcomes: Play, Print, Read, Hear, Observe) with an entry
// tool each, and points at `forward_context` as a cheap routing index. The
// depth (glossary, full tool index, dashboard map, self-description) lives
// behind the drawers so the agent pays for it only when a task needs it; the
// canonical self-description is get_substrate's, and this follows it.
// Budget ~230–260 words; paid once per session by every connecting agent.
// Exported for the paradigm-coverage sweep in context.test.js (every PARADIGMS
// member must be named here — the preamble is the first orientation surface).
const VISUAL_LOOP = `

For visual work, budget two looks. Supply both title and manifest to create_sketch. Use export_model({ref,format:"html",observe:true}) for an offline page with an opening image. Inspect the image against the brief. An absent image leaves the view unverified. Revise the same recipe with update_sketch({ref,patch:[{op:"set",path:"/blocks/0/paint",value:"#995522"}]}) for example on a greybox, then export with observe again and check the change. In packs use pack_diagram for create_sketch and update_sketch, pack_world for export_model.`;

const VISUAL_STARTS = `

For broad terrain and scenery, start with create_sketch({title:"…",manifest:{kind:"geocube",words:"<the creator's description>"}}). Check brief.read and brief.unread in an observed export before claiming details. Unread words do not place objects. Use get_catalyst({id:"vexar",stage:"start"}) for visual direction. For a real-scale landscape use compose_world with terrain. Export html first. For a GeoCube path, also offer format "webgpu" on the same ref for a capable browser. Check the opening view in each file.

For a realistic adult close-up, get_catalyst({id:"fit-sand-surface",stage:"start"}) gives a create_character hero spec. Add a suitable emote (e.g. "listening") to spec. For a single emote export_model with format "html" and sand:{portrait:"fitted"}. A clothed hero with a built-in plate can also use format "webgpu" for a skin study.

For an interior where placed lights and textured surfaces matter, start with get_sketch_vocab({id:"stage"}) in pack_diagram. A stage takes rooms, props and lights. A greybox takes painted blocks under one fixed sun.

For precisely placed objects, landmarks or miniature sets, build the shapes yourself in a greybox with 1–400 boxes. Use create_sketch with a title and manifest {kind:"greybox",walk:true,blocks:[{at:[0,0,-0.2],size:[8,6,0.2],tone:"floor",paint:"#c9aa85"}]}. Each block starts at its base centre in metres, size is width/depth/height. Use wall, prop or edge blocks. Keep the roof open for a cutaway and leave mid-x, min-y + 1 clear for walking. Export html. For a furnished house use mint_building. Composed furniture overrides are keyed by role.`;

export const SERVER_INSTRUCTIONS = `Mojulo is a **3D creative studio for your agent**. Keep the editable recipe or world save with the result so the creator can return to it.

**Continue work first.** For a resident, journey or saved game in Prime World, operators start with \`prime_world({op:"list"})\`. Check \`runtime.available\` before interpreting \`refs\`. Inspect plausible saves with \`{op:"inspect",ref}\`. Use the current tick and revision for each action. For a design, find its recipe and revise it in place. Compare plausible matches before acting or declaring success. If several fit, ask which one. Stop when the goal is met. If the kind is unclear, check both accessible lists before asking for a file. Create only when needed and authorized.

What it makes, by what people do with it:
- **Play**: games, composed by \`design_game\` from worlds, characters (\`create_character\`: heroes, creatures, animals), gear and sound. It plays in the browser or as a desktop app; a team's engine gets its levels and assets.
- **Print**: solids at true scale, \`mint_solid\` then \`export_model\` (STL or 3MF, mm, z-up); a house is \`mint_building\`.
- **Read**: diagrams, illustrations, exhibits, covers and publications: \`create_sketch\`, \`create_exhibit\`, \`cook\`.
- **Hear**: scores, sound effects and voices: \`create_beats\`, \`create_voice\`.
- **Observe**: any of them watched: turntables, flythroughs, recorded runs: \`forge_motion\`.

**Existing game book + visual reference?** Go straight to get_catalyst({id:"game-studio",stage:"reference"}). Skip the tool index.

**No ask yet?** Offer five starts: make a character, design a game, design an object, make a 3D exhibit, design a home or a room. For a game of their own you are its producer first: \`design_game({ world: { name } })\` builds nothing and answers the one question to ask. Ask for the drawings, plans, documents or model files they have; never guess what one would have told you. Choose a rail and size (pixelizer, quick game or full design loop). Build a requested quick game at once only if its action, target and win condition match. Otherwise start with get_catalyst({id:"game-studio",stage:"start"}), even for one level. A first session takes a game from the idea to its first level (the readout's \`goalposts\`): the machine gate proves it, and the person approves it by playing, since it is the game they want to play. Most games are levels played in turns; an open world is laid differently. For their own home (a room to redo, the plan they moved into, a house to build) you are its producer too: \`mint_building({ start: {} })\` builds nothing and asks the one question; the plan or photo they send is read, never asked for.

**Workflows** orchestrate the rest for batches and variations: a saved plan (forge_plan, compile_plan, then \`execute_plan\` with plan_ref), sweeps, stash → cook, and catalysts that reach the other workers and MCPs on this host.

**Secrets:** never \`cat\` or \`Read\` a \`.env\` under \`$MOJULO_HOME\` or in any directory mojulo generated.

Tool descriptions self-route. When unsure, call \`forward_context()\`, a cheap routing index rather than a briefing. Pull a drawer only when a task needs depth: \`get_tool_index\` (every tool), \`get_register_kit\` (the glossary), \`get_ui_map\` (dashboard pages), \`get_substrate\` (what mojulo is, posture, costs).` + VISUAL_STARTS + VISUAL_LOOP;

// The preamble under the Claude plugin profile. The plugin's skills route there (plugins/mojulo/skills: a start skill
// names its entry tool and its steps), so this says only what the skills do not: what mojulo is, that the skills route
// with forward_context behind them, the rules every call keeps, and the secrets rule. The voice registers are not in
// that build. Paid once per session; kept under a third of SERVER_INSTRUCTIONS (plugin-profile.test.js).
export const PLUGIN_PROFILE_INSTRUCTIONS = `Mojulo is a **3D creative studio for your agent**. For play progress, operators use \`prime_world({op:"list"})\`. Check runtime availability. Inspect visits for the current tick and revision. Recipes are separate. Compare plausible matches before acting or declaring success. If several fit, ask which one. Stop if done.

Existing game book + visual reference? Start with get_catalyst({id:"game-studio",stage:"reference"}).

For a visual check use export_model({ref,format:"html",observe:true}), inspect the returned frame, edit and check again.

**The plugin's skills route.** A start skill (a character, a game, an object, a 3D exhibit, a home or a room) names its entry tool and its steps. When none covers the ask, call \`forward_context()\`, the routing index, and the tool on its row.

Change a recipe in place (\`update_sketch\`, \`edit_solid\`), never by minting again. Gates advise and stamp: say which ran, and never claim the eyes gate passed; that is the person's.

**Secrets:** never \`cat\` or \`Read\` a \`.env\` under \`$MOJULO_HOME\` or in any directory mojulo generated.`;

/** The initialize preamble for this process: SERVER_INSTRUCTIONS, or its plugin-profile form. */
export function serverInstructions(env = process.env) {
  return pluginProfileActive(env) ? PLUGIN_PROFILE_INSTRUCTIONS : SERVER_INSTRUCTIONS;
}

// Appended to SERVER_INSTRUCTIONS in packs mode only. The paradigm
// preamble stays as-is (its entry-tool names remain accurate — they dispatch
// through their pack); this teaches the one new mechanic.
export const PACKS_INSTRUCTIONS_ADDENDUM = `

**Tool packs are ON for this session.** tools/list carries a small spine plus one tool per PACK (\`pack_*\`) — a result-shaped bundle whose description says what it makes. Match the ask to a pack and call it with NO arguments to open it: you get its orientation plus a menu of members, small ones with their manual inline; read a larger member's manual with \`pack_x({ manual: '<name>' })\` before calling it. Then run members THROUGH the pack: \`pack_audio({ tool: 'create_beats', args: { … } })\`. Any tool named anywhere (the entries above, forward_context rows, drawers, catalysts) is called the same way via its home pack; spine tools are called directly. Packs are additive — open what the session needs, no more.`;

// Appended for `mojulo orient` — the CLI's stand-in for `initialize`. A shell
// caller (`npx mojulo call …` in an agent's box) never sends `initialize`, so
// nothing hands it SERVER_INSTRUCTIONS and every body it reads is written in
// MCP call grammar. This block translates that grammar to the bin and names
// the two env vars that replace clientInfo. Host ids come from the registry
// so the list never drifts from lib/mcp/hosts/.
// `cmd` is the invocation the caller is actually using (`mojulo`, `npx -y mojulo@<v>`, or
// `node scripts/mcp-stdio.mjs` from a checkout); scripts/mcp-cli.mjs works it out from how the
// process was launched. The default keeps the installed bin's wording.
export function cliInstructionsAddendum({ hostIds, cmd = 'mojulo' } = {}) {
  const ids = (hostIds || []).join(' / ');
  return `

**CLI.** Translate MCP calls to shell commands.
  \`tool({ a: 1 })\`                          → \`${cmd} call tool --json '{"a":1}'\`   (or \`--a 1\` for a top-level property)
  \`pack_x({ tool: 'name', args: { … } })\`  → \`${cmd} pack_x name --json '{…}'\`
  \`pack_x({ manual: … })\` (any pack-level args) → \`${cmd} pack_x --json '{"manual":["a","b"]}'\`   (or \`--manual a,b\`)
  \`pack_x()\` (open a pack)                 → \`${cmd} pack_x\`
\`${cmd} help <tool>\` shows the schema. If the entry tool is clear, go straight to its help. Otherwise use \`${cmd} call forward_context\` to choose. For saved play use \`${cmd} call prime_world --json '{"op":"list"}'\`. For designs use \`${cmd} script recipes --list\` (--offset N for nextOffset), then \`${cmd} script recipes --show REF\`. Inspect the manifest before \`update_sketch\`. An empty recipe list says nothing about world saves.

For a shared repair, tandem has a keeper and heavy freight. In a timed save, \`mojulo-world --studio NAME wait N\` spends N turns and reports each turn. Inspect work and actual team movement. For block handling see reciprocal. Export progress with \`mojulo-world --studio NAME export FILE.html\`.

For a file, use \`${cmd} call export_model --json '{"ref":"REF","format":"glb"}'\` (pack_world). Choose glb for a static model, html for a supported 3D world, svg for a diagram, stl or 3mf for solids. A skinned GLB also requires clips. Use export_game for a playable game folder. Check the returned file and keep its recipe.

Set \`MOJULO_HOST=<profile>\` (${ids}) for host-specific exports and \`get_adapter\` guidance. Set \`MOJULO_SURFACE=box\` inside the host's workspace. Open the reported image files to see them. Each \`${cmd}\` call starts a fresh process. Long polls need \`--timeout <ms>\`.`;
}

const registeredTools = new Map();
const RETIRED = new Set(RETIRED_TOOLS);

export function registerTool(tool) {
  if (!tool || !tool.name || typeof tool.handler !== 'function') {
    throw new Error('registerTool requires { name, handler }');
  }
  // Optional `timeoutMs` overrides the global soft-timeout budget for handlers
  // that legitimately run long (heavy render bakes, gif encodes). See the soft
  // timeout in lib/mcp/telemetry.js. Optional `aliasOf` names the tool a
  // deprecated alias forwards to; the alias takes that tool's annotations.
  // A retired pack's tools (RETIRED_PACKS in packs.js: the office wing, game projects) are still
  // callable by name, never listed.
  if (RETIRED.has(tool.name)) tool.listed = false;
  registeredTools.set(tool.name, tool);
}

/** A tools/list entry with its title and annotations (lib/mcp/tool-annotations.js),
 * key order name → title → description → inputSchema → annotations. Unchanged when
 * nothing classifies the name; tool-annotations.test.js keeps that from shipping. */
function withAnnotations(entry, aliasOf) {
  const meta = toolAnnotations(entry.name, aliasOf);
  if (!meta) return entry;
  const { name, ...rest } = entry;
  return { name, title: meta.title, ...rest, annotations: meta.annotations };
}

/** True when the connecting host already defers MCP tool schemas client-side
 * (names-only registry + on-demand load). Such hosts don't benefit from packs
 * and lose per-tool permission grain under dispatch, so the packs DEFAULT flips
 * off for them (an explicit MOJULO_TOOL_PACKS=on/off still overrides).
 *
 * The trait is DECLARED, not inferred from a vendor name: the client's
 * clientInfo.name resolves to a host adapter, and that adapter's host profile
 * declares `capabilities.defersToolSchemas` ([hosts/registry.js](./hosts/registry.js)).
 * Claude Code is the only declared deferrer today; a second one is a JSON edit,
 * not a condition added here. Unknown/unmapped hosts → opinionated packs. */
export function clientDefersSchemas(clientInfo) {
  if (!clientInfo?.name) return false;
  return hostCapabilities(resolveAdapterId({ clientName: clientInfo.name })).defersToolSchemas === true;
}

/** True when the connecting host's profile declares `capabilities.modelTiers`: it can hand light work to
 * a lighter model, so each listed tool carries its tier (tool-tiers.js) as `_meta["mojulo/tier"]`.
 * Declared per host like `defersToolSchemas`; every other host's tools/list stays byte-identical. */
export function clientTakesModelTiers(clientInfo) {
  if (!clientInfo?.name) return false;
  return hostCapabilities(resolveAdapterId({ clientName: clientInfo.name })).modelTiers === true;
}

/** True when the connecting host declares `capabilities.jobAgents` and runs the Claude plugin, which installs the job
 * agents (mojulo-author, -critic, -assistant): a req's brief then names the agent to hand each job to. */
export function clientTakesJobAgents(clientInfo) {
  if (!clientInfo?.name || !pluginProfileActive()) return false;
  return hostCapabilities(resolveAdapterId({ clientName: clientInfo.name })).jobAgents === true;
}

export function listTools({ clientInfo, context } = {}) {
  // The Claude plugin profile (plugin-profile.js) drops its hidden tools and packs and shows a
  // tool's profile face where it has one. Outside the profile both are no-ops.
  const profile = pluginProfileActive();
  const tiersOn = clientTakesModelTiers(clientInfo);
  const toEntry = (t) => {
    const face = toolFace(t);
    const tier = tiersOn ? toolTier(t.name) : undefined;
    const meta = tier ? { ...(t._meta || {}), 'mojulo/tier': tier } : t._meta;
    return withAnnotations(
      {
        name: t.name,
        description: face.description || '',
        inputSchema: face.inputSchema || { type: 'object', properties: {} },
        ...(t.outputSchema ? { outputSchema: t.outputSchema } : {}),
        ...(meta ? { _meta: meta } : {}),
      },
      t.aliasOf,
    );
  };
  // Roles pack (Phase 2): with roles enabled, ADMIN callers additionally see
  // the roles-admin tools (registered listed:false so a roles-off install
  // stays byte-identical); privileged callers see only their granted bays —
  // filtered below per mode.
  const rolesOn = rolesEnabled();
  const adminExtras =
    rolesOn && isAdminContext(context)
      ? ROLES_ADMIN_TOOLS.map((name) => registeredTools.get(name)).filter(Boolean).map(toEntry)
      : [];
  // Opt-in UI tool is standalone in both modes; ordinary surfaces remain unchanged.
  const appExtras = appsEnabled() && isToolInstalled('export_model') && !authNotice('preview_world', context)
    ? [registeredTools.get('preview_world')].filter(Boolean).map(toEntry) : [];
  // Packs mode: the connect surface is the SPINE
  // (full schemas) plus one dispatcher tool per pack. Everything else stays
  // registered and callable — through its pack's dispatch, or directly for
  // callers that already know the name — it just stops riding tools/list. Flat
  // mode below is byte-identical to the pre-packs surface (pack tools register
  // listed:false). Default resolves per-host: packs unless the host defers.
  if (packsModeEnabled(process.env, { clientDefers: clientDefersSchemas(clientInfo) })) {
    const spine = SPINE.map((name) => registeredTools.get(name))
      .filter(Boolean)
      .filter((t) => !profile || !hiddenInPluginProfile(t.name))
      .map(toEntry);
    // installedPacks: an uninstalled wing's
    // packs drop from the connect surface. Default full install ⇒ all PACKS.
    // A privileged caller's list carries only their granted bays.
    const packs = installedPacks(process.env).filter(
      (pack) => (!rolesOn || isAdminContext(context) || packGranted(pack, context))
        && (!profile || !hiddenInPluginProfile(pack.id))
    );
    return [...spine, ...packs.map((pack) => withAnnotations(packToolEntry(pack, { profile }))), ...adminExtras, ...appExtras];
  }
  // `listed: false` tools (deprecated aliases) resolve in tools/call and
  // invokeRegisteredTool but are omitted from tools/list — retired names keep
  // executing for compiled plans / skills without costing context.
  // isToolInstalled additionally drops an uninstalled pack's members (no-op at
  // full install). toolListedForContext drops ungranted bays' members and the
  // deny-list for privileged callers (no-op for the operator / roles off).
  return [
    ...Array.from(registeredTools.values())
      .filter((t) => t.listed !== false && isToolInstalled(t.name))
      .filter((t) => toolListedForContext(t.name, context))
      .filter((t) => !profile || !hiddenInPluginProfile(t.name))
      .map(toEntry),
    ...adminExtras,
    ...appExtras,
  ];
}

export function isToolListed(name) {
  const tool = registeredTools.get(name);
  return Boolean(tool) && tool.listed !== false;
}

export function hasRegisteredTool(name) {
  return registeredTools.has(name);
}

/** The registered tool object (or undefined) — used by the pack dispatcher
 * (tools/packs-tools.js) to resolve members and serve their real schemas. */
export function getRegisteredTool(name) {
  return registeredTools.get(name);
}

export function listRegisteredToolNames() {
  return Array.from(registeredTools.keys());
}

// ── single-writer execution queue (harness parallelism guard) ────────────────
// Agent harnesses batch independent tool calls in parallel by design — client
// behavior mojulo cannot control. The substrate is single-user, and its tool
// handlers assume single-writer execution (sync better-sqlite3, append-only
// file stores, validate-then-write sequences), so rather than requiring every
// handler to be concurrency-safe, `tools/call` executions serialize through one
// promise chain: a parallel batch becomes a FIFO queue, every call still
// succeeds, and no handler ever observes another's half-applied state. This is
// the in-process sibling of the hand-off buses (agent tasks, image_render_requests)
// — they park work BETWEEN parties; this serializes execution WITHIN the plane.
//
// Two deliberate exclusions:
//  - Tools that BLOCK awaiting an external event (the long-poll
//    pull_agent_task) register `concurrent: true` and
//    bypass the queue — a parked 25s wait must never starve the writes behind it.
//  - `invokeRegisteredTool` (the plan-executor path) is NOT queued: it runs
//    INSIDE an already-serialized outer tool call (execute_plan holds the queue
//    slot; see plan-mode.js), so queuing it would deadlock a plan on its own steps.
let toolCallChain = Promise.resolve();
function runSerialized(tool, fn) {
  if (tool.concurrent) return fn();
  const run = toolCallChain.then(fn);
  // Keep the chain alive past rejections without swallowing this call's error.
  toolCallChain = run.then(() => undefined, () => undefined);
  return run;
}

/**
 * Member-level serialization for the pack dispatcher (tools/packs-tools.js).
 * Pack tools register `concurrent: true` — they hold NO queue slot — so a
 * dispatched member must re-enter the chain here with the MEMBER's own
 * concurrency flag: a writer serializes as if called directly, a long-poll
 * (pull_agent_task) bypasses and never starves the
 * writes behind it. Without this, a pack dispatch either deadlocks on its own
 * member (if the pack held a slot) or lets writers race (if nothing re-enters).
 */
export function runToolSerialized(tool, fn) {
  return runSerialized(tool, fn);
}

/**
 * Invoke a registered tool's handler directly, bypassing JSON-RPC framing.
 * Used by the plan-mode executor to run a compiled manifest of tool calls
 * through the exact same handler path a remote `tools/call` would hit, so
 * executed plans behave identically to operator-typed calls. Throws if the
 * tool is unknown or its handler throws — the executor maps both to the
 * per-call result it records.
 */
export async function invokeRegisteredTool(name, input, context) {
  const tool = registeredTools.get(name);
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  // The Claude plugin profile: a hidden tool refuses on the plan path too.
  const profileNotice = pluginProfileToolNotice(name);
  if (profileNotice) throw new Error(profileNotice);
  const notice = installNotice(name);
  if (notice) throw new Error(notice);
  // Authorization gate — the plan-executor path runs under the CALLER's
  // context, so a privileged key's compiled plan cannot execute past its bays.
  const denial = authNotice(name, context);
  if (denial) throw new Error(denial);
  return await instrumentedInvoke(tool, input || {}, context || {}, {
    via: 'plan-executor',
    name,
  });
}

function jsonRpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function jsonRpcError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  return { jsonrpc: '2.0', id, error: err };
}

const ErrorCodes = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
};

export async function dispatchMcpRequest(message, context) {
  if (!message || message.jsonrpc !== '2.0') {
    return jsonRpcError(message?.id ?? null, ErrorCodes.INVALID_REQUEST, 'Invalid JSON-RPC request');
  }

  // Notifications (no id) — we accept and return nothing.
  const isNotification = message.id === undefined || message.id === null;

  try {
    switch (message.method) {
      case 'initialize': {
        // Capture clientInfo so the host adapter resolver (see
        // lib/mcp/adapters/loader.js) can auto-bind an adapter when later
        // get_catalyst / get_adapter calls don't pass an explicit `host`.
        const clientInfo = message.params?.clientInfo;
        if (clientInfo && context?.mcpSessionId) {
          rememberClientInfo(context.mcpSessionId, clientInfo);
        }
        return isNotification
          ? null
          : jsonRpcResult(message.id, {
              protocolVersion: negotiateProtocolVersion(message.params?.protocolVersion),
              capabilities: {
                tools: { listChanged: false },
                ...(appsEnabled() ? { resources: { subscribe: false, listChanged: false } } : {}),
              },
              serverInfo: { name: SERVER_NAME, version: getServerVersion() },
              instructions: packsModeEnabled(process.env, {
                clientDefers: clientDefersSchemas(clientInfo),
              })
                ? serverInstructions() + PACKS_INSTRUCTIONS_ADDENDUM
                : serverInstructions(),
            });
      }

      case 'notifications/initialized':
      case 'initialized':
        return null;

      case 'ping':
        return isNotification ? null : jsonRpcResult(message.id, {});

      case 'tools/list':
        return jsonRpcResult(message.id, {
          tools: listTools({ clientInfo: getClientInfo(context?.mcpSessionId), context }),
        });

      case 'resources/list':
        if (!appsEnabled()) return jsonRpcError(message.id, ErrorCodes.METHOD_NOT_FOUND, 'MCP Apps resources are disabled');
        return jsonRpcResult(message.id, { resources: [{ uri: PREVIEW_URI, name: 'mojulo-mesh-preview', mimeType: PREVIEW_MIME }] });

      case 'resources/read':
        if (!appsEnabled()) return jsonRpcError(message.id, ErrorCodes.METHOD_NOT_FOUND, 'MCP Apps resources are disabled');
        if (message.params?.uri !== PREVIEW_URI) return jsonRpcError(message.id, -32002, 'Unknown resource');
        return jsonRpcResult(message.id, { contents: [previewResource()] });

      case 'tools/call':
        return await handleToolCall(message, context);

      default:
        if (isNotification) return null;
        return jsonRpcError(
          message.id,
          ErrorCodes.METHOD_NOT_FOUND,
          `Method not found: ${message.method}`
        );
    }
  } catch (err) {
    console.error('[mcp] dispatch error:', err);
    if (isNotification) return null;
    return jsonRpcError(
      message.id,
      ErrorCodes.INTERNAL_ERROR,
      err.message || 'Internal error'
    );
  }
}

async function handleToolCall(message, context) {
  const params = message.params || {};
  const toolName = params.name;
  const toolInput = params.arguments || {};

  const tool = registeredTools.get(toolName);
  if (!tool) {
    return jsonRpcError(
      message.id,
      ErrorCodes.METHOD_NOT_FOUND,
      `Unknown tool: ${toolName}`
    );
  }

  // The Claude plugin profile (plugin-profile.js): a tool that build leaves out answers in-band,
  // like a tool failure, so the model reads it and moves on. No-op outside the profile.
  const profileNotice = pluginProfileToolNotice(toolName);
  if (profileNotice) {
    return jsonRpcResult(message.id, {
      content: [{ type: 'text', text: profileNotice }],
      isError: true,
    });
  }

  // Install gate: a registered tool whose
  // capability pack isn't installed on this host is treated as absent. No-op at
  // full install.
  const notice = installNotice(toolName);
  if (notice) {
    return jsonRpcError(message.id, ErrorCodes.METHOD_NOT_FOUND, notice);
  }

  // Authorization gate, beside the install gate
  // and with its shape: a terminal advisory, METHOD_NOT_FOUND (the 404-not-403
  // discipline). No-op with roles off or for the operator.
  const denial = authNotice(toolName, context);
  if (denial) {
    return jsonRpcError(message.id, ErrorCodes.METHOD_NOT_FOUND, denial);
  }

  try {
    const result = await runSerialized(tool, () =>
      instrumentedInvoke(tool, toolInput, context, {
        via: 'rpc',
        name: toolName,
      }));
    return jsonRpcResult(message.id, toMcpToolResult(result, { structured: structuredContentFor(context) }));
  } catch (err) {
    // Per MCP spec, tool execution failures are returned as a tool_result
    // with isError: true rather than a JSON-RPC error — so the client model
    // can see the failure and react. A ToolRefusal renders itself: a JSON
    // body with a code and the next action, not a sentence.
    if (isToolRefusal(err)) return jsonRpcResult(message.id, err.toToolResult());
    return jsonRpcResult(message.id, {
      content: [{ type: 'text', text: err.message || 'Tool execution failed' }],
      isError: true,
    });
  }
}

// A tool that returns `_structured` beside its body gets `structuredContent`
// on the wire (remote-worker exports P4). `_structured: true` means the WHOLE
// body (the spec's shape: the same data as the text block, machine-readable);
// an object is used as given (agent-tasks ships its manifest). Field finding
// 2026-09-22: Claude Code renders structuredContent INSTEAD of the text block
// when both are present, so a subset would hide `ok`, `kind`, `note` from the
// agent — never ship less than the body. The text block never carries the
// field. `structured: false` (a host with a byte cap, e.g. Grok's 20 KB)
// drops it entirely rather than paying for the body twice.
function toMcpToolResult(result, { structured = true } = {}) {
  if (result && typeof result === 'object' && Array.isArray(result.content)) {
    // Tool already returned MCP-shaped content; trust it.
    if (result._structured !== undefined) {
      const { _structured, ...rest } = result;
      return structured && _structured !== true ? { ...rest, structuredContent: _structured } : rest;
    }
    return result;
  }
  if (result && typeof result === 'object' && result._structured !== undefined) {
    const { _structured, ...body } = result;
    const content = [{ type: 'text', text: JSON.stringify(body, null, 2) }];
    return structured ? { content, structuredContent: _structured === true ? body : _structured } : { content };
  }
  const text =
    typeof result === 'string' ? result : JSON.stringify(result ?? {}, null, 2);
  return { content: [{ type: 'text', text }] };
}

/** Whether this session's host should get `structuredContent`: not when its
 * profile declares a result byte cap (the body would ride twice). */
function structuredContentFor(context) {
  const info = getClientInfo(context?.mcpSessionId);
  if (!info?.name) return true;
  return hostCapabilities(resolveAdapterId({ clientName: info.name })).maxOutputBytes == null;
}

// Tool registrations run on first request rather than at module load. We use
// dynamic import to avoid a circular dependency: tool modules import
// `registerTool` from this file.
// Memoize the PROMISE, not a boolean. The body below is ~60 sequential dynamic
// imports (plus ensureBookLoaded) BEFORE the first registerXTools() call, so a
// flag flipped on entry let a second concurrent caller fall straight through to
// an empty registry while the first was still importing — two cold MCP POSTs on
// the route, or a vitest file whose tests each await this. Worse, the flag
// latched on failure: an import that threw, or a test aborted mid-await by the
// per-test timeout, left it `true`, so every later call was a silent no-op
// against a never-populated registry. That is how one slow test cascaded into a
// whole file of "Unknown tool". Awaiting the shared promise makes late callers
// wait for real registration; clearing it on rejection lets the next caller
// retry instead of inheriting the wreckage.
let _registering = null;
export async function ensureToolsRegistered() {
  if (_registering) return _registering;
  _registering = registerAllTools();
  try {
    await _registering;
  } catch (err) {
    _registering = null;
    throw err;
  }
}

async function registerAllTools() {
  const { registerContextTools } = await import('@/lib/mcp/tools/context');
  const { registerWorkedExampleTools } = await import('@/lib/mcp/tools/worked-examples');
  const { registerAdapterTools } = await import('@/lib/mcp/tools/adapters');
  const { registerCatalystTools } = await import('@/lib/mcp/tools/catalysts');
  const { registerMetaContextTools } = await import('@/lib/mcp/tools/meta-context');
  const { registerInventoryTools } = await import('@/lib/mcp/tools/mcp-inventory');
  const { registerSkillsTools } = await import('@/lib/mcp/tools/skills');
  const { registerCapabilitiesTools } = await import('@/lib/mcp/tools/mcp-capabilities');
  const { registerMCPOrbitTools } = await import('@/lib/mcp/tools/mcp-orbit');
  const { registerPrimitiveBindingTools } = await import('@/lib/mcp/tools/mcp-primitive-binding');
  const { registerTriggerBindingTools } = await import('@/lib/mcp/tools/mcp-trigger-binding');
  const { registerSemanticSearchTools } = await import('@/lib/mcp/tools/semantic-search');
  const { registerWhatPossibleTools } = await import('@/lib/mcp/tools/what-possible');
  const { registerRunnerTools } = await import('@/lib/mcp/tools/runner');
  const { registerRuntimeDaemonTools } = await import('@/lib/mcp/tools/runtime-daemons');
  const { registerAgentTaskTools } = await import('@/lib/mcp/tools/agent-tasks');
  const { registerPlanModeTools } = await import('@/lib/mcp/tools/plan-mode');
  const { registerResearchModeTools } = await import('@/lib/mcp/tools/research-mode');
  const { registerResearchSweepTools } = await import('@/lib/mcp/tools/research-sweep');
  const { registerStashModeTools } = await import('@/lib/mcp/tools/stash-mode');
  const { registerCookTools } = await import('@/lib/mcp/tools/cook');
  const { registerVisualReferenceTools } = await import('@/lib/mcp/tools/visual-reference');
  const { registerSketchTools } = await import('@/lib/mcp/tools/sketches');
  const { registerDiagramTools } = await import('@/lib/mcp/tools/diagram');
  const { registerBuildingTools } = await import('@/lib/mcp/tools/building');
  const { registerInteriorTools } = await import('@/lib/mcp/tools/interior');
  const { registerRenderHandoffTools } = await import('@/lib/mcp/tools/render-handoff');
  const { registerMeshHandoffTools } = await import('@/lib/mcp/tools/mesh-handoff');
  const { registerRenderDoorTools } = await import('@/lib/mcp/tools/render-door');
  const { registerModelerLingoTools } = await import('@/lib/mcp/tools/modeler-lingo');
  const { registerCreateCharacterTools } = await import('@/lib/mcp/tools/create-character');
  const { registerMintSolidTools } = await import('@/lib/mcp/tools/mint-solid');
  const { registerMeasureSolidTool } = await import('@/lib/mcp/tools/measure-solid');
  const { registerFabricateTools } = await import('@/lib/mcp/tools/fabricate');
  const { registerCoverTools } = await import('@/lib/mcp/tools/cover');
  const { registerComposeWorldTools } = await import('@/lib/mcp/tools/compose-world');
  const { registerCreateViewTools } = await import('@/lib/mcp/tools/create-view');
  const { registerExhibitTools } = await import('@/lib/mcp/tools/create-exhibit');
  const { registerSaveRecipeTools } = await import('@/lib/mcp/tools/save-recipe');
  // Attached recipe books: load the operator's cookbook
  // + cloned Door-2 builders BEFORE create_view (and create_exhibit) registers, so its kind enum
  // and dispatch include book kinds from the first tools/list. Absent any
  // book this resolves the empty snapshot instantly.
  const { ensureBookLoaded } = await import('@/lib/graph/views/recipe-book/loader');
  await ensureBookLoaded();
  const { registerMeasureViewTools } = await import('@/lib/mcp/tools/measure-view');
  const { registerMachinaTools } = await import('@/lib/mcp/tools/machina');
  const { registerMotionTools } = await import('@/lib/mcp/tools/motion');
  const { registerShootPlanTools } = await import('@/lib/mcp/tools/shoot-plan');
  const { registerBeatsTools } = await import('@/lib/mcp/tools/beats');
  const { registerVoiceTools } = await import('@/lib/mcp/tools/voice');
  const { registerDesignGameTools } = await import('@/lib/mcp/tools/design-game');
  const { registerTuneGroundTools } = await import('@/lib/mcp/tools/tune-ground');
  const { registerPickPaletteTools } = await import('@/lib/mcp/tools/pick-palette');
  const { registerGameTools } = await import('@/lib/mcp/tools/create-game');
  const { registerGameProjectTools } = await import('@/lib/mcp/tools/game-projects');
  const { registerPixelizerGameTools } = await import('@/lib/mcp/tools/pixelizer-game');
  const { registerSpriteSheetTools } = await import('@/lib/mcp/tools/sprite-sheet');
  const { registerPixelizerAssetPainterTools } = await import('@/lib/mcp/tools/pixelizer-asset-painter');
  const { registerExportGameTools } = await import('@/lib/mcp/tools/export-game');
  // Order matters only for tools/list output (insertion order). Putting
  // forward_context first means clients that surface the tool list to the
  // model see the orientation tool at the top. Adapter tools sit next to
  // orientation (they're the binding-orientation surface). meta_context registers LAST as Ring 6 — it's
  // a deliberation surface, not an orientation or action surface, and reading
  // order should put it after the action rings. Inventory registers
  // immediately after the contextmap tools — it's the third Ring 6 surface
  // (current-environment cache alongside the append-only contextmap).
  // mcp-orbit tools register after inventory (composer ON TOP of inventory).
  // bind_primitives + bind_trigger are the composer-anchored binding surfaces
  // — bind_primitives operationalizes the `mcp` axis of mcp-orbit, bind_trigger
  // operationalizes the `trigger` axis. Both resolve a typed component_ref
  // against the composer's component store and materialize a session-scoped
  // artifact. They register adjacent so the natural reading order is
  // composer → primitive binding → trigger binding → semantic recall.
  // See MCP_PRIMITIVE_BINDING_PLAN.md and TRIGGER_BINDING_PLAN.md.
  registerContextTools();
  registerWorkedExampleTools();
  registerAdapterTools();
  registerCatalystTools();
  registerMetaContextTools();
  registerInventoryTools();
  // declare_skills registers immediately after inventory — both are
  // present-environment, replace-semantic declarations the agent makes about
  // the host (inventory = MCP servers/tools; skills = host-adapter skills).
  // Together they feed the Connected Services view. See
  // app-system/0527/CONNECTED_SERVICES_CANONIZATION_PLAN.md.
  registerSkillsTools();
  // Capabilities tools (record_mcp_capabilities / get_mcp_capabilities) slot
  // immediately after inventory — they're the research-facet sibling to
  // inventory's introspection-facet. Both write into provider rows on the
  // meta_mcp_providers identity layer; the agent reads them through the
  // composer's consolidated provider view.
  registerCapabilitiesTools();
  registerMCPOrbitTools();
  registerPrimitiveBindingTools();
  registerTriggerBindingTools();
  // semantic_search registers LAST within Ring 6 — it's a recall-over-state
  // tool that complements every prior Ring 6 reader (brief, inventory,
  // capabilities, composer, primitive-binding). Slotting it at the end of
  // the ring keeps the reading order: orientation → action → deliberation
  // (structured walks) → deliberation (fuzzy recall). See
  // lite-template/integration/SEMANTIC_INDEX_PLAN.md.
  registerSemanticSearchTools();
  // sketch_what_possible — domain-specific retrieval over sketch_method
  // records (inverse-stable-diffusion knob loop for scene/figure
  // illustration). Slots immediately after semantic_search since it's a
  // thin specialization of the same retrieval surface, scoped to the
  // create_sketch front-end.
  registerWhatPossibleTools();
  // Ring 7 (runtime) — daemon host lifecycle + app runner + agent-tasks
  // (mojulo's opinionated runtime primitive for agent-mediated,
  // schema-validated work: pull_agent_task → submit_envelope_inference (or
  // other per-kind submit tools) → cancel_agent_task). Runner tools register
  // first so the natural reading order in tools/list is lifecycle
  // (install_scaffold → start_app → status_app → stop_app) → daemon host
  // lifecycle (list/status/start/stop/restart) → agent-tasks (pull → submit
  // → cancel). See APP_SPIKE_B_RUNNER_AND_SCHEMA_PLAN.md and
  // APP_SPIKE_A_REFRAME_PLAN.md.
  registerRunnerTools();
  registerRuntimeDaemonTools();
  registerAgentTaskTools();
  // Ring 8 (plan mode) — the PROPOSED layer of the deliberation model: the
  // speculative counterpart to contextmap's committed reality. Sessions that
  // accumulate enough signal forge into Plans (sealed spike schematics) that
  // compile to a manifest of tool calls and execute under per-execution
  // operator approval. Registers after the action + runtime rings: a plan's
  // manifest composes the lower rings, so the executor needs them registered
  // first. See lite-template/integration/app-system/0527/plan-feature/
  // PLAN_MODE.md.
  registerPlanModeTools();
  // Ring 9 (the research book) — the accretive layer upstream of plans, retired
  // from the list (packs.js RETIRED_PACKS): start_research / bind_research_item /
  // synthesize_abstract and their readers stay registered and callable by name
  // for existing books; gatherings go through the typed-intake stash path below.
  // synthesize_abstract hands a distilled thesis from a legacy book to plan
  // mojulo via the research→plan bridge (lib/research/evaluate.js, surfaced
  // over HTTP at POST /api/plans/from-abstract); cook outcomes hand to plan
  // mode via the cook→plan bridge on forge_plan's `source` parameter. One-way
  // coupling either way: research/cook depend on plans; plans never import
  // research/cook. Registers after plan mode (it forges Draft plans, so plan
  // tools exist first) and near the other drawers in tools/list. See
  // lite-template/integration/app-system/0528/research-mode.md and
  // 0601/RESEARCH_PATH_CONVERGENCE.md for the cook-stays-at-cook framing.
  registerResearchModeTools();
  // run_experiment_sweep — variations in one call (homed in pack_plan). Its mechanics form is
  // the parameter sweep: N mechanics-view mints, their SI outcomes and an auto-plotted
  // param-vs-outcome figure in one folder, or bound into a research book already made.
  registerResearchSweepTools();
  // Ring 9 (stash mode) — the sharper-edged successor to research_sessions.
  // Gather/Stash/Drawer with a typed intake contract (seven item types, each
  // with required-per-type metadata validated at the gate). Registers
  // immediately after research-mode so legacy research_* tools and the new
  // stash_* tools sit adjacent in tools/list (coexistence — migration option
  // 3). See lite-template/integration/app-system/0531/GATHER_STASH_COOK.md.
  // Cook + Outcome Artifacts ship as a sibling registration in slice 2.
  registerStashModeTools();
  // Cook — the multi-input collider on Stashes. Materializes an Outcome
  // Artifact (folder under control/data/outcomes/<cook_ref>/ with
  // agent-authored report.md, static index.html, manifest.json, optional
  // visuals). Authoring model: AGENT authors the report; cook only files it.
  // No server-side LLM call. Registers immediately after stash-mode so
  // related verbs sit adjacent in tools/list. See
  // lite-template/integration/app-system/0531/GATHER_STASH_COOK.md.
  registerCookTools();
  // Visual Reference — the harness-as-vision-adapter scaffold. `reference_protocol`
  // hands the model HOW to read a photo it already sees (scene perspective / human
  // pose) into mojulo's own dials; `capture_reference` SINKS that read into a stash
  // as a reusable cage + insights. Registers immediately before the illustration
  // tools because a reference is the UPSTREAM scaffold they build inside (scene →
  // a perspective-frame sketch to preload; pose → a figure dummy to re-pose), and
  // the cage it mints rides the same SketchRepository the illustration tools serve.
  // No vision key, no pixels-for-understanding over the wire — only the model's
  // structured read.
  registerVisualReferenceTools();
  // Sketchbook — agent-minted dynamic diagrams, viewable at /sketches/<ref>.
  // Deliberately not woven into forward_context / Ring 6; agents discover it
  // via tools/list. See lite-template/integration/app-system/0527/
  // SKETCHBOOK_PLAN.md.
  registerSketchTools();
  // mint_diagram — the KERNEL diagram maker (SPINE), always-on so a creative-
  // absent install can still mint a flowchart/chart. Shares lib/diagram-core with
  // create_sketch.
  registerDiagramTools();
  // mint_building — one door for the house (layout → dwelling → construction → BIM); mints
  // through the same mintSketch as create_sketch kind 'floorplan', so both store the same row.
  registerBuildingTools();
  // design_interior — the interior designer's door: one room of a house fitted out (lib/graph/interior/), beside the
  // building door whose house it decorates; mints through create_sketch's world-recipe path.
  registerInteriorTools();
  // The render handoff — durable request → pull →
  // submit → accept for the external image worker; registered right after the
  // sketch tools it extends (get_image_render_packet / bind_image_render).
  registerRenderHandoffTools();
  // the mesh sibling: same table, medium 'mesh'
  registerMeshHandoffTools();
  // render_handoff: the one listed door over both loops; the ten per-op names stay callable, unlisted
  registerRenderDoorTools();
  // translate_modeler_lingo — routes 3D-modeler vocabulary (blockout, retopo, kitbash,
  // bake, rig…) to mojulo execution + the export_model handoff, the modeler-facing
  // sibling of forward_context. Adjacent to registerSketchTools (its routes point at the
  // create_* / export_model surface those tools register). See modeler-lingo.js.
  registerModelerLingoTools();
  // mint_solid / edit_solid / get_solid_vocab — the consolidated figure/solid
  // family entry point (figure / manji-tree / workbench / assembler / carved-solid
  // / solid-turntable / edifice; the skin + emote verbs) + the vocab-card reader.
  // The per-type prose lives in solid-vocab cards behind semantic_search; the
  // retired per-type names remain callable as unlisted aliases. Mints into
  // SketchRepository unchanged — only the tools/list surface consolidated.
  // create_character (3.1.0) — the Characters ring's door: a hero, a creature or an animal, dispatched to
  // the same mints mint_solid makes (create-character.js), so a character is not hunted for among solids.
  registerCreateCharacterTools();
  registerMintSolidTools();
  // measure_solid — read a number back off a solid (cad-aid C1 / continuous-guardrails G2):
  // export_model's probe, closure audit, scale seam, and Manifold volume, without the file.
  registerMeasureSolidTool();
  // fabricate_solid — a physical object by what its parts must DO, solved from standard parts first and carried out
  // by the kind that owns the joinery (a scad source, or a workbench frame for wood). lib/graph/fabricator/.
  registerFabricateTools();
  // create_cover — a publication COVER (illustration + title + subtext + metadata
  // composed under one art direction). Sits next to the other illustration mints;
  // persists with kind `cover`, SVG face via /svg, raster composite via /cover.png.
  registerCoverTools();
  // compose_world (its themes read by get_view_vocab({ themes })) — the generic world-composer: a BASE (geometry generator)
  // × a THEME (flavor pack from theme-registry) × overrides, minted through the same recipe→
  // render path as create_fractal_city. One tool → many worlds; themes extensible across
  // earth/scifi/fantasy families. MVP base: 'city'.
  registerComposeWorldTools();
  // create_view / get_view_vocab — the study-object kinds (science / math / bio; the former 43 create_*_view tools) and
  // the view-vocab reader. create_view is a folded door now (create_exhibit's, below: callable, never listed); the
  // reader stays listed as compose_world's manual reader (family 'world'). Registers right after compose_world.
  registerCreateViewTools();
  // create_exhibit / get_exhibit (1110) — the exhibit doors: a study object, a science world or a historic culture by
  // hall (lib/graph/exhibit/halls.js). They fold create_view and measure_view (RETIRED_PACKS' folded doors).
  registerExhibitTools();
  // save_recipe — the cookbook write path: promote a minted exhibit into the operator's own recallable catalog
  // entry. Registers beside create_exhibit so mint and keep read adjacently.
  registerSaveRecipeTools();
  // measure_view — folded into get_exhibit({ ref }): callable, never listed. Also exports recomputeViewStats — the
  // deterministic reviewer behind research mode's synthesize_abstract({ review:true }).
  registerMeasureViewTools();
  registerMachinaTools();
  // forge_motion — put a manji-tree subject IN MOTION and render it to an
  // animated artifact (CSS flipbook SVG + GIF). An OUTPUT concern, sibling to
  // illustration and cook: it consumes a static subject and adds time. Registers
  // immediately after the illustration tools because it CONSUMES their output —
  // "make a picture → make it move" sit adjacent in tools/list. Filed as a
  // Motion Project resource group (ops tag + subject/recipe stash + outcome
  // folder), reusing existing primitives rather than a bespoke layer. Phase 1
  // ships subject-agnostic camera motions; performance motions land in Phase 2.
  registerMotionTools();
  // the shoot plan (lib/graph/shoot/): cameras as visible, keyed objects in a world, in After Effects words; motion's
  // authored sibling — forge_motion renders what it plans
  registerShootPlanTools();
  // Mojulo Beats — the AUDIO mint, sibling to the visual mints: seeded
  // generative soundtracks, explicit-score compositions, and gesture-built
  // foley cues, all synthesized-WebAudio recipes (no media bytes stored).
  // Registers after motion so picture → motion → sound read adjacent in
  // tools/list.
  registerBeatsTools();
  // Mojulo Voice — the SPEECH mint, sibling to beats: voice registers as
  // deterministic axis→blend recipes over stock Kokoro embeddings; rendering
  // stays with an external worker through the voice seam. Registers after
  // beats so audio reads adjacent.
  registerVoiceTools();
  // Mojulo Game Designer — the fifth creatable paradigm (composition over bots /
  // connected services / apps): a standalone game artifact = a shell owning a
  // typed store + levels that are worlds minted with a `game:` contract channel.
  // Registers after beats so the visual-mint cluster (world → view → motion →
  // sound → game) reads adjacent in tools/list.
  // The game rail (design_game) leads the game cluster: a game designed top down (a hero, its gear, the systems) and
  // made through the doors below, which it calls.
  registerDesignGameTools();
  const { registerPrimeWorldTools } = await import('@/lib/mcp/tools/prime-world');
  registerPrimeWorldTools(registerTool);
  // tune_ground: a gameworld level's ground in its own space (dials and edits on a grid), beside the rail that made it
  registerTuneGroundTools();
  // pick_palette: the color theorist's door, colours solved for what a world is (a gameworld's style, a game, a cover)
  registerPickPaletteTools();
  registerGameTools();
  // Game projects register immediately after the game mint — the project
  // layer that ties one game's artifacts together.
  registerGameProjectTools();
  // Pixelizer reducer games (brickster & kin) — the 2D arcade register beside
  // the world/level games; a `kind:'game'` sketch served by the pixelizer
  // branch of /api/sketches/<ref>/game.
  registerPixelizerGameTools();
  // create_sprite_sheet + bake_sprite_sheet — the bridge from the image-worker
  // handoff loop to the pixelizer's 2D sprite substrate:
  // a `kind:'sprite-sheet'` director recipe whose accepted per-frame renders bake
  // into pixelizer {size,palette,cells} sprites.
  registerSpriteSheetTools();
  // pixelizer_asset_painter — pixel assets painted cell by cell (no image model): the Claude-native frame path,
  // the same recipe the dashboard's /pixelizer-asset-painter paints, placed into pixelizer games' slots.
  registerPixelizerAssetPainterTools();
  // export_game — the self-contained-folder export beside the game mints:
  // the sharing seam for playable artifacts.
  registerExportGameTools();
  // sign_asset / verify_asset — the creator's receipt for an exported file (docs/asset-receipts.md):
  // opt-in by use, the file itself untouched.
  const { registerAssetReceiptTools } = await import('@/lib/mcp/tools/asset-receipts');
  registerAssetReceiptTools();
  // Roles-admin tools — the operator's key mint
  // for delegated access. Activation-gated (MOJULO_ROLES=enabled), admin-only,
  // and listed:false for now: callable by name on every transport, off the
  // connect surface until Phase 2 promotes them into a listed pack alongside
  // grant enforcement.
  const { registerPreviewWorldTool } = await import('@/lib/mcp/tools/preview-world');
  registerPreviewWorldTool();
  const { registerRolesTools } = await import('@/lib/mcp/tools/roles');
  registerRolesTools();
  // Pack dispatchers register LAST — resolution is call-time so order doesn't
  // matter functionally, but registering after every member keeps the
  // partition sweep's "member exists" assertion honest at this point in the
  // sequence. Always registered (listed:false), so pack dispatch works even
  // in flat mode; packs mode lists them via listTools() synthesis. See
  // lib/mcp/packs.js.
  const { registerPackTools } = await import('@/lib/mcp/tools/packs-tools');
  registerPackTools();
}
