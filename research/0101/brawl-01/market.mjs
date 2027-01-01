import {lib} from '../fighter-02/setup.mjs'
const {assembleGreyboxScene}=await lib('level/greybox-scene')
export function market(){
 const blocks=[]
 const box=(x,y,z,w,d,h,paint)=>blocks.push({at:[x,y,z],size:[w,d,h],paint})
 const ink='#202337',brass='#f7ba5b',stone='#7e7790',cream='#ffe0ab'
 box(8,0,-.32,60,23,.32,'#635e72')
 for(let i=-4;i<19;i++){
  box(i,2.64,0,.986,.52,.14,stone)
  box(i,-2.64,0,.986,.52,.14,stone)
  if(i%2===0)box(i,-2.14,.003,.96,.06,.008,brass)
 }
 box(8,4,.01,60,2.25,.12,'#716479')
 box(8,-4,.01,60,2.25,.12,'#716479')
 for(let k=-1;k<=3;k++){
  const x=2.6+5.3*k,c=['#a03938','#197775','#c56138','#315875','#af4741'][k+1]
  box(x,6.3,0,5.25,3,11,stone)
  box(x,4.73,.14,5.18,.24,3.3,ink)
  for(let j=-2;j<=2;j++){
   box(x+j,4.56,.59,.88,.19,1.69,j===0?'#3a3b54':j%2? '#985852':'#db8c51')
   box(x+j,4.44,1.65,.89,.1,.085,ink)
   box(x+j,4.39,1.91,.56,.08,.06,cream)
   box(x+j,4.7,4.05,.74,.35,2,'#36344d')
   box(x+j,4.5,4.05,.67,.1,.13,cream)
  }
  box(x,4.41,.24,5.12,.45,.35,c)
  box(x,4.51,2.45,5.23,.5,.8,c)
  box(x,4.14,3.28,5.31,1.37,.14,ink)
  for(let j=-5;j<=5;j++)box(x+j*.47,3.95,2.43,.47,1.02,.25,j%2?c:cream)
  for(const a of [-2.44,2.44])box(x+a,4.26,.13,.14,.22,3.2,ink)
  for(const a of [-1.9,1.9]){
   box(x+a,3.62,1.79,.28,.28,.61,brass)
   box(x+a,3.62,2.38,.38,.35,.12,ink)
   box(x+a,3.62,1.7,.32,.3,.11,c)
  }
 }
 return assembleGreyboxScene({kind:'greybox',blocks,background:'#ffb77e'})
}
