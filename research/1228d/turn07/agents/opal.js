function work(t,glyph,left,read,cut){
 let g=glyph.map(r=>r.slice()), P=[0,1,2,3,4,5,6,7],
 parity=m=>(27030>>m)&1, bit=(b,j)=>(b>>j)&1,
 fits=([m,b],j)=>bit(b,j)==parity(t&m),
 canon=[2,4,9,6,11,13,15], C;
 for(let n=2;n>=0;n--){
   C=P.filter(j=>g.every(r=>r[2]||fits(r,j)));
   if(C.length<2)return C[0]??0;
   if(!n)break;
   let F=g.filter(r=>!r[2]), S=[0];
   for(let [m] of F)S.push(...S.map(x=>x^m));
   let row=-1,mask,best=-1e6;
   for(let i=0;i<3;i++){
     let [m,b,f]=g[i];
     if(!f&&F.length<3)continue;
     let k=C.filter(j=>fits(g[i],j)).length;
     let v=100*Math.min(k,C.length-k)+20*(canon.includes(m)?1:0)-i;
     if(!f||S.includes(m))continue;
     if(v>best){best=v;row=i;mask=m}
   }
   if(C.length<=n+1&&(!left||row<0||best<90||!canon.includes(mask))){
     while(C.length>1){
       let a=C.find(j=>g.every(r=>fits(r,j)))??C[0];
       if(read(a)==t)return a;
       C.splice(C.indexOf(a),1)
     }
     return C[0]
   }
   if(row<0){
     row=g.findIndex(r=>r[2]);
     if(row<0)row=2;
     mask=canon.concat(1,8,3,5,7,10,12,14).find(x=>!S.includes(x));
   }
   g[row]=[mask,cut(row,mask),0]
 }
 let code=(rows,j)=>rows.reduce((a,r,i)=>a+((g[i][2]||g[i][0]!=glyph[i][0]?0:+!fits(r,j))<<i),0),
 A=P.map(j=>code(glyph,j)), B=P.map(j=>code(g,j)),
 old=P.filter(j=>glyph.every(r=>fits(r,j))),
 votes=P.map(()=>0);
 for(let d of P){
   for(let map of [j=>(j+d)&7,j=>(d-j)&7,j=>j^d]){
     if(P.every(j=>A[map(j)]==B[j])){
       for(let j of C)if(old.includes(map(j)))votes[j]+=3;
     }
   }
 }
 let flip=A[0]^B[0], uniform=P.every(j=>(A[j]^B[j])==flip);
 function score(j){
   let v=votes[j];
   if(old.includes(j))v+=6;
   else if(A[j]){
     v+=2;
     for(let a of old)if(B[a]==A[j])v+=3;
   }
   for(let i=0;i<3;i++){
     if(g[i][2]&&fits(glyph[i],j))v+=uniform&&flip&&(flip&(flip-1))?-2:0.5;
   }
   return v
 }
 return C.reduce((a,j)=>score(j)>score(a)?j:a)
}
