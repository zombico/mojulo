# Digital Sand 04 · The water between surfaces

**A transfer belongs to both participants. Record where the quantity went.** Two equal totals can support the same accounting answer while requiring different pixels. A reused image is valid only under unchanged visual dependencies. Keep the underlying fields and event history available to subsequent changes.

## Scope and operation

This is an isolated CPU experiment. The optional world/render/material-contact.mjs functions accept registered square Uint32Array fields, one fixed-point unit throughout. transfer returns fresh donor and receiver arrays and the quantity moved. Only overlapping cells participate. spread uses conservative horizontal and vertical neighbour exchanges with closed edges, then explicitly accounts for evaporation. The world owner should commit both results together. There are no shared runtime migrations, automatic physics changes or new public exports.

From a Linux checkout with Node 24, G++ with OpenMP, Cairo 2, DejaVu Sans and libwebp 7, run

    bash research/virtual-gpu-1228/contact/run.sh contact-output

Use a fresh directory. Add movie as the second argument for the FFmpeg H.264 movie. This includes the existing Digital Sand 03 substrate and terrain rasterizer. The raw field transfer uses same-host native integer layout. Open Digital-Sand-04.html locally. The viewer is an offline export. In the output, contact.sqlite contains patches, exchanges, exact field blobs, observations and a water ledger. Exchange quantities are the same at either tested offset. Stored water includes all four surfaces. The air account is cumulative.

## Study

One indigo cloth carries a flower-shaped wet area. One initially dry surface at a time accepts a fraction of what is left. Cedar takes 55%, slate 36% and copper 27%. These are authored examples, not measured constants. The cloth is never replenished. Once all three touches finish, dispersion and evaporation begin. The grid is 144 × 144 at 0.9 mm pitch. Moving receiver registration from minus 18 to plus 18 cells shifts the print 32.4 mm without shifting the original cloth. The video shows aligned surface views and interpolates between simulated checkpoints. It does not solve contact geometry, fluid flow, drying times or individual droplets. Fixed grain and small highlights use artistic shading.

Six contact orders, two offsets, six stages and four patches yield 288 requests. The 72 recorded balances match exactly in integer units. Exercise Shift contact to compare identical totals at different positions. Reverse order changes how much the same surface receives. After complete evaporation all water fields are empty, while the event records remain distinct.

The reference pass rasterizes every request individually. The first-answer cache using patch, stage and water quantity produced 72 wrong returns. The alternative uses patch and a batch-local exact field ID, with fixed camera, light, substrate and shader. It required 149 images, hit 139 times and matched all individually rendered WebP files. Encoded comparisons do not measure raw pixel equality or device cost. Do not reuse batch-local field IDs across databases. Add scene revision, camera, illumination, registration and renderer dependencies for any broader cache. The field index retains exact arrays and has a memory cost. The test measures answer reuse only.

The cached and individual draws have a common renderer. Agreement tests the reuse decision, not optical accuracy. For this model no new wet state is inferred from an image. An observer cannot infer which path the cloth took from a fully dry surface alone.
