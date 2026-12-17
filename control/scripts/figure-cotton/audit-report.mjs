import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function assess(row) {
  if(row.error) return {...row,status:'error'};
  const review=[...row.review];
  if(row.edges.nonManifold || row.edges.reversed) review.push('cloth edge topology');
  for(const [field,label] of [['nearSkinPixels','skin'],['nearOuterPixels','inner layer'],['stretched','stretch']]) {
    const worst=row.poses.reduce((a,b)=>a[field]>=b[field]?a:b);
    if(worst[field]>=(field==='stretched'?100:8)) review.push(label+' · '+worst.name+' ('+worst[field]+')');
  }
  return {...row,review,status:review.length?'review':'no flags'};
}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function compareFits(rows) {
  const results=rows.map(assess);
  const groups=new Map();
  for(const row of results) {
    if(!Number.isFinite(row.waistWidthMm)) continue;
    const key=row.id.replace(/-(slim|regular|relaxed)$/,'');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(row);
  }
  for(const group of groups.values()) {
    if(!group.some(r=>r.id.endsWith('-slim')) || !group.some(r=>r.id.endsWith('-relaxed'))) continue;
    const widths=group.map(r=>r.waistWidthMm);
    const spread=Math.max(...widths)-Math.min(...widths);
    for(const row of group) {
      row.waistSpreadMm=Number(spread.toFixed(3));
      if(spread<5) {
        row.review.push('waist spread below 5 mm');
        row.status='review';
      }
    }
  }
  return results;
}
export function report(dir,rows,load) {
  const results=compareFits(rows);
  const scope='Fixed outfits, before viewer effects. Upper measurements show extra circumference in cm before and after fitting. Sleeves use the upper-arm ring or short hem. Hip ease compares taut wraps around the garment and body at the same rest height. Targets are design values. The fitter limits how much it takes in to preserve clearance. Upper stretch covers the main shirt, vest, jacket and sleeve panels. Knee stretch counts trouser leg edges whose resting midpoint is within 14 cm of knee height. Seat stretch counts the subset of stretched edges on the shared hip seam. Waist width spans the top within 12 mm of the navel. Depth counts are visible pixels in a 288 × 384 view. Skin or inner top up to 5 mm in front of cloth prompts review at 8 pixels. Base panel counts the subset of inner top pixels belonging to a separate shirt or base layer. Clearance counts cloth within 2 mm in front of skin. Stretch counts cloth edges over 5 mm that grew by more than 50%, flagged at 100 edges. These are review cues. Open hems and overlapping limbs can contribute.';
  writeFileSync(join(dir,'Wardrobe-Mesh.json'),JSON.stringify({scope,results},null,2));
  const cards=results.map(r=>{
    const head='<h2>'+escape(r.id.split('-').join(' · '))+'</h2>';
    if(r.error) return head+'<p>'+escape(r.error)+'</p>';
    return '<article>'+head+'<p>'+escape(r.applied.join(' / ')||'Original construction')+'　·　'+r.triangles.toLocaleString('en-US')+' triangles　·　'+Math.round(r.bytes/1000)+' kB packed'+(r.waistWidthMm?'　·　'+r.waistWidthMm.toFixed(1)+' mm at waist':'')+'</p>'+
      (r.layerFit?'<p>'+Object.entries(r.layerFit).map(([key,m])=>
        (key==='vest'?'Waistcoat':'Jacket')+' · '+m.before+' → '+m.after+' of '+m.samples+' sampled points inside the layer below at rest · max lift '+m.maxMm+' mm').join('<br>')+'</p>':'')+
      (r.upperCm?'<p>'+Object.entries(r.upperCm).map(([k,m])=>
        ({bust:'Chest',waist:'Waist',armR:'Right sleeve',armL:'Left sleeve'})[k]+' '+m.before+' → '+m.ease+' cm').join('　·　')+'</p>':'')+
      (r.hipCm?'<p>Hip · '+r.hipCm.body+' cm body / '+r.hipCm.cloth+' cm garment / '+r.hipCm.ease+' cm ease'+(r.fabricEase?' (previously '+r.fabricEase.before+' cm, target '+r.fabricEase.target+' cm)':'')+'</p>':'')+
      '<img alt="Rendered poses" src="data:image/png;base64,'+load(r.id).toString('base64')+'">'+
      '<div>'+r.poses.map(p=>'<b>'+escape(p.name)+'</b>').join('')+'</div>'+
      '<p class="flags">'+escape(r.review.join('　 /　 ')||'No flags')+'</p>'+
      '<details><summary>Pose measurements</summary><table><tr><th>Pose<th>Skin<th>Inner top<th>Base panel<th>Clearance<th>Stretch<th>Upper stretch<th>Seat stretch<th>Knee stretch</tr>'+
      r.poses.map(p=>'<tr><td>'+p.name+'<td>'+p.nearSkinPixels+'<td>'+p.nearOuterPixels+'<td>'+(p.underlayerPixels??'–')+'<td>'+p.nearClothPixels+'<td>'+p.stretched+'<td>'+(p.upperStretch??'–')+'<td>'+p.seatStretch+'<td>'+(p.kneeStretch??'–')+'</tr>').join('')+'</table></details></article>';
  }).join('');
  writeFileSync(join(dir,'Wardrobe-Audit.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Wardrobe audit</title><style>
  body{background:#101d28;color:#ecf5f8;font:15px/1.5 system-ui;margin:4vw auto;max-width:1080px;padding:0 3vw}
  article{margin:28px 0;background:#192b39;padding:20px;border-radius:12px}h2{margin:0;text-transform:capitalize}img,table{width:100%}
  div{display:flex;text-align:center}b{flex:1}p{color:#b4cbd6}small,summary{color:#99e6d2;letter-spacing:.08em}summary{cursor:pointer}.flags{color:#f3c89a}table{text-align:left}
  </style><small>MOJULO　 /　 FIT REVIEW</small><h1>Wardrobe audit</h1><p>${scope}</p>${cards}`);
}
