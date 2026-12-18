import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,rmSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {gripperStudy,drivePlan,checkStroke} from '../lib/graph/tooling/gripper.js';
import {MECH_LIB_SOURCE,MECH_LIB_VERSION} from '../lib/graph/scad/mech-lib.js';
import {loadManifold} from '../lib/graph/scene/manifold-union.js';
import {readMaster,toolingStl} from '../lib/graph/tooling/mould-io.js';

const args=process.argv.slice(2);
if(args.length!==2||args.includes('--help')){
  console.log('mojulo script gripper-study REQUEST.json NEW_DIR — expects composer report and master paths. Optional build requires OpenSCAD and manifold-3d.');
  process.exit(args.includes('--help')?0:2);
}
const [file,out]=args.map(s=>resolve(process.env.MOJULO_INVOKE_CWD||process.cwd(),s));
const sha=data=>createHash('sha256').update(data).digest('hex');
const files=new Map();
const save=(name,obj)=>files.set(name,JSON.stringify(obj,null,2)+'\n');
const data=path=>readFileSync(resolve(dirname(file),path));

async function build(study,row) {
  const s=study.settings,plan=drivePlan(row,s);
  const call=part=>plan.cuts.find(c=>c.part===part).call;
  const dir=mkdtempSync(join(tmpdir(),'mojulo-racks-'));
  try {
    const wasm=await loadManifold();
    if(!wasm)throw Error('Install manifold-3d to check geometry');
    const M=wasm.Manifold;
    function mesh(id,line){
      const src=join(dir,id+'.scad'),stl=join(dir,id+'.stl');
      const code=MECH_LIB_SOURCE+'\n'+line+';\n';
      files.set(id+'.scad',code);
      writeFileSync(src,code);
      execFileSync('openscad',['--export-format','binstl','-o',stl,src],{timeout:60000,stdio:'pipe'});
      return readMaster(wasm,readFileSync(stl));
    }
    const cube=(x,y,z,w,d,h)=>M.cube([w,d,h]).translate([x-w/2,y-d/2,z]);
    const [l,w]=s.base,h=s.face,t=s.floor;
    const r=row.radius+s.rackHeight;
    const gear=mesh('gear',call('spur-gear'));
    const rack=mesh('rack','translate(['+(-s.rackLength/2)+',0,'+h/2+']) rotate([-90,0,0]) '+call('rack'));
    const readLength=rack.boundingBox().max[0]-rack.boundingBox().min[0];
    if(Math.abs(readLength-s.rackLength)>.001)throw Error('Rack mesh length disagrees with travel model');
    const sx=(readLength+s.travel)/2+s.gap,sy=r+s.gap;
    let tray=cube(0,0,0,l,w,t+h).subtract(cube(0,0,t,2*sx,2*sy,h+1))
      .add(M.cylinder(t+h,s.axle/2,s.axle/2,80));
    // Three witness marks on the rails. Match the middle mark to the rack at rest.
    for(const x of [-s.travel/2,0,s.travel/2])
      tray=tray.subtract(cube(x,0,t+h-.6,.8,w+1,1));
    const parts={gear,rack:rack.subtract(cube(0,.6,h-.6,.8,1.4,1)),tray};
    const design={units:'mm',version:1,parts:[],instances:[],layouts:{assembly:{placements:[]}}};
    const put=(id,part,at,yaw=0)=>{
      design.instances.push({id,part});
      design.layouts.assembly.placements.push({id,at,yaw});
    };
    put('tray','tray',[0,0,0]); put('gear','gear',[0,0,t],90);
    put('low','rack',[0,-r,t]); put('high','rack',[0,r,t],180);
    for(const [id,body] of Object.entries(parts)){
      const bytes=toolingStl(body),source=id+'.stl';
      parts[id]=readMaster(wasm,bytes);
      files.set(source,bytes);
      design.parts.push({id,source,sha256:sha(bytes)});
    }
    const audit=checkStroke(row,s,parts);
    save('drive.json',{...audit,plan,mechLib:MECH_LIB_VERSION,design:row.name});
    save('design.json',design);
    save('bed.json',{units:'mm',design:'design.json',bed:[200,200,200],gap:4,margin:5});
  }finally{rmSync(dir,{recursive:true,force:true});}
}

try{
  const req=JSON.parse(readFileSync(file,'utf8'));
  const source=data(req.report),example=data(req.master);
  const model=JSON.parse(example);
  if(req.base!==undefined)model.base_size_mm=req.base;
  const study=gripperStudy(JSON.parse(source),model,req.options);
  save('screen.json',{...study,input:{report:sha(source),master:sha(example)}});
  if(req.build){
    const row=study.rows.find(r=>r.name===(req.build===true?study.choice:req.build));
    if(!row)throw Error('No screened candidate to build');
    await build(study,row);
  }
  mkdirSync(out);
  for(const [name,content] of files)writeFileSync(join(out,name),content);
  console.log(JSON.stringify({choice:study.choice,notice:study.notice}));
}catch(e){console.error('gripper-study: '+e.message);process.exitCode=1;}
