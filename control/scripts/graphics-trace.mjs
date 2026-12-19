// 02G · Inspect an exported pack as data. No browser, execution or scene-name rules.
// The routes below describe the current writer. A matched hook establishes a binding,
// not that its branch ran or a particular pixel changed. Supply capture evidence separately.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

export function graphicsTrace(html,query=''){
  const params=new URLSearchParams(query);
  const start=html.indexOf(')(...[[');
  const end=html.indexOf(');',start);
  if(start<0||end<0)throw Error('Missing standard embedded pack');
  const [values,keys]=JSON.parse(html.slice(start+5,end));
  const packs=new Map(keys);
  const scenes=[...packs.keys()].filter(k=>/^packs\/[^/]+\/scene\.json$/.test(k));
  if(scenes.length!==1)throw Error('Expected one scene');
  const s=JSON.parse(Buffer.from(values[packs.get(scenes[0])],'base64'));
  const viewer=html.slice(end);
  const routes=[];
  function add(id,cue,owner,inputs,packed,method,hooks,control,review){
    const missing=hooks.filter(h=>!viewer.includes(h));
    routes.push({id,cue,owner,inputs,packed,method,control,review,
      status:missing.length?'unresolved':'binding located',hooks,missing});
  }
  const w=s.participantWorld, tray=w?.apron;
  const finishes=[...new Set(s.materials.map(m=>m.surface?.finish).filter(Boolean))].sort();
  const lamps=s.lights?.length??0;
  if(w){
    add('pose','Where is the body relative to the gate?','participant-world.js · bindPose',
      ['people','gate','panels'],['rest transforms','rig and proxy rows','panel rows'],
      'Project current transforms before drawing and refreshing shadows.',['projectPose(walkers.revision)'],
      'L swaps the visible representation',['silhouette','occlusion','unchanged physical trace']);
    add('prints','Which wet steps are visible?','participant-viewer.js · steps',
      ['marks','time'],['trace uniform layout','sole shader'],
      'Select the last 32 marks. Project toe and heel and fade with age.',['marks.slice(-32)','let toe=','let heel='],
      'Inspect two revisions from one walk',['contact count and visible mark count are distinct']);
    if(finishes.some(f=>['aggregate','paintedMetal'].includes(f)))
      add('finish','Can the floor look damp without standing water?','participant-viewer.js · floor',
        ['world coordinates','surface normal','footprint of a pixel'],finishes.filter(f=>f!=='tray'),
        'Use procedural grain and patches to vary colour, normal and roughness. The aggregate film is artistic.',['let pores=','surfaceShift=','let film='],
        'materials=0 is a composite control',['tone','mirror','base shading','unchanged physical wetness']);
  }
  if(tray){
    add('surface','Where does standing water end?','tray-viewer.js · streamDepth / meshV',
      ['depth','grid transform'],[tray.nx+' × '+tray.ny+' water vertices','grid origin and cell size'],
      'Lift vertices from depth, discard fragments below 1 mm, derive a normal from slopes.',
      ['samples.set(w.depth,12)','o.world.z=basin','v.world.z<basin[2].x','cross(gx,gy)'],
      'Read two fixed ticks',['extent','normals','reflected light','physical threshold remains independent']);
    const fields=[...new Set(tray.liquids.flatMap(l=>Object.keys(l.look??{})))].sort();
    const stream=viewer.match(/function streamDepth\(\)\{[^}]*\}/)?.[0]??'';
    const reads=[...new Set(Array.from(stream.matchAll(/\blook\.([a-zA-Z]+)\b/g),m=>m[1]))].filter(f=>fields.includes(f)).sort();
    add('optics','Why is seawater this colour?','liquid-look.js → tray-viewer.js',
      ['report.liquid','depth','surface slope'],fields,'Look up the liquid ID and blend tint by depth. Roughness feeds the light response.',
      ['...look.tint,look.rough','rough=basin[1].w','mix(a,basin[1].xyz'],
      'No independent tint switch in this study',['reflected light','tone','liquid ID stays fixed']);
    routes.at(-1).lookFields={packed:fields,referenced:reads,withoutDirectReference:fields.filter(f=>!reads.includes(f))};
  }
  if(s.aisleRig && s.materials.some(m=>m.inspection)){
    add('contact','Why does a recess look worn?','webgpu-assembly.js → inspection-finish.wgsl',
      ['part-local position','normal W contact','pixel footprint'],['mesh attributes','inspection roles','material origins'],
      'The baked cavity term affects wear and paint loss as well as tonal separation.',
      ["QS.get('contact')",'clamp(v.k.x','+.18*cavity','let part_broken='],
      'contact=0',['recesses','oxidation mask','stamp survival']);
    add('ink','What keeps lettering attached?','webgpu-assembly.js → inspection-finish.wgsl',
      ['part origin','texture alpha','wear'],[s.materials.filter(m=>m.inspection&&m.tex).length+' textured material records'],
      'Composite the stamp through the role-specific damage mask.',['role==5.','tx.a*','mat.part.xyz'],
      'Translate the assembly and lock the camera',['registration','legibility','contact bake validity']);
  }
  if(lamps&&viewer.includes('const pointCount =')){
    add('occlusion','What blocks a local lamp?','webgpu-local-shadows.js · createLocalShadowMap',
      ['light transforms','caster poses'],[lamps+' local lights','caster geometry'],
      'Sample six depth faces per enabled point light.',['pointVisibility','createLocalShadowMap',"QS.get('localShadows')"],
      'localShadows=0',['light remains on','shadow receiver','reflected image']);
  }
  if(viewer.includes('const floorZ ='))add('mirror','What appears in the polished floor?','geocube.html · reflectedView',
    ['camera','reflective plane','lit scene'],['surface parameters','reflection pass'],
    'Render a reflected view when the material, FX, floor and camera conditions allow it.',
    ['if (stats.reflect) reflectedView(e)',"QS.get('reflect')"],'reflect=0',['eye height','finish','tone']);
  if(viewer.includes('const roomTone ='))add('tone','How are light values presented?','geocube.html · roomTone',
    ['lit colour','glow'],['postprocess shader'],
    'Apply the room response and default glow weighting to the composed image.',
    ["QS.get('tone')",'roomTone ?'],'tone=0',['glow weighting','entire frame']);
  // One control can invalidate several decisions. Leave hardware, camera and
  // per-fragment visibility unresolved until a capture supplies evidence.
  const blockedBy={materials:['finish','mirror','tone','contact','ink'],
    tone:['tone'],localShadows:['occlusion'],reflect:['mirror'],contact:['contact']};
  const affected={};
  for(const [flag,ids] of Object.entries(blockedBy)){
    if(params.get(flag)!=='0')continue;
    const present=ids.filter(id=>routes.some(r=>r.id===id));
    if(present.length)affected[flag]=present;
  }
  for(const route of routes){
    route.disabledBy=Object.keys(affected).filter(k=>affected[k].includes(route.id));
    route.eligibility=route.missing.length?'unknown':route.disabledBy.length?'disabled':'requires runtime check';
  }
  return {query:params.toString(),affected,schema:'mojulo.graphics-trace/0',sha256:createHash('sha256').update(html).digest('hex'),
    evidence:'Static bindings. Runtime eligibility and image effects require separate probes.',
    scene:scenes[0],inventory:{meshes:s.meshes.length,materials:s.materials.length,lamps,finishes,
      entries:[...packs.keys()].sort()},routes};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(graphicsTrace(readFileSync(process.argv[2],'utf8'),process.argv[3]),null,2));
