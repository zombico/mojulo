// Coordinates and network come from the saved project. Relief lines are decorative.
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const ink='#143f43', paper='#f7f0dc', gold='#ffb43e'
export function draw(s,a,rev,preview){
  const route=JSON.parse(a.route), pts=new Map(s.points.map((p,i)=>[p.id,{x:95+66*p.x,y:675-66*p.y,n:i+1}]))
  const height=Math.max(940,245+36*s.points.length)
  let out=`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="${height}" viewBox="0 0 1440 ${height}">
  <title>${esc(s.name)} · ${preview?'Forecast':'Saved'} · ${s.tide} m</title>
  <defs><clipPath id="field"><rect x="38" y="98" width="906" height="690" rx="10"/></clipPath>
  <pattern id="sea" width="48" height="18" patternUnits="userSpaceOnUse"><path d="M0 9q12 -5 24 0t24 0" stroke="#77b9b7" fill="none" opacity=".4"/></pattern></defs>
  <rect width="100%" height="100%" fill="${paper}"/><g font-family="DejaVu Sans,sans-serif" fill="${ink}">`
  function text(x,y,msg,size,color=ink,extra=''){
    out+=`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${extra}>${esc(msg)}</text>`
  }
  text(40,35,'COASTAL ATLAS    /    '+(preview?'FORECAST FROM':'SAVED')+'    R'+rev,14,ink,'letter-spacing="3"')
  text(38,79,s.name,Math.min(39,1250/s.name.length),ink,'font-family="DejaVu Serif,serif" font-weight="bold"')
  text(981,44,'WATER LEVEL',14,ink,'letter-spacing="3"')
  text(981,83,s.tide+' m',33)
  out+='<g clip-path="url(#field)"><rect x="38" y="98" width="906" height="690" fill="#176572"/><rect x="38" y="98" width="906" height="690" fill="url(#sea)"/>'
  for(let i=0;i<34;i++){
    const y=720-i*21
    const line=Array.from({length:101},(_,j)=>{
      const x=j*10
      return x+','+(y+17*Math.sin(x/99+i*.29)+8*Math.cos(x/41+i*.13)-16*Math.sin(x/290)).toFixed(1)
    }).join(' ')
    out+=`<polygon points="0,0 ${line} 1000,0" fill="${i<5?'#e0d9b8':i<13?'#c1cfaa':i<22?'#9ab999':'#79a790'}" stroke="${i===0?'#ffe6ac':'#547c64'}" stroke-width="${i===0?7:.6}" stroke-opacity=".5"/>`
  }
  const segments=new Set(route.slice(1).map((v,i)=>[v,route[i]].sort().join(':')))
  for(const layer of [0,1,2])s.paths.forEach(([u,v],i)=>{
    const p=pts.get(u),q=pts.get(v),open=a['open:'+i],lit=segments.has([u,v].sort().join(':'))
    if(layer===2&&!lit)return
    out+=`<path d="M${p.x} ${p.y}L${q.x} ${q.y}" stroke="${layer===0?ink:layer===2?gold:open?paper:'#b5362f'}" stroke-width="${layer===0?10:layer===2?6:5}" stroke-linecap="round" ${open?'':'stroke-dasharray="9 12"'}/>`
  })
  text(68,764,'S H O R E    /    S O U T H',14,paper)
  out+='</g>'
  text(980,122,'PLACES   /   ELEVATION',15,ink,'letter-spacing="2"')
  for(const p of s.points){
    const {x,y,n}=pts.get(p.id), dry=a['dry:'+p.id],color=dry?ink:'#ac352c',y2=128+n*36
    for(const [cx,cy,r] of [[x,y,20],[995,y2-5,14]]){
      out+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="${s.trip.includes(p.id)?gold:paper}" stroke-width="3"/>`
      text(cx,cy+5,n,14,paper,'text-anchor="middle" font-weight="bold"')
    }
    text(1022,y2,p.label,Math.min(17,410/p.label.length),color)
    text(1400,y2,(dry?'':'wet  ')+Number(p.z.toFixed(2))+' m',15,color,'text-anchor="end"')
  }
  text(40,828,route.length?'Walk   '+route.map(id=>pts.get(id).n).join(' → '):'No dry walk between '+s.trip.map(id=>pts.get(id).n).join(' and '),route.length>12?16:22)
  text(40,854,'Gold = walk and endpoints     ·     Dashed = closed     ·     Red = wet     ·     Relief is illustrative',15)
  const lines=['']
  for(const w of s.story.match(/\S{1,85}/g)){if(lines.at(-1).length+w.length>90)lines.push('');lines[lines.length-1]+=w+' '}
  lines.forEach((l,i)=>text(40,884+21*i,l,16))
  return out+'</g></svg>'
}
