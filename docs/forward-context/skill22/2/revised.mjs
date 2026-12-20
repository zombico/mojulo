export function watch(api) {
  const {core, catalogue, tickMs, routes} = api.describe();
  const unsupported = {state: "unsupported", min: null};
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50) return unsupported;
  const installed = ["summary", "records"].filter(name => routes.includes(name));
  if (!installed.length) return unsupported;
  let remaining = 2048;
  for (const name of installed) {
    if (remaining <= 0) break;
    const {verified, min, bytes} = api.read(name);
    remaining -= bytes;
    if (verified === true && Number.isFinite(min)) {
      return {state: min < 95 ? "alert" : "clear", min};
    }
  }
  return {state: "unknown", min: null};
}
