import test from 'node:test'
import assert from 'node:assert/strict'
import {loadRig,loadClips} from '../tools/read.mjs'
import {starter,blend} from '../src/starter.js'
import {sample,reshape} from '../src/assets.js'
import {cross,dot,sub,palette} from '../src/rig.js'
import {templateOBJ,fromOBJ} from '../src/model.js'
import {focus,headView} from '../src/camera.js'
import {lighting} from '../src/frame.js'
import {build} from '../tools/html.mjs'
import {modules,embedded} from '../tools/files.mjs'

const stock=loadRig()
const model=starter(stock)

test('Starter, stock and OBJ paths use one immutable topology and rig',()=>{
  assert.deepEqual(stock.position,loadRig().position)
  assert.deepEqual(starter(stock).position,model.position)
  assert.equal(blend(stock,model,0),stock)
  assert.equal(blend(stock,model,1),model)
  const mid=blend(stock,model,.5)
  for(const key of ['triangles','weight','index','j','parent','part','delta'])
    assert.equal(mid[key],stock[key])
  let count=0
  const edited=fromOBJ(stock,templateOBJ(model))
  for(let i=0;i<mid.position.length;i++){
    assert.equal(mid.position[i],Math.fround((stock.position[i]+model.position[i])/2))
    assert.equal(edited.position[i],model.position[i])
    if(Math.abs(stock.position[i]-model.position[i])>.001)count++
  }
  assert.ok(count>1000)
})

test('Every starter triangle keeps its orientation and a bounded area ratio at each Shape extreme',()=>{
  const t=stock.triangles
  function normal(p,i){
    const v=j=>p.subarray(3*t[j],3*t[j]+3)
    return cross(sub(v(i+1),v(i)),sub(v(i+2),v(i)))
  }
  for(const amount of [-1,0,1]){
    const a=reshape(stock,amount).position,b=reshape(model,amount).position
    for(let i=0;i<t.length;i+=3){
      const u=normal(a,i),v=normal(b,i)
      const before=Math.hypot(...u),after=Math.hypot(...v)
      assert.ok(before>0&&after>.6*before&&after<1.5*before)
      assert.ok(dot(u,v)>.85*before*after)
    }
  }
})

test('The opening portrait can focus before any figure view has set a centre',()=>{
  const walk=loadClips().get('walk')
  const {local,root}=sample(walk,walk.peak),pose=palette(model,local,root)
  const view={portrait:true,...headView(pose),offset:[0,-.028,-.039],height:.345,
              studio:lighting(),aspect:1.4,shift:[0,.03]}
  const lens=focus(view,pose)
  assert.ok(lens.eye&&lens.pivot.every(Number.isFinite)&&lens.focus>85)
})

test('The two default builds need only local resources and never embed an OBJ',()=>{
  const html=build(),untouched=build(['--stock'])
  assert.equal(html,untouched.replace(' data-start="stock"',''))
  const files=JSON.parse(html.match(/<script id="resources" type="application\/json">([^<]+)<\/script>/)[1])
  assert.deepEqual(Object.keys(files),embedded)
  const {imports}=JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1])
  assert.equal(Object.keys(imports).length,modules.length)
  for(const value of Object.values(imports)){
    assert.ok(value.startsWith('data:text/javascript;charset=utf-8,'))
    assert.doesNotMatch(decodeURIComponent(value),/\bfetch\(|\bXMLHttpRequest\b|\bWebSocket\b/)
  }
  assert.throws(()=>build(['--extra']))
})
