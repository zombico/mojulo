import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { machine } from '../../control/lib/machine/command.mjs';
import { routes, scenarios } from '../../control/lib/machine/model.mjs';

test('signals connect within each walkthrough', () => {
  const {traces} = machine();
  for (const [trace,count] of Object.entries(traces)) {
    let prior;
    for(let n=1;n<=count;n++){
      const step=machine(['trace',trace,String(n)]);
      assert.ok(step.explanation);
      if(prior)assert.equal(prior,step.from);
      assert.equal(machine(['signal',String(step.signal)]).to,step.to);
      prior=step.to;
    }
  }
  assert.equal(Object.keys(traces).length,scenarios.length-1);
  assert.equal(routes.length,22);
});
test('scope and inventory remain distinct', () => {
  assert.equal(machine(['ring']).records,33863);
  assert.equal(machine(['file','control/lib/world/contracts.js']).records,null);
  assert.ok(machine(['links','earth']).recorded.outgoing>0);
  assert.equal(machine(['case','5']).component,'prime');
  assert.equal(machine(['trace','quay','3']).to,'governance');
});
test('invalid selections fail before export', () => {
  for(const args of [['trace','wake','0'],['signal','99'],['trace','x'],['file','-1'],
    ['pcb','bogus'],['ring','-1'],['atlas','all','extra'],['--out','out.js']])
    assert.throws(()=>machine(args));
});
test('CLI exports into caller directory without overwriting by default', t => {
  const cwd=mkdtempSync(join(tmpdir(),'mojulo-machine-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const script=fileURLToPath(new URL('../../control/scripts/mcp-stdio.mjs',import.meta.url));
  const args=['pcb','governance','--out','board.html'];
  const output=JSON.parse(execFileSync(process.execPath,[script,'machine',...args],{cwd,encoding:'utf8'}));
  assert.equal(output.out,join(cwd,'board.html'));
  const html=readFileSync(output.out,'utf8');
  assert.ok(html.includes('"initial":["pcb","governance"]'));
  assert.ok(!/\/\*(payload|inventory|model|traces)\*\//.test(html));
  assert.throws(()=>machine(['--out',output.out]),{code:'EEXIST'});
});
