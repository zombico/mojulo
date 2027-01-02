/**
 * meta_embeddings repository — single semantic-search sidecar over durable
 * app state.
 *
 * One table covers eight source kinds (principles, mcp tools, capability
 * bodies, orbit components/compositions/provider artifacts, catalyst
 * markdown, sketch vocabulary cards). Each row is
 * `(source_kind, source_ref) -> (content_hash, body_text, embedding, model)`.
 * The agent reads through the
 * `semantic_search` MCP tool; writes are driven from the source-row write
 * paths via the split sync/async API documented below.
 *
 * ── Split API, why ───────────────────────────────────────────────────────
 *
 * better-sqlite3's db.transaction(fn) requires fn to be SYNCHRONOUS, and
 * generateEmbeddings(...) is async (the embedder loads ONNX and runs
 * inference). The split lets each source-table write follow the same
 * pattern:
 *
 *   compose body text(s) → await embed(...) → enter sync txn that writes
 *   the source row(s) + the embedding row(s) together
 *
 * Atomicity is preserved end-to-end: if the host write rolls back, the
 * embedding write rolls back with it. The embedding cost is paid before
 * the txn opens, so the txn itself stays narrow.
 *
 * ── Failure posture ──────────────────────────────────────────────────────
 *
 * Embed failures are SOFT everywhere. `embed`/`embedMany` return
 * `{ vector: null, textOnly: true }` on failure so the host write still
 * commits AND the row is stored by text (embedding NULL) for the lexical
 * path; the vector arrives on the next reindex once the runtime is there.
 * The recall group being absent is the ordinary case of this, not an error:
 * a default install has no embedding runtime (lib/embedder/local.js). Same posture
 * applies to bulk inventory replace — a network blip during embed leaves a
 * whole server's tools un-indexed, but the inventory write itself
 * succeeds.
 *
 * See lite-template/integration/SEMANTIC_INDEX_PLAN.md.
 */

import { createHash } from 'node:crypto';

import { getCatalogueDb as getDb } from '../index.js';
import { pruneRetiredShelfEmbeddings } from '../embeddings-prune.js';
import {
  generateEmbeddings,
  LOCAL_EMBEDDING_MODEL,
  LOCAL_EMBEDDING_DIM,
} from '../../embedder/local.js';

// The `model` column value for a row indexed by text only (no vector). Written
// whenever a vector could not be produced — the recall group absent, or an embed
// failure — so the lexical path (meta_fts) always has the row.
export const TEXT_ONLY_MODEL = 'text-only';

// The embedder's "not installed" signal (lib/embedder/local.js
// RecallUnavailableError). Distinguished from every other embed failure because
// it is the NORMAL state of a default install: search answers lexically, not
// "degraded".
function isRecallUnavailable(err) {
  return err?.code === 'RECALL_UNAVAILABLE';
}

export const SOURCE_KINDS = [
  'principle',
  'mcp_tool',
  'mcp_capability',
  'orbit_component',
  'orbit_composition',
  'orbit_artifact',
  'catalyst',
  'sketch_vocab',
  'sketch_method',
  // manji-program-bearing cards (mandala-patterns + shot-glyphs whose card
  // declares a `manjiProgram` field). Discovered by intent and passed
  // straight to `create_manji_tree` as a `programRef`.
  'manji_program',
  // painted-landscape glyph cards (heartbeat / splatch / camera / scene / sky
  // markdown under painted-landscape-cards/). Discovered by intent and passed
  // as a named glyph to `compose_world` (base 'painted-landscape', via
  // `overrides`).
  'painted_landscape',
  // view-vocab cards — one per exhibit (`create_exhibit`) / `compose_world` base
  // (markdown under lib/graph/views/view-vocab/). Each carries the depiction
  // prose, routing phrases, and parameter manual that used to live in the
  // retired per-kind tool's description. Discovered by intent; read in full
  // via `get_exhibit` (an exhibit) or `get_view_vocab` (a world manual).
  'view_vocab',
  // solid-vocab cards — one per `mint_solid` kind / `edit_solid` op (markdown
  // under lib/graph/solid-vocab/). Each carries the depiction prose, routing
  // phrases, and parameter manual that used to live in the retired per-type
  // creator's description (figure / manji-tree / workbench / assembler /
  // carved-solid / solid-turntable / edifice / skin / emote). Discovered by
  // intent; read in full via `get_solid_vocab`.
  'solid_vocab',
  // motion-vocab cards — one per `forge_motion` / `stitch_motion` subject
  // family (camera / deck / effect / world / stitch) under
  // lib/graph/motion-vocab/. The parameter manual that used to ride
  // forge_motion's ~13k-char description; discovered by intent, read in full
  // via `get_motion_vocab`.
  'motion_vocab',
  // beats-vocab cards — one per `create_beats` kind (markdown under
  // lib/graph/beats/beats-vocab/). Routing phrases + the recipe/patch/gesture
  // parameter manual for the audio mints. Discovered by intent; read in full
  // via `get_beats_vocab`.
  'beats_vocab',
  // game-vocab cards — one per store SLICE KIND + the typed-event family
  // (markdown under lib/graph/game/slice-cards/). Routing phrases + the store
  // schema manual for `create_game`. Discovered by intent; read in full via
  // `get_game_vocab`.
  'game_vocab',
  // game-mechanic cards — one per level MECHANIC (+ the fall policy + a guide)
  // under lib/graph/game/mechanic-cards/. Routing phrases + the parameter manual
  // for a level's `game.mechanics`. Discovered by intent; read via `get_game_vocab`.
  'game_mechanic',
  // game-kit cards — one per game KIT (generated from lib/graph/game/kits.js):
  // a curated store + level-template + progression bundle. Discovered by intent
  // ("a dungeon crawler", "a survival arena"); read via `get_game_vocab`.
  'game_kit',
  // glyph cards — one per FORM on the game-UI-language shelf (generated from
  // lib/graph/game/glyph-forms.js): the closed pickup/marker vocabulary
  // (gem / coin / key / …). Discovered by intent ("a health pickup", "a goal
  // flag"); read via `get_game_vocab`.
  'game_glyph',
  // sfx cards — one per VERB on the game-UI-language SFX shelf (generated from
  // lib/graph/game/glyph-sfx.js): the raymarch "juice" verbs (sparkle / heal /
  // ward / kokusen / …). Discovered by intent ("a magic shimmer", "a heal
  // effect"); read via `get_game_vocab`.
  'game_sfx',
  // hud cards — the screen-space UI language (lib/graph/game/hud-cards/): readouts /
  // banners / legends in slots + the style tokens. Discovered by intent ("a health
  // bar", "show TIME! at the end", "theme the game"); read via `get_game_vocab`.
  'game_hud',
  // idiom cards — the game-idiom shelf (generated from lib/graph/worlds/game-idioms.js IDIOM_ABOUT):
  // one reusable rule a world lists in `idioms` (deed / pickup / scoreCounter / …), each tagged with
  // the lowest tier of interactivity it serves. Discovered by intent ("click to toggle", "keep
  // score"); read via `get_game_vocab`.
  'game_idiom',
  // game-project charters (game-developer.plan.md) — one row per game project
  // (gp_ ref), body = the charter (premise / register / scope). Discovered by
  // intent ("my platformer project", "the game with the mono-eye suits");
  // read in full via `get_game_project`.
  'game_project',
  // routing cards — one per creative-mint routing row retired from
  // forward_context's Create-things section (markdown under
  // lib/mcp/routing-cards/). Recognizer quotes + entry tool + fork sentences;
  // the mini segmented index in forward_context names the FORM, this kind
  // carries the full row. Search returns the FULL body for this kind (cards
  // are lint-capped to snippet scale) — no separate reader tool.
  'routing',
];

const SNIPPET_MAX_CHARS = 280;

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function assertSourceKind(kind) {
  if (!SOURCE_KINDS.includes(kind)) {
    throw new Error(
      `Invalid source_kind '${kind}' (expected one of: ${SOURCE_KINDS.join(', ')})`,
    );
  }
}

// Float32Array <-> Buffer round-trip. Stored as a raw little-endian f32 blob;
// no JSON, no header — the BLOB column owns the layout and the dimension is
// fixed by LOCAL_EMBEDDING_DIM. Reading uses .buffer / .byteOffset / .byteLength
// to avoid copying when the source buffer is already aligned.
function vectorToBuffer(vector) {
  if (!Array.isArray(vector) && !(vector instanceof Float32Array)) {
    throw new Error('vectorToBuffer: expected array or Float32Array');
  }
  const f32 = vector instanceof Float32Array ? vector : Float32Array.from(vector);
  return Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
}

function bufferToVector(buf) {
  // SQLite hands back a Node Buffer; reinterpret as Float32 view.
  const f32 = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  // Return a copy so callers can mutate freely without touching the row.
  return Array.from(f32);
}

function cosine(a, b) {
  // Both populations come out of generateEmbeddings normalized (L2=1), so
  // cosine reduces to dot product. We don't re-normalize on read — the column
  // contract is "store the normalized vector" and any future model swap pays
  // for normalization there.
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function snippetOf(bodyText) {
  if (typeof bodyText !== 'string') return '';
  if (bodyText.length <= SNIPPET_MAX_CHARS) return bodyText;
  return bodyText.slice(0, SNIPPET_MAX_CHARS - 1) + '…';
}

// --- Routing lexical tiebreaker (routing-context-weaving.plan.md B1) ---
//
// Routing cards that share heavy surface vocabulary ("walk", "dungeon",
// "animated") rank by cosine margins as thin as ~0.004 (the collision fixture
// in routing-eval.integration.test.js pins the flip point). The tiebreaker
// puts a deterministic floor under those near-ties: a small boost from literal
// query-term overlap with the card's `When:` anchor quotes — the field that is
// already the card's retrieval-signal contract, so anchor quotes do double
// duty. λ keeps cosine dominant; the boost settles near-ties, it never
// outvotes the embedding. Routing rows only — every other kind stays pure
// cosine.
export const ROUTING_LEXICAL_LAMBDA = 0.03;

const WHEN_LINE_RE = /^When: (.*)$/m;

function normalizeLexical(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Query-term hit rate in [0, 1] against a card's `when` quotes. Terms are the
// query's ≥3-char letter/digit runs (deduped); a query that yields no such
// terms — or a non-segmenting script whose whole phrase is one run that
// doesn't hit — degrades to a whole-phrase substring probe / a zero boost,
// never a false positive. Exported for the unit pin in embeddings tests.
export function lexicalOverlap(query, whenText) {
  const q = normalizeLexical(query).trim();
  const t = normalizeLexical(whenText);
  if (!q || !t) return 0;
  const terms = [...new Set(q.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3))];
  if (!terms.length) return t.includes(q) ? 1 : 0;
  const hits = terms.filter((w) => t.includes(w)).length;
  return hits / terms.length;
}

// ── Lexical path (no embedding runtime) ───────────────────────────────────
//
// FTS5 over meta_fts (db/index.js ensureEmbeddingsFts), trigram tokenizer. The
// query is split into terms; terms shorter than three characters cannot match
// a trigram index and are dropped; the rest are OR-ed so a row that carries any
// of them is a candidate. Ranking: `score` is the share of query terms the row
// contains, in [0, 1] — the same scale the weak-match threshold
// (WEAK_SEARCH_TOP_SCORE) was tuned against, read as "a third of what was asked
// is in the row" — with bm25 breaking ties and the routing When-line boost kept.
// Query in English: the host translates the operator's ask before the first
// tool call; the trigram tokenizer still segments a CJK card body the operator
// wrote in their own language.

export const LEXICAL_MIN_TERM_LENGTH = 3;
export const LEXICAL_MAX_TERMS = 12;
const LEXICAL_CANDIDATE_LIMIT = 200;

/** Query terms for the trigram index: lowercase, letters/digits, ≥3 chars, deduped, capped. */
export function lexicalTerms(query) {
  const seen = new Set();
  const out = [];
  for (const raw of String(query).toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (raw.length < LEXICAL_MIN_TERM_LENGTH || seen.has(raw)) continue;
    seen.add(raw);
    out.push(raw);
    if (out.length >= LEXICAL_MAX_TERMS) break;
  }
  return out;
}

// One inline text-only reindex per process, so a fresh install's FIRST
// semantic_search answers instead of racing the fire-and-forget boot backfill
// (a CLI call is one short-lived process; there is nothing to wait for it).
// Text-only indexing loads no model, so this is the cost of reading the card
// files once.
let lexicalPopulate = null;
function ensureLexicalCorpus() {
  const db = getDb();
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM meta_embeddings').get();
  if (n > 0) return Promise.resolve();
  if (!lexicalPopulate) {
    lexicalPopulate = reindexAll().catch((err) => {
      lexicalPopulate = null;
      console.warn(`[meta_embeddings] lexical populate failed: ${err.message}`);
    });
  }
  return lexicalPopulate;
}

// An upgrade ships cards the index has never seen: reindexAll only runs on an empty table, and the boot prune
// only removes what a release retired. So once per process, before the first search, a corpus that reindexAll
// built (it holds both view-vocab and routing rows) is checked for shipped cards it lacks; any missing → one
// reindex (hash-skipping: only the new rows are written). A corpus without both kinds is a hand-seeded table,
// and is left alone; so is an index the operator disabled.
let shelfFresh = null;
function ensureShippedCards() {
  if (process.env.MOJULO_SEMANTIC_INDEX_DISABLED === '1') return Promise.resolve();
  if (!shelfFresh) {
    shelfFresh = (async () => {
      const db = getDb();
      const rows = db.prepare("SELECT source_kind, source_ref FROM meta_embeddings WHERE source_kind IN ('view_vocab', 'routing', 'solid_vocab')").all();
      if (!rows.some((r) => r.source_kind === 'view_vocab') || !rows.some((r) => r.source_kind === 'routing')) return;
      const have = new Set(rows.map((r) => `${r.source_kind}:${r.source_ref}`));
      const { getViewVocabCatalog } = await import('../../graph/views/view-vocab/loader.js');
      const { getRoutingCardCatalog } = await import('../../mcp/routing-cards/loader.js');
      const { getSolidVocabCatalog } = await import('../../graph/solid-vocab/loader.js');
      const shipped = [...[...getViewVocabCatalog().values()].filter((c) => c.index !== false).map((c) => `view_vocab:${c.id}`), ...[...getRoutingCardCatalog().keys()].map((id) => `routing:${id}`),
        ...[...getSolidVocabCatalog().keys()].map((id) => `solid_vocab:${id}`)];   // the generated animal entries land with a species
      if (shipped.some((k) => !have.has(k))) await reindexAll();
    })().catch((err) => console.warn(`[meta_embeddings] shipped-card refresh failed: ${err.message}`));
  }
  return shelfFresh;
}

async function searchLexical(query, { kindFilter, limit }) {
  const terms = lexicalTerms(query);
  if (terms.length === 0) return [];
  await ensureLexicalCorpus();
  const db = getDb();
  const match = terms.map((t) => `"${t.replace(/"/g, '""')}"`).join(' OR ');
  const kindClause = kindFilter ? ` AND e.source_kind IN (${kindFilter.map(() => '?').join(',')})` : '';
  const rows = db
    .prepare(
      `SELECT e.id, e.source_kind, e.source_ref, e.body_text, bm25(meta_fts) AS rank
       FROM meta_fts JOIN meta_embeddings e ON e.id = meta_fts.rowid
       WHERE meta_fts MATCH ?${kindClause}
       ORDER BY rank LIMIT ${LEXICAL_CANDIDATE_LIMIT}`,
    )
    .all(match, ...(kindFilter || []));

  let validCapabilityRefs = null;
  if (rows.some((r) => r.source_kind === 'mcp_capability')) {
    validCapabilityRefs = new Set(
      db
        .prepare(
          `SELECT p.provider_ref FROM meta_mcp_capabilities c
           JOIN meta_mcp_providers p ON p.id = c.provider_id WHERE c.superseded_by IS NULL`,
        )
        .all()
        .map((r) => r.provider_ref),
    );
  }

  const scored = [];
  for (const r of rows) {
    if (
      validCapabilityRefs &&
      r.source_kind === 'mcp_capability' &&
      !validCapabilityRefs.has(r.source_ref)
    ) {
      continue;
    }
    const body = (r.body_text || '').toLowerCase();
    let hits = 0;
    for (const t of terms) if (body.includes(t)) hits += 1;
    let score = hits / terms.length;
    if (r.source_kind === 'routing') {
      const whenLine = WHEN_LINE_RE.exec(r.body_text || '');
      if (whenLine) score += ROUTING_LEXICAL_LAMBDA * lexicalOverlap(query, whenLine[1]);
    }
    scored.push({
      source_kind: r.source_kind,
      source_ref: r.source_ref,
      score,
      rank: r.rank,
      snippet: r.source_kind === 'routing' ? r.body_text : snippetOf(r.body_text),
    });
  }
  scored.sort((a, b) => b.score - a.score || a.rank - b.rank);
  return scored.slice(0, limit).map(({ rank, ...rest }) => rest);
}

export const EmbeddingsRepository = {
  /**
   * Compute an embedding for one body text. Returns `{ hash, vector }`. When
   * a row at `(sourceKind, sourceRef)` already exists with the same content
   * hash, returns `{ hash, vector: null }` so the sync upsert can no-op
   * without re-embedding. On embed failure, logs and returns
   * `{ hash, vector: null, error }` — host writes never throw on this path.
   *
   * Pass `{ skipUnchanged: false }` for write paths whose host transaction
   * deletes the prior embedding row before upserting (e.g. inventory
   * replace). The hash-skip optimization is unsafe there — the skipped
   * vector would never make it back to the row.
   */
  async embed(sourceKind, sourceRef, bodyText, { skipUnchanged = true } = {}) {
    assertSourceKind(sourceKind);
    if (typeof bodyText !== 'string' || bodyText.length === 0) {
      throw new Error('embed: bodyText must be a non-empty string');
    }
    const hash = sha256(bodyText);
    // A row with the same hash but NO vector (written text-only while the
    // runtime was absent) is not skipped: this is how installing recall later
    // gives it a vector. If the runtime is still absent the embed throws and the
    // row is left as it is — its text is already indexed.
    let unchangedText = false;
    if (skipUnchanged) {
      const db = getDb();
      const existing = db
        .prepare(
          'SELECT content_hash, embedding IS NOT NULL AS has_vector FROM meta_embeddings WHERE source_kind = ? AND source_ref = ?',
        )
        .get(sourceKind, sourceRef);
      if (existing && existing.content_hash === hash) {
        if (existing.has_vector) return { hash, vector: null };
        unchangedText = true;
      }
    }
    try {
      const [vector] = await generateEmbeddings([bodyText], {
        inputType: 'search_document',
      });
      return { hash, vector };
    } catch (err) {
      if (!isRecallUnavailable(err)) {
        console.warn(
          `[meta_embeddings] embed failed for ${sourceKind}:${sourceRef} — ${err.message}`,
        );
      }
      if (unchangedText) return { hash, vector: null };
      return { hash, vector: null, textOnly: true, error: err.message };
    }
  },

  /**
   * Batched embed for the bulk path (inventory replace, first-install
   * reindex). One model load + one tensor pass. Returns an array parallel to
   * the input: each element is `{ sourceKind, sourceRef, bodyText, hash,
   * vector }`. Hash-skip semantics apply per entry — entries whose hash
   * matches an existing row come back with `vector: null` and are pulled out
   * of the batch before the model call.
   *
   * Pass `{ skipUnchanged: false }` for the inventory-replace path (the
   * host txn deletes the prior embedding row before upserting; a skipped
   * vector there would never make it back into storage).
   */
  async embedMany(items, { skipUnchanged = true } = {}) {
    if (!Array.isArray(items)) {
      throw new Error('embedMany: items must be an array');
    }
    if (items.length === 0) return [];
    const db = getDb();
    const prepped = items.map((it) => {
      assertSourceKind(it.sourceKind);
      if (typeof it.bodyText !== 'string' || it.bodyText.length === 0) {
        throw new Error('embedMany: every item requires a non-empty bodyText');
      }
      const hash = sha256(it.bodyText);
      let skip = false;
      let unchangedText = false; // same hash, no vector — see embed()
      if (skipUnchanged) {
        const existing = db
          .prepare(
            'SELECT content_hash, embedding IS NOT NULL AS has_vector FROM meta_embeddings WHERE source_kind = ? AND source_ref = ?',
          )
          .get(it.sourceKind, it.sourceRef);
        if (existing && existing.content_hash === hash) {
          if (existing.has_vector) skip = true;
          else unchangedText = true;
        }
      }
      return {
        sourceKind: it.sourceKind,
        sourceRef: it.sourceRef,
        bodyText: it.bodyText,
        hash,
        vector: null,
        textOnly: false,
        skip,
        unchangedText,
      };
    });
    const toEmbed = prepped.filter((p) => !p.skip);
    if (toEmbed.length > 0) {
      try {
        const vectors = await generateEmbeddings(
          toEmbed.map((p) => p.bodyText),
          { inputType: 'search_document' },
        );
        for (let i = 0; i < toEmbed.length; i++) {
          toEmbed[i].vector = vectors[i];
        }
      } catch (err) {
        if (!isRecallUnavailable(err)) {
          console.warn(
            `[meta_embeddings] embedMany failed (${toEmbed.length} items) — ${err.message}`,
          );
        }
        // Every entry whose text is new or changed is stored text-only; an
        // entry whose text is already there (vector-less) is left alone.
        for (const p of toEmbed) p.textOnly = !p.unchangedText;
      }
    }
    return prepped.map((p) => ({
      sourceKind: p.sourceKind,
      sourceRef: p.sourceRef,
      bodyText: p.bodyText,
      hash: p.hash,
      vector: p.vector,
      ...(p.textOnly ? { textOnly: true } : {}),
    }));
  },

  /**
   * Synchronous upsert. Call from inside a host write's `db.transaction(fn)`
   * so the embedding row commits or rolls back with the source row.
   *
   * `vector: null` without `textOnly` is the hash-skip signal — the upsert is
   * a no-op and the caller continues. `vector: null, textOnly: true` (the
   * embed could not run: runtime absent or failed) writes the row with a NULL
   * embedding so the lexical index has its text; a stale vector for the OLD
   * text is dropped with it, which is the honest state.
   */
  upsertSync({ sourceKind, sourceRef, bodyText, hash, vector, textOnly = false, model = LOCAL_EMBEDDING_MODEL }) {
    assertSourceKind(sourceKind);
    if (typeof sourceRef !== 'string' || sourceRef.length === 0) {
      throw new Error('upsertSync: sourceRef must be a non-empty string');
    }
    if (vector === null || vector === undefined) {
      if (!textOnly) {
        // No-op on hash-skip. Caller decides whether to log.
        return { written: false, reason: 'no_vector' };
      }
    } else {
      if (!Array.isArray(vector) && !(vector instanceof Float32Array)) {
        throw new Error('upsertSync: vector must be an array of numbers');
      }
      if (vector.length !== LOCAL_EMBEDDING_DIM) {
        throw new Error(
          `upsertSync: vector length ${vector.length} != expected ${LOCAL_EMBEDDING_DIM}`,
        );
      }
    }
    if (typeof bodyText !== 'string' || bodyText.length === 0) {
      throw new Error('upsertSync: bodyText must be a non-empty string');
    }
    if (typeof hash !== 'string' || hash.length === 0) {
      throw new Error('upsertSync: hash must be a non-empty string');
    }
    const db = getDb();
    db.prepare(
      `INSERT INTO meta_embeddings (source_kind, source_ref, content_hash, body_text, embedding, model)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(source_kind, source_ref) DO UPDATE SET
         content_hash = excluded.content_hash,
         body_text = excluded.body_text,
         embedding = excluded.embedding,
         model = excluded.model,
         created_at = unixepoch()`,
    ).run(
      sourceKind,
      sourceRef,
      hash,
      bodyText,
      vector ? vectorToBuffer(vector) : null,
      vector ? model : TEXT_ONLY_MODEL,
    );
    return { written: true, ...(vector ? {} : { textOnly: true }) };
  },

  /** Sync delete for a single (kind, ref). */
  deleteByRefSync(sourceKind, sourceRef) {
    assertSourceKind(sourceKind);
    const db = getDb();
    const result = db
      .prepare('DELETE FROM meta_embeddings WHERE source_kind = ? AND source_ref = ?')
      .run(sourceKind, sourceRef);
    return result.changes;
  },

  /**
   * Sync delete for every row whose source_ref starts with prefix. Used by
   * the inventory replace path to drop a server's tools in one shot
   * (`deleteByRefPrefixSync('mcp_tool', '${server}::')`).
   */
  deleteByRefPrefixSync(sourceKind, prefix) {
    assertSourceKind(sourceKind);
    if (typeof prefix !== 'string' || prefix.length === 0) {
      throw new Error('deleteByRefPrefixSync: prefix must be a non-empty string');
    }
    const db = getDb();
    // LIKE-escape the prefix's wildcards so a server name with `_` or `%`
    // doesn't widen the delete. The ESCAPE clause makes `\` the escape char
    // and we escape only the LIKE metacharacters; backslash itself is
    // double-escaped for the LIKE pattern.
    const escaped = prefix.replace(/\\/g, '\\\\').replace(/[%_]/g, (m) => `\\${m}`);
    const result = db
      .prepare(
        "DELETE FROM meta_embeddings WHERE source_kind = ? AND source_ref LIKE ? ESCAPE '\\'",
      )
      .run(sourceKind, `${escaped}%`);
    return result.changes;
  },

  /**
   * Cosine top-k. Loads the (optionally kind-filtered) rows into memory,
   * scores against the query embedding, sorts, slices. Acceptable to ~10k
   * rows; past that, swap in sqlite-vec without changing the row shape.
   *
   * Routing rows only additionally earn a small deterministic lexical boost
   * (ROUTING_LEXICAL_LAMBDA × query-term overlap with the card's `When:`
   * anchor quotes) — see the tiebreaker comment above lexicalOverlap.
   *
   * Returns `[{ source_kind, source_ref, score, snippet }]`. With
   * `withMeta: true`, returns `{ results, degraded, mode }` instead —
   * `degraded` is true when the query itself could not be embedded by an
   * INSTALLED runtime, so the caller can tell "the index answered nothing"
   * from "the index couldn't answer" (routing-context-weaving.plan.md C2).
   * `mode` is 'vector' or 'lexical'. The caller (`semantic_search` MCP
   * tool) is responsible for re-checking row relevance against current
   * state — e.g. filtering out superseded capability rows by joining
   * against meta_mcp_capabilities.
   *
   * ONE path or the other, never a blend: when the recall install group is
   * absent (the default install) the query cannot be embedded and ranking is
   * lexical over meta_fts (see searchLexical); with the group present it is
   * cosine over the stored vectors, exactly as before. Text-only rows (no
   * vector) are invisible to the vector path until the boot backfill gives
   * them one.
   */
  async search(query, { kinds, limit = 8, withMeta = false } = {}) {
    if (typeof query !== 'string' || query.trim().length === 0) {
      throw new Error('search: query must be a non-empty string');
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new Error('search: limit must be an integer in [1, 50]');
    }
    let kindFilter = null;
    if (kinds !== undefined && kinds !== null) {
      if (!Array.isArray(kinds) || kinds.length === 0) {
        throw new Error('search: kinds must be a non-empty array when provided');
      }
      for (const k of kinds) assertSourceKind(k);
      kindFilter = kinds;
    }
    await ensureShippedCards();

    let queryVector;
    try {
      const [v] = await generateEmbeddings([query], { inputType: 'search_query' });
      queryVector = v;
    } catch (err) {
      if (isRecallUnavailable(err)) {
        const results = await searchLexical(query, { kindFilter, limit });
        return withMeta ? { results, degraded: false, mode: 'lexical' } : results;
      }
      console.warn(`[meta_embeddings] search embed failed: ${err.message}`);
      return withMeta ? { results: [], degraded: true, mode: 'vector' } : [];
    }

    const db = getDb();
    let rows;
    if (kindFilter) {
      const placeholders = kindFilter.map(() => '?').join(',');
      rows = db
        .prepare(
          `SELECT id, source_kind, source_ref, body_text, embedding
           FROM meta_embeddings WHERE source_kind IN (${placeholders})`,
        )
        .all(...kindFilter);
    } else {
      rows = db
        .prepare(
          'SELECT id, source_kind, source_ref, body_text, embedding FROM meta_embeddings',
        )
        .all();
    }

    // Rows for these kinds but no vector among them yet (a CLI process searching before the recall group's
    // index was built, or a kind written while the group was absent): answer lexically over the same rows
    // rather than with nothing. An empty index stays empty here; the boot backfill fills it.
    if (rows.length && !rows.some((r) => r.embedding)) {
      const results = await searchLexical(query, { kindFilter, limit });
      return withMeta ? { results, degraded: false, mode: 'lexical' } : results;
    }

    // Capability rows are append-with-supersession; filter out anything whose
    // backing row is no longer the current capability for its provider. The
    // join goes through meta_mcp_providers because source_ref keys on
    // provider_ref, not capability id. A row in meta_embeddings without a
    // current capability entry is silently dropped — exactly the "never
    // return stale vendor knowledge" property the plan calls for.
    let validCapabilityRefs = null;
    const hasCapabilityRows = rows.some((r) => r.source_kind === 'mcp_capability');
    if (hasCapabilityRows) {
      const currentRows = db
        .prepare(
          `SELECT p.provider_ref
           FROM meta_mcp_capabilities c
           JOIN meta_mcp_providers p ON p.id = c.provider_id
           WHERE c.superseded_by IS NULL`,
        )
        .all();
      validCapabilityRefs = new Set(currentRows.map((r) => r.provider_ref));
    }

    const scored = [];
    for (const r of rows) {
      if (
        validCapabilityRefs &&
        r.source_kind === 'mcp_capability' &&
        !validCapabilityRefs.has(r.source_ref)
      ) {
        continue;
      }
      if (!r.embedding) continue; // text-only row: the lexical path's, not ours
      const vec = bufferToVector(r.embedding);
      let score = cosine(queryVector, vec);
      if (r.source_kind === 'routing') {
        const whenLine = WHEN_LINE_RE.exec(r.body_text || '');
        if (whenLine) score += ROUTING_LEXICAL_LAMBDA * lexicalOverlap(query, whenLine[1]);
      }
      scored.push({
        source_kind: r.source_kind,
        source_ref: r.source_ref,
        score,
        // Routing cards ARE the payload — a routing row is snippet-scale by
        // lint (ROUTING_CARD_BODY_CEILING), and there is deliberately no
        // structured reader for them, so return the full body instead of a
        // truncated snippet. Every other kind pairs with a structured reader.
        snippet: r.source_kind === 'routing' ? r.body_text : snippetOf(r.body_text),
      });
    }
    scored.sort((a, b) => b.score - a.score);
    const results = scored.slice(0, limit);
    return withMeta ? { results, degraded: false, mode: 'vector' } : results;
  },

  /** Read-only inspector used by tests + the integration suite. */
  findByRef(sourceKind, sourceRef) {
    assertSourceKind(sourceKind);
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, source_kind, source_ref, content_hash, body_text, model, created_at,
                embedding IS NOT NULL AS has_vector
         FROM meta_embeddings WHERE source_kind = ? AND source_ref = ?`,
      )
      .get(sourceKind, sourceRef);
    if (!row) return null;
    return {
      id: row.id,
      sourceKind: row.source_kind,
      sourceRef: row.source_ref,
      contentHash: row.content_hash,
      bodyText: row.body_text,
      model: row.model,
      hasVector: !!row.has_vector,
      createdAt: row.created_at,
    };
  },
};

// ── Body composition helpers ──────────────────────────────────────────────
//
// Each source kind has a canonical body shape; the plan's "Body composition
// per source kind" table is enforced here. Write-site callers pick the right
// helper before handing the result to `embed`/`embedMany`. Centralizing the
// composition keeps the index consistent with the plan when source-row
// shapes evolve, and the reindex CLI rides the same helpers.

export const ToolRefSeparator = '::';

export function composeMcpToolRef(server, toolName) {
  return `${server}${ToolRefSeparator}${toolName}`;
}

export function composeMcpToolBody({ server, toolName, description }) {
  // Body = "${server}.${toolName}\n${description ?? ''}". server.tool dotted
  // alone is still useful signal even when description is null — the plan
  // accepts that asymmetry. Note: the ref keys on `::` (so a `.` inside a
  // server name doesn't split badly), but the body uses `.` so tool-name
  // tokens cluster naturally.
  const head = `${server}.${toolName}`;
  if (description && typeof description === 'string' && description.trim()) {
    return `${head}\n${description.trim()}`;
  }
  return head;
}

export function composeOrbitComponentRef({ kind, ref, version }) {
  return `${kind}/${ref}@${version}`;
}

export const BodyComposition = {
  principle(principle) {
    return principle.body_md ?? principle.bodyMd;
  },
  capability(capability) {
    return capability.body_md ?? capability.bodyMd;
  },
  orbitComponent(component) {
    return component.body_md ?? component.bodyMd;
  },
  orbitComposition(composition) {
    return composition.intent_md ?? composition.intentMd;
  },
  orbitArtifact(artifact) {
    return artifact.body_md ?? artifact.bodyMd;
  },
  catalyst(catalyst) {
    // Full markdown — body + frontmatter recomposed so a search for `id`
    // metadata still hits. Loader strips the frontmatter and exposes
    // structured fields, so we round-trip into a serialized form here. This
    // matches the plan's "full markdown file contents" wording.
    const lines = [];
    lines.push(`# ${catalyst.name}`);
    if (catalyst.summary) lines.push('', catalyst.summary);
    if (catalyst.valueHook) lines.push('', `*${catalyst.valueHook}*`);
    if (catalyst.category) lines.push('', `Category: ${catalyst.category}`);
    if (catalyst.body) {
      lines.push('', '---', '', catalyst.body);
    }
    return lines.join('\n');
  },
  sketchVocab(card) {
    // The retrieval signal is the "when" line + summary + body (layout math).
    // Lead with name/summary/when so a query phrased as an intent ("show
    // proportions of a whole") matches the card before the geometry prose.
    // Tier is surfaced so tier-shaped intents ("render primitive for fire")
    // also pull the right tier slice.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.tier) lines.push('', `Tier: ${card.tier}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  viewVocab(card) {
    // Same shape as sketchVocab: lead with name / family / summary / when so
    // an intent-phrased query ("show my student nuclear fission") matches
    // before the parameter manual does. The body (depiction prose + params)
    // is the strongest signal for structurally-phrased queries.
    const lines = [];
    lines.push(`# ${card.name} (${card.family})`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  solidVocab(card) {
    // Same shape as viewVocab: lead with name / family / summary / when so an
    // intent-phrased query ("a chrome wordmark", "a posed female figure", "a
    // spinning crystal") matches before the parameter manual does.
    const lines = [];
    lines.push(`# ${card.name} (${card.family})`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  motionVocab(card) {
    // Same shape as solidVocab: lead with the intent-phrased fields so "spin
    // it / a turntable", "play these charts / a deck", "materialize the logo",
    // "fly through the city" match before the parameter manual does.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  beatsVocab(card) {
    // Same shape as viewVocab: lead with the intent-phrased fields so "give
    // this world a soundtrack" / "make a pickup sound" match before the
    // recipe manual does.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameVocab(card) {
    // Same shape as beatsVocab: lead with the intent-phrased fields so "a
    // customizable army that persists" / "loot carried between levels" match
    // before the store-schema manual does.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameMechanic(card) {
    // Same shape: lead with intent phrases so "reach the exit" / "collect coins" /
    // "don't die from falling" match the mechanic card before its param manual.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameKit(card) {
    // Same shape: lead with intent phrases so "make a dungeon crawler" / "a survival
    // arena" match the kit card before its store/level-template recipe.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameGlyph(card) {
    // Same shape: lead with intent phrases so "a health pickup" / "a goal flag"
    // match the form card before its semantics/fit manual.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameSfx(card) {
    // Same shape: lead with intent phrases so "a magic shimmer" / "a heal effect"
    // match the verb card before its param/mechanism manual.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameHud(card) {
    // Same shape: lead with intent phrases so "a health bar" / "game over text" / "theme the
    // game" match the hud card before its parameter manual.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  gameIdiom(card) {
    // Same shape: lead with intent phrases so "click to toggle" / "keep score" match the idiom
    // card before its parameter manual.
    const lines = [];
    lines.push(`# ${card.name}`);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  routingCard(card) {
    // Lead with name / entry / summary / when so an intent-phrased query
    // ("walk to the exit", "a portrait") matches before the fork prose. The
    // entry line rides in the indexed body because search returns routing
    // bodies whole — the agent reads the door straight out of the result.
    const lines = [];
    lines.push(`# ${card.name}`);
    lines.push('', `Entry: \`${card.entry}\``);
    if (card.summary) lines.push('', card.summary);
    if (card.when) lines.push('', `When: ${card.when}`);
    if (card.body) lines.push('', '---', '', card.body);
    return lines.join('\n');
  },
  sketchMethod(method) {
    // Lead with the categorical name (family . knob . value) so a query
    // phrased structurally ("style: victorian") also matches the slot, then
    // the descriptive prose so visual cues ("steep mansard roof, ornate
    // trim") match. Family-root records have no knob/value — they anchor
    // the family's existence in retrieval so a vague intent ("a house")
    // pulls the family along with whatever knob values score above it.
    const lines = [];
    if (method.knob && method.value) {
      const tag = method.isDefault ? ' (default)' : '';
      lines.push(`# ${method.family} → ${method.knob} → ${method.value}${tag}`);
    } else {
      lines.push(`# ${method.family} (family)`);
    }
    if (method.describe) lines.push('', method.describe);
    return lines.join('\n');
  },
  manjiProgram(card) {
    // Recursive helper: walks a manjiProgram.children list (and any
    // nested children of bindings) collecting leaf-mark specs of the
    // requested kind. Used to bridge the recipe-template → callable-
    // preset migration so the indexed body looks the same either way.
    function collectLeafMarks(children, kind) {
      const found = [];
      if (!Array.isArray(children)) return found;
      for (const child of children) {
        if (!child || typeof child !== 'object') continue;
        if (child.kind === kind) found.push(child);
        if (Array.isArray(child.children)) {
          found.push(...collectLeafMarks(child.children, kind));
        }
        if (child.node) {
          if (child.node.kind === kind) found.push(child.node);
          if (Array.isArray(child.node.children)) {
            found.push(...collectLeafMarks(child.node.children, kind));
          }
        }
      }
      return found;
    }
    // Cards that carry a `manjiProgram` field — discovered by intent and
    // passed straight to `create_manji_tree` as a `programRef`. Front-load
    // the strongest retrieval signals (label, aliases, family, intents,
    // reasoningUse) and tail with the slot vocabulary so structural-intent
    // queries ("hall with floor and ceiling corners", "axis-mundi center")
    // also hit. Works for both mandala-pattern cards and shot-glyph cards.
    const lines = [];
    lines.push(`# ${card.label || card.id}`);
    lines.push('', `Ref: ${card.id}`);
    if (Array.isArray(card.aliases) && card.aliases.length) {
      lines.push('', `Aliases: ${card.aliases.join(', ')}`);
    }
    if (card.family) lines.push('', `Family: ${card.family}`);
    if (Array.isArray(card.intents) && card.intents.length) {
      lines.push('', `Intents: ${card.intents.join(', ')}`);
    }
    if (Array.isArray(card.reasoningUse) && card.reasoningUse.length) {
      lines.push('', 'Use when:', ...card.reasoningUse.map((line) => `- ${line}`));
    }
    if (card.topology && typeof card.topology === 'object') {
      const topologyLines = Object.entries(card.topology)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`);
      if (topologyLines.length) lines.push('', 'Topology:', ...topologyLines);
    }
    if (card.boundaryContract?.slots?.length) {
      lines.push('', `Slots: ${card.boundaryContract.slots.join(', ')}`);
    }
    if (card.boundaryContract?.depthBands?.length) {
      lines.push('', `Depth bands: ${card.boundaryContract.depthBands.join(', ')}`);
    }
    // Slot ids from the manjiProgram itself — these are what `create_manji_tree`
    // children actually bind to. Include both 2D-shape (slotLabels) and 3D-shape
    // (slots[].id) so either authoring direction matches.
    const programSlotIds = [];
    if (Array.isArray(card.manjiProgram?.slotLabels)) {
      programSlotIds.push(...card.manjiProgram.slotLabels);
    }
    if (card.manjiProgram?.centerSlotId) {
      programSlotIds.push(card.manjiProgram.centerSlotId);
    }
    if (Array.isArray(card.manjiProgram?.slots)) {
      for (const slot of card.manjiProgram.slots) {
        if (slot?.id) programSlotIds.push(slot.id);
      }
    }
    if (programSlotIds.length) {
      lines.push('', `Bind slots: ${programSlotIds.join(', ')}`);
    }
    // Wave-field / connection summary — same prose surface whether the
    // card carries the recipe as a top-level `waveField` / `connections`
    // field (recipe-template shape) OR inside `manjiProgram.children` as
    // in-tree `kind: 'wave-field' | 'connection'` leaf marks (callable-
    // preset shape, the migration target). Both shapes are walked here
    // so the indexed body text stays intent-aligned across the
    // transition. See lite-template/integration/0605/wave-and-line-in-tree.plan.md.
    const inTreeWaveFields = collectLeafMarks(card.manjiProgram?.children, 'wave-field');
    const inTreeConnections = collectLeafMarks(card.manjiProgram?.children, 'connection');
    const inTreeWaveManji = collectLeafMarks(card.manjiProgram?.children, 'wave-manji');
    const inTreeLathes = collectLeafMarks(card.manjiProgram?.children, 'lathe');
    const recipeWaveField = card.waveField && typeof card.waveField === 'object'
      ? [card.waveField]
      : [];
    const recipeConnections = Array.isArray(card.connections) ? card.connections : [];
    const recipeWaveManji = Array.isArray(card.waveManji) ? card.waveManji : [];
    const allWaveFields = [...recipeWaveField, ...inTreeWaveFields];
    const allConnections = [...recipeConnections, ...inTreeConnections];
    const allWaveManji = [...recipeWaveManji, ...inTreeWaveManji];

    for (const field of allWaveFields) {
      lines.push('', 'Primitive: wave-field (areal surface)');
      const waves = Array.isArray(field.waves) ? field.waves : [];
      if (waves.length === 0) {
        lines.push('Waves: flat (no displacement) — sampled as a grid');
      } else {
        lines.push(`Waves: ${waves.length} component${waves.length === 1 ? '' : 's'}`);
        const amps = waves
          .map((w) => Number(w?.amplitude))
          .filter((a) => Number.isFinite(a));
        if (amps.length) {
          const maxAmp = Math.max(...amps);
          lines.push(`Peak amplitude: ${maxAmp.toFixed(2)}`);
        }
      }
      if (field.style?.stroke) {
        lines.push(`Stroke: ${field.style.stroke}`);
      }
    }
    for (const conn of allConnections) {
      lines.push('', 'Primitive: connection (sine/cosine line between two points)');
      if (Number.isFinite(conn.sag)) {
        lines.push(`Sag: ${conn.sag.toFixed(2)} world units (${conn.sag < 0 ? 'against' : 'with'} gravity)`);
      } else if (Number.isFinite(conn.relativeSag)) {
        const pct = (conn.relativeSag * 100).toFixed(0);
        lines.push(`Relative sag: ${pct}% of span (${conn.relativeSag < 0 ? 'against' : 'with'} gravity)`);
      } else {
        lines.push('Sag: gravity-default (auto from physics)');
      }
      const wl = Number.isFinite(conn.wavelengths) ? conn.wavelengths : 0.5;
      if (wl === 0.5) {
        lines.push('Wave: single half-cycle (arc / catenary)');
      } else {
        lines.push(`Wave: ${wl} full cycles (oscillation)`);
      }
      if (conn.style?.stroke) lines.push(`Stroke: ${conn.style.stroke}`);
    }
    for (const la of inTreeLathes) {
      lines.push('', 'Primitive: lathe (surface of revolution along an axis)');
      const profile = Array.isArray(la.profile) ? la.profile : [];
      if (profile.length === 1) {
        lines.push('Profile: single point (cylinder)');
      } else if (profile.length > 1) {
        const radii = profile.map((p) => p?.radius).filter(Number.isFinite);
        if (radii.length) {
          lines.push(`Profile: ${profile.length} control points, radius range ${Math.min(...radii).toFixed(2)} to ${Math.max(...radii).toFixed(2)}`);
        }
      }
      const harmonics = Array.isArray(la.harmonics) ? la.harmonics : [];
      if (harmonics.length) {
        const orders = harmonics.map((h) => h?.n).filter(Number.isFinite);
        if (orders.length) {
          lines.push(`Chisel: ${orders.length} harmonic${orders.length === 1 ? '' : 's'} (n = ${orders.join(', ')})`);
        }
      } else {
        lines.push('Chisel: none (smooth surface)');
      }
      if (la.style?.stroke) lines.push(`Stroke: ${la.style.stroke}`);
    }
    for (const wm of allWaveManji) {
      lines.push('', 'Primitive: wave-manji (closed-loop printer around a singularity)');
      if (typeof wm.script === 'string') {
        lines.push(`Script: ${wm.script}`);
      }
      if (Number.isFinite(wm.bending)) {
        const where = wm.bending < 1 ? 'looser / disperses' : wm.bending > 1 ? 'tighter / contained' : 'neutral basin';
        lines.push(`Bending: ${wm.bending.toFixed(2)} (${where})`);
      }
      if (Number.isFinite(wm.density)) {
        lines.push(`Density target: ${wm.density} passes`);
      }
      const phaseStep = wm.params?.phaseStep;
      if (phaseStep === 'golden') {
        lines.push('Rotation: Golden Spin (Golden Angle phase step, maximally non-repeating)');
      }
      if (wm.params?.precess === false) {
        lines.push('Plane: fixed (flat, one rotation axis)');
      } else if (wm.script === 'tusk' || wm.script === 'rasengan-sphere') {
        lines.push('Plane: precessing (volumetric, two rotation axes)');
      }
      if (wm.style?.stroke) lines.push(`Stroke: ${wm.style.stroke}`);
    }
    // Shelf cards (markdown-authored) carry their prose body alongside the
    // structural fields. That body is the highest-signal retrieval surface —
    // appending it here lets semantic_search rank against the per-card
    // "Use when" / "Slot semantics" / "Composition examples" prose instead
    // of just the metadata. In-code cards have no body; they contribute
    // only the structured fields above.
    if (typeof card.body === 'string' && card.body.length > 0) {
      lines.push('', '---', '', card.body);
    }
    return lines.join('\n');
  },
  paintedLandscape(card) {
    // Painted-landscape glyph cards — one *.md per glyph under
    // painted-landscape-cards/, across five families (heartbeat geometry /
    // splatch palette / camera / scene / sky). Retrieved by intent and passed
    // as a named glyph to `create_painted_landscape`. Lead with id + family so
    // a slot-shaped query ("a stormy sky", "autumn palette") hits the right
    // family, then intent + aliases, then the prose body (strongest signal —
    // the per-card "when to reach for it" documentation).
    const lines = [];
    lines.push(`# ${card.id} (${card.family})`);
    if (card.intent) lines.push('', card.intent);
    if (Array.isArray(card.aliases) && card.aliases.length) {
      lines.push('', `Aliases: ${card.aliases.join(', ')}`);
    }
    if (typeof card.body === 'string' && card.body.length > 0) {
      lines.push('', '---', '', card.body);
    }
    return lines.join('\n');
  },
};

// ── reindexAll ────────────────────────────────────────────────────────────
//
// One-shot backfill across every source kind. Idempotent — re-running on a
// populated index is a no-op (hash-skip on every row), apart from dropping
// routing / catalyst rows whose source no longer ships. Run on first boot
// (wired via maybeBackfillEmbeddings in db/index.js) and re-invocable via
// scripts/reindex-embeddings.js.

export async function reindexAll({ verbose = false } = {}) {
  const log = (msg) => {
    if (verbose) console.log(`[reindex-embeddings] ${msg}`);
  };

  const db = getDb();
  const items = [];

  // 1. Principles
  const principleRows = db
    .prepare('SELECT id, body_md FROM meta_principles')
    .all();
  for (const r of principleRows) {
    items.push({
      sourceKind: 'principle',
      sourceRef: String(r.id),
      bodyText: r.body_md,
    });
  }
  log(`principles: ${principleRows.length}`);

  // 2. MCP tools (inventory)
  const toolRows = db
    .prepare('SELECT server, tool_name, description FROM meta_mcp_inventory')
    .all();
  for (const r of toolRows) {
    items.push({
      sourceKind: 'mcp_tool',
      sourceRef: composeMcpToolRef(r.server, r.tool_name),
      bodyText: composeMcpToolBody({
        server: r.server,
        toolName: r.tool_name,
        description: r.description,
      }),
    });
  }
  log(`mcp_tools: ${toolRows.length}`);

  // 3. Current capability rows
  const capabilityRows = db
    .prepare(
      `SELECT p.provider_ref, c.body_md
       FROM meta_mcp_capabilities c
       JOIN meta_mcp_providers p ON p.id = c.provider_id
       WHERE c.superseded_by IS NULL`,
    )
    .all();
  for (const r of capabilityRows) {
    items.push({
      sourceKind: 'mcp_capability',
      sourceRef: r.provider_ref,
      bodyText: r.body_md,
    });
  }
  log(`mcp_capabilities: ${capabilityRows.length}`);

  // 4. Orbit components
  const componentRows = db
    .prepare('SELECT kind, ref, version, body_md FROM mcp_orbit_components')
    .all();
  for (const r of componentRows) {
    items.push({
      sourceKind: 'orbit_component',
      sourceRef: composeOrbitComponentRef({
        kind: r.kind,
        ref: r.ref,
        version: r.version,
      }),
      bodyText: r.body_md,
    });
  }
  log(`orbit_components: ${componentRows.length}`);

  // 5. Orbit compositions
  const compositionRows = db
    .prepare('SELECT ref, intent_md FROM mcp_orbit_compositions')
    .all();
  for (const r of compositionRows) {
    items.push({
      sourceKind: 'orbit_composition',
      sourceRef: r.ref,
      bodyText: r.intent_md,
    });
  }
  log(`orbit_compositions: ${compositionRows.length}`);

  // 6. Orbit provider artifacts
  const artifactRows = db
    .prepare('SELECT ref, body_md FROM mcp_orbit_provider_artifacts')
    .all();
  for (const r of artifactRows) {
    items.push({
      sourceKind: 'orbit_artifact',
      sourceRef: r.ref,
      bodyText: r.body_md,
    });
  }
  log(`orbit_artifacts: ${artifactRows.length}`);

  // 7. Catalysts — the merged view: curated filesystem markdown plus the
  // operator's active local shelf (mint_catalyst rows). Local catalysts also
  // have a per-write hook (local-catalysts.js mirrorEmbedding); this pass
  // makes a from-scratch reindex include them. Archived/eclipsed local rows
  // are already absent from the merged catalog.
  const { getMergedCatalog } = await import('../../mcp/catalysts/catalog.js');
  const catalog = getMergedCatalog();
  for (const cat of catalog.values()) {
    items.push({
      sourceKind: 'catalyst',
      sourceRef: cat.id,
      bodyText: BodyComposition.catalyst(cat),
    });
  }
  log(`catalysts: ${catalog.size}`);

  // 8. Sketch vocabulary — filesystem markdown via the loader. The cards
  // span three tiers: chart paradigms (the /sketch skill's vocabulary),
  // render primitives (composed by the polygonizer's system prompt), and
  // recipes (authoring shorthand). All three are indexed under
  // `source_kind:'sketch_vocab'`; callers filter by tier client-side.
  // Repo-curated, like catalysts.
  const { getSketchVocabCatalog } = await import('../../graph/sketch-vocab/loader.js');
  const vocab = getSketchVocabCatalog();
  for (const card of vocab.values()) {
    items.push({
      sourceKind: 'sketch_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.sketchVocab(card),
    });
  }
  log(`sketch_vocab: ${vocab.size}`);

  // 9. Sketch methods — per-knob-value records for the inverse-stable-diffusion
  // `sketch_what_possible` loop. Loader flattens per-family capability
  // catalogs (architecturalConstruction, …) into retrievable records the
  // agent assembles into a `create_sketch` call by asking the user for
  // unfilled knobs. Scope: scene/figure illustration only. Charts/info-
  // graphics retrieve from sketch_vocab instead.
  const { getSketchMethodCatalog } = await import('../../graph/polygonizer/capabilities/loader.js');
  const methods = getSketchMethodCatalog();
  for (const method of methods.values()) {
    items.push({
      sourceKind: 'sketch_method',
      sourceRef: method.id,
      bodyText: BodyComposition.sketchMethod(method),
    });
  }
  log(`sketch_method: ${methods.size}`);

  // 10. Manji-program-bearing cards. Two sources:
  //   (a) In-code mandala-patterns + shot-glyphs whose card declares a
  //       `manjiProgram` field.
  //   (b) Markdown shelf at `lib/graph/manji-programs/` — frontmatter +
  //       prose body. The body is the strongest retrieval signal and is
  //       appended to the indexed text by BodyComposition.manjiProgram.
  // See lite-template/integration/0605/manji-program-library-expansion.plan.md.
  const { mandalaPatternLibrary, shotGlyphLibrary } = await import(
    '../../graph/polygonizer/mandala-patterns.js'
  );
  let manjiProgramCount = 0;
  const seenManjiProgramRefs = new Set();
  // A card is indexable under `manji_program` if it declares ANY of the
  // three scenic primitives: manjiProgram (anchor scaffolding), waveField
  // (areal surface), or connections (organic curves). The kind name is
  // historical; the kind itself now carries scenic-primitive cards more
  // broadly. See lite-template/integration/0605/wave-field-plan-revision.plan.md.
  const hasIndexablePrimitive = (card) =>
    Boolean(card?.manjiProgram || card?.waveField || card?.connections || card?.waveManji);
  const addManjiProgramCard = (card) => {
    if (!hasIndexablePrimitive(card)) return;
    if (seenManjiProgramRefs.has(card.id)) return;
    seenManjiProgramRefs.add(card.id);
    items.push({
      sourceKind: 'manji_program',
      sourceRef: card.id,
      bodyText: BodyComposition.manjiProgram(card),
    });
    manjiProgramCount += 1;
  };
  for (const card of mandalaPatternLibrary()) addManjiProgramCard(card);
  for (const card of shotGlyphLibrary()) addManjiProgramCard(card);
  const { getManjiProgramCatalog } = await import(
    '../../graph/manji-programs/loader.js'
  );
  for (const card of getManjiProgramCatalog().values()) addManjiProgramCard(card);
  log(`manji_program: ${manjiProgramCount}`);

  // 11. Painted-landscape glyph cards — heartbeat / splatch / camera / scene /
  // sky cards under painted-landscape-cards/, each a named glyph the agent
  // passes to `create_painted_landscape`. Indexed by intent so "a stormy sky"
  // / "autumn palette" / "a top-down survey camera" surfaces the right glyph
  // before composing the recipe. Repo-curated markdown, like sketch_vocab.
  const { getPaintedLandscapeCardCatalog } = await import(
    '../../graph/painted-landscape-cards/loader.js'
  );
  const paintedCards = getPaintedLandscapeCardCatalog();
  for (const card of paintedCards.values()) {
    items.push({
      sourceKind: 'painted_landscape',
      sourceRef: card.ref,
      bodyText: BodyComposition.paintedLandscape(card),
    });
  }
  log(`painted_landscape: ${paintedCards.size}`);

  // 12. View-vocab cards — one *.md per exhibit (`create_exhibit`) / `compose_world`
  // base under lib/graph/views/view-vocab/. Each carries the depiction prose
  // + routing phrases + parameter manual of a retired per-kind tool, so the
  // agent discovers a kind by intent and reads the full card via
  // `get_exhibit` / `get_view_vocab` before composing params. Repo-curated markdown, like
  // sketch_vocab. See tool-list-drawerization.plan.md.
  const { getViewVocabCatalog } = await import('../../graph/views/view-vocab/loader.js');
  const viewVocab = getViewVocabCatalog();
  for (const card of viewVocab.values()) {
    if (card.index === false) continue;   // a generated record card: read on demand, never searched
    items.push({
      sourceKind: 'view_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.viewVocab(card),
    });
  }
  log(`view_vocab: ${viewVocab.size}`);

  // 12b. Solid-vocab cards — one *.md per `mint_solid` kind / `edit_solid` op
  // under lib/graph/solid-vocab/. Each carries the depiction prose + routing
  // phrases + parameter manual of a retired per-type creator (figure /
  // manji-tree / workbench / assembler / carved-solid / solid-turntable /
  // edifice / skin / emote), so the agent discovers a kind by intent and reads
  // the full card via `get_solid_vocab` before composing `spec`. Repo-curated
  // markdown, like view_vocab. See mint-solid-consolidation.plan.md.
  const { getSolidVocabCatalog } = await import('../../graph/solid-vocab/loader.js');
  const solidVocab = getSolidVocabCatalog();
  for (const card of solidVocab.values()) {
    items.push({
      sourceKind: 'solid_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.solidVocab(card),
    });
  }
  log(`solid_vocab: ${solidVocab.size}`);

  // 12c. Motion-vocab cards — one *.md per `forge_motion` / `stitch_motion`
  // subject family under lib/graph/motion-vocab/. The parameter manual that
  // used to ride forge_motion's ~13k-char description, discovered by intent
  // and read via `get_motion_vocab`. See mint-solid-consolidation.plan.md.
  const { getMotionVocabCatalog } = await import('../../graph/motion-vocab/loader.js');
  const motionVocab = getMotionVocabCatalog();
  for (const card of motionVocab.values()) {
    items.push({
      sourceKind: 'motion_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.motionVocab(card),
    });
  }
  log(`motion_vocab: ${motionVocab.size}`);

  // 13. Beats-vocab cards — one *.md per `create_beats` kind under
  // lib/graph/beats/beats-vocab/. Routing phrases + the recipe / patch-shelf /
  // gesture parameter manual for the audio mints, so "give this world music" /
  // "make a pickup sound" surfaces the right kind before composing params.
  // Repo-curated markdown, like sketch_vocab. See lib/graph/beats/beats.plan.md.
  const { getBeatsVocabCatalog } = await import('../../graph/beats/beats-vocab/loader.js');
  const beatsVocab = getBeatsVocabCatalog();
  for (const card of beatsVocab.values()) {
    items.push({
      sourceKind: 'beats_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.beatsVocab(card),
    });
  }
  log(`beats_vocab: ${beatsVocab.size}`);

  // 14. Game-vocab cards — one *.md per store slice KIND plus the typed-events
  // family under lib/graph/game/slice-cards/. Routing phrases + the store-schema
  // manual for `create_game`, so "a tactics game with a persistent army" /
  // "inventory carried between levels" surfaces the right slice before composing
  // the schema. Repo-curated markdown. See lib/graph/game-metacontext.plan.md.
  const { getGameVocabCatalog } = await import('../../graph/game/slice-cards/loader.js');
  const gameVocab = getGameVocabCatalog();
  for (const card of gameVocab.values()) {
    items.push({
      sourceKind: 'game_vocab',
      sourceRef: card.id,
      bodyText: BodyComposition.gameVocab(card),
    });
  }
  log(`game_vocab: ${gameVocab.size}`);

  // 15. Game-mechanic cards — one *.md per level mechanic (+ the fall policy + a guide) under
  // lib/graph/game/mechanic-cards/. Routing phrases + the parameter manual for a level's
  // `game.mechanics`, so "reach the exit" / "collect coins" / "don't die from falling" surfaces
  // the right mechanic before composing a level. Repo-curated markdown. See game-mechanics.plan.md.
  const { getMechanicVocabCatalog } = await import('../../graph/game/mechanic-cards/loader.js');
  const mechanicVocab = getMechanicVocabCatalog();
  for (const card of mechanicVocab.values()) {
    items.push({
      sourceKind: 'game_mechanic',
      sourceRef: card.id,
      bodyText: BodyComposition.gameMechanic(card),
    });
  }
  log(`game_mechanic: ${mechanicVocab.size}`);

  // 16. Game-kit cards — one per game KIT, GENERATED from lib/graph/game/kits.js (store + level
  // template + progression + a worked example), so "make a dungeon crawler" / "a survival arena"
  // surfaces a ready game shape. See game-mechanics.plan.md (M4).
  const { getKitVocabCatalog } = await import('../../graph/game/kit-cards/loader.js');
  const kitVocab = getKitVocabCatalog();
  for (const card of kitVocab.values()) {
    items.push({
      sourceKind: 'game_kit',
      sourceRef: card.id,
      bodyText: BodyComposition.gameKit(card),
    });
  }
  log(`game_kit: ${kitVocab.size}`);

  // 17. Glyph cards — one per FORM on the game-UI-language shelf, GENERATED from
  // lib/graph/game/glyph-forms.js (semantics + symmetry/idle rule + fit anchor + body usage),
  // so "a health pickup" / "a goal flag" surfaces the right form. See game-ui-language.plan.md (U1).
  const { getGlyphVocabCatalog } = await import('../../graph/game/glyph-cards/loader.js');
  const glyphVocab = getGlyphVocabCatalog();
  for (const card of glyphVocab.values()) {
    items.push({
      sourceKind: 'game_glyph',
      sourceRef: card.id,
      bodyText: BodyComposition.gameGlyph(card),
    });
  }
  log(`game_glyph: ${glyphVocab.size}`);

  // 18. SFX cards — one per VERB on the game-UI-language SFX shelf, GENERATED from
  // lib/graph/game/glyph-sfx.js (mechanism + default params + manifest usage), so "a magic
  // shimmer" / "a heal effect" surfaces the right verb. See game-ui-language.plan.md (U4).
  const { getSfxVocabCatalog } = await import('../../graph/game/sfx-cards/loader.js');
  const sfxVocab = getSfxVocabCatalog();
  for (const card of sfxVocab.values()) {
    items.push({
      sourceKind: 'game_sfx',
      sourceRef: card.id,
      bodyText: BodyComposition.gameSfx(card),
    });
  }
  log(`game_sfx: ${sfxVocab.size}`);

  // 18b. HUD cards — the screen-space UI language (hud-widgets.js): readouts / banners /
  // legends in slots + style tokens, hand-written under lib/graph/game/hud-cards/, so "a health
  // bar" / "show TIME! at the end" / "theme the game" surfaces the right card.
  const { getHudVocabCatalog } = await import('../../graph/game/hud-cards/loader.js');
  const hudVocab = getHudVocabCatalog();
  for (const card of hudVocab.values()) {
    items.push({
      sourceKind: 'game_hud',
      sourceRef: card.id,
      bodyText: BodyComposition.gameHud(card),
    });
  }
  log(`game_hud: ${hudVocab.size}`);

  // 18c. Idiom cards — the game-idiom shelf, GENERATED from game-idioms.js (IDIOM_ABOUT + the lowering
  // of each card's own example), so "click to toggle" / "keep score" / "collect coins" surfaces the rule.
  const { getIdiomVocabCatalog } = await import('../../graph/game/idiom-cards/loader.js');
  const idiomVocab = getIdiomVocabCatalog();
  for (const card of idiomVocab.values()) {
    items.push({
      sourceKind: 'game_idiom',
      sourceRef: card.id,
      bodyText: BodyComposition.gameIdiom(card),
    });
  }
  log(`game_idiom: ${idiomVocab.size}`);

  // 19. Routing cards — one *.md per creative-mint routing row retired from
  // forward_context's Create-things section (lib/mcp/routing-cards/). The
  // recognizer quotes are the retrieval signal: "walk to the exit" / "stitch
  // these together" / "a portrait" surface the full routing row (entry tool +
  // forks). See the orientation-diet routing-card move in context.js.
  const { getRoutingCardCatalog } = await import('../../mcp/routing-cards/loader.js');
  const routingCards = getRoutingCardCatalog();
  for (const card of routingCards.values()) {
    items.push({
      sourceKind: 'routing',
      sourceRef: card.id,
      bodyText: BodyComposition.routingCard(card),
    });
  }
  log(`routing: ${routingCards.size}`);

  // Rows whose routing card or catalyst no longer ships (a release deleted the
  // file, or the operator archived a local mint) go: the passes above only
  // upsert, so without this a from-scratch reindex keeps serving them.
  const pruned = pruneRetiredShelfEmbeddings(db, {
    routingIds: new Set(routingCards.keys()),
    catalystIds: new Set(catalog.keys()),
  });
  if (pruned > 0) log(`pruned ${pruned} retired routing/catalyst row(s)`);

  if (items.length === 0) {
    log('nothing to index');
    return { totalSeen: 0, written: 0, skipped: 0, failed: 0 };
  }

  const embedded = await EmbeddingsRepository.embedMany(items);

  let written = 0;
  let textOnly = 0;
  let skipped = 0;
  let failed = 0;
  const txn = db.transaction(() => {
    for (const e of embedded) {
      if (e.vector === null && !e.textOnly) {
        // Hash-skip (the text is already stored, with or without a vector).
        const existing = EmbeddingsRepository.findByRef(e.sourceKind, e.sourceRef);
        if (existing && existing.contentHash === e.hash) {
          skipped += 1;
        } else {
          failed += 1;
        }
        continue;
      }
      const res = EmbeddingsRepository.upsertSync({
        sourceKind: e.sourceKind,
        sourceRef: e.sourceRef,
        bodyText: e.bodyText,
        hash: e.hash,
        vector: e.vector,
        textOnly: !!e.textOnly,
      });
      if (!res.written) skipped += 1;
      else if (res.textOnly) textOnly += 1;
      else written += 1;
    }
  });
  txn();
  log(`written=${written} textOnly=${textOnly} skipped=${skipped} failed=${failed}`);
  return { totalSeen: items.length, written, textOnly, skipped, failed };
}

export const _internals = {
  sha256,
  vectorToBuffer,
  bufferToVector,
  cosine,
  snippetOf,
  SNIPPET_MAX_CHARS,
};
