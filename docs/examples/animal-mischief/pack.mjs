// One entry per kind, even if Grande has had the same dinner many times.
export const menu={
 chicken:'Roast chicken',pizza:'Pepperoni slice',donut:'Maple dip',
 apple:'Orchard apple',hotdog:'Street dog',cookie:'Choco chip',
 corn:'Butter corn',burger:'Cheeseburger',pretzel:'Salted pretzel'
};
export const souvenirs={
 token:['Subway token','One ride to somewhere. Probably.'],
 key:['Brass key','A tiny key with a leaf stamped on it.'],
 marble:['Cat’s-eye marble','The whole sky fits inside.'],
 button:['Lucky button','Four holes. Endless possibilities.'],
 bell:['Pip’s bell','A tiny thank-you from the pastry lift.'],
 acorn:['Golden acorn','Some squirrel is going to be furious.']
};
export const binExtras=['token','key','marble','button'];
export const bins=[
 {name:'Porch',x:1.26,y:4.32,rise:0},
 {name:'Pizzeria west',x:15.87,y:19,rise:.31},
 {name:'Pizzeria east',x:18.08,y:19,rise:.65,crate:{x:1.42,height:.34}}
];
export const storageKey='grande.annex.backpack.v1';
export function backpack(raw){
 let data={};
 try{data=JSON.parse(raw)||{}}catch{}
 const ids=Object.keys(menu);
 const known=(keys,items)=>keys.filter(id=>Array.isArray(items)&&items.includes(id));
 const night=Number.isSafeInteger(data.night)&&data.night>0?data.night:1;
 const food=Object.fromEntries(ids.map(id=>{
  const n=data.food?.[id];
  return [id,Number.isSafeInteger(n)&&n>0?n:0];
 }));
 return {night,food,...(data.picnicNight===night?{picnicNight:night}:{}),eaten:known(ids,data.eaten),kept:known(Object.keys(souvenirs),data.kept),
  searched:known(bins.map((_,i)=>i),data.searched)};
}
export function stashPicnic(pack){
 if(pack.picnicNight===pack.night)return false;
 pack.picnicNight=pack.night;
 pack.food.cookie++;
 return true;
}
export function reward(pack,index){
 const slot=(pack.night-1)*bins.length+index;
 const food=Object.keys(menu)[slot%Object.keys(menu).length];
 // Guarantee an early surprise and a complete set without grinding.
 const extra=slot%2===0?binExtras[slot/2%binExtras.length]:null;
 return {food,extra:pack.kept.includes(extra)?null:extra};
}
export function collect(pack,index){
 if(!Number.isInteger(index)||!bins[index]||pack.searched.includes(index))return null;
 const loot=reward(pack,index);
 pack.searched.push(index);
 pack.food[loot.food]++;
 if(loot.extra)pack.kept.push(loot.extra);
 return loot;
}
export function eat(pack,id){
 if(!Object.hasOwn(menu,id)||!pack.food[id])return false;
 pack.food[id]--;
 if(!pack.eaten.includes(id))pack.eaten.push(id);
 return true;
}
export function nextNight(pack){
 if(pack.searched.length!==bins.length)return false;
 pack.night++;
 pack.searched=[];
 return true;
}
