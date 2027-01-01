import {grids} from './materials.js'

// One tab stop in the field. Movement follows cells, including when a finger
// leaves the edge. Arrow keys, Home and End give the same precise choices.
export function materialGrid(node,choose){
  const cells=grids[0].map((_,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.tabIndex=-1
    b.onclick=e=>{if(!e.detail)choose(i)}
    b.onkeydown=e=>{
      const x=i%10,y=Math.floor(i/10)
      const to={ArrowLeft:i-(x>0),ArrowRight:i+(x<9),ArrowUp:i-10*(y>0),ArrowDown:i+10*(y<9),
        Home:e.ctrlKey?0:10*y,End:e.ctrlKey?99:10*y+9}[e.key]
      if(to==null)return
      e.preventDefault()
      e.stopPropagation()
      choose(to)
      cells[to].focus({preventScroll:true})
    }
    node.append(b)
    return b
  })
  let selected=null,cursor=44,shown,drag
  function pick(e){
    const box=node.getBoundingClientRect()
    const bin=x=>Math.min(9,Math.max(0,Math.floor(x*10)))
    const index=10*bin((e.clientY-box.top)/box.height)+bin((e.clientX-box.left)/box.width)
    if(index!==drag){
      drag=index
      choose(index)
    }
  }
  node.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    e.preventDefault()
    node.setPointerCapture(e.pointerId)
    drag=null
    pick(e)
  }
  node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId))pick(e)}
  node.onpointerup=e=>{if(node.hasPointerCapture(e.pointerId))pick(e)}
  return (part,index,grid=grids[part])=>{
    if(grid===shown&&selected===index)return
    if(grid!==shown){
      shown=grid
      node.dataset.part=part
      for(const [i,b] of cells.entries()){
        const chip=grid[i]
        b.title=chip.name+' · '+chip.code
        b.setAttribute('aria-label',b.title)
        b.setAttribute('aria-pressed','false')
        b.style.setProperty('--color',chip.swatch)
      }
    }
    if(selected!=null)cells[selected].setAttribute('aria-pressed','false')
    cells[cursor].tabIndex=-1
    selected=index
    cursor=selected??44
    cells[cursor].tabIndex=0
    if(selected!=null)cells[selected].setAttribute('aria-pressed','true')
  }
}
