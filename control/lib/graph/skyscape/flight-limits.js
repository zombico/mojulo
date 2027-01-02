// Shared by gate, landing, formation and pursuit rehearsals and the public manual.
export const flightTrials = Object.freeze({minItems:1, maxItems:8});
export const validFlightTrials = rows => Array.isArray(rows) &&
  rows.length >= flightTrials.minItems && rows.length <= flightTrials.maxItems;
