import {lightPanel} from './light-panel.js'
import {materialGrid} from './material-grid.js'
import {moodPad} from './mood.js'
import {lighting,appearance,rest,paletteFor,softbox} from './frame.js'

const $=id=>document.getElementById(id)
const buttons=selector=>Array.from(document.querySelectorAll(selector))
const changed=(a,b)=>Object.keys(b).some(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]))
const select=(node,on)=>node.setAttribute('aria-pressed',String(on))

export function controls(view,draw) {
  let open=null,part=3
  const tabs=buttons('[data-panel]')
  function show(name){
    open=name
    for(const tab of tabs){
      const on=tab.dataset.panel===open
      tab.setAttribute('aria-expanded',String(on))
      $(tab.dataset.panel).hidden=!on
    }
    document.body.classList.toggle('expanded',!!name)
    view.panel=name
    draw()
  }
  for(const b of tabs) b.onclick=()=>show(b.dataset.panel===open?null:b.dataset.panel)
  for(const b of buttons('[data-close]')) b.onclick=()=>show(null)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&open&&!$('aboutSheet').open){
      const tab=tabs.find(b=>b.dataset.panel===open)
      show(null)
      tab.focus()
    }
  })

  const lamp=lightPanel(()=>view.studio,(size,scale)=>{
    size.value=scale
    $('sizeRead').value=softbox(scale).join(' × ')+' cm'
  },updateLamp,()=>{view.studio=lighting();updateLamp()},()=>'size')
  function updateLamp(){
    lamp()
    for(const key of ['fill','glint']){
      $(key).value=Math.round(100*view.studio[key])
      $(key+'Read').value=$(key).value+'%'
    }
    for(const b of buttons('[data-paper]')) select(b,+b.dataset.paper===view.studio.paper)
    $('resetLight').hidden=!changed(view.studio,lighting())
    draw()
  }
  for(const b of buttons('[data-paper]'))b.onclick=()=>{view.studio.paper=+b.dataset.paper;updateLamp()}
  for(const key of ['fill','glint'])$(key).oninput=e=>{
    view.studio[key]=e.target.valueAsNumber/100
    updateLamp()
  }
  const expression=moodPad(()=>view.mood,updateMood)
  function updateMood(){
    expression()
    $('resetMood').hidden=!view.mood.expr
    draw()
  }
  $('resetMood').onclick=()=>{view.mood=rest();updateMood()}

  const grid=materialGrid($('swatches'),i=>{view.style.tones[part]=i;updateStyle()})
  const parts=buttons('[data-part-index]')
  function updateStyle(){
    const s=view.style
    const gridData=paletteFor(s,part)
    const index=s.tones[part]
    grid(part,index,gridData)
    for(const b of parts){
      const k=+b.dataset.partIndex
      b.style.setProperty('--chip',paletteFor(s,k)[s.tones[k]].swatch)
      select(b,k===part)
    }
    $('toneRead').textContent=gridData[index].name+' · '+gridData[index].code
    $('fabric').value=s.finish
    $('fabricRow').hidden=part!==3
    $('mixRow').hidden=![2,3,5].includes(part)
    $('amountLabel').textContent=part===5?'Face foil':'Mix'
    $('sparkRow').hidden=$('lipFoilRow').hidden=part!==5
    $('clearFoil').hidden=!s.foil&&!s.lipFoil
    $('pattern').value=s.pattern
    $('lipFoil').value=100*s.lipFoil
    $('lipFoilRead').value=$('lipFoil').value+'%'
    $('amount').value=100*(part===5?s.foil:part===2?s.lip:s.strength)
    $('amountRead').value=Math.round($('amount').value)+'%'
    $('glaze').value=s.shade
    $('sheen').value=s.sheen*100
    $('hair').checked=s.hair
    $('cut').value=s.cut
    $('cut').disabled=!s.hair
    $('hairRow').hidden=part!==1
    $('resetStyle').hidden=!changed(s,appearance())
    draw()
  }
  for(const b of parts)b.onclick=()=>{part=+b.dataset.partIndex;updateStyle()}
  $('fabric').onchange=e=>{view.style.finish=+e.target.value;updateStyle()}
  $('hair').onchange=e=>{view.style.hair=e.target.checked;updateStyle()}
  $('cut').onchange=e=>{view.style.cut=+e.target.value;updateStyle()}
  $('glaze').onchange=e=>{view.style.shade=+e.target.value;updateStyle()}
  $('amount').oninput=e=>{
    view.style[part===5?'foil':part===2?'lip':'strength']=e.target.valueAsNumber/100
    updateStyle()
  }
  $('pattern').onchange=e=>{
    view.style.pattern=+e.target.value
    if(!view.style.foil)view.style.foil=.75
    updateStyle()
  }
  $('lipFoil').oninput=e=>{view.style.lipFoil=e.target.valueAsNumber/100;updateStyle()}
  $('clearFoil').onclick=()=>{view.style.lipFoil=view.style.foil=0;updateStyle()}
  $('sheen').oninput=e=>{view.style.sheen=e.target.valueAsNumber/100;updateStyle()}
  $('resetStyle').onclick=()=>{view.style=appearance();updateStyle()}
  updateLamp()
  updateStyle()
  updateMood()
  show(null)
}
