import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build,signature,query} from './index13.mjs';
import assert from 'node:assert/strict';
export const arms={P:'names',Q:'source',R:'source',S:'names',T:'names',U:'source'};
export const tasks=[
 'Sky Tide Gate version B. What depth argument fixes the lighthouse base in its construction call?',
 'Sky Tide Gate. How many seconds does an uninterrupted automatic deck traversal from the start take? Cite the time update.',
 'Sky Tide Gate. In the geometry audit what transverse spacing in metres separates the five footway sample tracks? Cite the offset formula.',
 'Earth. What maximum vertical gap in metres still counts a ground cell toward the ledge bearing area? Cite the area accumulation condition.',
 'Earth. In the crossing solver at what tick does the west seat fixture schedule the terrain edit? Cite its configuration.',
 'Earth. At what world coordinate does the tilted rock layer pivot? Cite the datum adjustment for the site centre.'
];
const read=f=>readFileSync(f,'utf8');
export function makeHost(id,index) {
  assert.ok(arms[id]);
  const full=arms[id]==='source',search=query(index,full),files=index.files;
  const clip=s=>s.slice(0,170);
  let calls=0,locked=false;
  return ([op,a,...rest])=>{
    if(locked) return 'Closed';
    if(op==='start')return tasks.map((t,i)=>[i+1,t]);
    if(op==='submit'&&rest.length===5&&[a,...rest].every(s=>s==='?'||/^\d+:\d+:-?[\d.]+$/.test(s))) {
      locked=true;return 'Recorded';
    }
    if(calls>=20) return 'Budget exhausted';
    calls++;
    if(op==='find') {
      const hits=search(rest.join(' ')).filter(({id})=>a==='all'||files[id].path.startsWith(a+'/'));
      return hits.slice(0,5).map(({id,at})=>[id,files[id].path,at,clip(files[id].lines[at-1]??'metadata only')]);
    }
    const f=files[a];
    if(!f) return 'Unknown file';
    if(op==='read') {
      const n=Math.max(1,Number(rest[0]??1));
      return f.lines.slice(n-1,n+11).map((l,i)=>[i+n,clip(l)]);
    }
    if(op==='links')return f.refs.slice(0,12).map(([n,j])=>[n,j,files[j].path]);
    if(op==='outline')return f.tags.slice(0,60);
    return 'Invalid operation';
  };
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [id,...cmd]=process.argv.slice(2),root=process.env.STUDY13??'/tmp/p13';
  const index=build(root);
  assert.deepEqual(signature(index),JSON.parse(read('freeze13.json')));
  const h=makeHost(id,index),log=root+'/'+id+'.jsonl';
  if(existsSync(log))for(const line of read(log).trim().split('\n')) h(JSON.parse(line).cmd);
  const reply=h(cmd);
  appendFileSync(log,JSON.stringify({cmd,reply})+'\n');
  console.log(JSON.stringify(reply));
}
