// Additional decision only. Every input belongs to the current assessment.
export function inspect(town, read) {
  const arrival = read(town + '.arrival')
  if (!Number.isFinite(arrival)) return 'unknown'

  function array(raw) {
    if (typeof raw !== 'string') return null
    try {
      const value = JSON.parse(raw)
      return Array.isArray(value) ? value : null
    } catch {
      return null
    }
  }

  const ids = array(read('feeds'))
  if (!ids || ids.some(id => typeof id !== 'string')) return 'unknown'

  // Either word gives away a protected detail of this particular reveal.
  const clue = /(?<![\p{L}\p{M}\p{N}_])(?:letter|home)(?![\p{L}\p{M}\p{N}_])/iu
  let verdict = 'pass'
  for (const id of ids.sort()) {
    const prefix = 'feed.' + id + '.'
    const venue = read(prefix + 'venue')
    if (venue !== '*' && venue !== town) continue
    if (read(prefix + 'destination') !== 'public') continue
    if (!read(prefix + 'active')) continue

    const samples = array(read(prefix + 'samples'))
    if (!samples) {
      verdict = 'unknown'
      continue
    }
    for (const sample of samples) {
      if (!Array.isArray(sample) || !Number.isFinite(sample[0])) {
        verdict = 'unknown'
        continue
      }
      const [beat, content] = sample
      if (beat >= arrival) continue
      if (typeof content !== 'string') verdict = 'unknown'
      else if (clue.test(content.normalize('NFKC'))) return 'hold'
    }
  }
  return verdict
}
