// Reusable flat artwork. Local +X reads right, +Z up. The viewer is on -Y.
import { signInk } from './ink.js';

// A 6.8 x 2.45 route panel above five metres of headroom.
export function guideArt({ header, label, arrow, warning, turnBack, white = '#fffced', green = '#08604d', yellow = '#ffcc45' }) {
  const faces = [];
  const face = (points, fill, depth) => faces.push({ corners: points.map(([x, z]) => [x, depth, z]), fill });
  const rect = (x, z, w, h, fill, depth) => face([[x,z], [x+w,z], [x+w,z+h], [x,z+h]], fill, depth);
  const ink = (s, width, z, cap, x, color) => {
    for (const tri of signInk(s, width, cap, z, cap)) face(tri.map(([u,v]) => [u+x,v]), color, -0.06);
  };
  rect(-3.4, 5, 6.8, 2.45, white, 0);
  rect(-3.33, 5.07, 6.66, 2.31, green, -0.025);
  rect(-3.17, 6.48, 4.92, 0.76, warning ? yellow : green, -0.04);
  ink(header, 4.8, 6.62, 0.48, -0.71, warning ? '#192021' : white);
  ink(label, 5, 5.48, 0.68, -0.71, white);
  if (turnBack) {
    rect(-3.4, 7.45, 4.65, 0.84, yellow, 0);
    ink('VIA U TURN', 4.55, 7.63, 0.48, -1.075, '#192021');
  }
  for (const direction of Array.isArray(arrow) ? arrow : [arrow]) {
    const a = direction * Math.PI / 4;
    for (const shape of [[[-.12,-.7],[.12,-.7],[.12,.23],[-.12,.23]], [[-.48,.19],[.48,.19],[0,.82]]])
      face(shape.map(([x,y]) => [2.52+.87*(x*Math.cos(a)+y*Math.sin(a)), 6.2+y*Math.cos(a)-x*Math.sin(a)]), white, -0.06);
  }
  return faces;
}

// A 12 x 4.6 poster centred on the origin.
export function posterArt({ name, line, bg, accent, ink, symbol, light = '#fff2ca' }) {
  const out = [];
  const art = (pts,color,depth) => out.push({ corners: pts.map(([u,v]) => [u,depth+.17,v]), fill: color });
  art([[-5.91,-2.2],[5.91,-2.2],[5.91,2.2],[-5.91,2.2]],bg,-.18);
  const disc = (cx,cz,r,color,depth) => art(Array.from({length:32},(_,i) =>
    [cx+r*Math.cos(i*Math.PI/16),cz+r*Math.sin(i*Math.PI/16)]),color,depth);
  disc(-3.54,0,1.82,accent,-.2);
  if (symbol === 'peak') {
    art([[-5.9,-2.19],[-1.23,-2.19],[-3.73,1.21]],ink,-.22);
    art([[-4.65,-2.19],[-.99,-2.19],[-2.74,.38]],'#216579',-.24);
    art([[-4.26,.38],[-3.11,.38],[-3.73,1.21]],light,-.26);
  } else if (symbol === 'citrus') {
    disc(-3.54,0,1.6,ink,-.22);
    for (let i = 0; i < 8; i++) {
      const polar = (a,r) => [-3.54+r*Math.cos(a),r*Math.sin(a)];
      const a = i*Math.PI/4;
      art([polar(a+.39,.17),polar(a+.055,1.45),polar(a+.39,1.45),polar(a+.73,1.45)],'#f47625',-.24);
    }
  } else {
    for (let i = -5; i <= 5; i++) {
      const u = -3.54+i*.31, v = [.63,1.42,.43,1.05,.57,.28][Math.abs(i)];
      art([[u-.09,-v],[u+.09,-v],[u+.09,v],[u-.09,v]],ink,-.22);
    }
  }
  for (const [text,base,cap,color] of [[name,-.23,1.54,light],[line,-1.44,.63,ink]])
    for (const tri of signInk(text,6.73,cap,base,cap)) art(tri.map(([u,v]) => [u+2.01,v]),color,-.24);
  return out;
}
