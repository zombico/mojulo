function measure(snap) {
  "use strict";
  const tau=2*Math.PI, step=0.15, litresPerTurn=120;
  const round=x=>Math.round(x*100000)/100000;
  const seen=new Set(), points=[], missing=[];
  // Each line through the rim supplies the extremal coordinates of that
  // line's chord. Use both scan directions so even short arcs contribute.
  function fitRim(edge) {
    let pts=edge, x=0,y=0,R=0;
    for(let pass=0;pass<4;pass++){
      if(pts.length<80) return null;
      let u=0,v=0;
      for(const p of pts){u+=p[0]; v+=p[1];}
      u/=pts.length; v/=pts.length;
      let xx=0,xy=0,yy=0,xs=0,ys=0;
      for(const p of pts){
        const a=p[0]-u,b=p[1]-v,s=a*a+b*b;
        xx+=a*a; xy+=a*b; yy+=b*b; xs+=a*s; ys+=b*s;
      }
      const det=2*(xx*yy-xy*xy);
      if(det<0.05*(xx+yy)**2) return null;
      x=u+(yy*xs-xy*ys)/det;
      y=v+(xx*ys-xy*xs)/det;
      R=Math.sqrt((xx+yy)/pts.length+(x-u)**2+(y-v)**2);
      const tol=[6,2.5,1.3,1.3][pass];
      pts=edge.filter(p=>Math.abs(Math.hypot(p[0]-x,p[1]-y)-R)<tol);
    }
    if(pts.length<0.72*edge.length || R<30) return null;
    // Require coverage in every quadrant without depending on roll.
    let arc=0;
    for(const p of pts) arc|=1<<Math.floor(8*(Math.atan2(p[1]-y,p[0]-x)/tau+1)%8);
    if(arc!==255) return null;
    return {x,y,R};
  }
  function read(frame) {
    const {width:w,height:h,data}=frame;
    const pink=[], ochre=[], edge=[];
    const first=new Int32Array(w).fill(h), last=new Int32Array(w).fill(-1);
    for(let y=0;y<h;y++){
      let left=w,right=-1;
      for(let x=0;x<w;x++){
        const i=4*(x+w*y),r=data[i],g=data[i+1],b=data[i+2];
        if(r>g+45 && b>g+25 && r>b+15) pink.push([x,y]);
        if(r>g+20 && g>b+35) ochre.push([x,y]);
        // The outer rim is a light blue-grey. Interior highlights are
        // harmless here because only the outermost samples are used.
        if(r>=52 && g>r+8 && b>g && b<g+30){
          if(left===w) left=x;
          right=x;
          if(first[x]===h) first[x]=y;
          last[x]=y;
        }
      }
      if(left!==w && left>0) edge.push([left,y]);
      if(right!==-1 && right<w-1) edge.push([right,y]);
    }
    for(let x=0;x<w;x++){
      if(first[x]!==h && first[x]>0) edge.push([x,first[x]]);
      if(last[x]!==-1 && last[x]<h-1) edge.push([x,last[x]]);
    }
    if(!pink.length || !ochre.length)
      return {fail:!pink.length?(!ochre.length?"both absent":"pink absent"):"ochre absent"};
    const center=fitRim(edge);
    if(!center) return {fail:"uncertain rim"};
    function mark(pixels,rad,scale) {
      const {R}=center, size=R*scale;
      let x=0,y=0;
      const area=pixels.length/(Math.PI*size*size);
      if(area<0.68 || area>1.45 || pixels.length<7) return null;
      for(const p of pixels){x+=p[0];y+=p[1];}
      x/=pixels.length; y/=pixels.length;
      for(const p of pixels) if(Math.hypot(p[0]-x,p[1]-y)>1.3*size+0.5) return null;
      const dx=x-center.x, dy=y-center.y, d=Math.hypot(dx,dy);
      if(Math.abs(d/R-rad)>0.08) return null;
      // Combined pixel allowance for centre fit and feature centroid.
      // Increase the allowance if the observed spot looks incomplete.
      const allowance=1.2+size*Math.max(0,0.9-area);
      return {a:Math.atan2(dy,dx)/tau,e:Math.asin(allowance/d)/tau};
    }
    const p=mark(pink,0.764,0.0385), o=mark(ochre,0.94,0.0465);
    if(!p||!o) return {fail:!p?"uncertain pink":"uncertain ochre"};
    return {q:(p.a-o.a+1)%1,e:p.e+o.e};
  }
  function sample(k){
    const m=read(snap(k));
    seen.add(k);
    if(m.fail) missing.push([k,m.fail]);
    else {points.push({k,q:m.q,e:m.e}); points.sort((a,b)=>a.k-b.k);}
  }
  function result(litres,reason,extra){
    return {litres,reason,evidence:{
      calls:seen.size,
      k_phase_error:points.map(p=>[p.k,round(p.q),round(p.e)]),
      missing,...extra
    }};
  }
  sample(0); sample(24);
  if(points.length<2) return result(null,"An endpoint lacks a reliable tank-relative phase. A half-second alone permits ±18 litres.",{});
  while(true){
    // States bound the lifted phase for each possible cumulative integer.
    // A hull can enlarge the set, so uniqueness remains conservative.
    const start=points[0], end=points[points.length-1];
    let states=new Map([[0,[start.q-start.e,start.q+start.e]]]);
    let target=-1, priority=-1, gaps=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i];
      const span=b.k-a.k, travel=step*span, diff=b.q-a.q;
      const limit=travel+a.e+b.e;
      const lo=Math.ceil(-limit-diff), hi=Math.floor(limit-diff);
      const next=new Map();
      for(const [n,[l,u]] of states){
        for(let jump=lo;jump<=hi;jump++){
          const m=n+jump;
          const L=Math.max(l-travel,b.q+m-b.e);
          const U=Math.min(u+travel,b.q+m+b.e);
          if(L>U) continue;
          const old=next.get(m);
          next.set(m,old?[Math.min(old[0],L),Math.max(old[1],U)]:[L,U]);
        }
      }
      if(!next.size) return result(null,"No phase path fits the speed bound and image tolerances.",{gap:[a.k,b.k]});
      states=next;
      if(hi>lo){
        gaps.push([a.k,b.k,lo,hi]);
        for(let k=a.k+1;k<b.k;k++) if(!seen.has(k)){
          const score=span-Math.abs((a.k+b.k)/2-k)/span;
          if(score>priority){priority=score; target=k;}
        }
      }
    }
    const integers=Array.from(states.keys()).sort((a,b)=>a-b);
    if(states.size===1){
      const n=integers[0];
      const error=litresPerTurn*(start.e+end.e);
      const evidence={integer:n,endpointErrorL:round(error)};
      if(error>2) return result(null,"The two endpoint image tolerances exceed two litres together.",evidence);
      const net=end.q-start.q+n, maxTravel=24*step;
      return result(litresPerTurn*Math.min(maxTravel,Math.max(-maxTravel,net)),
        "Only one winding fits the speed bound. Signed relative turns times 120 give net litres.",evidence);
    }
    if(target<0 || seen.size>=16)
      return result(null,"The speed bound still permits competing windings across gaps in the relative phase measurements.",
        {gaps_k1_k2_minJump_maxJump:gaps,possibleIntegers:integers});
    sample(target);
  }
}
