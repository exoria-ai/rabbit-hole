# Rabbit Hole · Studio

Required Notice: Copyright © 2026 @AIMachineDream · Rabbit Hole · https://x.com/AIMachineDream

For a custom rig, animation pipeline or browser implementation, contact [@AIMachineDream](https://x.com/AIMachineDream).

## Terms by component

- The original studio player, rig implementation, shaders, tools, examples, tests and documentation are offered under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/). See LICENSE. This is source-available software.
- The original contributions to the motion sequences in data/motions.bin and data/motions.json, except Run, are offered under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Credit Rabbit Hole by @AIMachineDream and include these references and changes. See licenses/CC-BY-NC-4.0.txt.
- The Run cycle is included under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the University of Bath attribution below. See licenses/CC-BY-4.0.txt.
- Google GNM model data retains the upstream terms below. Rights in third-party and public-domain inputs are unaffected. The same component terms travel with exports. Retain the relevant notices, describe your changes and include the applicable licences when sharing derivatives.

## Model

Google GNM Body v4.0 © Google LLC and contributors, [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). See licenses/Google-GNM.txt for the upstream licence including the MIT attribution for the tongue. The model source is the [official gnm_body.npz](https://huggingface.co/google/gnm-v4/blob/8d61589a34a9d2edbaf29a36bf280421f3aab632/v4_0/gnm_body.npz). The [upstream licence](https://github.com/google/GNM/blob/69a73d4e70c0daacdb2af9e71cc8e52260868781/LICENSE) is included verbatim.

The modified files data/neutral.bin and data/neutral.json contain a repackaged subset of the template, its topology and skeleton, the body_000 axis, part identifiers and six sparse weights per vertex. The neutral positions in these files are unchanged. At runtime the default starter applies the shape adjustments in src/starter.js. A build made with a custom sculpt carries its supplied coordinates separately. The additional modified file data/regions.bin packs eight stock vertex groups into one byte per vertex. The player generates an opaque synthetic suit, fibres and surface details at run time. Export converts the skeleton to glTF nodes and bakes the twist rotations. The optional four-weight export discards the smallest weights and normalizes the remainder.

## Motions

The sample motions were retargeted to the template with quantized joint rotations, pelvis offsets and recalculated ground alignment.

Walk uses pooled movement and loading data from Van Criekinge et al. (2023). The two datasets were reduced to gait targets for a fitted walking cycle.
https://doi.org/10.6084/m9.figshare.24192480.v1
https://doi.org/10.6084/m9.figshare.24192489.v1

Grounded strikes draw on the Kyokushin karate dataset by Szczęsna, Błaszczyszyn and Pawlyta. The combinations and flight phases were constructed for this rig.
https://doi.org/10.6084/m9.figshare.12315629.v1
The walking and karate datasets carry the CC0 dedication.
https://creativecommons.org/publicdomain/zero/1.0/

Run draws on Full Body Kinematics and Ground Reaction Forces of Fifty Heterogeneous Runners Completing Treadmill Running at Various Speeds and Gradients. Josh Carter, Xi Chen, Dario Cazzola, Grant Trewartha and Ezio Preatoni, University of Bath (2024). The simulated cycle fits marker and force targets averaged from 798 aligned strides by five runners.
https://doi.org/10.15125/BATH-01341
Creative Commons Attribution 4.0 International
https://creativecommons.org/licenses/by/4.0/

## Credits

Parts of the skin, lighting and hair algorithms adapt [Nobody](https://lab.edizegemercan.com/play/nobody/?lang=en) by Ediz Ege Mercan, under the MIT licence. See licenses/Nobody-MIT.txt for the complete copyright and permission notice.

[Human in Motion](https://human-in-motion.ai/) by Eichi Yorozu informed the full project's movement and clothing studies. This example includes no adapted tissue data, anatomical atlas, reference imagery or studio character assets.

The expression control uses valence and arousal as described in A Circumplex Model of Affect by James A. Russell (1980), https://doi.org/10.1037/h0077714. Its labels and deformations are specific to this example.
