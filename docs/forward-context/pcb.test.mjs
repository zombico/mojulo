import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPCB, readPCB } from './pcb.mjs';

const tiny = {
  rev:'a'.repeat(40),files:['a/one.js','b/one.js','hub.js','z.test.js','card.md'],
  edges:[[0,2,'dynamic',3],[2,0,'import',4],[1,2,'re-export',2],[3,0,'import',1],
    [0,1,'mentions',10],[1,0,'reads',2],[4,0,'entry',7]],
  declarations:[['start','a/one.js',4]],cards:[[4,'rain','Wet weather','start']],runs:[],gaps:[],modules:4
};
const query = openPCB(readPCB(JSON.stringify(tiny)));
test('HTML is parsed as data and corrupt links fail',()=>{
  const raw = JSON.stringify(tiny);
  assert.deepEqual(readPCB('throw Error();\nconst data = '+raw+';\n'), tiny);
  assert.throws(()=>readPCB(JSON.stringify({...tiny,edges:[[3,999,'import',1]]})));
});
test('cycles terminate, text reads and test origins stay outside the route',()=>{
  assert.equal(query({op:'trace',id:'card:rain',to:'hub.js'}).total,2);
  for (const id of [3,0]) assert.throws(()=>query({op:'trace',id,to:1}),/No path/);
  assert.equal(query({op:'out',id:3}).total,0);
  assert.throws(()=>query({op:'inspect',id:'one.js'}),/Ambiguous/);
});
test('small budgets never split a row or silently truncate it',()=>{
  const request = {op:'trace',id:4,to:2};
  const short = query({...request,budget:128});
  assert.ok(short.requiredBytes>128);
  const first = query({...request,budget:short.requiredBytes});
  assert.equal(first.next,1);
  assert.deepEqual([...first.rows,...query({...request,offset:first.next}).rows],query(request).rows);
});
test('common dependencies can be scoped to a path prefix',()=>{
  assert.deepEqual(query({op:'meet',id:'tool:start',to:1,focus:'hub'}).rows,[[2,'hub.js',1,1]]);
});

if (process.env.PCB) {
  const board=readPCB(readFileSync(process.env.PCB,'utf8'));
  const q=openPCB(board);
  test('reference board addresses round trip and fit the budget',()=>{
    assert.equal(board.rev,'3b688c9ed04730010c71e4558fd048bda4c17d35');
    for (const [i,key] of board.cards) assert.equal(q({op:"inspect",id:"card:"+key}).file[0],i);
    for (const [key,path] of board.declarations) assert.equal(q({op:"inspect",id:"tool:"+key}).file[1],path);
    for (const [i,path] of board.files.entries()) {
      const card=q({op:'inspect',id:path});
      assert.equal(card.file[0],i);
      assert.ok(Buffer.byteLength(JSON.stringify(card))<=1600);
    }
  });
  test('recover the two different routes and distinguish observations',()=>{
    const id='card:weather',to='card:geocube';
    assert.equal(q({op:'locate',text:'why is there rain in my world'}).rows[0][1].endsWith('/weather.md'),true);
    const [[target,path,a,b]]=q({op:'meet',id,to,focus:'control/lib/graph/worlds/'}).rows;
    assert.equal(path,'control/lib/graph/worlds/world-scene.js');
    assert.deepEqual([a,b],[2,3]);
    for (const [from,hops] of [[id,a],[to,b]]) assert.equal(q({op:'trace',id:from,to:target}).total,hops);
    assert.equal(q({op:'recall',id:target}).total,0);
    assert.equal(q({op:'recall',id:'water-contact.js'}).total,2);
  });
  test('page through the full resolver neighborhood',()=>{
    const id='world-scene.js', rows=[];
    let offset=0;
    do {
      const page=q({op:'out',id,offset,budget:512});
      assert.ok(Buffer.byteLength(JSON.stringify(page))<=512);
      assert.ok(page.next===null || page.next>offset);
      rows.push(...page.rows);
      offset=page.next;
    } while (offset!==null);
    assert.equal(rows.length,292);
    assert.equal(new Set(rows.map(r=>r[0])).size,229);
    assert.deepEqual(rows, q({op:'out',id,budget:100000}).rows);
  });
}
