// Asset readers use plain ArrayBuffers, so the browser and Node share one decoder.
export function readRig(def, blob) {
  if (def.version !== 1 || def.j.length !== 64 || def.control.length !== 88)
    throw new Error('Unsupported rig')
  const schema = {
    position: Float32Array, delta: Float32Array, triangles: Uint16Array,
    index: Uint8Array, weight: Float32Array, part: Uint8Array
  }
  const rig = {...def}
  let end = 0
  for (const [key, T] of Object.entries(schema)) {
    const [at, size] = def.arrays[key]
    if (at !== Math.ceil(end/4)*4) throw new Error('Bad ' + key + ' offset')
    rig[key] = new T(blob, at, size)
    end = at + rig[key].byteLength
  }
  const n = rig.position.length/3
  if (end !== blob.byteLength || rig.part.length !== n || rig.delta.length !== 3*n ||
      rig.index.length !== 6*n || rig.weight.length !== 6*n || rig.triangles.length%3)
    throw new Error('Damaged mesh')
  return rig
}

export function reshape(rig, value) {
  const {position, delta, jointDelta} = rig
  const rest = new Float32Array(position.length)
  for (let i=0; i<rest.length; i++) rest[i] = position[i] + value*delta[i]
  const j = rig.j.map((point,i) => point.map((x,a) => x + value*jointDelta[i][a]))
  return {...rig, position:rest, j}
}

export const stride = 12 + 64*4*2
export function readClips(manifest, blob) {
  if (manifest.version !== 1 || manifest.stride !== stride) throw new Error('Unsupported pose bank')
  const clips = new Map()
  let end=0
  for (const c of manifest.clips) {
    if (end !== c.offset || clips.has(c.id) || !(c.seconds>0) || !(c.frames>1))
      throw new Error('Bad motion descriptor')
    end += stride*c.frames
    clips.set(c.id, {...c,
      roots: new Float32Array(blob, c.offset, c.frames*3),
      rotations: new Int16Array(blob, c.offset+c.frames*12, c.frames*256)})
  }
  if (end !== blob.byteLength || !clips.size) throw new Error('Damaged motion data')
  return clips
}

// Phase is 0..1. Only clips marked as cyclic interpolate across the seam.
// At native sample density, shortest-path normalized lerp preserves joint lengths.
export function sample(clip, phase) {
  const {frames, loop, roots, rotations:q} = clip
  const f = Math.min(1,Math.max(0,phase)) * (frames - (loop ? 0 : 1))
  const a = Math.floor(f)%frames, b = (a+1)%frames, u = f-Math.floor(f)
  const root = [0,1,2].map(k => roots[a*3+k]*(1-u) + roots[b*3+k]*u)
  const local = []
  for (let k=0; k<256; k+=4) {
    const x=256*a+k, y=256*b+k
    let dot=0
    for (let j=0; j<4; j++) dot+=q[x+j]*q[y+j]
    const t = dot<0 ? -u : u
    const r = [0,1,2,3].map(i => q[x+i]*(1-u) + q[y+i]*t)
    const n = Math.hypot(...r)
    if (n<1) throw new Error('Invalid joint rotation')
    local.push(r.map(v=>v/n))
  }
  return {local,root}
}
