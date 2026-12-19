import {openPCB} from './pcb.mjs';
import {reader} from './drivers.mjs';
import {prompts,meter} from './trials.mjs';
import {extra} from './requests.mjs';

const stop=new Set('a an the it i to of from by as is in my for at this me on with and into about do that'.split(' '));
const terms=s=>(s.toLowerCase().match(/[a-z0-9]+/g)??[]).filter(w=>!stop.has(w))
  .map(w=>w.length>4?w.replace(/s$/,''):w);

// Rank entry documents, keeping executable names out of the search text.
function index(cards, titles) {
  const df=new Map();
  const docs=cards.map(([id,key,title])=>{
    const bag=new Set(terms(key+' '+(titles?title:'')));
    for(const w of bag) df.set(w,1+(df.get(w)??0));
    return {id,bag};
  });
  return text=>{
    const words=new Set(terms(text));
    const hits=[];
    for (const {id,bag} of docs) {
      const common=[...words].filter(w=>bag.has(w));
      if (!common.length) continue;
      const score=common.reduce((s,w)=>s+Math.log(1+docs.length/df.get(w)),0)/Math.sqrt(2+bag.size);
      hits.push({id,score});
    }
    return hits.sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,3).map(h=>h.id);
  };
}

export function rankings(board,log) {
  const pcb=openPCB(board), cards=board.cards.filter(c=>c[3]);
  const result=[];
  for (const [set,items] of [['previous',prompts],['additional',extra]]) {
    for (const method of ['original','keys','titles']) {
      const rank=index(cards,method==='titles');
      const totals={set,method,n:0,correct:0,top3:0,abstain:0,bytes:0};
      for (const [key,brief] of Object.entries(items)) {
        const reference=cards.find(c=>c[1]===key)[3];
        const {ask,record}=meter((q,budget)=>{
          if (q.op==='locate' && method!=='original') {
            return {rows:rank(q.text).map(i=>[i,board.files[i]]),next:null};
          }
          return pcb({...q,budget});
        },6,3600,1200);
        const pick=reader(brief,ask);
        const ids=method==='original'?pcb({op:'locate',text:brief,budget:1200}).rows
          .filter(([,path])=>path.includes('/routing-cards/')).slice(0,3).map(r=>r[0]):rank(brief);
        const choices=ids.map(i=>cards.find(c=>c[0]===i)?.[3]);
        totals.n++;
        totals.correct+=Number(pick?.tool===reference);
        totals.top3+=Number(choices.includes(reference));
        totals.abstain+=Number(!pick);
        totals.bytes+=record.spent;
        log.push({set,method,key,brief,reference,pick,choices,record});
      }
      result.push(totals);
    }
  }
  return result;
}
