// +Y spin axis, azimuth measured from +Z toward +X, phase from +X toward +Z.
// The renderer uses a stylized sixth-power response for either magnetic pole.
export function alignment(phase, tilt, inclination, yaw) {
  const dot = Math.sin(tilt)*Math.sin(inclination)*Math.sin(phase+yaw)
    + Math.cos(tilt)*Math.cos(inclination);
  return Math.min(1,Math.abs(dot));
}

export const panel = `<style>
#plot{position:fixed;bottom:max(14%,100px);right:4%;width:min(360px,92vw);border:1px solid #ffffff38;border-radius:18px;background:#080d1dee;padding:16px;color:#d9e4fa}
#plot div{display:flex;align-items:center;justify-content:space-between;gap:9px}
#plot strong{color:#76e3f9;font:21px monospace}
#plot svg{display:block;width:100%;margin:10px 0 4px}
#plot button{padding:6px 11px;font-size:12px}#plot span{font:12px monospace}
#plot input{width:100%;margin:5px 0 12px;accent-color:#76e3f9}
.clean #plot{display:none}
@media(max-width:740px){#plot{bottom:145px;padding:10px}#plot svg{height:62px}#plot input{margin:0 0 5px}}
@media(max-height:580px){#plot{bottom:5px;right:2%;width:265px}body:not(.clean) footer{width:48%;left:2%}}
</style>
<section id="plot">
<div><small>POLE ALIGNMENT</small><strong id="reading"></strong></div>
<div><span id="current"></span><span style="color:#ffd295" id="baseline"></span></div>
<svg viewBox="0 0 320 100" preserveAspectRatio="none" role="img" aria-label="Absolute pole alignment over a full turn, from zero to one">
<path d="M0 4H320M0 50H320M0 96H320M80 4V96M160 4V96M240 4V96" fill="none" stroke="#374158"/>
<path id="live" fill="none" stroke="#76e3f9" stroke-width="2.5"/>
<path id="fixed" fill="none" stroke="#ffd295" stroke-width="2" stroke-dasharray="5 4"/>
<path id="cursor" stroke="white"/><circle id="dot" r="4" fill="#76e3f9" stroke="#060810"/>
</svg>
<div><span>0°</span><span id="phaseValue"></span><span>360°</span></div>
<input id="phase" type="range" aria-label="Rotation phase" min="0" max="360" step="0.1">
<div><button id="swap">Swap angles</button><button id="pin">Pin current</button><button id="peak">Find peak</button></div>
</section>`;

export function instrument($, signal, seek, change) {
  let pinned=35, previous='', current, peak;
  const rad=Math.PI/180;
  $('phase').oninput=e=>seek(+e.target.value*rad);
  $('swap').onclick=()=>{const next=pinned;pinned=current;change(next);};
  $('pin').onclick=()=>{pinned=current;change(current);};
  $('peak').onclick=()=>seek(peak);
  return (angle,tilt,yaw,phase)=>{
    current=angle;
    const key=[angle,tilt,yaw,pinned].join('/');
    if(previous!==key){
      previous=key;
      const path=i=>Array.from({length:321},(_,x)=>
        (x?'L':'M')+x+' '+(96-92*signal(x*Math.PI/160,tilt,i*rad,yaw)).toFixed(2)).join('');
      $('live').setAttribute('d',path(angle));
      $('fixed').setAttribute('d',path(pinned));
      $('current').textContent='Live '+angle.toFixed(1)+'°';
      $('baseline').textContent='Pinned '+pinned.toFixed(1)+'°';
      const turn=2*Math.PI;
      const a=((Math.PI/2-yaw)%turn+turn)%turn,b=(a+Math.PI)%turn;
      peak=signal(a,tilt,angle*rad,yaw)>=signal(b,tilt,angle*rad,yaw)?a:b;
    }
    const v=signal(phase,tilt,angle*rad,yaw);
    const x=phase/(2*Math.PI)*320;
    $('reading').textContent=v.toFixed(4);
    $('phaseValue').textContent='Phase '+(phase/rad).toFixed(1)+'°';
    $('phase').value=phase/rad;
    $('cursor').setAttribute('d','M'+x+' 0V100');
    $('dot').setAttribute('cx',x);
    $('dot').setAttribute('cy',96-92*v);
    return v;
  };
}
