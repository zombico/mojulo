#!/usr/bin/env node
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {assemble} from '../lib/graph/jigsaw-sand/compile.js';
import {planSheets,fitCuts} from '../lib/graph/jigsaw-sand/sheets.js';
import {foreground} from '../lib/graph/jigsaw-sand/field.js';

const planning=process.argv[2]==='sheet';
const register=process.argv[2]==='register';
// Paths are the caller's: `mojulo script sand-build` runs this from the package root and says where it was called
// (MOJULO_INVOKE_CWD), as the other script commands read it; run as its own bin, that is the working directory.
const [given,givenOut,flag]=process.argv.slice(register||planning?3:2);
const from=process.env.MOJULO_INVOKE_CWD||process.cwd();
const source=given&&resolve(from,given),out=givenOut&&resolve(from,givenOut);
if((planning||register)&&out)throw Error('Expected one JSON file for sheet or register');
if(flag && !['--ladder','--packed'].includes(flag))throw Error('Expected --ladder or --packed');
if(!source||(!register&&!planning&&!out?.endsWith('.html')))throw Error('Usage: mojulo script sand-build sheet plan.json | … register plate.json | … plan.json result.html [--ladder|--packed] (also the mojulo-sand bin)');
const sourcePlan=JSON.parse(await readFile(source,'utf8')),root=await realpath(dirname(source));
const {recipe:plan,sheets:requests}=!register&&(planning||sourcePlan.sheets)
  ?planSheets(sourcePlan):{recipe:sourcePlan,sheets:[]};
if(planning){
  console.log(JSON.stringify(requests,null,2));
}
const dir=resolve(dirname(out??source),'.sand-cache');
if(!register&&!planning)await mkdir(dir,{recursive:true});
const safe=async name=>{
  const path=await realpath(resolve(root,name));
  if(!path.startsWith(root+sep))throw Error('Image or block outside recipe directory');
  return path;
};
const cache={
  async get(key){
    try{
      const {data,scores}=JSON.parse(await readFile(resolve(dir,key+'.json'),'utf8'));
      const bytes=Buffer.from(data,'base64');
      if(bytes.length&&!(bytes.length%16))return {bytes,scores};
    }catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}
  },
  async set(key,{bytes,scores}){
    await writeFile(resolve(dir,key+'.json'),JSON.stringify({data:bytes.toString('base64'),scores}));
  }
};
const sheets=new Map(),checked=new Map();
const layouts=new Map(requests.map(s=>[s.file,s]));
async function image({file,crop,slot}){
  const path=await safe(file);
  if(!sheets.has(path)){
    const sharp=(await import('sharp')).default;
    sheets.set(path,await sharp(path,{limitInputPixels:16777216}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true}));
  }
  const {data,info}=sheets.get(path);
  const layout=layouts.get(file);
  if(layout&&(layout.width!==info.width||layout.height!==info.height))
    throw Error(file+' expected '+layout.width+'x'+layout.height+', received '+info.width+'x'+info.height);
  if(layout&&slot&&!layout.cuts)layout.cuts=fitCuts(layout,data);
  if(layout&&slot)crop=layout.cuts[layout.slots.findIndex(v=>v.id===slot)];
  const [x,y,width,height]=crop??[0,0,info.width,info.height];
  if(![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<1||height<1||x+width>info.width||y+height>info.height)throw Error('Crop outside source '+file);
  const pixels=Buffer.alloc(width*height*4);
  for(let j=0;j<height;j++){
    const start=((y+j)*info.width+x)*4;
    data.copy(pixels,j*width*4,start,start+width*4);
  }
  if(slot&&layout&&!checked.has(slot)){
    const {safeInset,crop:nominal}=layout.slots.find(v=>v.id===slot);
    let count=0,margin=width;
    for(let i=0;i<width*height;i++){
      if(!foreground(pixels,4*i,layout.key))continue;
      const x=i%width,y=Math.floor(i/width);
      margin=Math.min(margin,x,y,width-1-x,height-1-y);
      count++;
    }
    const occupancy=count/(width*height);
    const warning=occupancy<.01?'empty or sparse':margin===0?'edge contact':margin<safeInset?'tight margin':null;
    checked.set(slot,{slot,file,nominal,crop,occupancy,margin,warning});
  }
  return {data:pixels,width,height};
}

async function build(recipe,target){
  const {html,report,payload}=await assemble(recipe,{image,block:async name=>readFile(await safe(name)),cache});
  if(checked.size)report.cells=[...checked.values()];
  await writeFile(target,html);
  if(flag==='--packed')await writeFile(target+'.actor.json',JSON.stringify(payload));
  await writeFile(target+'.json',JSON.stringify(report,null,2));
  console.log(target,report.grains,'drawn,',report.stored,'stored,',report.mounts,'mounts');
}
if(!planning&&requests.length){
  for(const sheet of requests)for(const slot of sheet.slots)if(slot.used)
    await image({file:sheet.file,slot:slot.id,crop:slot.crop});
  const invalid=[];
  for(const cell of checked.values()){
    if(cell.warning)console.warn(cell.file,cell.slot,cell.warning);
    if(cell.occupancy<.01||cell.margin===0)invalid.push(cell.slot);
  }
  if(invalid.length)throw Error('Repair these slots or override their views with local files: '+invalid.join(', '));
}
if(register){
  const {registerPlate}=await import('../lib/graph/face-acting/sand/registration.js');
  const result=await registerPlate(plan,await image(plan));
  console.log(JSON.stringify(result));
}else if(!planning&&flag==='--ladder'){
  for(const level of ['mass','structure']){
    const stage=structuredClone(plan);
    for(const p of Object.values(stage.parts)){
      if(p.block)continue;
      const step=p.spacing??stage.spacing??5;
      p.spacing=Math.min(20,step*(level==='mass'?2:1.4));
      if(level==='mass'){delete p.side;delete p.back;}
      p.gilded=false;
      Object.assign(p,p.stages?.[level]??{});
    }
    await build(stage,out.slice(0,-5)+'-'+level+'.html');
  }
}
if(!register&&!planning)await build(plan,out);
