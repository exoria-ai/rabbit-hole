import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {embedded,notices,modules} from './files.mjs'
import {build} from './html.mjs'

const [file,...flags]=process.argv.slice(2)
if(!file?.endsWith('.html'))throw Error('Usage: node tools/verify.mjs studio.html [--model character.obj | --stock]')
const html=readFileSync(file,'utf8')
const read=name=>readFileSync(new URL('../'+name,import.meta.url))
const data=JSON.parse(html.match(/<script id="resources" type="application\/json">([^<]+)<\/script>/)[1])
const {imports}=JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1])
const names=flags[0]==='--model'?[...embedded,'model.bin']:embedded
assert.deepEqual(Object.keys(data),names)
for(const name of embedded)assert.ok(data[name]===read(name).toString('base64'),name+' is stale')
for(const name of notices)assert.ok(html.includes('data-file="'+name+'"'),name+' has no download')
assert.deepEqual(Object.keys(imports),modules.map(name=>'studio/'+name+'.js'))
const prefix='data:text/javascript;charset=utf-8,'
for(const src of Object.values(imports)){
  assert.ok(src.startsWith(prefix))
  assert.doesNotMatch(decodeURIComponent(src.slice(prefix.length)),/\bfetch\(|sourceMappingURL=|\bXMLHttpRequest\b/)
}
assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+stylesheet/)
assert.ok(html===build(flags),'Rebuild with the same source and model. The HTML differs.')
console.log(names.length+' resources and '+modules.length+' modules match the source. All notices are available offline.')
