// Pure reference reducer over trusted results of audit.py.
export const office='studio.producer/v1'
export const start=()=>({rev:0,code:'000',receipts:[],orders:[]})
export function receive(state,e){
 const reject=error=>({state,error})
 if(e.actor!==office||e.op!=='receive')return reject('outside grant')
 const r=e.row
 if(e.rev!==state.rev||r.parent!==state.code||r.phase!==state.rev+1)return reject('stale')
 if(!/^[0-3][0-4][0-3]$/.test(r.code)||r.phase===2&&r.code[0]!=='0')return reject('illegal')
 if(!r.digest||r.outside!==0||!r.events?.length||r.events.at(-1).op!=='keep'||r.events.at(-1).code!==r.code||r.events.some(x=>!x.why?.trim()))return reject('missing evidence')
 const writes=['power','path','arcade'].filter((v,i)=>state.code[i]!==r.code[i])
 const receipt={rev:r.phase,from:r.parent,to:r.code,writes,digest:r.digest,why:r.events.at(-1).why,creator:'unreviewed'}
 return {state:{rev:r.phase,code:r.code,receipts:state.receipts.concat(receipt),orders:writes.length?state.orders.concat(receipt):state.orders}}
}
