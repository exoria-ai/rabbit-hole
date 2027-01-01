// A reproducible local sculpt, or output an unchanged template for a DCC.
import {writeFileSync} from 'node:fs'
import {templateOBJ} from '../src/model.js'
import {geometry} from './geometry.mjs'

const [file,mode,...extra]=process.argv.slice(2)
if(!file?.endsWith('.obj')||extra.length||![undefined,'--starter','--stock'].includes(mode))
  throw Error('Usage: node tools/example.mjs edit.obj [--starter | --stock]')
const rig=geometry(mode==='--stock'?[mode]:[])
if(!mode){
  // Flare the shoulder line and lift both cheekbones. Keep +Y up and metres.
  const p=rig.position
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2]
    const shoulder=Math.exp(-(((y-1.35)/.105)**2+((Math.abs(x)-.19)/.16)**2))
    const cheek=Math.exp(-(((y-1.568)/.033)**2+((Math.abs(x)-.047)/.027)**2+((z-.11)/.055)**2))
    p[i]+=x*(.065*shoulder+.071*cheek)
    p[i+1]+=.003*cheek
    p[i+2]+=.004*cheek
  }
}
writeFileSync(file,templateOBJ(rig),{flag:'wx'})
console.log('Saved '+file)
