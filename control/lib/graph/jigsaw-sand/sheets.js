// Adapted from the Sticker Sheet Runner's row-major contract and Sticker Batch.
// Keep slots stable across repairs. Never infer image order from the rig.
import {checkBlock,foreground} from './field.js';
import {validateAssembly} from './compile.js';

export function compileSheet({file,cards,style='',key='alpha',palette=[],columns,rows,pixels=512,gutter}){
  if(!Array.isArray(cards)||!cards.length||cards.length>16)throw Error('Use 1–16 cards per sheet');
  columns??=Math.ceil(Math.sqrt(cards.length));
  rows??=Math.ceil(cards.length/columns);
  gutter??=Math.ceil(.12*pixels);
  if(![columns,rows,pixels,gutter].every(Number.isSafeInteger)||columns<1||rows<1||
     columns*rows>16||columns*rows<cards.length||pixels<32||columns*rows*pixels*pixels>16777216||
     gutter<1||2*gutter>=pixels)throw Error('Invalid sheet geometry');
  if(typeof file!=='string'||!file.trim()||!['alpha','blue'].includes(key)||typeof style!=='string'||
    !Array.isArray(palette)||palette.some(c=>!/^#[a-f0-9]{6}$/i.test(c)))throw Error('Check sheet file, direction, key and palette');
  const ids=new Set();
  const slots=cards.map(({id,subject},i)=>{
    if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{0,48}$/i.test(id)||ids.has(id)||typeof subject!=='string'||!subject.trim())
      throw Error('Every slot needs a unique id and subject');
    ids.add(id);
    const x=i%columns,y=Math.floor(i/columns);
    return {id,subject,row:y+1,column:x+1,crop:[x*pixels,y*pixels,pixels,pixels],safeInset:gutter};
  });
  const width=columns*pixels,height=rows*pixels;
  const background=key==='blue'?'solid cobalt blue (#0018ba)':'transparent';
  const prompt=[
    'Make ONE '+width+' by '+height+' PNG sheet on a '+background+' background. Use an invisible grid of '+rows+' rows and '+columns+' columns of equal square cells.',
    'Exactly '+slots.length+' separate parts. One centered orthographic front view per occupied cell unless another view is specified. Use consistent soft lighting, clear silhouettes and at least '+(100*gutter/pixels).toFixed(1)+'% empty margin on each edge.',
    style,palette.length?'Shared palette '+palette.join(', ')+'.':'',
    ...slots.map(s=>'Row '+s.row+', column '+s.column+' — '+s.subject+'.'),
    'Keep all remaining cells empty. No assembled preview, duplicates, labels, frames, grid lines, scenery or cast shadows.'
  ].filter(Boolean).join('\n');
  return {version:1,file,width,height,key,slots,prompt};
}

export function planSheets(plan){
  validateAssembly(plan);
  if(!Array.isArray(plan.sheets))throw Error('Expected a sheets array');
  const sheets=plan.sheets.map(compileSheet),files=new Set(),slots=new Map();
  for(const sheet of sheets){
    if(files.has(sheet.file))throw Error('Duplicate sheet file '+sheet.file);
    files.add(sheet.file);
    for(const s of sheet.slots){
      if(slots.has(s.id))throw Error('Duplicate sheet slot '+s.id);
      slots.set(s.id,{file:sheet.file,crop:s.crop,key:sheet.key,slot:s.id});
    }
  }
  const recipe=structuredClone(plan);
  delete recipe.sheets;
  const used=new Set();
  for(const name of new Set(plan.rig.map(n=>n.part))){
    const part=recipe.parts[name];
    if(part.block)continue;
    checkBlock(part,part.spacing??plan.spacing??5);
    if(!part.front)part.front={slot:name};
    for(const layer of [part,part.stages?.mass,part.stages?.structure]){
      if(!layer)continue;
      for(const view of ['front','side','back']){
        const ref=layer[view];
        if(!ref||ref.file)continue;
        if(!slots.has(ref.slot))throw Error('Missing sheet slot for '+name+'.'+view);
        used.add(ref.slot);
        layer[view]={...slots.get(ref.slot),...(ref.flip?{flip:true}:{})};
      }
    }
  }
  // Entirely replaced sheets require no file and no image request.
  const active=sheets.filter(s=>s.slots.some(v=>used.has(v.id)));
  for(const sheet of active){
    for(const slot of sheet.slots)slot.used=used.has(slot.id);
  }
  return {recipe,sheets:active};
}

// Find a nearby empty run on both sides of a proposed cut. Never erase
// foreground or split touching pieces to make an invalid sheet pass.
export function fitCuts(sheet,data){
  const {width,height,key,slots}=sheet;
  const size=slots[0].crop[2],columns=width/size;
  const crops=slots.map(s=>s.crop.slice());
  const maxShift=Math.floor(.1*size);
  for(let i=0;i<slots.length;i++){
    for(const horizontal of [true,false]){
      const j=i+(horizontal?columns:1);
      if(j>=slots.length||(!horizontal&&j%columns===0))continue;
      const a=crops[i],b=crops[j],axis=horizontal?1:0,other=1-axis;
      const edge=b[axis],start=Math.min(a[other],b[other]);
      const end=Math.max(a[other]+a[other+2],b[other]+b[other+2]);
      const empty=k=>{
        for(let v=start;v<end;v++)if(foreground(data,4*(horizontal?k*width+v:v*width+k),key))return false;
        return true;
      };
      if(empty(edge-1)&&empty(edge))continue;
      const pad=Math.min(4,slots[i].safeInset);
      const clear=k=>{
        for(let delta=-pad;delta<pad;delta++)if(!empty(k+delta))return false;
        return true;
      };
      for(let d=1;d<=maxShift;d++){
        const shift=clear(edge-d)?-d:clear(edge+d)?d:0;
        if(!shift)continue;
        a[axis+2]+=shift;
        b[axis]+=shift;
        b[axis+2]-=shift;
        break;
      }
    }
  }
  return crops;
}
