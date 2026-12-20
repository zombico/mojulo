export function watch(api) {
  const {core,catalogue,tickMs,routes} = api.describe();
  const unsupported = {state:'unsupported',min:null};
  if (core !== 'mojulo/1' || catalogue !== '0.3.0' || tickMs !== 50) return unsupported;
  let attempted = false;
  for (const name of ['summary','records']) {
    if (!routes.includes(name)) continue;
    attempted = true;
    const {verified,min} = api.read(name);
    if (verified === true && Number.isFinite(min)) return {state:min < 95 ? 'alert':'clear',min};
  }
  return attempted ? {state:'unknown',min:null} : unsupported;
}
