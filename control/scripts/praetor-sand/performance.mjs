// Hip shift, pelvis height, stance half-width and lead distance in mm.
// Absolute local rotations in degrees. Positive Z is forward.
export const stances={
 Sentinel:{shift:48,height:1018,width:259,lead:126,turn:-8,torso:[5,13,-3],head:[7,-6,0],
  armL:[7,0,22],armR:[-7,0,-17],elbowL:[-31,0,-6],elbowR:[-24,0,9],palm:[2,22,-7],
  curl:[6,1,4,7,10],pulse:[3,7,10,12,13]},
 Beckon:{shift:68,height:980,width:290,lead:170,turn:15,torso:[8,-28,3],head:[7,12,-4],
  armL:[17,0,27],armR:[-32,0,-25],elbowL:[-39,0,-10],elbowR:[-68,0,8],palm:[-15,-86,8],
  curl:[-9,-13,-17,-21,-24],pulse:[13,56,49,43,38]},
 Brace:{shift:-101,height:914,width:350,lead:239,turn:18,torso:[17,-28,7],head:[-4,10,-4],
  armL:[24,0,37],armR:[-24,0,-31],elbowL:[-51,0,-10],elbowR:[-52,0,22],palm:[-3,18,8],
  curl:[12,25,22,19,17],pulse:[7,23,20,18,14]}
};
// Phase one in gameworld/praetors.js. The tell, strike and recovery occupy
// a five-second inspection loop. Gameplay timing and damage remain external.
const rest={...stances.Sentinel,grip:[-12,65,-6]};
const load={...rest,height:925,shift:83,turn:13,torso:[14,17,-7],head:[-3,-24,0],armL:[22,0,35],elbowL:[-28,0,-7],armR:[-21,0,-31],elbowR:[-49,0,15],curl:[10,21,21,18,17]};
const overhead={...rest,height:995,shift:32,turn:6,torso:[-10,9,-8],head:[17,-12,3],armL:[-141,0,31],elbowL:[-43,0,8],grip:[0,42,0],armR:[-32,0,-25],elbowR:[-24,0,10]};
const smash={...load,height:846,shift:-94,turn:-13,torso:[32,-15,5],head:[-8,20,-6],armL:[-66,0,9],elbowL:[-9,0,-6],grip:[18,52,0],armR:[25,0,-35],elbowR:[-24,0,0]};
const wind={...load,turn:21,torso:[9,27,-7],head:[3,-36,4],armL:[19,0,59],elbowL:[-11,0,-5],grip:[-14,60,0]};
const sweep={...smash,height:898,turn:-24,torso:[16,-32,4],head:[-6,32,0],armL:[-77,0,20],elbowL:[-13,0,-14],grip:[0,27,4]};
export const attacks={
 Gravefall:{move:'gravefall',scale:.69,widthScale:.51,rise:525,keys:[[0,rest],[.65,load],[1.57,overhead],[1.87,overhead],[2.34,smash],[2.92,smash],[3.85,{...rest,height:933,torso:[12,4,-2],armL:[-8,0,29]}],[5,rest]]},
 'Iron Crescent':{move:'iron-crescent',scale:.82,widthScale:.51,rise:0,keys:[[0,rest],[.72,load],[1.53,wind],[1.76,wind],[2.44,sweep],[2.82,sweep],[3.95,{...rest,height:952}],[5,rest]]}
};
