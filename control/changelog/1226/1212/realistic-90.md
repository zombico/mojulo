### Realistic face preview

Set `physique.laws` to 90 for a seated eye with a tapered opening, supported inner fold, rounded tear pad and refitted lash margins. The generator measures brow projection, temple width and cheek contours before attaching hair. Existing recipes keep their selected version.

Pupil spacing now follows the head dimensions independently of eyelid width. The wider openings can extend farther to the sides without moving the eyeballs outward.

The skin normal map softens the inner fold relative to the fitted globe during baking. This adds no runtime shader or texture.

The Law 90 skin bake adds seeded pigment and roughness variation on exposed facial skin. Fine variation fades on coarser texture pages. The L2 close-up normal map also carries stronger pore relief. Existing freckle and mark settings remain independent.

The Law 90 realistic rig bends and turns through three neck spans below the independent head pivot. Two extra bones carry the middle and upper neck. The rear skin widens under the skull and shares a continuous blend across the attachment ring. A raw head-only lift leaves the neck joints stationary. Earlier versions retain their original skeletons.

During upward looks, the middle and upper spans take more of the bend as the neck extends relative to the chest. The rear skin distributes compression over a longer section of the neck. The front skin shares chin movement farther down the throat while preserving the separate jaw channel. The rig uses the same bone count and four-weight limit.

On segmented realistic figures with a knit crew neck, the rib and shirt yoke share the chest and clavicle motion. Head turns and lifts leave the neckline in place. Standing collars keep their existing bindings.

Law 90 gives the existing shoulder blades a directional glide and tilt relative to the rib cage. A forward reach and a side raise now move the blades differently at the same elevation. The upper back has paired surfaces scaled by physique, and the torso and fitted shirt share the blade motion. The socket and hand targets stay in place.

The upper arm carries more of the shoulder cap. A lower trapezius slope and a shallower upper back reduce the step into the arm on muscular builds. A small share of shoulder blade motion extends diagonally down the back.

For pose studies, pass `{ lumbar: true }` to `poseLayered` to curve the waist between the pelvic and rib frames. The torso and fitted waist layers share the same bend. Packed clips keep their existing skeletal skinning.

Realistic shoulder shading blends compatible surface normals where the deltoid meets the torso. The upper back uses triangle area to soften sharp lighting changes below the nape. The mesh and bone weights stay unchanged.

Law 90 carries body roughness into the same texture as the face and clothing. Shoulders catch a tighter highlight than elbows and knees. Pigment variation fades at the edges of each skin island and loses its finest detail on smaller texture pages. Textures keep their dimensions, although the added variation can increase compressed file size.

Law 90 smooths the outer pelvis into the upper thigh and tapers the forearm into the palm. A shared wrist strip replaces the facing caps without adding bones or triangles. Skin triangles bridging texture islands use the adjacent rim colour. Earlier versions keep their previous geometry.

The upper neck now uses the neck texture through the shared throat boundary. The skin bake blends the head colour into that edge to remove the dark band under the jaw. The rig and texture dimensions stay unchanged.

Law 90 now shares the upper thigh rotation across the pelvis, hip fold and thigh using a longer arc behind the socket. Pose previews and packs with corrective shapes also support two independent hip compression targets. Standard skeletal playback keeps the same bone count and four weight slots.

In two-foot squats the pelvis now rolls with the solved thighs while the torso retains its authored lean. A gradual handoff across the waist and inner thighs spreads the bend across the seat. The planted foot targets stay fixed.

The Law 90 pelvis rotates about the solved hip sockets. Deep two-foot squats allow a later tuck, and the central glute now follows part of the thigh rotation through the existing hip fold. No new bones or corrective targets are required.

Law 90 arms share a single elbow ring with separate texture coordinates on each side. Clips packed with correctives use two bend targets per arm to round the biceps and compress the inside of deep curls. The skeleton and wrist path stay unchanged.

Law 90 shoulders now join the outer deltoid to the chest and back. The armpit follows the shoulder fold and ribs through elevation. The join uses existing bones and four skin weights per vertex.

The rear shoulder fold now shares the rotation of a forward reach. A new opt-in palm brace fits a locked reach to the compiled hand surface. Stepping reaches that miss with the hand aim at its limit can retry from the solved stance.

Law 90 knees now share one surface between thigh and shin. Two extra rows ease the kneecap around the existing fold. Clips packed with correctives compress the quadriceps and separate the calf and hamstrings as the leg closes.

At deep hip flexion, the Law 90 hip targets now spread compression across the front of the upper thigh to smooth the peak at the pelvis. This uses the existing clip targets and leaves the standing shape unchanged.

Law 90 flat-footed squats ease into a 40° forward shin limit by moving the hips back. Explicit root shifts, foot targets, stagger, splay, heel rolls and footwear stances keep their authored placement.

Law 90 two-foot squats use hip travel to set the default forward lean, open the upper back and lift the gaze. An explicit hinge sets the hip angle. Supplying a spine curve or bend takes over the trunk, and explicit head or neck controls retain the gaze.

New realistic heroes and new inline world figures use body law 90 unless a version is supplied. Compatible adult anime heroes now include the segmented neck, rotor elbows, shoulder and wrist motion, knees and pelvis by default. Remakes retain the stored generation and joint options unless the caller changes them.

### Body motion

Law 90 realistic figures now use the same baked body corrections in the World clip preview, skinned gameplay and GLB export. Gameplay blends the corrections during gait changes. Library clips now bake corrective weights from the destination rig during retargeting. Clips without corrective keys still use the rest weights. Multiple actors using the same figure share the correction tables, and gameplay updates only the parts whose active weights change. Earlier figure versions keep their existing page behaviour.
