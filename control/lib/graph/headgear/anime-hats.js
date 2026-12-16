// Hat sections and locks share the studio's unpitched skull coordinates.
import { hypot, sin, cos, exp } from '../../util/dmath.js';
import { hairLoft } from '../polygonizer/anime-fasteners.js';

export const ANIME_HATS = Object.freeze({
  baseballCap: { reads: 'panel cap with a curved bill', colour: '#295893', trim: '#193051' },
  backwardsCap: { reads: 'reversed cap with a front strap', colour: '#b13245', trim: '#572139' },
  beanie: { reads: 'slouch knit with a folded cuff', colour: '#247976', trim: '#1e575e' },
  beret: { reads: 'soft tilted beret with a pin', colour: '#963854', trim: '#48243e' },
});

export function fitAnimeHat(word, surface, pitch, play) {
  if (!Object.hasOwn(ANIME_HATS, word)) throw new Error('Unknown anime hat ' + word);
  const knit = word === 'beanie', soft = word === 'beret', reversed = word === 'backwardsCap';
  const pieces = {}, loft = hairLoft((name, mesh) => { pieces[name] = mesh; }, pitch);
  const n = play ? 24 : 40, z0 = .07;
  const rx = surface(1, .35)[0] + .136;
  const front = z0 - surface(0, .55)[2] + .19;
  const back = surface(0, .34, true)[2] - z0 + .165;
  const depth = v => v > 0 ? front : back;
  const seat = (u,v) => (soft ? .46 : knit ? .32 : .385) + .195*v + (soft ? -.116*u : 0);
  // Each row gives height, spread, lateral shift and rearward slouch.
  const rows = knit
    ? [[.04,.99],[.28,1.02],[.52,.935,0,.042],[.78,.79,0,.105],[.98,.55,0,.185],[1.08,.29,0,.225],[1.105,.064,0,.25]]
    : soft
      ? [[0,.99],[.125,1.01],[.21,1.117,.066],[.36,1.18,.123],[.58,1.035,.097],[.77,.74,.023],[.86,.405,-.06],[.88,.075,-.094]]
      : [[0,1],[.19,1.018],[.41,.956],[.62,.835],[.8,.634],[.922,.365],[.96,.065]];
  const ring = ([h,r,x=0,z=0],u,v) => [rx*(u*r+x), .385+h+(seat(u,v)-.385)*(1-h), z0-v*r*depth(v)+z];
  // Evaluate decorations on the same two rows as the supporting panel.
  const patch = (a,b,t,angle,out) => {
    const u = sin(angle), v = cos(angle);
    const from = ring(a,u,v), to = ring(b,u,v);
    return [from[0]+t*(to[0]-from[0])+out*u, from[1]+t*(to[1]-from[1]), from[2]+t*(to[2]-from[2])-out*v];
  };
  const cuff = [[-.032,1.018],[0,1.068],[.205,1.084],[.25,1.048]];
  loft('hatCrown','Hat',rows,ring,n);
  if (knit) {
    loft('hatCuff','HatTrim',cuff,([h,r],u,v) => {
      const rib = cos(32*Math.atan2(u,v));
      return ring([h,r+.007*rib],u,v);
    },play ? 48 : 96);
    loft('hatFold','Hat', [[.18,1.081],[.204,1.09],[.225,1.08]],ring,n);
  } else if (soft) {
    loft('hatBand','HatTrim',[[-.025,1],[0,1.016],[.118,1.025]],ring,n);
  } else {
    const d = reversed ? -1 : 1;
    for (const side of [-1,1]) for (const quadrant of [-1,1]) {
      const a = side*(quadrant > 0 ? .628 : Math.PI-.628);
      const name = 'hatSeam' + (side > 0 ? 'R' : 'L') + (quadrant > 0 ? 'Front' : 'Back');
      loft(name, 'HatSeam', rows, (row,u,v) => {
        const q = ring(row,sin(a),cos(a));
        const w = .009*(.6+.4*row[1]);
        return [q[0]+w*(u*cos(a)+v*sin(a)), q[1], q[2]+w*(u*sin(a)-v*cos(a))];
      },4);
    }
    // Arched visor. The inner edge runs inside the crown, the outer edge
    // sweeps back at the corners. Reverse the bill about the same seat.
    const sections = Array.from({length: 17}, (_,i) => i/8-1);
    loft('hatBill','HatTrim',sections,(x,u,v) => {
      const edge = x*x, reach = 1.31 - .55*edge + (.39 - .295*edge)*u;
      return [rx*.92*x, seat(x,d) + .06 - .135*edge - .09*(reach-1) + .05*v, z0-d*depth(d)*reach];
    });
    loft('hatButton','HatTrim',[[.949,.077],[.986,.073],[1.006,.035]],ring,12);
    if (reversed) {
      loft('hatStrap','HatTrim',[-.46,-.23,0,.23,.46],(x,u,v) =>
        [x*rx, seat(x,1)+.064+.056*u, z0-front*(1.015-.46*x*x)-.023*v]);
    }
  }
  // Small enamel diamond on the front panel, cuff or the high side of the beret.
  const angle = soft ? -.59 : knit ? .41 : reversed ? Math.PI : 0;
  const span = knit ? .075 : soft ? .094 : .143;
  const [lower,upper] = knit ? cuff.slice(1,3) : soft ? rows.slice(3,5) : rows.slice(1,3);
  loft('hatPin','HatBadge',[[-.032,.82],[.012,1],[.028,.8]],([out,r],u,v) =>
    patch(lower, upper, .5 + span*r*v/(upper[0]-lower[0]), angle + span*r*u, out),4);

  function compress(hair, start, end) {
    for (let i=start; i<end; i+=3) {
      const x = hair[i]/rx, v = (z0-hair[i+2])/depth(z0-hair[i+2]);
      const r = hypot(x,v) || 1, y = hair[i+1], rim = seat(x/r,v/r);
      if (y <= rim-.18) continue;
      const blend = Math.min(1,(y-rim+.18)/.18);
      const h = Math.max(0,(y-rim)/(1.27-rim));
      const limit = .953 - .31*Math.min(1,h)**2;
      if (r > limit) {
        const k = 1-blend*.98*(1-limit/r);
        hair[i] *= k;
        hair[i+2] = z0+(hair[i+2]-z0)*k;
      }
      if (y > .88) hair[i+1] = .88 + .34*(1-exp(-2.4*(y-.88)));
    }
  }
  return { pieces, compress };
}
