let cursor=0;
const floorRows=new Map();
function applyEarth(kind,p,q,sample,j){
 let out=p;
 if(accept(p)){
   const d=losses[cursor++]||0;
   if(d)out=direction(kind,j).map((v,k)=>p[k]+v*d);
 }
 if(kind==='shelf'){
   if(j===0)floorRows.set(p[2],[]);
   floorRows.get(p[2]).push([p,out]);
 }
 return out;
}
// Keep Sky's authored slab envelope and transfer only the change in actual
// support height. Evaluate the same triangles that were sent to the collider.
function shiftAt(x,z){
 const i=strips.findIndex(p=>p[0]>z);
 const A=floorRows.get(strips[i-1][0]),B=floorRows.get(strips[i][0]);
 const t=(z-strips[i-1][0])/.2;
 function elevation(k){
   const side=j=>mix(A[j][k][0],B[j][k][0],t);
   let j=1;while(j<=60&&side(j)<x)j++;
   if(j>60||x<side(0)-1e-7)return NaN;
   const a=A[j-1][k],b=B[j-1][k],c=B[j][k],d=A[j][k],split=mix(a[0],c[0],t);
   if(x<split)return mix(a[1],b[1],t)+(x-side(j-1))*(c[1]-b[1])/(c[0]-b[0]);
   return mix(a[1],c[1],t)+(x-split)*(d[1]-a[1])/(d[0]-a[0]);
 }
 return elevation(1)-elevation(0);
}
