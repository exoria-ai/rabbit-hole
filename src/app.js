// Rabbit Hole · @AIMachineDream · See LICENSE and NOTICE.md before reuse.
import {readRig,readClips,reshape,sample} from './assets.js'
import {camera,createRenderer} from './renderer.js'
import {add,mul} from './rig.js'

const $=s=>document.querySelector(s)
const canvas=$('canvas'), status=$('#status'), dialog=$('dialog')
const viewport={mode:0,twist:true,zoom:1}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
let clip, clips, rig, renderer, phase=0, running=false, frame=0, then=0
let needsShape=false, failed=false

function failure(error) {
  failed=true
  running=false
  status.hidden=false
  status.textContent=error.message
  console.error(error)
}

async function read(path,type='text') {
  const response=await fetch(path)
  if (!response.ok) throw new Error('Cannot load '+path+' ('+response.status+')')
  return response[type]()
}

function schedule() {
  if (!failed && renderer && !frame && !document.hidden) frame=requestAnimationFrame(paint)
}

function paint(now) {
  frame=0
  if (failed || !renderer) return
  if (needsShape) {
    renderer.shape(reshape(rig,Number($('#shape').value)))
    needsShape=false
  }
  if (running && then) {
    phase+=(now-then)*0.001*Number($('#rate').value)/clip.seconds
    if (phase>=1) phase%=1
  }
  then=now
  $('#phase').value=phase
  $('#phase').style.setProperty('--bar','linear-gradient(to right,var(--accent) '+phase*100+'%,var(--line) 0)')
  renderer.draw(sample(clip,phase),viewport)
  if (running) schedule()
}

function play(go) {
  running=go
  then=0
  $('#play').setAttribute('aria-label',go?'Pause':'Play')
  $('#play path').setAttribute('d',go?'M6 5h4v14H6z M14 5h4v14h-4z':'M7 4.5 19 12 7 19.5Z')
  if (go && phase===1) phase=0
  schedule()
}

function fit() {
  const w=canvas.clientWidth, h=canvas.clientHeight
  const mobile=w<=640, short=h<=510 && !mobile
  const rails=$('#clips').offsetWidth>0
  const cap=short?54:mobile?115:rails?80:134
  const foot=short?65:mobile?165:118
  const room=Math.max(170,h-cap-foot)
  const margin=rails?Math.max(225,218+w*.03):short?132:12
  const width=Math.max(w*.45,w-2*margin)
  const tall=clip.id==='flip', gait=clip.id==='walk'||clip.id==='run'
  const hNeed=tall?2.42:gait?1.96:2.01
  const wNeed=gait?1.03:tall?1.48:1.88
  viewport.height=Math.max(hNeed*h/room,wNeed*h/width)/viewport.zoom
  viewport.shift=[0,(foot-cap)/h]
  viewport.aspect=w/h
  schedule()
}

function reset() {
  const gait=clip.id==='walk'||clip.id==='run', tall=clip.id==='flip'
  viewport.center=[0,tall?1.05:.88,gait?0:tall?-.15:.265]
  viewport.pitch=.105
  viewport.yaw=(gait?-28:clip.yaw)*Math.PI/180
  viewport.zoom=1
  viewport.manual=false
  fit()
}

function choose(id,opening=false) {
  clip=clips.get(id)
  $('#choose').value=id
  $('#name').textContent=clip.name
  for (const button of $('#list').children)
    button.setAttribute('aria-pressed',button.dataset.id===id)
  if (!viewport.manual) reset()
  phase=opening?clip.peak:0
  play(!opening)
}

function mode(value) {
  viewport.mode=value
  for (const button of document.querySelectorAll('[data-mode]'))
    button.setAttribute('aria-pressed',Number(button.dataset.mode)===value)
  $('#stat').textContent=['37,105 vertices','74,000 triangles','64 control joints'][value]
  schedule()
}

// A grab moves the orbit pivot in the camera plane. The pointer stays on
// the same point of this plane while zooming. Two pointers add pinch zoom.
const pointers=new Map()
function gesture() {
  const [a,b]=pointers.values()
  if (!b) return {...a,span:0}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y),pan:true}
}
function pan(dx,dy) {
  const {right,up}=camera(viewport), s=viewport.height/canvas.clientHeight
  viewport.center=add(viewport.center,add(mul(right,-dx*s),mul(up,dy*s)))
}
function zoom(factor,x,y) {
  const before=viewport.zoom
  viewport.zoom=clamp(before*factor,.45,5)
  fit()
  const dx=x-canvas.clientWidth*(1+viewport.shift[0])/2
  const dy=y-canvas.clientHeight*(1-viewport.shift[1])/2
  pan(dx*(1-viewport.zoom/before),dy*(1-viewport.zoom/before))
  viewport.manual=true
  schedule()
}
function interact() {
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if (pointers.size>=2) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0 || e.shiftKey})
  }
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointermove=e=>{
    if (!pointers.has(e.pointerId)) return
    const start=gesture()
    Object.assign(pointers.get(e.pointerId),{x:e.clientX,y:e.clientY})
    const end=gesture(), dx=end.x-start.x, dy=end.y-start.y
    if (end.pan) {
      pan(dx,dy)
      if (start.span>1) zoom(end.span/start.span,end.x,end.y)
    } else {
      viewport.yaw-=dx*.008
      viewport.pitch=clamp(viewport.pitch+dy*.006,-.15,1.3)
    }
    viewport.manual=true
    schedule()
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)
    zoom(Math.exp(-dy*.0015),e.clientX,e.clientY)
  },{passive:false})
  $('#reset').onclick=reset
  $('#choose').onchange=e=>choose(e.target.value)
  $('#play').onclick=()=>play(!running)
  $('#phase').oninput=e=>{phase=Number(e.target.value);play(false)}
  $('#shape').oninput=e=>{
    $('#value').value=Number(e.target.value).toFixed(2)
    needsShape=true
    schedule()
  }
  $('#twist').onchange=e=>{viewport.twist=e.target.checked;schedule()}
  for (const button of document.querySelectorAll('[data-mode]'))
    button.onclick=()=>mode(Number(button.dataset.mode))
  document.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || dialog.open || e.target.matches('input,select')) return
    if (e.code==='Space' && !e.target.matches('button')) {e.preventDefault();play(!running)}
    if (e.code==='KeyR') reset()
    if (!running && ['ArrowLeft','ArrowRight'].includes(e.code)) {
      const n=clip.frames-Number(!clip.loop)
      phase=clamp((Math.round(phase*n)+(e.code==='ArrowLeft'?-1:1))/n,0,1)
      schedule()
    }
  })
  document.addEventListener('visibilitychange',()=>{
    then=0
    if (document.hidden && frame) {cancelAnimationFrame(frame);frame=0}
    if (!document.hidden) schedule()
  })
  new ResizeObserver(fit).observe(canvas)
  window.addEventListener('resize',fit)
}

$('#about').onclick=()=>dialog.showModal()
$('#export').onclick=async()=>{
  const button=$('#export')
  button.disabled=true
  try {
    const selected=clip, body=reshape(rig,Number($('#shape').value)), distribute=viewport.twist
    const [{glb},notice,google]=await Promise.all([import('./glb.js'),read('NOTICE.md'),read('licenses/Google-GNM.txt')])
    const bytes=glb(body,[selected],notice+'\n\n'+google,{distribute})
    const href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
    const link=document.createElement('a')
    link.href=href
    link.download='Rabbit-Hole-'+selected.id+'.glb'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(href),10000)
  } catch (error) {
    status.textContent='Export failed. '+error.message
    status.hidden=false
  } finally {
    button.disabled=false
  }
}

async function openStudio() {
  if (location.protocol==='file:') throw new Error('Run node tools/serve.mjs in the project folder and open the local address it prints.')
  const [def,mesh,bank,motions,shader]=await Promise.all([
    read('data/neutral.json','json'),read('data/neutral.bin','arrayBuffer'),
    read('data/motions.json','json'),read('data/motions.bin','arrayBuffer'),read('src/studio.wgsl')
  ])
  rig=readRig(def,mesh)
  clips=readClips(bank,motions)
  renderer=await createRenderer(canvas,rig,shader,failure)
  let n=0
  for (const [id,c] of clips) {
    const b=document.createElement('button'), index=document.createElement('span')
    b.dataset.id=id
    index.textContent=String(++n).padStart(2,'0')
    b.append(index,c.name)
    b.onclick=()=>choose(id)
    $('#list').append(b)
    $('#choose').add(new Option(c.name,id))
  }
  $('#total').textContent=clips.size
  $('#shape').value=0
  $('#twist').checked=true
  choose('scythe',true)
  mode(0)
  interact()
  $('#export').disabled=$('#play').disabled=false
  status.hidden=true
}
openStudio().catch(failure)
