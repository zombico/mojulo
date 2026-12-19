// A saved controllable composition. Both representations use identical load-bearing groups.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {recipeFile} from './recipes.mjs';

export function northReach({detail=true,rise=5,steps=26,gap=3.2,sun=.48}={}){
  const faces=[],blocks=[],groups=[];
  const ink='#233040',steel='#495868',zinc='#85939b',stone='#878886',amber='#eda22d',
    paint='#206567',rust='#a03924',white='#ffefd4',warm='#ffd582';
  const face=(corners,fill,group='works')=>faces.push({group:detail&&group==='works'&&fill===stone?'concrete':group,fill,corners});
  function box(x,y,z,w,d,h,c,group,tilt=0){
    const v=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?d:-d)/2,z+(i&4?h:0)+(i&2?tilt:-tilt)/2]);
    for(const q of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6]])
      face(q.map(i=>v[i]),c,group);
  }
  function solid(x,y,w,d,h,c){
    blocks.push([x-w/2,x+w/2,y-d/2,y+d/2]);
    box(x,y,0,w,d,h,c);
  }
  function drum(x,y,z,r,d,c,n=24,inner=0){
    const p=(i,k,a)=>[x+Math.cos(i*2*Math.PI/n)*a,y+k*d,z+Math.sin(i*2*Math.PI/n)*a];
    for(let i=0;i<n;i++){
      face([p(i,0,r),p(i,1,r),p(i+1,1,r),p(i+1,0,r)],c,'iron');
      for(const k of [0,1]){
        const v=[p(i,k,r),p(i+1,k,r),p(i+1,k,inner)];
        if(inner)v.push(p(i,k,inner));
        face(k?v.reverse():v,c,'iron');
      }
      if(inner)face([p(i,0,inner),p(i+1,0,inner),p(i+1,1,inner),p(i,1,inner)],c);
    }
  }
  function rail(x,y,z,dx,dy,dz=0){
    const count=Math.ceil(Math.hypot(dx,dy)/1.4);
    for(let i=0;i<=count;i++){
      const u=i/count;
      box(x+dx*u,y+dy*u,z+dz*u,.07,.07,1.08,amber);
    }
    for(const h of [.32,.67,1.04])
      box(x+dx/2,y+dy/2,z+dz/2+h,Math.abs(dx)+.075,Math.abs(dy)+.075,.055,h>1?amber:steel,'works',dz);
  }
  const stairX=4.65,span=1.72,run=8,edge=-2,toe=edge-run,deckEnd=-.26;
  const floorGroup=detail?'stage:floor:apron':'apron';
  face([[-7,-14,0],[7,-14,0],[7,18,0],[-7,18,0]],detail?'#566170':'#98a2a7',floorGroup);
  box(0,2,-.4,14,32,.397,ink);
  solid(-5.075,0,3.85,.48,8.4,stone);
  solid(5.075,0,3.85,.48,8.4,stone);
  box(0,0,4.2,6.3,.48,4.2,stone);
  solid(0,17,14,.4,8,steel);
  for(const side of [-1,1])solid(side*6.83,8.5,.32,17,8,steel);
  box(0,8.6,8,14,17,.3,ink);
  box(0,.04,0,6.29,.14,4.2,paint,'shutter');
  for(let i=0;i<steps;i++){
    const id='tread'+i,top=rise*(i+1)/steps;
    groups.push(id);
    box(stairX,toe+(i+.5)*run/steps,top-.09,span,run/steps,.09,amber,id);
    if(detail)box(stairX,toe+i*run/steps,top-.072,span,.026,.046,ink);
  }
  groups.push('landing');
  box(0,(edge+deckEnd)/2,rise-.21,12,deckEnd-edge,.21,steel,'landing');
  for(const side of [-1,1]){
    const x=stairX+side*span/2;
    box(x,toe+run/2,rise/2-.22,.11,run,.26,steel,'works',rise);
    rail(x,toe,.08,0,run,rise);
  }
  rail(-6,edge,rise,stairX-span/2+6,0);
  rail(stairX+span/2,edge,rise,6-stairX-span/2,0);
  for(const x of [-6,6])rail(x,edge,rise,0,deckEnd-edge);
  rail(-6.7,-14,0,0,13.75);
  box(stairX,-.27,rise,1.25,.05,2.22,ink);
  box(stairX,-.32,rise,1.08,.06,2.13,paint);
  solid(-4.2,5,4.3,4.5,.48,ink);
  drum(-4.12,3.1,2.51,2.02,3.3,paint);
  drum(-4.12,2.79,2.51,.82,.34,steel);
  // One anchor per practical, shared with its visible housing.
  const lamps=[];
  function lamp(x,y,z,power,width){
    lamps.push({at:[x,y,z],color:[1,.51,.19],intensity:power,range:11});
    box(x,y,z+.21,width+.24,.32,.15,ink);
    box(x,y,z+.13,width,.24,.09,warm,'lamps');
  }
  lamp(0,-1.15,4.22,55,2.7);
  lamp(4.65,-.64,rise+2.25,27,.95);
  lamp(-.82,2.02,4.16,150,1.36);
  lamp(1.35,8,4.77,195,1.5);
  // Pipe wall and service clearance share the same envelope.
  solid(6.27,-6.7,1.02,12.68,.35,steel);
  if(detail){
    // Trim follows the same anchors at both ends of the opening.
    for(let k=0;k<2;k++){
      const x=k?3.52:-5.81;
      box(x,-.324,1.54,.067,.075,3.1,ink);
      box(x,-.4,2.31,.31,.26,.59,ink);
      box(x,-.54,2.37,.18,.13,.45,warm,'lamps');
      for(let i=0;i<4;i++)box(x,-.61,2.4+i*.112,.26,.036,.023,ink);
    }
    for(let i=0;i<12;i++){
      const x=i-5.5;
      box(x,-2.01,rise-.28,.13,.14,.31,ink);
      if(Math.abs(x)>3.2)for(let j=0;j<7;j++){
        const u=x+.073*Math.sin(j*23+i),h=.17+.16*Math.sin(i*5+j*.44);
        box(u,-.266,rise-h-.29,.014,.012,h,'#685444');
      }
    }
    for(let i=0;i<28;i++)box(0,-.05,i*.15+.025,6.28,.053,.027,'#15474c','shutter');
    box(0,-.07,0,6.27,.08,.085,ink,'shutter');
    for(let i=-6;i<=6;i++){
      const x=i*1.04;
      box(x,-.253,Math.abs(x)<3.2?4.2:0,.024,.015,Math.abs(x)<3.2?4.2:8.4,steel);
      box(x,-1.12,rise-.38,.105,1.85,.18,ink);
    }
    for(const x of [-3.18,3.18]){
      box(x,-.28,0,.14,.12,4.24,ink);
      box(x,-.35,0,.046,.05,1.3,amber);
    }
    // Painted unit number on the left pier.
    const stroke=(x,z,w,h)=>box(x,-.285,z,w,.022,h,'#f6ebce');
    for(const x of [-5.3,-4.58])stroke(x,1.57,.18,1.63);
    for(const z of [1.57,3.02]){stroke(-4.94,z,.82,.18);stroke(-3.87,z,.87,.18);}
    stroke(-3.87,2.29,.87,.18);stroke(-3.53,2.31,.18,.78);stroke(-4.22,1.59,.18,.78);
    for(const z of [.74,1.54]){
      drum(6.28,-13,z,.334,12.49,rust,16);
      for(let i=0;i<6;i++){
        const y=-12.7+i*2.35;
        drum(6.28,y,z,.405,.115,'#742819',16);
        drum(6.28,y+.05,z,.412,.022,zinc,16);
        box(6.28,y+.37,.32,.085,.13,z-.22,ink);
      }
    }
    for(const s of [-1,1]){
      const x=s*2.28;
      box(x,1,.003,.078,29,.005,amber);
      box(s*2.93,1,.002,.18,29,.005,ink);
      for(let j=-24;j<32;j++)box(s*2.93,j*.5,.008,.185,.028,.005,zinc);
      for(let j=0;j<5;j++){
        const y=1+j*3.4;
        solid(s*6.27,y,.56,.66,7.98,stone);
        box(s*1.4,y,5.75,.22,1.62,.06,warm,'lamps');
        box(0,y,6.43,13,.29,.42,steel);
      }
    }
    for(let i=-6;i<=8;i++)box(0,i*2,.001,13.5,.019,.002,steel);
    for(const x of [-1.55,1.55])box(x,1,.001,.017,29,.002,steel);
    for(const r of [1.94,1.54,.88,.58])drum(-4.12,2.98,2.51,r,.14,'#478780',32,r-.09);
    drum(-4.12,2.69,2.51,.47,.14,ink);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      drum(-4.12+1.88*Math.cos(a),2.94,2.51+1.88*Math.sin(a),.047,.07,zinc,6);
    }
    rail(-6.25,2.74,.48,4.19,0);rail(-2.06,2.74,.48,0,4.5);
    box(0,8.2,5.4,12.9,.56,.62,amber);box(.8,8.2,3.7,.052,.09,1.7,ink);
    drum(.8,8.13,3.55,.22,.15,steel,16,.13);
    for(let i=0;i<9;i++)box(-5.2+i*1.3,16.76,.18,1.25,.08,4.3,i===4?paint:stone);
    // Repeat/service modules on the return side of the wall.
    for(const sign of [-1,1]){
      const x=sign*3.46;
      box(x,.29,0,.4,.22,7.9,steel);
      box(x,.422,2.53,.32,.11,.64,ink);
      box(x,.50,2.59,.18,.14,.46,warm,'lamps');
      for(let i=0;i<5;i++)box(x,.59,2.59+.103*i,.26,.037,.025,steel);
      for(let i=0;i<3;i++)box(x+sign*(.32+.09*i),.34,.06,.047,.065,6,ink);
      for(let i=0;i<5;i++){
        const y=1.3+i*3.37;
        box(sign*2.23,y,5.98,.156,3.38,.21,steel);
        box(sign*1.43,y,5.85,.39,1.88,.17,ink);
        box(sign*5.8,y,2.75,.41,.27,.15,warm,'lamps');
      }
    }
    for(let j=0;j<6;j++){
      const x=-5.5+2.2*j;
      box(x,16.53,1.85,.86,.34,.14,warm,'lamps');
      box(x-.66,16.56,0,.19,.27,6,ink);
    }
    box(0,.52,4.33,2.7,.16,.09,warm,'lamps');
    // Low-poly headland beyond the edge rail.
    box(-10,-11,-2.55,64,62,.22,'#27526c');
    for(let i=0;i<35;i++){
      const x=-25+i*1.55;
      crag(x,-34+Math.sin(i*.67)*1.73,Math.max(-1.7,4.2*Math.sin(i*.18+2.95)+.86*Math.cos(i*.98)+1.15),2.24);
    }
    for(let i=0;i<90;i++)box(Math.sin(19*i)*16,-15-i*.185,-2.31,.48+.36*Math.cos(i),.073,.025,zinc);
    rail(-6.7,-13.72,0,13.27,0);
    drum(-2.65,-13.68,.68,.42,.16,rust,24,.259);
    drum(-2.65,-13.511,.68,.41,.022,'#e86539',24,.27);
    for(const sign of [-1,1])box(-2.65+sign*.344,-13.49,.61,.161,.04,.136,white);
    function crag(x,y,h,r){
      const v=(i,t)=>{
        const a=i*Math.PI/4,rad=r*(1-.21*t+.13*Math.cos(3*a+x));
        return [x+rad*Math.cos(a)+.16*t,y+rad*Math.sin(a),-3+(h+3)*t/2+.42*Math.sin(a*3+y)];
      };
      for(let i=0;i<8;i++){
        for(let t=0;t<2;t++){
          face([v(i,t),v(i+1,t),v(i,t+1)],steel);
          face([v(i,t+1),v(i+1,t),v(i+1,t+1)],'#3f4b59');
        }
        face([v(i,2),v(i+1,2),[x,y,h+.4]],zinc);
      }
    }
    for(let i=0;i<20;i++){
      crag(-8.8-i*1.5,4.32+i*.76,1.6+6*Math.exp(-i*.18)+1.29*Math.cos(i*.81),2.6);
      crag(9.18,-13+i*1.45,6+i*.21+1.65*Math.sin(i*.75),2.23);
    }
    for(let i=0;i<16;i++)crag(-13.3+Math.sin(i*4.2)*2,-13+i,-1.28+Math.sin(i*.97),1.3);
    for(let i=0;i<42;i++)box(-10-5*Math.cos(i*7),-14+i*.74,-2.31,.42+.3*Math.sin(i*4),.04,.02,zinc);
  }
  box(0,0,0,.43,.36,1.41,amber,'proxy');
  box(0,0,1.43,.29,.29,.3,white,'proxy');
  const views=[
    {name:'Apron',at:[-1.5,-19.5,3.7],look:[.05,0,2.94],yfov:.82},
    {name:'Portal',at:[1.46,-5.42,1.63],look:[-.69,3.5,1.98],yfov:.96},
    {name:'Stair',at:[-2.7,-10.8,4.6],look:[4.45,-6,2.74],yfov:1.13},
    {name:'Landing',at:[-5.68,-1.77,rise+1.55],look:[3,-1.12,rise+.95],yfov:1.03},
    {name:'Inside',at:[1.33,5.74,1.62],look:[0,-1,1.64],yfov:1.06}
  ];
  const entities=[['Ash',0,-5.95],['Reed',stairX,toe-1.15]].map(([id,x,y],i)=>({
    id,pilotable:!i,rule:{type:'walk'},body:{type:'figure-rig',figure:'worker'},
    transform:{pos:[x,y,0],heading:Math.PI/2}
  }));
  return {kind:'controllable',figures:{worker:{hero:{cast:'male',register:'lowpoly'}}},entities,faces,
    participantWorld:{version:1,bounds:[-6.66,6.67,-13.65,16.72],blocks,views,lamps,sunIntensity:sun,
      floorGroup,
      ...(detail?{sky:{zenith:'#263959',horizon:'#ac8490',ambient:[.16,.22,.33]},
        finishes:[{group:floorGroup,roughness:.25,finish:'aggregate'},{group:'concrete',roughness:.83,finish:'aggregate'},{group:'shutter',roughness:.47,metallic:.32,finish:'paintedMetal'},
          {group:'lamps',emission:[6,2.7,.72]},{group:'iron',metallic:.44,finish:'paintedMetal',roughness:.46}]}:{}),proxyGroup:'proxy',pool:[-2.26,2.26,-3.6,-1.52],flight:{groups,direction:'+y'},
      gate:{group:'shutter',lift:4.2,initialGap:gap}}};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
  const detail=process.argv[3]!=='gray';
  writeFileSync(process.argv[2],recipeFile({ref:detail?'reach02':'gray02',title:'North Reach · Unit 02',
    manifest:northReach({detail})},version),{flag:'wx'});
}
