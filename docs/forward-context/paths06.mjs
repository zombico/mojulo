import assert from 'node:assert/strict';

export function routing({edges,files}) {
  return edges.filter(([a,,kind])=>['import','dynamic','re-export','entry'].includes(kind)
    && !/\.test\.[cm]?jsx?$/.test(files[a]));
}

function adjacency(n,edges,reverse=false) {
  const lists=Array.from({length:n},()=>[]);
  edges.forEach(([a,b],id)=>lists[reverse?b:a].push([reverse?a:b,id]));
  return lists;
}

export function bfs(graph,start) {
  const dist=new Int32Array(graph.length).fill(-1), via=new Int32Array(graph.length).fill(-1);
  dist[start]=0;
  const order=[start];
  for(const a of order) for(const [b,id] of graph[a]) if(dist[b]<0) {
    dist[b]=dist[a]+1;
    via[b]=id;
    order.push(b);
  }
  return {dist,via,order};
}

// Iterative Kosaraju. Component IDs increase along condensation edges.
function components(out,back) {
  const seen=new Uint8Array(out.length), finish=[];
  for(const start of out.keys()) {
    if(seen[start]) continue;
    const stack=[[start,0]];
    seen[start]=1;
    while(stack.length) {
      const top=stack.at(-1), a=top[0];
      if(top[1]===out[a].length) {finish.push(a);stack.pop();continue;}
      const b=out[a][top[1]++][0];
      if(!seen[b]) {seen[b]=1;stack.push([b,0]);}
    }
  }
  const group=new Int32Array(out.length).fill(-1), members=[];
  for(const a of finish.reverse()) {
    if(group[a]>=0) continue;
    const id=members.length, list=[a];
    members.push(list);
    group[a]=id;
    for(const b of list) for(const [c] of back[b]) if(group[c]<0) {
      group[c]=id;
      list.push(c);
    }
  }
  return {group,members};
}

// Within a cycle keep a path to and from a representative. Between components
// keep one real edge per cover relation in the reachability partial order.
export function skeleton(n,edges) {
  const out=adjacency(n,edges), back=adjacency(n,edges,true);
  const {group,members}=components(out,back);
  const keep=new Set(), dag=members.map(()=>new Map());
  edges.forEach(([a,b],id)=>{
    const u=group[a],v=group[b];
    if(u!==v && !dag[u].has(v)) dag[u].set(v,id);
  });
  const downstream=members.map(()=>0n);
  let covers=0;
  for(let i=members.length-1;i>=0;i--) {
    if(members[i].length>1) for(const graph of [out,back]) {
      const tree=new Set([members[i][0]]);
      for(const a of tree) for(const [b,id] of graph[a]) if(group[b]===i && !tree.has(b)) {
        tree.add(b); keep.add(id);
      }
    }
    for(const [j,id] of [...dag[i]].sort(([a],[b])=>a-b)) {
      assert.ok(i<j);
      const bit=1n<<BigInt(j);
      if(downstream[i]&bit) continue;
      keep.add(id); covers++;
      downstream[i]|=bit|downstream[j];
    }
  }
  return {keep,components:members.length,largest:Math.max(...members.map(a=>a.length)),
    cyclicGroups:members.filter(a=>a.length>1).length,covers};
}

export function analyze(board) {
  const edges=routing(board), n=board.files.length;
  const starts=board.cards.filter(c=>c[3]).map(c=>c[0]);
  const out=adjacency(n,edges);
  const {keep,...scc}=skeleton(n,edges);
  const reference=starts.map(i=>bfs(out,i));
  const tree=new Set(), shortest=new Set();
  for(const {dist,via,order} of reference) for(const a of order) {
    if(via[a]>=0) tree.add(via[a]);
    for(const [b,id] of out[a]) if(dist[b]===dist[a]+1) shortest.add(id);
  }
  const index={reach:keep,canonical:tree,shortest};
  const report={files:n,entryCards:starts.length,routingEdges:edges.length,scc,views:{}};
  for(const [name,ids] of Object.entries(index)) {
    const view=out.map(list=>list.filter(([,i])=>ids.has(i)));
    const v={edges:ids.size,reachable:0,unreachable:0,changedDistance:0,changedWitness:0,
      shortestEdgesMissing:[...shortest].filter(i=>!ids.has(i)).length,maxExtraHops:0};
    for(const [k,start] of starts.entries()) {
      const base=reference[k], test=bfs(view,start), differs=new Uint8Array(n);
      assert.deepEqual([...base.order].sort((a,b)=>a-b),test.order.sort((a,b)=>a-b));
      v.reachable+=base.order.length-1;
      v.unreachable+=n-base.order.length;
      for(const b of base.order.slice(1)) {
        const extra=test.dist[b]-base.dist[b];
        v.changedDistance+=Number(extra!==0);
        v.maxExtraHops=Math.max(v.maxExtraHops,extra);
        differs[b]=Number(base.via[b]!==test.via[b] || differs[edges[base.via[b]][0]]);
        v.changedWitness+=differs[b];
      }
    }
    if(name==='reach') {
      let pairs=0;
      // A subgraph cannot invent reachability. Equal counts per source suffice.
      for(let i=0;i<n;i++) {
        if(!out[i].length) continue;
        const count=bfs(out,i).order.length;
        assert.equal(count,bfs(view,i).order.length);
        pairs+=count-1;
      }
      v.allNonSelfPairs=pairs;
    } else assert.equal(v.changedWitness,0);
    report.views[name]=v;
  }
  return {report,edges,index};
}

// Keep original edge order so parallel links, kinds, lines and BFS tie breaks survive.
export function pack(board,analysis,view='canonical') {
  const {edges,index}=analysis;
  if(!Object.hasOwn(index,view)) throw Error('Unknown view');
  return {rev:board.rev,view,files:board.files,entries:board.cards.filter(c=>c[3]).map(([id,key])=>[key,id]),
    edges:edges.filter((_,i)=>index[view].has(i))};
}

export function router({files,entries:keys,edges,view}) {
  const entries=new Set(keys.map(([,id])=>id));
  const adj=adjacency(files.length,edges);
  return (from,to)=>{
    for(const id of [from,to]) if(!Number.isInteger(id)||!adj[id]) throw Error('Unknown node');
    if(view!=='reach'&&!entries.has(from)) throw Error('Use full board for non-entry sources');
    const {via,dist}=bfs(adj,from);
    if(dist[to]<0) return null;
    const route=[];
    for(let j=to;j!==from;) {
      const edge=edges[via[j]];
      route.push(edge); j=edge[0];
    }
    return route.reverse();
  };
}
