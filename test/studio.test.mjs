import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {loadRig,loadClips,read} from '../tools/read.mjs'
import {sample,reshape} from '../src/assets.js'
import {palette} from '../src/rig.js'
import {batches,vertices,fromOBJ,templateOBJ} from '../src/model.js'
import {anchors} from '../src/fibres.js'
import {sensorHeight,lensDistance,apertureCell} from '../src/lens.js'
import {lighting,appearance,rest,frameData,writeFrame,paletteFor} from '../src/frame.js'
import {moodAt,moodPoint} from '../src/mood.js'
import {loadPrograms} from '../src/programs.js'
import {serve} from '../tools/serve.mjs'
import {assets} from '../tools/files.mjs'

const rig=loadRig(),regions=new Uint8Array(read('regions.bin'))
const file=p=>readFileSync(new URL('../'+p,import.meta.url))
test('Stock region flags, shape updates and six-joint GPU record layout',()=>{
  assert.equal(createHash('sha256').update(regions).digest('hex'),'2f983d625080698a738545ca519099883d7161d5d4f1ef632b8817bc3eae79ef')
  assert.throws(()=>vertices(rig,regions.slice(0,-1)))
  const mesh=vertices(rig,regions)
  const changed=reshape(rig,.85)
  const payload=mesh.update(changed)
  const u8=new Uint8Array(payload.buffer)
  for(let i=0;i<regions.length;i++){
    assert.equal(payload[24*i],changed.position[i*3])
    assert.equal(payload[24*i+13],rig.position[i*3+1])
    if(regions[i]&3)assert.equal(payload[24*i+11],(regions[i]&2)?1:0)
    for(let j=0;j<6;j++){
      assert.equal(u8[96*i+88+j],rig.index[6*i+j])
      assert.equal(payload[24*i+16+j],rig.weight[6*i+j])
    }
  }
})

test('Material partitions preserve every triangle and its winding exactly once',()=>{
  const {indices,counts,starts}=batches(rig)
  assert.equal(counts.length,5)
  for(let i=0;i<5;i++){
    assert.ok(counts[i]>0)
    assert.equal(starts[i]+counts[i],starts[i+1]??indices.length)
  }
  const sorted=x=>{
    const ids=[]
    for(let i=0;i<x.length;i+=3)ids.push(x[i]*4294967296+x[i+1]*65536+x[i+2])
    return ids.sort((a,b)=>a-b)
  }
  assert.deepEqual(sorted(indices),sorted(rig.triangles))
})

test('Fibre roots are deterministic and stay on valid triangles',()=>{
  const {data,total,brows,guides}=anchors(rig)
  assert.equal(guides.length,(total-brows)*8*4)
  assert.ok(guides.every(x=>Number.isFinite(x)&&Math.abs(x)<280))
  for(let j=0;j<guides.length;j+=32)assert.ok(guides.subarray(j,j+3).every(x=>x===0))
  assert.deepEqual(anchors(rig).data,data)
  assert.ok(total>brows&&brows>0)
  for(let i=0;i<total;i++){
    const [a,b,c,k,x,y]=data.subarray(8*i,8*i+6)
    assert.ok(a<regions.length&&b<regions.length&&c<regions.length)
    assert.ok(x>=0&&y>=0&&x+y<=1.0000001)
    assert.equal(k===2,i>=brows)
  }
})

test('A custom OBJ round-trips locally. Bad scale, truncated and reordered faces are rejected',()=>{
  const obj=templateOBJ(rig), reloaded=fromOBJ(rig,obj)
  assert.deepEqual(reloaded.position,rig.position)
  const shifted=obj.replace(/^v (\S+)/m,(_,x)=>'v '+(Number(x)+.003))
  const edited=fromOBJ(rig,'mtllib ignored.mtl\n'+shifted)
  assert.ok(Math.abs(edited.position[0]-rig.position[0]-.003)<1e-7)
  assert.equal(edited.weight,rig.weight)
  assert.throws(()=>fromOBJ(rig,obj.replace(/^f .+$/m,'f 0 0 0')))
  assert.throws(()=>fromOBJ(rig,obj.replace(/^v \S+/m,'v NaN')))
  assert.throws(()=>fromOBJ(rig,obj.replace(/^v \S+/m,'v 139')))
  assert.throws(()=>fromOBJ(rig,obj.slice(0,800)))
})

test('Sensor crop, aperture stratification and thin-lens equation',()=>{
  assert.equal(sensorHeight(.5),35.9)
  assert.equal(sensorHeight(1.5),35.9/1.5)
  for(const f of [12,35,85,200])for(const z of [-32,0,63]){
    const D=lensDistance(480,24,f,z)
    assert.ok(Math.abs(1/f-480/(D*24)-1/(D-z))<1e-10)
  }
  for(const total of [1,4])for(let i=0;i<total;i++){
    const {x,y,count,samples}=apertureCell(i,total)
    for(let j=0;j<count;j++)assert.ok(Math.hypot(x+samples[j*4],y-samples[j*4+1])<=1)
  }
})

test('All shots, motion, palette and mood endpoints supply finite GPU inputs',()=>{
  const view={height:2.5,aspect:1.46,center:[0,.88,0],shift:[0,.04],pitch:6,yaw:0,mode:0,
    studio:lighting(),style:appearance(),mood:rest()}
  const dst=frameData()
  let poses=0
  for(const clip of loadClips().values())for(let i=0;i<clip.frames;i++){
    const {local,root}=sample(clip,i/(clip.frames-Number(!clip.loop)))
    const pose=palette(rig,local,root)
    view.yaw=clip.yaw
    view.mood=moodAt(Math.cos(i),Math.sin(i))
    assert.ok(moodPoint(view.mood).every(Number.isFinite))
    view.style.finish=i%3
    view.style.tones.fill(i%100)
    for(let k=0;k<6;k++)assert.equal(paletteFor(view.style,k).length,100)
    const f=writeFrame(dst,view,pose,rig,1000,685)
    assert.ok(f.plane>view.studio.focal)
    assert.ok(dst.frame.every(Number.isFinite)&&dst.room.every(Number.isFinite)&&dst.links.every(Number.isFinite))
    poses++
  }
  assert.equal(poses,3759)
})

test('Shader inventory covers the source build and server exposes only the allowlist',async()=>{
  const programs=await loadPrograms(path=>file(path).toString())
  assert.equal(Object.keys(programs.kernels).length,10)
  assert.ok(programs.material.includes('fn beauty('))
  const s=serve(0)
  try{
    await once(s,'listening')
    const url='http://127.0.0.1:'+s.address().port+'/'
    for(const p of assets){
      const r=await fetch(url+p)
      assert.equal(r.status,200,p)
      assert.ok(file(p).equals(Buffer.from(await r.arrayBuffer())),p)
    }
    for(const path of ['tools/serve.mjs','data/missing.bin','.git/config','src/.DS_Store','test/studio.test.mjs']){
      assert.equal((await fetch(url+path)).status,404)
    }
    assert.equal((await fetch(url,{method:'POST'})).status,405)
  }finally{s.closeAllConnections();s.close()}
})
