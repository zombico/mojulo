function makeTransport(delay,seed=1){
 let history=[],last=-1,n=seed,lag=delay
 return function sample(p,t){
 history.push({...p})
 if(delay<0&&t%60===0){n=(1664525*n+1013904223)>>>0;lag=3+Math.floor((n/4294967296)*10)}
 last=Math.max(last,t-lag)
 return {index:last,lag,applied:last<0?{lx:0,ly:0,a:false,b:false,x:false,y:false}:{...history[last]}}
 }
}
