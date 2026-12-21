// One ordinary brush pen recipe, shared by the canvas, CLI and book.
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';
const random=mulberry32(325), commands=[];
function line(width,pressure,points){
  commands.push({points:points.map(p=>p.map(n=>Math.round(n))),width,pressure,seed:commands.length});
}
const dip=()=>commands.push({dip:1});
const ridge=[[16,311],[59,281],[91,277],[122,234],[125,223],[135,209],[157,224],[179,184],[184,181],[192,160],[205,142],[215,158],[217,170],[232,192],[248,181],[269,213],[278,216],[305,251],[344,215],[356,220],[375,250],[392,275],[430,296]];
line(4,.27,ridge);
for(const [x,y,l] of [[205,142,86],[135,209,50],[248,181,65],[344,215,60]]){
  for(let i=0;i<9;i++){
    const t=i/9;
    line(8-i*.75,.15,[[x+t*l*.57,y+t*l],[x+l*(.2+t*.45),y+l*.76],[x+l*(.35+t*.43),y+l*(1.12+.65*random())]]);
  }
}
const wind=mulberry32(52);
for(let i=0;i<32;i++){
  const x=34+wind()*363, y=292+wind()*42;
  line(1+4*wind(),.15,[[x-13,y],[x,y+1],[x+19,y]]);
}
dip();
line(5,.64,[[26,354],[135,352],[246,354],[412,350]]);
for(let i=0;i<28;i++){
  const x=25+random()*380, y=365+random()*150, span=6+random()*42;
  line(2+random()*3,.22,[[x-span*.55,y],[x,y+2*random()],[x+span*.45,y]]);
}
for(let i=0;i<3;i++){
  const x=279+i*31,y=[100,85,107][i];
  line(3,.7,[[x-10,y-3],[x-4,y-2],[x,y+3],[x+6,y-4],[x+12,y-5]]);
}
dip();
for(let k=0;k<4;k++)line(17,.8,[[26,340+k*3],[68,328+k*5],[104,336+k*4],[149,332+k*5],[199,349+k],[248,352+k]]);
function pine(x,y,height){
  line(6,.85,[[x,y],[x+2,y-height*.5],[x,y-height]]);
  for(let i=1;i<=13;i++){
    const top=y-height+i*height/16;
    for(const side of [-1,1]){
      const reach=(.06+i/68)*height*(.65+random()*.56)*side;
      line(3+height*.04,.66,[[x,top-8],[x+reach*.37,top+3],[x+reach*.67,top+4],[x+reach,top+4+random()*11]]);
    }
  }
}
dip();
pine(144,344,84);pine(61,343,118);
dip();
pine(99,344,163);
for(let i=0;i<32;i++){
  const x=40+wind()*128, y=360+wind()*(100-Math.abs(x-95));
  line(1+6*wind(),.33,[[x-14,y],[x,y+2],[x+25,y]]);
}
dip();
line(5,.92,[[274,418],[285,426],[316,427],[336,417],[299,422],[274,418]]);
line(2,.8,[[301,424],[301,371]]);
for(let i=0;i<5;i++)line(4,.7,[[302,381+i*6],[307+i*4,415],[302,415]]);
for(let i=0;i<8;i++)line(4,.22,[[281+i*4,435+i*4],[317-i,436+i*4]]);
export const reach={paper:{stock:'laid',wear:.25,seed:38},ink:{medium:'carbon',exposure:.1},brush:{capacity:11500},commands};
