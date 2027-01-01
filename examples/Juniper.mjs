// A second portrait built entirely from Rabbit Hole Studio's starter.
// Run this from the root of the source folder. Pick a new output directory each time.
// node examples/Juniper.mjs MyStudy [--model my-own.obj]
// Needs Node 22+. All inputs stay local. See the kit's NOTICE.md before reuse.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs'
import {resolve,join,dirname,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {assets} from '../tools/files.mjs'
import {lighting,appearance} from '../src/frame.js'
import {geometry} from '../tools/geometry.mjs'
import {templateOBJ,fromOBJ} from '../src/model.js'

// Edit these settings to take the same exercise in another direction.
const portrait = {
  // Palette indices from the Style panel, in row-major order starting at zero.
  // iris, hair, lips, suit, trim, foil
  tones: [46,63,53,63,72,80],
  lens: 100, key: -14, backdrop: 1,
  haircut: 2.17, wave: .084,  // tip angle in radians, lateral wave amplitude
  cheek: 2.6, jaw: -2.7, chin: 2.8, lift: 1.7 // millimetres
}

const [folder,...flags]=process.argv.slice(2)
if(!folder || folder.startsWith('-') || flags.length && (flags.length!==2||flags[0]!=='--model')) {
  throw Error('Usage: node examples/Juniper.mjs new-folder [--model my-own.obj]')
}
const root=fileURLToPath(new URL('../',import.meta.url))
const dst=resolve(folder)
assert(!existsSync(dst),'Choose a fresh destination so earlier work stays intact.')

// Keep eyes, joint positions and vertex order intact. Work on the rest shape,
// before the GPU poses it. The falloff tapers each move into nearby vertices.
function sculpt(rig) {
  const p=rig.position.slice()
  const bell=(v,centre,radius)=>Math.exp(-(((v-centre)/radius)**2))
  for(let i=0;i<p.length;i+=3){
    const x=p[i]*1000,y=p[i+1]*1000,z=p[i+2]*1000,a=Math.abs(x)
    const face=bell(z,108,58)*bell(y,1543,100)
    const cheek=bell(a,48,23)*bell(y,1571,19)*face
    const jaw=bell(a,54,27)*bell(y,1518,29)*face
    const chin=bell(x,0,26)*bell(y,1491,22)*face
    const brow=bell(a,40,19)*bell(y,1624,12)*face
    const nose=bell(x,0,11)*bell(y,1569,14)*bell(z,144,18)
    p[i]+=.001*Math.tanh(x/22)*(portrait.cheek*cheek+portrait.jaw*jaw)
    p[i+1]+=.001*(portrait.lift*brow+portrait.chin*chin-.7*cheek)
    p[i+2]+=.001*(1.9*cheek-1.2*jaw+1.6*chin-2.0*nose)
  }
  return {...rig,position:p}
}
const stock=geometry(['--stock'])
const face=flags.length?geometry(flags):sculpt(geometry([]))
// Rebuild the OBJ from positions and indices so input metadata stays local.
const obj=templateOBJ(face)
assert.deepEqual(fromOBJ(stock,obj).position,face.position)

function change(text,match,value){
  const edited=text.replace(match,()=>value)
  if(text===edited && !text.includes(value))throw Error('Recheck this kit revision at '+match)
  return edited
}
function restyle(text) {
  const light={...lighting(),light:portrait.key,elevation:24,size:138,rgb:[255,247,236],focal:portrait.lens,dof:69,paper:portrait.backdrop}
  const style={...appearance(),tones:portrait.tones,hair:true,cut:1,finish:0,strength:.92,lip:.62,foil:.18,pattern:2,sheen:.07,shade:1}
  text=change(text,/^export const lighting=.*$/m,'export const lighting=()=>('+JSON.stringify(light)+')')
  return change(text,/^export const appearance=.*$/m,'export const appearance=()=>('+JSON.stringify(style)+')')
}
function cut(text) {
  text=change(text,/const tip=[0-9.]+\+/,'const tip='+portrait.haircut+'+')
  return change(text,/bend\+[0-9.]+\*wave\+/,'bend+'+portrait.wave+'*wave+')
}
// A small fabric design in millimetres, anchored to the rest mesh. Moving
// the arms will carry the stripes with them. fwidth softens distant edges.
function fabric(text) {
  return change(text,/let dye=mix\(base,vec3f\([^\n]+,accent\);/,`
    let seam=q.y+.42*abs(q.x)+.06*q.z;
    let edgeWidth=clamp(.66*fwidth(seam),.3,4.);
    let axis=abs(fract(seam/39.+.5)-.5)*39.;
    let line=1.-smoothstep(1.-edgeWidth,1.+edgeWidth,axis);
    let jacquard=mix(base,base*.45+.55*f.trim.rgb,.55*line);
    let dye=mix(jacquard,vec3f(.85,.73,.46),accent);`.trim())
}

// Make the example a separately editable source tree. Copy just the studio
// manifest and listed tools, never a user's working directory or Git metadata.
const files=new Set([...assets,'package.json','AGENTS.md','.gitignore',
  'START-HERE.md','examples/Juniper.mjs','preview.png','walk.webp',
  ...'example export files geometry html read serve standalone verify'.split(' ').map(n=>'tools/'+n+'.mjs'),
  'tools/inline.js','tools/pack_gnm.py',
  ...'camera export rig starter studio'.split(' ').map(n=>'test/'+n+'.test.mjs')])
const edits={'src/frame.js':restyle,'src/fibres.js':cut,'shaders/finish.wgsl':fabric}
const prepared=[]
for(const name of files){
  const input=join(root,name)
  const rel=relative(root,input)
  assert(!isAbsolute(rel)&&!rel.startsWith('..')&&lstatSync(input).isFile())
  const data=readFileSync(input)
  prepared.push([name,Object.hasOwn(edits,name)?edits[name](data.toString()):data])
}
for(const name of Object.keys(edits))assert(files.has(name))
mkdirSync(dst)
const save=(name,data)=>{
  mkdirSync(dirname(join(dst,name)),{recursive:true})
  writeFileSync(join(dst,name),data,{flag:'wx'})
}
for(const [name,data] of prepared)save(name,data)
save('Portrait.obj',obj)
save('test/portrait.test.mjs',`// Test the working sculpt, including edits made after the first build.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadRig} from '../tools/read.mjs'
import {reshape} from '../src/assets.js'
import {fromOBJ} from '../src/model.js'
import {cross,dot,sub} from '../src/rig.js'

test('Portrait.obj preserves all faces at both ends of the Shape control',()=>{
  const stock=loadRig()
  const face=fromOBJ(stock,readFileSync(new URL('../Portrait.obj',import.meta.url),'utf8'))
  const t=stock.triangles
  const normal=(p,i)=>{
    const point=j=>p.subarray(3*t[j],3*t[j]+3)
    return cross(sub(point(i+1),point(i)),sub(point(i+2),point(i)))
  }
  for(const amount of [-1,0,1]){
    const base=reshape(stock,amount).position,change=reshape(face,amount).position
    for(let i=0;i<t.length;i+=3){
      const a=normal(base,i),b=normal(change,i)
      const size=Math.hypot(...a)*Math.hypot(...b)
      assert.ok(Number.isFinite(size)&&size>0&&dot(a,b)>0,
        'Check triangle '+(1+i/3)+' at Shape '+amount)
    }
  }
})
`)
const run=(...args)=>execFileSync(process.execPath,args,{cwd:dst,stdio:'inherit'})
run('--test','test/portrait.test.mjs')
for(const [tool,file] of [['standalone','Portrait.html'],['verify','Portrait.html'],['export','Portrait.glb']]){
  run('tools/'+tool+'.mjs',file,'--model','Portrait.obj')
}
console.log('Open '+join(dst,'Portrait.html')+' in a WebGPU browser.')
