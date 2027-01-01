import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {notices,embedded,modules} from './files.mjs'
import {geometry} from './geometry.mjs'

const read=(name,encoding='utf8')=>readFileSync(new URL('../'+name,import.meta.url),encoding)
const base64=name=>read(name,'base64')

// The studio uses static imports and literal local dynamic import paths.
// Data URLs cannot resolve relative imports. Give each module a mapped name.
export function build(flags=[]) {
  const data=Object.fromEntries(embedded.map(name=>[name,base64(name)]))
  const rig=geometry(flags)
  if(rig.custom)data['model.bin']=Buffer.from(rig.position.buffer).toString('base64')
  const imports={}
  for(const name of modules){
    const path=name==='io'?'tools/inline.js':'src/'+name+'.js'
    const code=read(path).replace(/(\bfrom\s*|\bimport(?:\s*\(\s*|\s+))(['"])([^'"\n]+)\2/g,
      (_,prefix,quote,ref)=>{
        assert.ok(ref.startsWith('./')&&ref.endsWith('.js')&&modules.includes(ref.slice(2,-3)),
          'Register the local module '+ref+' in tools/files.mjs')
        return prefix+quote+'studio/'+ref.slice(2)+quote
      })
    imports['studio/'+name+'.js']='data:text/javascript;charset=utf-8,'+encodeURIComponent(code)
  }
  const tags=[
    '<script id="resources" type="application/json">'+JSON.stringify(data)+'</script>',
    '<script type="importmap">'+JSON.stringify({imports})+'</script>',
    '<script type="module">import "studio/app.js"</script>'
  ]
  const extra=notices.slice(1).map(name=>{
    const leaf=name.split('/').at(-1)
    return '<a data-file="'+name+'" download="'+leaf+'">'+leaf.replace('.txt','')+'</a>'
  })
  const html=read('index.html')
    .replace('<html lang="en">',flags[0]==='--stock'?'<html lang="en" data-start="stock">':'<html lang="en">')
    .replaceAll('"rabbit.svg"','"data:image/svg+xml;base64,'+base64('rabbit.svg')+'"')
    .replace(/<link rel="stylesheet" href="(studio|pads)\.css">/g,(_,name)=>'<style>'+read(name+'.css')+'</style>')
    .replace('<link rel="license" href="NOTICE.md">','')
    .replace('href="NOTICE.md"','data-file="NOTICE.md" download="NOTICE.md"')
    .replace('</dialog>',()=>'<p>'+extra.join(' · ')+'</p></dialog>')
    .replace('<script type="module" src="src/app.js"></script>',()=>tags.join('\n  '))
  assert.ok(!html.includes('rel="stylesheet"')&&!html.includes('src="src/')&&html.includes('data-file="NOTICE.md"'))
  return html
}
