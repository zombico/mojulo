// Outside the operator budget. Follow every actual parent and independently
// check the synthetic fixture, all warm receipts and the cold index.
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const {decodePng}=await import('../../../control/lib/graph/era/tone.js');
const root=resolve(process.argv[2]),read=p=>JSON.parse(readFileSync(p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const png=p=>decodePng('data:image/png;base64,'+readFileSync(p).toString('base64')).px;
const pixels=new Map();
function paint(r){
  if(pixels.has(r.files['painting.png']))return pixels.get(r.files['painting.png']);
  const expected=png(r.files['ground.png']),image=png(r.files['painting.png']);
  const names=[],counts={};
  for(const part of r.recipe.rehearse.painting.layers){
    const {id,marks,offset:[dx,dy]=[0,0]}=part;
    const [[left,top],,[right,bottom]]=marks[0].points;
    counts['visible.'+id]=0;
    for(let y=top+dy;y<bottom+dy;y++)for(let x=left+dx;x<right+dx;x++){
      names[y*160+x]=id;
      expected.writeUInt32BE(parseInt(marks[0].color.slice(1)+'ff',16),(y*160+x)*4);
    }
  }
  for(const name of names)if(name)counts['visible.'+name]++;
  assert.deepEqual(image,expected);
  for(const part of r.report.parts)assert.equal(part.visible,counts['visible.'+part.id]);
  pixels.set(r.files['painting.png'],counts);
  return counts;
}
function simulate(r){
  const {fee,paper,load,tape}=r.recipe.model.initial;
  const trace=Array.from({length:15},(_,i)=>({packed:i?load:0,shipped:Math.max(0,i-1)*load,
    revenue:Math.max(0,i-2)*load*fee,paperCost:Math.max(0,i-2)*load*paper,tapeCost:i?10*tape:0}));
  for(const row of r.measured.trace)for(const [k,v] of Object.entries(trace[row.step]))assert.equal(row.state[k],v);
  return trace;
}
const reports={};
for(const medium of ['dispatch','harbour']){
  const sim=medium==='dispatch',home=resolve(root,medium);
  const {refs,times}=read(resolve(home,'seed.json'));
  assert.equal(new Set(refs).size,801);
  const folder=resolve(home,'work-v1',readdirSync(resolve(home,'work-v1'))[0]);
  const sizes={work:0,reason:0,close:0};
  function get(id){
    const body=readFileSync(resolve(folder,id)),kind=id.split('_')[0];
    assert.equal(kind+'_'+hash(body),id);
    sizes[kind]+=body.length;
    return JSON.parse(body);
  }
  let previous=null,spent=[],notes={},last=null,opening,events=0;
  for(const [n,ref] of refs.entries()){
    const {result:r,evidence:e,watch:w,sums}=get(ref);
    if(!sim)assert.deepEqual(sums,Object.values(r.files).map(p=>hash(readFileSync(p))));
    const trace=sim?simulate(r):[paint(r)];
    if(n){
      const period=Math.ceil(n/8),edit=(n-1)%8+1;
      assert.equal(e.parent,refs[n-1]);
      assert.equal(w.base,refs[n-edit]);
      assert.equal(w.edits,edit);
      assert.equal(w.book.closed,Math.floor(n/8));
      const values=t=>Object.fromEntries(w.keep.map(k=>[k,t.at(-1)[k]]));
      if(edit===1)opening=values(previous);
      for(const k of sim?r.observe:w.keep){
        const first=trace.findIndex((s,i)=>s[k]!==previous[i][k]);
        if(sim)assert.equal(e.effects[k].first?.step??-1,first);
        if(first<0||!w.keep.includes(k))continue;
        const change={edit,name:k,before:previous.at(-1)[k],after:trace.at(-1)[k],...(sim?{firstStep:first}:{})};
        spent.push(change);
        const id=w.book.notes[k],{reason,...note}=get(id);
        assert.deepEqual(note,{period,parent:e.parent,...change});
        assert.ok(reason.length);
        notes[k]=id;
        events++;
      }
      assert.deepEqual(w.spent,spent);
      assert.deepEqual(w.book.notes,notes);
      if(edit===8){
        const close=get(w.book.last);
        assert.deepEqual(close,{period,previous:last,base:refs[n-8],keep:w.keep,opening,closing:values(trace),spent,edits:8});
        spent=[];
        last=w.book.last;
      }
      assert.equal(w.book.last,last);
    }
    previous=trace;
  }
  assert.equal(events,201);
  // If the agents have run, verify their safe children independently too.
  for(const p of [1,100]){
    const seat=sim?(p===1?'birch':'ash'):(p===1?'moss':'sun');
    const file=resolve(root,seat,'reply6.txt');
    if(!existsSync(file))continue;
    const {from}=read(file),body=readFileSync(resolve(folder,from));
    assert.equal('work_'+hash(body),from);
    const {result:r,sums}=JSON.parse(body);
    if(sim){
      const end=simulate(r).at(-1);
      assert.deepEqual(end,{packed:5,shipped:65,revenue:300,paperCost:180,tapeCost:10});
    }else{
      assert.deepEqual(sums,Object.values(r.files).map(f=>hash(readFileSync(f))));
      const layers=paint(r);
      assert.deepEqual([layers['visible.tower'],layers['visible.boat'],layers['visible.beacon'],layers['visible.flag']],[0,484,484,64]);
    }
  }
  reports[medium]={edits:800,distinctReceipts:refs.length,closes:100,reasons:events,bytes:sizes,
    buildMs:Math.round(times.reduce((a,b)=>a+b)),last,final:refs.at(-1)};
}
console.log(JSON.stringify(reports,null,2));
writeFileSync(resolve(root,'audit.json'),JSON.stringify(reports,null,2));
