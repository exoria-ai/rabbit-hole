// Rabbit Hole · Studio. See NOTICE.md for component terms.
import {readRig,readClips,reshape,sample} from './assets.js'
import {createRenderer} from './renderer.js'
import {loadPrograms} from './programs.js'
import {templateOBJ,fromOBJ} from './model.js'
import {read,embeddedPosition} from './io.js'
import {starter,blend} from './starter.js'
import {camera,headView} from './camera.js'
import {add,mul} from './rig.js'
import {panBy,zoomShift,orbitShift} from './orbit.js'
import {lighting,appearance,rest} from './frame.js'
import {controls} from './controls.js'
import {duration,timing,timeFor,framingPoints,stageCamera,shot} from './stage.js'

const $=id=>document.getElementById(id)
const canvas=$('stage'),status=$('status'),dialog=$('aboutSheet')
const view={mode:0,twist:true,zoom:1,studio:lighting(),style:appearance(),mood:rest()}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
let clip,clips,stock,model,renderer,phase=0,running=false,frame=0,then=0
let clock=0,cinematic=false,windowBox,phoneFit,openingPortrait=false
let snapshot=false,needsShape=false,failed=false,settle=0,iteration=0,focus
const pointers=new Map()

function failure(error){
  failed=true
  running=false
  status.hidden=false
  status.textContent=error.message
  console.error(error)
}

function nextFrame(now){
  try{paint(now)}catch(err){failure(err)}
}

function request(){
  if(!failed&&renderer&&!frame&&!document.hidden)frame=requestAnimationFrame(nextFrame)
}
function schedule(){
  clearTimeout(settle)
  iteration=0
  request()
}
function pose(){
  return renderer.pose(sample(clip,phase),view.twist)
}

// Keep the camera inside the part of the canvas left by the phone drawer.
// A fixed shot can reuse its envelope until the user changes the view.
function compose(orbit){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const panel=view.panel?$(view.panel):null
  const dx=panel&&w>660&&w<1420?(view.panel==='clips'?1:-1)*Math.min(.42,(panel.offsetWidth+12)/w):0
  const phone=panel&&w<=660
  const cap=phone?Math.max(46,$('about').getBoundingClientRect().bottom+10):0
  const foot=phone?h-panel.getBoundingClientRect().top+9:0
  const margin=(cap+foot)/2
  const box=phone?{width:w,height:h,top:margin,bottom:margin}:windowBox
  const shift=[dx,phone?(foot-cap)/h:view.shift[1]]
  let look
  if(cinematic&&!view.portrait&&!view.manual)look=shot(view,clip,orbit,box)
  else if(phone&&!view.manual) {
    if(view.portrait)look={height:Math.max(view.height,.327*h/Math.max(118,h-cap-foot))}
    else {
      const key=[w,h,cap,foot,view.yaw,view.pitch,view.studio.focal].join('/')
      if(phoneFit?.envelope!==view.envelope||phoneFit.key!==key)
        phoneFit={envelope:view.envelope,key,projection:stageCamera(view.envelope,view.yaw,view.pitch,box,view.studio.focal)}
      look=phoneFit.projection
    }
  }
  view.current=look
  return {...view,...look,shift}
}

function paint(now){
  frame=0
  if(failed||!renderer||!clip)return
  if(needsShape){
    renderer.shape(reshape(model,Number($('shape').value)))
    needsShape=false
  }
  const length=duration(clip,cinematic)
  if(running&&then){
    clock+=(now-then)*.001*Number($('rate').value)
    if(clock>=length){
      if(clip.loop)clock%=length
      else{clock=length;play(false)}
    }
  }
  const cue=timing(clip,clock,cinematic)
  phase=cue.phase
  then=now
  $('phase').value=clock/length
  $('phase').style.setProperty('--progress',clock/length*100+'%')
  const layers=iteration?4:1
  focus=renderer.draw(pose(),compose(cue.orbit),Math.max(0,iteration-1),layers)
  if(focus){
    const label=view.mode?'Inspection':(focus.eye?'Eye':'Body')+' AF · '+(focus.plane*.001).toFixed(2)+' m'
    if($('focusRead').textContent!==label)$('focusRead').textContent=label
  }
  if(snapshot&&(running||view.mode!==0||iteration===layers)){
    snapshot=false
    canvas.toBlob(blob=>{
      $('still').disabled=false
      if(blob)download(blob,'image/png','Rabbit-Hole.png')
      else $('message').textContent='This browser could not save the image.'
    })
  }
  if(running)request()
  else if(!pointers.size&&view.mode===0){
    if(!iteration)settle=setTimeout(()=>{iteration=1;request()},155)
    else if(iteration<layers){iteration++;request()}
  }
}

function play(go){
  if(go&&openingPortrait&&!view.manual)reset()
  running=go
  then=0
  $('play').setAttribute('aria-label',go?'Pause':'Play')
  $('play').querySelector('path').setAttribute('d',go?'M6 5h4v14H6z M14 5h4v14h-4z':'M7 4.5 19 12 7 19.5Z')
  if(go&&clock>=duration(clip,cinematic))clock=phase=0
  schedule()
}

function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!clip)return
  const mobile=w<=660,short=h<=515
  const cap=short?42:mobile?67:83,foot=short?79:mobile?153:110
  view.aspect=w/h
  windowBox={width:w,height:h,top:.5*(cap+foot),bottom:.5*(cap+foot)}
  if(view.portrait)view.baseSpan=Math.max(.345,.268/view.aspect)
  else if(!view.manual){
    const fit=stageCamera(view.envelope,view.yaw,view.pitch,windowBox,view.studio.focal)
    view.baseSpan=fit.height
    view.center=fit.center
  }
  view.height=view.baseSpan/view.zoom
  view.shift=[0,(foot-cap)/h]
  schedule()
}

function reset(portrait=false){
  openingPortrait=false
  const gait=clip.id==='walk'||clip.id==='run'
  view.current=null
  view.envelope=framingPoints(stock,clip)
  view.offset=[0,-.028,-.039]
  view.pitch=6
  view.yaw=gait?-28:clip.yaw
  view.zoom=1
  view.portrait=portrait
  view.manual=false
  if(portrait)Object.assign(view,headView(pose()))
  $('portrait').setAttribute('aria-pressed',String(portrait))
  $('portrait').textContent=portrait?'Figure':'Portrait'
  fit()
}

function choose(id,opening=false){
  clip=clips.get(id)
  $('name').textContent=clip.name
  for(const b of $('list').children)b.setAttribute('aria-pressed',String(b.dataset.id===id))
  phase=opening?clip.peak:0
  clock=timeFor(clip,phase,cinematic)
  if(!view.manual)reset(opening||(!openingPortrait&&view.portrait))
  openingPortrait=opening
  play(!opening)
}

function mode(value){
  view.mode=value
  for(const button of document.querySelectorAll('[data-mode]'))
    button.setAttribute('aria-pressed',String(+button.dataset.mode===value))
  $('stat').textContent=['37,105 vertices','74,000 triangles','64 control joints','Edge length  ·  Teal compresses, amber stretches'][value]
  $('strainRow').hidden=value!==3
  schedule()
}

function gesture(){
  const [a,b]=pointers.values()
  if(!b)return {...a,span:0}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y),pan:true}
}
function shift(mm){
  const target=view.portrait?'offset':'center'
  view[target]=add(view[target],mul(mm,.001))
}
function takeCamera(){
  if(view.current){
    Object.assign(view,view.current,{baseSpan:view.current.height,zoom:1,current:null})
  }
  view.manual=true
  openingPortrait=false
}
function zoom(factor,x,y){
  takeCamera()
  const before=camera(view)
  view.zoom=clamp(view.zoom*factor,.44,view.portrait?5:12)
  fit()
  const dx=(x-canvas.clientWidth*(1+view.shift[0])/2)/canvas.clientHeight
  const dy=(canvas.clientHeight*(1-view.shift[1])/2-y)/canvas.clientHeight
  const next=camera(view)
  const result=zoomShift(before,next,dx,dy,focus?.depth??0,1e8)
  shift(result.shift)
  view.manual=true
}

function interact(){
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(pointers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey})
  }
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(pointers.delete(e.pointerId))schedule()
  }
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    takeCamera()
    const a=gesture()
    Object.assign(pointers.get(e.pointerId),{x:e.clientX,y:e.clientY})
    const b=gesture(),dx=b.x-a.x,dy=b.y-a.y
    if(b.pan){
      const scale=1000*view.height/canvas.clientHeight
      shift(panBy(view,-dx*scale,dy*scale))
      if(a.span>1)zoom(b.span/a.span,b.x,b.y)
    }else{
      const old=camera(view)
      view.yaw-=dx*.44
      view.pitch=clamp(view.pitch+dy*.35,-75,80)
      shift(orbitShift(old,camera(view),0,0,focus?.depth??0).shift)
    }
    view.manual=true
    schedule()
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)
    zoom(Math.exp(-dy*.0015),e.clientX,e.clientY)
  },{passive:false})
  $('reset').onclick=()=>reset()
  $('strain').oninput=e=>{
    view.strain=e.target.valueAsNumber/100
    $('strainRead').value='±'+e.target.value+'%'
    schedule()
  }
  $('still').onclick=()=>{
    $('still').disabled=true
    snapshot=true
    schedule()
  }
  $('full').hidden=!document.fullscreenEnabled
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{ $('message').textContent='Full screen is unavailable here.' }
  }
  document.addEventListener('fullscreenchange',()=>{
    $('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
    fit()
  })
  $('portrait').onclick=()=>reset(!view.portrait)
  $('play').onclick=()=>play(!running)
  $('phase').oninput=e=>{
    clock=e.target.valueAsNumber*duration(clip,cinematic)
    phase=timing(clip,clock,cinematic).phase
    play(false)
  }
  $('orbit').onchange=e=>{
    cinematic=e.target.checked
    clock=timeFor(clip,phase,cinematic)
    then=0
    reset()
  }
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>mode(+b.dataset.mode)
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||dialog.open||e.defaultPrevented||e.target.matches('input,select'))return
    if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();play(!running)}
    if(e.code==='KeyR')reset()
    if(e.code==='KeyF'&&!e.repeat&&!$('full').hidden)$('full').click()
    if(!running&&['ArrowLeft','ArrowRight'].includes(e.code)){
      const n=clip.frames-Number(!clip.loop)
      phase=clamp((Math.round(phase*n)+(e.code==='ArrowLeft'?-1:1))/n,0,1)
      clock=timeFor(clip,phase,cinematic)
      schedule()
    }
  })
  document.addEventListener('visibilitychange',()=>{
    then=0
    if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0}
    if(!document.hidden)schedule()
  })
  new ResizeObserver(fit).observe(canvas)
  const resizePanels=new ResizeObserver(schedule)
  for(const section of document.querySelectorAll('main section'))resizePanels.observe(section)
  window.addEventListener('resize',fit)
}

function download(bytes,type,name){
  const href=URL.createObjectURL(new Blob([bytes],{type}))
  const link=document.createElement('a')
  link.href=href
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(href),10000)
}
$('about').onclick=()=>dialog.showModal()
$('export').onclick=async()=>{
  const button=$('export')
  button.disabled=true
  try{
    const selected=clip,body=reshape(model,Number($('shape').value)),distribute=view.twist
    const [{glb},notice,google]=await Promise.all([import('./glb.js'),read('NOTICE.md'),read('licenses/Google-GNM.txt')])
    const changed=body.custom?'\nIncludes locally supplied custom geometry. Check its separate terms.':''
    const bytes=glb(body,[selected],notice+changed+'\n\n'+google,{distribute})
    download(bytes,'model/gltf-binary','Rabbit-Hole-'+selected.id+'.glb')
  }catch(error){$('message').textContent=error.message}
  finally{button.disabled=false}
}

function modelControls(){
  if(embeddedPosition&&(embeddedPosition.length!==stock.position.length||
      !embeddedPosition.every((x,i)=>Math.abs(x-stock.position[i])<=.200001)))
    throw Error('Invalid embedded sculpt.')
  const initial=embeddedPosition?{...stock,position:embeddedPosition,custom:true}:starter(stock)
  const start=document.documentElement.dataset.start==='stock'?0:1
  let sculpt=initial,selection=0
  const mix=$('blend'),shape=$('shape')
  function update(){
    const t=mix.valueAsNumber
    model=blend(stock,sculpt,t)
    const name=sculpt.custom?'Custom':'Starter'
    $('mixLabel').textContent=name
    $('mixValue').value=Math.round(t*100)+'%'
    $('value').value=shape.valueAsNumber.toFixed(2)
    $('original').hidden=sculpt===initial&&t===start&&shape.valueAsNumber===0&&view.twist
    $('modelName').textContent=t===0?'Stock mesh':(t===1?name+' mesh':'Stock + '+name.toLowerCase())
    needsShape=true
    schedule()
  }
  function replace(next,t){
    sculpt=next
    mix.value=t
    shape.value=0
    update()
  }
  mix.oninput=shape.oninput=update
  $('twist').onchange=e=>{view.twist=e.target.checked;update()}
  $('template').onclick=()=>download(templateOBJ(model),'text/plain','Template.obj')
  $('original').onclick=()=>{
    selection++
    view.twist=$('twist').checked=true
    replace(initial,start)
  }
  $('import').onchange=async e=>{
    const [file]=e.target.files
    if(!file)return
    e.target.value=''
    const token=++selection
    try{
      if(file.size>24000000)throw Error('Use an OBJ under 24 MB.')
      const text=await file.text()
      if(token===selection)replace(fromOBJ(stock,text),1)
    }catch(err){if(token===selection)$('modelName').textContent=err.message}
  }
  replace(initial,start)
}

async function openStudio(){

  const [def,mesh,bank,motions,masks,programs]=await Promise.all([
    read('data/neutral.json','json'),read('data/neutral.bin','arrayBuffer'),
    read('data/motions.json','json'),read('data/motions.bin','arrayBuffer'),
    read('data/regions.bin','arrayBuffer'),loadPrograms(read)
  ])
  stock=readRig(def,mesh)
  clips=readClips(bank,motions)
  renderer=await createRenderer(canvas,stock,new Uint8Array(masks),programs,failure)
  let n=0
  for(const [id,c] of clips){
    const b=document.createElement('button'),index=document.createElement('span')
    b.dataset.id=id
    index.textContent=String(++n).padStart(2,'0')
    b.append(index,c.name)
    b.onclick=()=>choose(id)
    $('list').append(b)
  }
  $('twist').checked=true
  choose('walk',true)
  mode(0)
  controls(view,schedule)
  modelControls()
  interact()
  $('still').disabled=$('export').disabled=$('play').disabled=false
  document.body.classList.remove('loading')
  status.hidden=!failed
}
openStudio().catch(failure)
