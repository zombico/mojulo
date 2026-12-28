// Earth 10. Run in a clean output directory using Node 24, then run bed.py and drain.py with NumPy and SciPy. No atlas or gameplay state is changed.
import {watershed} from '../earth-09/watershed.mjs'
import {atlasKernel} from '../../../control/lib/graph/terrain/atlas-kernel.js'
import {writeFileSync} from 'node:fs'
const {meta,K}=watershed()
const old=atlasKernel(K),base=atlasKernel({...K,levels:K.levels.map(l=>({...l,rivers:null}))})
const [X,Y]=meta.bank,N=769
const a=new Float32Array(N*N*5)
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const x=X+i-384,y=Y+384-j
 const [z,b,r,w,c]=old.landAt(x,y,1)
 a.set([base.groundAt(x,y),z,w!==null&&w>z?w:-999,b,c],5*(j*N+i))
}
writeFileSync('survey.bin',a)
writeFileSync('station.json',JSON.stringify(meta,null,2))
