// Run from a checkout with gh authenticated. No writes or workflow triggers.
// node control/scripts/audit-stacked-merges.mjs 1216-consolidated 100
// The limit covers recently merged PRs. A parent outside that window is not examined.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export async function audit(rows, target, contains) {
  const gaps = [];
  for (const child of rows) {
    if (child.baseRefName === target) continue;
    const parents = rows.filter(p => p.baseRefName === target &&
      p.headRefName === child.baseRefName && !p.isCrossRepository &&
      p.mergedAt <= child.mergedAt);
    if (!parents.length) continue;
    const parent = parents.sort((a,b) => b.mergedAt.localeCompare(a.mergedAt))[0];
    const sha = child.mergeCommit?.oid;
    if (!sha) throw Error('Missing merge commit for #' + child.number);
    if (!(await contains(sha))) gaps.push({ child: child.number, parent: parent.number,
      branch: child.baseRefName, sha });
  }
  return gaps;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , target, limit = '100'] = process.argv;
  if (!target || !/^[1-9]\d*$/.test(limit)) throw Error('Usage: audit-stacked-merges.mjs <target> [limit]');
  const gh = (...args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf8' }));
  const rows = gh('pr','list','--state','merged','--limit',limit,'--search','sort:updated-desc',
    '--json','number,baseRefName,headRefName,isCrossRepository,mergedAt,mergeCommit');
  const gaps = await audit(rows, target, sha => {
    const r = gh('api','repos/{owner}/{repo}/compare/' + sha + '...' + encodeURIComponent(target) + '?per_page=1');
    return r.status === 'identical' || r.status === 'ahead';
  });
  console.log('Checked', rows.length, 'merged PRs against', target);
  for (const g of gaps) console.log('#' + g.child, 'landed on', g.branch,
    'after or alongside #' + g.parent, 'and its merge commit is absent. Check for squash or cherry-pick before recovery.', g.sha);
  if (gaps.length) process.exitCode = 1;
}
