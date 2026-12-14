import {chain} from '../../../control/lib/graph/gameworld/animal-mischief/chain.js';

export const floors=['Flour cellar','Cannoli shop','Upstairs flat','Laundry loft'];
export const liftX=-6.6;
export const doors=[
 {name:'Shop',x:.32,y:16.94,z:0,floor:1,at:-4.72},
 {name:'Yard',x:15.08,y:12.64,z:0,floor:1,at:7.34},
 {name:'Roof',x:14.9,y:16.96,z:3.07,floor:2,at:7.34}
];
export const bridge=(x,y)=>x>=14.45&&x<=22.5&&Math.abs(y-16.96)<.49;
export function entrance(x,y,z){
 return doors.find(d=>Math.abs(z-d.z)<.08&&Math.hypot(x-d.x,y-d.y)<.91);
}
export const routes={
 flour:chain([['line',.82],['pin',1.63],['sack',.84],['basket',.64],['open',.69],['escape',1.34,.26]]),
 quiet:chain([['winch',1.2],['open',.94],['escape',1.34,.26]])
};
export function restore(raw){
 let data;
 try{data=JSON.parse(raw)}catch{}
 return {hook:data?.hook===true,crank:data?.crank===true,
  rescued:['flour','quiet'].includes(data?.rescued)?data.rescued:null};
}
export const stations=[
 [0,4.4,'winch','Turn the winch'],
 [1,5.62,'cat','Check the pastry lift'],
 [1,2.88,'hook','Hook up the flour basket'],
 [2,-1.52,'crank','Take the brass crank'],
 [3,-3.83,'line','Pull the washing line']
];
export function nearby(state,f,x){
 const door=doors.find(d=>f===d.floor&&Math.abs(x-d.at)<.81);
 if(door)return {door,label:'Leave via '+door.name.toLowerCase()};
 if(state.rescued)return null;
 const station=stations.find(([floor,at,id])=>f===floor&&Math.abs(x-at)<.9&&!state[id]);
 return station&&{id:station[2],label:station[3]};
}
export function operate(state,f,x){
 const spot=nearby(state,f,x);
 if(!spot)return {};
 if(spot.door)return {door:spot.door};
 switch(spot.id){
 case 'cat':return {note:'Jam in the lift! Try the basket or the cellar winch.'};
 case 'hook':state.hook=true;return {note:'Basket ready. Follow the cord to the laundry loft.'};
 case 'crank':state.crank=true;return {note:'A perfect fit for the cellar winch.'};
 case 'winch':return state.crank?{route:'quiet'}:{note:'Missing a crank. Check the upstairs flat.'};
 case 'line':return state.hook?{route:'flour'}:{note:'The cord hangs loose. Hook up the basket in the shop.'};
 }
}
export function objective(state){
 if(state.rescued)return 'Pip is free!  ·  '+(state.rescued==='flour'?'A little extra flour':'Quiet as a mouse');
 if(state.hook&&state.crank)return 'Pull the loft line or turn the cellar winch';
 if(state.hook)return 'Pull the washing line in the loft';
 if(state.crank)return 'Fit the crank in the cellar';
 return 'Free Pip  ·  Rig the basket or find the crank upstairs';
}
