const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const deg=n=>(n>0?'+':'')+Math.round(n)+'°'

export const defaultFocal=85
// A logarithmic scale gives the same travel to every doubling.
export const focalAt=x=>Math.round(12*(200/12)**clamp(x,0,1))
export const focalPosition=mm=>Math.log(mm/12)/Math.log(200/12)
export const fStops=[1.2,1.4,1.6,1.8,2,2.2,2.5,2.8,3.2,3.5,4,4.5,5,5.6,6.3,7.1,8,9,10,11,13,14,16,0]
function apertureCode(f){
  if(!f)return 0
  const opening=2.2/f
  return Math.round(opening<=1?100*opening:100+200*(opening-1)/(2.2/1.2-1))
}
const settings=fStops.map(apertureCode)
export const defaultDepth=settings[0]

export function apertureIndex(code){
  if(code<=0)return settings.length-1
  let k=0
  while(k<settings.length-2&&code<(settings[k]+settings[k+1])/2)k++
  return k
}

// A horizontal hue sweep at full power, faded to white along the second
// axis. Arbitrary RGB values (including dim gels) round-trip via the field.
export function gelColour(hue,sat){
  return [5,3,1].map(n=>{
    const k=(n+hue/60)%6
    return Math.round(255*(1-sat/100*clamp(Math.min(k,4-k),0,1)))
  })
}
export function gelPosition(rgb,previous=0){
  const [r,g,b]=rgb,peak=Math.max(...rgb),d=peak-Math.min(...rgb)
  if(!d)return [previous,0]
  const h=r===peak?(g-b)/d:g===peak?2+(b-r)/d:4+(r-g)/d
  const degrees=Math.round((60*h+360)%360)
  return [degrees===0&&previous>180?360:degrees,Math.round(100*d/peak)]
}

// Use a pair of native ranges for keyboard and assistive access.
function pad(id,x,y,move,{field,bottomSnap=0}={}){
  const node=$(id),axes=[$(x),$(y)]
  let axis
  const send=(a,b)=>move(...[a,b].map((v,i)=>clamp(Math.round(v),+axes[i].min,+axes[i].max)))
  function drag(e){
    const r=(field??node).getBoundingClientRect()
    const u=(e.clientX-r.left)/r.width,v=(r.bottom-e.clientY)/r.height
    if(field){
      // Drag along a ruler for one value, or inside the plot for both.
      if(e.type==='pointerdown')axis=e.clientY>r.bottom+4?'lens':e.clientX<r.left-4?'stop':null
      let mm=focalAt(u)
      if(axis==='lens')for(const tick of node.querySelectorAll('.lensAxis span')){
        const focal=Number(tick.textContent)
        if(Math.abs(focalPosition(focal)-u)*r.width<6)mm=focal
      }
      return send(axis==='stop'?axes[0].valueAsNumber:mm,axis==='lens'?axes[1].valueAsNumber:(1-v)*+axes[1].max)
    }
    const vertical=r.bottom-e.clientY<bottomSnap?0:v
    send(+axes[0].min+u*(axes[0].max-axes[0].min),+axes[1].min+vertical*(axes[1].max-axes[1].min))
  }
  node.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    e.preventDefault()
    node.setPointerCapture(e.pointerId)
    drag(e)
  }
  node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId))drag(e)}
  for(const axis of axes){
    axis.oninput=()=>send(axes[0].valueAsNumber,axes[1].valueAsNumber)
    axis.onkeydown=e=>{
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown')
      if(!dx&&!dy)return
      e.preventDefault();e.stopPropagation()
      const step=e.shiftKey?5:1
      send(axes[0].valueAsNumber+step*dx,axes[1].valueAsNumber+step*(field?-dy:dy))
    }
  }
  return node
}

export function lightPanel(read,paint,edit,restore,sizeKey){
  const x=$('light'),y=$('elevation'),size=$('lightSize'),depth=$('dof')
  const grid=pad('lightGrid','light','elevation',(light,elevation)=>{
    Object.assign(read(),{light,elevation})
    edit()
  })
  let hue=0
  const gel=pad('colourField','hue','saturation',(h,s)=>{
    hue=h
    read().rgb=gelColour(h,s)
    edit()
  },{bottomSnap:5})
  const lens=$('focal'),field=$('lensField')
  pad('lensGrid','focal','dof',(focal,index)=>{
    Object.assign(read(),{focal,dof:settings[index],fNumber:undefined})
    edit()
  },{field})
  for(const tick of $('lensGrid').querySelectorAll('.lensAxis span')){
    tick.style.left=100*focalPosition(Number(tick.textContent))+'%'
  }
  depth.max=settings.length-1
  size.oninput=()=>{read()[sizeKey()]=size.valueAsNumber;edit()}
  $('resetLight').onclick=restore
  return ()=>{
    const {light,elevation,rgb,dof,focal:mm,fNumber}=read(),scale=read()[sizeKey()]
    const focal=Math.round(mm)
    lens.value=focal
    lens.setAttribute('aria-valuetext',focal+' millimetres')
    $('lensRead').value=focal+' mm'
    field.style.setProperty('--fx',100*focalPosition(focal)+'%')
    x.value=light;y.value=elevation
    x.setAttribute('aria-valuetext',deg(light))
    y.setAttribute('aria-valuetext',deg(elevation))
    $('degree').value=deg(light)+'  /  '+deg(elevation)
    grid.style.setProperty('--az',(50+light*50/110)+'%')
    grid.style.setProperty('--el',(50-elevation*50/82)+'%')
    grid.style.setProperty('--diameter',9+scale*.12+'px')
    const [h,s]=gelPosition(rgb,hue)
    hue=h
    $('hue').value=h;$('saturation').value=s
    $('hue').setAttribute('aria-valuetext',h+'°')
    $('saturation').setAttribute('aria-valuetext',s+'%')
    gel.style.setProperty('--h',h/3.6+'%')
    gel.style.setProperty('--s',100-s+'%')
    const colour=`rgb(${rgb.join(' ')})`
    grid.style.setProperty('--tint',colour)
    gel.style.setProperty('--tint',colour)
    const index=apertureIndex(dof)
    depth.value=index
    field.style.setProperty('--fy',100*index/(settings.length-1)+'%')
    const aperture=fNumber==null?fStops[index]:Math.round(10*fNumber)/10
    const label=aperture?'f/'+aperture:'Off'
    $('dofRead').value=label
    depth.setAttribute('aria-valuetext',label)
    paint(size,scale)
  }
}
