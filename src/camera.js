import {add,sub,dot,mul,spin} from './rig.js'
import {basis} from './orbit.js'
import {sensorHeight,lensDistance} from './lens.js'

export function camera(view) {
  const [right,up,front]=basis(view.yaw,view.pitch)
  const span=view.height*1000
  const gate=sensorHeight(view.aspect)
  const distance=lensDistance(span,gate,view.studio.focal)
  return {right,up,front,gate,distance,span,pivot:mul(view.portrait?view.offset:view.center,1000),yaw:view.yaw,pitch:view.pitch}
}

// A tracked portrait uses the centre of both eye sockets as its moving
// pivot. Focus uses the nearer visible pupil, with a joint fallback off-face.
export function focus(view,pose) {
  const {position,world}=pose
  const lens=camera(view)
  const {right,up,front,span,gate}=lens
  const face=mul(add(position[6],position[7]),500)
  if(view.portrait) lens.pivot=add(face,lens.pivot)
  const focal=view.studio.focal
  let best=-Infinity,depth=0,eye=false
  function consider(p,isEye) {
    const delta=sub(p,lens.pivot),z=dot(delta,front)
    const d=lensDistance(span,gate,focal,z)
    const h=span*(1-z/d)
    const x=2*dot(delta,right)/(h*view.aspect)+view.shift[0], y=2*dot(delta,up)/h+view.shift[1]
    if(Math.abs(x)>.985||Math.abs(y)>.985||z/d>.73)return
    const score=isEye?(10+z/1000):(-x*x-y*y+.15*z/span)
    if(score>best) {best=score;depth=z;eye=isEye}
  }
  for(const i of [6,7]){
    const normal=spin(world[i],[0,0,1])
    if(dot(normal,front)>.14) consider(add(mul(position[i],1000),mul(normal,13.25)),true)
  }
  if(!eye)for(const i of [0,1,2,3,4,5,9,10,11,33,34,35,56,57,58,59,60,61,62,63])
    consider(mul(position[i],1000),false)
  const distance=lensDistance(span,gate,focal,depth)
  return {...lens,distance,focus:distance-depth,eye,depth}
}

export function headView(pose) {
  const n=spin(pose.world[5],[0,0,1])
  return {yaw:Math.atan2(n[0],n[2])*180/Math.PI+12,pitch:Math.asin(Math.max(-1,Math.min(1,n[1])))*180/Math.PI+5}
}
