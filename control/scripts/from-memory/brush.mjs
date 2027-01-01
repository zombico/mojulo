// A loaded flat brush. Strands share the gesture but carry different amounts
// of colour. Shorter hairs break up the ends and the outside skips on the paper.
import { streamOf } from '../../lib/graph/city/plan/dice.js';

export function canvas(width, height, ground, seed, scale = 1, deposit) {
  const w = width * scale, h = height * scale;
  const rgb = new Uint8ClampedArray(w*h*3);
  const paper = streamOf(seed,'paper');
  const color = hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16));
  const base = color(ground), tooth = new Float32Array(w*h);
  for (let k=0;k<w*h;k++) {
    tooth[k] = paper();
    for (let c=0;c<3;c++) rgb[k*3+c] = base[c] + (tooth[k]-.5)*16;
  }
  let count = 0;
  function stroke(hex, width, opacity, points, tip = .55) {
    const rnd = streamOf(seed, 'brush', count++);
    const col = color(hex);
    const n = points.length/2;
    const lengths = [0];
    for (let i=2;i<points.length;i+=2)
      lengths.push(lengths.at(-1) + Math.hypot(points[i]-points[i-2],points[i+1]-points[i-1]));
    const length = lengths.at(-1);
    const hairs = Math.max(3, Math.ceil(width*scale*2.25));
    const slant = (rnd()-.5)*.45;
    const bend = (rnd()-.5)*Math.min(width*.23,length*.09);
    const steps = Math.ceil(length*scale*1.85);
    // A fixed transverse axis keeps the bristles in order even on a bend.
    const angle = Math.atan2(points.at(-1)-points[1],points.at(-2)-points[0]);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let variation = 0;
    for (let j=0;j<hairs;j++) {
      const u = (j+.5)/hairs-.5;
      if (j%Math.max(2,Math.round(hairs/12))===0) variation = (rnd()-.5)*20;
      const tint = variation + (rnd()-.5)*10;
      const load = .67*opacity*(.56+.44*rnd())*(1-Math.pow(2*u,8)*.72);
      const offset = width*(slant*u+(rnd()-.5)*.065);
      const start = Math.floor(steps*rnd()*.048);
      const end = Math.ceil(steps*(1-rnd()*.075));
      let segment = 1;
      for (let s=start;s<end;s++) {
        const t=s/steps, d=t*length;
        while(segment<n-1 && lengths[segment]<d) segment++;
        const i=segment*2, f=(d-lengths[segment-1])/(lengths[segment]-lengths[segment-1]);
        const cross=width*u*(.82+.18*Math.sin(4*t))*(1-(1-tip)*t*t)+bend*4*t*(1-t);
        const x=Math.floor((points[i-2]*(1-f)+points[i]*f+offset*dx-cross*dy)*scale);
        const y=Math.floor((points[i-1]*(1-f)+points[i+1]*f+offset*dy+cross*dx)*scale);
        if (x<0||x>=w||y<0||y>=h) continue;
        const k=y*w+x, a=load*(.68+.32*tooth[k])*(1-.23*t);
        // An isolated layer needs the actual bristle coverage, including light paint.
        if (deposit) { deposit(k,col,a,tint); continue; }
        for (let c=0;c<3;c++) rgb[3*k+c]+=a*(col[c]+tint-rgb[3*k+c]);
      }
    }
  }
  return {w,h,rgb,stroke,count:()=>count};
}
