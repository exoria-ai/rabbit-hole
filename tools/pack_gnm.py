"""Extract the unmodified mean and one public shape axis from Google GNM Body v4."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

SOURCE = '262c7a3ff1a3b28926b3b251324a58c465eace7a8d1950c9da28f41db3556353'


def pack(path, output):
    if sha256(path.read_bytes()).hexdigest() != SOURCE:
        raise ValueError("Expected the official GNM v4 Body archive pinned in NOTICE.md")
    with np.load(path, allow_pickle=False) as model:
        def deform(key):
            return model['deformation_rig/' + key]

        # A positive list. Do not pack an arbitrary fitted model, sidecars or textures.
        xyz = model['template_vertex_positions']
        tri = model['triangles']
        weights = deform('skinning_weights').T
        if (np.count_nonzero(weights, axis=1).max() != 6 or np.min(weights) < 0
                or tri.min() < 0 or tri.max() >= len(xyz) or len(xyz) > 65535):
            raise ValueError("Unexpected topology or weights")
        indices = np.argsort(-weights, axis=1, kind='stable')[:, :6]
        values = np.take_along_axis(weights, indices, axis=1)
        np.testing.assert_allclose(values.sum(axis=1), 1, atol=1e-6)
        # Keep the vertex and control-joint deltas of the same stock coordinate.
        axis = model['identity_names'].tolist().index('body_000')
        joint_delta = model['joint_identity_basis'][axis].tolist()
        groups = dict(zip(model['vertex_group_names'], model['vertex_groups']))
        ids = np.zeros(len(xyz), dtype='u1')
        for code, key in enumerate(('eyes', 'mouth_sock', 'teeth', 'tongue'), 1):
            ids[groups[key] > 0.5] = code
        # One bit per stock semantic mask. No scan, expression weights or reference image.
        region_keys = ('upper_lip', 'lower_lip', 'left_brow_region', 'right_brow_region',
                       'left_cheek_region', 'right_cheek_region', 'eye_exteriors', 'head')
        regions = np.zeros(len(xyz), dtype='u1')
        for bit, key in enumerate(region_keys):
            regions |= (groups[key] > .5).astype('u1') << bit
        parts = {
            'position': xyz.astype('<f4'),
            'delta': model['vertex_identity_basis'][axis].astype('<f4'),
            'triangles': tri.astype('<u2'),
            'index': indices.astype('u1'),
            'weight': values.astype('<f4'),
            'part': ids,
        }
        doc = {
            'version': 1,
            'source': 'Google GNM Body v4.0, template and body_000. See NOTICE.md',
            'license': 'Apache-2.0, see licenses/Google-GNM.txt',
            'sourceSha256': SOURCE,
            'names': model['joint_names'].tolist(),
            'parent': model['joint_parent_indices'].tolist(),
            'j': model['template_joint_positions'].tolist(),
            'jointDelta': joint_delta,
            'bone': model['bone_aligned_template_joint_orientations'][:, :, 2].tolist(),
            'control': deform('control_joint_indices').tolist(),
            'driver': deform('twist_driver_indices').tolist(),
            'fraction': deform('twist_fractions').tolist(),
            'deformNames': deform('joint_names').tolist(),
            'arrays': {},
        }
    blob = bytearray()
    for key, array in parts.items():
        blob.extend(bytes(-len(blob) % 4))
        doc['arrays'][key] = [len(blob), array.size]
        blob.extend(array.tobytes())
    doc['sha256'] = sha256(blob).hexdigest()
    output.mkdir(parents=True, exist_ok=True)
    (output / 'regions.bin').write_bytes(regions.tobytes())
    (output / 'neutral.bin').write_bytes(blob)
    (output / 'neutral.json').write_text(json.dumps(doc, indent=2) + '\n', encoding='utf-8')
    print(f"{len(xyz):,} vertices, {len(tri):,} triangles, {len(blob):,} bytes  {doc['sha256']}")


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('gnm_body', type=Path)
    cli.add_argument('--out', type=Path, default=Path(__file__).resolve().parents[1] / 'data')
    args = cli.parse_args()
    pack(args.gnm_body, args.out)
