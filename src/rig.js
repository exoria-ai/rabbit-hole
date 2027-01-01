// Rabbit Hole · @AIMachineDream · See LICENSE and NOTICE.md before reuse.
// Joint rotations are XYZW, relative to parents, in world-aligned rest frames.
// Positions and translations are in metres. +Y points up and +Z faces forward.

export const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
export const mul = (a,k) => [a[0]*k, a[1]*k, a[2]*k]
export const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
export const cross = (a,b) => [
  a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]
]
export const unit = v => mul(v, 1/Math.max(Math.hypot(...v), 1e-12))
export const prod = (a,b) => [
  ...add(add(mul(a,b[3]), mul(b,a[3])), cross(a,b)), a[3]*b[3] - dot(a,b)
]
export function spin(q, v) {
  const t = mul(cross(q,v), 2)
  return add(v, add(mul(t,q[3]), cross(q,t)))
}

function matrix(out, i, [x,y,z,w], rest, posed) {
  let b = i*12
  out[b]   = 1-2*(y*y+z*z)
  out[b+1] = 2*(x*y-w*z)
  out[b+2] = 2*(x*z+w*y)
  out[b+4] = 2*(x*y+w*z)
  out[b+5] = 1-2*(x*x+z*z)
  out[b+6] = 2*(y*z-w*x)
  out[b+8] = 2*(x*z-w*y)
  out[b+9] = 2*(y*z+w*x)
  out[b+10]= 1-2*(x*x+y*y)
  for (let r=0; r<3; r++,b+=4) {
    out[b+3] = posed[r] - (out[b]*rest[0] + out[b+1]*rest[1] + out[b+2]*rest[2])
  }
}

// Upper limbs give twist back at the proximal end. Lower limbs pick up twist
// from the wrist or ankle. Keep the branch invariant under q -> -q.
export function twist(def, local, i) {
  const c = def.control[i], d = def.driver[i]
  if (d < 0) return [0,0,0,1]
  const q = local[d], axis = def.bone[c]
  const s = q[3] < 0 ? -1 : 1
  const half = Math.atan2(s*dot(q,axis), s*q[3]) * (def.fraction[i] - (d===c ? 1 : 0))
  return [...mul(axis, Math.sin(half)), Math.cos(half)]
}

// Forward kinematics for 64 controls, then 88 skinning matrices.
// Each matrix has three vec4 rows, with translation in the last column.
export function palette(def, local, root, distribute=true) {
  const {j, parent, control, driver} = def
  const world = [local[0]], position = [add(j[0],root)]
  const m = new Float32Array(control.length*12)
  for (let i=1; i<j.length; i++) {
    const p = parent[i]
    world[i] = prod(world[p], local[i])
    position[i] = add(position[p], spin(world[p], sub(j[i],j[p])))
  }
  for (let i=0; i<control.length; i++) {
    const c = control[i]
    let q = world[c]
    if (distribute && driver[i]>=0) q = prod(q, twist(def,local,i))
    matrix(m, i, q, j[c], position[c])
  }
  return {m, world, position, local, root}
}

// Reference implementation for CPU clients, regression tests and foot contact.
// The player uses the equivalent six-influence compute shader.
export function skin(m, rest, index, weight, out, first=0, last=rest.length/3) {
  for (let v=first; v<last; v++) {
    const k=v*6, p=v*3, x=rest[p], y=rest[p+1], z=rest[p+2]
    let a=0, b=0, c=0
    for (let j=k; j<k+6; j++) {
      const w=weight[j]
      if (!w) break
      const o=index[j]*12
      a+=w*(m[o]*x+m[o+1]*y+m[o+2]*z+m[o+3])
      b+=w*(m[o+4]*x+m[o+5]*y+m[o+6]*z+m[o+7])
      c+=w*(m[o+8]*x+m[o+9]*y+m[o+10]*z+m[o+11])
    }
    out[p]=a
    out[p+1]=b
    out[p+2]=c
  }
  return out
}
