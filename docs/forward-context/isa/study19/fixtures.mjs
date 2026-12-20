// Contact geometry is supplied by the caller in cell coordinates.
export const grid=Array.from({length:1920},(_,i)=>[i%40,Math.floor(i/40)]);
export const sole=grid.filter(([x,z])=>{
 const u=x-19.5,v=z-23.5;
 const front=(u/5.6)**2+((v+5)/9)**2<1;
 const heel=(u/4.2)**2+((v-9)/5.3)**2<1;
 return (front||heel)&&![15,21,32].includes(z);
});
export const ring=grid.filter(([x,z])=>{
 const r=Math.hypot(x-18,z-20);return r>=4&&r<8;
});
