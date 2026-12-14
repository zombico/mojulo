---
{
  "id": "dramaturgy",
  "name": "Pace a chain of moments",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Preview anticipation, release, reversal and reaction across a sequence.",
  "when": "Use for pace a chain of moments. Preview anticipation, release, reversal and reaction across a sequence."
}
---

forge_motion({direct:{subjects:["ana","ben"],arc:"suspense",seed:19,duration:15,moments:[{type:"intent",opens:"arrival"},{type:"commitment",delays:"arrival"},{type:"reaction",resolves:"arrival"}]}})

The read-only result gives each beat its seconds, cue, emphasis and camera intent. Use lower-case cast words. Give each moment optional who, notes, importance (0–1), opens, delays, resolves or withhold. Choose escalation, suspense, explosive, heroic, comedy or sakuga. Allow 2–60 seconds per beat, minimum four with blocking. Pass {film:result.film} to forge_motion after setting cast and places. Use live for game beats. Three moments also give a create_exhibit argument with the same relative cut timing. See film-studio for approval and revisions.
