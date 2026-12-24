function drive(v,m,k,t){
 const p={...(m.human||demo(v,m))},o=v.other,h=v.hero
 if(k===0)return p
 if(k===10){if(o){p.rx=p.ry=0;const a=ba(h,o);p.rx=Math.cos(a);p.ry=Math.sin(a)}return p}
 if(k===9){if(o)return p;if(t%12===0||!m.search)m.search=[p.rx,p.ry];[p.rx,p.ry]=m.search;return p}
 if(k===4){p.rx=p.lx;p.ry=p.ly;return p}
 if(k===5){p.x=p.y=false;return p}
 if(k===6){p.b=false;return p}
 if(k===7){p.b=false;p.x=false;return p}
 if(k===8){if(o){p.rx=0;p.ry=0}return p}
 if(t%12===0)m.aim=[p.rx,p.ry]
 ;[p.rx,p.ry]=m.aim
 if(o&&(k===2||k===3)){
 const a=ba(h,k===2?o:o.bell)
 p.rx=Math.cos(a);p.ry=Math.sin(a)
 }
 return p
}
