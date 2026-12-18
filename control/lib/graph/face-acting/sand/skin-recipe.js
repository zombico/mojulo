// Robust portrait statistics from bilateral cheek windows below the pupils.
// Use median absolute residuals so isolated moles do not set overall contrast.
export function skinRecipe(rgb,width,[cx,cy,span,nose]){
 const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
 const channels=[[],[],[]],fine=[],broad=[],red=[];
 function channel(x,y,k){return rgb[3*(Math.round(y)*width+Math.round(x))+k]/255}
 const light=(x,y)=>.3*channel(x,y,0)+.6*channel(x,y,1)+.1*channel(x,y,2);
 for(const side of [-1,1])for(let j=-14;j<=14;j++)for(let i=-15;i<=15;i++){
   const x=cx+side*span*1.08+i,y=cy+.58*(nose-cy)+j;
   const diff=r=>light(x,y)-.25*(light(x+r,y)+light(x-r,y)+light(x,y+r)+light(x,y-r));
   channels.forEach((a,k)=>a.push(channel(x,y,k)));
   fine.push(Math.abs(diff(1)));broad.push(Math.abs(diff(6)));
   red.push(channel(x,y,0)-channel(x,y,1));
 }
 const hue=median(red);
 return {tone:channels.map(median),fine:median(fine),broad:median(broad),flush:median(red.map(x=>Math.abs(x-hue)))}
}

// Append points instead of consuming the existing head's seed or grain budget.
export function seedNeck(v,f,k,seed){
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let j=0;j<f.length;j+=3){
   const a=f[j]*10,b=f[j+1]*10,c=f[j+2]*10;
   if(v[a+9]!==2)continue;
   const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
   const u=v[c]-v[a],w=v[c+1]-v[a+1],h=v[c+2]-v[a+2];
   const count=Math.floor(.47*Math.hypot(y*h-z*w,z*u-x*h,x*w-y*u)+rand());
   for(let l=0;l<count;l++){
     let s=rand(),t=rand();if(s+t>1){s=1-s;t=1-t}
     if(k*10>=v.length)throw Error('Neck grain buffer exhausted');
     for(let m=0;m<9;m++)v[k*10+m]=v[a+m]*(1-s-t)+v[b+m]*s+v[c+m]*t;
     v[k*10+9]=2;k++;
   }
 }
 return k;
}
