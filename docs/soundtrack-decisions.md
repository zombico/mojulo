# Music for guided exhibits and game bibles

## Guided exhibits

Set soundtrack on the tour passed to create_exhibit, or edit /tour/soundtrack on an existing guided mesh exhibit. The soundtrack belongs to that room and continues across stops. A visitor starts and stops the music independently of narration. While speech plays, the bed drops by about 12.5 dB. Capture pages skip the music player.

```json
{
  "soundtrack":"tide",
  "stops":[
    {"caption":"Follow the curve.","camera":{"pos":[0,-8,5],"target":[0,0,0]}}
  ]
}
```

Use still (64 BPM), tide (76 BPM), dusk (58 BPM), or an inline beats-ambient, beats-pattern or beats-composition recipe. For a locked groove use the contents of examples/undertow.json. Keep any existing world soundtrack in mind when adding tour music. The tour control only operates its own player. Omit soundtrack to keep the previous behaviour.

## Game design decisions

Set music to an empty object to opt into scoring. In a scored world's Studio Bible, open **Score book** under **Live companion books**. The Score Book provides the editor and can be downloaded separately. Use the play button on a row for the original cue. Tune opens the draft. For playable level cues compare the original against night or ambient. Silence exports false for the request. Reset cue discards that draft. The editor retains edits on other rows until the page closes.

Download music.json and use its contents as the world's music field, then rebuild the affected levels. A static export never writes to the source game. Drafts pin the preview identity and edited cue seeds for repeatability. Pass the actual game ref to scoreBookHtml when creating a separate review page. The main Bible download contains no audio editor.

```json
{
  "direction":{"identity":124,"style":"field"},
  "cues":{
    "level:meadow-ascent":{"mood":"ambient","style":"club","seed":1357797144,"bpm":72,"mix":{"keys":-7}}
  }
}
```

Tempo is an integer from 40 through 220 BPM. Mix values reduce named parts by 0 to 24 dB relative to the arrangement, with a floor of -40 dB. These trims are separate from the offline loudness target. A part absent from a given cast has no effect. Check game timing after changing tempo, especially for one-shot stingers. The browser uses the synth preview. An installed recorded library can change the timbre of a rendered mix.
