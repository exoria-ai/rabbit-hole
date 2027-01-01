import {cross,sub} from './rig.js'

// Scatter anchors on the unposed template. Store only the triangle and two
// barycentric coordinates, so the current mesh drives every root in the shader.
export function anchors(rig){
  let seed=0x26e8
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const {triangles:t,position,part}=rig
  const points=Array.from({length:part.length},(_,i)=>[
    1000*position[3*i],1000*position[3*i+1],1000*position[3*i+2]
  ])
  const groups=[[],[],[]]
  for(let i=0;i<t.length;i+=3){
    if(part[t[i]])continue
    const a=points[t[i]],b=points[t[i+1]],c=points[t[i+2]]
    if(Math.max(a[1],b[1],c[1])<1500)continue
    const u=sub(b,a),v=sub(c,a)
    const m=cross(u,v),area=Math.hypot(...m)*.5
    if(area<.001)continue
    const face=Math.max(a[2],b[2],c[2])>96 && Math.min(a[1],b[1],c[1])<1645 && Math.max(a[1],b[1],c[1])>1597 && m[2]>0
    const density=face?8:.44
    const count=Math.floor(area*density+rand())
    for(let j=0;j<count;j++){
      let l=rand(),r=rand()
      if(l+r>1){l=1-l;r=1-r}
      const x=Math.abs(a[0]+u[0]*l+v[0]*r),y=a[1]+u[1]*l+v[1]*r,z=a[2]+u[2]*l+v[2]*r
      const brow=1621+3.1*Math.exp(-.5*((x-36)/12)**2)-.13*(x-26)
      let k=-1
      if(face&&z>87&&x>10&&x<52&&Math.abs(y-brow)<2.35-.026*(x-11)
          &&rand()<.59*Math.min(1,(x-10)/6,(52-x)/10))k=0
      const upper=1602.64+4.78*Math.sqrt(Math.max(0,1-((x-31)/14)**2))
      if(face&&x>19&&x<45&&z>118&&y>upper-.45&&y<upper+.58)k=1
      if(!face&&y>1504&&z<138&&!(z>0&&z<42&&y<1606&&x>73)
          &&(z<1||y>1580)&&(z<66||y>1617)&&(z<91||y>1645))k=2
      if(k!==-1)groups[k].push(t[i],t[i+1],t[i+2],k,l,r,rand(),rand())
    }
  }
  const data=new Float32Array(groups.flat())
  const brows=(groups[0].length+groups[1].length)/8
  return {data,brows,total:data.length/8,guides:comb(data,points,brows)}
}

// Sample a swept, chin-length cut once in the bind pose. Store offsets
// from each triangle root. A live head rotation carries the entire curve.
function comb(data,p,first){
  const guides=new Float32Array((data.length/8-first)*8*4)
  for(let j=first;j<data.length/8;j++){
    const i=8*j,a=p[data[i]],b=p[data[i+1]],c=p[data[i+2]]
    const point=k=>a[k]+data[i+4]*(b[k]-a[k])+data[i+5]*(c[k]-a[k])
    const x=point(0),y=point(1),z=point(2)
    const depth=data[i+6],seed=data[i+7],side=x>12?1:-1
    const top=Math.acos(Math.min(.999,(y-1600)/113))
    const phi=Math.atan2(Math.abs(x-12),z-31)
    const tip=2.495+.152*(seed-.5)+.047*Math.sin(z*.041)+.029*Math.cos(x*.2)-.039*side
    const sweep=.775+2.445*(phi/Math.PI)**1.25
    for(let k=1;k<=7;k++){
      const t=k/7,theta=top+Math.max(tip-top,.08)*t
      const bend=smooth(.08,1.51,theta),curl=smooth(1.59,2.6,theta)
      const wave=Math.sin(y*.063+z*.032+theta*3.3)
      const angle=side*(phi+(sweep-phi)*bend+.029*wave+.036*(seed-.5))
      const r=Math.sin(Math.min(theta,Math.PI/2))*(1+.05*(depth-.5)+.012*wave)
      const release=smooth(0,.38,t)
      const n=((j-first)*8+k)*4
      guides[n]=(12*(1-bend)+(99+2.6*wave-12*curl)*r*Math.sin(angle)-x)*release
      guides[n+1]=(1600+(121+7*depth)*Math.cos(theta)-y)*release
      guides[n+2]=(31+(114+4*depth-13*curl)*r*Math.cos(angle)+3*curl-z)*release
    }
  }
  return guides
}

function smooth(a,b,value){
  const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
  return t*t*(3-2*t)
}
