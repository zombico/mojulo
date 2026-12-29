// Inputs are observed, mutually exclusive quantities in the same units.
// One bounded retry budget per work area. Request a fresh observation after each action.
export function dispatch({fresh,blocked,bound,loose,row,retries,tolerance}){
 if(fresh!==true||blocked!==false||![bound,loose,row,tolerance].every(n=>Number.isFinite(n)&&n>=0)||!Number.isInteger(retries)||retries<0)return 'HOLD'
 if(bound+loose+row<=tolerance)return 'DONE'
 if(bound>tolerance&&retries>0)return 'LOOSEN'
 if(loose>0)return 'PLOW'
 if(row>0)return 'GATHER'
 return 'REVIEW'
}
