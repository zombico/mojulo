import {createInterface} from 'node:readline';
import {bed} from './provider.mjs';
import {sole} from './fixtures.mjs';
const kind=process.argv[2];
if(!['retaining','recovering','falseClaim'].includes(kind))throw Error('host must select provider');
const ask=bed({retains:kind==='retaining',advertise:kind!=='recovering'})();
for await(const line of createInterface({input:process.stdin})){
 let q;
 try{q=JSON.parse(line)}catch{console.log(JSON.stringify(ask(null)));continue}
 if(q?.op==='APPLY'&&Array.isArray(q.actions))for(const a of q.actions){
   if(Array.isArray(a)&&a[0]==='patch'&&a[1]==='fixture')a[1]=sole;
 }
 console.log(JSON.stringify(ask(q)));
}
