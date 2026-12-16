---
{
  "id": "interactive-explainer",
  "name": "Interactive science explainers",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Connect a measured event to a short embedded film.",
  "when": "Use for interactive science explainers. Connect a measured event to a short embedded film."
}
---

create_exhibit({explain:{topic:"pendulum",cutscene:true,modelSeed:11,directionSeed:17,presentationSeed:31}})

Choose pendulum, orbit, derivative, double-slit or all. Only pendulum and all support cutscene. Local ffmpeg is required for video. Keep modelSeed fixed while varying directionSeed or presentationSeed. For custom pacing set cuts to two increasing fractions of the five-second swing. A three-moment forge_motion.direct result supplies an exhibit request. The film returns to the measured event. Open explain.path or explain.url.
