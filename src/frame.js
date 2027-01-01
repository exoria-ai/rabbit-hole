import {add,mul,spin} from './rig.js'
import {apertureCell} from './lens.js'
import {basis} from './orbit.js'
import {addMood} from './mood.js'
import {apertureIndex,fStops} from './light-panel.js'
import {grids,dressGrid,woolGrid,dyeYarn} from './materials.js'
import {focus} from './camera.js'

export const lighting=()=>({light:-26,elevation:20,size:126,rgb:[255,249,244],focal:85,dof:79,paper:2,fill:1,glint:.82})
export const appearance=()=>({tones:[23,34,63,52,5,80],hair:true,cut:1,finish:0,strength:.88,lip:.71,foil:.09,lipFoil:.07,pattern:0,sheen:.09,shade:1})
export const rest=()=>({expr:0,arc:0,strength:0})
export const glazes=[
  [.60,.547,.482],[.46,.251,.179],[.126,.068,.046],[.16,.27,.325],[.042,.055,.075]
]
export const paletteFor=(style,part)=>part===3?[grids[3],dressGrid,woolGrid][style.finish]:
  part===4?grids[3]:part===5?grids[0]:grids[part]
export const softbox=size=>[Math.round(size*1.16),Math.round(size*1.34)]
const papers=[[.017,.023,.034],[.145,.157,.173],[1.48,1.47,1.43]]
const toMM=p=>mul(p,1000)
const byteToLinear=x=>((x/255+.055)/1.055)**2.4

export function frameData(){
  return {frame:new Float32Array(128+88*12),room:new Float32Array(33*4),links:new Float32Array(63*8)}
}

export function writeFrame(out,view,pose,template,w,h,iteration=0,layers=1) {
  const {frame:f,room,links}=out
  const {position,m,world}=pose
  const l=view.studio,s=view.style
  const {right,up,front,pivot,span,distance,focus:plane,eye,depth}=focus(view,pose)
  const stop=fStops[apertureIndex(l.dof)]
  const aperture=stop?l.focal/(2*stop):0
  const cell=apertureCell(iteration,layers)
  const [u,v,key]=basis(view.yaw+l.light,l.elevation)
  const fill=basis(view.yaw+57,14)[2]
  const rim=basis(view.yaw+136,39)[2]
  const light=l.rgb.map(byteToLinear)
  const [wide,high]=softbox(l.size).map(cm=>cm*5/2350)
  const scale=l.size/100
  const exposure=Math.min(3,1/Math.sqrt(.20+.8*scale))
  const put=(at,xyz,t=0)=>{f.set(xyz,4*at);f[4*at+3]=t}
  put(0,right,span*view.aspect/2)
  put(1,up,span/2)
  put(2,front,distance)
  put(3,pivot,Number(!!view.portrait))
  put(4,u);put(5,v);put(6,key,scale);put(7,fill);put(8,rim)
  put(9,mul(light,1.05),exposure)
  put(10,mul([.31,.37,.46],l.fill));put(11,[.63,.75,.90])
  put(12,[w,h,view.mode],1.01)
  const jitter=layers===1?[0,0]:[[-.125,-.375],[.375,-.125],[.125,.375],[-.375,.125]][iteration]
  put(13,[view.shift[0]+2*jitter[0]/w,view.shift[1]+2*jitter[1]/h,cell.x*aperture],cell.y*aperture)
  put(14,[.9,papers[l.paper][0],aperture],plane)
  put(15,[.74,.56,s.finish],.53)
  put(16,[1/(iteration+1),.32,.41],view.strain??.12)
  const pigment=part=>paletteFor(s,part)[s.tones[part]].value
  const iris=pigment(0)
  put(17,iris.slice(0,3),iris[3])
  put(18,iris.slice(4,7),1)
  put(19,iris.length>7?iris.slice(7,10):[0,0,0],iris[10]??0)
  put(20,dyeYarn(pigment(3),s.strength),Number(s.finish===1))
  put(21,pigment(4),s.lipFoil)
  put(22,pigment(2).slice(0,3),s.lip*pigment(2)[3])
  put(23,glazes[s.shade],.75)
  put(24,[wide,high,1/2350],1/(4*wide*high))
  put(25,mul(pigment(5),2.5),s.foil)
  put(26,pigment(1).slice(0,3),s.pattern)
  put(27,template.j[6]);put(28,template.j[7])
  const weights=new Float32Array(7)
  addMood(weights,view.mood,1)
  f.set(weights,116)
  f[123]=0
  put(31,[s.sheen,+s.hair,s.cut],l.glint)
  f.set(m,128)

  const a=position.map(toMM)
  room.set([1,0,0,0,0,1,0,0,0,0,1,0])
  room.set(a[0],12)
  for(const [i,j] of [[58,16],[62,20]]){
    const foot=mul(add(a[i],a[i+1]),.5)
    room.set([foot[0],Math.max(0,Math.min(a[i][1]-68,a[i+1][1]-14)),foot[2],0],j)
  }
  room.set(papers[l.paper],24)
  room.set([0,a[0][0],a[0][2],Math.max(0,1-(a[0][1]-110)/145)],28)
  room.set(a[0],32)
  for(const [i,start] of [[11,36],[35,84]]){
    for(let k=0;k<6;k++){
      const p=k===0?add(a[i],spin(world[i],[i===11?-43:43,-24,0])):a[i+4*k]
      const size=k===0?50:17
      room.set([p[0],p[2],0,Math.max(0,1-Math.max(0,p[1]-size*.38)/93),
        1/(size*size),0,1/(size*size),0],start+8*k)
    }
  }
  for(let i=1;i<a.length;i++){
    const fine=(i>=12&&i<32)||(i>=36&&i<56)||i===6||i===7
    const j=(i-1)*8
    links.set(a[template.parent[i]],j)
    links[j+3]=fine?4:16
    links.set(a[i],j+4)
    links[j+7]=fine?.7:1
  }
  return {eye,plane,depth,distance,span,pivot}
}
