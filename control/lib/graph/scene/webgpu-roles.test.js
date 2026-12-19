import {it,expect} from 'vitest';
import {roleBindings,directions} from './webgpu-roles.js';
import {depiction,ensemble,roles} from './depiction.js';
import {webgpuPage} from './webgpu-page.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';

it('combines the resolver planes without changing an unselected role',()=>{
  const {choices,selected,weights}=directions();
  expect(selected).toEqual(ensemble);
  expect(weights).toEqual(depiction(ensemble));
  for(const role of roles)for(const id of Object.keys(choices)){
    const plan={...ensemble,[role]:id};
    expect(roles.flatMap(r=>choices[plan[r]][r])).toEqual(roles.flatMap(r=>depiction(plan)[r]));
  }
  expect(()=>directions({cast:'anime'})).toThrow('Unsupported');
  expect(()=>directions({sky:'sculpt'})).toThrow('Unknown');
});

it('binds proxies with cast and rejects missing or shared groups',()=>{
  const scene={participants:[{rows:[0],proxyRows:[1]}],materials:['actor','proxy','lamp','floor'].map(name=>({name})),
    meshes:[0,1,2,3].map(material=>({material})),draws:[0,1,2,3].map(first=>({first,count:1,mesh:first}))};
  expect(roleBindings(scene,['lamp'])).toEqual([0,0,1,2]);
  expect(()=>roleBindings(scene,['missing'])).toThrow('Missing');
  expect(()=>roleBindings(scene,['proxy'])).toThrow('Mixed');
  scene.draws[1].count=2;
  expect(()=>roleBindings(scene,[])).toThrow('Mixed');
});

it('keeps all packed assets identical to 02H and installs only the role controls',async()=>{
  const manifest=reachMatter();
  const walk=manifest.participantWorld;
  walk.independentStudy=walk.depictionStudy=true;
  const page=async()=>(await webgpuPage({ref:'study02',title:'Study',manifest})).bytes.toString();
  const old=await page();
  walk.roleDepiction={props:['iron','rim','lamps','shutter']};
  const html=await page();
  const pack=s=>s.split(')(...')[1].split(');')[0];
  expect(pack(html).length).toBeGreaterThan(10000);
  expect(pack(html)===pack(old)).toBe(true);
  expect(html).toContain('let w=u.planes[role]');
  expect(html).toContain('let w=u.planes[3]');
  expect(html).toContain('Uf[89] = stats.worldTick / 60;');
  expect(html).not.toContain('const drawPlans=');
},60000);
