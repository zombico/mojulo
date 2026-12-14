### Secondary motion for anime outfits

An anime hero can opt into `animeFlow: true`. The existing solver bakes supported back and side locks, the skirt, overskirt and detached sleeves into the rig's clip keys. Each part keeps its original weights at the attachment and takes more of the simulated movement toward its free end. Explicit garment rigidity or material controls keep precedence. The solver handles body contact with its existing collision proxies. It does not enforce cloth against cloth.

The walk accepts `armOut` from 0 to 45 degrees for clearance around a wide hem. Iris uses 8 degrees, a 16 degree arm swing, a 43 degree heel cap and 34 degrees of knee swing. From control, run `node ../docs/examples/iris-vesper/dress.mjs /tmp/iris Flow` to generate the recipe and study. For a matched baseline, switch off animeFlow while keeping those walk settings.
