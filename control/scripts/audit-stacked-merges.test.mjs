import test from 'node:test';
import assert from 'node:assert/strict';
import { audit } from './audit-stacked-merges.mjs';

const row = (number,baseRefName,headRefName,mergedAt) => ({
  number, baseRefName, headRefName, mergedAt, mergeCommit: { oid: String(number) }
});
const parent = row(1,'release','feature','10:00:00');
const child = row(2,'feature','child','10:00:13');
test('flags a late child regardless of list order', async () => {
  for (const rows of [[parent,child],[child,parent]]) {
    assert.deepEqual(await audit(rows,'release',() => false),
      [{ child: 2, parent: 1, branch: 'feature', sha: '2' }]);
  }
});
test('a later recovery clears the finding', async () => {
  assert.deepEqual(await audit([parent,child],'release',sha => sha === '2'),[]);
});
test('ignores timely child merges and unrelated forks', async () => {
  const early = {...child,mergedAt:'09:59:59'};
  for (const rows of [[early,parent],[child,{...parent,isCrossRepository:true}]])
    assert.deepEqual(await audit(rows,'release',() => assert.fail()),[]);
});
