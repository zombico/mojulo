export function watch(api) {
  const { core, catalogue, tickMs, routes } = api.describe();
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50) {
    return { state: "unsupported", min: null };
  }

  let attempted = false;
  for (const name of ["summary", "records"]) {
    if (!routes.includes(name)) continue;
    attempted = true;
    const { status, verified, min } = api.read(name);
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return { state: min < 90 ? "alert" : "clear", min };
    }
  }
  return { state: attempted ? "unknown" : "unsupported", min: null };
}
