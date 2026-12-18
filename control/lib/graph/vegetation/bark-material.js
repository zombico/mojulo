import {growBark} from './bark.js';
import {woodColor,WOODS} from './wood.js';

export const timbers=['oak','pine','chestnut','beech'];
const woods=[WOODS.oak,WOODS.pine,
  {...WOODS.oak,early:[210,159,93],heart:[141,80,34],sapYears:6},
  {...WOODS.ash,early:[218,179,147],late:[186,139,98],heart:[172,112,73]}];

// Each layer holds albedo and relative height. The side and cut share a radius history.
export function woodMaps(names=timbers,cut=true,size=256,years=40){
  const layers=names.length*(cut?2:1),pixels=new Uint8ClampedArray(size*size*layers*4);
  names.forEach((name,index)=>{
    const id=timbers.indexOf(name);
    if(id<0)throw RangeError('Unknown timber '+name);
    const hist=Array.from({length:years},(_,i)=>.32*Math.sqrt((i+1)/40));
    const tile=.64;
    const map=growBark(hist,name,{rows:size,seed:41,height:tile*1.25,sector:tile/(2*Math.PI*hist.at(-1))}).render(size/tile);
    for(let j=0;j<size*size;j++){
      const k=4*(index*size*size+j);
      // Crossfade an extra quarter-tile at the vertical wrap. The growth model wraps around the circumference.
      const row=Math.floor(j/size),weight=Math.max(0,1-4*row/size);
      const tap=(data,channels,channel=0)=>{
        const at=j*channels+channel;
        return weight?data[at]*(1-weight)+data[at+size*size*channels]*weight:data[at];
      };
      const fleck=Math.sin(457.6*j)*Math.cos(21.31*j);
      for(let c=0;c<3;c++)pixels[k+c]=tap(map.color,3,c)*(1+.094*fleck);
      pixels[k+3]=255*tap(map.height,1)/map.hT;
      if(!cut)continue;
      const x=(j%size+.5)*2/size-1,y=(Math.floor(j/size)+.5)*2/size-1;
      const a=Math.atan2(y,x),r=Math.hypot(x+.055*(1-x*x-y*y),y);
      const dist=r*(1+.017*Math.sin(a*5+r*4)+.011*Math.cos(a*8)+.008*Math.sin(a*18+r*3));
      const age=years*(dist/.943)**2;
      const grain=woodColor(age,years,woods[id]);
      const ray=1+.04*Math.sin(139*a+.7*Math.sin(21*r))+.031*Math.sin(j*267.8);
      const out=k+names.length*size*size*4;
      for(let c=0;c<3;c++)pixels[out+c]=dist>.946?map.color[j*3+c]*.74:grain[c]*ray;
      pixels[out+3]=dist>.946?65:130+12*Math.sin(6.283*age);
    }
  });
  return {size,layers,pixels:new Uint8Array(pixels.buffer)};
}
