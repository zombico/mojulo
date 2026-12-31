import {unit,add,sub,mul,mix} from './math.mjs'
const M=p=>mul(p,.001),sin=Math.sin
const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)
const palettes=[['0c5656','f5b68b','208580','ae2831','252436','855334'],['733347','b69175','632c42','45243c','222132','78534e']].map(x=>x.map(color))
const indigo=['323465','c28a62','465597','bd743d','20213c','7c5441'].map(color)
export function skin(v,other,second=false){
 const palette=second?indigo:palettes[+other],gold=color('edb363')
 for(let i=0;i<v.length;i+=10){
   const d=-v[i+9],mat=v[i+6]
   let c=palette[mat]
   if((d>571&&d<586||d>651&&d<660||d>492&&d<504||d>1220&&d<1237)&&mat!==1)c=gold
   if(mat===1&&(other||d<0||v[i+8]<20))c=other?[.17,.14,.19]:[.104,.074,.09]
   v[i]*=.001;v[i+1]*=.001;v[i+2]*=.001
   v[i+6]=c[0];v[i+7]=c[1];v[i+8]=c[2];v[i+9]=0
 }
 return v
}
export function ornaments(m,p,enemy,t,second=false){
 const {tube,ring,face}=m,P=k=>M(p[k])
 let red=second?'e29332':enemy?'82334b':'cc2028',dark=enemy?'1f1c28':'241925',brass=enemy?'aa7553':'ebb258'
 const U=unit(sub(P('headTop'),P('headBase'))),F=[0,enemy?-1:1,0],X=[1,0,0],h=P('headBase')
 const pt=(x,y,z)=>add(h,add(mul(X,x),add(mul(F,y),mul(U,z))))
 const under=pt(0,-.018,.046)
 tube(pt(0,-.01,.061),pt(0,-.02,.138),.106,dark,.099,17,0,1.08)
 tube(pt(0,-.02,.138),pt(0,-.027,.195),.099,dark,.03,17)
 tube(pt(0,-.022,.079),pt(0,-.023,.105),.111,enemy?brass:red,.109,17)
 if(!enemy){
  tube(pt(0,-.065,.156),pt(0,-.109,.224),.071,dark,.059,11)
  tube(pt(0,-.11,.217),pt(0,-.115,.225),.066,brass,.064,10)
  for(let i of [-1,1])tube(pt(i*.065,.045,.104),pt(i*.08,.045,-.032),.034,dark,.006)
  for(const i of [-1,1])tube(pt(.014*i,.09,.062),pt(.055*i,.077,.068),.004,'21151b',.006,4)
 }else{
  tube(pt(0,.002,-.025),pt(0,.002,.075),.089,'2b2131',.114,14)
  tube(pt(-.079,.081,.053),pt(.079,.081,.053),.008,'ff9c53',.008,6,1)
  for(let i of [-1,1])tube(pt(i*.061,0,.102),pt(i*.155,-.02,.258),.03,brass,.002)
 }
 tube(P('neckHub'),add(h,mul(U,.025)),.12,red,.108,14)
 for(let i=0;i<2;i++){
  const a=pt(0,-.08,-.03),b=add(a,[.03+i*.08,(enemy?.19:-.21),-.11+.044*sin(t*.17)]),c=add(b,[.05,(enemy?.1:-.19),-.21+.085*sin(t*.15+i)])
  tube(a,b,.048,red,.045,5,0,.38);tube(b,c,.044,red,.006,5,0,.38)
 }
 for(let s of ['L','R']){
  const a=P('shoulder'+s),b=P('elbow'+s),c=P('wrist'+s)
  tube(mix(a,b,.1),mix(a,b,.27),.088,second?'313869':enemy?'503142':'214b4d',.093,10)
  tube(mix(a,b,.26),mix(a,b,.31),.094,brass,.092,10)
  for(let u of [.23,.8])tube(mix(b,c,u),mix(b,c,u+.075),.054,brass,.054,10)

 }
 const root=P('pelvisHub')
 tube(add(root,[0,0,.136]),add(root,[0,0,.185]),.185,red,.165,16,0,.8)
}
