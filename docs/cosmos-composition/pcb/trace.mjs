// Usage: node trace.mjs observed.json <path suffix | tool name> [destination]
import fs from 'node:fs';
const [source, from, to] = process.argv.slice(2);
if (!source || !from) throw Error('Expected graph file, starting file or tool name, and optional destination');
const { rev, files, edges, declarations, runs = [], gaps } = JSON.parse(fs.readFileSync(source));
function find(q) {
  const names = declarations.filter(([n]) => n === q).map(([, p]) => p);
  const paths = files.includes(q) ? [q] : names.length ? names : files.filter((p) => p.endsWith('/' + q));
  if (paths.length !== 1)
    throw Error('Use an exact path for ' + q + ' (' + paths.length + ' matches) ' + paths.slice(0, 12).join(', '));
  return files.indexOf(paths[0]);
}
const start = find(from),
  target = to ? find(to) : null;
const evidence = ([i, j, kind, line, label]) => ({
  from: files[i],
  to: files[j],
  kind,
  label,
  evidence: (kind === 'reads' ? 'control/scripts/test-changed.mjs' : files[i]) + '#L' + line,
});
const print = (x) => console.log(JSON.stringify({ rev, ...x }, null, 2));
if (target === null) {
  print({
    file: files[start],
    observations: runs.filter((r) => start in r.observed).map((r) => [r.name, r.observed[start]]),
    gaps: gaps.filter((x) => x[0] === files[start]),
    incident: edges.filter(([i, j]) => i === start || j === start).map(evidence),
  });
} else {
  // File reachability only. Never jump between modules merely because they were loaded together.
  const next = Map.groupBy(
    edges.filter((e) => e[2] !== 'mentions'),
    (e) => e[0],
  );
  const prev = new Map([[start, null]]),
    queue = [start];
  for (const i of queue) {
    if (i === target) break;
    for (const e of next.get(i) || [])
      if (!prev.has(e[1])) {
        prev.set(e[1], e);
        queue.push(e[1]);
      }
  }
  const path = [];
  if (prev.has(target))
    for (let i = target; i !== start;) {
      const e = prev.get(i);
      path.unshift(evidence(e));
      i = e[0];
    }
  print({ from: files[start], to: files[target], reachable: prev.has(target), path });
}
