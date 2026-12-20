import {existsSync,readFileSync,appendFileSync} from 'node:fs';
import {packet} from './design.mjs';
const [id,op,v]=process.argv.slice(2);
if(!/^[ABCD]$/.test(id)) throw Error('ID');
const file=id+'.jsonl';
const rows=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').map(JSON.parse):[];
const n=rows.filter(x=>x.set).length,size=id==='B'?120:20;
const save=x=>appendFileSync(file,JSON.stringify(x)+'\n');
if(n>=(id==='A'||id==='D'?6:1))throw Error('closed');
if(op==='see'&&id!=='C'&&!rows.at(-1)?.see){
 const see=packet(n*size,size);
 save({see});console.log(see);
}else if(op==='set' && (id==='C'||rows.at(-1)?.see) && /^[CI]+$/.test(v??'') &&
 (id==='C'?v.length===2:[1,size].includes(v.length))){
 save({set:v});console.log('recorded');
}else throw Error('see/set sequence or schedule length');
