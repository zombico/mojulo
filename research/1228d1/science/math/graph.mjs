const mint='#60e6c9',amber='#ffbd72',rose='#ff90b1',white='#f0f4e9',dim='#afc6d0'
const fmt=(x,n=3)=>String(+x.toFixed(n)).replace('-','−')
function graph(axis,domain,values,xunit){
  const w=axis.clientWidth,h=axis.clientHeight
  const l=w<500?47:58,r=w-14,top=17,bottom=h-34
  const [a,b]=domain
  let min=Math.min(...values),max=Math.max(...values)
  if(max-min<1e-9){min-=1;max+=1}
  const raw=(max-min)/4,base=10**Math.floor(Math.log10(raw))
  const step=base*[1,2,2.5,5,10].find(z=>z>=raw/base-1e-9)
  min=Math.floor(min/step+1e-9)*step;max=Math.ceil(max/step-1e-9)*step
  const X=x=>l+(r-l)*(x-a)/(b-a)
  const Y=y=>bottom-(bottom-top)*(y-min)/(max-min)
  let out=''
  const rect=(x,y,dx,dy,fill,opacity)=>out+='<rect x="'+x+'" y="'+y+'" width="'+dx+'" height="'+dy+'" fill="'+fill+'" opacity="'+opacity+'"/>'
  const label=(x,y,str,c=dim,anchor='middle')=>out+='<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="monospace" font-size="'+(w<500?10:12)+'" text-anchor="'+anchor+'">'+str+'</text>'
  const line=(xy,c,width=1,dash='',opacity=1)=>out+='<polyline points="'+xy.map(([x,y])=>X(x).toFixed(2)+','+Y(y).toFixed(2)).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+width+'" stroke-dasharray="'+(dash||'none')+'" opacity="'+opacity+'" stroke-linejoin="round"/>'
  const dot=(x,y,c,size=4)=>out+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+size+'" fill="'+c+'" stroke="#102631" stroke-width="1.4"/>'
  const band=(x1,x2,c,opacity=.1)=>rect(X(x1),top,X(x2)-X(x1),bottom-top,c,opacity)
  const vertical=(x,c)=>line([[x,min],[x,max]],c,1.2,'4 4',.9)
  const grid=w<480?4:6
  for(let j=0;j<=grid;j++){
    const x=a+(b-a)*j/grid
    line([[x,min],[x,max]],'#213e49')
    label(X(x),bottom+22,fmt(x,2)+(j===grid?' '+xunit:''),dim,j===grid?'end':'middle')
  }
  for(let j=0;j<=Math.round((max-min)/step);j++){
    const v=min+j*step
    line([[a,v],[b,v]],Math.abs(v)<1e-8?'#68818a':'#27444e')
    label(l-9,Y(v)+4,fmt(v,4),dim,'end')
  }
  function strip(u,v,z,t){
    out+='<polygon points="'+[[u,0],[u,v],[z,t],[z,0]].map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="'+(v+t>=0?mint:rose)+'" opacity=".32"/>'
  }
  return {line,band,dot,vertical,strip,min,max,finish:()=>axis.innerHTML=out}
}
function turnGraph(axis,result,gap,model){
  const vals=[0,...result.paths.flatMap(h=>h.xy.map(r=>r[1])),...model.map(r=>r[1])]
  if(!result.paths.length&&!model.length)vals.push(-432,432)
  const g=graph(axis,[0,12],vals,'s')
  if(gap){
    g.band(gap.a.t,gap.b.t,amber,.1)
    g.vertical(gap.a.t,amber)
    g.vertical(gap.b.t,amber)
  }
  const many=result.paths.length>2
  result.paths.forEach((h,j)=>{
    const c=many?mint:j?amber:mint
    g.line(h.xy,c,many?1.6:3,'',many?.58:1)
    for(const [x,y] of h.xy)g.dot(x,y,c,many?3:4.6)
  })
  if(model.length)g.line(model,white,2,'5 5')
  if(!result.paths.length&&!model.length){
    g.line([[0,0],[12,432]],amber,2,'6 5')
    g.line([[0,0],[12,-432]],amber,2,'6 5')
  }
  g.finish()
}
function traceGraph(axis,s,reading,reference,a,b){
  const {x,y,tool}=s
  const g=graph(axis,[x[0],x.at(-1)],[...y,...(reference?.y??[]),...(tool==='area'?[0]:[])],s.xu)
  g.band(x[a],x[b],mint,.058)
  if(reference)g.line(reference.x.map((v,i)=>[v,reference.y[i]]),white,1.8,'5 5',.8)
  if(tool==='area'){
    for(let i=a+1;i<=b;i++){
      const points=[[x[i-1],y[i-1]],[x[i],y[i]]]
      if(y[i-1]*y[i]<0)points.splice(1,0,[x[i-1]-y[i-1]*(x[i]-x[i-1])/(y[i]-y[i-1]),0])
      for(let j=1;j<points.length;j++){
        const [u,v]=points[j-1],[z,t]=points[j]
        g.strip(u,v,z,t)
      }
    }
  }
  if(reading.marks){
    const {marks,level}=reading
    g.line([[x[a],level],[x[b],level]],amber,1.5,'5 4')
    if(tool==='width')g.band(...marks,amber,.17)
    marks.forEach(v=>g.vertical(v,amber))
  }
  g.line(x.map((v,i)=>[v,y[i]]),mint,2.6)
  for(const j of [a,b]){
    g.vertical(x[j],white)
    g.dot(x[j],y[j],white,4.5)
  }
  if(reading.marks)reading.marks.forEach(v=>g.dot(v,reading.level,amber,5))
  if(tool==='balance')g.line([[x[a],y[a]],[x[b],y[a]],[x[b],y[b]]],amber,2,'4 4')
  g.finish()
}
