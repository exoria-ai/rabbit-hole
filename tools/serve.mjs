// Serve only this demo's static files, on IPv4 loopback. No build or npm install.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {pathToFileURL} from 'node:url'

const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.json':'application/json','.bin':'application/octet-stream','.wgsl':'text/plain; charset=utf-8'
}
const assets=new Set([
  'index.html','studio.css','rabbit.svg','LICENSE','NOTICE.md','README.md',
  'src/app.js','src/glb.js','src/assets.js','src/rig.js','src/renderer.js','src/surface.js','src/studio.wgsl',
  'data/neutral.json','data/neutral.bin','data/motions.json','data/motions.bin',
  'licenses/Google-GNM.txt','licenses/CC-BY-4.0.txt','licenses/CC-BY-NC-4.0.txt'
])

export function serve(port=0) {
  return createServer(async (req,res)=>{
    const raw=req.url.split('?')[0]
    const path=raw==='/'?'index.html':raw.slice(1)
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end()
    if (raw[0]!=='/' || !assets.has(path)) return res.writeHead(404).end()
    try {
      const body=await readFile(new URL('../'+path,import.meta.url))
      res.writeHead(200,{'Content-Type':types[extname(path)]||'text/plain; charset=utf-8',
        'Cache-Control':'no-cache','Content-Length':body.length,'X-Content-Type-Options':'nosniff'})
      res.end(req.method==='HEAD'?null:body)
    } catch {
      res.writeHead(404).end()
    }
  }).listen(port,'127.0.0.1')
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const server=serve(Number(process.argv[2]??8080))
  server.on('listening',()=>console.log('Rabbit Hole · http://127.0.0.1:'+server.address().port))
  server.on('error',err=>{
    console.error(err.code==='EADDRINUSE'?'Port busy. Run node tools/serve.mjs 0 for a free port.':err.message)
    process.exitCode=1
  })
}
