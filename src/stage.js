// A continuous retiming of a solved take. Never interpolate a planted pose
// directly into a different drill. The shutter and camera have their own clock.
import {basis} from './orbit.js'
import {sample} from './assets.js'
import {palette,dot,spin,add,mul} from './rig.js'
import {sensorHeight,lensDistance} from './lens.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const hold=2.05,ramp=.245,slow=.022
const extension=(hold+ramp)*(1-slow)
export const duration=(clip,cine)=>clip.seconds+(cine?extension:0)
export const apex=(clip,cine)=>clip.seconds*clip.peak+(cine?extension/2:0)

export function timing(clip,time,cine){
  const end=duration(clip,cine)
  time=clamp(time,0,end)
  if(!cine)return {phase:time/end,orbit:.5,seconds:time,speed:1}
  if(time===0||time===end)return {phase:time/end,orbit:time/end,seconds:time?clip.seconds:0,speed:1}
  const dt=time-apex(clip,true),x=Math.abs(dt),u=Math.max(0,x-hold*.5)
  // Integrate a cubic speed ramp, keeping the authored apex at its midpoint.
  const v=clamp(u/ramp)
  const advance=x*slow+(1-slow)*(ramp*v*v*v*(1-.5*v)+Math.max(0,u-ramp))
  const seconds=clamp(clip.seconds*clip.peak+Math.sign(dt)*advance,0,clip.seconds)
  const orbit=smooth(dt/(hold+2*ramp)+.5)
  return {phase:seconds/clip.seconds,orbit,seconds,speed:slow+(1-slow)*smooth(u/ramp)}
}
// On switching speed, keep the instant in the original performance.
export function timeFor(clip,phase,cine){
  if(phase<=0)return 0
  if(phase>=1)return duration(clip,cine)
  let a=0,b=duration(clip,cine)
  for(let i=0;i<22;i++){
    const m=(a+b)*.5
    if(timing(clip,m,cine).phase<phase)a=m;else b=m
  }
  return (a+b)*.5
}
// Solve in view space. The lens has to clear the drawer *in perspective*:
// simply shifting the final image moves a near toe further than a far one.
// Each projected point stores its x, y, perspective scale and clearance.
export function fitWindow(points,{width,height,top=0,bottom=0,shift=0},minimum=1750){
  const room=Math.max(.21,1-(top+bottom)/height),aspect=width/height
  let x=0,y=0,span
  for(let k=0;k<6;k++){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    for(const p of points){
      const u=p[2]*(p[0]-x),h=p[2]*(p[1]-y),r=p[2]*p[3]
      x0=Math.min(x0,u-r);x1=Math.max(x1,u+r)
      y0=Math.min(y0,h-r);y1=Math.max(y1,h+r)
    }
    span=Math.max((y1-y0+109)/room,(x1-x0+112)/(.94*aspect),minimum)
    x+=(x1+x0)*.5+span*shift
    y+=(y1+y0+span*(top-bottom)/height)*.5
  }
  return [x,y,span]
}

// Form a conservative swept volume from the selected clip, never a stored
// shot or a particular body fit. The pivot stays still through a fixed view.
export function framingPoints(rig,clip){
  const points=[]
  for(let i=0;i<=28;i++){
    const {local,root}=sample(clip,i/28)
    const {position,world}=palette(rig,local,root)
    const include=(id,r,offset=[0,0,0])=>{
      const p=add(mul(position[id],1000),spin(world[id],offset))
      points.push([...p,r])
    }
    include(5,131,[0,58,0])
    include(0,194)
    include(3,178)
    for(const k of [9,33]){
      include(k,104)
      include(k+1,75)
      include(k+2,109)
      include(k+14,58)
    }
    for(const k of [57,61]){
      include(k,96)
      include(k+1,89)
      include(k+2,86,[0,15,32])
    }
  }
  return points
}

export function stageCamera(points,yaw,pitch,box,mm){
  const axis=basis(yaw,pitch),gate=sensorHeight(box.width/box.height)
  const projected=points.map(p=>[dot(axis[0],p),dot(axis[1],p),dot(axis[2],p),p[3]])
  const depth=projected.map(v=>v[2])
  const z=.5*(Math.min(...depth)+Math.max(...depth))
  let x=0,y=0,span=2250
  for(let k=0;k<3;k++){
    const d=lensDistance(span,gate,mm)
    const clips=projected.map(([u,v,w,r])=>[u,v,d/Math.max(.25*d,d+z-w),r])
    ;[x,y,span]=fitWindow(clips,box,1500)
  }
  const center=[0,1,2].map(i=>(axis[0][i]*x+axis[1][i]*y+axis[2][i]*z)*.001)
  return {center,height:span*.001}
}

export function shot(view,clip,orbit,box) {
  const direction=clip.id==='turn'||clip.id==='rise'?-1:1
  const yaw=view.yaw+direction*360*orbit
  const pitch=view.pitch-7*Math.sin(orbit*Math.PI)
  return {yaw,pitch,...stageCamera(view.envelope,yaw,pitch,box,view.studio.focal)}
}
