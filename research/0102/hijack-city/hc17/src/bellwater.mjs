export function randomFrom(seed){
 let n=seed>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export function bellwater(){
 const tiles={r:{name:'Street'},h:{name:'Chalet',half:3.82},s:{name:'Arcade',half:3.85},p:{name:'Grove'},t:{name:'Belfry',half:3.15},'.':{name:'Clear'}}
 function generate(seed){
   const random=randomFrom(seed)
   const layout=[
    '....r....',
    '.rrrrrrr.',
    '.r..r..r.',
    '.r..r..r.',
    '.rrrrrrr.',
    '....t....',
    '.........'
   ].join('').split('')
   if(seed>1){
    const cross=random()>.5?3:5
    for(let j=2;j<4;j++)layout[j*9+cross]='r'
    for(let c of [1,7])if(random()>.4)layout[45+c]='r'
    if(random()<.6)layout[9]='r'
   }
   for(let i=0;i<63;i++)if(layout[i]==='.'&&[i-9,i+9,i%9?i-1:-1,i%9===8?-1:i+1].some(k=>layout[k]==='r')){
    const a=random()
    layout[i]=a<.19?'.':a<.4?'p':a<.64?'s':'h'
   }
   if(seed===1)for(const [i,k] of Object.entries({1:'p',2:'h',3:'.',5:'p',6:'.',12:'s',20:'h',21:'s',23:'h',24:'p',30:'h',32:'s',48:'h',50:'p'})){
    if(layout[i]!=='r')layout[i]=k
   }
   return layout.join('')
 }
 function obstructed(key,i,center,x,z,r){
  const dx=x-center.x,dz=z-center.z
  if(key==='p')return Math.hypot(Math.abs(dx)-2.94,Math.abs(dz)-3.02)<.23+r
  if(key==='r'){
   const a=i%2?4.1:-4.13
   return Math.hypot(dx-a,dz-a)<.17+r
  }
  return false
 }
 return {id:'bellwater',gate:4,columns:9,rows:7,tile:10,tiles,generate,obstructed}
}
