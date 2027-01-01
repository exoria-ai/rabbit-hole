// A sketch on the stock body, in millimetres. Use smooth fields so the
// eyelid, mouth and joint loops stay continuous across the whole blend.
const bell=(v,c,r)=>Math.exp(-(((v-c)/r)**2))
function ramp(a,b,v){
  const s=Math.min(1,Math.max(0,(v-a)/(b-a)))
  return s*s*(3-2*s)
}

export function starter(stock) {
  const p=stock.position.slice()
  for(let i=0;i<p.length;i+=3){
    const x=p[i]*1000,y=p[i+1]*1000,z=p[i+2]*1000,a=Math.abs(x)
    const face=ramp(54,112,z)
    const jaw=bell(y,1524,46)*ramp(4,98,z)
    const neck=bell(y,1453,63)*bell(x,0,104)
    const cheek=bell(a,40,20)*bell(y,1574,22)*face
    const tip=bell(y,1563,21)*bell(x,0,18)*ramp(117,149,z)
    const lip=bell(y,1533,13)*bell(x,0,26)*ramp(118,139,z)
    const lid=bell(a,31,21)*bell(y,1604,13)*ramp(87,121,z)
    const arch=bell(a,38,13)*bell(y,1622,11)*face
    const chin=bell(y,1490,27)*face
    const chest=bell(y,1260,73)*bell(a,76,58)*ramp(54,133,z)
    const waist=bell(y,1081,110)*(1-ramp(140,220,a))
    const hips=bell(y,882,122)*ramp(52,154,a)*(1-ramp(204,247,a))
    const shoulder=bell(y,1368,72)*ramp(80,186,a)*(1-ramp(196,336,a))
    const back=bell(y,900,106)*ramp(20,123,-z)*bell(x,0,167)
    p[i]=.001*(x*(1-.121*jaw-.108*neck-.12*tip+.036*lip
      -.135*waist+.064*hips-.049*shoulder)+.069*(a-31)*Math.sign(x)*lid)
    p[i+1]=.001*(y+3.9*chin+2.6*arch+1.4*tip+.136*(y-1604)*lid
      +(.8+.089*(y-1533))*lip+1.4*cheek)
    p[i+2]=.001*(z-6.2*tip+2.2*lip+3.5*cheek-2.8*chin-1.7*arch
      +21*chest-.172*waist*(z-24)-5*back)
  }
  return {...stock,position:p}
}

// The blend changes the surface only. The separate Shape control moves
// vertices and joint pivots together using the public shape basis.
export function blend(stock,sculpt,t) {
  if(t<=0)return stock
  if(t>=1)return sculpt
  const p=stock.position, q=sculpt.position
  const out=new Float32Array(p.length)
  for(let i=0;i<out.length;i++)out[i]=p[i]+(q[i]-p[i])*t
  return {...sculpt,position:out}
}
