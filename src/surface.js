// Signed panel distances in template space let the shader antialias moving seams.
function panels(rig,i) {
  const p=3*i, x=Math.abs(rig.position[p]), y=rig.position[p+1], z=rig.position[p+2]
  const off=-0.06
  if (rig.part[i]) return [off,off,off,0.04]
  if (y>1.434) {
    const visor=Math.min(z-.049, .022-Math.abs(y-1.601-x*.055))
    return [y-1.454,off,Math.min(.010-Math.abs(z-.024),y-1.505,1.633-y),visor]
  }
  // A bent arm can overlap a hip in the projected pattern. Use the bind joint.
  const joint=rig.control[rig.index[i*6]]
  if ((joint>=9 && joint<=31) || (joint>=33 && joint<=55)) {
    const u=(x-y+1.193)*0.7071
    const plate=Math.max(.093-Math.abs(u-.08),.081-Math.abs(u-.393))
    return [plate,.11-Math.abs(u-.113),.024-Math.abs(u-.282),off]
  }
  if (y>1.08) {
    const chest=y-.315*x
    const plate=Math.min(chest-1.252,1.374-y+x*.18)
    return [plate,chest-1.184,.016-Math.abs(chest-1.209),off]
  }
  const side=Math.min(x-.158,y-.546,.98-y)
  const belt=.024-Math.abs(y-.987-x*.11)
  return [.107-Math.abs(y-.256),Math.max(side,belt,.136-Math.abs(y-.256)),.021-Math.abs(y-.392),off]
}

// The glTF fallback uses smooth vertex colours for applications without the shader.
export function colors(rig) {
  const {position:p, part}=rig, rgb=new Float32Array(p.length)
  const base=[.008,.018,.026]
  const ramp=[[.72,.77,.74],[.015,.105,.119],[.96,.21,.03],[.003,.006,.009]]
  for (let i=0;i<part.length;i++) {
    const k=3*i
    const distances=panels(rig,i)
    rgb.set(base,k)
    for (const j of [1,0,2,3]) {
      const t=Math.max(0,Math.min(1,.5+distances[j]*(p[k+1]>1.46?55:16)))
      for (let c=0;c<3;c++) rgb[k+c]+=(ramp[j][c]-rgb[k+c])*t
    }
  }
  return rgb
}

export function surface(rig, target) {
  const {position:p, triangles:f, part} = rig
  const normals = target?.normals.fill(0) ?? new Float32Array(p.length)
  const distances = target?.distances ?? new Float32Array(part.length*4)
  for (let i=0; i<f.length; i+=3) {
    const a=f[i]*3, b=f[i+1]*3, c=f[i+2]*3
    const x=p[b]-p[a], y=p[b+1]-p[a+1], z=p[b+2]-p[a+2]
    const u=p[c]-p[a], v=p[c+1]-p[a+1], w=p[c+2]-p[a+2]
    const dx=y*w-z*v, dy=z*u-x*w, dz=x*v-y*u
    for (const j of [a,b,c]) {
      normals[j]+=dx
      normals[j+1]+=dy
      normals[j+2]+=dz
    }
  }
  for (let i=0; i<part.length; i++) {
    const k=i*3, n=Math.hypot(normals[k],normals[k+1],normals[k+2])
    if (!n) normals[k+1]=1
    else for (let t=0; t<3; t++) normals[k+t]/=n
    distances.set(panels(rig,i),4*i)
  }
  return {normals, distances}
}

// Draw each edge once, even along adjoining faces.
export function edges(triangles) {
  const pairs=new Set()
  for (let t=0; t<triangles.length; t+=3) {
    for (let k=0; k<3; k++) {
      const i=triangles[t+k], j=triangles[t+(k+1)%3]
      pairs.add(Math.min(i,j)*65536+Math.max(i,j))
    }
  }
  const lines=new Uint16Array(pairs.size*2)
  let at=0
  for (const key of pairs) {
    lines[at++]=key>>>16
    lines[at++]=key&65535
  }
  return lines
}
