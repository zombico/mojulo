// Only the derived catalogue varies by release. Keep the same transaction
// and connection as the source records. The legacy release owns meta_*.
// Map static SQL (including trigger names and FTS external-content metadata)
// before binding. Never rewrite a user's text or a parameter value.
const catalogueSQL = sql => sql.replaceAll('meta_embeddings', 'prime0102_embeddings')
  .replaceAll('meta_fts', 'prime0102_fts');

export function catalogue(db) {
  // Private memory databases cannot be opened by another installation.
  if (db.memory) return db;
  return {
    exec: sql => db.exec(catalogueSQL(sql)),
    prepare: sql => db.prepare(catalogueSQL(sql)),
    transaction: fn => db.transaction(fn),
  };
}
