import {session} from '../mmu/mmu.mjs';
// One owner. All writes pass through send. The MMU only sees read commands.
export function connect(world,ask,budget){
 let revision=-1,read,left=budget;
 function send(op,args={}){
  const r=ask({op,...args});
  if(!r.ok)throw Error(op+' '+r.error);
  if(r.revision!==revision){
   revision=r.revision;
   read=session(world,'paged',left);
  }
  return r;
 }
 function page(at,address,fields){
  if(!read||at!==revision)throw Error('stale page');
  const answer=read(['read',...address,...fields].join(' '));
  left=answer.left;
  if(answer.denied)throw Error('page budget');
  return {revision,hit:answer.hit,payload:answer.payload,left};
 }
 return {send,page};
}
