### The pixel lens: a game in the pixel look a pixel-art player would call right

A gameworld's `style.pixel` drew the World page at a fraction of its size and blew it up unsmoothed: blocky, but with
every colour the renderer made, no outline, and a pixel size that followed the window. Its object form,
`style.pixel: { lines?, colors?, palette?, outline?, snap? }` (`{}` takes every default), is a lens over the same game,
which plays as before.

- **320×180, every pixel the same size.** The frame is drawn at about `lines` tall (180 by default) and scaled up by a
  whole number, so each drawn pixel is the same block of screen pixels at any window size.
- **One fixed palette, 32 colours by default.** The lens reads what the level draws once it has drawn something, again
  a moment later, and then holds it. The set and the characters are read apart, as the old consoles kept background
  and sprite palettes: the set draws in its own colours, a character in its own and the set's, so a hero keeps its
  colours and the set never takes them. `palette: 'world'` draws in the world's `style.palette` instead (the color
  theorist's ramps, written into the recipe), and a list of colours is used as given. Colours are matched by eye
  (OKLab), with no dithering.
- **Fine textures read as their colour.** The scene is drawn at twice the lens's size and each drawn pixel is the mean
  of its four, so grass, gravel and asphalt no longer break into a speckle of every texel they alias to.
- **Characters outlined, the set not.** A one-pixel outline in the palette's darkest colour runs round every body, so
  the hero and the foes read on busy ground.
- **The camera moves in whole pixels**, so the level does not shimmer as it scrolls.
- `true` and `2` to `8` keep their old meaning and their bytes. Side-map and metroidvania levels now carry the world's
  `style.pixel` (either form), as every other level did; they had dropped it.
- `pick_palette` answers a `32bit` pixel palette (61 colours) beside `8bit` and `16bit`, and the colour key has a
  32-colour pick of its own.
