// Rabbit Hole · @AIMachineDream · See LICENSE and NOTICE.md for reuse.
import {add, mul, cross, unit, palette} from './rig.js'
import {surface, edges} from './surface.js'

const vertexLayout=[
  {arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]},
  {arrayStride:12,attributes:[{shaderLocation:1,offset:0,format:'float32x3'}]},
  {arrayStride:16,attributes:[{shaderLocation:2,offset:0,format:'float32x4'}]},
  {arrayStride:8,attributes:[{shaderLocation:3,offset:0,format:'uint8x4'},{shaderLocation:4,offset:4,format:'uint8x4'}]},
  {arrayStride:24,attributes:[{shaderLocation:5,offset:0,format:'float32x4'},{shaderLocation:6,offset:16,format:'float32x2'}]}
]

// Each six-joint record occupies two aligned uint8x4 attributes.
export function jointBytes(index) {
  const packed=new Uint8Array(index.length/6*8)
  for (let i=0,j=0;i<index.length;i+=6,j+=8)
    for (let k=0;k<6;k++) packed[j+k]=index[i+k]
  return packed
}

export function camera(view) {
  const {yaw,pitch,center,height,aspect,shift}=view
  const {cos,sin}=Math
  const forward=[-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)]
  const right=unit(cross(forward,[0,1,0])), up=cross(right,forward)
  const slope=0.215
  const eye=add(center,mul(forward,-height/(2*slope)))
  return {eye,forward,right,up,frustum:[slope*aspect,slope,...shift]}
}

export async function createRenderer(canvas, rig, wgsl, failure) {
  const adapter=await navigator.gpu?.requestAdapter()
  if (!adapter) throw new Error('This study needs WebGPU. Use a compatible browser at localhost or over HTTPS.')
  const device=await adapter.requestDevice()
  device.lost.then(info=>{ if (info.reason!=='destroyed') failure(new Error('GPU disconnected. Reload to continue.')) })
  device.addEventListener('uncapturederror',event=>failure(event.error))
  const context=canvas.getContext('webgpu')
  const format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const shader=device.createShaderModule({code:wgsl})
  const errors=(await shader.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if (errors.length) throw new Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))

  // Same bind group in all passes. Posing uploads ~5 KiB per frame.
  const frame=new Float32Array(24+88*12+64*4)
  const uniforms=device.createBuffer({size:frame.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const groupLayout=device.createBindGroupLayout({entries:[{
    binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:'uniform'}
  }]})
  const group=device.createBindGroup({layout:groupLayout,entries:[{binding:0,resource:{buffer:uniforms}}]})
  const layout=device.createPipelineLayout({bindGroupLayouts:[groupLayout]})
  const blend={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
  const depthFormat='depth24plus'
  function pipeline(vertex,fragment,alpha=false,lines=false) {
    const mesh=vertex==='skin'
    return device.createRenderPipelineAsync({
      label:fragment,layout,
      vertex:{module:shader,entryPoint:vertex,buffers:mesh?vertexLayout:[]},
      fragment:{module:shader,entryPoint:fragment,targets:[{format,blend:alpha?blend:undefined}]},
      primitive:{topology:lines?'line-list':'triangle-list',cullMode:mesh&&!lines?'back':'none'},
      depthStencil:{format:depthFormat,depthWriteEnabled:mesh&&!lines,depthCompare:mesh?'less-equal':'always',depthBias:mesh&&!lines?4:0},
      multisample:{count:4}
    })
  }
  const [stage,body,wire,bones]=await Promise.all([
    pipeline('fullscreen','studio'),pipeline('skin','surface'),
    pipeline('skin','wire',true,true),pipeline('bones','skeleton',true)
  ])

  function buffer(data,usage) {
    const b=device.createBuffer({size:Math.ceil(data.byteLength/4)*4,usage:usage|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(b,0,data)
    return b
  }
  const parts=surface(rig)
  const vertices=[rig.position,parts.normals,parts.distances,jointBytes(rig.index),rig.weight]
    .map(data=>buffer(data,GPUBufferUsage.VERTEX))
  const indices=buffer(rig.triangles,GPUBufferUsage.INDEX)
  let lineBuffer, lineCount, msaa, depth, colorView, depthView
  function resize(w,h) {
    if (msaa && canvas.width===w && canvas.height===h) return
    canvas.width=w
    canvas.height=h
    const texture=format=>device.createTexture({size:[w,h],format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
    msaa?.destroy()
    depth?.destroy()
    msaa=texture(format)
    depth=texture(depthFormat)
    colorView=msaa.createView()
    depthView=depth.createView()
  }
  return {
    shape(next) {
      rig=next
      // Shape changes leave the joint indices, weights and topology intact.
      surface(next,parts)
      device.queue.writeBuffer(vertices[0],0,next.position)
      device.queue.writeBuffer(vertices[1],0,parts.normals)
      device.queue.writeBuffer(vertices[2],0,parts.distances)
    },
    draw(pose,view) {
      const {width,height}=canvas.getBoundingClientRect()
      if (width<1||height<1) return
      const scale=Math.min(window.devicePixelRatio||1,2,device.limits.maxTextureDimension2D/Math.max(width,height))
      resize(Math.round(width*scale),Math.round(height*scale))
      const {eye,forward,right,up,frustum}=camera({...view,aspect:width/height})
      const {m,position}=palette(rig,pose.local,pose.root,view.twist)
      frame.set(eye,0)
      frame.set(forward,4)
      frame.set(right,8)
      frame.set(up,12)
      frame.set(frustum,16)
      frame.set([canvas.width,canvas.height,view.mode,scale],20)
      frame.set(m,24)
      for (let i=0;i<position.length;i++) {
        const p=24+m.length+i*4
        frame.set(position[i],p)
        frame[p+3]=rig.parent[i]
      }
      device.queue.writeBuffer(uniforms,0,frame)
      const encoder=device.createCommandEncoder()
      const pass=encoder.beginRenderPass({
        colorAttachments:[{view:colorView,resolveTarget:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'discard',clearValue:[0,0,0,1]}],
        depthStencilAttachment:{view:depthView,depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}
      })
      pass.setBindGroup(0,group)
      pass.setPipeline(stage)
      pass.draw(3)
      pass.setPipeline(body)
      for (let i=0;i<vertices.length;i++) pass.setVertexBuffer(i,vertices[i])
      pass.setIndexBuffer(indices,'uint16')
      pass.drawIndexed(rig.triangles.length)
      if (view.mode===1) {
        if (!lineBuffer) {
          const wireIndices=edges(rig.triangles)
          lineCount=wireIndices.length
          lineBuffer=buffer(wireIndices,GPUBufferUsage.INDEX)
        }
        pass.setPipeline(wire)
        pass.setIndexBuffer(lineBuffer,'uint16')
        pass.drawIndexed(lineCount)
      }
      if (view.mode===2) {
        pass.setPipeline(bones)
        pass.draw(6,63)
      }
      pass.end()
      device.queue.submit([encoder.finish()])
    }
  }
}
