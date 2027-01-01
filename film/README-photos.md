# Character photo sets

One folder per character. Every picture is 640 x 640, and all the files with the same number line up pixel for pixel.

| Folder or file | What it is |
|---|---|
| `photo/000.webp` | The picture, background already cut out (the mask is the alpha channel) |
| `skeleton/000.webp` | The same view with the bones drawn over it |
| `parts/000.png` | Which body part each pixel belongs to. Pixel value = position in `part_names` |
| `depth/000.png` | Distance along the lens, 16-bit. Multiply by `depth_scale` to get units |
| `normal/000.webp` | Which way the surface faces, camera space, `rgb = n * 0.5 + 0.5`, lossless |
| `transforms.json` | Camera position, lens and every joint (pixel and 3D) for every picture |
| `rig.json` | The bones: name, parent, start, end, part colour |
| `ant.glb` | The rigged model: mesh, textures, skeleton, skin weights and moves |
| `sheet.jpg` | Every picture at a glance |

## The views
- `frames`: the character standing still, safe for 3D reconstruction. Four rings around it, wide and long lenses, and close-ups.
- `ortho_frames`: flat front, side, back and top views, like a blueprint.
- `action_frames`: caught mid-move (walking, biting, jumping). Each says which move and how far through it.

`frames` can be read as a normal NeRF or Gaussian-splat dataset (`transform_matrix` is camera-to-world, OpenGL axes, z up).

## What it can teach
- **Pictures to 3D shape:** `photo` + `transforms.json`, checked against `depth`, `normal` or the GLB
- **Picture to skeleton:** `photo` to the `joints` list
- **Auto-rigging:** strip the skeleton from the GLB and use its bones and weights as the answer
- **Part finding:** `photo` to `parts`

## Good to know
- The fine hairs in the photos are real strands. They aren't in the GLB, or in the depth, normal and parts pictures.
- These are all renders. A model trained only on them will need some real photos too before it copes with real photos.
- The insects are hard-shelled, so each patch of their skin follows one bone. The squirrel, hawk and fish bend smoothly between bones.
- Clips play at 30 frames a second.
