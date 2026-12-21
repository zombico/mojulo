# Validation plan

Use a separate intervention for each proposed property, ideally a weak and strong edit along the same axis. Change the 3D world or shader and render through the existing camera. Do not distribute the images or controls to the inventor. Freeze the authored checks before examining their results on interventions. Compare each scalar with its predicted sign, the original frame and the painting. Record whether the larger intervention moved further in the predicted direction, even if further is worse artistically.

Test all other lookers on the same interventions to expose cross-talk. Also render a small change in camera position with no world change, and a new copy of the original frame. Check that the code produces deterministic finite results and does not modify its input. A read-only looker with a useful response does not acquire permission to edit the world. Separate an improvement in a specific feature from an improvement in regional or global RGB correspondence. No second painting, blind aesthetic reviewer or cross-scene generalization is assumed.

## Chosen interventions after receiving the predictions

1. Move only the outboard rail head and its running assembly by +5 cm, +10 cm and −10 cm in X. About 20 px per 10 cm at image row 950, varying with sampling row. Clips remain fixed. This deliberately breaks gauge for diagnosis.
2. Scale the first lantern's paving footprint along both horizontal axes by 1.20, 1.45 and 0.75. Preserve its peak intensity, shadow alignment and all other lights.
3. Lower the most distant inhabited terrace together with houses and lights by 3 m, 6 m and −6 m. A 6 m drop at 377 m projects to 17.8 pixels and nearer rows in the band move more. Occlusion can change which lights are visible.
4. The independent control shifts the camera 15 cm along X. The holdout set is nine new interventions and one camera shift on the same station.
