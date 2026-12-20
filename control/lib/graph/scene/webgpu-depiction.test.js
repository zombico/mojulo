import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {drawings,withDepiction} from './webgpu-depiction.js';
import {webgpuPage} from './webgpu-page.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';
import {pigmentWGSL,depictionWGSL} from './depiction-wgsl.js';

it('covers all seven graphics responsibilities and reuses the house pigment shader',()=>{
  const pcb=JSON.parse(readFileSync(new URL('../../../../docs/Engine-4-PCB.json',import.meta.url)));
  const roles=pcb.sections.find(s=>s.id==='G').modules;
  expect(roles).toHaveLength(7);
  expect(drawings.map(p=>p.id)).toEqual(['clay','challenger','painterly']);
  for(const plan of drawings){
    for(const {id} of roles)expect(plan[id]).toBeTruthy();
    expect(plan.form).toBe('shared');
  }
  expect(depictionWGSL).toContain(pigmentWGSL);
  expect(()=>withDepiction('')).toThrow('Missing depiction hook');
});

it('changes only the viewer, leaving the entire embedded pack equal to 02F',async()=>{
  async function exportStudy(enabled){
    const manifest=reachMatter();
    manifest.participantWorld.independentStudy=true;
    if(enabled)manifest.participantWorld.depictionStudy=true;
    const {bytes}=await webgpuPage({ref:'study02',title:'Study',manifest});
    const html=bytes.toString();
    return {html,pack:html.split(')(...')[1].split(');')[0]};
  }
  const a=await exportStudy(false),b=await exportStudy(true);
  expect(a.html).not.toContain('const drawPlans=');
  expect(b.html).toContain('const drawPlans='+JSON.stringify(drawings));
  expect(b.html).toContain(pigmentWGSL);
  expect(b.html).toContain('o.restMark=p*I.s.xyz;');
  expect(b.pack.length).toBeGreaterThan(10000);
  expect(a.pack===b.pack).toBe(true);
},60000);
