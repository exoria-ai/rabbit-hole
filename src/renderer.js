import {anchors} from './fibres.js'
import {palette} from './rig.js'
import {vertices,batches,neighbourhood} from './model.js'
import {frameData,writeFrame} from './frame.js'
import {color,depth,quad} from './optics.js'
import {Lens} from './lens.js'
import {buffer,compile,details,dispatch,group,kernels} from './passes.js'

const hdr='rgba16float'
export async function createRenderer(canvas,template,regions,programs,failure) {
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter) throw Error('This study needs WebGPU. Use a compatible browser at localhost or over HTTPS.')
  const device=await adapter.requestDevice()
  device.lost.then(info=>{ if(info.reason!=='destroyed') failure(Error('GPU disconnected. Reload to continue.')) })
  device.addEventListener('uncapturederror',event=>failure(event.error))
  const context=canvas.getContext('webgpu')
  const format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const B=GPUBufferUsage,T=GPUTextureUsage
  const [module,pipeline,lens]=await Promise.all([
    compile(device,'Studio',programs.material),kernels(device,programs.kernels),Lens.make(device)
  ])
  const blend={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
  function raster(vertex,fragment,overlay=false) {
    const shadow=!fragment, floor=vertex==='sheet'
    return device.createRenderPipelineAsync({
      label:fragment??vertex,layout:'auto',vertex:{module,entryPoint:vertex},
      fragment:shadow?undefined:{module,entryPoint:fragment,
        targets:[{format:hdr,blend:overlay?blend:undefined},{format:hdr,writeMask:overlay?0:GPUColorWrite.ALL}]},
      primitive:{topology:'triangle-list',cullMode:overlay||floor?'none':'back'},
      depthStencil:{format:'depth32float',depthWriteEnabled:!overlay&&!floor,
        depthCompare:overlay||floor?'always':'less',depthBias:shadow?2:0,depthBiasSlopeScale:shadow?1:0}
    })
  }
  const over={color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
  const [deform,rebuild,shade,sheet,beauty,cage,links,maps,filaments]=await Promise.all([
    device.createComputePipelineAsync({label:'Pose',layout:'auto',compute:{module,entryPoint:'deform'}}),
    device.createComputePipelineAsync({label:'Surface normals',layout:'auto',compute:{module,entryPoint:'buildNormals'}}),
    raster('shadow'),raster('sheet','floorLight'),raster('figure','beauty'),
    raster('cage','gridFS'),raster('guideVS','guideFS',true),details(device,pipeline),
    device.createRenderPipelineAsync({label:'Fibres',layout:'auto',
      vertex:{module,entryPoint:'filamentVS'},
      fragment:{module,entryPoint:'filament',targets:[{format:hdr,blend:over},{format:hdr,blend:over}]},
      primitive:{topology:'triangle-strip'},
      depthStencil:{format:'depth32float',depthWriteEnabled:false,depthCompare:'less-equal'}})
  ])
  let rig=template
  const adjacency=neighbourhood(template)
  const out=frameData(),mesh=vertices(template,regions,adjacency)
  const frame=buffer(device,'Frame',out.frame.byteLength,B.UNIFORM)
  const room=buffer(device,'Contacts',out.room.byteLength,B.UNIFORM)
  const bones=buffer(device,'Joint links',out.links.byteLength,B.STORAGE)
  const rest=buffer(device,'Template',mesh.data,B.STORAGE)
  const live=buffer(device,'Posed vertices',template.part.length*32,B.STORAGE)
  const batch=batches(template)
  const index=buffer(device,'Topology',batch.indices,B.INDEX)
  const triangles=buffer(device,'Barycentric corners',new Uint32Array(template.triangles),B.STORAGE)
  const map=device.createTexture({label:'Key shadow',size:[1536,1536],format:'depth32float',
    usage:T.RENDER_ATTACHMENT|T.TEXTURE_BINDING}).createView()
  const pcf=device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
  const linear=device.createSampler({minFilter:'linear',magFilter:'linear'})
  const axes=[0,1].map(i=>buffer(device,'Axis',new Uint32Array([i,0,0,0]),B.UNIFORM))
  const poseGroup=group(device,deform,{0:frame,1:rest,2:live})
  const {ring,offsets}=adjacency
  const normals=buffer(device,'Normals + curvature',template.part.length*16,B.STORAGE)
  const normalGroup=group(device,rebuild,{0:frame,1:rest,3:live,20:buffer(device,'Offsets',offsets,B.STORAGE),
    21:buffer(device,'Neighbours',ring,B.STORAGE),22:normals})
  const shadowGroup=group(device,shade,{0:frame,3:live,11:room})
  const plate={0:frame,11:room,12:map,13:pcf}
  const floorGroup=group(device,sheet,plate)
  const materials=batch.starts.map((_,id)=>group(device,beauty,{...plate,1:rest,3:live,23:normals,...maps,
    9:buffer(device,'Material',new Uint32Array([id,0,0,0]),B.UNIFORM)}))
  const cageGroup=group(device,cage,{0:frame,3:live,4:triangles,23:normals})
  const linkGroup=group(device,links,{0:frame,27:bones})
  const roots=anchors(template)
  const hairGroup=group(device,filaments,{0:frame,1:rest,3:live,23:normals,19:buffer(device,'Roots',roots.data,B.STORAGE),
    24:buffer(device,'Guides',roots.guides,B.STORAGE)})
  const print=quad(device,format,true)
  let screen
  function resize(w,h) {
    if(screen&&w===canvas.width&&h===canvas.height) return screen
    if(screen)for(const tex of screen.owned)tex.destroy()
    canvas.width=w
    canvas.height=h
    const owned=[]
    const create=(label,format=hdr,usage=T.STORAGE_BINDING,x=w,y=h)=>{
      const tex=device.createTexture({label,size:[x,y],format,usage:T.TEXTURE_BINDING|usage})
      owned.push(tex)
      return tex.createView()
    }
    const skin=create('Diffuse',hdr,T.RENDER_ATTACHMENT|T.STORAGE_BINDING)
    const spec=create('Specular',hdr,T.RENDER_ATTACHMENT)
    const flow=create('Coverage',hdr,T.RENDER_ATTACHMENT)
    const work=create('Linear image',hdr,T.STORAGE_BINDING|T.RENDER_ATTACHMENT),result=create('Print','rgba8unorm')
    const depth=create('Front depth','depth32float',T.RENDER_ATTACHMENT)
    const spread=(src,dest,axis)=>group(device,pipeline.spread,{0:frame,1:axes[axis],16:src,17:dest,41:linear})
    const passes=[spread(skin,work,0),spread(work,skin,1)]
    const finish=group(device,pipeline.finish,{0:frame,16:skin,17:spec,18:work})
    screen={owned,create,skin,work,spec,flow,depth,result,passes,finish,grades:new Map(),sums:new Map()}
    return screen
  }
  function post(cmd,t,view,iteration,layers) {
    const x=Math.ceil(canvas.width/8),y=Math.ceil(canvas.height/8)
    if(view.mode===0)for(const pass of t.passes)dispatch(cmd,pipeline.spread,pass,x,y)
    dispatch(cmd,pipeline.finish,t.finish,x,y)
    let image=t.work
    if(view.mode===0){
      const optical=out.frame[58]>0
      const hair=cmd.beginRenderPass({label:'Fibres',
        colorAttachments:[optical?color(t.spec):color(image,'load'),color(t.flow)],
        depthStencilAttachment:{view:t.depth,depthReadOnly:true}})
      hair.setPipeline(filaments)
      hair.setBindGroup(0,hairGroup)
      hair.draw(8,roots.brows)
      if(view.style.hair)hair.draw(view.style.cut?16:8,roots.total-roots.brows,0,roots.brows)
      hair.end()
      if(optical)image=lens.sample(cmd,out.frame,t,t.create,image,iteration,layers)
    }
    if(layers>1){
      t.history??=[t.create('Even samples'),t.create('Odd samples')]
      const slot=iteration%2, next=t.history[slot]
      const key=(image===t.work?2:0)+slot
      if(!t.sums.has(key))t.sums.set(key,group(device,pipeline.integrate,
        {0:frame,16:image,17:next,18:t.history[1-slot]}))
      dispatch(cmd,pipeline.integrate,t.sums.get(key),x,y)
      image=next
    }
    if(!t.grades.has(image))t.grades.set(image,group(device,pipeline.grade,{0:frame,16:image,17:t.result,19:image,41:linear}))
    dispatch(cmd,pipeline.grade,t.grades.get(image),x,y)
    print(cmd,t.result,context.getCurrentTexture().createView())
  }
  return {
    shape(next) {
      rig=next
      device.queue.writeBuffer(rest,0,mesh.update(rig))
    },
    draw(pose,view,iteration=0,layers=1){
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(!width||!height)return
      const dpr=Math.min(window.devicePixelRatio||1,2,device.limits.maxTextureDimension2D/Math.max(width,height),
        Math.sqrt(4400000/(width*height)))
      const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr))
      const t=resize(w,h)
      const result=writeFrame(out,view,pose,template,w,h,iteration,layers)
      const cmd=device.createCommandEncoder({label:'Studio'})
      device.queue.writeBuffer(frame,0,out.frame)
      if(!iteration) {
        device.queue.writeBuffer(room,0,out.room)
        if(view.mode===2)device.queue.writeBuffer(bones,0,out.links)
        dispatch(cmd,deform,poseGroup,Math.ceil(rig.part.length/128))
        dispatch(cmd,rebuild,normalGroup,Math.ceil(rig.part.length/128))
        const shadow=cmd.beginRenderPass({label:'Key',colorAttachments:[],depthStencilAttachment:depth(map)})
        shadow.setPipeline(shade)
        shadow.setBindGroup(0,shadowGroup)
        shadow.setIndexBuffer(index,'uint16')
        shadow.drawIndexed(rig.triangles.length)
        shadow.end()
      }
      const pass=cmd.beginRenderPass({label:'Subject',colorAttachments:[color(t.skin),color(t.spec)],depthStencilAttachment:depth(t.depth)})
      pass.setPipeline(sheet);pass.setBindGroup(0,floorGroup);pass.draw(3)
      if(view.mode===0){
        pass.setPipeline(beauty)
        pass.setIndexBuffer(index,'uint16')
        for(const [id,bindings] of materials.entries()){
          pass.setBindGroup(0,bindings)
          pass.drawIndexed(batch.counts[id],1,batch.starts[id])
        }
      }else{
        pass.setPipeline(cage);pass.setBindGroup(0,cageGroup);pass.draw(rig.triangles.length)
        if(view.mode===2){
          pass.setPipeline(links);pass.setBindGroup(0,linkGroup);pass.draw(6,63)
        }
      }
      pass.end()
      post(cmd,t,view,iteration,layers)
      device.queue.submit([cmd.finish()])
      return result
    },
    pose:(sample,twist)=>palette(rig,sample.local,sample.root,twist)
  }
}
