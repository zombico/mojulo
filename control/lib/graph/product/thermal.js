// Exact lumped temperature under constant heat input and linear cooling.
export function thermalStep(tempC, ambientC, watts, capacityJPerK, coolingWPerK, seconds) {
  if (![tempC,ambientC,watts,capacityJPerK,coolingWPerK,seconds].every(Number.isFinite)
      || capacityJPerK<=0 || coolingWPerK<0 || seconds<0) throw Error('Invalid thermal step');
  if (!coolingWPerK) return tempC + watts*seconds/capacityJPerK;
  return tempC + (ambientC + watts/coolingWPerK - tempC)*(-Math.expm1(-seconds*coolingWPerK/capacityJPerK));
}
