// Study 02. Data only, including when the source is an exported HTML viewer.
const imports = new Set(['import','dynamic','re-export']);
const test = /\.test\.[cm]?jsx?$/;
const size = value => new TextEncoder().encode(JSON.stringify(value)).length;
const words = s => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

export function readPCB(text) {
  const raw = text.trimStart();
  const json = raw.startsWith('{') ? raw : raw.match(/^\s*const data = (\{.*\});\s*$/m)?.[1];
  if (!json) throw Error('Expected PCB JSON or the original PCB HTML export');
  const data = JSON.parse(json);
  const {rev, files, edges, cards, declarations, runs, gaps} = data;
  const valid = i => Number.isInteger(i) && i >= 0 && i < files.length;
  if (!/^[a-f0-9]{40}$/.test(rev) || ![files,edges,cards,declarations,runs,gaps].every(Array.isArray)
    || !files.every(f => typeof f === 'string') || new Set(files).size !== files.length
    || !edges.every(([a,b]) => valid(a) && valid(b)) || !cards.every(([i]) => valid(i)))
    throw Error('Invalid PCB snapshot or file reference');
  return data;
}

export function openPCB({rev,files,edges,modules,cards,declarations,runs,gaps}) {
  const ids = new Map(files.map((f,i) => [f,i]));
  const nodes = files.map((path,id) => ({id,path,names:[],out:[],in:[]}));
  for (const [i,key,title,tool] of cards) {
    nodes[i].names.push('card:'+key);
    nodes[i].card = {title, tool};
  }
  for (const [name,path] of declarations) {
    if (ids.has(path)) nodes[ids.get(path)].names.push('tool:'+name);
  }
  for (const [a,b,kind,line] of edges) {
    if (kind !== 'entry' && !imports.has(kind)) continue;
    if (test.test(files[a])) continue;
    nodes[a].out.push([b,kind,line]);
    nodes[b].in.push([a,kind,line]);
  }
  const frequency = new Map();
  for (const n of nodes) {
    n.tokens = new Set(words([n.path,...n.names,n.card?.title].join(' ')));
    for (const term of n.tokens) frequency.set(term,(frequency.get(term) ?? 0)+1);
  }
  const label = i => [i,files[i]];
  function resolve(key) {
    const s = String(key);
    if (ids.has(s)) return ids.get(s);
    if (/^(0|[1-9]\d*)$/.test(s) && nodes[Number(s)]) return Number(s);
    const matches = nodes.filter(n => n.names.includes(s) || n.path.endsWith('/'+s));
    if (matches.length !== 1) throw Error(matches.length ? 'Ambiguous address. Use locate.' : 'Unknown address. Use locate.');
    return matches[0].id;
  }
  function locate(text) {
    const stop = new Set(words('who how why where when what do did does a an the there is was are were in on to my for of and can I'));
    const all = [...new Set(words(text))];
    const content = all.filter(t=>!stop.has(t));
    const terms = content.length ? content : all;
    if (!terms.length) throw Error('Supply search terms');
    const hits = [];
    for (const n of nodes) {
      const matched = terms.filter(t => n.tokens.has(t));
      if (!matched.length) continue;
      const exact = n.path === text || n.names.includes(text) || n.path.endsWith('/'+text);
      const score = matched.reduce((s,t)=>s+Math.log(1+files.length/frequency.get(t)),0) + (exact ? 10000 : 0) + (n.card ? 3 : 0) - (test.test(n.path) ? 1 : 0);
      hits.push({score,row:[...label(n.id),matched]});
    }
    return hits.sort((a,b) => b.score-a.score).map(h => h.row);
  }
  function walk(start,end) {
    const queue = [start], prev = new Map([[start,null]]);
    for (const i of queue) {
      if (i === end) break;
      for (const [j,kind,line] of nodes[i].out) {
        if (prev.has(j)) continue;
        prev.set(j,[i,kind,line]);
        queue.push(j);
      }
    }
    return prev;
  }
  function route(start,end) {
    const prev = walk(start,end);
    if (!prev.has(end)) throw Error('No path in the selected static links');
    const path = [];
    for (let j=end; j!==start;) {
      const [i,kind,line] = prev.get(j);
      path.push([files[i],line,kind,files[j]]);
      j=i;
    }
    return path.reverse();
  }
  return function query({op='orient',id,to,text='',focus='',offset=0,budget=1600}={}) {
    if (!Number.isSafeInteger(budget) || budget<128) throw Error('Minimum budget is 128 bytes');
    if (!Number.isSafeInteger(offset) || offset<0) throw Error('Invalid offset');
    const result = {rev,op};
    let rows;
    if (op==='orient') Object.assign(result,{
      files:files.length,modules,links:edges.length,selected:nodes.reduce((s,n)=>s+n.out.length,0),
      gaps:gaps.length,cards:cards.length,tools:declarations.length,runs:runs.map(r=>r.name),
      calls:['locate text','inspect id','out id','in id','trace id to','meet id to [path prefix]','recall id'],
      address:'file ID in this revision, path, unique suffix, card:name or tool:name',
      scope:'Card entries and imports excluding test origins. Static paths do not prove execution. Pass next as offset.'
    });
    else if (op==='locate') rows=locate(text);
    else {
      const i = resolve(id), n=nodes[i];
      result.file=label(i);
      if (op==='inspect') {
        Object.assign(result,{card:n.card,incoming:n.in.length,outgoing:n.out.length,
          targets:new Set(n.out.map(e=>e[0])).size,gaps:gaps.filter(g=>g[0]===n.path).length});
        rows=n.names;
      } else if (op==='out' || op==='in') {
        result.columns=['neighbor','path','kind','line in origin'];
        rows=n[op].map(([j,kind,line])=>[...label(j),kind,line]);
      } else if (op==='meet') {
        const other = resolve(to);
        const a = walk(i), b = walk(other);
        result.columns = ['file','path','hops left','hops right'];
        result.focus = focus;
        result.scope = 'Shared static dependencies by minimum combined distance';
        const hops = (prev,j) => {
          let distance = 0;
          while (prev.get(j)) { j = prev.get(j)[0]; distance++; }
          return distance;
        };
        rows = [...a.keys()].filter(j=>b.has(j) && files[j].startsWith(focus)).map(j=>[...label(j),hops(a,j),hops(b,j)])
          .sort((x,y)=>x[2]+x[3]-y[2]-y[3] || x[0]-y[0]);
      } else if (op==='trace') {
        result.scope='Static route only';
        result.columns=['origin','line','kind','target'];
        rows=route(i,resolve(to));
      } else if (op==='recall') {
        result.scope='Recorded module observations only. Absence is inconclusive.';
        rows=runs.filter(r=>Object.hasOwn(r.observed,i)).map(r=>[r.name,r.observed[i].length]);
      } else throw Error('Unknown PCB operation');
    }
    const limit = bytes => ({error:'Increase budget',requiredBytes:bytes});
    if (!rows) return size(result)<=budget ? result : limit(size(result));
    if (offset>rows.length) throw Error('Offset outside results');
    Object.assign(result,{total:rows.length,offset,rows:[],next:null});
    for (let i=offset;i<rows.length;i++) {
      result.rows.push(rows[i]);
      result.next=i+1<rows.length ? i+1 : null;
      const bytes=size(result);
      if (bytes>budget) {
        if (i===offset) return limit(bytes);
        result.rows.pop();
        result.next=i;
        break;
      }
    }
    return size(result)<=budget ? result : limit(size(result));
  };
}
