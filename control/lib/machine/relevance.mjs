// A local, derived directory of open branches. Never search history, images,
// operator notes or closed periods for keywords. Only owners can reopen work.
import Database from 'better-sqlite3';
import {closeSync,constants,fstatSync,lstatSync,openSync,readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {choice,recognitionView,behavior,behaviorTerms,behaviorQuery} from './recognition.mjs';
import {only} from './difference.mjs';

const receipt=/^work_[a-f0-9]{64}$/;
const words=s=>[...new Set(s.normalize('NFKC').replace(/([\p{Ll}\d])(\p{Lu})/gu,'$1 $2')
  .toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])];

export function workTitle(w){
  if(!Object.hasOwn(w,'title'))return;
  if(typeof w.title!=='string'||w.title.length>96||/[\u0000-\u001f\u007f]/.test(w.title)||!words(w.title).length)
    throw Error('Use a short project title (1–96 characters).');
  return w.title.trim();
}

function describe({result,evidence,title}){
  const {recipe,observe,report}=result;
  const owner=result.owner??'design_game';
  const kind=observe?'simulation':recipe.journey?'journey':'painting';
  const fields=observe?Object.keys(recipe.model.initial):recipe.journey?
    Object.keys(result.state):report.parts.map(p=>p.id);
  const last=evidence?.changed??(evidence?.layer?{layer:evidence.layer,at:evidence.after}:
    evidence?.seasons?{season:recipe.journey.season}:evidence?{tick:result.state?.tick}:undefined);
  // Display limits do not restrict the vocabulary used for matching.
  const card={kind,title,fields:fields.slice(0,10).filter(s=>JSON.stringify(s).length<=96),
    last:last&&JSON.stringify(last).length<=240?last:undefined};
  const terms=words([kind,observe?'model':'',title,...fields].join(' '));
  const counts=behavior(result);
  return {owner,card,counts,terms:[...terms,...behaviorTerms(counts)]};
}

function writer(db){
  const edge=db.prepare('INSERT OR IGNORE INTO revisions(ref,parent) VALUES (?,?)');
  const child=db.prepare('SELECT 1 FROM revisions WHERE parent=? LIMIT 1');
  const retire=db.prepare('DELETE FROM tips WHERE ref=?');
  const tip=db.prepare('INSERT INTO tips VALUES (?,?,?)');
  const index=db.prepare('INSERT INTO terms VALUES (?,?)');
  return (ref,data)=>{
    const parent=data.evidence?.parent??null;
    if(!edge.run(ref,parent).changes)return; // A replay must not revive an ancestor.
    if(parent)retire.run(parent);
    if(child.get(ref))return; // unordered import
    const {owner,card,terms}=describe(data);
    tip.run(ref,owner,JSON.stringify(card));
    for(const term of terms)index.run(term,ref);
  };
}

function readReceipt(dir,ref){
  if(!receipt.test(ref))throw Error('Invalid work reference.');
  const fd=openSync(join(dir,ref),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const st=fstatSync(fd);
    if(!st.isFile()||st.size>16*1024*1024)throw Error('Invalid work record.');
    const body=readFileSync(fd);
    if(ref!=='work_'+createHash('sha256').update(body).digest('hex'))throw Error('Changed work record.');
    return JSON.parse(body);
  }finally{closeSync(fd)}
}

// Upgrade an 08 directory from the live receipts only. A new directory still
// needs all parent edges. Neither path reads reasons, closes or assets.
function bootstrap(db,dir){
  const version=()=>db.pragma('user_version',{simple:true});
  if(version()===2)return;
  db.transaction(()=>{
    const v=version();
    if(v===2)return;
    if(v===1){
      const index=db.prepare('INSERT INTO terms VALUES (?,?)');
      for(const {ref} of db.prepare('SELECT ref FROM tips').all()){
        const counts=behavior(readReceipt(dir,ref).result);
        for(const term of behaviorTerms(counts))index.run(term,ref);
      }
    }else if(v===0){
      db.exec(`CREATE TABLE revisions(ref TEXT PRIMARY KEY,parent TEXT) WITHOUT ROWID;
        CREATE INDEX ancestry ON revisions(parent);
        CREATE TABLE tips(ref TEXT PRIMARY KEY,owner TEXT,card TEXT) WITHOUT ROWID;
        CREATE TABLE terms(word TEXT,ref TEXT REFERENCES tips ON DELETE CASCADE,PRIMARY KEY(word,ref)) WITHOUT ROWID;
        CREATE INDEX by_tip ON terms(ref)`);
      const add=writer(db);
      for(const ref of readdirSync(dir))if(receipt.test(ref))add(ref,readReceipt(dir,ref));
    }else throw Error('Unsupported work directory version.');
    db.pragma('user_version=2');
  }).immediate();
}

function directory(dir,fn){
  const file=join(dir,'discovery.sqlite');
  const st=lstatSync(file,{throwIfNoEntry:false});
  if(st&&!st.isFile())throw Error('Use an ordinary local discovery index.');
  const db=new Database(file);
  try{
    db.pragma('foreign_keys=ON');
    bootstrap(db,dir);
    return fn(db);
  }finally{db.close()}
}

export function publishWork(dir,ref,data,publish){
  directory(dir,db=>db.transaction(()=>{
    writer(db)(ref,data);
    publish();
  }).immediate());
}

export async function discover(dir,w,owner,reopen,inspect,trials){
  const hint='Use work:{find:"keywords"} alone. All words must occur in the project title, kind, layer or variable names.';
  const named=typeof w.find==='string';
  if(!only(w,['find'])||(named&&w.find.length>192))throw Error(hint);
  if(w.find&&typeof w.find==='object'&&['set','move','effect'].some(k=>Object.hasOwn(w.find,k))){
    const {identify}=await import('./causality.mjs');
    const list=kind=>lstatSync(dir,{throwIfNoEntry:false})?directory(dir,db=>db.prepare(
      "SELECT ref,card FROM tips WHERE owner=? AND json_extract(card,'$.kind')=? ORDER BY ref LIMIT 9"
    ).all(owner,kind)):[];
    const open=async({ref,card})=>{
      const source=await reopen(ref,owner);
      if(JSON.stringify(describe(source).card)!==card)throw Error('Discovery index disagrees with this revision.');
      return source;
    };
    return identify(owner,w.find,list,open,inspect,trials);
  }
  const clues=named?words(w.find):behaviorQuery(owner,w.find);
  if(!clues.length||clues.length>12)throw Error(hint);
  const rows=lstatSync(dir,{throwIfNoEntry:false})?directory(dir,db=>db.prepare(`
    SELECT t.ref,t.card,
      CASE WHEN ? THEN (SELECT json_group_array(word) FROM terms
        WHERE ref=t.ref AND word GLOB '@*=*') END AS facts
    FROM terms q JOIN tips t ON t.ref=q.ref
    WHERE t.owner=? AND q.word IN (SELECT value FROM json_each(?))
    GROUP BY t.ref HAVING count(*)=? ORDER BY t.ref LIMIT 6
  `).all(named?0:1,owner,JSON.stringify(clues),clues.length)):[];
  const read={saved:false,clues:named?clues:w.find};
  if(!rows.length)return {...read,status:'no match',next:'Verify the clues or ask the person. Do not guess or create a substitute.'+(named?' '+hint:'')};
  if(rows.length>1)return {...read,status:'ambiguous',more:rows.length>5,
    choices:rows.slice(0,5).map(row=>named?JSON.parse(row.card):choice(JSON.parse(row.card),JSON.parse(row.facts))),
    next:'Several current editions match. Narrow only with clues from the request. Otherwise ask which one. No edit made.'};
  const [{ref,card}]=rows;
  const source=await reopen(ref,owner);
  const actual=describe(source);
  if(actual.owner!==owner||JSON.stringify(actual.card)!==card||clues.some(k=>!actual.terms.includes(k)))
    throw Error('Discovery index disagrees with this revision. Inspect the original reference.');
  return {...read,status:'found',title:source.title,...(named?inspect(source):recognitionView(source,inspect(source),actual.counts,w.find))};
}
