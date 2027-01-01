import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadRig,loadClips} from '../tools/read.mjs'
import {duration,timing,apex,timeFor,stageCamera,framingPoints} from '../src/stage.js'
import {basis,zoomShift,orbitShift,rayPoint} from '../src/orbit.js'
import {sensorHeight,lensDistance} from '../src/lens.js'
import {add,mul,dot,sub} from '../src/rig.js'

const rig=loadRig(),clips=loadClips()
test('Orbit remaps presentation time monotonically and preserves the pose when toggled',()=>{
  for(const c of clips.values()){
    for(const cine of [true,false]){
      assert.equal(timing(c,0,cine).phase,0)
      assert.ok(Math.abs(timing(c,duration(c,cine),cine).phase-1)<1e-8)
      assert.ok(Math.abs(timing(c,apex(c,cine),cine).phase-c.peak)<1e-9)
      let last=-1
      for(let i=0;i<=100;i++){
        const phase=i/100
        const t=timeFor(c,phase,cine)
        const at=timing(c,t,cine)
        assert.ok(Math.abs(at.phase-phase)<1e-6)
        assert.ok(t>last&&at.speed>0)
        last=t
      }
    }
  }
})

test('Projection anchors survive a near orbit and pointer-centred zoom',()=>{
  const a={yaw:11,pitch:6,distance:1450,pivot:[350,1700,110],span:310}
  const b={...a,yaw:42,pitch:12}
  const c={...b,span:145,distance:740}
  const ray=(view,shift=[0,0,0])=>rayPoint({...view,pivot:add(view.pivot,shift)},.36,.23,19)
  const turn=orbitShift(a,b,.36,.23,19)
  const zoom=zoomShift(b,c,.36,.23,19,2400)
  assert.ok(Math.hypot(...sub(ray(a),ray(b,turn.shift)))<1e-9)
  assert.ok(Math.hypot(...sub(ray(b),ray(c,zoom.shift)))<1e-9)
})

test('Swept joint envelopes fit the default lens in portrait and landscape',()=>{
  for(const clip of clips.values()){
    const points=framingPoints(rig,clip)
    const yaw=clip.id==='walk'||clip.id==='run'?-28:clip.yaw
    for(const [width,height,pad] of [[1060,780,96.5],[390,844,110]]){
      const box={width,height,top:pad,bottom:pad},aspect=width/height
      const fit=stageCamera(points,yaw,6,box,85)
      const span=fit.height*1000,D=lensDistance(span,sensorHeight(aspect),85)
      const [right,up,front]=basis(yaw,6)
      for(const p of points){
        const q=sub(p,mul(fit.center,1000)),scale=1-dot(q,front)/D
        assert.ok((Math.abs(dot(q,right))+p[3])/scale<span*.5*aspect,clip.id+' width')
        assert.ok((Math.abs(dot(q,up))+p[3])/scale<span*.5*(1-2*pad/height),clip.id+' height')
      }
    }
  }
})
