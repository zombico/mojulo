// Rest-space fabric relief, in metres. The front of the torso faces +Y.
// Use broad ridges sampled by several loft rows. No tessellation or maps.
const smooth=x=>{const t=Math.max(0,Math.min(1,x)); return t*t*(3-2*t)};
const ridge=(v,width)=>Math.exp(-((v/width)**2));

export function fabricOffset(x,y,z,{span,waist,height,style},[raise,hinge]) {
  const u=Math.abs(x)/span, h=(z-waist)/height, side=Math.sign(x)*smooth(u/.22);
  const jacket=style==='suit', buttoned=jacket || style==='blouse';
  if(h<-.36 || h>.88 || u>1.1) return 0;
  const pull=smooth(raise/135), bend=smooth(hinge/30);
  const front=smooth(y/(span*.32)), back=smooth(-y/(span*.32));
  const free=buttoned ? 1-front*(1-smooth((u-.24)/.23)) : 1;
  const taper=smooth((1.1-u)/.31)*smooth((.88-h)/.22)*smooth((h+.36)/.15);
  const stiffness=jacket ? .52 : style==='blouse' ? .87 : 1;

  // A taut diagonal runs from the side seam towards the lower chest.
  // Lifting the shoulder steepens the line and takes up ease at the waist.
  const line=.43+(u-.57)*(.53+.32*pull)+.09*pull+.025*side;
  const draw=ridge(u-.63,.27)*(ridge(h-line,.072)+.58*ridge(h-line+.156,.064));
  const under=ridge(h-.27-.23*(u-.44)**2-.045*pull,.076)*ridge(u-.42,.32);
  const upper=(front+.56*back+.35*(1-front-back))*
    (draw*(.95+.48*pull)+under*(style==='sundress'||style==='blouse' ? .72 : .3));

  // Compression gathers on the front as the trunk bends. The two sides
  // move in opposite directions with the coupled twist of the review pose.
  const lineWaist=h-.08*side*bend*u-.07*pull+.18*(u-.45)**2;
  const gather=ridge(lineWaist-.06-.14*(u-.5)*side,.065)
    +.82*ridge(lineWaist+.115+.09*(u-.5),.062);
  const lower=gather*(.76+.61*front*bend)*(1-.63*pull)*(.63+.37*ridge(u-.63,.35));
  return span*.044*stiffness*taper*free*(upper+lower);
}
