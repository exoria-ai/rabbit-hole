# Bring your own model

## Get a template

From the extracted source folder, save one or both rest meshes. The first is the initial stylized sculpt and the second is the unmodified template.

```sh
node tools/example.mjs starter.obj --starter
node tools/example.mjs stock.obj --stock
```

The equivalent **Model → Save OBJ** in the viewer exports the current Stock-to-Starter or Stock-to-Custom blend. The separate Shape axis, expressions and playing pose are excluded so a reimport keeps a clean bind pose.

## Edit and keep your sculpt

1. Import `starter.obj` as a single object. Coordinates use metres with +Y up and +Z forward. In Blender 5.2 use −Z forward and Y up in both the OBJ importer and exporter.
2. Move vertices in Edit Mode or sculpt without dynamic topology. As a first test, select the shoulder loops, turn on proportional editing and broaden them slightly. Keep the eye sockets and joint centres close to their original locations.
3. Keep all 37,105 vertices in order, including eyes, mouth, teeth and tongue. Preserve the order and winding of all 74,000 triangles. Avoid welding, splitting objects, subdivision, modifiers, remeshing or moving the origin. Export only the selected object as `character.obj` with normals, UVs, colours and materials off.
4. Use **Model → Load OBJ** to preview the edit locally. Check the eyelids, mouth corners, shoulders, hands and ankles in motion and at both ends of Shape. Open Strain to find stretched regions. Restore reverses the preview. Reloading discards a file selected in the browser.
5. Build a standalone copy to keep the new model on every open.

```sh
node tools/standalone.mjs character.html --model character.obj
node tools/verify.mjs character.html --model character.obj
node tools/export.mjs character.glb --model character.obj
```

The adapter checks the triangle stream and accepts finite positions within 20 cm per coordinate of stock, up to 24 MB. It ignores OBJ comments, materials, paths, normals and textures. It cannot judge anatomy or recover a changed vertex order. The edit reuses the stock weights, joint centres, appearance chart and fibre roots. Give the model its own notices before distribution.

## How the worked example changes the mesh

[example.mjs](tools/example.mjs) starts from [starter.js](src/starter.js), applies two smooth falloffs and writes the template faces unchanged. For a second version, change the shoulder coefficient `.065` to `.025`, save the source and run the example with a new output name. Rebuild the viewer with that OBJ. Compare exported positions or move **Custom** back to zero to see what changed from the common template.

## Finishing the studio with original inputs

| Goal | Starting point | Work to add |
| --- | --- | --- |
| A family of faces | [starter.js](src/starter.js), [model.js](src/model.js) | Sculpt independent targets on one topology. Give each a material preset. Blend corresponding positions and any joint corrections. Test intermediate poses. |
| Facial performance | [studio.wgsl](src/studio.wgsl), [mood.js](src/mood.js) | Supply expression targets and correctives. Fit inner lids, teeth, tongue and gaze to your model. The existing fields give broad expressions. |
| Detailed skin and hair | [dermis](shaders/dermis.wgsl), [fibres.js](src/fibres.js) | Supply pigment, roughness and pore data under neutral lighting. Author guide curves and root attachments. Check them through turns and expressions. |
| Separate clothes | [finish](shaders/finish.wgsl), [renderer.js](src/renderer.js) | Fit garment meshes and provide weights, clearance, collision handling and seams. The sample changes the surface of a single opaque suit. |
| Anatomy | [inspection](shaders/inspection.wgsl), [rig.js](src/rig.js) | Author separate muscle and bone surfaces with joint attachments. Measure or simulate activation independently. Strain and joint links are mesh diagnostics. |
| Directed sequence | [stage.js](src/stage.js), [assets.js](src/assets.js) | Add your own sequence and camera cues, with compatible contacts and a single retimed clock for any licensed audio. The sample plays individual silent clips. |

The optical blur uses screen depth. A hidden eye or an extreme angle can give a different focus target than a through-the-lens system. The bob follows the head without a strand simulation. Hand and hair contacts need inspection after substantial edits.

## Supply another topology

A new topology requires an adapter in code. A glTF or arbitrary OBJ cannot be dropped onto the existing controller layout.

- [assets.js](src/assets.js) and [rig.js](src/rig.js) expect 64 controls ordered parent first, with 88 deformation transforms and joint axes in the rest frame. Keep this hierarchy to reuse the motion bank. Retarget an incompatible skeleton first.
- Supply xyz positions, triangle indices, six joint indices and six weights per vertex. Sort weights in descending order, normalize each row and put unused zeroes last. Indices address the 88 deformation transforms. The example uses uint16 triangle indices. Provide a zero position delta and zero joint deltas if no shape axis is available.
- Supply part codes 0 for exterior, 1 for eyes, 2 for mouth interior, 3 for teeth and 4 for tongue. Boundary triangles must belong to one material. The region byte packs upper lip, lower lip, left brow, right brow, left cheek, right cheek, eye exterior and head in bits 0 through 7. The example consumes the lip and cheek flags and derives strand placement from the stock chart.
- Replace the stock-space panel distances in [surface.js](src/surface.js), the head chart and expression offsets in [studio.wgsl](src/studio.wgsl), the collar and eye coordinates in [finish.wgsl](shaders/finish.wgsl) and the root sampler in [fibres.js](src/fibres.js). Regenerate adjacency and batches by constructing a new renderer. Review the eye joint and head-row indices in camera.js and strands.wgsl.
- Bind anchors are in metres. Shader positions and light distances are in millimetres. The renderer handles conversion at the boundary. Use the full test suite and include notices for your own geometry and dependencies with exports.

## Data layout

All arrays are little-endian. The JSON files describe each binary. `neutral.json` indexes position and delta as float32, triangles as uint16, joints as uint8, weights as float32, and part as uint8. Each slice is a byte offset and element count, aligned to four bytes. `regions.bin` has one byte per vertex.

In `motions.bin`, each clip starts with all root offsets as XYZ float32 followed by its local joint rotations in frame order. Each rotation is XYZW int16 divided by 32,767. The two blocks use 524 bytes per sample together. Motion metadata supplies byte offsets, frame counts, duration, loop flags and impact cues. Cyclic clips omit a duplicate closing key. The sampler uses the shorter quaternion arc.
