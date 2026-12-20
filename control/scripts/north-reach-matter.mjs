// 02E. Data only. The camera and test tray use the apron world frame.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {recipeFile} from './recipes.mjs';
import {northReach} from './north-reach.mjs';

export function reachMatter(){
  const m=northReach();
  const spec=m.participantWorld;
  const tray=spec.apron={nx:48,ny:32,cell:.125,west:-2.9375,north:-.9375,
    column:13,height:.22,thickness:.036,head:.1265};
  const {nx,ny,cell,west,north,column,height,thickness}=tray;
  const point=(i,j)=>[west+i*cell,north-j*cell,0];
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
    for(const corners of [[a,c,b],[c,d,b]])m.faces.push({group:'tray-water',fill:'#507680',corners});
  }
  function box(x,y,w,d,h,group,fill){
    const v=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?d:-d)/2,i&4?h:0]);
    for(const q of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6]])
      m.faces.push({group,fill,corners:q.map(i=>v[i])});
  }
  for(let j=0;j<ny;j++){
    const [x,y]=point(column,j);
    box(x,y,thickness,cell,height,'divider-'+j,j%2?'#b9b09f':'#b6ad9d');
  }
  const right=west+cell*(nx-1),south=north-cell*(ny-1);
  for(const x of [west-cell/2,right+cell/2])
    box(x,(north+south)/2,.08,ny*cell,.25,'rim','#617487');
  for(const y of [north+cell/2,south-cell/2]){
    box((west+right)/2,y,nx*cell,.064,.048,'rim','#e6a441');
    box(west+cell*(column-1)/2,y,cell*column,.064,.25,'rim','#617487');
  }
  // Only the low transverse sills are walkable.
  spec.blocks.push([-3.04,-2.96,-5.04,-.84],[2.96,3.04,-5.04,-.84],
    [-3,-1.375,-5.04,-4.96],[-3,-1.375,-.92,-.84]);
  spec.views.unshift({name:'Tray',at:[2.72,-9.06,3.66],look:[-.29,-2.45,.76],yfov:.87},
    {name:'Gauge',at:[.05,-3.51,6.5],look:[0,-2.93,0],yfov:.91});
  return m;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
  writeFileSync(process.argv[2],recipeFile({ref:'matter02',title:'North Reach · Matter',manifest:reachMatter()},version),{flag:'wx'});
}
