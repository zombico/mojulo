// Each time marks the instant the jaws close. A slower last bite leaves
// room for a swallow and a reaction before returning to the backpack.
export const meals={
 chicken:{style:'gnaw',beats:[.67,1.14,1.8],scale:.61},
 burger:{style:'chomp',beats:[.83,1.71],scale:.61},
 pizza:{style:'chomp',beats:[.57,1.22,1.86],scale:.62},
 donut:{style:'nibble',beats:[.56,.89,1.39],scale:.54},
 apple:{style:'gnaw',beats:[.7,1.33,1.93],scale:.52},
 cookie:{style:'nibble',beats:[.51,.8,1.09,1.53],scale:.47},
 pretzel:{style:'nibble',beats:[.59,.96,1.31],scale:.52},
 corn:{style:'roll',beats:[.63,.86,1.09,1.32,1.55,1.78],scale:.65},
 hotdog:{style:'roll',beats:[.69,1.17,1.65],scale:.62}
};
function ease(a,b,t){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
}
export function bitePose(id,t,variant=0){
 const {style,beats,scale}=meals[id];
 const end=beats.at(-1),after=t-end;
 const roll=style==='roll',big=style==='chomp',single=style==='gnaw';
 const width=roll?.135:big?.31:single?.245:.15;
 let reach=0,open=0,blink=0,crunch=0,n=0;
 for(const at of beats){
  const d=t-at;
  if(d>=0)n++;
  reach=Math.max(reach,ease(-width,-.03,d)*(1-ease(.03,width,d)));
  open=Math.max(open,ease(-width,-.068,d)*(1-ease(-.043,.035,d)));
  blink=Math.max(blink,ease(-.09,0,d)*(1-ease(.045,.16,d)));
  crunch=Math.max(crunch,Math.sin(Math.PI*ease(-.035,.133,d)));
 }
 const swallow=ease(.16,.43,after)*(1-ease(.53,.88,after));
 const chew=Math.sin(Math.PI*ease(.06,.28,after));
 const hold=ease(0,.32,t)*(1-ease(.09,.5,after));
 const slide=roll?(.5-ease(beats[0]-.06,end,t))*.29:0;
 const side=variant%2?-1:1;
 const portion=1-.38*(n/beats.length);
 return {hold,side,slide,reach:roll?Math.max(reach,.79*hold):reach,
  open:open*(big?.7:single?.53:.36)+.23*chew,blink:Math.max(blink,.94*swallow),
  crunch,swallow,scale:scale*portion*ease(0,.24,t)*(1-ease(0,.125,after)),
  done:after>=.96,single,roll,big};
}

// Short dry snaps over a softer jaw closure. Generate on demand for offline builds.
export function crunchSamples(id,index,rate){
 const {style}=meals[id],soft=style==='chomp',small=style==='nibble';
 const clip=new Float32Array(Math.ceil(.154*rate));
 let seed=173+index*97,previous=0,low=0;
 for(let i=0;i<clip.length;i++){
  const t=i/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  low+=(noise-low)*Math.min(1,4900/rate);
  const snap=(noise-previous)*.17+low;
  previous=noise;
  const attack=Math.min(1,t*720);
  const crackle=Math.exp(-62*t)+.55*Math.exp(-142*Math.abs(t-.036))+.36*Math.exp(-102*Math.abs(t-.068));
  const pop=Math.sin(6.28318*(small?310:225)*t*(1-t*2.7));
  clip[i]=attack*((soft?.13:.31)*snap*crackle+.083*pop*Math.exp(-34*t));
 }
 return clip;
}
