# Rabbit Hole · Studio

Watch a walk cycle, pause on a step and switch to **Strain** to see where the mesh stretches. Rabbit Hole runs a rigged character, 13 movements and a lighting studio in your browser.

[**Download the studio**](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Rabbit-Hole-Study.html) · [Source ZIP](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Rabbit-Hole-Noncommercial.zip) · [Animated GLB](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Rabbit-Hole-Study.glb) · [Build your own character](START-HERE.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="preview.png">
  <img src="walk.webp" alt="A woman in a teal and gold training suit walking, with a close-up of her face and a view of her moving rig." width="1390">
</picture>

*One stride from Walk, rendered three ways with the included starter. [Still image](preview.png)*

## Try it

Open the downloaded HTML in a WebGPU browser. Press **Play** to pull back from the opening portrait and start walking. Click **Walk** to choose another movement. Drag to turn the camera, scroll to zoom and use the timeline to pause on any pose. The viewer works offline.

- **Model** shows the surface, mesh, strain or rig. Teal marks compression and amber marks stretch relative to the rest shape. This measures changes in edge length.
- **Style** changes the eyes, hair, lips, suit, trim and foil. **Mood** blends expressions.
- **Studio** controls the softbox, lens, aperture, fill, eye highlights and backdrop.

The starter is a stylized sculpt on the public Google GNM body. [Juniper](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Juniper.html) is a second example with different facial proportions, hair guides and fabric. Both use the same rig. The detailed characters, simulated garments, anatomical models and soundtrack from the full demo are separate.

## Build from source

Extract the ZIP and use Node.js 22 or later in the folder containing `package.json`. No dependency install or network connection is required.

```sh
node tools/standalone.mjs studio.html
node tools/verify.mjs studio.html
```

Open `studio.html` directly, or run `node tools/serve.mjs` for a local preview at [127.0.0.1:8080](http://127.0.0.1:8080). Use `node tools/serve.mjs 0` for an automatically selected port.

## Make a character

Follow [the workshop](START-HERE.md) to build Juniper or edit your own sculpt. The short example below changes the starter’s shoulders and cheekbones and embeds the result in a standalone viewer.

```sh
node tools/example.mjs edit.obj
node tools/standalone.mjs own.html --model edit.obj
node tools/verify.mjs own.html --model edit.obj
```

Open `own.html` and move **Model → Custom** between stock and the edited shape. **Load OBJ** previews a sculpt for the current tab. Building with `--model` saves its coordinates in the HTML. Anyone with the file can extract that geometry. See the [mesh requirements](MODEL.md) before sculpting.

## Controls

Shift-drag or right-drag to pan. Pinch to zoom or use two fingers to pan on touchscreens. With the canvas focused, Space toggles playback, arrow keys step paused frames, R restores the figure and F toggles full screen where supported. The camera icon saves a PNG.

Enable **Slow orbit at impact** for a camera move around the peak of an action. Dragging or zooming returns camera control to you.

## How it works

| Stage | Code | What happens |
| --- | --- | --- |
| Motion | [assets.js](src/assets.js), [rig.js](src/rig.js), [stage.js](src/stage.js) | Interpolate 64 local rotations, distribute twist across 88 transforms, and frame a sampled swept volume. Orbit timing integrates the speed ramp without jumping to a new pose. |
| Deformation | [model.js](src/model.js), [studio.wgsl](src/studio.wgsl) | Pack six joints per vertex, deform the template, then recompute normals and signed curvature from neighbouring triangles. The lamp, surface and wireframe share one posed buffer. |
| Surface detail | [passes.js](src/passes.js), [fields](shaders/fields) | Generate iris fibres, follicles, cell boundaries, lip relief and pigment in GPU memory. Gradient fields are scaled in texels per millimetre. |
| Materials | [weave](shaders/weave.wgsl), [dermis](shaders/dermis.wgsl), [iris](shaders/iris.wgsl), [water](shaders/water.wgsl), [foil](shaders/foil.wgsl) | Evaluate knit seams, satin reflection, brushed wool, skin relief, iris colour, wet highlights and foil facets against the studio lights. |
| Hair | [fibres.js](src/fibres.js), [strands](shaders/strands.wgsl) | Seed eyebrows, lashes and hair on template triangles. Precompute the eight points of each bob guide in rest space. Project ribbons with subpixel coverage and store optical depth separately from opaque surfaces. |
| Lighting and camera | [stage](shaders/stage.wgsl), [camera.js](src/camera.js), [lens.js](src/lens.js) | Combine a rectangular key, fill, rim, shadow map and contact shadows. A thin lens uses a cropped 35.9 × 24 mm sensor. Focus favours an in-frame, forward-facing eye and falls back to projected joints. |
| Image | [renderer.js](src/renderer.js), [film](shaders/film), [optics.js](src/optics.js) | Spread diffuse light separately from highlights, integrate aperture samples, grade the result and antialias edges. After a short pause the surface view refines over four passes, then rendering stops. |
| Export | [glb.js](src/glb.js) | Bake twist into glTF child nodes and store animated joint rotations and root positions with a simple vertex-colour suit. |

The WGSL in `shaders/fields` and `shaders/film` is generated shader source. It runs directly in the browser. Edit these files to change the individual kernels. [programs.js](src/programs.js) gives their order and separates the shared material module from independent compute programs.

## Checks and exchange

```sh
node --test
node tools/export.mjs motion.glb
node tools/export.mjs compatible.glb --four
```

The [release](https://github.com/exoria-ai/rabbit-hole/releases/tag/v0.3.0) includes a [four-weight GLB](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Rabbit-Hole-Study-4-weights.glb) and [Juniper’s rig](https://github.com/exoria-ai/rabbit-hole/releases/download/v0.3.0/Juniper.glb).

CLI exports contain all 13 movements. The GLB button exports just the selected movement, with its model, shape and twist settings. `--four` keeps the four largest influences for importers without a second joint set. Both exports use a simple vertex-colour suit. The detailed shaders, expressions, hair, optics and camera timing stay in the viewer.

The tests cover the startup camera, body topology, every stored motion sample, GLB reconstruction, OBJ validation, shader inventory, browser resource list and build. The verifier compares the entire HTML against a fresh build from these sources. To inspect the packaging, start at [html.mjs](tools/html.mjs). It maps the local ES modules to embedded URLs with an import map and replaces the development reader with [inline.js](tools/inline.js).

### Optional upstream rebuild

To verify the stock inputs independently, obtain the pinned archive in [NOTICE.md](NOTICE.md). The release used Python 3.12.13 and NumPy 2.3.5 for this separate step.

```sh
python3 tools/pack_gnm.py /path/to/gnm_body.npz --out rebuilt
```

Compare the resulting `neutral.bin`, `neutral.json` and `regions.bin` with the files in `data`. The packer checks the archive SHA-256 first. The motion bank is already included.

## Reuse

The original code is available under [PolyForm Noncommercial 1.0.0](LICENSE). Original motion contributions use [CC BY-NC 4.0](licenses/CC-BY-NC-4.0.txt), except Run, which uses [CC BY 4.0](licenses/CC-BY-4.0.txt). The Google GNM model retains its upstream terms. Read the [component notices and credits](NOTICE.md) before redistributing.

For help implementing a character, animation rig or browser renderer, contact [@AIMachineDream](https://x.com/AIMachineDream).
