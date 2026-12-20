import {open,cat} from '../study21/providers.mjs';
import {plan} from '../study21/route.mjs';
export const cap=2048, bytes=x=>Buffer.byteLength(JSON.stringify(x));
const d=open([97],{records:true,summary:true})()({op:'DESCRIBE'});
const goal={core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:120,threshold:90,budget:cap};
export const describe=epoch=>({...d,value:{...d.value,resource:{...d.value.resource,epoch}}});
export const cold=a=>a==='A'||a==='E';
const compact=a=>a==='D'||a==='E';
const requireOK=b=>{if(!b)throw Error('invalid snapshot')};
export const epoch=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
export function choose(a,n,k,reset){
 const full=compact(a)?'packed':'absolute';
 if(cold(a)||reset)return full;
 if(!k)return 'reuse';
 if((a==='C'||a==='D')&&3*k<length(full,n,0))return 'delta';
 return full;
}
function length(mode,n,k){
 return {absolute:2*n,packed:Math.ceil(n/4),reuse:0,delta:3*k}[mode];
}
function b64(b){return b.toString('base64')}
function decode(s,n){
 const b=Buffer.from(s,'base64');requireOK(b.length===n&&b64(b)===s);return b;
}
export function encode(mode,ids,changed=[]){
 const b=Buffer.alloc(length(mode,ids.length,changed.length));
 if(mode==='delta')changed.forEach((i,j)=>{b.writeUInt16LE(i,3*j);b[3*j+2]=ids[i]%4});
 if(mode==='absolute')ids.forEach((v,i)=>b.writeUInt16LE(v,2*i));
 if(mode==='packed')ids.forEach((v,i)=>b[i>>2]|=(v%4)<<(2*(i%4)));
 return b64(b);
}
function unpack(m,prev){
 const {mode,n,map,k}=m;
 requireOK(['absolute','packed','reuse','delta'].includes(mode));
 const b=decode(map,length(mode,n,k));
 if(mode==='reuse'||mode==='delta'){
  requireOK(prev&&prev.epoch===m.epoch&&prev.rev===m.base&&prev.ids.length===n);
  if(mode==='reuse'){requireOK(k===0&&m.rev===m.base);return prev.ids}
  requireOK(m.rev===m.base+1&&k>0&&k<=n);
  const ids=prev.ids.slice(),seen=new Set();
  for(let p=0;p<b.length;p+=3){
   const i=b.readUInt16LE(p),v=b[p+2];
   requireOK(i<n&&!seen.has(i)&&v<4&&ids[i]!==4*i+v);
   ids[i]=4*i+v;seen.add(i);
  }
  return ids;
 }
 const ids=new Uint16Array(n);
 for(let i=0;i<n;i++){
  const v=mode==='packed'?4*i+((b[i>>2]>>(2*(i%4)))&3):b.readUInt16LE(2*i);
  requireOK(Math.floor(v/4)===i);ids[i]=v;
 }
 return ids;
}
export function accept(prev,m,fence,desc,n,seq){
 requireOK(bytes(m)+bytes(fence)+(desc?bytes(desc):0)<=cap);
 requireOK(n>0&&n<=16384&&m.n===n&&m.ticks===120&&m.seq===seq&&m.seq===fence.seq&&m.epoch===fence.epoch&&m.rev===fence.rev);
 if(!prev||prev.epoch!==m.epoch){
  requireOK(desc?.value.resource.epoch===m.epoch&&plan(desc,goal).selected?.id==='summary');
 }else requireOK(m.rev>=prev.rev&&m.seq>prev.seq);
 const ids=unpack(m,prev),bits=decode(m.bits,Math.ceil(n/8)),failed=[];
 for(let i=0;i<n;i++)if(bits[i>>3]&(1<<(i%8)))failed.push(ids[i]);
 return {state:{ids,epoch:m.epoch,rev:m.rev,seq:m.seq},failed};
}
export function frame(a,stamp,n,k,reset,ids,changed,bits){
 const mode=choose(a,n,k,reset);
 const m={...stamp,n,ticks:120,mode,base:mode==='delta'?stamp.rev-1:stamp.rev,k:mode==='delta'?k:0,
 map:ids?encode(mode,ids,changed):'',bits:bits?b64(bits):''};
 const desc=cold(a)||reset?describe(stamp.epoch):null;
 const cost=bytes(m)+bytes(stamp)+(desc?bytes(desc):0);
 return {m,desc,cost,mode};
}
// Exact cost of a frame without allocating its base64 strings.
export function price(a,stamp,n,k,reset){
 const {cost,mode}=frame(a,stamp,n,k,reset);
 return cost+4*(Math.ceil(length(mode,n,k)/3)+Math.ceil(n/24));
}
// Provision before monitoring. Pages cannot be borrowed by live reads.
export function provision(a,ids,stamp){
 const mode=compact(a)?'packed':'absolute',s=encode(mode,ids);
 const desc=describe(stamp.epoch),pages=[];
 for(let i=0;i<s.length;i+=1880)pages.push({...stamp,offset:i,data:s.slice(i,i+1880)});
 const charges=pages.map(bytes); charges[0]+=bytes(desc);
 if(charges[0]>cap){charges[0]-=bytes(desc);charges.unshift(bytes(desc))}
 charges[charges.length-1]+=bytes(stamp);
 if(charges.at(-1)>cap){charges[charges.length-1]-=bytes(stamp);charges.push(bytes(stamp))}
 requireOK(charges.every(x=>x<=cap)&&plan(desc,goal).selected?.id==='summary');
 const map=pages.map(p=>p.data).join('');
 return {state:{...stamp,ids:unpack({mode,n:ids.length,map,k:0})},charges};
}
