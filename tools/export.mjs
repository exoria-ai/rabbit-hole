import {writeFileSync, readFileSync} from 'node:fs'
import {loadClips} from './read.mjs'
import {geometry} from './geometry.mjs'
import {glb} from '../src/glb.js'

const [file,...flags]=process.argv.slice(2)
if (!file?.endsWith('.glb')) {
  console.error('Usage: node tools/export.mjs output.glb [--four] [--model character.obj | --stock]')
  process.exit(1)
}
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const notices=['NOTICE.md','licenses/Google-GNM.txt'].map(read).join('\n\n')
const body=geometry(flags.filter(v=>v!=='--four'))
const custom=body.custom?'\nIncludes a locally supplied sculpt. Check its separate terms.':''
const bytes=glb(body,loadClips().values(),notices+custom,{four:flags.includes('--four')})
writeFileSync(file,bytes,{flag:'wx'})
console.log('Saved '+file+' ('+bytes.length.toLocaleString()+' bytes)')
