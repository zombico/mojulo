// Shared input motion for the original and fitted equipment.
export const equipment=[
 {kind:'polearm',mount:'pole',head:'tip',headDensityRatio:10,headFill:.28,maxShift:210,clearance:28},
 {kind:'shield',mount:'tower',handleV:.405}
];
export function drill({Watchful:w,Guard:g}){
 const lower={...g,grip:[4,47,6],palm:[24,-32,0]};
 const brace={...g,armL:[-54,0,12],elbowL:[-49,0,0],grip:[-7,-22,8],palm:[54,-25,0],armR:[14,0,-30],elbowR:[-92,0,0]};
 const wind={...brace,turn:-22,torso:[9,7,0],palm:[77,-14,3],armR:[12,0,-26],elbowR:[-102,0,0],grip:[4,-12,0]};
 const thrust={...g,turn:2,torso:[14,2,0],head:[-10,-8,0],armR:[-79,0,-15],elbowR:[-23,0,0],palm:[89,-8,2],armL:[-17,0,37],elbowL:[-87,0,0],grip:[-6,61,-6]};
 return {scale:.87,widthScale:.7,rise:85,keys:[[0,w],[.35,w],[1.12,lower],[1.75,brace],[2.2,wind],[2.65,thrust],[2.95,thrust],[3.56,brace],[4.1,lower],[4.86,w],[5,w]]};
}
