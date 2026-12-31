import {writeFileSync, readFileSync} from 'node:fs'
import {loadRig, loadClips} from './read.mjs'
import {glb} from '../src/glb.js'

const [file,...flags]=process.argv.slice(2)
if (!file?.endsWith('.glb') || flags.some(v=>v!=='--four')) {
  console.error('Usage: node tools/export.mjs output.glb [--four]')
  process.exit(1)
}
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const notices=['NOTICE.md','licenses/Google-GNM.txt'].map(read).join('\n\n')
const bytes=glb(loadRig(),loadClips().values(),notices,{four:flags.includes('--four')})
writeFileSync(file,bytes,{flag:'wx'})
console.log('Saved '+file+' ('+bytes.length.toLocaleString()+' bytes)')
