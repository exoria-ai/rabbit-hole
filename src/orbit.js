// Screen distances below are fractions of viewport height, positive up.
const rad=Math.PI/180
const clamp=v=>Math.max(0,Math.min(1,v))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
export function basis(yaw,pitch){
  const a=yaw*rad,b=pitch*rad,c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
  return [[c,0,-s],[-s*v,u,-c*v],[s*u,v,c*u]]
}
const offset=(p,r,u,f)=>p.map((_,k)=>p[0][k]*r+p[1][k]*u+p[2][k]*f)
const plus=(a,b)=>a.map((x,i)=>x+b[i])
const minus=(a,b)=>a.map((x,i)=>x-b[i])
export function rayPoint(view,x,y,z){
  const h=view.span*(1-z/view.distance)
  return plus(view.pivot,offset(basis(view.yaw,view.pitch),x*h,y*h,z))
}
export function panBy(view,x,y,z=0){
  return offset(basis(view.yaw,view.pitch),x,y,z)
}
// Keep the axial offset fixed so a wheel change never also changes
// perspective abruptly, even when the pivot is behind the front of a shoe.
export function zoomShift(old,next,x,y,z,limit){
  const shift=minus(rayPoint(old,x,y,z),rayPoint(next,x,y,z))
  // At the wide end of the zoom-out only, restore the whole figure.
  const start=.46*limit
  const pull=next.span>old.span?clamp((next.span-Math.max(start,old.span))/(limit-Math.max(start,old.span))):0
  return {shift,pull}
}
export function orbitShift(old,next,x,y,z){
  // The surface lies forward of the old camera aim. Rotate that lever
  // around the visible detail. Keep the full-body view on the turntable.
  const lock=ease((860-old.span)/480)
  const a=rayPoint(old,x,y,z),b=rayPoint(next,x,y,z)
  return {shift:minus(a,b).map(d=>d*lock),anchor:a,lock}
}
