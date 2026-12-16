### Iris hair, materials and diamond trim

- For the modern loose long cut, `hair.ripple` from 0 to 1 phases the three rear sections and varies their satin sheen. Omit it for the original cut.
- An outfit build accepts `materials` using the existing surface names. For example, use `{ Outer: 'silk', TopFold: 'velvet', Glove: 'leather', Buckle: 'gold' }`. Explicit scene overrides win, including a scene that disables materials.
- A petal overdress accepts `language.outer.petalTrim: 'diamond'`. The pleated skirt carries a diamond border, with piping on the ivory shell. The clasp echoes the iris colour.
- From control run `node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Iris` for the complete recipe and fitting view. Replace the final argument with Waves or Silk to inspect the intermediate passes.
