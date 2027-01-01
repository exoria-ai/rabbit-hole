import {surface} from './surface.js'

// A shape-only adapter. Indices keep the stock UV-free regions and six weights.
// Importing a file never alters the stored asset or resolves material libraries.
export function templateOBJ(rig) {
  const lines=['# Rabbit Hole • template in metres • +Y up • +Z forward. See NOTICE.md']
  const p=rig.position,t=rig.triangles
  for(let i=0;i<p.length;i+=3) lines.push('v '+p[i]+' '+p[i+1]+' '+p[i+2])
  for(let i=0;i<t.length;i+=3) lines.push('f '+(1+t[i])+' '+(1+t[i+1])+' '+(1+t[i+2]))
  return lines.join('\n')+'\n'
}

export function fromOBJ(rig,text) {
  if(typeof text!=='string'||text.length>24000000) throw Error('Use an OBJ under 24 MB.')
  const original=rig.position, p=new Float32Array(original.length)
  let at=0,corner=0
  for(const line of text.split(/\r?\n/)){
    const s=line.split('#',1)[0].trim()
    if(!s) continue
    const [type,...values]=s.split(/\s+/)
    if(type==='v'){
      if(values.length<3||at+3>p.length) throw Error('Keep the original vertex count.')
      for(const value of values.slice(0,3)){
        const x=Number(value)
        if(!Number.isFinite(x)||Math.abs(x-original[at])>.20) throw Error('Check units, vertex order and orientation. Keep edits within 20 cm per axis.')
        p[at++]=x
      }
    }else if(type==='f'){
      if(values.length!==3) throw Error('Keep the triangulated topology.')
      for(const ref of values){
        const n=Number(ref.split('/',1)[0])
        if(n!==1+rig.triangles[corner++]) throw Error('Keep the original triangle and vertex order.')
      }
    }
  }
  if(at!==p.length||corner!==rig.triangles.length) throw Error('Use the complete template including the original triangles.')
  return {...rig,position:p,custom:true}
}

// Use one draw per material so derivatives are evaluated in uniform control
// flow. Only this index list is regrouped. Export and OBJ keep the stock order.
export function batches(rig) {
  const {triangles,part,position}=rig
  const types=new Uint8Array(triangles.length/3)
  const counts=[0,0,0,0,0]
  for(let j=0;j<types.length;j++){
    const a=triangles[3*j],b=triangles[3*j+1],c=triangles[3*j+2]
    const ya=position[3*a+1],yb=position[3*b+1],yc=position[3*c+1]
    const id=part[a]===1?1:part[a]?2:Math.min(ya,yb,yc)>1.46?3:Math.max(ya,yb,yc)<1.408?0:4
    types[j]=id
    counts[id]+=3
  }
  const indices=new Uint16Array(triangles.length)
  const starts=counts.map((_,i)=>counts.slice(0,i).reduce((a,b)=>a+b,0))
  const cursor=starts.slice()
  for(let j=0;j<types.length;j++){
    const id=types[j]
    for(let k=0;k<3;k++)indices[cursor[id]++]=triangles[3*j+k]
  }
  return {indices,starts,counts}
}

// For each vertex, store the other two corners of every incident triangle
// in winding order. The GPU can then rebuild normals without atomic writes.
export function neighbourhood({triangles:t,part}){
  const offsets=new Uint32Array(part.length+1)
  for(const i of t)offsets[i+1]++
  for(let i=1;i<offsets.length;i++)offsets[i]+=offsets[i-1]
  const cursor=offsets.slice(),ring=new Uint32Array(t.length*2)
  for(let i=0;i<t.length;i+=3)for(let k=0;k<3;k++){
    const at=cursor[t[i+k]]++*2
    ring[at]=t[i+(k+1)%3]
    ring[at+1]=t[i+(k+2)%3]
  }
  return {ring,offsets}
}

export function jointBytes(index) {
  const packed=new Uint8Array(index.length/6*8)
  for(let i=0,j=0;i<index.length;i+=6,j+=8)
    for(let k=0;k<6;k++) packed[j+k]=index[i+k]
  return packed
}

// At rest the upper and lower edges overlap in height. Pin their labels,
// then continue the jaw weight across the neighbouring inner lip loops.
function jawWeights(rig,regions,{offsets,ring}){
  const values=new Float32Array(regions.length),smooth=[]
  for(let i=0;i<values.length;i++){
    const y=rig.position[3*i+1]
    if(y<1.46)continue
    if(regions[i]&3)values[i]=(regions[i]&2)?1:0
    else{
      values[i]=Math.max(0,Math.min(1,(1.538-y)/.010))
      if(y>1.528&&y<1.538&&Math.abs(rig.position[3*i])<.032&&rig.position[3*i+2]>.105)smooth.push(i)
    }
  }
  const next=new Float32Array(smooth.length)
  for(let pass=0;pass<8;pass++){
    for(let j=0;j<smooth.length;j++){
      const i=smooth[j],a=offsets[i],b=offsets[i+1]
      let sum=0
      for(let k=2*a;k<2*b;k++)sum+=values[ring[k]]
      next[j]=sum/Math.max(1,2*(b-a))
    }
    for(let j=0;j<smooth.length;j++)values[smooth[j]]=next[j]
  }
  return values
}

// 96-byte Source in studio.wgsl. Only the live rest positions and normals
// change with shape. Keep panels and masks attached to their stock vertices.
export function vertices(template,regions,adjacency=neighbourhood(template)) {
  const count=template.part.length
  if(regions.length!==count) throw Error('Semantic mask length does not match the model.')
  const data=new Float32Array(count*24), bytes=new Uint8Array(data.buffer)
  const stock=surface(template),joints=jointBytes(template.index)
  const jaw=jawWeights(template,regions,adjacency)
  for(let i=0;i<count;i++) {
    const n=i*24,mask=regions[i]
    data[n+3]=template.part[i]
    data[n+7]=(mask&3)?1:0
    data.set(stock.distances.subarray(4*i,4*i+4),n+8)
    // Above the collar this channel is free of textile seams.
    if(template.position[3*i+1]>1.46)data[n+11]=jaw[i]
    data.set(template.position.subarray(3*i,3*i+3),n+12)
    data[n+15]=(mask&48)?1:0
    data.set(template.weight.subarray(6*i,6*i+6),n+16)
    bytes.set(joints.subarray(8*i,8*i+8),4*(n+22))
  }
  function update(rig,recompute=true) {
    const {position}=rig
    const {normals}=recompute?surface(rig,stock):stock
    for(let i=0;i<count;i++)for(let j=0;j<3;j++) {
      data[24*i+j]=position[3*i+j]
      data[24*i+4+j]=normals[3*i+j]
    }
    return data
  }
  return {data:update(template,false),update}
}
