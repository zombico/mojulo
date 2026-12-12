// Draw the silhouette in the lane (y,z), then give each armour panel thickness
// across the lane. Moving panels are split from the four main bones during rig packing.
function frame() {
  const parts = [];
  const put = (bone,kind,role,data) => parts.push({bone,kind,role,...data});
  const panel = (bone,x,w,role,points,bevel=.16) => put(bone,'panel',role,{x,w,points,bevel});
  const rod = (bone,from,to,r,role,vent=false) => put(bone,'pipe',role,{from,to,r,vent});
  const wheel = (bone,at,r,w,role,n=12) => put(bone,'wheel',role,{at,r,w,n});
  function hub(bone,s,x,y,z,r,colour='paint') {
    // Axle, machined race, dark recess and coloured spindle.
    for (const [i,role] of ['trim','metal','mouth',colour].entries()) {
      wheel(bone,[s*(x+(i?.09+i*.03:0)),y,z],r*[1,.8,.56,.3][i],i?.05:.22,role);
    }
  }
  return {parts,put,panel,rod,wheel,hub};
}

export function bulwark() {
  const {parts,put,panel,rod,hub}=frame();
  const hull=(w,role,points)=>panel('root',0,w,role,points);
  hull(1.48,'trim',[[-.86,.53],[.85,.53],[1,1.27],[.38,2.29],[-.59,2.38],[-1,1.6]]);
  hull(1.6,'paint',[[-.98,1.24],[.94,1.17],[.77,1.92],[.21,2.41],[-.73,2.28],[-1.05,1.82]]);
  hull(1.63,'accent',[[-.94,1.09],[1.01,1.04],[.96,1.2],[-.97,1.32]]);
  hull(1.42,'metal',[[-.6,2.15],[.44,2.18],[.4,2.59],[-.38,2.67]]);
  // Separate the overhanging helmet from the optical band and respirator.
  const helm=(w,role,points)=>panel('head',0,w,role,points);
  helm(1.16,'trim',[[-.52,2.42],[.66,2.33],[.86,2.57],[.77,3.03],[-.37,3.02]]);
  helm(1.19,'plate',[[.03,2.39],[.69,2.36],[.9,2.59],[.49,2.66]]);
  helm(1.38,'paint',[[-.62,2.84],[.98,2.99],[.56,3.29],[-.13,3.33],[-.55,3.16]]);
  helm(1.22,'accent',[[-.08,3.26],[.56,3.2],[.62,3.25],[-.13,3.33]]);
  panel('head',0,1.03,'eye',[[.65,2.76],[.855,2.7],[.88,2.89],[.62,2.91]],.05);
  panel('head',0,.81,'plate',[[.87,2.78],[.885,2.77],[.895,2.83],[.87,2.85]],0);
  for (let i=0;i<3;i++) rod('head',[-.34,.76+i*.055,2.42+i*.06],[.34,.76+i*.055,2.42+i*.06],.023,'mouth');
  for (const s of [-1,1]) {
    const arm=s>0?'armR':'armL';
    put('root','track','mouth',{at:[s*.72,0,.42],len:2.33,r:.42,w:.53});
    put('root','track','metal',{at:[s*.99,0,.42],len:2.14,r:.32,w:.04});
    for(const [i,y] of [-.72,0,.72].entries()) {
      const start=parts.length;
      hub('root',s,1.02,y,.41,.305);
      // One asymmetric alignment stripe makes the otherwise round hub legible in motion.
      panel('root',s*1.23,.02,'plate',[[y-.04,.49],[y+.04,.49],[y+.04,.68],[y-.04,.68]],0);
      for(const part of parts.slice(start)) part.motion='axle'+i;
    }
    panel('root',s*.74,.76,'paint',[[-1.19,.67],[1.19,.67],[.9,1.01],[-.79,1.09]]);
    for(let i=0;i<3;i++){
      const y=-.81+.24*i;
      panel('root',s*1.13,.03,'trim',[[y,.74],[y+.12,.74],[y+.25,.98],[y+.13,.98]],0);
    }
    rod('root',[s*.48,-.62,1.78],[s*.6,-1.02,2.6],.14,'metal');
    rod('root',[s*.6,-1.02,2.6],[s*.64,-1.12,2.79],.184,'trim',true);
    hub('head',s,.63,-.23,2.77,.235,'accent');
    // Wrap the eye around the temple so the tell reads from either side.
    panel('head',s*.52,.25,'eye',[[.15,2.79],[.74,2.68],[.85,2.91],[.34,2.9]],.08);
    panel('head',s*.653,.025,'plate',[[.48,2.82],[.77,2.76],[.8,2.84]],0);
    for(let i=0;i<3;i++){
      const z=1.43+i*.153;
      panel('root',s*.81,.045,'trim',[[-.85,z],[-.36,z],[-.26,z+.091],[-.78,z+.091]],0);
    }
    const shell=(w,role,points)=>panel(arm,s*1.08,w,role,points);
    rod(arm,[s*.55,.1,1.96],[s*1.12,.28,1.95],.25,'trim');
    shell(.49,'trim',[[.02,1.83],[.65,1.21],[1.04,1.57],[.51,2.25]]);
    rod(arm,[s*1.31,.42,1.95],[s*1.31,.94,1.43],.081,'metal');
    shell(.64,'paint',[[-.47,1.87],[.41,1.65],[.82,2.04],[.32,2.47],[-.21,2.41]]);
    hub(arm,s,1.41,.24,2.04,.342,'accent');
    shell(.59,'paint',[[.54,1.46],[.82,1.05],[1.24,1.14],[1.34,1.63],[.99,1.79]]);
    hub(arm,s,1.38,1.01,1.43,.245);
    for(const k of [-1,1]){
      const jaw=[[1.1,.1],[1.27,.39],[1.71,.31],[1.83,.08]];
      shell(.37,'metal',jaw.map(([y,h])=>[y,1.42+k*h]));
      parts.at(-1).motion=arm+(k>0?'Upper':'Lower');
    }
  }
  return Object.freeze(parts);
}

export function drake() {
  const {parts,panel,rod,hub,wheel}=frame();
  const spine=(w,role,p)=>panel('root',0,w,role,p);
  spine(1.01,'trim',[[-.68,1.53],[.33,1.48],[.61,2.87],[.05,3.51],[-.57,2.96]]);
  spine(1.3,'paint',[[-.81,1.71],[.2,1.49],[.46,1.94],[.07,2.39],[-.59,2.29]]);
  spine(1.13,'paint',[[-.59,2.72],[.39,2.39],[.83,3.04],[.29,3.43],[-.49,3.26]]);
  for(let i=0;i<4;i++){
    const y=.29+i*.081,z=2.04+i*.196;
    spine(.86,'plate',[[y-.31,z+.16],[y+.1,z],[y+.28,z+.2],[y-.05,z+.36]]);
  }
  rod('root',[0,-.13,2.98],[0,.32,3.81],.32,'metal');
  // The caudal spar passes through every overlapping tail cuff.
  const tail=[[-.41,1.92],[-.98,1.38],[-1.27,.88],[-1.54,.65],[-1.8,.69]];
  for(let i=1;i<tail.length;i++){
    const [a,b]=tail[i-1],[y,z]=tail[i],r=.34-i*.049;
    rod('root',[0,a,b],[0,y,z],r,'trim');
    for(const side of [-1,1]){
      wheel('root',[side*r*1.26,y,z],r*.59,.05,'metal',8);
      wheel('root',[side*(r*1.26+.03),y,z],r*.37,.025,'trim',8);
    }
    spine(r*2.45,'paint',[[a+r,b-r],[a+r,b+r],[y-r,z+r],[y,z-r]]);
  }
  spine(.25,'accent',[[-1.67,.62],[-1.91,.79],[-1.929,1.09],[-1.73,.82]]);
  const skull=(w,role,p)=>panel('head',0,w,role,p);
  skull(.89,'trim',[[-.24,3.71],[.83,3.39],[1.52,3.53],[1.34,3.85],[.29,4.2],[-.21,4.03]]);
  skull(.65,'trim',[[.22,3.44],[1.31,3.35],[1.13,3.51],[.34,3.74]]);
  parts.at(-1).motion='jaw';
  skull(.8,'plate',[[.28,3.44],[1.41,3.29],[1.57,3.42],[.49,3.64]]);
  parts.at(-1).motion='jaw';
  skull(.88,'paint',[[.74,3.69],[1.59,3.55],[1.51,3.82],[.86,3.94]]);
  skull(1.03,'paint',[[-.4,4.17],[.69,3.97],[1.15,3.99],[.37,4.31],[-.17,4.33]]);
  for(const s of [-1,1]){
    const arm=s>0?'armR':'armL';
    const leg=(w,role,p)=>panel('root',s*.59,w,role,p);
    panel('root',s*.696,1.05,'trim',[[-.69,0],[.95,0],[.71,.39],[-.18,.5],[-.61,.29]]);
    panel('root',s*.677,1,'paint',[[-.55,.21],[.86,.14],[.6,.48],[-.1,.66]]);
    for(const dx of [-.26,0,.26])panel('root',s*(.59+dx),.19,'plate',[[.61,.04],[1.21,.02],[.76,.31],[.54,.29]]);
    rod('root',[s*.57,-.3,.32],[s*.57,.31,1.34],.25,'trim');
    rod('root',[s*.84,-.4,.45],[s*.84,.06,1.28],.083,'metal');
    leg(.73,'paint',[[-.21,.45],[.33,.29],[.72,1.32],[.31,1.54],[-.04,1.02]]);
    leg(.47,'plate',[[.3,.38],[.55,.52],[.78,1.49],[.49,1.27]]);
    leg(.85,'paint',[[.15,1.13],[.59,1.49],[-.02,2.22],[-.67,2.29],[-.56,1.68]]);
    hub('root',s,1,.29,1.35,.28,'accent');
    hub('root',s,1,-.31,1.91,.32);
    for(let i=0;i<3;i++){
      const z=2.22+i*.158;
      panel('root',s*.55,.12,'metal',[[.03,z+.16],[.42,z],[.53,z+.09],[.12,z+.24]],.07);
    }
    panel('root',s*.97,.025,'accent',[[.12,.61],[.34,.58],[.48,1.1]],0);
    // Folded wing vanes share a driven pivot and sweep back like cooling blades.
    rod('root',[s*.37,-.31,2.76],[s*.48,-.95,3.43],.14,'metal');
    for(let i=0;i<3;i++){
      const y=-1.84+i*.059,z=4.15-i*.625;
      const fin=(x,w,role,p)=>panel('root',s*x,w,role,p);
      fin(.47,.23,'trim',[[-.45,2.83-i*.27],[-.81,3.53-i*.36],[y,z],[y+.31,z-.53]]);
      fin(.6,.07,'paint',[[-.61,3.09-i*.29],[-.84,3.53-i*.36],[y,z],[y+.4,z-.42]]);
      parts.at(-1).motion='fin'+i;
      fin(.644,.03,'accent',[[-.84,3.46-i*.36],[y+.1,z-.045],[y+.42,z-.27]],0);
      parts.at(-1).motion='fin'+i;
    }
    hub('root',s,.68,-.87,3.16,.21,'accent');
    const bracer=(w,role,p)=>panel(arm,s*.79,w,role,p);
    rod(arm,[s*.45,.01,3],[s*.8,.37,2.51],.18,'trim');
    bracer(.48,'paint',[[-.42,3.33],[.08,2.75],[.56,2.92],[.33,3.27]]);
    hub(arm,s,1,.15,3.05,.246,'accent');
    bracer(.42,'paint',[[.18,2.59],[.79,2.24],[1.06,2.54],[.65,2.73]]);
    bracer(.445,'accent',[[.32,2.58],[.73,2.44],[.81,2.51]],0);
    bracer(.46,'trim',[[.69,2.27],[.93,2.19],[1.13,2.51],[.99,2.61]]);
    for(const k of [-1,1])bracer(.22,'plate',[[.9,2.38+k*.04],[1.15,2.38+k*.29],[1.46,2.38+k*.16],[1.19,2.38+k*.06]]);
    const cheek=(x,w,role,p)=>panel('head',s*x,w,role,p);
    cheek(.38,.23,'accent',[[-.96,4.5535],[.28,4.16],[.16,3.94],[-.39,4.13]]);
    cheek(.46,.09,'eye',[[.29,3.99],[.89,3.94],[.76,3.78],[.46,3.85]],.05);
    cheek(.512,.02,'plate',[[.49,3.95],[.817,3.925],[.75,3.86]],0);
    cheek(.46,.17,'paint',[[-.25,3.52],[.36,3.48],[.74,3.71],[.17,3.91]]);
    hub('head',s,.55,.08,3.81,.22,'accent');
    for(const y of [.98,1.31])cheek(.41,.12,'plate',[[y,3.71],[y+.19,3.68],[y+.14,3.45]]);
  }
  return Object.freeze(parts);
}
