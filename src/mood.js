// The direction selects a pair of rig poses. Distance from Rest sets the mix.
export const moodRing=[1,2,3,6,5,4,8,9,10]
const names=['Rest','Smile','Laugh','Curious','Focus','Worry','Surprise','','Sad','Calm','Content']
const degrees=[0,36,72,108,144,180,225,270,315]
const axes=degrees.map(angle=>[Math.cos(angle*Math.PI/180),Math.sin(angle*Math.PI/180)])
const labelPositions=[[92,50],[86,25],[65,7.5],[35,7.5],[14,25],[8,50],[18,81],[50,93],[82,81]]
const limit=x=>Math.max(0,Math.min(1,x))
const next=i=>(i+1)%moodRing.length
const $=id=>document.getElementById(id)
const neighbour=look=>moodRing[next(moodRing.indexOf(look.expr))]
const determinant=([a,b],[c,d])=>a*d-b*c

export function moodAt(x,y){
  if(Math.hypot(x,y)<.052)return {expr:0,arc:0,strength:0}
  const direction=(Math.atan2(y,x)*180/Math.PI+360)%360
  const i=degrees.findLastIndex(a=>direction>=a),j=next(i)
  const a=determinant([x,y],axes[j]),b=determinant(axes[i],[x,y])
  const strength=Math.round(100*limit((a+b)/determinant(axes[i],axes[j])))/100
  const blend=limit(b/(a+b))
  const arc=blend<.036?0:blend>.964?1:Math.round(100*blend)/100
  return {expr:moodRing[arc===1?j:i],arc:arc===1?0:arc,strength}
}
export function moodPoint(look){
  const {expr,arc=0,strength}=look,i=moodRing.indexOf(expr)
  if(i<0)return [0,0]
  const j=moodRing.indexOf(neighbour(look))
  return axes[i].map((v,k)=>((1-arc)*v+arc*axes[j][k])*strength)
}
function pose(weights,id,f){
  if(id===8){weights[5]+=.68*f;weights[0]+=.56*f}
  else if(id===9)weights[0]+=f
  else if(id===10){weights[1]+=.58*f;weights[0]+=.64*f}
  else if(id>0)weights[id]+=f
}
export function addMood(weights,look,part){
  if(!part||!look.expr)return
  const f=part*look.strength,arc=look.arc||0
  pose(weights,look.expr,f*(1-arc))
  if(arc)pose(weights,neighbour(look),f*arc)
}

export function moodPad(read,change){
  const pad=$('moodPad'),map=$('moodMap'),marker=$('moodPoint'),line=$('moodLine')
  const outline=axes.map(([x,y])=>[x*100,-y*100].map(v=>v.toFixed(4)).join(' '))
  $('moodRim').setAttribute('d','M'+outline.join('L')+'Z')
  $('moodSpokes').setAttribute('d',outline.map(p=>'M0 0L'+p).join(''))
  map.style.setProperty('--rim',axes.map(([x,y])=>(50+50*x)+'% '+(50-50*y)+'%').join(','))
  const buttons=[]
  const edit=values=>{Object.assign(read(),values);change()}
  const select=expr=>edit({expr,arc:0,strength:expr?1:0})
  function button(id){
    const b=document.createElement('button')
    b.type='button';b.dataset.expr=id;b.textContent=names[id]
    b.onclick=e=>{if(e.detail===0)select(id)}
    pad.append(b);buttons.push(b)
    return b
  }
  moodRing.forEach((id,i)=>{
    const [x,y]=labelPositions[i],b=button(id)
    b.style.left=x+'%';b.style.top=y+'%'
  })
  button(0).id='restMood'
  let drag=null
  function point(e){
    const r=map.getBoundingClientRect()
    edit(moodAt(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height))
  }
  pad.onpointerdown=e=>{
    if(drag||e.button!==0||!e.isPrimary)return
    pad.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,key:e.target.closest('button')?.dataset.expr}
    if(!drag.key)point(e)
  }
  pad.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    if(drag.key&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return
    drag.key=null;point(e)
  }
  pad.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return
    if(drag.key)select(+drag.key)
    else point(e)
    drag=null
  }
  pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(e.pointerId===drag?.id)drag=null
  }
  pad.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
    if(!delta&&e.key!=='Home')return
    e.preventDefault();e.stopPropagation()
    if(!delta)return select(0)
    const [x,y]=moodPoint(read()),step=e.shiftKey?.20:.07
    edit(moodAt(x+step*delta[0],y+step*delta[1]))
  }
  return ()=>{
    const look=read(),{expr,arc=0,strength}=look
    const [x,y]=moodPoint(look),other=arc?neighbour(look):null
    for(const b of buttons){
      const k=+b.dataset.expr
      b.setAttribute('aria-pressed',k===expr||k===other)
    }
    const caption=names[expr]+(other?' + '+names[other]:'')
    $('moodName').textContent=caption+(expr?' · '+Math.round(100*strength)+'%':'')
    marker.style.left=(50+x*50)+'%';marker.style.top=(50-y*50)+'%'
    line.setAttribute('x2',100*x);line.setAttribute('y2',-100*y)
  }
}
