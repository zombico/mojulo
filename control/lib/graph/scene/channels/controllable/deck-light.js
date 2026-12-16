// One extra deck-only cue. The existing six world lights continue to carry
// muzzle flashes, projectiles, melee contacts, bursts and boss tells.
export function deckCue(pilot,time) {
  if (!pilot?.transform || pilot.gone || pilot.downed) return null;
  const [x,y,z]=pilot.transform.pos;
  const saber=pilot.rule?.starSaber, crush=pilot.crush;
  if (crush?.on) {
    const rule=pilot.rule.crush || {};
    const duration=Math.max(.2,rule.seconds || 1.6);
    const beat=duration*Math.max(.05,Math.min(.95,rule.beat || .45));
    const rise=Math.min(1,crush.t/beat);
    const tail=Math.max(0,1-Math.max(0,crush.t-beat)/(duration-beat));
    const flash=crush.burst ? Math.max(0,1-(crush.t-beat)/.26) : 0;
    const at=crush.at || pilot.transform.pos;
    return {pos:[at[0],at[1],at[2]+1.24],color:saber?0xff389c:0x805aff,
      reach:3+5*rise+3*flash,power:(.76*rise+1.25*flash)*tail*tail};
  }
  const level=pilot.rule?.buster?.levels?.[pilot.chargeLevel-1];
  if (pilot.busterOn && pilot.charging && level) {
    const fraction=Math.min(1,pilot.chargeLevel/pilot.rule.buster.levels.length);
    return {pos:[x,y,z+.94],color:level.color,reach:2.7+fraction,
      power:.12+.28*fraction};
  }
  if (saber && (pilot.ssDash || pilot.ssRise>0))
    return {pos:[x,y,z+.62],color:pilot.ssDash?0x60daff:0xff459d,reach:4.3,power:.85};
  if (saber && pilot.saberCharge>0)
    return {pos:[x,y,z+.91],color:0xff459d,reach:3.6,
      power:Math.min(1,pilot.saberCharge)*(.56+.11*Math.sin(time*19))};
  return null;
}

// The shader runs only on solid deck geometry. The streak follows the
// reflected direction in the lane, widened for brushed metal at grazing angles.
export function mountDeckLight(THREE,material,cue) {
  const source=new THREE.Vector4(), tint=new THREE.Color();
  material.deckLight=(shader,limit)=>{
    shader.uniforms.uDeckSource={value:source};
    shader.uniforms.uDeckTint={value:tint};
    const glsl=`
      uniform vec4 uDeckSource;
      uniform vec3 uDeckTint;
      vec3 metalLight(vec3 pos,vec3 tint,float reach,vec3 N,vec3 V) {
        vec3 delta=pos-vSlW;
        float d=length(delta);
        float fall=max(0.,1.-d/reach);
        vec3 L=delta/max(.001,d);
        float facing=max(dot(N,L),0.);
        vec3 reflected=reflect(-L,N);
        float polish=smoothstep(.32,.94,abs(N.z));
        float align=reflected.y-V.y;
        float streak=exp2(-16.*align*align)*max(0.,reflected.x+.35);
        float sheen=polish*facing*(.92+2.6*streak);
        // The outer lip receives a short wash even on its camera-facing side.
        float wash=(.33+.46*facing)*(.55+.45*abs(N.x));
        return tint*(fall*fall)*(wash+sheen);
      }
      vec3 deckGlow(vec3 base) {
        if(uSlN==0 && uDeckSource.w<=0.) return vec3(0.);
        vec3 N=normalize(cross(dFdx(vSlW),dFdy(vSlW)));
        vec3 V=normalize(cameraPosition-vSlW);
        vec3 sum=vec3(0.);
        for(int k=0;k<${limit};k++){
          if(k>=uSlN) break;
          sum+=metalLight(uSlP[k],uSlC[k],uSlR[k]*1.44,N,V);
        }
        if(uDeckSource.w>0.) sum+=metalLight(uDeckSource.xyz,uDeckTint,uDeckSource.w,N,V);
        float peak=max(sum.r,max(sum.g,sum.b));
        return sum/(1.+peak*.86)*(1.-.68*base);
      }
    `;
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',glsl+'void main() {');
  };
  return (p,time)=>{
    const light=cue(p,time);
    if(!light) { source.w=0; return; }
    source.set(...light.pos,light.reach);
    tint.setHex(light.color).multiplyScalar(light.power);
  };
}
