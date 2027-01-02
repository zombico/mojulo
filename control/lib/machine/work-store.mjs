// Operator-local, immutable handoffs. No client-supplied filename, result
// body or arbitrary object patch. A read never invokes a creator.
import { createHash } from 'node:crypto';
import { open, mkdir, lstat, rename, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { constants,renameSync } from 'node:fs';
import { publishWork,discover } from './relevance.mjs';
import { homedir } from 'node:os';
import { join, resolve, relative, sep } from 'node:path';
import { outcomesBaseDir } from '../outcomes-paths.js';

const hash=value=>createHash('sha256').update(value).digest('hex');
const token=body=>'work_'+hash(body);
const location=()=>join(process.env.MOJULO_HOME||join(homedir(),'.mojulo'),'work-v1',hash(resolve(outcomesBaseDir())));
const missing='Local work unavailable or changed. Reopen the original recipe in its own studio.';
const limit=16*1024*1024;

async function file(path,max){
  const fd=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const info=await fd.stat();
    if(!info.isFile()||info.size>max)throw Error(missing);
    return await fd.readFile();
  }finally{await fd.close()}
}

// Legacy adoption can read only the local edition’s fixed files. Rebuild
// expected bytes in memory using the owning renderer, without rewriting it.
export async function existingEdition(id,kind,render){
  if(typeof id!=='string'||!/^(painting|journey)_[a-f0-9]{24}$/.test(id)||!id.startsWith(kind+'_'))
    throw Error('Use a local painting or journey edition ID, never a path.');
  const base=resolve(outcomesBaseDir()),dir=join(base,id);
  try{
    if(!(await lstat(dir)).isDirectory())throw Error(missing);
    const read=async name=>JSON.parse(await file(join(dir,name),limit));
    const recipe=await read('recipe.json');
    const opening=kind==='journey'?(await read('report.json')).inherited:undefined;
    const verify=async(path,expected)=>{
      const [folder,name,...rest]=relative(base,resolve(path)).split(sep);
      if(rest.length||!name||(folder!==id&&!(kind==='journey'&&/^painting_[a-f0-9]{24}$/.test(folder)))||
         !(await lstat(join(base,folder))).isDirectory())throw Error(missing);
      const actual=await file(path,64*1024*1024);
      if(!actual.equals(Buffer.from(expected)))throw Error(missing);
    };
    const result=await render(recipe,verify,opening);
    if(!result.ok||!result.path||!resolve(result.path).startsWith(dir+sep))throw Error(missing);
    return result;
  }catch{throw Error('Cannot verify local edition. Check the ID, original files and studio version or start from a portable recipe.')}
}

async function assets(result){
  const base=resolve(outcomesBaseDir());
  if(result.owner==='run_experiment_sweep')return {sums:[]};
  const paths=[...Object.values(result.files)];
  if(result.map)paths.push(result.map.image,result.map.painting);
  const sums=[];
  let image;
  for(const path of paths){
    const pieces=relative(base,resolve(path)).split(sep);
    if(pieces.length!==2||!/^(painting|journey)_[a-f0-9]{24}$/.test(pieces[0])||
        !/^[a-z]+\.(png|html|json)$/.test(pieces[1])||!(await lstat(join(base,pieces[0]))).isDirectory())
      throw Error(missing);
    const bytes=await file(path,64*1024*1024);
    sums.push(hash(bytes));
    if(path===result.files['painting.png'])image=bytes;
  }
  return {sums,image};
}

export async function retainWork(result,change,watch,title){
  const {sums,image}=await assets(result);
  const evidence=await change?.(image);
  if(watch?.book){
    const {filePeriod}=await import('./books.mjs');
    await filePeriod({result,evidence,watch});
  }
  const from=await storeRecord('work',{result,sums,evidence,watch,title});
  return {from,result,evidence,watch,image,title};
}

export async function storeRecord(kind,data){
  if(!['work','close','reason'].includes(kind))throw Error(missing);
  const body=JSON.stringify(data);
  if(Buffer.byteLength(body)>limit)throw Error('Work exceeds local receipt storage. Use the complete recipe directly.');
  const from=kind+'_'+hash(body),dir=location();
  await mkdir(dir,{recursive:true,mode:0o700});
  const tmp=await mkdtemp(join(dir,'save-'));
  try{
    await writeFile(join(tmp,'body'),body,{mode:0o600});
    const src=join(tmp,'body'),dest=join(dir,from);
    if(kind==='work')publishWork(dir,from,data,()=>renameSync(src,dest));
    else await rename(src,dest);
  }finally{await rm(tmp,{recursive:true,force:true})}
  return from;
}

export async function readRecord(kind,id){
  if(!['close','reason'].includes(kind)||typeof id!=='string'||!id.startsWith(kind+'_')||
      !/^(close|reason)_[a-f0-9]{64}$/.test(id))throw Error(missing);
  try{
    const body=await file(join(location(),id),limit);
    if(kind+'_'+hash(body)!==id)throw Error(missing);
    return JSON.parse(body);
  }catch{throw Error('Recorded metacontext unavailable or changed. Do not infer a reason.')}
}

export async function reopenWork(from,owner='design_game'){
  if(typeof from!=='string'||!/^work_[a-f0-9]{64}$/.test(from))throw Error('Use the work reference from the receipt.');
  try{
    const body=await file(join(location(),from),limit);
    if(token(body)!==from)throw Error(missing);
    const {result,sums,evidence,watch,title}=JSON.parse(body);
    if((result.owner??'design_game')!==owner)throw Error(missing);
    const actual=await assets(result);
    if(JSON.stringify(sums)!==JSON.stringify(actual.sums))throw Error(missing);
    return {from,result,evidence,watch,image:actual.image,title};
  }catch{throw Error(missing)}
}

export function findWork(work,owner,inspect,trials){
  return discover(location(),work,owner,reopenWork,inspect,trials);
}

// Keep even a heavily escaped page within the studio's small reply window.
export function workPage({from,result},read,offset=0){
  const text=JSON.stringify(read==='recipe'?result.recipe:(result.measured??result));
  if(!Number.isSafeInteger(offset)||offset<0||offset>=text.length)throw Error('Offset is outside this result.');
  let end=Math.min(text.length,offset+4800);
  while(JSON.stringify(text.slice(offset,end)).length>7600)end=offset+Math.floor((end-offset)/2);
  if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
  return {from,read,offset,total:text.length,json:text.slice(offset,end),
    next:end===text.length?null:{work:{from,read,offset:end}},
    use:'Join json strings in offset order and parse once. Pass next alone to '+(result.owner??'design_game')+'.'};
}
