// Build the downloadable player from this checkout. Keep all notices available offline.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const [dest,...extraArgs]=process.argv.slice(2)
if (!dest?.endsWith('.html') || extraArgs.length) {
  console.error('Usage: node tools/standalone.mjs study.html')
  process.exit(1)
}
const root=fileURLToPath(new URL('../', import.meta.url))
const read=name=>readFileSync(join(root,name),'utf8')
const base64=name=>readFileSync(join(root,name),'base64')
const notices=['NOTICE.md','LICENSE','licenses/Google-GNM.txt','licenses/CC-BY-NC-4.0.txt','licenses/CC-BY-4.0.txt']
const files=['data/neutral.bin','data/neutral.json','data/motions.bin','data/motions.json','src/studio.wgsl',...notices]
const data=Object.fromEntries(files.map(name=>[name,base64(name)]))
const sourceCode=read('src/app.js')
  .replace(/^  if \(location\.protocol==='file:'\) throw new Error\(.*\)$/m,'')
  .replace('await fetch(path)','new Response(raw(path))')
assert(sourceCode.includes('new Response(raw(path))') && !/location\.protocol|\bfetch\(/.test(sourceCode))
const preview=`
const embedded=${JSON.stringify(data)}
function raw(file){return Uint8Array.from(atob(embedded[file]),s=>s.charCodeAt(0))}
for(const link of document.querySelectorAll('[data-file]')){
  link.href=URL.createObjectURL(new Blob([raw(link.dataset.file)],{type:'text/plain;charset=utf-8'}))
}
`
const js=execFileSync(process.env.ESBUILD||'esbuild',
  ['--bundle','--platform=browser','--format=esm','--target=es2022','--minify','--sourcefile=app.js'],
  {cwd:join(root,'src'),input:preview+sourceCode,encoding:'utf8',maxBuffer:12*1024*1024})
const extra=notices.slice(1).map(name=>`<a data-file="${name}" download="${name.split('/').at(-1)}">${name.split('/').at(-1).replace('.txt','')}</a>`)
const markup=read('index.html')
  .replaceAll('"rabbit.svg"',`"data:image/svg+xml;base64,${base64('rabbit.svg')}"`)
  .replace('<link rel="stylesheet" href="studio.css">',()=>`<style>${read('studio.css')}</style>`)
  .replace('<link rel="license" href="NOTICE.md">','')
  .replace('href="NOTICE.md"','data-file="NOTICE.md" download="NOTICE.md"')
  .replace('</dialog>',`<p>${extra.join(' · ')}</p></dialog>`)
  .replace('<script type="module" src="src/app.js"></script>',()=>`<script type="module">${js}</script>`)
assert(!markup.includes('src="src/')&&markup.includes('data-file="NOTICE.md"'))
writeFileSync(dest,markup,{flag:'wx'})
console.log('Saved '+dest)
