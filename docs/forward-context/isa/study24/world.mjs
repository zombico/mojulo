import {frame,epoch,accept,bytes} from '../study23/protocol.mjs';
export const cap=2048,maxCalls=16,N=32;
export function* world(seed,kind){
 let x=seed,rev=0,e=1,state;
 function rand(k){x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/2**32*k)}
 const ids=Uint16Array.from({length:N},(_,i)=>4*i+rand(4));
 for(let t=1;t<=300;t++){
  const reset=t===1||t%29===0;
  if(reset&&t>1){e++;rev=0}
  const changes=[];
  if(reset||t===3||t%5===0){
   if(!reset)rev++;
   const start=rand(N),n=reset?N:t===3?2:1;
   for(let j=0;j<n;j++){
    const i=(start+j)%N;changes.push(i);ids[i]=4*i+(ids[i]+1+rand(3))%4;
   }
  }
  const p=rand(100),q=rand(100);
  const urgent=t===3||(t>3&&(kind==='burst'?t%9>=6:kind==='quiet'?false:kind==='trap'?t%3===1:p<12));
  const routine=t===2||(t>3&&(kind==='burst'?q<70:kind==='quiet'?q<8:q<40));
  const u=t===3?changes[0]:rand(N),r=(u+1+rand(N-1))%N;
  const bits=Buffer.alloc(N/8),truth=[],samples=new Uint8Array(N*4*120).fill(97);
  for(let i=0;i<N;i++){
   const value=i===u&&urgent?72:i===r&&routine?84:97;
   samples[120*ids[i]+rand(120)]=value;
   samples[120*(i*4+(ids[i]+1)%4)+rand(120)]=66;
   if(value<90)truth.push([ids[i],value<80?'U':'R']);
  }
  const severity=[];
  for(let i=0;i<N;i++){
   const m=Math.min(...samples.subarray(ids[i]*120,ids[i]*120+120));
   if(m<90){bits[i>>3]|=1<<(i%8);severity.push(m<80?'U':'R')}
  }
  const stamp={epoch:epoch(e),rev,seq:t};
  const {m,desc,cost}=frame('D',stamp,N,changes.length,reset,ids,changes,bits);
  const a=accept(state,m,stamp,desc,N,t);state=a.state;
  const events=a.failed.map((id,i)=>[t,id,severity[i]]);
  if(JSON.stringify(events.map(v=>v.slice(1)))!==JSON.stringify(truth))throw Error('sensor mismatch');
  yield {t,e,rev,reset,events,truth:truth.map(([id,s])=>[t,id,s]),localBytes:cost+bytes(severity),map:Array.from(ids)};
 }
}
export const due=([t,id,s])=>s==='U'?t:t+2;
export function packet(w,queue,left,calls,transfer){
 return {t:w.t,epoch:w.e,rev:w.rev,rebind:w.reset&&w.t>1,queue,left,calls,...(transfer?{resume:{through:w.t-1,lease:12,priorRev:0}}:{})};
}
