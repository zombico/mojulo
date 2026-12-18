// Broadleaf material IDs are stable. Width is half the normalized blade card's width.
// Colours and proportions are art direction, not botanical measurements.
export const leafProfiles=Object.freeze({
  oak:       {name:'Oak',width:.277,mark:'Rounded lobes',summer:[.33,.49,.105],late:[.71,.32,.102]},
  maple:     {name:'Maple',width:.525,mark:'Five pointed lobes',summer:[.36,.55,.135],late:[.89,.123,.036]},
  birch:     {name:'Birch',width:.325,mark:'Double teeth',summer:[.52,.63,.158],late:[.97,.721,.063]},
  willow:    {name:'Willow',width:.095,mark:'Slender lance',summer:[.405,.565,.345],late:[.758,.637,.18]},
  beech:     {name:'Beech',width:.29,mark:'Pleated veins',summer:[.226,.435,.14],late:[.85,.422,.095]},
  rubberfig: {name:'Rubber fig',width:.25,mark:'Glossy blade',summer:[.081,.322,.208],late:[.154,.327,.108]}
});
export const leafNames=Object.keys(leafProfiles);
export function leafKind(name){
  const id=leafNames.indexOf(name);
  if(id<0)throw RangeError('Unknown broadleaf '+name);
  return 1.25+id/32;
}
const colourCases=Object.values(leafProfiles).map(({summer,late},i)=>
  'if(abs(species-'+i+'.0)<.4){green=vec3('+summer+');rust=vec3('+late+');}').join('\n');

// plantTris broadleaf pairs share the midrib, with a .25-length gap at the petiole.
// Replace the pair by one UV card without changing vertex count or the 32-byte stride.
export function leafCards(tris,name='oak'){
  const material=leafKind(name),span=leafProfiles[name].width*1.29/.56;
  const cards=[];
  for(let i=0;i<tris.length;i++){
    const t=tris[i];
    if(t.kind!=='leaf'){cards.push(t);continue;}
    const [base,left,tip]=t.p, next=tris[++i];
    if(next?.p[0]!==base||next.p[1]!==tip)throw Error('Expected paired broadleaf triangles');
    const right=next.p[2];
    const corner=(u,v)=>base.map((b,k)=>b+(v*1.29-.25)*(tip[k]-b)+u*span*(left[k]-right[k]));
    const a=corner(-1,0),b=corner(1,0),c=corner(1,1),d=corner(-1,1);
    const pigment=.72+.27*t.c[1]/140+.13*Math.sin(i*137);
    cards.push({p:[a,b,c],uv:[[-1,0],[1,0],[1,1]],pigment,material},
               {p:[a,c,d],uv:[[-1,0],[1,1],[-1,1]],pigment,material});
  }
  return cards;
}

// Shared fragment code. Screen derivatives soften the lobes at distance and
// suppress fine detail once veins would be narrower than a pixel.
export const blade=`
vec3 dx=dFdx(world);
vec3 dy=dFdy(world);
float pixel=max(fwidth(uv.x),2.0*fwidth(uv.y));
vec3 tangent=dx*dFdy(uv.y)-dy*dFdx(uv.y);
if(uv.z>0.0){
  float species=uv.w;
  float v=uv.y;
  float u=uv.x+.065*sin(v*6.28+uv.z*8.0)*v;
  float x=abs(u);
  float t=clamp((v-.14)/.86,0.0,1.0);
  float fine=1.0-smoothstep(.035,.25,pixel);
  float phase=5.1*t+.16*sin(t*7.0+uv.z*12.0)+.063*u;
  float lobe=cos(6.283*(phase-.42));
  float radius=pow(max(.0,4.0*t*(1.0-t)),.46)*(.66+.34*t);
  float edge=radius*(.86+(.08+.08*fine)*lobe)-x;
  float stem=.028-.015*v;
  float tooth=abs(fract(t*15.0)-.5)*2.0;
  float line=phase+.42-.46*x;
  float palm=0.0;
  float gloss=.16;
  float thin=.75;
  float corrugation=.095;
  float centre=.14;
  if(abs(species-1.0)<.4){
    // Five lobes around a single insertion. Angular radius is piecewise linear.
    centre=.308;
    float y=(v-centre)/.683;
    float a=atan2(x,max(.00001,abs(y)));
    if(y<0.0){a=3.141593-a;}
    float r=1.0- .27*clamp(a/.185,0.0,1.0);
    r+=.135*clamp((a-.185)/.12,.0,1.0)-.394*clamp((a-.305)/.21,.0,1.0);
    r+=.283*clamp((a-.515)/.08,.0,1.0)-.065*clamp((a-.595)/.11,.0,1.0);
    r+=.35*clamp((a-.705)/.18,.0,1.0)-.245*clamp((a-.885)/.135,.0,1.0);
    r+=.09*clamp((a-1.02)/.085,.0,1.0)-.35*clamp((a-1.105)/.194,.0,1.0);
    r+=.26*clamp((a-1.299)/.177,.0,1.0)-.141*clamp((a-1.476)/.139,.0,1.0);
    r+=.18*clamp((a-1.615)/.126,.0,1.0)-.321*clamp((a-1.741)/.263,.0,1.0);
    r-=.40*clamp((a-2.004)/.71,.0,1.0);
    float dist=length(vec2(x,y));
    edge=r-dist+.009*fine*sin(a*53.0)*sin(a*19.0);
    float axis=.874*clamp(floor(a/.874+.5),0.0,2.0);
    float off=abs(sin(a-axis))*dist;
    palm=(1.0-smoothstep(.002,.014,off))*smoothstep(.01,.07,x);
    line=dist*cos(a-axis)*6.1-off*4.3;
    thin=.97;
  }
  if(abs(species-2.0)<.4){
    edge=min(pow(t,.56)*1.74,pow(1.0-t,1.17)*1.29)-x;
    edge+=fine*(.046*tooth+.019*abs(sin(t*137.0)))*sin(3.14159*t);
    line=t*8.0-.83*x-.44*x*x;
    thin=1.14;
  }
  if(abs(species-3.0)<.4){
    edge=pow(max(.0,sin(3.141592*t)),.87)*(.96-.37*t)+.018*fine*tooth-x;
    line=18.0*t-1.7*x;
    stem*=1.64;
    thin=.95;
  }
  if(abs(species-4.0)<.4){
    edge=pow(max(.0,sin(3.141592*t)),.65)*(.98-.26*t)+.022*cos(50.0*t)-x;
    line=8.0*t-1.25*x+.2*x*x;
    corrugation=.22;
    gloss=.23;
  }
  if(species>4.5){
    edge=pow(max(.0,4.0*t*(1.0-t)),.48)*(.79+.22*t)-.09*smoothstep(.83,.99,t)-x;
    line=22.0*t-1.8*x+.8*x*x;
    stem*=1.34;
    thin=.27;
    gloss=.54;
  }
  if(v<.14 && abs(species-1.0)>.4){edge=-1.0;}
  if(edge<0.0 && (x>stem || v>.36)){discard;}
  vec3 n=normalize(cross(dx,dy));
  vec3 sun=normalize(vec3(-.63,controls.y,.78));
  vec3 viewDir=normalize(eye.xyz-world);
  n=n*sign(dot(n,viewDir));
  vec3 across=normalize(tangent);
  n=normalize(n+across*(.36*u+corrugation*sin(line*6.283)*x+.12*sign(u)));
  float facing=dot(n,sun);
  float through=max(0.0,-facing);
  float sheen=pow(max(0.0,dot(n,normalize(sun+viewDir))),24.0);
  float vein=abs(fract(line)-.5);
  float ribs=(1.0-smoothstep(.009,.037,vein))*(1.0-x);
  float mid=1.0-smoothstep(stem*.35,stem+.009,x);
  mid=max(mid,palm);
  float rim=1.0-smoothstep(.0,.039,edge);
  float ribs2=abs(fract(x*9.0-1.9*vein+sin(13.0*v)*.41)-.5);
  float network=(1.0-smoothstep(.0,.095,ribs2))*smoothstep(.03,.14,vein);
  float mottle=sin(9.0*u+11.0*v)*cos(21.0*v+4.0*u)+.55*cos(32.0*u-56.0*v);
  float tissue=.019*sin(47.0*phase+57.0*u)*sin(59.0*u+v*26.0)+.036*network;
  float roll=sin(6.283*line+2.0*u)*.075+.062*mottle+.13*u;

  vec3 green=vec3(.31,.52,.14);
  vec3 rust=green;
  ${colourCases}
  float maturity=smoothstep(.05,.94,controls.x+.13*mottle+.08*x);
  vec3 tint=mix(green,rust,maturity);
  float value=dot(c,vec3(.25,.65,.1))/.39;
  vec3 leaf=tint*value*(.59+.5*abs(facing)+.14*t+roll*fine);
  leaf+=vec3(.31,.21,.032)*thin*through*through+vec3(.84,.95,.85)*gloss*sheen;
  leaf+=fine*(vec3(.35,.29,.09)*(mid*.72+ribs*(.31+.14*thin)+rim*.29)+vec3(tissue));
  if(v<centre && x<stem){leaf=mix(vec3(.44,.36,.13),vec3(.49,.19,.07),maturity)+.15*vec3(1.0-x/stem);}
  result=mix(tint*value,leaf,1.0-smoothstep(20.0,42.0,distance(world,eye.xyz)));
}
`;
