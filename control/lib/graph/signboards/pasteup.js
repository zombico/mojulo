// Wheatpaste sheets are printed once per design, then laid from the bottom
// left. Coordinates within one print are fractions of its paper size.
import { signInk } from './ink.js';

const paper='#f5edda';
function check(ok,message) {
  if(!ok) throw new Error('signboards: '+message);
}
export function sheetGrid({columns=6,rows=1}) {
  check(Number.isInteger(columns)&&Number.isInteger(rows)&&columns>0&&rows>0&&columns*rows<=32,
    'expected 1–32 sheets per pasteup');
  return {columns,rows};
}

function print(design,aspect) {
  const {text,detail='',background='#ff5635',ink='#181721',accent='#fff1cb',graphic='record'}=design;
  check([background,ink,accent].every(c=>typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c)),'invalid poster colour');
  check(['record','burst','stairs'].includes(graphic),'unknown pasteup graphic');
  check(typeof text==='string' && /^[a-z0-9 ]{1,16}$/i.test(text) && text.trim() &&
    typeof detail==='string' && /^[a-z0-9 ]{0,24}$/i.test(detail),'use a title of 1–16 letters or digits and up to 24 for detail, including spaces');
  const art=[];
  const add=(fill,points,pass)=>art.push({fill,points,pass});
  const box=(fill,x,y,w,h,pass)=>add(fill,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],pass);
  function type(s,y,h,fill,pass){
    for(const tri of signInk(s.trim().toUpperCase(),86*aspect,h*100,y*100,h*94))
      add(fill,tri.map(([x,v])=>[.5+x/(100*aspect),v/100]),pass);
  }
  function disc(fill,r,pass){
    add(fill,Array.from({length:40},(_,i)=>[.5+r*Math.cos(i*Math.PI/20),.471+r*.65*Math.sin(i*Math.PI/20)]),pass);
  }
  box(paper,0,0,1,1,0);
  box(background,.023,.016,.954,.968,1);
  type(text,.77,.19,ink,2);
  box(ink,.065,.745,.87,.009,2);
  box(ink,.065,.179,.87,.009,2);
  if(detail.trim()) type(detail,.047,.103,ink,2);
  else for(let i=0;i<24;i++) box(ink,.07+i*.036,.058,i%3?.009:.025,.08,2);
  if(graphic==='record'){
    disc(ink,.395,2);
    for(let i=0;i<4;i++){
      const r=.35-.043*i;
      disc(accent,r,3+i*2);
      disc(ink,r-.011,4+i*2);
    }
    disc(background,.161,11);
    disc(ink,.034,12);
  } else if(graphic==='burst'){
    for(let i=0;i<18;i++){
      const point=(j,r)=>[.5+r*Math.cos(j*Math.PI/9),.471+r*.62*Math.sin(j*Math.PI/9)];
      add(ink,[[.5,.471],point(i-.5,.235),point(i,.427),point(i+.5,.235)],2);
    }
    disc(accent,.156,3);
    for(const x of [.45,.55]) box(ink,x-.018,.433,.036,.078,4);
  } else {
    for(let i=0;i<7;i++){
      const x=.08+i*.108,y=.225+i*.044;
      add(ink,[[x,y],[x+.085,y],[x+.19,y+.216],[x+.105,y+.216]],2);
      add(accent,[[x,y],[x+.085,y],[x+.085,y-.022],[x,y-.022]],3);
    }
  }
  return art;
}

export function pasteupSheets(spec){
  const {columns,rows}=sheetGrid(spec);
  const {width=columns*.62,height=rows*.94,seed=1,wear=.6,overlap=.035,block=1,designs=[{}]}=spec;
  check(Number.isFinite(width)&&Number.isFinite(height)&&width>=.001&&height>=.001&&width<=1e6&&height<=1e6,'invalid pasteup size');
  check(Number.isSafeInteger(seed)&&Number.isFinite(wear)&&wear>=0&&wear<=1&&Number.isFinite(overlap)&&overlap>=0&&overlap<=.12,
    'expected integer seed, wear 0–1 and overlap 0–0.12');
  check(Number.isInteger(block)&&block>=1&&block<=32,'invalid repeat block');
  check(Array.isArray(designs)&&designs.length>=1&&designs.length<=8,'expected 1–8 designs');
  const w=width/(columns-(columns-1)*overlap),h=height/(rows-(rows-1)*overlap);
  check(w/h>=.2 && w/h<=4,'sheet aspect must be between 0.2 and 4');
  const prints=Array.from(designs,d=>{
    check(d && typeof d==='object' && !Array.isArray(d),'invalid design');
    return print({...spec,...d},w/h);
  });
  let state=seed>>>0;
  const rand=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const sheets=[];
  for(let i=0;i<columns*rows;i++){
    const row=Math.floor(i/columns), col=i%columns;
    const design=Math.floor(i/block)%prints.length;
    const art=prints[design].slice();
    const tilt=(rand()-.5)*wear*.043;
    if(wear){
      for(let k=0;k<wear*9;k++){
        const x=rand()>.5?1:0,y=.08+rand()*.84;
        art.push({fill:paper,pass:13,points:[[x,y],[x+(x?-1:1)*(.02+rand()*.067*wear),y+.009],[x,y+rand()*.052]]});
      }
      if(rand()<wear){
        const f=.04+rand()*.11;
        art.push({fill:'#b39e83',pass:14,points:[[0,0],[f,0],[0,f*.76]]});
        art.push({fill:paper,pass:15,points:[[0,f*.76],[f,0],[f,f*.76]]});
      }
    }
    // Fit tilted sheets inside the requested footprint. Adjacent sheets
    // get distinct depth ranges, including their ink and folded edges.
    const t=Math.abs(tilt), sx=(w-t*h)/(1-t*t), sy=(h-t*w)/(1-t*t);
    const cx=w*(.5+col*(1-overlap)),cy=h*(.5+row*(1-overlap));
    const faces=art.map(({fill,points,pass})=>({
      fill,depth:Math.min(w,h)*(.00045+(col+2*row)*.00064+pass*.000038),
      points:points.map(([u,v])=>[cx+(u-.5)*sx-(v-.5)*sy*tilt,cy+(v-.5)*sy+(u-.5)*sx*tilt])
    }));
    sheets.push({design,faces});
  }
  return {width,height,sheets};
}

export function pasteupSvg(spec){
  const {width,height,sheets}=pasteupSheets(spec);
  const scale=1000/height, n=v=>+(v*scale).toFixed(3);
  const out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n(width)+' 1000">'];
  for(const {design,faces} of sheets){
    out.push('<g data-design="'+design+'">');
    // One compound path per contiguous ink colour avoids antialiasing
    // seams between adjacent glyph triangles.
    let last, path=[];
    function flush(){
      if(path.length) out.push('<path fill="'+last+'" d="'+path.join('')+'"/>');
      path=[];
    }
    for(const {fill,points} of faces){
      if(fill!==last) flush();
      last=fill;
      const [[a,b],[c,d],[e,f]]=points;
      const ordered=(c-a)*(f-b)<(d-b)*(e-a)?points.slice().reverse():points;
      const coords=ordered.map(([x,y])=>[n(x),n(height-y)]).join(' ');
      path.push('M'+coords+'Z');
    }
    flush();
    out.push('</g>');
  }
  return [...out,'</svg>',''].join('\n');
}
