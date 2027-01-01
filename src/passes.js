import {bindGroup,quad} from './optics.js'

export function buffer(device,label,input,usage) {
  const bytes=typeof input==='number'?input:input.byteLength
  const result=device.createBuffer({label,size:4*Math.ceil(bytes/4),usage:usage|GPUBufferUsage.COPY_DST})
  if(typeof input!=='number') device.queue.writeBuffer(result,0,input)
  return result
}

export function group(device,pipeline,slots) {
  const entries=Object.entries(slots).map(([n,r])=>({binding:Number(n),resource:r instanceof GPUBuffer?{buffer:r}:r}))
  return bindGroup(device,pipeline.label,pipeline.getBindGroupLayout(0),entries)
}

export function dispatch(cmd,pipeline,bindings,x,y=1) {
  const pass=cmd.beginComputePass({label:pipeline.label})
  pass.setPipeline(pipeline)
  pass.setBindGroup(0,bindings)
  pass.dispatchWorkgroups(x,y)
  pass.end()
}

export async function compile(device,label,code) {
  const module=device.createShaderModule({label,code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length) throw Error(label+' · '+errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  return module
}

export async function kernels(device,sources) {
  const pipelines={}
  await Promise.all(Object.entries(sources).map(async ([label,code])=>{
    const module=await compile(device,label,code)
    pipelines[label]=await device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'main'}})
  }))
  return pipelines
}

// Only the seed and physical texel density enter these kernels. Normals and
// pigment stay linear while the mip pyramid is constructed.
export async function details(device,pipeline) {
  const T=GPUTextureUsage
  const reduce=quad(device,'rgba8unorm')
  const scalar=(label,array)=>buffer(device,label,array,GPUBufferUsage.UNIFORM)
  function synth(label,name,w,h,seed,ppm=0) {
    const tex=device.createTexture({label,size:[w,h],format:'rgba8unorm',
      usage:T.TEXTURE_BINDING|T.RENDER_ATTACHMENT|T.STORAGE_BINDING,
      mipLevelCount:1+Math.floor(Math.log2(Math.max(w,h)))})
    const base=tex.createView({mipLevelCount:1})
    const cmd=device.createCommandEncoder({label})
    const extra=ppm?device.createTexture({label:'Height',size:[w,h],format:'rgba16float',
      usage:T.TEXTURE_BINDING|T.STORAGE_BINDING}):null
    const key=scalar('Seed',new Uint32Array([seed,0,0,0]))
    function run(p,bindings) {
      dispatch(cmd,p,group(device,p,bindings),Math.ceil(w/8),Math.ceil(h/8))
    }
    run(pipeline[name],{0:key,16:extra?.createView()??base})
    let density
    if(ppm) {
      density=scalar('Texels / mm',new Float32Array([ppm,0,0,0]))
      run(pipeline.gradientField,{0:density,16:extra.createView(),17:base})
    }
    let level=base
    for(let i=1;i<tex.mipLevelCount;i++){
      const next=tex.createView({baseMipLevel:i,mipLevelCount:1})
      reduce(cmd,level,next)
      level=next
    }
    device.queue.submit([cmd.finish()])
    extra?.destroy()
    key.destroy()
    density?.destroy()
    return tex.createView()
  }
  const maps={
    5:synth('Iris L','irisBed',1536,368,112358),
    8:synth('Iris R','irisBed',1536,368,132134),
    6:synth('Pigment','melanocytes',1472,976,25753),
    7:synth('Lip relief','lipHeight',1568,728,13813,28),
    16:synth('Ridges','cellHeight',1024,1024,27182,1024/27),
    17:synth('Follicles','follicleHeight',1024,1024,31415,1024/27),
    18:device.createSampler({addressModeU:'repeat',addressModeV:'repeat',
      minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'})
  }
  await device.queue.onSubmittedWorkDone()
  return maps
}
