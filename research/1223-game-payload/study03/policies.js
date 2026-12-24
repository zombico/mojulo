function choose(v,m,mode){
 const p=demo(v,m),h=v.hero,g=v.marks[v.shot]
 if(mode===1)return {...p,rx:0,ry:0}
 if(mode===2)return {...p,rx:p.lx,ry:p.ly}
 if(mode===3||mode===4||mode===5||mode===6){
 if(dist(h,g)<g.r-.1){
 if(mode===6&&!v.other&&m.station!==v.shot){m.station=v.shot;return {rx:-h.x/7,ry:-h.y/7,a:true}}
 if(mode===5)return {...p,lx:0,ly:0,a:true}
 const a=v.other?Math.atan2(v.other.y-h.y,v.other.x-h.x):h.angle+.10
 return {lx:0,ly:0,rx:Math.cos(a),ry:Math.sin(a),a:true}
 }
 return {...p,rx:mode===3?p.lx:0,ry:mode===3?p.ly:0}
 }
 return p
}
