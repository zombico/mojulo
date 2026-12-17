import * as T from '../../public/vendor/three/three.module.min.js';
export function tank(o, d) {
  const [span, , z] = d.shoulder;
  function shader(s, finish = false) {
    s.vertexShader =
      'varying vec3 rest;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrest=position;');
    s.fragmentShader =
      'varying vec3 rest;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
 float x=abs(rest.x)/${span};
 float z=(rest.z-${z})/${span};
 float front=smoothstep(-.33,.33,rest.y/${span});
 float neck=length(vec2(x/.485,(z-.64)/(.51+.46*front)))-1.;
 float arm=length(vec2(max(0.,1.2-x)/.48,max(0.,.20-z)/.90))-1.;
 float edge=min(min(neck,arm)*${span * 0.48},rest.z-${d.hip[2] + span * 0.875});
 if(edge<0.)discard;`,
      );
    if (finish)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float band=1.-smoothstep(.009,.012,edge);
 float groove=1.-smoothstep(.0004,.0018,abs(edge-.009));
 float stitch=1.-smoothstep(.00025,.00078,abs(edge-.006));
 float phase=rest.z*2450.+sin(rest.x*44.)*.55;
 float grain=.013*sin(phase)*(1.-smoothstep(.65,3.3,fwidth(phase)));
 diffuseColor.rgb*=1.-.09*band-.24*groove-.09*stitch+grain;`,
      );
  }
  const id = 'cotton-' + [span, z, d.hip[2]].join('-');
  o.material.onBeforeCompile = (s) => shader(s, true);
  o.material.customProgramCacheKey = () => id + '-finish';
  o.cutOnly = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 });
  o.cutOnly.onBeforeCompile = (s) => shader(s);
  o.cutOnly.customProgramCacheKey = () => id + '-cut';
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (s) => shader(s);
  depth.customProgramCacheKey = () => id;
  o.depth = depth;
}
