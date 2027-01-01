# Make a character in Rabbit Hole

The starter uses Google GNM Body v4. Build it once, then use the Juniper example to see how a small set of changes to the face, hair, lighting and fabric alters the same walk.

## First run

Unzip the whole folder. Use Node.js 22 or later and a desktop browser with WebGPU enabled. Run each command from the folder containing this guide and package.json. No package install, server, account, Python or Blender is needed to build the examples.

**Build the supplied character**

```sh
node tools/standalone.mjs Starter.html
node tools/verify.mjs Starter.html
```

Double-click **Starter.html**. In Model, move the blend between the stock mesh and the starter. Select Figure and play a kick. Pause, open Model and try Strain. The colours show stretching and compression in the mesh. Muscle activation would require separate data.

**Build a second character**

```sh
node examples/Juniper.mjs MyStudy
```

Open **MyStudy/Portrait.html**. It should start on a dark bob, amber eyes, a grey background and a new suit pattern. Open Model and look for **Custom mesh**. Reload, then play a movement. The same face should still be there.

This command makes a new editable copy. It writes the rest mesh as **Portrait.obj**, checks for flipped triangles across three body shapes, builds and checks the HTML, then exports all 13 motions as **Portrait.glb**. The GLB carries the animated mesh and skeleton. The hair, lighting, skin and fabric shaders run in the HTML. The GLB button inside the viewer saves only the selected motion.

## Make it yours

Edit the small `portrait` block at the top of [examples/Juniper.mjs](examples/Juniper.mjs). Give the next build a new folder name to keep the previous result. The example changes cheek and jaw positions in millimetres, chooses materials and lights, shortens the hair guides and uses rest coordinates for a pattern that moves with the suit.

For a hand sculpt, open **Starter.html** and use **Model → Save OBJ**. Keep the vertex and face order. In Blender, use −Z forward and Y up on both import and export. Keep the scale and origin, sculpt without remeshing and export just the one mesh. Preview through **Load OBJ**. That preview lasts for the current tab. To keep it after reload, save the sculpt as **Face.obj** in the project folder and run either command.

```sh
node tools/standalone.mjs MyFace.html --model Face.obj
node examples/Juniper.mjs MyVariant --model Face.obj
```

The first uses the starter studio. The second applies the example styling to the supplied geometry. Both copy only validated positions from the OBJ into the HTML. Anyone who receives that HTML can recover its geometry. Use a design cleared for that audience.

## Where to make changes

| Goal | Start here |
| --- | --- |
| Sculpt a new identity | [Model contract](MODEL.md) and [starter](src/starter.js). Use the same topology for a first pass. A different mesh needs its own mapping, weights, regions and anchors. |
| Refine the silhouette | [Hair guides](src/fibres.js) and [strand shader](shaders/strands.wgsl). Check the temples, profile and nape in motion. |
| Add surface detail | [Materials](src/materials.js) and [shaders](shaders). Look at the same pose before and after moving the light. |
| Adjust expression or photography | [Mood](src/mood.js), [lighting defaults](src/frame.js) and [lens](src/lens.js). Keep the camera fixed for comparisons. |
| Wire a new feature into the build | [Player](src/app.js), [resource list](tools/files.mjs) and [HTML packer](tools/html.mjs). Test the file offline with the checkout closed. |

For further edits to the generated copy, work in **MyStudy**. Use the following commands there. The model flag embeds the new face in the HTML. The development server opens on the supplied starter and allows a local OBJ preview.

```sh
node --test test/*.test.mjs
node tools/standalone.mjs Revised.html --model Portrait.obj
node tools/verify.mjs Revised.html --model Portrait.obj
```

Review the face in front, profile and three-quarter views. Then inspect a smile, a turn and a high kick. Preserve the starter files and all [component notices](NOTICE.md).
