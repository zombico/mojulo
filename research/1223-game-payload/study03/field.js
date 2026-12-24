function init(seed=1){
  let rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let polar=(r,a)=>({x:r*Math.cos(a),y:r*Math.sin(a)});
  rand();rand();let start=rand()*2*Math.PI, dir=rand()<.5?-1:1;
  let marks=[0,1,2].map(i=>({...polar(6.45,start+dir*i*2*Math.PI/3),r:1.28}));
  let pillars=[0,1,2].map(i=>({...polar(1.94,start+Math.PI+i*2*Math.PI/3),r:.97}));
  let hero={x:marks[0].x,y:marks[0].y,angle:start-Math.PI};
  let other={...polar(4.9,start-dir*(.93+rand()*.69)),angle:start};
  other.angle=Math.atan2(hero.y-other.y,hero.x-other.x);
  return {hero,other,pillars,marks,shot:0,t:0,charge:0,end:'',speed:2.25+.42*rand(),side:0};
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function clearLine(a,b,c,margin=0){
 let dx=b.x-a.x,dy=b.y-a.y;
 let u=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(a.x+dx*u-c.x,a.y+dy*u-c.y)>c.r+margin;
}
function frame(s){
 let h=s.hero,o=s.other,cos=((o.x-h.x)*Math.cos(h.angle)+(o.y-h.y)*Math.sin(h.angle))/(dist(o,h)||1);
 if(cos<Math.cos(Math.PI*50/180)||s.pillars.some(c=>!clearLine(h,o,c)))return 0;
 return cos>=Math.cos(Math.PI/12)?2:1;
}
function moveBody(a,x,y,s){
 a.x+=x;a.y+=y;
 let d=Math.hypot(a.x,a.y);
 if(d>8.64){a.x*=8.64/d;a.y*=8.64/d}
 for(let c of s.pillars){
  let r=c.r+.36,l=dist(c,a);
  if(l<r){a.x=c.x+(a.x-c.x)*r/l;a.y=c.y+(a.y-c.y)*r/l}
 }
}
function tick(s,p={}){
 if(s.end)return;
 s.t++;
 let h=s.hero,o=s.other,x=p.lx||0,y=p.ly||0,l=Math.max(1,Math.hypot(x,y));
 if(Math.hypot(p.ry||0,p.rx||0)>.15)h.angle=Math.atan2(p.ry||0,p.rx||0);
 moveBody(h,x/l/15,y/l/15,s);
 let heading=Math.atan2(h.y-o.y,h.x-o.x);
 let obstacle=s.pillars.filter(c=>!clearLine(o,h,c,.359)).sort((a,b)=>dist(a,o)-dist(b,o))[0];
 if(obstacle){
  let axis=Math.atan2(obstacle.y-o.y,obstacle.x-o.x);
  if(s.block!==obstacle)s.side=Math.sin(heading-axis)>0?1:-1;
  heading=axis+s.side*(Math.asin(Math.min(1,(obstacle.r+.36)/dist(o,obstacle)))+.018);
 }
 s.block=obstacle;
 o.angle=heading;
 moveBody(o,Math.cos(heading)*s.speed/60,Math.sin(heading)*s.speed/60,s);
 if(dist(h,o)<=.72){s.end='Touched';return}
 let m=s.marks[s.shot];
 if(p.a&&Math.hypot(x,y)<.08&&dist(h,m)<=m.r&&frame(s)===2){
  if(++s.charge>=42){
   s.shot++;s.charge=0;
   if(s.shot===3)s.end='Three portraits';
  }
 }else s.charge=0;
 if(s.t>=1440&&!s.end)s.end='Dusk';
}
function view(s){
 let f=frame(s),inside=s.shot<3&&dist(s.hero,s.marks[s.shot])<=s.marks[s.shot].r;
 return {hero:{...s.hero},other:f?{...s.other}:null,pillars:s.pillars.map(c=>({...c})),marks:s.marks.map(c=>({...c})),shot:s.shot,
 status:s.end||(inside?(f===2?(s.charge?'Exposing…':'Stand still + hold A'):'Center the figure'):'Reach circle '+(s.shot+1)),
 meters:[{name:'Exposure',value:s.charge/42},{name:'Daylight',value:1-s.t/1440},{name:'Portraits',value:s.shot/3}],
 done:!!s.end};
}
function demo(v,m){
 if(v.done)return {};
 let h=v.hero,g=v.marks[v.shot],p={lx:0,ly:0,rx:0,ry:0,a:false,b:false,x:false,y:false};
 if(v.other){m.last=v.other;m.miss=0}
 else m.miss=(m.miss||0)+1;
 let a=m.last?Math.atan2(m.last.y-h.y,m.last.x-h.x):h.angle;
 if(m.miss>30)a=h.angle+.10;
 p.rx=Math.cos(a);p.ry=Math.sin(a);
 let d=dist(h,g);
 if(d<g.r-.1&&v.other){p.a=true;return p}
 let goal=g;
 if(d<g.r-.1&&m.miss>10){
  let sign=Math.floor(m.miss/60)%2?-1:1;
  goal={x:g.x-sign*g.y*.17,y:g.y+sign*g.x*.17};
 }
 let l=Math.max(.15,dist(h,goal));
 p.lx=(goal.x-h.x)/l;p.ly=(goal.y-h.y)/l;
 return p;
}
