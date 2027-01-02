// Static checks for the installed studio, the renderer and the artist's guide.
// Coverage, the ink reservoir, the camera and the course still need execution.
const bounds={work:64000000,min:48,max:1280,area:1048576,layers:16,marks:256,points:256};
const between=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const unit=x=>between(x,0,1);
export const color=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
const validSize=(w,h)=>[w,h].every(v=>Number.isInteger(v)&&between(v,bounds.min,bounds.max))&&w*h<=bounds.area;
const layerId=/^[a-z][a-z0-9_-]{0,48}$/i;
const frameKeys=['w','h','paper','seed','finish','layers','accent','camera','sample','fit','preflight'];
export const layerOffsetLimit=4096;
const layerKeys=['id','marks','opacity','offset','capacity'];
const markKeys=['tool','color','points','width','opacity','tip','spacing','dip'];
const costs={
  fill:(w,h,n)=>w*h+n*h,
  ink:(w,h,n,length)=>w*h+length*48,
  brush:(w,h,n,length,width)=>(length+1)*(width+2)*5,
  dots:(w,h,n,length,width,spacing)=>(length/spacing+1)*(width+2)**2*4
};
export function paintingGuide(w=640,h=360){
  return {
    fields:[...frameKeys],layer:[...layerKeys],mark:[...markKeys],tools:Object.keys(costs),limits:{...bounds},
    idPattern:layerId.source,ids:'Start each ID with a letter. Use letters, digits, _ or - without spaces. Keep at least two different points in a stroke and three points in a fill.',
    triangleFillsAlone:Math.floor(bounds.work/costs.fill(w,h,3)),at:[w,h],
    example:{id:'light',marks:[{tool:'brush',color:'#ffd878',width:4,points:[[8,12],[24,18]]}]},
    use:'Put editable parts in painting.layers with unique IDs. Use #rrggbb and distinct consecutive [x,y] points. A fill closes itself and costs the full canvas plus height per vertex. Hidden layers count too. Use brush for economical strokes.',
    plan:'Set painting.fit=true to remove repeated consecutive points and proportionally downsize if needed in the render call. Optional painting.preflight=true only checks work and paths without rendering. Use finish:0 for local edits. Reuse files.recipe.json and set only the chosen layer opacity to 0 to hide it. See get_sketch_vocab id word-painter.',
    accent:'Only for optional lighting advice, e.g. {x:0.8,span:0.05,blocked:[]}. Omit it for editable highlights. Use a layer ID instead.'
  };
}

function resize(spec,w,h,side){
  const k=side/Math.max(w,h);
  return {...spec,w:Math.round(w*k),h:Math.round(h*k),layers:spec.layers.map(l=>({
    ...l,...(l.offset?{offset:l.offset.map(v=>Math.round(k*v))}:{}),
    marks:l.marks.map(m=>({...m,points:m.points.map(p=>p.map(v=>v*k)),
      ...(m.tool==='fill'?{}:{width:Math.max(.5,(m.width??6)*k)}),
      ...(m.tool==='dots'?{spacing:Math.max(2,(m.spacing??8)*k)}:{})}))
  }))};
}

export function preparePainting(input){
  const problems=[];
  function fields(o,keys,where){
    if(!o||typeof o!=='object'||Array.isArray(o)){
      problems.push(where+' needs an object using '+keys.join(', '));
      return false;
    }
    for(const key of Object.keys(o))if(!keys.includes(key))
      problems.push(where+'.'+key+' is unknown. Use '+keys.join(', ')+
        (key==='parts'||key==='strokes'?'. Use layers containing {id,marks} for editable parts.':''));
    return true;
  }
  const raw=fields(input,frameKeys,'painting')?input:{};
  const {w=640,h=360,paper='#f2dfb9',seed=1,finish=0,layers=[],fit=false,preflight=false}=raw;
  if(typeof fit!=='boolean'||typeof preflight!=='boolean')problems.push('Use booleans for fit and preflight.');
  const sizeOK=validSize(w,h);
  if(!sizeOK)problems.push('Use integer sides '+bounds.min+'–'+bounds.max+' and at most '+bounds.area+' pixels.');
  if(!Number.isInteger(seed)||!between(seed,0,0xffffffff))problems.push('Use an unsigned 32-bit integer seed.');
  if(!color(paper))problems.push('Use #rrggbb for paper.');
  if(!unit(finish))problems.push('Use finish from 0 to 1.');
  if(raw.accent!==undefined){
    try{lightAdvice(raw.accent);}
    catch(e){problems.push(e.message+' Omit painting.accent for editable highlights. Use a layer ID instead.');}
  }
  const ids=new Set(),terms=[];
  let repeats=0;
  function path(m,where){
    if(!fields(m,markKeys,where))return m;
    const {tool='brush',points,width=6,opacity=1,tip=.55,spacing=8}=m;
    if(!color(m.color)||!unit(opacity)||!unit(tip))problems.push(where+' needs #rrggbb and opacity and tip in 0–1.');
    if(typeof tool!=='string'||!Object.hasOwn(costs,tool)||!between(width,.5,256)||!between(spacing,2,512)){
      problems.push(where+' needs '+Object.keys(costs).join(', ')+', width .5–256 and spacing 2–512.');
      return m;
    }
    if(tool==='ink'&&m.dip!==undefined&&!unit(m.dip))problems.push(where+' dip must be in 0–1.');
    if(!Array.isArray(points)||points.length>bounds.points||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(v=>between(v,-4096,4096)))){
      problems.push(where+' needs up to '+bounds.points+' [x,y] points in ±4096.');
      return m;
    }
    const clean=[];
    let length=0;
    for(const p of points){
      const prev=clean.at(-1);
      if(prev){
        const step=Math.hypot(p[0]-prev[0],p[1]-prev[1]);
        if(!step){repeats++;continue;}
        length+=step;
      }
      clean.push(p);
    }
    if(clean.length<(tool==='fill'?3:2))problems.push(where+' has too few points after removing repeats.');
    if(tool==='dots'&&(length/spacing>2000||width>48))problems.push(where+' needs a shorter dot trail, smaller dots or wider spacing.');
    terms.push((x,y,k)=>costs[tool](x,y,clean.length,length*k,Math.max(.5,width*k),Math.max(2,spacing*k)));
    return clean.length===points.length?m:{...m,points:clean};
  }
  function part(l,i){
    const name='layers['+i+']';
    if(!fields(l,layerKeys,name))return l;
    const {id,marks,opacity=1,offset=[0,0],capacity=32000}=l;
    if(typeof id!=='string'||!layerId.test(id)||ids.has(id))
      problems.push(name+' needs a unique ID starting with a letter, up to 49 letters, digits, _ or -.');
    ids.add(id);
    if(!unit(opacity)||!Array.isArray(offset)||offset.length!==2||!offset.every(v=>Number.isInteger(v)&&Math.abs(v)<=layerOffsetLimit))
      problems.push(name+' needs opacity 0–1 and integer offset [x,y] in ±'+layerOffsetLimit+'.');
    if(!between(capacity,1,1e8))problems.push(name+' needs capacity 1–100000000.');
    if(!Array.isArray(marks)||!between(marks.length,1,bounds.marks)){
      problems.push(name+' needs 1–'+bounds.marks+' marks.');
      return l;
    }
    return {...l,marks:marks.map((m,j)=>path(m,name+'.marks['+j+']'))};
  }
  const valid=Array.isArray(layers)&&layers.length<=bounds.layers;
  if(!valid)problems.push('Use up to '+bounds.layers+' layers.');
  const cleaned=valid?layers.map(part):[];
  const charge=(x,y,k)=>terms.reduce((total,t)=>total+t(x,y,k),0);
  const work=sizeOK?charge(w,h,1):null;
  const over=work>bounds.work;
  let size=null;
  // Search integral long sides with a rounded short side and monotone work.
  if(over){
    const side=Math.max(w,h);
    let lo=1,hi=side-1;
    while(lo<=hi){
      const mid=Math.floor((lo+hi)/2),k=mid/side,x=Math.round(w*k),y=Math.round(h*k);
      if(charge(x,y,k)<=bounds.work){
        if(validSize(x,y))size=[x,y];
        lo=mid+1;
      }else hi=mid-1;
    }
  }
  const canFit=!problems.length&&(!over||size!==null);
  const check={work,limit:bounds.work,marks:terms.length,repeats,size:[w,h],suggested:size,problems};
  if(fit===true&&canFit&&(repeats||over)){
    const normalized={...raw,layers:cleaned};
    delete normalized.fit;
    const result=preparePainting(over?resize(normalized,w,h,Math.max(...size)):normalized);
    result.check.adjustedFrom={size:[w,h],work,repeats};
    return result;
  }
  if(repeats)problems.push('Remove '+repeats+' consecutive duplicate point'+(repeats===1?'.':'s.'));
  if(over)problems.push('Painting exceeds the mark budget across all layers ('+Math.ceil(work)+' / '+bounds.work+'). '+
    (size?'Scale canvas and gestures to '+size.join(' × ')+'.':'Use fewer fills or shorter strokes.'));
  if((over||repeats)&&canFit)problems.push('Set painting.fit=true to apply these corrections.');
  check.ok=!problems.length;
  const spec={...raw};
  delete spec.fit;
  delete spec.preflight;
  return {spec,check};
}

export function requirePainting(input){
  const result=preparePainting(input);
  if(!result.check.ok){
    const p=result.check.problems;
    const summary=p.length<=10?p:[...p.slice(0,8),'See painting.preflight for all '+p.length+' issues.',...p.slice(-2)];
    throw Error(summary.join(' '));
  }
  return result;
}

// The manual resolves the same executable limits as a default placement.
export function paintingDescription(){
  const {at,limits,triangleFillsAlone}=paintingGuide();
  return 'Brushes and movable parts. Use sample "landing" with a recorded decision to project its first arrival. '+
    'Use painting.layers with id and marks. Set painting.fit=true to fit the shared budget while rendering or painting.preflight=true to check only. '+
    'At '+at.join(' × ')+' the '+limits.work+' units allow '+triangleFillsAlone+' triangle fills alone. '+
    'Up to '+limits.layers+' layers, '+limits.marks+' marks each. Use layer IDs without spaces and finish:0 for isolated edits.';
}

// Shrine Lite 04. A proposal for the paint layer only.
export function lightAdvice(accent) {
  const {x,span,blocked=[]}=accent??{};
  if(!Number.isFinite(x)||!Number.isFinite(span)||span<=0||x-span/2<0||x+span/2>1||
     !Array.isArray(blocked)||blocked.some(s=>!['left','right'].includes(s)))
    throw Error('Use a visible warm accent with normalized x and span. Reserve left or right with blocked.');
  if(span>.12 || Math.abs(.5-x)<.075) return {abstain:'The accent is broad or central.'};
  const side=x<.5?'right':'left';
  if(blocked.includes(side)) return {abstain:'That field is reserved.'};
  return {side,x:side==='left'?[.1,.3]:[.7,.9],y:[.12,.31],
    words:'Pool cool ambient light in the upper '+side+' and taper toward the warm accent.'};
}
