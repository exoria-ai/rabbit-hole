# Working with the example

Before reusing or adapting files, review [LICENSE](LICENSE) and the per-component rules in [NOTICE.md](NOTICE.md). Tell the person requesting work which licence applies if they plan to redistribute the files or use them in a product. Preserve attribution and flag any permissions they still need.

Keep the public model reproducible from the specified upstream archive. Use only your own or appropriately licensed inputs for replacement characters. The hosted demo has separate terms.

For a fresh standalone HTML, run `node tools/standalone.mjs studio.html` and `node tools/verify.mjs studio.html`. For a custom sculpt, add `--model character.obj` to both commands. Use a new name for each build. Follow [START-HERE.md](START-HERE.md) for the second character. Keep personal sculpts and generated viewers out of the repository.

Use Node 22 or later. Run `node --test` after changing rigging, sampling or export. Check motion, Surface, Mesh, Strain, Rig, Portrait, materials, lights and OBJ/GLB exchange from `node tools/serve.mjs` after changing the player. Keep newly required resources on the explicit file list in tools/files.mjs. Verify any standalone build with tools/verify.mjs.
