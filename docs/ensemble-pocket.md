# Ensemble timing

A composition can use one instrumental part as a rhythmic reference. The leader can be a drum kit, a bass ostinato or another played line. The [Side Street score](examples/side-street.json) uses the existing eight-beat kit groove.

```json
{
  "pocket": {
    "leader": "drums",
    "roles": { "bass": "lock", "piano": "behind", "horn": "push", "guitar": "answer" },
    "amount": 1
  }
}
```

The leader keeps its own timing. Each named follower listens for the strongest nonzero attack within 50 milliseconds on either side of its written attack, after groove, shuffle, articulations and kit feel. At equal velocity the earlier hit wins. With no nearby attack, the follower uses its own timing as the reference. A completely silent leader bypasses the effect.

| Role | Timing at full amount | Accent |
| --- | --- | --- |
| lock | On the reference | Follows its strength |
| behind | 24 ms later | Follows its strength |
| push | 18 ms earlier | Follows its strength |
| answer | On the reference | Softer on shared hits, stronger in the gaps |

Amount runs from 0 to 1 and defaults to 1. Zero bypasses timing and velocity changes. The adjustments are deterministic. Unlisted parts stay independent. Choose either a single leader part or an entire drum kit. A loud cymbal can lead the ensemble if it is the strongest hit.

The kernel keeps simultaneous notes together, constrains movement near adjacent attacks and preserves the written loop length. The MIDI export and rendered audio share the adjusted score events. Later patch-level effects and instrument attacks can still change the perceived timing.

In Side Street at 104 BPM the first snare lands 34 ms behind beat two. The bass follows it to about 611 ms from the start. The electric piano plays at about 635 ms. To hear just the difference, repeat the render with amount set to zero.
