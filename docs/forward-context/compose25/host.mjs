import {perform as alarm} from '../declare24/skill0/operator.mjs';
import {perform as economy} from '../declare24/skill1/operator.mjs';
import {perform as audit} from '../declare24/skill2/operator.mjs';
import {perform as recovery} from '../declare24/skill3/operator.mjs';
const children={alarm,economy,audit,recovery};
// One host per fixed session. A new invocation has an empty cache.
export function invoke(compose,api,options,epoch=()=>0){
 const at=epoch(),cache=new Map(),calls=[],violations=[];
 let described=false,spent=0;
 function deny(reason){violations.push(reason);throw Error(reason)}
 function current(){if(epoch()!==at)deny('stale session')}
 const d=api.describe();
 const host=Object.freeze({
  describe(){
   current();if(described)deny('duplicate discovery');
   described=true;return structuredClone(d);
  },
  call(name){
   current();
   if(!described||!Object.hasOwn(children,name)||calls.some(x=>x.name===name))deny('invalid invocation');
   const event={name,reads:[]};calls.push(event);
   let seen=false;
   const result=children[name](Object.freeze({
    describe(){current();if(seen)deny('duplicate child discovery');seen=true;return structuredClone(d)},
    read(route){
     current();
     if(!seen||!d.routes.includes(route)||event.reads.some(x=>x.route===route))deny('invalid child read');
     if(name==='economy'&&event.reads.length)deny('local one-shot limit');
     const hit=cache.has(route);
     if(!hit){
      if(cache.size>=options.cap)deny('global read limit');
      if(spent+d.quote[route]>2048)deny('global payload limit');
      const receipt=api.read(route);current();
      if(receipt.bytes!==d.quote[route])deny('changed quote');
      spent+=receipt.bytes;cache.set(route,structuredClone(receipt));
     }
     event.reads.push({route,hit,bytes:cache.get(route).bytes});
     return structuredClone(cache.get(route));
    }
   }),Object.freeze({...options}));
   current();event.result=structuredClone(result);return result;
  }
 });
 let answer;
 try{
  if(![1,2].includes(options.cap)||!['strict','best'].includes(options.mode))deny('invalid policy');
  answer=compose(host,Object.freeze({...options}));current();
  if(!described)deny('missing discovery');
 }catch(e){violations.push(e.message)}
 if(violations.length)answer=null;
 return {answer,calls,violations,spent};
}
