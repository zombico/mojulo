### Layered neck and shoulder pieces

Use `standCollar` and `shoulderYoke` independently or together in a layered hero outfit. Both use the profiled Mugen wrap. The collar uses the shade colour. The yoke shares the detached sleeve's secondary colour. Rolled borders and diamond clasps use trim.

```json
{
  "type": "outfit",
  "style": "casual",
  "language": { "top": { "sleeve": "none" } },
  "pieces": [
    { "kind": "standCollar" },
    { "kind": "shoulderYoke" },
    { "kind": "detachedSleeve", "pair": true }
  ]
}
```

The yoke uses a centre chest pin for its clasp. Each cloth sample inherits the local torso blend on both faces and across its rolled edge. Lifting one arm raises that shoulder's fabric while the other shoulder stays seated. Existing collar and mantle cuts keep their previous construction.
