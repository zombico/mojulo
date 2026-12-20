import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Assemble the same authored fragments as S19 build.py, using the repo vendor module.
export async function buildWalk() {
  const read = name => readFileSync(new URL('../cosmos-composition/sky/s19/' + name, import.meta.url), 'utf8')
  const three = new URL('../../control/public/vendor/three/three.core.min.js', import.meta.url)
  const source = [
    'import * as T from ' + JSON.stringify(three.href) + ';const audit=true;',
    'const plan=' + read('Bellwater.json') + ';',
    ...['shape.js','sculpt.js','world.js','walk.js'].map(read),
    'export {route,lower,step,physical,ceiling}'
  ].join('\n')
  const sky = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
  const traces = [], walk = [sky.route[0]]
  for (const path of [sky.route, sky.lower]) for (const reverse of [false,true]) {
    const points = reverse ? [...path].reverse() : path
    let p = points[0]
    for (let i=1; i<points.length; i++) {
      const a = points[i-1], b = points[i]
      const n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.035)
      for (let j=1; j<=n; j++) {
        const q = sky.step(p,a[0]+(b[0]-a[0])*j/n,a[2]+(b[2]-a[2])*j/n)
        assert(q && Math.abs(q[1]-p[1])<=.20001 && sky.ceiling(q[0],q[2],q[1])-q[1]>=1.78)
        traces.push(q)
        if(path===sky.route && !reverse) walk.push(q)
        p = q
      }
    }
  }
  return {path:walk, model:sky.physical()}
}
