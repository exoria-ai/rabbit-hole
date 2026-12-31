// Rabbit Hole · export a regular glTF 2.0 skin. No custom extensions or runtime.
// Twist rotations get their own animated pivots so standard players reproduce
// the pose at each source sample. Intermediate samples use glTF interpolation.
import {add,sub,twist} from './rig.js'
import {sample} from './assets.js'
import {surface,colors} from './surface.js'

function pack(json, arrays) {
  const encoded=new TextEncoder().encode(JSON.stringify(json))
  const header=Math.ceil(encoded.length/4)*4
  const result=new Uint8Array(28+header+json.buffers[0].byteLength)
  new Uint32Array(result.buffer,0,5).set([0x46546c67,2,result.length,header,0x4e4f534a])
  result.fill(32,20,20+header)
  result.set(encoded,20)
  new Uint32Array(result.buffer,20+header,2).set([json.buffers[0].byteLength,0x004e4942])
  for (let i=0;i<arrays.length;i++) {
    const a=arrays[i]
    result.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),28+header+json.bufferViews[i].byteOffset)
  }
  return result
}

export function glb(rig, clips, notices, {four=false, distribute=true}={}) {
  const doc={
    asset:{version:'2.0', generator:'Rabbit Hole', copyright:'See asset.extras.notices for licences and attribution',
      extras:{notices, distribute, influences:four?4:6}},
    scenes:[{nodes:[0]}], scene:0, nodes:[], skins:[], animations:[],
    materials:[{name:'Training suit',pbrMetallicRoughness:{metallicFactor:0.14,roughnessFactor:0.4}}],
    meshes:[], buffers:[{byteLength:0}], bufferViews:[], accessors:[]
  }
  const chunks=[]
  function accessor(data, type, bounds={}, target) {
    const size={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type]
    const componentType=data instanceof Float32Array ? 5126 : data instanceof Uint16Array ? 5123 : 5121
    const byteOffset=doc.buffers[0].byteLength
    const bufferView=chunks.push(data)-1
    doc.bufferViews.push({buffer:0,byteOffset,byteLength:data.byteLength,target})
    doc.buffers[0].byteLength+=Math.ceil(data.byteLength/4)*4
    return doc.accessors.push({bufferView,componentType,count:data.length/size,type,...bounds})-1
  }

  // Local bind rotations are identity, so inverse binds are pure translations.
  const {j,parent,position,control,driver,triangles,index,weight}=rig
  for (let i=0;i<j.length;i++) {
    doc.nodes.push({name:rig.names[i],translation:i ? sub(j[i],j[parent[i]]) : j[0]})
    if (i) (doc.nodes[parent[i]].children??=[]).push(i)
  }
  const binds=j.map(p=>p), extra=[]
  const slots=control.map((c,i)=>{
    if (driver[i]<0) return c
    const node=doc.nodes.push({name:rig.deformNames[i]+(i<64?'_base':'')})-1
    ;(doc.nodes[c].children??=[]).push(node)
    binds.push(j[c])
    extra.push(i)
    return node
  })
  const inverse=Float32Array.from(binds.flatMap(([x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]))
  doc.skins.push({name:'GNM Body',skeleton:0,joints:binds.map((_,i)=>i),inverseBindMatrices:accessor(inverse,'MAT4')})
  doc.scenes[0].nodes.push(doc.nodes.push({name:'Neutral',mesh:0,skin:0})-1)

  const n=position.length/3, {normals}=surface(rig)
  const min=[Infinity,Infinity,Infinity], max=min.map(x=>-x)
  for (let i=0;i<n;i++) for (let k=0;k<3;k++) {
    min[k]=Math.min(min[k],position[i*3+k])
    max[k]=Math.max(max[k],position[i*3+k])
  }
  const attributes={
    POSITION:accessor(position,'VEC3',{min,max},34962),
    NORMAL:accessor(normals,'VEC3',{},34962),
    COLOR_0:accessor(colors(rig),'VEC3',{},34962)
  }
  for (let set=0;set<(four?1:2);set++) {
    const js=new Uint8Array(n*4), ws=new Float32Array(n*4)
    for (let i=0;i<n;i++) {
      const k=i*6
      const total=four ? weight[k]+weight[k+1]+weight[k+2]+weight[k+3] : 1
      for (let l=0;l<4 && set*4+l<6;l++) {
        const a=k+4*set+l
        if (!weight[a]) continue
        js[4*i+l]=slots[index[a]]
        ws[4*i+l]=weight[a]/total
      }
    }
    attributes['JOINTS_'+set]=accessor(js,'VEC4',{},34962)
    attributes['WEIGHTS_'+set]=accessor(ws,'VEC4',{},34962)
  }
  doc.meshes.push({primitives:[{attributes,material:0,indices:accessor(triangles,'SCALAR',{},34963)}]})

  for (const clip of clips) {
    const animation={name:clip.name,samplers:[],channels:[]}
    const frames=clip.frames+(clip.loop?1:0)
    const time=Float32Array.from({length:frames},(_,i)=>i/(frames-1)*clip.seconds)
    const input=accessor(time,'SCALAR',{min:[0],max:[time[frames-1]]})
    function track(node,path,keys) {
      const output=accessor(keys,path==='rotation'?'VEC4':'VEC3')
      const sampler=animation.samplers.push({input,output,interpolation:'LINEAR'})-1
      animation.channels.push({sampler,target:{node,path}})
    }
    const translation=new Float32Array(3*frames)
    const rotations=binds.map(()=>new Float32Array(4*frames))
    for (let i=0;i<frames;i++) {
      const {root,local}=sample(clip,i/(frames-1))
      translation.set(add(j[0],root),3*i)
      const row=[...local,...extra.map(k=>distribute ? twist(rig,local,k) : [0,0,0,1])]
      for (let k=0;k<row.length;k++) {
        const q=row[k], keys=rotations[k], at=4*i
        let cos=0
        if (i) for (let l=0;l<4;l++) cos+=keys[at-4+l]*q[l]
        for (let l=0;l<4;l++) keys[at+l]=cos<0 ? -q[l] : q[l]
      }
    }
    track(0,'translation',translation)
    rotations.forEach((keys,k)=>{
      if (keys.some((v,i)=>v!==(i%4===3?1:0))) track(k,'rotation',keys)
    })
    doc.animations.push(animation)
  }
  return pack(doc,chunks)
}
