// World-space survey figure. Boot sole at 0 m, crown at 1.75 m.
export function hiker(x,y){
  const v=[],boot=[.13,.09,.06],pants=[.12,.18,.2],coat=[.88,.34,.065],skin=[.68,.41,.24];
  function rings(col,rows){
    const point=([z,w,d,cx=0,cy=0],a)=>[x+cx+w*Math.cos(a),y+cy+d*Math.sin(a),z];
    for(let k=1;k<rows.length;k++)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      const p=point(rows[k-1],a),q=point(rows[k-1],b),r=point(rows[k],b),s=point(rows[k],a);
      const light=.83+.22*Math.cos(a+2);
      for(const t of [p,q,r,p,r,s])v.push(...t,-1,...col.map(c=>c*light),0);
    }
  }
  rings([.27,.26,.14],[[.007,.42,.21],[.007,0,0]]);
  for(const sign of [-1,1]){
    const l=sign*.113,d=.04*sign;
    rings(boot,[[0,.074,.14,l,d+.035],[.09,.076,.145,l,d+.035],[.16,.06,.07,l,d]]);
    rings(pants,[[.12,.064,.085,l,d],[.45,.079,.088,l,d],[.54,.077,.087,l,d+.018],[.94,.111,.127,l*.78]]);
    rings(skin,[[.73,0,0,sign*.267],[.76,.04,.045,sign*.267],[.89,.04,.05,sign*.26]]);
    rings(coat,[[.84,.048,.06,sign*.26],[1.12,.062,.074,sign*.255,-.04],[1.37,.077,.09,sign*.207],[1.435,0,0,sign*.167]]);
  }
  rings(coat,[[.84,0,0],[.86,.216,.153],[1.1,.18,.137],[1.35,.225,.15],[1.42,.21,.125],[1.49,.08,.087]]);
  rings(skin,[[1.45,.07,.075],[1.54,.08,.09],[1.62,.097,.114]]);
  rings(boot,[[1.53,.076,.074,0,-.034],[1.61,.105,.12],[1.704,.091,.1],[1.75,0,0]]);
  rings([.12,.25,.245],[[.98,.12,.065,0,-.163],[1.05,.157,.091,0,-.171],[1.34,.15,.095,0,-.172],[1.4,.113,.068,0,-.153],[1.41,0,0,0,-.15]]);
  rings([.42,.29,.15],[[1.07,.122,.022,0,-.251],[1.19,.123,.025,0,-.255],[1.204,0,0,0,-.25]]);
  return new Float32Array(v);
}

// Both samples share one centimetre axis, independent of viewport size.
export function bladeGuide(oldCm,newCm){
  const sample=(cm,x,label,ink)=>{
    const points=[];
    for(const side of [1,-1])for(let i=0;i<=100;i++){
      const t=side===1?i/100:1-i/100;
      const y=side*.225*cm*Math.sqrt(4*t*(1-t))*(.78+.20*Math.cos(31.416*t));
      points.push([x+t*cm*4,61+4*y]);
    }
    return '<polygon fill="'+ink+'" points="'+points.join(' ')+'"/><path stroke="#f7edb6" d="M'+x+' 61h'+cm*3.9+'"/><text x="'+x+'" y="12">'+label+' · '+cm.toFixed(1)+' cm</text>';
  };
  return '<svg role="img" aria-label="Median blades on the same scale" style="width:100%;max-width:710px;font:10px monospace;fill:#375240" viewBox="0 0 405 106">'+
    sample(oldCm,4,'Previous median','#a27144')+sample(newCm,211,'New median','#598447')+
    '<path d="M350 56v10m0-5h40m0-5v10" stroke="#375240"/><text x="354" y="49">10 cm</text></svg>';
}
