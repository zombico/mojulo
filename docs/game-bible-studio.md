# Game Bible Studio

Opt in without changing the game recipe's playable output:

```json
{ "book": { "layout": "studio", "skin": "dispatch" } }
```

Omit the skin for **Atelier**, a warm paper design. **Dispatch** is a dark field manual. The existing **Briefing** skin and custom skin overrides also work. Omit the layout, or set it to `classic`, to keep the existing binder. Studio's new presets use system fonts; existing skins that request web fonts still have local fallbacks.

The Production desk reads the existing chapter registry and review gates. “Written” is a chapter without its own review, not an approval. Links to dependent chapters only appear where the shared production report marks a dependency as open or advised. The section directory only includes rendered chapters and the levels are in play order. The main Bible route includes eligible companion-book shortcuts (such as Script, Sound and Score) when viewing live; downloading the document leaves those shortcuts out. Existing plates, review stamps, graph data and play reports remain.

## Bringing another branch into the Bible

- Give a new recipe feature its proper paths in `gameworld/chapters.js` if it belongs in the production report. The desk reads that registry; it does not maintain a second list of approved features.
- Keep a full visual or interactive section in its own module. Surface it with a stable anchor and only add it to the Bible directory when that section rendered. Leave existing anchors and plate markers alone.
- Keep rich assets in their owning subsystem. Link a live companion view for playback rather than copying its media into the Bible. Keep the core HTML readable and printable without network access.
- Test both a recipe that uses the feature and one without it. Registering a section should not turn it into a default, change existing review stamps, or affect play.

### Soundtrack decisions

The Score Book owns auditioning and tuning. When integrating the audio branch, keep
Studio's existing live Score Book link, rather than inlining a second Score Book in
the main Bible. The companion route passes the actual sketch reference to the score
resolver, which matters for seed-stable cues. A portable Score Book can be exported
separately; the main Bible download should not start or embed an audio player.
Check that a cue decision exported by the companion resolves to the same parts and
tempo in the built level, and that a game without music gets no score shortcut.
