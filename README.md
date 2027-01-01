# Rabbit Hole · Motion study

Inspect a working character rig in a browser, then take the same motion into a 3D tool. One neutral Google GNM body drives 13 sequences, from a single walking stride to an airborne turn. Pause a kick, orbit it, switch from surface to joints and move the body-shape slider without losing the pose.

[Downloads](https://github.com/exoria-ai/rabbit-hole/releases) · [Noncommercial terms](NOTICE.md) · [Contact @AIMachineDream](https://x.com/AIMachineDream)

![A flying roundhouse on the neutral training rig in the browser](preview.png)

This example shares the rig, sampled movements, skinning math and a small WebGPU player. It includes a synthetic training suit on the stock template. The hosted cast, fitted faces, hair, wardrobe, muscle surfaces, detailed skin shaders and the original simulation tools stay in the full project.

## Try it

For a quick look, download **Rabbit-Hole-Study.html** from [Releases](https://github.com/exoria-ai/rabbit-hole/releases) and open it in a WebGPU browser. It includes the rig, player, motions and notices. Choose **Fight sequence**, pause on a kick and switch between **Surface**, **Mesh** and **Rig** to see how the pose is built.

For Blender or another glTF viewer, download **Rabbit-Hole-Study.glb**. If the importer uses only four weights per vertex, choose **Rabbit-Hole-Study-4-weights.glb**. Both include all 13 clips.

## Run from source

Use Node.js 22 or later. All runtime assets are included. The player makes no external requests.

```sh
node tools/serve.mjs
```

Open [127.0.0.1:8080](http://127.0.0.1:8080) in a WebGPU-capable browser. Pass `0` after the command for a free port. You can also serve the directory as static files on HTTPS. The browser needs a server for modules and binary assets.

- Click a movement to play it. Use the timeline to pause and scrub. Space toggles playback when the canvas has focus. Arrow keys step through samples while paused.
- Drag to orbit, right-drag to pan and scroll to zoom. On touchscreens drag with one finger or pinch and move with two. R resets the view.
- Use **Rig** to inspect the joints or **Mesh** for the triangle edges. Try **Distribute twist** on the forearm during One-two. Shape moves one stock GNM coordinate from −1 to +1.
- **Export GLB** saves the current movement with the displayed body shape and twist setting. The clip includes all samples at its original speed. Viewing mode, playback speed, camera and environment are preview settings.

To rebuild the single-file player, put `esbuild` on the command path or set `ESBUILD` to its executable path. The release uses esbuild 0.28.2. This optional packaging step is the only JavaScript build step.

```sh
node tools/standalone.mjs study.html
```

## Use with other tools

```sh
node tools/export.mjs study.glb
node tools/export.mjs compatible.glb --four
```

Both commands create a new GLB containing the neutral rig, vertex colours and all 13 named animations. The default preserves six weights in two glTF attribute sets. For a loader that reads only JOINTS_0 and WEIGHTS_0, the second command keeps and renormalizes the four largest weights. Expect small deformation differences at joints. Import the file as glTF 2.0 and choose an animation. The exports embed attribution in asset.extras.notices. Keep the notices with files that leave the project.

## Use the rig without a GPU

```js
import {loadRig, loadClips} from './tools/read.mjs'
import {sample} from './src/assets.js'
import {palette, skin} from './src/rig.js'

const rig = loadRig()
const clip = loadClips().get('scythe')
const {local, root} = sample(clip, clip.peak)
const {m, position} = palette(rig, local, root)
const xyz = new Float32Array(rig.position.length)
skin(m, rig.position, rig.index, rig.weight, xyz)
console.log(position[11], xyz.length / 3)  // right hand in metres and vertex count
```

## How it works

1. [assets.js](src/assets.js) reads the stock mesh and local rotations. Shape changes the template and the eye joint anchors together. Keys interpolate on the shorter quaternion arc.
2. [rig.js](src/rig.js) walks the 64-control hierarchy in parent order. It distributes twist along the limbs and makes 88 three-row transforms. Each includes the offset from the rest anchor.
3. [renderer.js](src/renderer.js) uploads a small joint palette per pose. [studio.wgsl](src/studio.wgsl) skins positions and normals with six influences and shades the synthetic panels. A paused scene draws only when something changes.
4. [glb.js](src/glb.js) bakes the same twist adjustments into standard animated child nodes. Four additional pivots keep the proximal rotation corrections separate from the control chain. A GLB can therefore have 92 joint nodes for 88 deformation transforms.

The player interpolates recorded poses and repeats the actions in place. Walk and Run each store one full stride. Root height was adjusted for ground contact on the mean body. Changing the shape, interpolating between samples, or importing into a different renderer can shift contact slightly.

Each frame sends just over 5 KiB of uniforms, including the camera and rig overlay. The vertex shader applies up to six weights per vertex. Changing Shape updates only positions, normals and panel distances. The joint indices, weights and triangles stay on the GPU. Mesh creates its unique edge list on first use. Pausing playback stops the render loop until the view changes.

## Inspect or replace the data

All numeric arrays are little-endian. Coordinates are right-handed, in metres, with +Y up and the body facing +Z. In the world-aligned rest orientation the local rotations are identity.

| File | Layout |
| --- | --- |
| data/neutral.json | Bind anchors, parent indices, driver mapping, fractions, bone axes and binary slices as [byte offset, element count] |
| data/neutral.bin | Float32 positions and shape deltas, uint16 triangle indices, six uint8 indices and six float32 weights per vertex, uint8 part identifiers |
| data/motions.json | Clip byte offsets, counts, seconds, loop flags and suggested view cues |
| data/motions.bin | Each clip stores all pelvis offsets first as XYZ float32, then all local rotations in frame order as 64 XYZW int16 tuples scaled by 32,767. Each sample occupies 524 bytes across those two blocks. |

For your own motion, keep the controller order in neutral.json. Translate the pelvis relative to the rest anchor. Express child rotations in parent space, convert to the rig's rest axes and normalize before packing. Store a closed clip without duplicating its first key, or set loop to false to interpolate through a distinct final key. The Back tuck includes its endpoint.

To rebuild the stock model, fetch the pinned Google archive in [NOTICE.md](NOTICE.md), install NumPy in a Python environment and run the following. This step is optional.

```sh
python3 tools/pack_gnm.py /path/to/gnm_body.npz --out rebuilt
node --test test/*.test.mjs
```

Tests cover asset integrity, the rest pose, signed quaternion equivalence, ground contact at every stored pose and an independent evaluation of exported glTF transforms against the player.

## Reuse

The original software is available for noncommercial work under [PolyForm Noncommercial 1.0.0](LICENSE). Original motions use [CC BY-NC 4.0](licenses/CC-BY-NC-4.0.txt) except Run, which uses CC BY 4.0. Google GNM retains the upstream Apache 2.0 terms. This edition is source-available. See [NOTICE.md](NOTICE.md) for the full breakdown and credits.

For help bringing a custom character, rig or animation system into your browser project, [contact @AIMachineDream](https://x.com/AIMachineDream).
