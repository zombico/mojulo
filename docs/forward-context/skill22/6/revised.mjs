export function watch(api) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const unsupported = {state: "unsupported", min: null};
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50) return unsupported;
  const eligible = ["summary", "records"].filter(route => routes.includes(route));
  if (!eligible.length) return unsupported;
  let remaining = 2048;
  for (const route of eligible) {
    if (remaining <= 0) break;
    const {min, verified, bytes} = api.read(route);
    remaining -= bytes;
    if (verified === true && Number.isFinite(min) && remaining >= 0) {
      return {state: min < 95 ? "alert" : "clear", min};
    }
  }
  return {state: "unknown", min: null};
}
