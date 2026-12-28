// Per viewer. Only deferred surface colour can be replaced.
// sample(pixel) independently shades one current visible point as 0xRRGGBB.
export function detailReview({tile=8,tolerance=4}={}){
  if(!Number.isSafeInteger(tile)||tile<1||!Number.isInteger(tolerance)||tolerance<0||tolerance>255)
    throw RangeError('Invalid review settings')
  let last
  return ({w,h,rgb,meritMap}, {epoch,gas,sample})=>{
    const n=w*h
    if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||
      !(rgb instanceof Uint8Array)||rgb.length!==3*n+h||
      !(meritMap instanceof Uint8Array)||meritMap.length!==n)
      throw TypeError('Expected a resident RGB frame with merit coverage')
    if(epoch==null||!Number.isSafeInteger(gas)||gas<0||typeof sample!=='function')
      throw TypeError('Expected epoch, finite review gas and sampler')
    const cols=Math.ceil(w/tile),count=cols*Math.ceil(h/tile)
    const same=last&&last.w===w&&last.h===h&&last.epoch===epoch
    const risk=same?last.risk.slice():new Uint8Array(count)
    let cursor=same?last.cursor:0
    const output=rgb.slice(),tested=[],repairs=[]
    const cell=i=>Math.floor(i/w/tile)*cols+Math.floor((i%w)/tile)
    function check(i){
      const value=sample(i)
      if(!Number.isInteger(value)||value<0||value>0xffffff)throw RangeError('Expected RGB24')
      const j=i*3+1+Math.floor(i/w),t=cell(i)
      const r=value>>16,g=(value>>8)&255,b=value&255
      const error=Math.max(Math.abs(rgb[j]-r),Math.abs(rgb[j+1]-g),Math.abs(rgb[j+2]-b))
      tested.push(i)
      if(error>tolerance){
        output[j]=r;output[j+1]=g;output[j+2]=b
        repairs.push(i)
        risk[t]=4
      }else if(risk[t])risk[t]--
    }
    // Rotate the first address for fairness. Spread the other probes
    // across the screen so a quiet corner cannot hide a distant change.
    if(gas){
      const probes=Math.min(n,Math.ceil(gas/8))
      const visited=new Set()
      for(let k=0;k<n;k++){
        const i=(cursor+k)%n
        if(meritMap[i]!==3)continue
        check(i)
        visited.add(i)
        cursor=(i+1)%n
        break
      }
      if(visited.size){
        for(let p=1;p<probes;p++){
          const end=Math.floor((p+1)*n/probes)
          for(let k=Math.floor(p*n/probes);k<end;k++){
            const i=(cursor+k)%n
            if(meritMap[i]!==3||visited.has(i))continue
            check(i)
            visited.add(i)
            break
          }
        }
        if(risk.some(Boolean))for(let k=0;k<n&&tested.length<gas;k++){
          const i=(cursor+k)%n
          if(meritMap[i]===3&&risk[cell(i)]&&!visited.has(i))check(i)
        }
      }
    }
    last={w,h,epoch,cursor,risk}
    return {rgb:output,tested,repairs,spent:tested.length,remaining:gas-tested.length}
  }
}

