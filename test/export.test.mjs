import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadRig,loadClips} from '../tools/read.mjs'
import {sample} from '../src/assets.js'
import {palette,skin} from '../src/rig.js'
import {glb} from '../src/glb.js'

// Small independent reader for our glTF subset. Evaluate the actual node
// hierarchy, accessor offsets and inverse binds without calling the rig math.
function open(bytes) {
  const [magic,version,size,header,tag]=new Uint32Array(bytes.buffer,0,5)
  assert.equal(magic,0x46546c67)
  assert.equal(version,2)
  assert.equal(size,bytes.length)
  assert.equal(tag,0x4e4f534a)
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+header)))
  const parent=new Map()
  doc.nodes.forEach((node,i)=>node.children?.forEach(k=>parent.set(k,i)))
  function read(slot) {
    const a=doc.accessors[slot], v=doc.bufferViews[a.bufferView]
    const Type={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
    return new Type(bytes.buffer,28+header+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
  }
  return {doc,parent,read}
}
function times(a,b) {
  const c=new Float64Array(16)
  for (let i=0;i<4;i++) for (let j=0;j<4;j++) for (let k=0;k<4;k++)
    c[i*4+j]+=a[k*4+j]*b[i*4+k]
  return c
}
function mat([i,j,k,w],t) {
  return [1-2*(j*j+k*k),2*(i*j+w*k),2*(i*k-w*j),0,
    2*(i*j-w*k),1-2*(i*i+k*k),2*(j*k+w*i),0,
    2*(i*k+w*j),2*(j*k-w*i),1-2*(i*i+j*j),0,...t,1]
}
function matrices({doc,parent,read},track,index) {
  const {inverseBindMatrices,joints}=doc.skins[0]
  const binds=read(inverseBindMatrices)
  const nodes=doc.nodes.map(node=>({...node}))
  for (const channel of track.channels) {
    const {node,path}=channel.target
    const keys=read(track.samplers[channel.sampler].output)
    const size=path==='rotation'?4:3
    nodes[node][path]=keys.subarray(index*size,(index+1)*size)
  }
  const world=[]
  nodes.forEach((node,i)=>{
    const m=mat(node.rotation??[0,0,0,1],node.translation??[0,0,0])
    world[i]=parent.has(i)?times(world[parent.get(i)],m):m
  })
  return joints.map((j,i)=>times(world[j],binds.subarray(i*16,i*16+16)))
}

const rig=loadRig(), bank=loadClips()
test('Exported joint animation reproduces the posed mesh, including hand and twist joints',t=>{
  const file=open(glb(rig,bank.values(),'test'))
  const {read,doc}=file
  const attr=doc.meshes[0].primitives[0].attributes
  const pos=read(attr.POSITION)
  const groups=[0,1].map(k=>[read(attr['JOINTS_'+k]),read(attr['WEIGHTS_'+k])])
  const xyz=new Float32Array(pos.length)
  assert.equal(doc.animations.length,13)
  let worst=0, measured=0
  for (const c of bank.values()) {
    const track=doc.animations.find(a=>a.name===c.name)
    const frames=c.frames-Number(!c.loop)
    assert.ok(Math.abs(read(track.samplers[0].input).at(-1)-c.seconds)<1e-6)
    for (const i of [0,Math.round(c.peak*frames),frames]) {
      const m=matrices(file,track,i)
      const {local,root}=sample(c,i/frames)
      skin(palette(rig,local,root).m,rig.position,rig.index,rig.weight,xyz)
      for (let n=0;n<pos.length/3;n++) {
        const v=n*3, x=pos[v], y=pos[v+1], z=pos[v+2]
        for (let p=0;p<3;p++) {
          let result=0
          for (const [joints,weights] of groups) for (let k=4*n;k<4*n+4;k++) {
            const a=m[joints[k]]
            result+=weights[k]*(a[p]*x+a[4+p]*y+a[8+p]*z+a[12+p])
          }
          worst=Math.max(worst,Math.abs(result-xyz[v+p]))
        }
        measured++
      }
    }
  }
  t.diagnostic(measured+' vertex comparisons, max coordinate difference '+worst+' m')
  assert.ok(worst<1e-5)
})
test('Four-weight compatibility, selected move and no twist',()=>{
  const {doc,read}=open(glb(rig,[bank.get('run')],'test',{four:true,distribute:false}))
  assert.equal(doc.animations.length,1)
  assert.equal(doc.animations[0].name,'Run')
  assert.ok(doc.animations[0].channels.every(row=>row.target.node<64))
  const attr=doc.meshes[0].primitives[0].attributes
  assert.equal(attr.WEIGHTS_1,undefined)
  const w=read(attr.WEIGHTS_0)
  for (let i=0;i<w.length;i+=4) assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<1e-6)
})
