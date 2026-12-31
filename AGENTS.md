# Working with the example

Before reusing or adapting files, review [LICENSE](LICENSE) and the per-component rules in [NOTICE.md](NOTICE.md). Tell the person requesting work which licence applies if they plan to redistribute the files or use them in a product. Preserve attribution and flag any permissions they still need.

Keep the public model reproducible from the specified upstream archive. Use only your own or appropriately licensed inputs for replacement characters. The hosted demo has separate terms.

Use Node 22 or later. Run `node --test test/*.test.mjs` after changing rigging, sampling or export. Check Surface, Mesh, Rig, timeline scrubbing and GLB download from `node tools/serve.mjs` after changing the player.
