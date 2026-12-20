import c from './contract.json' with {type:'json'};
export function eligible(api){
 const d=api.describe();
 return d.core===c.core&&d.catalogue===c.catalogue&&d.tickMs===c.tickMs?c.routes.filter(r=>d.routes.includes(r)):[];
}
export function check(api,id){
 const r=api.read(id);
 if(!r.verified||!Number.isFinite(r.min))return null;
 return {state:r.min<c.threshold?'alert':'clear',min:r.min};
}
export function run(api){
 const paths=eligible(api);
 for(const p of paths){const x=check(api,p);if(x)return x}
 return {state:paths.length?'unknown':'unsupported',min:null};
}
