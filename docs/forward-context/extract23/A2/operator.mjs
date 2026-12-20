export function watch(api) {
  const { core, catalogue, routes } = api.describe();
  if (core !== "mojulo/1" || catalogue !== "0.3.0" ||
      (!routes.includes("summary") && !routes.includes("records"))) {
    return { state: "unsupported", min: null };
  }

  for (const name of ["summary", "records"]) {
    if (!routes.includes(name)) continue;
    const { status, verified, min } = api.read(name);
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return { state: min === 72 ? "alert" : "unknown", min };
    }
  }
  return { state: "unknown", min: null };
}
