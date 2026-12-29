// A comparison can travel as JSON. Its executable instrument stays in the checkout.
import { isDeepStrictEqual } from 'node:util'

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

export function investigate(instrument, base, change, prediction = '') {
  const { revision, source, frame, units, assumptions, observe } = instrument
  const inputs = structuredClone(base)
  for (const key of Object.keys(change)) {
    if (!Object.hasOwn(inputs, key)) throw Error('Unknown intervention: ' + key)
  }
  const trial = {...inputs, ...structuredClone(change)}
  const record = input => ({input, result: observe(freeze(input))})
  return freeze({
    format: 'investigation/1', revision, source, frame, units: structuredClone(units),
    assumptions: structuredClone(assumptions), prediction,
    reference: record(inputs), trial: record(trial)
  })
}

export function replay(instrument, pair) {
  if (pair.format !== 'investigation/1' || pair.revision !== instrument.revision)
    throw Error('Review required for this model revision')
  const checked = investigate(instrument, pair.reference.input, pair.trial.input, pair.prediction)
  if (!isDeepStrictEqual(checked, pair)) throw Error('Changed evidence or model. Preserve the original and review a new comparison.')
  return checked
}
