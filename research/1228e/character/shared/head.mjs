// Mojulo 1228c CLOSE 02. Modified from the recovered 05D.2 study. See NOTICE.
const unpack=s=>{let r=atob(s),a=new Uint8Array(r.length);for(let i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a};
async function decode(s){return await new Response(new Blob([unpack(s)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()}
function hairline(a,mode,spec){
 const {abs,sin,cos,exp}=Math;
 const seed=spec.seed*.13,u=abs(a),parted=mode===1||mode===2;
 const recede=spec.hairRecession??Math.max(0,Math.min(1,(spec.age-28)/43))*(parted?.4:1);
 const peak=spec.hairPeak??(mode===0?1.4:2.1);
 const heights=[77,78,81,80,69,49,35,12,18,23,8,-19,-34,-39];
 const angles=[0,.18,.41,.60,.78,.93,1.06,1.18,1.32,1.55,1.88,2.14,2.63,Math.PI];
 let j=1;while(j<angles.length-1&&u>angles[j])j++;
 const t=(u-angles[j-1])/(angles[j]-angles[j-1]);
 const h=heights[j-1]+(heights[j]-heights[j-1])*t;
 const temple=exp(-(((u-.68)/.32)**2));
 return h+(parted?-4:0)*exp(-u*u)+recede*(5*exp(-u*u)+11*temple)
   -peak*exp(-(((a-.033*sin(seed))/.12)**2))
   +1.55*sin(7*a+seed)+.96*sin(17*a-seed)+.53*cos(39*a+seed)+.32*sin(73*a);
}

// Load a trusted 1228c topology with its original jaw landmarks, without a GL context.
export async function decodeHead(data){
 const actors=[data],i=0,packed=data.mesh
 const lips=actors.map(a=>[a.marks.chR[0]]);
function seam(i,x){return actors[i].marks.sto[2]}
function splitLips(v,idx,n,i){
 const list=[],w=lips[i][0],start=n;
 const gap=k=>v[k*10+2]-seam(i,v[k*10]);
 for(let j=0;j<n;j++)if(v[10*j+9]===0)v[10*j+6]=gap(j)>=0?1:-1;
 function copy(a,b,t,sign){
  let m=n++;
  for(let h=0;h<10;h++)v[10*m+h]=v[10*a+h]*(1-t)+v[10*b+h]*t;
  v[m*10+6]=sign;return m
 }
 for(let j=0;j<idx.length;j+=3){
  let a=idx[j],b=idx[j+1],c=idx[j+2];
  if(v[a*10+9]!==0||v[a*10+1]<45||Math.abs(v[10*a+2]+63)>22||Math.abs(v[10*a])>w+12){list.push(a,b,c);continue}
  let ids=[a,b,c],g=ids.map(gap);
  if(Math.min(...g)>=0||Math.max(...g)<0){list.push(a,b,c);continue}
  let cuts=[];
  for(let sign of [1,-1]){
   let poly=[];
   for(let k=0;k<3;k++){
    let l=(k+1)%3,inside=g[k]>=0;
    if(inside===(sign>0))poly.push(ids[k]);
    if(inside!==(g[l]>=0)){
     let q=copy(ids[k],ids[l],g[k]/(g[k]-g[l]),sign);
     poly.push(q);if(sign===1)cuts.push(q)
    }
   }
   for(let k=2;k<poly.length;k++)list.push(poly[0],poly[k-1],poly[k])
  }
  for(let s=0;s<=16;s++){
   for(let k of cuts){
    let m=copy(k,k,0,1);v[m*10+9]=-1;v[m*10+7]=s/16;
   }
   if(s)list.push(n-4,n-3,n-2,n-2,n-3,n-1)
  }
 }
 if(n>=65536)throw Error('Index capacity');
 return [n,new Uint16Array(list)]
}



 let raw=new Int16Array(await decode(packed[0])),f=new Uint16Array(await decode(packed[1]));
 let n=raw.length/10,k=n,v=new Float32Array((n+32000)*10);
 for(let j=0;j<raw.length;j++)v[j]=raw[j]/(j%10<3?64:j%10==9?1:250);
 [n,f]=splitLips(v,f,n,i);for(let j=0;j<n;j++){
 const h=j*10;if(v[h+9]===0)v[h+8]=v[h+2]-hairline(Math.atan2(v[h],v[h+1]),actors[i].hair,actors[i].spec);
 }

 return {n,v:v.slice(0,n*10),f:f.filter(j=>v[j*10+9]<1.5)}
}
