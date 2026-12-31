import {test} from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {loadRig, loadClips, json, read} from '../tools/read.mjs'
import {reshape, sample, readClips, readRig, stride} from '../src/assets.js'
import {palette, skin} from '../src/rig.js'
import {surface,edges} from '../src/surface.js'
import {jointBytes} from '../src/renderer.js'

const rig=loadRig(), bank=loadClips()
const out=new Float32Array(rig.position.length)
const poseAt=(c,u)=>{
  const {local,root}=sample(c,u)
  return palette(rig,local,root)
}

test('WebGPU joint pairs preserve the six influence slots and two padding bytes',()=>{
  const indices=jointBytes(rig.index)
  assert.equal(indices.length,rig.part.length*8)
  for (let i=0;i<rig.part.length;i++) {
    for (let k=0;k<6;k++) assert.equal(indices[8*i+k],rig.index[6*i+k])
    assert.equal(indices[i*8+6]+indices[i*8+7],0)
  }
})

test('Dragging Shape reuses vertex storage without accumulating prior normals',()=>{
  const cache=surface(rig)
  for (const value of [1,-1,.25,0]) {
    const next=reshape(rig,value)
    const updated=surface(next,cache)
    assert.equal(updated.normals,cache.normals)
    assert.equal(updated.distances,cache.distances)
    assert.deepEqual(updated,surface(next))
  }
})

test('Asset checksums, exact layout and provenance',()=>{
  for (const name of ['neutral','motions']) {
    const meta=json(name+'.json')
    assert.equal(createHash('sha256').update(new Uint8Array(read(name+'.bin'))).digest('hex'),meta.sha256)
  }
  assert.equal(rig.sourceSha256,'262c7a3ff1a3b28926b3b251324a58c465eace7a8d1950c9da28f41db3556353')
  assert.deepEqual(Object.keys(rig.arrays),['position','delta','triangles','index','weight','part'])
  assert.equal(rig.position.length,37105*3)
  assert.equal(rig.triangles.length,74000*3)
  assert.ok(rig.triangles.every(i=>i<37105))
  assert.equal(bank.size,13)
  assert.equal([...bank.values()].reduce((n,c)=>n+c.frames,0),3759)
  assert.equal(read('motions.bin').byteLength,stride*3759)
  assert.throws(()=>readClips(json('motions.json'),read('motions.bin').slice(0,-1)))
  assert.throws(()=>readRig(json('neutral.json'),read('neutral.bin').slice(0,-1)))
})

test('Rest pose and six sparse influences reconstruct all vertices',()=>{
  const {j,parent,control,weight,index,position}=rig
  assert.equal(j.length,64)
  assert.equal(control.length,88)
  assert.equal(parent[0],-1)
  assert.ok(parent.slice(1).every((p,i)=>p>=0 && p<=i))
  const {m}=palette(rig,j.map(()=>[0,0,0,1]),[0,0,0])
  skin(m,position,index,weight,out)
  let worst=0, bad=0
  for (let i=0;i<out.length;i++) worst=Math.max(worst,Math.abs(position[i]-out[i]))
  for (let i=0;i<weight.length;i+=6) {
    let sum=0
    for (let k=i;k<i+6;k++) {
      if (index[k]>=88 || weight[k]<0 || (k>i && weight[k]>weight[k-1])) bad++
      sum+=weight[k]
    }
    if (Math.abs(sum-1)>1e-6) bad++
  }
  assert.equal(bad,0)
  assert.ok(worst<1e-6)
})

test('Template shape endpoints keep the rig, triangles and normal lengths valid',()=>{
  for (const value of [-1,0,1]) {
    const shaped=reshape(rig,value)
    assert.equal(shaped.triangles,rig.triangles)
    const {normals,distances}=surface(shaped)
    for (let i=0;i<normals.length;i+=3)
      assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-1)<1e-5)
    for (let i=0;i<shaped.part.length;i++) {
      const y=shaped.position[3*i+1], joint=shaped.control[shaped.index[i*6]]
      if ((joint<6 || joint>55) && y>.835 && y<1.07) {
        assert.ok(distances[4*i]<0 && distances[4*i+2]<0,'Cuff on the hip')
      }
    }
    if (value) assert.notDeepEqual(shaped.j[6],rig.j[6])
    else assert.deepEqual(shaped.position,rig.position)
  }
  const wires=edges(new Uint16Array([0,1,2, 2,1,3]))
  assert.equal(wires.length,10)
})

test('No invalid poses or ground penetration over the complete bank',t=>{
  let floor=1, height=0, n=0
  for (const clip of bank.values()) {
    const count=clip.frames-Number(!clip.loop)
    for (let i=0;i<clip.frames;i++) {
      const {m}=poseAt(clip,i/count)
      skin(m,rig.position,rig.index,rig.weight,out)
      for (let k=1;k<out.length;k+=3) {
        floor=Math.min(floor,out[k])
        height=Math.max(height,out[k])
      }
      n++
    }
    if (clip.loop) assert.deepEqual(poseAt(clip,0).m,poseAt(clip,1).m)
    assert.ok(poseAt(clip,.37021).m.every(Number.isFinite))
  }
  t.diagnostic(n+' samples, ground '+floor.toFixed(7)+' m, maximum height '+height.toFixed(4)+' m')
  assert.ok(floor > -0.00001 && height>2 && height<2.25)
})

test('Twist is invariant to quaternion sign and changes only the skinning transforms',()=>{
  const {local,root}=sample(bank.get('cross'),.4)
  const a=palette(rig,local,root), b=palette(rig,local,root,false)
  const c=palette(rig,local.map(q=>q.map(v=>-v)),root)
  assert.deepEqual(a.position,b.position)
  assert.notDeepEqual(a.m,b.m)
  assert.ok(a.m.every((x,i)=>Math.abs(x-c.m[i])<1e-6))
})
